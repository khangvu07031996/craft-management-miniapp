import { Navigate } from 'react-router-dom';
import { useAppSelector } from '../../store/hooks';
import { UserRole } from '../../types/auth.types';

interface ShipmentRouteProps {
  children: React.ReactNode;
}

export const ShipmentRoute = ({ children }: ShipmentRouteProps) => {
  const { isAuthenticated, user, isLoading } = useAppSelector((state) => state.auth);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role === UserRole.ADMIN || user.role === UserRole.DISPATCHER) {
    return <>{children}</>;
  }

  if (user.role === UserRole.EMPLOYEE) {
    return <Navigate to="/work/records" replace />;
  }

  return <Navigate to="/login" replace />;
};
