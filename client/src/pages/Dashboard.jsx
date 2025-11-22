import { useAuth } from '../context/AuthContext';
import MLTDashboard from '../components/dashboards/MLTDashboard';
import DoctorDashboard from '../components/dashboards/DoctorDashboard';
import ConsultantDashboard from '../components/dashboards/ConsultantDashboard';
import './Dashboard.css';

const Dashboard = () => {
  const { user } = useAuth();

  const renderDashboard = () => {
    switch (user?.role) {
      case 'mlt':
        return <MLTDashboard />;
      case 'doctor':
        return <DoctorDashboard />;
      case 'consultant':
        return <ConsultantDashboard />;
      default:
        return <div>Unknown role</div>;
    }
  };

  return (
    <div className="dashboard-container">
      {renderDashboard()}
    </div>
  );
};

export default Dashboard;

