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

const DoctorDashboard = () => {
  const { user, logout } = useAuth();
  const [reports, setReports] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchReports();
    fetchStats();

    const socket = io(SOCKET_URL);
    
    socket.on('reportsUpdated', (updatedReports) => {
      setReports(updatedReports);
      fetchStats();
    });

    socket.on('reportUpdated', (updatedReport) => {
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
      await axios.put(`${API_URL}/reports/${report._id}`, { status: newStatus });
      fetchReports();
      fetchStats();
    } catch (error) {
      console.error('Error updating status:', error);
      alert('Error updating status: ' + (error.response?.data?.message || error.message));
    }
  };

  const filteredReports = filter === 'all' 
    ? reports 
    : reports.filter(r => {
        if (filter === 'registered') {
          return r.status === 'registered';
        }
        if (filter === 'pending_microscopy') {
          return r.status === 'pending_microscopy';
        }
        if (filter === 'need_more_clarifications') {
          return r.status === 'need_more_clarifications';
        }
        return r.status === filter;
      });

  return (
    <div className="dashboard-base">
      <header className="dashboard-header">
        <div className="header-content">
          <div>
            <h1>Doctor Dashboard</h1>
            <p>Department of Pathology & Histology</p>
          </div>
          <div className="header-actions">
            <span className="user-info">Welcome, Dr. {user?.name}</span>
            <button onClick={logout} className="logout-btn">Logout</button>
          </div>
        </div>
      </header>

      <main className="dashboard-main">
        <StatsCards stats={stats} role="doctor" />

        <div className="dashboard-actions">
          <button onClick={() => { setSelectedReport(null); setShowForm(true); }} className="btn-primary">
            + Create New Report
          </button>
        </div>

        <div className="filter-section">
          <button 
            className={filter === 'all' ? 'filter-btn active' : 'filter-btn'}
            onClick={() => setFilter('all')}
          >
            All Reports
          </button>
          <button 
            className={filter === 'registered' ? 'filter-btn active' : 'filter-btn'}
            onClick={() => setFilter('registered')}
          >
            Pending Macroscopic
          </button>
          <button 
            className={filter === 'pending_microscopy' ? 'filter-btn active' : 'filter-btn'}
            onClick={() => setFilter('pending_microscopy')}
          >
            Pending Microscopy
          </button>
          <button 
            className={filter === 'need_more_clarifications' ? 'filter-btn active' : 'filter-btn'}
            onClick={() => setFilter('need_more_clarifications')}
          >
            Need More Clarifications
          </button>
        </div>

        {showForm && (
          <ReportForm
            report={selectedReport}
            onClose={handleFormClose}
            role="doctor"
          />
        )}

        <ReportList
          reports={filteredReports}
          loading={loading}
          onEdit={handleEditReport}
          role="doctor"
        />
      </main>
    </div>
  );
};

export default DoctorDashboard;

