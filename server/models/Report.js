import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema({
  // Basic Details (MLT enters)
  labReference: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  specimenTakenDate: {
    type: Date,
    required: true
  },
  patientName: {
    type: String,
    required: true,
    trim: true
  },
  age: {
    type: Number,
    required: true
  },
  sex: {
    type: String,
    enum: ['male', 'female'],
    required: true
  },
  bht: {
    type: String,
    required: true,
    trim: true
  },
  ward: {
    type: String,
    required: true,
    trim: true
  },
  specimenReceivedDate: {
    type: Date,
    required: true
  },
  referringConsultant: {
    type: String,
    required: true,
    trim: true
  },
  specimenType: {
    type: String,
    required: true,
    trim: true
  },

  // Macroscopic Details (Doctor/Consultant)
  macroscopicDetails: {
    type: String,
    default: ''
  },

  // Microscopy Findings (Consultant)
  microscopyFindings: {
    type: String,
    default: ''
  },

  // Conclusion (Consultant)
  conclusion: {
    type: String,
    default: ''
  },

  // Status Tracking
  status: {
    type: String,
    enum: ['registered', 'pending_microscopy', 'add_processing', 'pending_review', 'need_more_clarifications', 'need_conclusions', 'need_to_finalize', 'finalized'],
    default: 'registered'
  },

  // Special Investigation
  specialInvestigation: {
    required: {
      type: Boolean,
      default: false
    },
    type: {
      type: String,
      default: ''
    },
    notes: {
      type: String,
      default: ''
    }
  },

  // Additional Sampling
  additionalSampling: {
    required: {
      type: Boolean,
      default: false
    },
    type: {
      type: String,
      default: ''
    },
    notes: {
      type: String,
      default: ''
    }
  },

  // Ready for Printing
  readyForPrinting: {
    type: Boolean,
    default: false
  },

  // Tracking
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  reviewedBy: {
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    consultant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  finalizedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  finalizedAt: {
    type: Date
  }
});

// Update updatedAt before saving
reportSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

const Report = mongoose.model('Report', reportSchema);

export default Report;

