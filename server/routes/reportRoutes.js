import express from 'express';
import Report from '../models/Report.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { Server } from 'socket.io';

const router = express.Router();

// Get all reports (with role-based filtering)
router.get('/', authenticate, async (req, res) => {
  try {
    let query = {};

    // MLT can see their own reports, all add_processing reports, and all need_more_clarifications reports
    if (req.user.role === 'mlt') {
      query.$or = [
        { createdBy: req.user._id },
        { status: 'add_processing' },
        { status: 'need_more_clarifications' }
      ];
    }

    const reports = await Report.find(query)
      .populate('createdBy', 'name email role')
      .populate('reviewedBy.doctor', 'name email')
      .populate('reviewedBy.consultant', 'name email')
      .populate('finalizedBy', 'name email')
      .sort({ createdAt: -1 });

    res.json(reports);
  } catch (error) {
    console.error('Error fetching reports:', error);
    res.status(500).json({ message: 'Error fetching reports' });
  }
});

// Get report by ID
router.get('/:id', authenticate, async (req, res) => {
  try {
    const report = await Report.findById(req.params.id)
      .populate('createdBy', 'name email role')
      .populate('reviewedBy.doctor', 'name email')
      .populate('reviewedBy.consultant', 'name email')
      .populate('finalizedBy', 'name email');

    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }

    // MLT can access their own reports and need_more_clarifications reports
    if (req.user.role === 'mlt' && report.createdBy._id.toString() !== req.user._id.toString() && report.status !== 'need_more_clarifications') {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(report);
  } catch (error) {
    console.error('Error fetching report:', error);
    res.status(500).json({ message: 'Error fetching report' });
  }
});

// Create new report (All users can create)
router.post('/', authenticate, async (req, res) => {
  try {
    const {
      labReference,
      specimenTakenDate,
      patientName,
      age,
      sex,
      bht,
      ward,
      specimenReceivedDate,
      referringConsultant,
      specimenType
    } = req.body;

    // Validation
    if (!labReference || !specimenTakenDate || !patientName || !age || !sex || 
        !bht || !ward || !specimenReceivedDate || !referringConsultant || !specimenType) {
      return res.status(400).json({ message: 'Please provide all required fields' });
    }

    const report = new Report({
      labReference,
      specimenTakenDate,
      patientName,
      age,
      sex,
      bht,
      ward,
      specimenReceivedDate,
      referringConsultant,
      specimenType,
      createdBy: req.user._id,
      status: req.body.status || 'registered'
    });

    const savedReport = await report.save();
    const populatedReport = await Report.findById(savedReport._id)
      .populate('createdBy', 'name email role');

    // Emit real-time event
    const io = req.app.get('io');
    if (io) {
      io.emit('reportCreated', populatedReport);
      const allReports = await Report.find()
        .populate('createdBy', 'name email role')
        .sort({ createdAt: -1 });
      io.emit('reportsUpdated', allReports);
    }

    res.status(201).json(populatedReport);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Lab Reference number already exists' });
    }
    console.error('Error creating report:', error);
    res.status(500).json({ message: 'Error creating report' });
  }
});

// Update report (Role-based permissions)
router.put('/:id', authenticate, async (req, res) => {
  try {
    const report = await Report.findById(req.params.id);

    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }

    // Handle status updates
    if (req.body.status !== undefined) {
      const allowedStatuses = ['registered', 'pending_microscopy', 'add_processing', 'pending_review', 'need_more_clarifications', 'need_to_finalize', 'finalized'];
      if (allowedStatuses.includes(req.body.status)) {
        // If changing from finalized to need_to_finalize, clear finalized fields
        if (report.status === 'finalized' && req.body.status === 'need_to_finalize') {
          report.readyForPrinting = false;
          report.finalizedBy = undefined;
          report.finalizedAt = undefined;
        }
        
        report.status = req.body.status;
        
        // Update reviewedBy based on status and role
        if (req.body.status === 'pending_microscopy' && req.user.role === 'doctor') {
          report.reviewedBy.doctor = req.user._id;
        }
        if (req.body.status === 'pending_review' && req.user.role === 'consultant') {
          report.reviewedBy.consultant = req.user._id;
        }
        if (req.body.status === 'finalized' && (req.user.role === 'consultant' || req.user.role === 'doctor')) {
          report.finalizedBy = req.user._id;
          report.finalizedAt = new Date();
          report.readyForPrinting = true;
        }
      }
    }

    // MLT can only edit basic details of their own reports if status is registered, add_processing, or need_more_clarifications
    if (req.user.role === 'mlt') {
      if (report.createdBy.toString() !== req.user._id.toString() && !['add_processing', 'need_more_clarifications'].includes(report.status)) {
        return res.status(403).json({ message: 'Access denied' });
      }
      if (!['registered', 'add_processing', 'need_more_clarifications'].includes(report.status) && !req.body.status) {
        return res.status(403).json({ message: 'Cannot edit report at this stage' });
      }

      // MLT can only update basic details
      const allowedFields = [
        'labReference', 'specimenTakenDate', 'patientName', 'age', 'sex',
        'bht', 'ward', 'specimenReceivedDate', 'referringConsultant', 'specimenType'
      ];
      allowedFields.forEach(field => {
        if (req.body[field] !== undefined) {
          report[field] = req.body[field];
        }
      });

      // MLT can mark add_processing as complete, changing status to pending_review
      if (report.status === 'add_processing' && req.body.status === 'pending_review') {
        report.status = 'pending_review';
      }

      // MLT can mark samples as taken - reset all details except basic details and set status to registered
      if (report.status === 'need_more_clarifications' && req.body.status === 'samples_taken') {
        // Reset all details except basic details
        report.macroscopicDetails = '';
        report.microscopyFindings = '';
        report.conclusion = '';
        report.specialInvestigation = {
          required: false,
          type: '',
          notes: ''
        };
        report.additionalSampling = {
          required: false,
          type: '',
          notes: ''
        };
        report.readyForPrinting = false;
        report.reviewedBy = {};
        report.finalizedBy = null;
        report.finalizedAt = null;
        report.status = 'registered';
      }
    }

    // Doctor can edit basic details and add/edit macroscopic details (hierarchy: consultant > doctor > mlt)
    if (req.user.role === 'doctor' || req.user.role === 'consultant') {
      if (req.body.patientName || req.body.age || req.body.sex || req.body.bht || 
          req.body.ward || req.body.specimenReceivedDate || req.body.referringConsultant || 
          req.body.specimenType) {
        // Update basic details
        Object.keys(req.body).forEach(key => {
          if (['patientName', 'age', 'sex', 'bht', 'ward', 'specimenReceivedDate', 
               'referringConsultant', 'specimenType'].includes(key)) {
            report[key] = req.body[key];
          }
        });
      }

      // When doctor/consultant adds/updates macroscopic details, automatically set status to pending_microscopy
      if (req.body.macroscopicDetails !== undefined) {
        report.macroscopicDetails = req.body.macroscopicDetails;
        // If status is registered and adding macroscopic details, update status
        if (report.status === 'registered' && req.body.macroscopicDetails.trim() !== '') {
          report.status = 'pending_microscopy';
          if (!report.reviewedBy) {
            report.reviewedBy = {};
          }
          report.reviewedBy.doctor = req.user._id;
        }
      }

      // Doctor/Consultant can manually update status to pending_microscopy
      if (req.body.status === 'pending_microscopy') {
        report.status = 'pending_microscopy';
        if (!report.reviewedBy) {
          report.reviewedBy = {};
        }
        report.reviewedBy.doctor = req.user._id;
      }
    }

    // Consultant and Doctor can edit everything and add microscopy/conclusion (hierarchy: consultant > doctor > mlt)
    if (req.user.role === 'consultant' || req.user.role === 'doctor') {
      // Update basic details
      if (req.body.patientName || req.body.age || req.body.sex || req.body.bht || 
          req.body.ward || req.body.specimenReceivedDate || req.body.referringConsultant || 
          req.body.specimenType) {
        Object.keys(req.body).forEach(key => {
          if (['patientName', 'age', 'sex', 'bht', 'ward', 'specimenReceivedDate', 
               'referringConsultant', 'specimenType'].includes(key)) {
            report[key] = req.body[key];
          }
        });
      }

      // Update fields first
      if (req.body.macroscopicDetails !== undefined) {
        report.macroscopicDetails = req.body.macroscopicDetails;
      }

      if (req.body.microscopyFindings !== undefined) {
        report.microscopyFindings = req.body.microscopyFindings;
      }

      if (req.body.conclusion !== undefined) {
        report.conclusion = req.body.conclusion;
      }

      // Store original readyForPrinting value before updating
      const originalReadyForPrinting = report.readyForPrinting;

      if (req.body.readyForPrinting !== undefined) {
        report.readyForPrinting = req.body.readyForPrinting;
      }

      if (req.body.additionalSampling !== undefined) {
        report.additionalSampling = req.body.additionalSampling;
      }

      if (req.body.specialInvestigation !== undefined) {
        report.specialInvestigation = req.body.specialInvestigation;
      }

      // Check if any field is empty
      const hasMacroscopic = report.macroscopicDetails && report.macroscopicDetails.trim() !== '';
      const hasMicroscopy = report.microscopyFindings && report.microscopyFindings.trim() !== '';
      const hasConclusion = report.conclusion && report.conclusion.trim() !== '';

      // Status logic based on hierarchy (Consultant > Doctor > MLT)
      // Only Consultant can finalize the report (if status is explicitly set to finalized)
      if (req.user.role === 'consultant' && req.body.status === 'finalized') {
        report.status = 'finalized';
        report.finalizedBy = req.user._id;
        report.finalizedAt = new Date();
        report.readyForPrinting = true;
      }
      // Only Consultant: Ready for Printing unchecked - revert to previous status
      else if (req.user.role === 'consultant' && req.body.readyForPrinting === false && originalReadyForPrinting) {
        // Revert to previous status based on current fields
        if (hasMacroscopic && hasMicroscopy && hasConclusion) {
          report.status = 'need_to_finalize';
        } else if (hasMacroscopic && hasMicroscopy && !hasConclusion) {
          report.status = 'need_conclusions';
        } else if (hasMacroscopic) {
          report.status = 'pending_microscopy';
        } else {
          report.status = 'registered';
        }
        report.readyForPrinting = false;
        report.finalizedBy = undefined;
        report.finalizedAt = undefined;
      }
      // Only Consultant: Ready for Printing - highest priority, sets status to finalized
      else if (req.user.role === 'consultant' && report.readyForPrinting) {
        report.status = 'finalized';
        report.finalizedBy = req.user._id;
        report.finalizedAt = new Date();
      }
      // Only Consultant: Additional sampling - if required, set status to need_more_clarifications (second priority)
      else if (req.user.role === 'consultant' && report.additionalSampling?.required && report.additionalSampling.type && report.additionalSampling.type.trim() !== '') {
        report.status = 'need_more_clarifications';
      }
      // Only Consultant: Special investigation - if required, set status to add_processing (third priority)
      else if (req.user.role === 'consultant' && report.specialInvestigation?.required && report.specialInvestigation.type.trim() !== '') {
        report.status = 'add_processing';
      }
      // Consultant or Doctor: If all parts complete (Macroscopic, Microscopy Findings, and Conclusion), set status to need_to_finalize (fourth priority)
      else if (hasMacroscopic && hasMicroscopy && hasConclusion) {
        report.status = 'need_to_finalize';
      }
      // Consultant or Doctor: If Conclusion is empty but Macroscopic and Microscopy are filled, set status to need_conclusions (fifth priority)
      else if (hasMacroscopic && hasMicroscopy && !hasConclusion) {
        report.status = 'need_conclusions';
      }
      // Consultant or Doctor: When macroscopic details added, set status to pending_microscopy (sixth priority)
      // Only if status is registered
      else if (hasMacroscopic && report.status === 'registered') {
        report.status = 'pending_microscopy';
        if (!report.reviewedBy) {
          report.reviewedBy = {};
        }
        report.reviewedBy.doctor = req.user._id;
      }
      // If fields are empty, revert to previous status
      else if (!hasMacroscopic && !hasMicroscopy && !hasConclusion) {
        // If all three fields are empty, go back to registered
        report.status = 'registered';
      }
      else if (!hasMicroscopy && hasMacroscopic) {
        // If Microscopy Findings is empty but Macroscopic is filled, go back to pending_microscopy
        report.status = 'pending_microscopy';
      }
      else if (!hasMacroscopic) {
        // If Macroscopic Details is empty, go back to registered
        report.status = 'registered';
      }
    }

    await report.save();
    const updatedReport = await Report.findById(report._id)
      .populate('createdBy', 'name email role')
      .populate('reviewedBy.doctor', 'name email')
      .populate('reviewedBy.consultant', 'name email')
      .populate('finalizedBy', 'name email');

    // Emit real-time event
    const io = req.app.get('io');
    if (io) {
      io.emit('reportUpdated', updatedReport);
      const allReports = await Report.find()
        .populate('createdBy', 'name email role')
        .sort({ createdAt: -1 });
      io.emit('reportsUpdated', allReports);
    }

    res.json(updatedReport);
  } catch (error) {
    console.error('Error updating report:', error);
    res.status(500).json({ message: 'Error updating report' });
  }
});

// Delete report (Only MLT can delete their own reports with status 'registered')
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const report = await Report.findById(req.params.id);

    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }

    // Only MLT can delete reports
    if (req.user.role !== 'mlt') {
      return res.status(403).json({ message: 'Only MLT can delete reports' });
    }

    // MLT can only delete their own reports
    if (report.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only delete your own reports' });
    }

    // MLT can only delete reports with status 'registered' (Pending Macroscopic)
    if (report.status !== 'registered') {
      return res.status(403).json({ message: 'You can only delete reports with status "Pending Macroscopic"' });
    }

    await Report.findByIdAndDelete(req.params.id);

    // Emit socket event for real-time updates
    const io = req.app.get('io');
    if (io) {
      io.emit('reportDeleted', req.params.id);
      const updatedReports = await Report.find({})
        .populate('createdBy', 'name email role')
        .populate('reviewedBy.doctor', 'name email')
        .populate('reviewedBy.consultant', 'name email')
        .populate('finalizedBy', 'name email')
        .sort({ createdAt: -1 });
      io.emit('reportsUpdated', updatedReports);
    }

    res.json({ message: 'Report deleted successfully' });
  } catch (error) {
    console.error('Error deleting report:', error);
    res.status(500).json({ message: 'Error deleting report' });
  }
});

// Get dashboard stats
router.get('/dashboard/stats', authenticate, async (req, res) => {
  try {
    let query = {};

    if (req.user.role === 'mlt') {
      query.$or = [
        { createdBy: req.user._id },
        { status: 'add_processing' },
        { status: 'need_more_clarifications' }
      ];
    }

    const total = await Report.countDocuments(query);
    const registered = await Report.countDocuments({ ...query, status: 'registered' });
    const pendingMicroscopy = await Report.countDocuments({ ...query, status: 'pending_microscopy' });
    const addProcessing = await Report.countDocuments({ ...query, status: 'add_processing' });
    const pendingReview = await Report.countDocuments({ ...query, status: 'pending_review' });
    const needMoreClarifications = await Report.countDocuments({ ...query, status: 'need_more_clarifications' });
    const needConclusions = await Report.countDocuments({ ...query, status: 'need_conclusions' });
    const needToFinalize = await Report.countDocuments({ ...query, status: 'need_to_finalize' });
    const finalized = await Report.countDocuments({ ...query, status: 'finalized' });
    
    // Calculate pending (all non-finalized)
    const pending = total - finalized;

    res.json({
      total,
      pending,
      finalized,
      registered,
      pendingMicroscopy,
      addProcessing,
      pendingReview,
      needMoreClarifications,
      needConclusions,
      needToFinalize
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({ message: 'Error fetching dashboard stats' });
  }
});

export default router;


