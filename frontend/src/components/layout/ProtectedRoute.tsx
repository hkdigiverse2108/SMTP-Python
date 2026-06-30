import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore, UserRole } from '@/store/auth';

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
}

export function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { user, token } = useAuthStore();

  if (!token) {
    const isAdminRoute = allowedRoles.includes('super_admin') || allowedRoles.includes('school_admin');
    return <Navigate to={isAdminRoute ? "/adminlogin" : "/login"} replace />;
  }

  if (!user || !allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
}
