import './StatsCards.css';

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

const StatsCards = ({ stats, role }) => {
  return (
    <div className="stats-cards">
      <div className="stat-card">
        <div className="stat-value">{stats.total || 0}</div>
        <div className="stat-label">Total Reports</div>
      </div>

      <div className="stat-card" style={{ borderLeft: `4px solid #ffc107` }}>
        <div className="stat-value">{stats.pending || 0}</div>
        <div className="stat-label">Pending</div>
      </div>

      <div className="stat-card" style={{ borderLeft: `4px solid ${getStatusColor('registered')}` }}>
        <div className="stat-value">{stats.registered || 0}</div>
        <div className="stat-label">{getStatusLabel('registered')}</div>
      </div>

      <div className="stat-card" style={{ borderLeft: `4px solid ${getStatusColor('pending_microscopy')}` }}>
        <div className="stat-value">{stats.pendingMicroscopy || 0}</div>
        <div className="stat-label">{getStatusLabel('pending_microscopy')}</div>
      </div>

      <div className="stat-card" style={{ borderLeft: `4px solid ${getStatusColor('add_processing')}` }}>
        <div className="stat-value">{stats.addProcessing || 0}</div>
        <div className="stat-label">{getStatusLabel('add_processing')}</div>
      </div>

      <div className="stat-card" style={{ borderLeft: `4px solid ${getStatusColor('need_more_clarifications')}` }}>
        <div className="stat-value">{stats.needMoreClarifications || 0}</div>
        <div className="stat-label">{getStatusLabel('need_more_clarifications')}</div>
      </div>

      <div className="stat-card" style={{ borderLeft: `4px solid ${getStatusColor('need_conclusions')}` }}>
        <div className="stat-value">{stats.needConclusions || 0}</div>
        <div className="stat-label">{getStatusLabel('need_conclusions')}</div>
      </div>

      <div className="stat-card" style={{ borderLeft: `4px solid ${getStatusColor('need_to_finalize')}` }}>
        <div className="stat-value">{stats.needToFinalize || 0}</div>
        <div className="stat-label">{getStatusLabel('need_to_finalize')}</div>
      </div>

      <div className="stat-card" style={{ borderLeft: `4px solid ${getStatusColor('finalized')}` }}>
        <div className="stat-value">{stats.finalized || 0}</div>
        <div className="stat-label">{getStatusLabel('finalized')}</div>
      </div>
    </div>
  );
};

export default StatsCards;

