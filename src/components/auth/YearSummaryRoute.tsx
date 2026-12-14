import { Navigate } from 'react-router-dom';
import { useYearSummaryVisibility } from '../../hooks/useYearSummaryVisibility';
import { useAppSelector } from '../../store/hooks';
import { UserRole } from '../../types/auth.types';

interface YearSummaryRouteProps {
  children: React.ReactNode;
}

export const YearSummaryRoute = ({ children }: YearSummaryRouteProps) => {
  const { isAuthenticated, user, isLoading: authLoading } = useAppSelector((state) => state.auth);
  const { canView, isLoading } = useYearSummaryVisibility();

  if (authLoading || (user && (user.role === UserRole.ADMIN || user.role === UserRole.EMPLOYEE) && isLoading)) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role === UserRole.DISPATCHER) {
    return <Navigate to="/work/shipments" replace />;
  }

  if (user.role === UserRole.ADMIN) {
    return <>{children}</>;
  }

  if (user.role === UserRole.EMPLOYEE && canView) {
    return <>{children}</>;
  }

  if (user.role === UserRole.EMPLOYEE) {
    return <Navigate to="/work/records" replace />;
  }

  return <Navigate to="/login" replace />;
};
