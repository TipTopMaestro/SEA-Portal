import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ROUTE_ROLES } from './config/permissions';
import { NotificationProvider } from './context/NotificationContext';
import ProtectedRoute from './layouts/ProtectedRoute';
import AppLayout from './layouts/AppLayout';

// Pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import DashboardPage from './pages/dashboard/DashboardPage';
import ProfilePage from './pages/profile/ProfilePage';
import HRManagementPage from './pages/hr/HRManagementPage';
import MembershipPage from './pages/membership/MembershipPage';
import TryoutsPage from './pages/tryouts/TryoutsPage';
import AttendancePage from './pages/attendance/AttendancePage';
import FinancePage from './pages/finance/FinancePage';
import AuditLogsPage from './pages/audit/AuditLogsPage';
import UnauthorizedPage from './pages/UnauthorizedPage';
import NotFoundPage from './pages/NotFoundPage';

function App() {
  return (
    <BrowserRouter>
      <NotificationProvider>
        <AuthProvider>
          <Routes>
            {/* Public Auth Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/unauthorized" element={<UnauthorizedPage />} />

            {/* Protected Core Application Shell */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              {/* Default redirect to Dashboard */}
              <Route index element={<Navigate to="/dashboard" replace />} />

              {/* Module 6: Dashboards & Role Analytics - Accessible to all authenticated users */}
              <Route path="dashboard" element={<DashboardPage />} />

              {/* Personal profile */}
              <Route
                path="profile"
                element={
                  <ProtectedRoute allowedRoles={ROUTE_ROLES['/profile']}>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />

              {/* Module 1: Account & RBAC Management */}
              <Route
                path="hr"
                element={
                  <ProtectedRoute allowedRoles={ROUTE_ROLES['/hr']}>
                    <HRManagementPage />
                  </ProtectedRoute>
                }
              />

              {/* Module 2: Registration & Membership */}
              <Route
                path="membership"
                element={
                  <ProtectedRoute allowedRoles={ROUTE_ROLES['/membership']}>
                    <MembershipPage />
                  </ProtectedRoute>
                }
              />

              {/* Module 3: Tryout Evaluation & Queueing */}
              <Route
                path="tryouts"
                element={
                  <ProtectedRoute allowedRoles={ROUTE_ROLES['/tryouts']}>
                    <TryoutsPage />
                  </ProtectedRoute>
                }
              />

              {/* Module 4: QR-Code Attendance */}
              <Route
                path="attendance"
                element={
                  <ProtectedRoute allowedRoles={ROUTE_ROLES['/attendance']}>
                    <AttendancePage />
                  </ProtectedRoute>
                }
              />

              {/* Module 5: Finance Tracking & Approvals */}
              <Route
                path="finance"
                element={
                  <ProtectedRoute allowedRoles={ROUTE_ROLES['/finance']}>
                    <FinancePage />
                  </ProtectedRoute>
                }
              />

              {/* Audit Logs */}
              <Route
                path="audit"
                element={
                  <ProtectedRoute allowedRoles={ROUTE_ROLES['/audit']}>
                    <AuditLogsPage />
                  </ProtectedRoute>
                }
              />
            </Route>

            {/* 404 Catch-All */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AuthProvider>
      </NotificationProvider>
    </BrowserRouter>
  );
}

export default App;
