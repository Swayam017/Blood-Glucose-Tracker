import { Route, Routes, Navigate } from 'react-router-dom';
import AppLayout from './components/AppLayout';
import ProtectedRoute from './components/ProtectedRoute';
import PublicOnlyRoute from './components/PublicOnlyRoute';
import DoctorRoute from './components/DoctorRoute';
import DashboardPage from './pages/DashboardPage';
import LoginPage from './pages/LoginPage';
import NotFoundPage from './pages/NotFoundPage';
import ReadingsPage from './pages/ReadingsPage';
import RegisterPage from './pages/RegisterPage';
import ReportsPage from './pages/ReportsPage';
import DoctorDashboardPage from './pages/DoctorDashboardPage';
import DoctorPatientPage from './pages/DoctorPatientPage';
import { useAuth } from './context/AuthContext';

function RoleBasedHome() {
  const { user } = useAuth();

  if (user?.role === 'doctor') {
    return <Navigate to="/doctor" replace />;
  }

  return <DashboardPage />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<RoleBasedHome />} />
          <Route path="readings" element={<ReadingsPage />} />
          <Route path="reports" element={<ReportsPage />} />

          <Route element={<DoctorRoute />}>
            <Route path="doctor" element={<DoctorDashboardPage />} />
            <Route path="doctor/patients/:patientId" element={<DoctorPatientPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
