import { useState, useEffect } from 'react';
import axios from 'axios';
import './ReportForm.css';

const API_URL = 'http://localhost:5000/api';

const ReportForm = ({ report, onClose, role }) => {
  const isEdit = !!report;
  const [formData, setFormData] = useState({
    labReference: '',
    specimenTakenDate: '',
    patientName: '',
    age: '',
    sex: 'male',
    bht: '',
    ward: '',
    specimenReceivedDate: '',
    referringConsultant: '',
    specimenType: '',
    macroscopicDetails: '',
    microscopyFindings: '',
    conclusion: '',
    status: 'registered',
    specialInvestigation: {
      required: false,
      type: '',
      notes: ''
    },
    additionalSampling: {
      required: false,
      type: '',
      notes: ''
    },
    readyForPrinting: false
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (report) {
      setFormData({
        labReference: report.labReference || '',
        specimenTakenDate: report.specimenTakenDate ? new Date(report.specimenTakenDate).toISOString().split('T')[0] : '',
        patientName: report.patientName || '',
        age: report.age || '',
        sex: report.sex || 'male',
        bht: report.bht || '',
        ward: report.ward || '',
        specimenReceivedDate: report.specimenReceivedDate ? new Date(report.specimenReceivedDate).toISOString().split('T')[0] : '',
        referringConsultant: report.referringConsultant || '',
        specimenType: report.specimenType || '',
        macroscopicDetails: report.macroscopicDetails || '',
        microscopyFindings: report.microscopyFindings || '',
        conclusion: report.conclusion || '',
        status: report.status || 'registered',
        specialInvestigation: report.specialInvestigation || { required: false, type: '', notes: '' },
        additionalSampling: report.additionalSampling || { required: false, type: '', notes: '' },
        readyForPrinting: report.readyForPrinting || false
      });
    }
  }, [report]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    // Validation for age: only allow 0-150, max 3 digits
    if (name === 'age' && value !== '') {
      const ageValue = parseInt(value);
      if (isNaN(ageValue) || ageValue < 0 || ageValue > 150) {
        return; // Don't update if invalid
      }
      if (value.length > 3) {
        return; // Don't allow more than 3 digits
      }
    }
    
    // Validation for ward: max 5 characters
    if (name === 'ward' && value.length > 5) {
      return; // Don't allow more than 5 characters
    }
    
    if (name.includes('.')) {
      const [parent, child] = name.split('.');
      setFormData(prev => {
        const updated = {
          ...prev,
          [parent]: {
            ...prev[parent],
            [child]: type === 'checkbox' ? checked : value
          }
        };
        
        // If additional sampling is checked and type is not empty, set status to need_more_clarifications
        if (parent === 'additionalSampling' && child === 'required' && checked && updated.additionalSampling.type && updated.additionalSampling.type.trim() !== '') {
          updated.status = 'need_more_clarifications';
        }
        
        return updated;
      });
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: type === 'checkbox' ? checked : value
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const submitData = { ...formData };
      
      // Validation
      const age = parseInt(submitData.age);
      if (isNaN(age) || age < 0 || age > 150) {
        setError('Age must be between 0 and 150');
        setLoading(false);
        return;
      }
      
      if (submitData.ward && submitData.ward.length > 5) {
        setError('Ward must be maximum 5 characters');
        setLoading(false);
        return;
      }
      
      // Validate lab reference format: xxxx/DK/xx
      const labRefPattern = /^\d{3,4}\/DK\/\d{2}$/;
      if (submitData.labReference && !labRefPattern.test(submitData.labReference)) {
        setError('Lab Reference must be in format: xxxx/DK/xx (e.g., 003/DK/25)');
        setLoading(false);
        return;
      }
      
      // Convert date strings to Date objects
      submitData.specimenTakenDate = new Date(submitData.specimenTakenDate);
      submitData.specimenReceivedDate = new Date(submitData.specimenReceivedDate);
      submitData.age = age;

      // Status changes will be handled by backend based on priority:
      // 1. Ready for Printing → Finalized (highest priority)
      // 2. Additional Sampling → need_more_clarifications
      // 3. Special Investigation → add_processing
      // 4. Microscopy Findings → need_to_finalize
      // 5. Macroscopic Details → pending_microscopy (if status is registered)
      // Backend will handle all status logic, so we don't need to set status here

      if (isEdit) {
        await axios.put(`${API_URL}/reports/${report._id}`, submitData);
      } else {
        await axios.post(`${API_URL}/reports`, submitData);
      }

      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Error saving report');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{isEdit ? 'Edit Report' : 'Create New Report'}</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        <form onSubmit={handleSubmit} className="report-form">
          {error && <div className="error-message">{error}</div>}

          <div className="form-section">
            <div className="form-section-header">
              <span className="section-icon">📋</span>
              <h3>Basic Details {role === 'mlt' ? '(MLT)' : ''}</h3>
            </div>
            <div className="form-grid">
              {/* Row 1: Lab Reference, Specimen Taken Date, Specimen Received Date */}
              <div className="form-group">
                <label>Lab Reference *</label>
                <input
                  type="text"
                  name="labReference"
                  value={formData.labReference}
                  onChange={handleChange}
                  required
                  disabled={isEdit && role !== 'mlt'}
                  placeholder="xxxx/DK/xx (e.g., 003/DK/25)"
                  pattern="^\d{3,4}/DK/\d{2}$"
                  title="Format: xxxx/DK/xx (e.g., 003/DK/25)"
                />
              </div>

              <div className="form-group">
                <label>Specimen Taken Date *</label>
                <input
                  type="date"
                  name="specimenTakenDate"
                  value={formData.specimenTakenDate}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Specimen Received Date *</label>
                <input
                  type="date"
                  name="specimenReceivedDate"
                  value={formData.specimenReceivedDate}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group" style={{ gridColumn: '4', visibility: 'hidden' }}></div>

              {/* Row 2: Patient Name, Age, Sex, Ward - all in one line */}
              <div className="form-group patient-name-field">
                <label>Patient Name *</label>
                <input
                  type="text"
                  name="patientName"
                  value={formData.patientName}
                  onChange={handleChange}
                  required
                  placeholder="Enter patient name"
                />
              </div>

              <div className="form-group small-field">
                <label>Age *</label>
                <input
                  type="number"
                  name="age"
                  value={formData.age}
                  onChange={handleChange}
                  required
                  min="0"
                  max="150"
                  maxLength="3"
                  placeholder="Enter age (0-150)"
                />
              </div>

              <div className="form-group small-field">
                <label>Sex *</label>
                <select name="sex" value={formData.sex} onChange={handleChange} required>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>

              <div className="form-group small-field">
                <label>Ward *</label>
                <input
                  type="text"
                  name="ward"
                  value={formData.ward}
                  onChange={handleChange}
                  required
                  maxLength="5"
                  placeholder="Enter ward (max 5 chars)"
                />
              </div>

              {/* Row 3: BHT, Referring Consultant */}
              <div className="form-group half-width">
                <label>BHT *</label>
                <input
                  type="text"
                  name="bht"
                  value={formData.bht}
                  onChange={handleChange}
                  required
                  placeholder="Enter BHT"
                />
              </div>

              <div className="form-group half-width">
                <label>Referring Consultant *</label>
                <input
                  type="text"
                  name="referringConsultant"
                  value={formData.referringConsultant}
                  onChange={handleChange}
                  required
                  placeholder="Enter referring consultant"
                />
              </div>

              <div className="form-group full-width">
                <label>Specimen Type *</label>
                <input
                  type="text"
                  name="specimenType"
                  value={formData.specimenType}
                  onChange={handleChange}
                  required
                  placeholder="Enter specimen type"
                />
              </div>
            </div>
          </div>

          {(role === 'doctor' || role === 'consultant') && (
            <div className="form-section">
              <div className="form-section-header">
                <span className="section-icon">🔬</span>
                <h3>Macroscopic Details</h3>
              </div>
              <div className="form-group full-width">
                <textarea
                  name="macroscopicDetails"
                  value={formData.macroscopicDetails}
                  onChange={handleChange}
                  rows="4"
                  placeholder="Enter macroscopic details..."
                />
              </div>
            </div>
          )}

          {(role === 'consultant' || role === 'doctor') && (
            <>
              <div className="form-section">
                <div className="form-section-header">
                  <span className="section-icon">🔍</span>
                  <h3>Microscopy Findings</h3>
                </div>
                <div className="form-group full-width">
                  <textarea
                    name="microscopyFindings"
                    value={formData.microscopyFindings}
                    onChange={handleChange}
                    rows="6"
                    placeholder="Enter microscopy findings..."
                  />
                </div>
              </div>

              <div className="form-section">
                <div className="form-section-header">
                  <span className="section-icon">📝</span>
                  <h3>Conclusion</h3>
                </div>
                <div className="form-group full-width">
                  <textarea
                    name="conclusion"
                    value={formData.conclusion}
                    onChange={handleChange}
                    rows="4"
                    placeholder="Enter conclusion..."
                  />
                </div>
              </div>

              {role === 'consultant' && (
                <>
                  <div className="form-section">
                    <div className="form-section-header">
                      <span className="section-icon">🧪</span>
                      <h3>Special Investigation</h3>
                    </div>
                    <div className="form-group checkbox-group">
                      <input
                        type="checkbox"
                        name="specialInvestigation.required"
                        checked={formData.specialInvestigation.required}
                        onChange={handleChange}
                      />
                      <label>Special Investigation Required</label>
                    </div>
                    {formData.specialInvestigation.required && (
                      <div className="form-group">
                        <label>Investigation Type</label>
                        <input
                          type="text"
                          name="specialInvestigation.type"
                          value={formData.specialInvestigation.type}
                          onChange={handleChange}
                          placeholder="Enter investigation type"
                        />
                      </div>
                    )}
                  </div>

                  <div className="form-section">
                    <div className="form-section-header">
                      <span className="section-icon">🔬</span>
                      <h3>Additional Sampling</h3>
                    </div>
                    <div className="form-group checkbox-group">
                      <input
                        type="checkbox"
                        name="additionalSampling.required"
                        checked={formData.additionalSampling.required}
                        onChange={handleChange}
                      />
                      <label>Additional Sampling Required</label>
                    </div>
                    {formData.additionalSampling.required && (
                      <div className="form-group">
                        <label>Sampling Type</label>
                        <input
                          type="text"
                          name="additionalSampling.type"
                          value={formData.additionalSampling.type || ''}
                          onChange={handleChange}
                          placeholder="Enter sampling type"
                        />
                      </div>
                    )}
                  </div>

                  <div className="form-section">
                    <div className="form-group checkbox-group">
                      <input
                        type="checkbox"
                        name="readyForPrinting"
                        checked={formData.readyForPrinting}
                        onChange={handleChange}
                      />
                      <label>Ready for Printing</label>
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          <div className="form-actions">
            <button type="button" onClick={onClose} className="btn-cancel">
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={loading} 
              className={role === 'consultant' && formData.readyForPrinting && isEdit ? 'btn-finalize' : 'btn-submit'}
            >
              {loading ? 'Saving...' : 
               (role === 'consultant' && formData.readyForPrinting && isEdit) ? 'Finalize Report' :
               isEdit ? 'Update Report' : 'Create Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReportForm;

