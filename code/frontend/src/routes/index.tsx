import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthLayout } from '../layouts/auth-layout';
import { MainLayout } from '../layouts/main-layout';
import { ProtectedRoute } from '../components/protected-route';
import { LoginPage } from '../pages/auth/login-page';
import { ForgotPasswordPage } from '../pages/auth/forgot-password-page';
import { ResetPasswordPage } from '../pages/auth/reset-password-page';
import { DashboardPage } from '../pages/dashboard/dashboard-page';
import { UserManagementPage } from '../pages/users/user-management-page';
import { ProjectsPage } from '../pages/projects/projects-page';
import { ProjectDetailPage } from '../pages/projects/project-detail-page';
import { TasksPage } from '../pages/tasks/tasks-page';
import { ProfilePage } from '../pages/profile/profile-page';
import { NotificationsPage } from '../pages/notifications/notifications-page';
import { ChangePasswordPage } from '../pages/profile/change-password-page';
import { ReportsPage } from '../pages/reports/reports-page';
import { DeadlineExtensionsPage } from '../pages/extensions/deadline-extensions-page';
import { ActivityLogsPage } from '../pages/activities/activity-logs-page';
import { RoadmapOverviewPage } from '../pages/roadmap/roadmap-overview-page';
import { UserRole } from '../types/auth';

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Public Auth Routes */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Route>

      {/* Authenticated Routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/:id" element={<ProjectDetailPage />} />
          <Route path="/tasks" element={<TasksPage />} />
          <Route path="/roadmap" element={<RoadmapOverviewPage />} />
          <Route path="/extensions" element={<DeadlineExtensionsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/change-password" element={<ChangePasswordPage />} />
          
          {/* Admin & PM Routes */}
          <Route element={<ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.PM]} />}>
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/activities" element={<ActivityLogsPage />} />
            <Route path="/users" element={<UserManagementPage />} />
          </Route>

          <Route path="/" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};
