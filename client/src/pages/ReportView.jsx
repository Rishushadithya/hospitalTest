import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import ReportPrint from '../components/reports/ReportPrint';
import { generateReportPDF } from '../utils/generatePDF';
import ProtectedRoute from '../utils/ProtectedRoute';
import './ReportView.css';

const API_URL = 'http://localhost:5000/api';

const ReportView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchReport();
  }, [id]);

  const fetchReport = async () => {
    try {
      const response = await axios.get(`${API_URL}/reports/${id}`);
      setReport(response.data);
    } catch (err) {
      setError('Error loading report');
      console.error('Error fetching report:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = () => {
    const consultantName = report.reviewedBy?.consultant?.name || 
                          report.createdBy?.name || 
                          'Consultant Histopathologist';
    generateReportPDF(report, consultantName);
  };

  const handleBack = () => {
    navigate('/dashboard');
  };

  if (loading) {
    return <div className="loading">Loading report...</div>;
  }

  if (error || !report) {
    return (
      <div className="error-container">
        <p>{error || 'Report not found'}</p>
        <button onClick={handleBack}>Back to Dashboard</button>
      </div>
    );
  }

  // Get consultant name from report or use default
  const consultantName = report.reviewedBy?.consultant?.name || 
                        report.createdBy?.name || 
                        'Consultant Histopathologist';

  return (
    <ProtectedRoute>
      <div className="report-view-container">
        <div className="report-actions no-print">
          <button onClick={handleBack} className="btn-back">
            ← Back to Dashboard
          </button>
          <div className="action-buttons">
            <button onClick={handleDownloadPDF} className="btn-download">
              📄 Download PDF
            </button>
            <button onClick={handlePrint} className="btn-print">
              🖨️ Print Report
            </button>
          </div>
        </div>

        <ReportPrint report={report} consultantName={consultantName} />
      </div>
    </ProtectedRoute>
  );
};

export default ReportView;

