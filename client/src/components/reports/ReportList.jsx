import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { generateReportPDF } from '../../utils/generatePDF';
import './ReportList.css';

const getStatusColor = (status) => {
  const colors = {
    registered: '#007bff', // Blue - Fresh arrival
    pending_microscopy: '#ff9800', // Orange - Work in progress
    add_processing: '#dc3545', // Red - Alert for MLT
    pending_review: '#9c27b0', // Purple - Data returning to Consultant
    need_more_clarifications: '#ff5722', // Deep Orange - Need more clarifications
    need_conclusions: '#ffc107', // Yellow - Need conclusions
    need_to_finalize: '#17a2b8', // Cyan - Ready to finalize
    finalized: '#28a745' // Green - Completed
  };
  return colors[status] || '#6c757d';
};

const getStatusLabel = (status) => {
  const labels = {
    registered: 'Pending Macroscopic',
    pending_microscopy: 'Pending Microscopy',
    add_processing: 'Add. Processing',
    pending_review: 'Pending Review',
    need_more_clarifications: 'Need More Clarifications',
    need_conclusions: 'Need Conclusions',
    need_to_finalize: 'Need to Finalize',
    finalized: 'Finalized'
  };
  return labels[status] || status;
};

const getAllStatuses = () => {
  return ['registered', 'pending_microscopy', 'add_processing', 'pending_review', 'need_more_clarifications', 'need_conclusions', 'need_to_finalize', 'finalized'];
};

const ReportList = ({ reports, loading, onEdit, role, onStatusChange, onDelete }) => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState('labReference');
  const [sortOrder, setSortOrder] = useState('asc');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [selectedStatuses, setSelectedStatuses] = useState([]);
  const [showStatusFilter, setShowStatusFilter] = useState(false);
  const statusFilterRef = useRef(null);

  // Close status filter when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (statusFilterRef.current && !statusFilterRef.current.contains(event.target)) {
        setShowStatusFilter(false);
      }
    };

    if (showStatusFilter) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showStatusFilter]);

  if (loading) {
    return <div className="loading">Loading reports...</div>;
  }

  const handleViewReport = (reportId) => {
    navigate(`/report/${reportId}`);
  };

  const handleDownloadPDF = (report) => {
    const consultantName = report.reviewedBy?.consultant?.name || 
                          report.createdBy?.name || 
                          'Consultant Histopathologist';
    generateReportPDF(report, consultantName);
  };

  // Filter reports based on search term, date range, and status
  const filteredReports = reports.filter(report => {
    // Search filter
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch = !searchTerm || (
      report.patientName?.toLowerCase().includes(searchLower) ||
      report.labReference?.toLowerCase().includes(searchLower)
    );

    // Date range filter
    let matchesDateRange = true;
    if (dateRange.start || dateRange.end) {
      if (!report.specimenReceivedDate) {
        matchesDateRange = false;
      } else {
        const reportDate = new Date(report.specimenReceivedDate);
        reportDate.setHours(0, 0, 0, 0);
        
        if (dateRange.start) {
          const startDate = new Date(dateRange.start);
          startDate.setHours(0, 0, 0, 0);
          if (reportDate < startDate) matchesDateRange = false;
        }
        
        if (dateRange.end) {
          const endDate = new Date(dateRange.end);
          endDate.setHours(23, 59, 59, 999);
          if (reportDate > endDate) matchesDateRange = false;
        }
      }
    }

    // Status filter
    let matchesStatus = true;
    if (selectedStatuses.length > 0) {
      matchesStatus = selectedStatuses.includes(report.status);
    }

    return matchesSearch && matchesDateRange && matchesStatus;
  });

  // Sort reports
  const sortedReports = [...filteredReports].sort((a, b) => {
    let aValue = a[sortField];
    let bValue = b[sortField];

    // Handle different data types
    if (sortField === 'specimenReceivedDate' || sortField === 'createdAt') {
      aValue = new Date(aValue || 0);
      bValue = new Date(bValue || 0);
    } else if (sortField === 'status') {
      aValue = a.status;
      bValue = b.status;
      aValue = String(aValue).toLowerCase();
      bValue = String(bValue).toLowerCase();
    } else if (typeof aValue === 'string') {
      aValue = aValue.toLowerCase();
      bValue = (bValue || '').toLowerCase();
    } else if (typeof aValue === 'number') {
      // Numbers are handled as-is
    } else {
      aValue = String(aValue || '').toLowerCase();
      bValue = String(bValue || '').toLowerCase();
    }

    if (aValue < bValue) {
      return sortOrder === 'asc' ? -1 : 1;
    }
    if (aValue > bValue) {
      return sortOrder === 'asc' ? 1 : -1;
    }
    return 0;
  });

  const handleSort = (field) => {
    if (sortField === field) {
      // Toggle sort order if clicking the same field
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      // Set new sort field and default to ascending
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const handleStatusFilterToggle = (status) => {
    setSelectedStatuses(prev => {
      if (prev.includes(status)) {
        return prev.filter(s => s !== status);
      } else {
        return [...prev, status];
      }
    });
  };

  const handleAddedSample = (report) => {
    if (onStatusChange) {
      onStatusChange(report, 'pending_review');
    }
  };

  const handleSamplesTaken = (report) => {
    const confirmed = window.confirm(
      'Are you sure you want to mark samples as taken? This will reset all report details (except basic details) and change the status to "Pending Macroscopic".'
    );
    
    if (confirmed && onStatusChange) {
      onStatusChange(report, 'samples_taken');
    }
  };

  const handleEditFinalized = async (report) => {
    const confirmed = window.confirm(
      'Are you sure you want to edit this finalized report?'
    );
    
    if (confirmed && onStatusChange) {
      try {
        // Change status to 'need_to_finalize'
        const updatedReport = await onStatusChange(report, 'need_to_finalize');
        // After status change, open the edit form with updated report
        if (onEdit) {
          // Use the updated report from the response, or create one with new status
          const reportToEdit = updatedReport || { ...report, status: 'need_to_finalize' };
          // Small delay to ensure state updates are complete
          setTimeout(() => {
            onEdit(reportToEdit);
          }, 200);
        }
      } catch (error) {
        console.error('Error updating status:', error);
        // Error alert is already shown in handleStatusChange
      }
    }
  };

  const handleDoneProcess = async (report) => {
    const confirmed = window.confirm(
      'Are you sure the processing is complete? This will finalize the report.'
    );
    
    if (confirmed && onStatusChange) {
      try {
        await onStatusChange(report, 'finalized');
      } catch (error) {
        console.error('Error finalizing report:', error);
        // Error alert is already shown in handleStatusChange
      }
    }
  };

  const handleDelete = (report) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete report ${report.labReference}? This action cannot be undone.`
    );
    
    if (confirmed && onDelete) {
      onDelete(report);
    }
  };

  const clearFilters = () => {
    setSearchTerm('');
    setDateRange({ start: '', end: '' });
    setSelectedStatuses([]);
  };

  const hasActiveFilters = searchTerm || dateRange.start || dateRange.end || selectedStatuses.length > 0;

  const formatDate = (date) => {
    if (!date) return '';
    return new Date(date).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  return (
    <div className="report-list-container">
      <div className="search-section">
        <div className="filters-row">
          <div className="search-box">
            <svg className="search-icon" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M9 17C13.4183 17 17 13.4183 17 9C17 4.58172 13.4183 1 9 1C4.58172 1 1 4.58172 1 9C1 13.4183 4.58172 17 9 17Z" stroke="#666" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M19 19L14.65 14.65" stroke="#666" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <input
              type="text"
              placeholder="Search by Patient Name or Lab Ref..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </div>

          <div className="date-range-filter">
            <label>Date Range:</label>
            <input
              type="date"
              value={dateRange.start}
              onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
              placeholder="Start Date"
              className="date-input"
            />
            <span>to</span>
            <input
              type="date"
              value={dateRange.end}
              onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
              placeholder="End Date"
              className="date-input"
            />
          </div>

          <div className="status-filter-container" ref={statusFilterRef}>
            <button
              className={`status-filter-btn ${selectedStatuses.length > 0 ? 'active' : ''}`}
              onClick={() => setShowStatusFilter(!showStatusFilter)}
            >
              Status {selectedStatuses.length > 0 && `(${selectedStatuses.length})`}
              <span className="filter-arrow">{showStatusFilter ? '▲' : '▼'}</span>
            </button>
            {showStatusFilter && (
              <div className="status-filter-dropdown">
                <div className="filter-group">
                  <div className="filter-group-label">Status</div>
                  {getAllStatuses().map(status => (
                    <label key={status} className="status-filter-option">
                      <input
                        type="checkbox"
                        checked={selectedStatuses.includes(status)}
                        onChange={() => handleStatusFilterToggle(status)}
                      />
                      <span className="status-dot" style={{ color: getStatusColor(status) }}>●</span>
                      {getStatusLabel(status)}
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          {hasActiveFilters && (
            <button onClick={clearFilters} className="clear-filters-btn">
              Clear Filters
            </button>
          )}
        </div>
      </div>

      <div className="results-count">
        <span>Showing <strong>{sortedReports.length}</strong> {sortedReports.length === 1 ? 'result' : 'results'}</span>
        {hasActiveFilters && (
          <span className="filtered-indicator"> (filtered from {reports.length} total)</span>
        )}
      </div>

      <div className="table-container">
        <table className="reports-table">
          <thead>
            <tr>
              <th 
                className="sortable" 
                onClick={() => handleSort('labReference')}
              >
                Lab Ref
                {sortField === 'labReference' && (
                  <span className="sort-icon">{sortOrder === 'asc' ? ' ↑' : ' ↓'}</span>
                )}
              </th>
              <th 
                className="sortable" 
                onClick={() => handleSort('patientName')}
              >
                Patient Name
                {sortField === 'patientName' && (
                  <span className="sort-icon">{sortOrder === 'asc' ? ' ↑' : ' ↓'}</span>
                )}
              </th>
              <th 
                className="sortable" 
                onClick={() => handleSort('specimenType')}
              >
                Specimen
                {sortField === 'specimenType' && (
                  <span className="sort-icon">{sortOrder === 'asc' ? ' ↑' : ' ↓'}</span>
                )}
              </th>
              <th 
                className="sortable" 
                onClick={() => handleSort('specimenReceivedDate')}
              >
                Date Received
                {sortField === 'specimenReceivedDate' && (
                  <span className="sort-icon">{sortOrder === 'asc' ? ' ↑' : ' ↓'}</span>
                )}
              </th>
              <th 
                className="sortable" 
                onClick={() => handleSort('status')}
              >
                Status
                {sortField === 'status' && (
                  <span className="sort-icon">{sortOrder === 'asc' ? ' ↑' : ' ↓'}</span>
                )}
              </th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {sortedReports.length === 0 ? (
              <tr>
                <td colSpan="6" className="no-data">
                  {hasActiveFilters ? 'No reports found matching your criteria.' : 'No reports found'}
                </td>
              </tr>
            ) : (
              sortedReports.map((report) => (
                <tr key={report._id}>
                  <td className="lab-ref">{report.labReference}</td>
                  <td>{report.patientName}</td>
                  <td>{report.specimenType}</td>
                  <td>{formatDate(report.specimenReceivedDate)}</td>
                  <td>
                    {role === 'mlt' && report.status === 'add_processing' ? (
                      <button
                        onClick={() => handleAddedSample(report)}
                        className="btn-added-sample"
                        title="Mark processing as complete"
                      >
                        Mark Complete
                      </button>
                    ) : (
                      <div className="status-display">
                        <span 
                          className="status-badge"
                          style={{ backgroundColor: getStatusColor(report.status) }}
                        >
                          {getStatusLabel(report.status)}
                        </span>
                      </div>
                    )}
                  </td>
                  <td>
                    <div className="action-buttons">
                      {report.status !== 'finalized' && (
                        <button 
                          onClick={() => onEdit(report)}
                          className="btn-action btn-edit"
                          title="Edit/Review"
                        >
                          Review
                        </button>
                      )}
                      {role === 'mlt' && report.status === 'need_more_clarifications' && (
                        <button
                          onClick={() => handleSamplesTaken(report)}
                          className="btn-action btn-samples-taken"
                          title="Mark samples as taken"
                        >
                          Samples Were Taken
                        </button>
                      )}
                      {role === 'mlt' && report.status === 'registered' && (
                        <button
                          onClick={() => handleDelete(report)}
                          className="btn-action btn-delete"
                          title="Delete Report"
                        >
                          Delete
                        </button>
                      )}
                      {(role === 'doctor' || role === 'consultant') && report.status === 'add_processing' && (
                        <>
                          <button
                            onClick={() => handleDoneProcess(report)}
                            className="btn-action btn-done-process"
                            title="Mark processing as complete"
                          >
                            Done Process
                          </button>
                          <button 
                            onClick={() => handleDownloadPDF(report)}
                            className="btn-action btn-download"
                            title="Download PDF"
                          >
                            📄 PDF
                          </button>
                        </>
                      )}
                      {report.status === 'finalized' && (
                        <>
                          {role !== 'mlt' && (
                            <button 
                              onClick={() => handleEditFinalized(report)}
                              className="btn-action btn-edit-finalized"
                              title="Edit Finalized Report"
                            >
                              Edit
                            </button>
                          )}
                          <button 
                            onClick={() => handleViewReport(report._id)}
                            className="btn-action btn-view"
                            title="View Report"
                          >
                            View
                          </button>
                        </>
                      )}
                      {report.readyForPrinting && (
                        <button 
                          onClick={() => handleDownloadPDF(report)}
                          className="btn-action btn-download"
                          title="Download PDF"
                        >
                          📄 PDF
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ReportList;
