import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAppDispatch } from './store/hooks';
import { checkAuth } from './store/slices/authSlice';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AdminRoute } from './components/auth/AdminRoute';
import { EmployeeRoute } from './components/auth/EmployeeRoute';
import { YearSummaryRoute } from './components/auth/YearSummaryRoute';
import { ShipmentRoute } from './components/auth/ShipmentRoute';
import { RedirectToRolePage } from './components/common/RedirectToRolePage';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { EmployeeListPage } from './pages/EmployeeListPage';
import { EmployeeDetailPage } from './pages/EmployeeDetailPage';
import { WorkTypePage } from './pages/WorkTypePage';
import { WorkItemPage } from './pages/WorkItemPage';
import { WorkItemDetailPage } from './pages/WorkItemDetailPage';
import { MaterialIntakePage } from './pages/MaterialIntakePage';
import { WorkRecordPage } from './pages/WorkRecordPage';
import { MonthlySalaryPage } from './pages/MonthlySalaryPage';
import { WorkReportPage } from './pages/WorkReportPage';
import { TopPerformersPage } from './pages/TopPerformersPage';
import { YearSummaryPage } from './pages/YearSummaryPage';
import { OvertimeConfigPage } from './pages/OvertimeConfigPage';
import { BeoQuotePage } from './pages/BeoQuotePage';
import { DealerPage } from './pages/DealerPage';
import { SteelCustomerPage } from './pages/SteelCustomerPage';
import { ShipmentPage } from './pages/ShipmentPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ErrorBoundary } from './components/common/ErrorBoundary';

function App() {
  const dispatch = useAppDispatch();

  // Check authentication status on app mount
  useEffect(() => {
    dispatch(checkAuth());
  }, [dispatch]);

  return (
    <ErrorBoundary>
      <Router>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <AdminRoute>
                  <DashboardPage />
                </AdminRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/employees"
            element={
              <ProtectedRoute>
                <AdminRoute>
                  <EmployeeListPage />
                </AdminRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/employees/:id"
            element={
              <ProtectedRoute>
                <AdminRoute>
                  <EmployeeDetailPage />
                </AdminRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/work/types"
            element={
              <ProtectedRoute>
                <AdminRoute>
                  <WorkTypePage />
                </AdminRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/work/overtime-configs"
            element={
              <ProtectedRoute>
                <AdminRoute>
                  <OvertimeConfigPage />
                </AdminRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/work/items"
            element={
              <ProtectedRoute>
                <AdminRoute>
                  <WorkItemPage />
                </AdminRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/work/customers"
            element={
              <ProtectedRoute>
                <AdminRoute>
                  <SteelCustomerPage />
                </AdminRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/materials"
            element={
              <ProtectedRoute>
                <AdminRoute>
                  <MaterialIntakePage />
                </AdminRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/work/items/:id"
            element={
              <ProtectedRoute>
                <AdminRoute>
                  <WorkItemDetailPage />
                </AdminRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/work/bot-chat"
            element={
              <ProtectedRoute>
                <AdminRoute>
                  <Navigate to="/work/items?chat=1" replace />
                </AdminRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/work/shipments"
            element={
              <ProtectedRoute>
                <ShipmentRoute>
                  <ShipmentPage />
                </ShipmentRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/work/records"
            element={
              <ProtectedRoute>
                <EmployeeRoute>
                  <WorkRecordPage />
                </EmployeeRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/work/salaries"
            element={
              <ProtectedRoute>
                <AdminRoute>
                  <MonthlySalaryPage />
                </AdminRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/work/reports"
            element={
              <ProtectedRoute>
                <AdminRoute>
                  <WorkReportPage />
                </AdminRoute>
              </ProtectedRoute>
            }
          />
          <Route path="/beo/quotes" element={<Navigate to="/thu-cong/quotes" replace />} />
          <Route
            path="/thu-cong/quotes"
            element={
              <ProtectedRoute>
                <AdminRoute>
                  <BeoQuotePage />
                </AdminRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/thu-cong/dealers"
            element={
              <ProtectedRoute>
                <AdminRoute>
                  <DealerPage />
                </AdminRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/work/year-summary"
            element={
              <ProtectedRoute>
                <YearSummaryRoute>
                  <YearSummaryPage />
                </YearSummaryRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/work/top-performers"
            element={
              <ProtectedRoute>
                <AdminRoute>
                  <TopPerformersPage />
                </AdminRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <RedirectToRolePage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Router>
    </ErrorBoundary>
  );
}

export default App;
