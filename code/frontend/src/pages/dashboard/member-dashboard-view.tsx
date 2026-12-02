import React from 'react';
import { Row, Col, Space } from 'antd';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  CalendarOutlined,
  ClockCircleOutlined,
  AlertOutlined,
  CheckSquareOutlined,
  ProjectOutlined,
  CompassOutlined,
} from '@ant-design/icons';
import type { DashboardOverviewResponse } from '../../types/dashboard';
import { UserRole } from '../../types/auth';
import { DashboardHeader } from '../../components/features/dashboard/dashboard-header';
import { StatCard } from '../../components/features/dashboard/stat-card';
import { TaskList } from '../../components/features/dashboard/task-list';
import { StatusOverview } from '../../components/features/dashboard/status-overview';
import { ProjectProgressCard } from '../../components/features/dashboard/project-progress-card';
import { UpcomingDeadline } from '../../components/features/dashboard/upcoming-deadline';
import { QuickActions } from '../../components/features/dashboard/quick-actions';

interface MemberDashboardViewProps {
  data: DashboardOverviewResponse;
  userName?: string;
  loading?: boolean;
}

export const MemberDashboardView: React.FC<MemberDashboardViewProps> = ({
  data,
  userName,
  loading = false,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { metrics, priorityTasks, projectsSummary } = data;

  const quickActionsList = [
    {
      key: 'my-tasks',
      label: t('nav.items.my_tasks'),
      icon: <CheckSquareOutlined />,
      primary: true,
      onClick: () => navigate('/tasks'),
    },
    {
      key: 'my-projects',
      label: t('nav.items.my_projects'),
      icon: <ProjectOutlined />,
      onClick: () => navigate('/projects'),
    },
    {
      key: 'view-roadmap',
      label: t('nav.items.roadmap'),
      icon: <CompassOutlined />,
      onClick: () => navigate('/roadmap'),
    },
    {
      key: 'my-extensions',
      label: t('nav.items.my_extensions'),
      icon: <ClockCircleOutlined />,
      onClick: () => navigate('/extensions'),
    },
  ];

  return (
    <div>
      {/* 1. Header Member */}
      <DashboardHeader userName={userName} role={UserRole.MEMBER} />

      {/* 2. 4 KPI Cards Cá Nhân Của Member */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <StatCard
            title={t('common.dates.today')}
            value={metrics?.todayTasks ?? 0}
            icon={<CalendarOutlined />}
            variant={(metrics?.todayTasks ?? 0) > 0 ? 'warning' : 'default'}
            loading={loading}
            subtitle={
              (metrics?.todayTasks ?? 0) > 0 ? (
                <span>{t('common.dates.due_date')}</span>
              ) : (
                <span>0 {t('common.dates.today').toLowerCase()}</span>
              )
            }
            onClick={() => navigate('/tasks')}
          />
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <StatCard
            title={t('common.status.in_progress')}
            value={metrics?.inProgressTasks ?? 0}
            icon={<ClockCircleOutlined />}
            variant="primary"
            loading={loading}
            subtitle={
              <span>
                {metrics?.todoTasks ?? 0} {t('common.status.todo').toLowerCase()}
              </span>
            }
            onClick={() => navigate('/tasks?status=IN_PROGRESS')}
          />
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <StatCard
            title={t('dashboard.widgets.upcoming_deadlines')}
            value={metrics?.upcomingDeadlines ?? 0}
            icon={<CalendarOutlined />}
            variant="default"
            loading={loading}
            subtitle={<span>7 {t('common.dates.days_left', { count: 7 }).toLowerCase()}</span>}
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
      </Row>

      {/* 3. Main Grid */}
      <Row gutter={[20, 20]}>
        <Col xs={24} lg={15}>
          <Space orientation="vertical" size={20} style={{ width: '100%', display: 'flex' }}>
            <TaskList
              title={t('dashboard.widgets.my_tasks')}
              tasks={priorityTasks}
              loading={loading}
              viewAllLink="/tasks"
              emptyText={t('dashboard.widgets.no_tasks')}
            />

            <ProjectProgressCard
              title={t('nav.items.my_projects')}
              projects={projectsSummary}
              loading={loading}
              showManager={false}
              viewAllLink="/projects"
              emptyText={t('dashboard.widgets.no_projects')}
            />
          </Space>
        </Col>

        <Col xs={24} lg={9}>
          <Space orientation="vertical" size={20} style={{ width: '100%', display: 'flex' }}>
            <StatusOverview
              title={t('dashboard.widgets.status_overview')}
              total={metrics?.totalTasks ?? 0}
              completed={metrics?.completedTasks ?? 0}
              inProgress={metrics?.inProgressTasks ?? 0}
              todo={metrics?.todoTasks ?? 0}
              overdue={metrics?.overdueTasks ?? 0}
              loading={loading}
            />

            <UpcomingDeadline
              title={t('dashboard.widgets.upcoming_deadlines')}
              tasks={priorityTasks}
              loading={loading}
            />

            <QuickActions
              title={t('dashboard.widgets.quick_actions')}
              actions={quickActionsList}
            />
          </Space>
        </Col>
      </Row>
    </div>
  );
};
