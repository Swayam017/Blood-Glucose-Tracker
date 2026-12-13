import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoadingState from './LoadingState';

export default function PublicOnlyRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="full-page-loader">
        <LoadingState label="Loading..." />
      </div>
    );
  }

  if (user) {
    const fromPath = location.state?.from?.pathname;
    const destination =
      user.role === 'doctor'
        ? fromPath?.startsWith('/doctor')
          ? fromPath
          : '/doctor'
        : fromPath && !fromPath.startsWith('/doctor')
          ? fromPath
          : '/';
    return <Navigate to={destination} replace />;
  }

  return <Outlet />;
}
