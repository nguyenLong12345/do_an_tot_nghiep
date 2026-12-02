import React from 'react';
import { Row, Col, Space } from 'antd';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  TeamOutlined,
  ProjectOutlined,
  CheckSquareOutlined,
  HistoryOutlined,
  UserAddOutlined,
  BarChartOutlined,
} from '@ant-design/icons';
import type { DashboardOverviewResponse } from '../../types/dashboard';
import { UserRole } from '../../types/auth';
import { DashboardHeader } from '../../components/features/dashboard/dashboard-header';
import { StatCard } from '../../components/features/dashboard/stat-card';
import { ProjectProgressCard } from '../../components/features/dashboard/project-progress-card';
import { StatusOverview } from '../../components/features/dashboard/status-overview';
import { ActivityList } from '../../components/features/dashboard/activity-list';
import { QuickActions } from '../../components/features/dashboard/quick-actions';

interface AdminDashboardViewProps {
  data: DashboardOverviewResponse;
  userName?: string;
  loading?: boolean;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  data,
  userName,
  loading = false,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { metrics, projectsSummary, recentActivities } = data;

  const quickActionsList = [
    {
      key: 'create-user',
      label: t('dashboard.quick_actions.create_user'),
      icon: <UserAddOutlined />,
      primary: true,
      onClick: () => navigate('/users'),
    },
    {
      key: 'view-users',
      label: t('dashboard.quick_actions.view_users'),
      icon: <TeamOutlined />,
      onClick: () => navigate('/users'),
    },
    {
      key: 'view-projects',
      label: t('dashboard.quick_actions.view_projects'),
      icon: <ProjectOutlined />,
      onClick: () => navigate('/projects'),
    },
    {
      key: 'view-tasks',
      label: t('nav.items.tasks'),
      icon: <CheckSquareOutlined />,
      onClick: () => navigate('/tasks'),
    },
    {
      key: 'view-reports',
      label: t('dashboard.quick_actions.view_reports'),
      icon: <BarChartOutlined />,
      onClick: () => navigate('/reports'),
    },
  ];

  return (
    <div>
      {/* 1. Header */}
      <DashboardHeader userName={userName} role={UserRole.ADMIN} />

      {/* 2. 4 KPI Cards Admin */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <StatCard
            title={t('dashboard.metrics.total_members')}
            value={metrics?.totalUsers ?? 0}
            icon={<TeamOutlined />}
            variant="primary"
            loading={loading}
            subtitle={<span>{t('dashboard.metrics.total_members')}</span>}
            onClick={() => navigate('/users')}
          />
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <StatCard
            title={t('dashboard.metrics.active_projects')}
            value={metrics?.activeProjects ?? 0}
            icon={<ProjectOutlined />}
            variant="success"
            loading={loading}
            subtitle={
              <span>
                {metrics?.activeProjects ?? 0} / {metrics?.totalProjects ?? 0}
              </span>
            }
            onClick={() => navigate('/projects?status=IN_PROGRESS')}
          />
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <StatCard
            title={t('dashboard.metrics.total_tasks')}
            value={metrics?.totalTasks ?? 0}
            icon={<CheckSquareOutlined />}
            variant="default"
            loading={loading}
            subtitle={
              <span>
                {metrics?.completedTasks ?? 0} {t('common.status.done').toLowerCase()}
              </span>
            }
            onClick={() => navigate('/tasks')}
          />
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <StatCard
            title={t('dashboard.widgets.recent_activity')}
            value={metrics?.todayActivities ?? (Array.isArray(recentActivities) ? recentActivities.length : 0)}
            icon={<HistoryOutlined />}
            variant="default"
            loading={loading}
            subtitle={<span>{t('activity.title')}</span>}
            onClick={() => navigate('/activities')}
          />
        </Col>
      </Row>

      {/* 3. Main Content */}
      <Row gutter={[20, 20]}>
        <Col xs={24} lg={15}>
          <Space orientation="vertical" size={20} style={{ width: '100%', display: 'flex' }}>
            <ProjectProgressCard
              title={t('dashboard.widgets.project_progress')}
              projects={projectsSummary}
              loading={loading}
              showManager={false}
              viewAllLink="/projects"
              emptyText={t('dashboard.widgets.no_projects')}
            />

            <StatusOverview
              title={t('dashboard.widgets.status_overview')}
              total={metrics?.totalTasks ?? 0}
              completed={metrics?.completedTasks ?? 0}
              inProgress={metrics?.inProgressTasks ?? 0}
              todo={metrics?.todoTasks ?? 0}
              overdue={metrics?.overdueTasks ?? 0}
              loading={loading}
            />
          </Space>
        </Col>

        <Col xs={24} lg={9}>
          <Space orientation="vertical" size={20} style={{ width: '100%', display: 'flex' }}>
            <QuickActions
              title={t('dashboard.widgets.quick_actions')}
              actions={quickActionsList}
            />

            <ActivityList
              title={t('dashboard.widgets.recent_activity')}
              activities={recentActivities}
              loading={loading}
              emptyText={t('dashboard.widgets.no_activities')}
            />
          </Space>
        </Col>
      </Row>
    </div>
  );
};
