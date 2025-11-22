import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import axios from 'axios';
import { io } from 'socket.io-client';
import ReportForm from '../reports/ReportForm';
import ReportList from '../reports/ReportList';
import StatsCards from '../common/StatsCards';
import './DashboardBase.css';

const API_URL = 'http://localhost:5000/api';
const SOCKET_URL = 'http://localhost:5000';

const MLTDashboard = () => {
  const { user, logout } = useAuth();
  const [reports, setReports] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);

  useEffect(() => {
    fetchReports();
    fetchStats();

    // Socket.io connection
    const socket = io(SOCKET_URL);
    
    socket.on('reportsUpdated', (updatedReports) => {
      setReports(updatedReports);
      fetchStats();
    });

    socket.on('reportCreated', (newReport) => {
      fetchReports();
      fetchStats();
    });

    socket.on('reportUpdated', (updatedReport) => {
      fetchReports();
      fetchStats();
    });

    socket.on('reportDeleted', (reportId) => {
      fetchReports();
      fetchStats();
    });

    return () => socket.disconnect();
  }, []);

  const fetchReports = async () => {
    try {
      const response = await axios.get(`${API_URL}/reports`);
      setReports(response.data);
    } catch (error) {
      console.error('Error fetching reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API_URL}/reports/dashboard/stats`);
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handleCreateReport = () => {
    setSelectedReport(null);
    setShowForm(true);
  };

  const handleEditReport = (report) => {
    setSelectedReport(report);
    setShowForm(true);
  };

  const handleFormClose = () => {
    setShowForm(false);
    setSelectedReport(null);
    fetchReports();
    fetchStats();
  };

  const handleStatusChange = async (report, newStatus) => {
    try {
      const updateData = { status: newStatus };
      await axios.put(`${API_URL}/reports/${report._id}`, updateData);
      fetchReports();
      fetchStats();
    } catch (error) {
      console.error('Error updating status:', error);
      alert('Error updating status: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleDeleteReport = async (report) => {
    try {
      await axios.delete(`${API_URL}/reports/${report._id}`);
      fetchReports();
      fetchStats();
    } catch (error) {
      console.error('Error deleting report:', error);
      alert('Error deleting report: ' + (error.response?.data?.message || error.message));
    }
  };

  return (
    <div className="dashboard-base">
      <header className="dashboard-header">
        <div className="header-content">
          <div>
            <h1>MLT Dashboard</h1>
            <p>Department of Pathology & Histology</p>
          </div>
          <div className="header-actions">
            <span className="user-info">Welcome, {user?.name}</span>
            <button onClick={logout} className="logout-btn">Logout</button>
          </div>
        </div>
      </header>

      <main className="dashboard-main">
        <StatsCards stats={stats} role="mlt" />

        <div className="dashboard-actions">
          <button onClick={handleCreateReport} className="btn-primary">
            + Create New Report
          </button>
        </div>

        {showForm && (
          <ReportForm
            report={selectedReport}
            onClose={handleFormClose}
            role="mlt"
          />
        )}

        <ReportList
          reports={reports}
          loading={loading}
          onEdit={handleEditReport}
          onStatusChange={handleStatusChange}
          onDelete={handleDeleteReport}
          role="mlt"
        />
      </main>
    </div>
  );
};

export default MLTDashboard;

