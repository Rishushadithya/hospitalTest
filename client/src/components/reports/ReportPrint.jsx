import './ReportPrint.css';

const ReportPrint = ({ report, consultantName = 'Consultant Histopathologist' }) => {
  const formatDate = (date) => {
    if (!date) return '';
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}.${month}.${year}`;
  };

  const formatDateShort = (date) => {
    if (!date) return '';
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = String(d.getFullYear()).slice(-2);
    return `${day}/${month}/${year}`;
  };

  return (
    <div className="report-print">
      <div className="print-header">
        <h1>DISTRICT BASE HOSPITAL - DICKOYA</h1>
        <h2>DEPARTMENT OF PATHOLOGY</h2>
        <h3>HISTOLOGY REPORT</h3>
      </div>

      <div className="report-details">
        <div className="detail-row">
          <span className="label">Lab Reference:</span>
          <span className="value">{report.labReference || ''}</span>
        </div>
        <div className="detail-row">
          <span className="label">Specimen Taken Date:</span>
          <span className="value">{formatDate(report.specimenTakenDate)}</span>
        </div>
        <div className="detail-row">
          <span className="label">Name:</span>
          <span className="value">{report.patientName || ''}</span>
        </div>
        <div className="detail-row">
          <span className="label">Age:</span>
          <span className="value">{report.age || ''}</span>
        </div>
        <div className="detail-row">
          <span className="label">Sex:</span>
          <span className="value">{report.sex ? report.sex.charAt(0).toUpperCase() + report.sex.slice(1) : ''}</span>
        </div>
        <div className="detail-row">
          <span className="label">BHT:</span>
          <span className="value">{report.bht || ''}</span>
        </div>
        <div className="detail-row">
          <span className="label">Ward:</span>
          <span className="value">{report.ward || ''}</span>
        </div>
        <div className="detail-row">
          <span className="label">Specimen received date:</span>
          <span className="value">{formatDate(report.specimenReceivedDate)}</span>
        </div>
      </div>

      <div className="divider"></div>

      <div className="report-findings">
        <div className="finding-section">
          <div className="finding-row">
            <span className="label">Specimen:</span>
            <span className="value">{report.specimenType || ''}</span>
          </div>
        </div>

        {report.macroscopicDetails && (
          <div className="finding-section">
            <div className="finding-row">
              <span className="label">Macroscopy:</span>
              <span className="value">{report.macroscopicDetails}</span>
            </div>
          </div>
        )}

        {report.microscopyFindings && (
          <div className="finding-section">
            <div className="finding-row">
              <span className="label">Microscopy:</span>
              <span className="value">{report.microscopyFindings}</span>
            </div>
          </div>
        )}

        {report.conclusion && (
          <div className="finding-section">
            <div className="finding-row">
              <span className="label">Conclusion:</span>
              <span className="value">{report.conclusion}</span>
            </div>
          </div>
        )}
      </div>

      <div className="report-footer">
        <div className="footer-left">
          <div className="footer-row">
            <span className="label">Date:</span>
            <span className="value">{formatDateShort(report.finalizedAt || report.updatedAt || new Date())}</span>
          </div>
        </div>
        <div className="footer-right">
          <div className="signature-area">
            <div className="signature-line"></div>
            <div className="signature-name">{consultantName}</div>
            <div className="signature-title">Consultant Histopathologist</div>
            <div className="signature-institution">TH Peradeniya</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportPrint;

