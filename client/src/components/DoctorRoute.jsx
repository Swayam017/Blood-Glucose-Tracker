import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function DoctorRoute() {
  const { user } = useAuth();

  if (user?.role !== 'doctor') {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
