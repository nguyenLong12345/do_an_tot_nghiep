import React from 'react';
import { Row, Col, Space } from 'antd';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ProjectOutlined,
  CheckSquareOutlined,
  AlertOutlined,
  ClockCircleOutlined,
  PlusOutlined,
  CompassOutlined,
  CarryOutOutlined,
} from '@ant-design/icons';
import type { DashboardOverviewResponse } from '../../types/dashboard';
import { UserRole } from '../../types/auth';
import { DashboardHeader } from '../../components/features/dashboard/dashboard-header';
import { StatCard } from '../../components/features/dashboard/stat-card';
import { ProjectProgressCard } from '../../components/features/dashboard/project-progress-card';
import { StatusOverview } from '../../components/features/dashboard/status-overview';
import { ActivityList } from '../../components/features/dashboard/activity-list';
import { QuickActions } from '../../components/features/dashboard/quick-actions';
import { PmAttentionSection } from '../../components/features/dashboard/pm-attention-section';

interface PmDashboardViewProps {
  data: DashboardOverviewResponse;
  userName?: string;
  loading?: boolean;
}

export const PmDashboardView: React.FC<PmDashboardViewProps> = ({
  data,
  userName,
  loading = false,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { metrics, projectsSummary, recentActivities } = data;

  const quickActionsList = [
    {
      key: 'create-project',
      label: t('dashboard.quick_actions.create_project'),
      icon: <PlusOutlined />,
      primary: true,
      onClick: () => navigate('/projects'),
    },
    {
      key: 'create-task',
      label: t('dashboard.quick_actions.create_task'),
      icon: <CheckSquareOutlined />,
      onClick: () => navigate('/tasks'),
    },
    {
      key: 'view-requests',
      label: t('dashboard.quick_actions.view_extensions'),
      icon: <ClockCircleOutlined />,
      badge: metrics?.pendingExtensions ?? 0,
      onClick: () => navigate('/extensions?status=PENDING'),
    },
    {
      key: 'view-roadmap',
      label: t('dashboard.quick_actions.view_roadmap'),
      icon: <CompassOutlined />,
      onClick: () => navigate('/roadmap'),
    },
  ];

  return (
    <div>
      {/* 1. Header */}
      <DashboardHeader userName={userName} role={UserRole.PM} />

      {/* 2. 4 KPI Cards PM */}
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        <Col xs={24} sm={12} lg={6}>
          <StatCard
            title={t('dashboard.metrics.total_projects')}
            value={metrics?.totalProjects ?? 0}
            icon={<ProjectOutlined />}
            variant="primary"
            loading={loading}
            subtitle={
              <span>
                {metrics?.activeProjects ?? 0} {t('dashboard.metrics.active_projects').toLowerCase()}
              </span>
            }
            onClick={() => navigate('/projects')}
          />
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <StatCard
            title={t('dashboard.metrics.total_tasks')}
            value={metrics?.totalTasks ?? 0}
            icon={<CarryOutOutlined />}
            variant="default"
            loading={loading}
            subtitle={
              <span>
                {metrics?.inProgressTasks ?? 0} {t('common.status.in_progress').toLowerCase()}
              </span>
            }
            onClick={() => navigate('/tasks')}
          />
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <StatCard
            title={t('dashboard.metrics.overdue_tasks')}
            value={metrics?.overdueTasks ?? 0}
            icon={<AlertOutlined />}
            variant={(metrics?.overdueTasks ?? 0) > 0 ? 'danger' : 'default'}
            loading={loading}
            subtitle={
              (metrics?.overdueTasks ?? 0) > 0 ? (
                <span>{t('common.performance.needs_attention')}</span>
              ) : (
                <span>0 {t('common.dates.overdue').toLowerCase()}</span>
              )
            }
            onClick={() => navigate('/tasks?overdue=true')}
          />
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <StatCard
            title={t('dashboard.metrics.pending_extensions')}
            value={metrics?.pendingExtensions ?? 0}
            icon={<ClockCircleOutlined />}
            variant={(metrics?.pendingExtensions ?? 0) > 0 ? 'warning' : 'default'}
            loading={loading}
            subtitle={
              (metrics?.pendingExtensions ?? 0) > 0 ? (
                <span>{t('common.status.pending')}</span>
              ) : (
                <span>0 {t('common.status.pending').toLowerCase()}</span>
              )
            }
            onClick={() => navigate('/extensions')}
          />
        </Col>
      </Row>

      {/* 3. Khu vực CẦN CHÚ Ý */}
      <PmAttentionSection
        overdueTasks={metrics?.overdueTasks ?? 0}
        upcomingDeadlines={metrics?.upcomingDeadlines ?? 0}
        pendingExtensions={metrics?.pendingExtensions ?? 0}
        projects={projectsSummary}
      />

      {/* 4. Main Grid */}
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
