import React, { useState, useEffect, useCallback } from 'react';
import { Card, Skeleton, Result, Button } from 'antd';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/use-auth';
import { useSocket } from '../../hooks/use-socket';
import { dashboardService } from '../../services/dashboard.service';
import type { DashboardOverviewResponse } from '../../types/dashboard';
import { UserRole } from '../../types/auth';
import { AdminDashboardView } from './admin-dashboard-view';
import { PmDashboardView } from './pm-dashboard-view';
import { MemberDashboardView } from './member-dashboard-view';

export const DashboardPage: React.FC = () => {
  const { t } = useTranslation();
  const { user, role } = useAuth();
  const socket = useSocket();

  const [data, setData] = useState<DashboardOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOverview = useCallback(async () => {
    try {
      setError(null);
      const res = await dashboardService.getOverview();
      setData(res);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response
          ?.data?.message || t('common.messages.network_error');
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  // Lắng nghe các sự kiện socket realtime để cập nhật dữ liệu tự động
  useEffect(() => {
    if (!socket) return;

    const handleRealtimeUpdate = () => {
      fetchOverview();
    };

    socket.on('task:status-changed', handleRealtimeUpdate);
    socket.on('task:status_changed', handleRealtimeUpdate);
    socket.on('task:updated', handleRealtimeUpdate);
    socket.on('task:assigned', handleRealtimeUpdate);
    socket.on('task:created', handleRealtimeUpdate);
    socket.on('task:deleted', handleRealtimeUpdate);
    socket.on('deadline:requested', handleRealtimeUpdate);
    socket.on('deadline:responded', handleRealtimeUpdate);
    socket.on('project:updated', handleRealtimeUpdate);

    return () => {
      socket.off('task:status-changed', handleRealtimeUpdate);
      socket.off('task:status_changed', handleRealtimeUpdate);
      socket.off('task:updated', handleRealtimeUpdate);
      socket.off('task:assigned', handleRealtimeUpdate);
      socket.off('task:created', handleRealtimeUpdate);
      socket.off('task:deleted', handleRealtimeUpdate);
      socket.off('deadline:requested', handleRealtimeUpdate);
      socket.off('deadline:responded', handleRealtimeUpdate);
      socket.off('project:updated', handleRealtimeUpdate);
    };
  }, [socket, fetchOverview]);

  if (loading && !data) {
    return (
      <div style={{ padding: '8px 0' }}>
        <Skeleton active paragraph={{ rows: 2 }} style={{ marginBottom: 24 }} />
        <Skeleton.Node active style={{ width: '100%', height: 120, marginBottom: 24 }} />
        <Skeleton active paragraph={{ rows: 8 }} />
      </div>
    );
  }

  if (error && !data) {
    return (
      <Card
        style={{
          borderRadius: 10,
          border: '1px solid #e2e8f0',
          marginTop: 20,
        }}
      >
        <Result
          status="500"
          title="Không thể tải Bảng điều khiển"
          subTitle={error}
          extra={
            <Button type="primary" onClick={fetchOverview}>
              Thử lại
            </Button>
          }
        />
      </Card>
    );
  }

  // Fallback empty data structure if somehow null
  const currentData: DashboardOverviewResponse = data || {
    role: role || UserRole.MEMBER,
    metrics: {
      totalProjects: 0,
      activeProjects: 0,
      completedProjects: 0,
      totalTasks: 0,
      todoTasks: 0,
      inProgressTasks: 0,
      completedTasks: 0,
      overdueTasks: 0,
      upcomingDeadlines: 0,
    },
    taskDistribution: {
      byStatus: { todo: 0, inProgress: 0, done: 0 },
      byPriority: { low: 0, medium: 0, high: 0, urgent: 0 },
    },
    projectsSummary: [],
    priorityTasks: [],
    recentActivities: [],
  };

  const userName = user?.fullName || 'Người dùng';

  // Điều phối view theo đúng role của người dùng
  if (role === UserRole.ADMIN) {
    return (
      <AdminDashboardView
        data={currentData}
        userName={userName}
        loading={loading}
      />
    );
  }

  if (role === UserRole.PM) {
    return (
      <PmDashboardView
        data={currentData}
        userName={userName}
        loading={loading}
      />
    );
  }

  return (
    <MemberDashboardView
      data={currentData}
      userName={userName}
      loading={loading}
    />
  );
};
