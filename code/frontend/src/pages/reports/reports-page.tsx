import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Card,
  Row,
  Col,
  Table,
  Select,
  DatePicker,
  Button,
  Space,
  Typography,
  Progress,
  Tag,
  Skeleton,
  Empty,
  Tooltip,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  ReloadOutlined,
  ArrowRightOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import dayjs, { Dayjs } from 'dayjs';
import { useTranslation } from 'react-i18next';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  BarChart,
  Bar,
} from 'recharts';

import { useAuth } from '../../hooks/use-auth';
import { reportService } from '../../services/report.service';
import { projectService } from '../../services/project.service';
import { userService } from '../../services/user.service';
import { PageHeader } from '../../components/common/page-header';
import { UserAvatar } from '../../components/common/user-avatar';
import { ProjectStatusTag } from '../../components/features/projects/project-status-tag';
import { ProjectMembersNestedReport } from '../../components/features/reports/project-members-nested-report';
import { ProjectMemberProgressChart } from '../../components/features/reports/project-member-progress-chart';
import { TaskPriorityTag } from '../../components/features/tasks/task-priority-tag';
import { ProgressRemarkStrip } from '../../components/common/progress-remark-strip';
import { UserRole } from '../../types/auth';
import type { User } from '../../types/auth';
import type { Project } from '../../types/project';
import type {
  ReportSummary,
  TaskDistribution,
  MemberPerformanceItem,
  ProjectProgressItem,
  CompletionTrendItem,
  OverdueTaskItem,
} from '../../types/report';

const { Text, Title } = Typography;
const { RangePicker } = DatePicker;

type TimePreset = '7d' | '30d' | 'quarter' | 'year' | 'all' | 'custom';

export const ReportsPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, role } = useAuth();

  const isAdmin = role === UserRole.ADMIN;

  // Filter States
  const [timePreset, setTimePreset] = useState<TimePreset>('30d');
  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<number | undefined>(undefined);
  const [selectedManagerId, setSelectedManagerId] = useState<number | undefined>(undefined);
  const [selectedStatus, setSelectedStatus] = useState<string | undefined>(undefined);

  // Data Options for Filters
  const [projectsList, setProjectsList] = useState<Project[]>([]);
  const [managersList, setManagersList] = useState<User[]>([]);

  // Analytics Data
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [taskDist, setTaskDist] = useState<TaskDistribution | null>(null);
  const [trendData, setTrendData] = useState<CompletionTrendItem[]>([]);
  const [memberPerf, setMemberPerf] = useState<MemberPerformanceItem[]>([]);
  const [projProgress, setProjProgress] = useState<ProjectProgressItem[]>([]);

  // Loading States
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // 1. Load Filter Options (Projects & PMs)
  useEffect(() => {
    const loadFilterOptions = async () => {
      try {
        const projRes = await projectService.getProjects({ limit: 100 });
        const allProj = projRes.data.data;

        // PM chỉ thấy các dự án mình quản lý trong danh sách lọc
        if (!isAdmin && user?.id) {
          setProjectsList(allProj.filter((p) => p.managerId === user.id));
        } else {
          setProjectsList(allProj);
        }

        // Admin tải thêm danh sách Project Managers để lọc
        if (isAdmin) {
          const userRes = await userService.getUsers({
            role: UserRole.PM,
            limit: 100,
          });
          setManagersList(userRes.data.data);
        }
      } catch {
        // im lặng nếu có lỗi mạng ban đầu
      }
    };

    loadFilterOptions();
  }, [isAdmin, user?.id]);

  // 2. Compute startDate & endDate strings
  const computeDates = useCallback((): { startDate?: string; endDate?: string } => {
    if (timePreset === 'custom' && dateRange && dateRange[0] && dateRange[1]) {
      return {
        startDate: dateRange[0].format('YYYY-MM-DD'),
        endDate: dateRange[1].format('YYYY-MM-DD'),
      };
    }

    const now = dayjs();
    switch (timePreset) {
      case '7d':
        return {
          startDate: now.subtract(6, 'day').format('YYYY-MM-DD'),
          endDate: now.format('YYYY-MM-DD'),
        };
      case '30d':
        return {
          startDate: now.subtract(29, 'day').format('YYYY-MM-DD'),
          endDate: now.format('YYYY-MM-DD'),
        };
      case 'quarter':
        return {
          startDate: now.subtract(90, 'day').format('YYYY-MM-DD'),
          endDate: now.format('YYYY-MM-DD'),
        };
      case 'year':
        return {
          startDate: now.startOf('year').format('YYYY-MM-DD'),
          endDate: now.endOf('year').format('YYYY-MM-DD'),
        };
      case 'all':
      default:
        return {};
    }
  }, [dateRange, timePreset]);

  // 3. Fetch All Reports Data Synchronously
  const fetchReportData = useCallback(async () => {
    setLoading(true);
    try {
      const dates = computeDates();
      const params = {
        projectId: selectedProjectId,
        managerId: isAdmin ? selectedManagerId : undefined,
        projectStatus: selectedStatus,
        startDate: dates.startDate,
        endDate: dates.endDate,
      };

      const [summaryRes, taskDistRes, trendRes, memberPerfRes, projProgressRes] =
        await Promise.all([
          reportService.getSummary(params),
          reportService.getTaskDistribution(params),
          reportService.getCompletionTrend(params),
          reportService.getMemberPerformance(params),
          reportService.getProjectProgress(params),
        ]);

      setSummary(summaryRes);
      setTaskDist(taskDistRes);
      setTrendData(trendRes);
      setMemberPerf(memberPerfRes);
      setProjProgress(projProgressRes);
    } catch {
      message.error(t('common.load_error'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [computeDates, selectedProjectId, isAdmin, selectedManagerId, selectedStatus, t]);

  useEffect(() => {
    fetchReportData();
  }, [fetchReportData]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchReportData();
  };

  // 5. Chart Preparations
  // Chart 1: Donut Data
  const donutData = useMemo(() => {
    if (taskDist?.donutData && taskDist.donutData.length > 0) {
      return taskDist.donutData.map((item) => {
        let localizedName = item.name;
        if (item.key === 'DONE') localizedName = t('reports.charts.completed_label');
        else if (item.key === 'IN_PROGRESS') localizedName = t('reports.charts.in_progress_label');
        else if (item.key === 'TODO') localizedName = t('reports.charts.todo_label');
        else if (item.key === 'OVERDUE') localizedName = t('reports.charts.overdue_label');
        return { ...item, name: localizedName };
      });
    }
    const done = taskDist?.byStatus.DONE ?? 0;
    const inProg = taskDist?.byStatus.IN_PROGRESS ?? 0;
    const todo = taskDist?.byStatus.TODO ?? 0;
    const total = done + inProg + todo;
    const calcP = (v: number) => (total > 0 ? Math.round((v / total) * 100) : 0);

    return [
      { name: t('reports.charts.completed_label'), key: 'DONE', value: done, percent: calcP(done), color: '#16a34a' },
      { name: t('reports.charts.in_progress_label'), key: 'IN_PROGRESS', value: inProg, percent: calcP(inProg), color: '#2563eb' },
      { name: t('reports.charts.todo_label'), key: 'TODO', value: todo, percent: calcP(todo), color: '#94a3b8' },
      { name: t('reports.charts.overdue_label'), key: 'OVERDUE', value: 0, percent: 0, color: '#ef4444' },
    ];
  }, [taskDist, t]);

  const hasDonutData = useMemo(() => {
    return donutData.some((d) => d.value > 0);
  }, [donutData]);

  // Chart 3: Top Projects for Horizontal Bar Chart (Max 6)
  const topProjectsData = useMemo(() => {
    return projProgress.slice(0, 6).map((p) => ({
      name: p.name.length > 20 ? `${p.name.slice(0, 20)}...` : p.name,
      fullName: p.name,
      progress: p.progress,
      totalTasks: p.totalTasks,
      completedTasks: p.completedTasks,
    }));
  }, [projProgress]);


  // Chart 5: Phân bổ mức độ ưu tiên công việc (Priority Distribution)
  const priorityData = useMemo(() => {
    if (!taskDist?.byPriority) return [];
    const p = taskDist.byPriority;
    const total = (p.URGENT || 0) + (p.HIGH || 0) + (p.MEDIUM || 0) + (p.LOW || 0);
    const calcP = (v: number) => (total > 0 ? Math.round((v / total) * 100) : 0);

    return [
      { priority: t('reports.charts.priority_urgent'), count: p.URGENT || 0, percent: calcP(p.URGENT || 0), fill: '#ef4444' },
      { priority: t('reports.charts.priority_high'), count: p.HIGH || 0, percent: calcP(p.HIGH || 0), fill: '#f59e0b' },
      { priority: t('reports.charts.priority_medium'), count: p.MEDIUM || 0, percent: calcP(p.MEDIUM || 0), fill: '#2563eb' },
      { priority: t('reports.charts.priority_low'), count: p.LOW || 0, percent: calcP(p.LOW || 0), fill: '#64748b' },
    ];
  }, [taskDist, t]);

  const hasPriorityData = useMemo(() => {
    return priorityData.some((d) => d.count > 0);
  }, [priorityData]);

  // Overdue Tasks List
  const overdueTasksList = useMemo(() => {
    return taskDist?.overdueTasksList || [];
  }, [taskDist]);

  const overdueColumns: ColumnsType<OverdueTaskItem> = [
    {
      title: t('tasks.table.task_name'),
      dataIndex: 'title',
      key: 'title',
      ellipsis: true,
      render: (title: string, record: OverdueTaskItem) => (
        <Text
          strong
          style={{ color: '#0f172a', cursor: 'pointer' }}
          onClick={() => navigate(`/projects/${record.projectId}?tab=tasks`)}
        >
          {title}
        </Text>
      ),
    },
    {
      title: t('tasks.table.project'),
      dataIndex: 'projectName',
      key: 'projectName',
      width: 140,
      ellipsis: true,
      render: (projName: string, record: OverdueTaskItem) => (
        <Text
          style={{ fontSize: 12, color: '#2563eb', cursor: 'pointer' }}
          onClick={() => navigate(`/projects/${record.projectId}`)}
        >
          {projName}
        </Text>
      ),
    },
    {
      title: t('tasks.table.assignee'),
      key: 'assignee',
      width: 190,
      render: (_, record: OverdueTaskItem) => (
        <UserAvatar
          fullName={record.assigneeName || t('common.unassigned')}
          avatarUrl={record.assigneeAvatar}
          size="small"
        />
      ),
    },
    {
      title: t('tasks.table.due_date'),
      dataIndex: 'dueDate',
      key: 'dueDate',
      width: 110,
      render: (dueDate?: string) => (
        <Text type="danger" style={{ fontSize: 12, fontWeight: 500 }}>
          {dueDate ? dayjs(dueDate).format('DD/MM/YYYY') : '-'}
        </Text>
      ),
    },
    {
      title: t('tasks.table.priority'),
      dataIndex: 'priority',
      key: 'priority',
      width: 110,
      render: (priority: string) => <TaskPriorityTag priority={priority} />,
    },
  ];

  // 6. Project Table Columns
  const projectColumns: ColumnsType<ProjectProgressItem> = [
    {
      title: t('reports.table.col_project'),
      dataIndex: 'name',
      key: 'name',
      width: 240,
      render: (name: string, record: ProjectProgressItem) => (
        <Space direction="vertical" size={2} style={{ maxWidth: 230 }}>
          <Tooltip title={name}>
            <Text
              strong
              style={{
                color: '#0f172a',
                cursor: 'pointer',
                display: 'block',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
              onClick={() => navigate(`/projects/${record.id}`)}
            >
              {name}
            </Text>
          </Tooltip>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('reports.table.col_deadline')}: {record.dueDate ? dayjs(record.dueDate).format('DD/MM/YYYY') : t('reports.table.col_not_set')}
          </Text>
        </Space>
      ),
    },
    ...(isAdmin
      ? [
          {
            title: t('reports.table.col_pm'),
            dataIndex: 'manager',
            key: 'manager',
            width: 210,
            render: (_: any, record: ProjectProgressItem) => (
              <UserAvatar
                fullName={record.manager?.fullName || t('common.unassigned')}
                avatarUrl={record.manager?.avatarUrl}
                subtitle={record.manager?.email}
                size="small"
                showName={true}
              />
            ),
          },
        ]
      : []),
    {
      title: t('reports.table.col_status'),
      dataIndex: 'status',
      key: 'status',
      width: 130,
      render: (status: any) => <ProjectStatusTag status={status} />,
    },
    {
      title: t('reports.table.col_total_tasks'),
      dataIndex: 'totalTasks',
      key: 'totalTasks',
      width: 90,
      align: 'center',
      sorter: (a, b) => a.totalTasks - b.totalTasks,
    },
    {
      title: t('reports.table.col_done'),
      dataIndex: 'completedTasks',
      key: 'completedTasks',
      width: 95,
      align: 'center',
      sorter: (a, b) => a.completedTasks - b.completedTasks,
      render: (val: number) => (
        <Text strong style={{ color: '#16a34a' }}>
          {val}
        </Text>
      ),
    },
    {
      title: t('reports.table.col_in_progress'),
      dataIndex: 'inProgressTasks',
      key: 'inProgressTasks',
      width: 95,
      align: 'center',
      sorter: (a, b) => a.inProgressTasks - b.inProgressTasks,
      render: (val: number) => (
        <Text strong style={{ color: '#2563eb' }}>
          {val}
        </Text>
      ),
    },
    {
      title: t('reports.table.col_overdue'),
      dataIndex: 'overdueTasks',
      key: 'overdueTasks',
      width: 90,
      align: 'center',
      sorter: (a, b) => a.overdueTasks - b.overdueTasks,
      render: (val: number) =>
        val > 0 ? (
          <Tag color="error" style={{ borderRadius: 6, fontWeight: 600 }}>
            {val}
          </Tag>
        ) : (
          <Text type="secondary">0</Text>
        ),
    },
    {
      title: t('reports.table.col_progress'),
      dataIndex: 'progress',
      key: 'progress',
      width: 160,
      sorter: (a, b) => a.progress - b.progress,
      render: (progress: number) => (
        <Progress
          percent={progress}
          size="small"
          strokeColor={progress === 100 ? '#16a34a' : '#2563eb'}
        />
      ),
    },
    {
      title: '',
      key: 'actions',
      width: 60,
      align: 'center',
      render: (_: any, record: ProjectProgressItem) => (
        <Tooltip title={t('common.view_details')}>
          <Button
            type="text"
            size="small"
            icon={<ArrowRightOutlined />}
            onClick={() => navigate(`/projects/${record.id}`)}
          />
        </Tooltip>
      ),
    },
  ];

  return (
    <div>
      {/* 1. Page Header */}
      <PageHeader
        title={t('reports.title')}
        description={
          isAdmin
            ? t('reports.admin_desc')
            : t('reports.pm_desc')
        }
        extra={
          <Button
            icon={<ReloadOutlined spin={refreshing} />}
            onClick={handleRefresh}
            style={{ borderRadius: 8 }}
          >
            {t('reports.refresh_data')}
          </Button>
        }
      />

      {/* 2. Filter Bar */}
      <Card
        style={{
          borderRadius: 8,
          border: '1px solid #e2e8f0',
          marginBottom: 20,
          boxShadow: 'none',
        }}
        styles={{ body: { padding: '14px 18px' } }}
      >
        <Row gutter={[16, 12]} align="middle">
          {/* Preset Thời Gian */}
          <Col xs={24} sm={12} md={6} lg={5}>
            <Space direction="vertical" size={2} style={{ width: '100%' }}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {t('reports.time_range')}
              </Text>
              <Select
                value={timePreset}
                onChange={(val) => {
                  setTimePreset(val);
                  if (val !== 'custom') setDateRange(null);
                }}
                style={{ width: '100%' }}
                options={[
                  { value: '7d', label: t('reports.time_presets.last_7d') },
                  { value: '30d', label: t('reports.time_presets.last_30d') },
                  { value: 'quarter', label: t('reports.time_presets.quarter') },
                  { value: 'year', label: t('reports.time_presets.year') },
                  { value: 'all', label: t('reports.time_presets.all') },
                  { value: 'custom', label: t('reports.time_presets.custom') },
                ]}
              />
            </Space>
          </Col>

          {/* Dự Án */}
          <Col xs={24} sm={12} md={6} lg={6}>
            <Space direction="vertical" size={2} style={{ width: '100%' }}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {t('reports.project_filter')}
              </Text>
              <Select
                placeholder={isAdmin ? t('reports.all_projects_admin') : t('reports.all_projects_pm')}
                allowClear
                value={selectedProjectId}
                onChange={(val) => setSelectedProjectId(val)}
                style={{ width: '100%' }}
                options={projectsList.map((p) => ({
                  value: p.id,
                  label: p.name,
                }))}
              />
            </Space>
          </Col>

          {/* Project Manager (Chỉ dành cho ADMIN) */}
          {isAdmin && (
            <Col xs={24} sm={12} md={6} lg={5}>
              <Space direction="vertical" size={2} style={{ width: '100%' }}>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  Project Manager
                </Text>
                <Select
                  placeholder={t('reports.all_pms')}
                  allowClear
                  value={selectedManagerId}
                  onChange={(val) => setSelectedManagerId(val)}
                  style={{ width: '100%' }}
                  options={managersList.map((m) => ({
                    value: m.id,
                    label: m.fullName,
                  }))}
                />
              </Space>
            </Col>
          )}

          {/* Trạng Thái Dự Án */}
          <Col xs={24} sm={12} md={6} lg={isAdmin ? 4 : 5}>
            <Space direction="vertical" size={2} style={{ width: '100%' }}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {t('reports.project_status')}
              </Text>
              <Select
                placeholder={t('reports.all_statuses')}
                allowClear
                value={selectedStatus}
                onChange={(val) => setSelectedStatus(val)}
                style={{ width: '100%' }}
                options={[
                  { value: 'IN_PROGRESS', label: t('projects.status.in_progress') },
                  { value: 'PLANNING', label: t('projects.status.planning') },
                  { value: 'COMPLETED', label: t('projects.status.completed') },
                  { value: 'ON_HOLD', label: t('projects.status.on_hold') },
                  { value: 'CANCELLED', label: t('projects.status.cancelled') },
                ]}
              />
            </Space>
          </Col>

          {/* Range Picker khi chọn custom */}
          {timePreset === 'custom' && (
            <Col xs={24} sm={12} md={6} lg={4}>
              <Space direction="vertical" size={2} style={{ width: '100%' }}>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {t('reports.date_range_picker')}
                </Text>
                <RangePicker
                  placeholder={[t('reports.start_date_placeholder'), t('reports.end_date_placeholder')]}
                  value={dateRange}
                  onChange={(dates) => setDateRange(dates as [Dayjs | null, Dayjs | null])}
                  style={{ width: '100%', borderRadius: 8 }}
                />
              </Space>
            </Col>
          )}
        </Row>
      </Card>

      {/* 3. Statistic Cards (4 cards trên 1 hàng) */}
      {loading && !summary ? (
        <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
          {[1, 2, 3, 4].map((i) => (
            <Col xs={24} sm={12} lg={6} key={i}>
              <Card style={{ borderRadius: 8 }}>
                <Skeleton active paragraph={{ rows: 2 }} />
              </Card>
            </Col>
          ))}
        </Row>
      ) : (
        <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
          {/* Card 1: Tổng số dự án */}
          <Col xs={24} sm={12} lg={6}>
            <Card
              style={{
                borderRadius: 8,
                border: '1px solid #e2e8f0',
                background: '#ffffff',
              }}
              styles={{ body: { padding: '16px 20px' } }}
            >
              <Space direction="vertical" size={4} style={{ width: '100%' }}>
                <Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
                  {isAdmin ? t('reports.cards.total_projects_admin') : t('reports.cards.total_projects_pm')}
                </Text>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                  <Title level={3} style={{ margin: 0, color: '#0f172a' }}>
                    {summary?.totalProjects ?? 0}
                  </Title>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    ({summary?.activeProjects ?? 0} {t('reports.cards.active_projects')})
                  </Text>
                </div>
                <div style={{ marginTop: 4 }}>
                  <Progress
                    percent={
                      summary?.totalProjects
                        ? Math.round(
                            ((summary.completedProjects ?? 0) / summary.totalProjects) * 100,
                          )
                        : 0
                    }
                    size="small"
                    strokeColor="#16a34a"
                  />
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                    {summary?.completedProjects ?? 0} {t('reports.cards.completed_projects_text')}
                  </div>
                </div>
              </Space>
            </Card>
          </Col>

          {/* Card 2: Tổng số công việc */}
          <Col xs={24} sm={12} lg={6}>
            <Card
              style={{
                borderRadius: 8,
                border: '1px solid #e2e8f0',
                background: '#ffffff',
              }}
              styles={{ body: { padding: '16px 20px' } }}
            >
              <Space direction="vertical" size={4} style={{ width: '100%' }}>
                <Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
                  {t('reports.cards.total_tasks')}
                </Text>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                  <Title level={3} style={{ margin: 0, color: '#0f172a' }}>
                    {summary?.totalTasks ?? 0}
                  </Title>
                  <Text strong style={{ color: '#16a34a', fontSize: 13 }}>
                    ✓ {summary?.completedTasks ?? 0} {t('reports.cards.tasks_done')}
                  </Text>
                </div>
                <div style={{ marginTop: 4 }}>
                  <Progress
                    percent={summary?.completionRate ?? 0}
                    size="small"
                    strokeColor="#2563eb"
                  />
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                    {t('reports.cards.completion_rate_label')}: {summary?.completionRate ?? 0}%
                  </div>
                </div>
              </Space>
            </Card>
          </Col>

          {/* Card 3: Tỷ lệ hoàn thành */}
          <Col xs={24} sm={12} lg={6}>
            <Card
              style={{
                borderRadius: 8,
                border: '1px solid #e2e8f0',
                background: '#ffffff',
              }}
              styles={{ body: { padding: '16px 20px' } }}
            >
              <Space direction="vertical" size={4} style={{ width: '100%' }}>
                <Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
                  {isAdmin ? t('reports.cards.completion_rate_label') : t('reports.cards.completion_rate_pm')}
                </Text>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                  <Title level={3} style={{ margin: 0, color: '#16a34a' }}>
                    {summary?.completionRate ?? 0}%
                  </Title>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    ({summary?.onTimeRate ?? 0}% {t('reports.cards.on_time_label')})
                  </Text>
                </div>
                <div style={{ marginTop: 4 }}>
                  <Progress
                    percent={summary?.onTimeRate ?? 0}
                    size="small"
                    strokeColor="#16a34a"
                  />
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                    {t('reports.cards.quality_indicator')}
                  </div>
                </div>
              </Space>
            </Card>
          </Col>

          {/* Card 4: Công việc quá hạn */}
          <Col xs={24} sm={12} lg={6}>
            <Card
              style={{
                borderRadius: 8,
                border: '1px solid #e2e8f0',
                background: '#ffffff',
              }}
              styles={{ body: { padding: '16px 20px' } }}
            >
              <Space direction="vertical" size={4} style={{ width: '100%' }}>
                <Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
                  {t('reports.cards.overdue_tasks')}
                </Text>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                  <Title
                    level={3}
                    style={{
                      margin: 0,
                      color: (summary?.overdueTasks ?? 0) > 0 ? '#ef4444' : '#16a34a',
                    }}
                  >
                    {summary?.overdueTasks ?? 0}
                  </Title>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {(summary?.overdueTasks ?? 0) > 0 ? t('reports.cards.action_needed') : t('reports.cards.on_schedule')}
                  </Text>
                </div>
                <div style={{ marginTop: 4 }}>
                  <Progress
                    percent={
                      summary?.totalTasks
                        ? Math.min(
                            100,
                            Math.round(
                              ((summary.overdueTasks ?? 0) / summary.totalTasks) * 100,
                            ),
                          )
                        : 0
                    }
                    size="small"
                    strokeColor="#ef4444"
                  />
                  <div
                    style={{
                      fontSize: 11,
                      color: (summary?.overdueTasks ?? 0) > 0 ? '#ef4444' : '#16a34a',
                      marginTop: 2,
                    }}
                  >
                    {(summary?.overdueTasks ?? 0) > 0
                      ? t('reports.cards.overdue_warning')
                      : t('reports.cards.progress_assured')}
                  </div>
                </div>
              </Space>
            </Card>
          </Col>
        </Row>
      )}

      {/* 4. 4 Biểu Đồ Phân Tích (2x2 Grid) */}
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        {/* Biểu đồ 1: Phân bố trạng thái công việc (Donut Chart) */}
        <Col xs={24} lg={12}>
          <Card
            title={t('reports.charts.status_distribution')}
            style={{
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              height: '100%',
            }}
            styles={{ body: { padding: '16px 20px' } }}
          >
            {loading ? (
              <Skeleton active paragraph={{ rows: 6 }} />
            ) : !hasDonutData ? (
              <div style={{ padding: '40px 0' }}>
                <Empty description={t('reports.charts.empty_task_data')} />
              </div>
            ) : (
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={donutData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={65}
                      outerRadius={95}
                      paddingAngle={3}
                    >
                      {donutData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip
                      formatter={(val: any, name: any, item: any) => [
                        `${val} ${t('reports.charts.tasks_unit')} (${item.payload.percent}%)`,
                        name,
                      ]}
                    />
                    <Legend
                      verticalAlign="bottom"
                      height={36}
                      formatter={(value, entry: any) => (
                        <span style={{ color: '#334155', fontSize: 12 }}>
                          {value}: <b>{entry.payload.value}</b>
                        </span>
                      )}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </Col>

        {/* Biểu đồ 2: Xu hướng hoàn thành công việc (Area Chart) */}
        <Col xs={24} lg={12}>
          <Card
            title={t('reports.charts.completion_trend')}
            style={{
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              height: '100%',
            }}
            styles={{ body: { padding: '16px 20px' } }}
          >
            {loading ? (
              <Skeleton active paragraph={{ rows: 6 }} />
            ) : trendData.length === 0 ? (
              <div style={{ padding: '40px 0' }}>
                <Empty description={t('reports.charts.empty_trend_data')} />
              </div>
            ) : (
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={trendData}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#16a34a" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#16a34a" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="date" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} stroke="#94a3b8" tick={{ fontSize: 11 }} />
                    <RechartsTooltip
                      formatter={(val: any) => [`${val} ${t('reports.charts.tasks_unit')}`, t('reports.charts.done_label')]}
                    />
                    <Area
                      type="monotone"
                      dataKey="completedTasks"
                      stroke="#16a34a"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#trendGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </Col>

        {/* Biểu đồ 3: Tiến độ dự án (Horizontal Bar Chart) */}
        <Col xs={24} lg={12}>
          <Card
            title={t('reports.charts.project_progress')}
            style={{
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              height: '100%',
            }}
            styles={{ body: { padding: '16px 20px' } }}
          >
            {loading ? (
              <Skeleton active paragraph={{ rows: 6 }} />
            ) : topProjectsData.length === 0 ? (
              <div style={{ padding: '40px 0' }}>
                <Empty description={t('reports.charts.empty_project_data')} />
              </div>
            ) : (
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={topProjectsData}
                    margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                    <XAxis
                      type="number"
                      domain={[0, 100]}
                      unit="%"
                      stroke="#94a3b8"
                      tick={{ fontSize: 11 }}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={120}
                      stroke="#475569"
                      tick={{ fontSize: 11 }}
                    />
                    <RechartsTooltip
                      formatter={(val: any, _name: any, item: any) => [
                        `${val}% (${item.payload.completedTasks}/${item.payload.totalTasks} ${t('reports.charts.tasks_unit')})`,
                        t('reports.table.col_progress'),
                      ]}
                      labelFormatter={(_label: any, payload: any) =>
                        payload?.[0]?.payload?.fullName || _label
                      }
                    />
                    <Bar
                      dataKey="progress"
                      fill="#2563eb"
                      radius={[0, 4, 4, 0]}
                      barSize={14}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </Col>

        {/* Biểu đồ 4: Khối lượng công việc & Tiến độ thành viên (ProjectMemberProgressChart) */}
        <Col xs={24} lg={12}>
          <Card
            title={t('reports.charts.workload_by_member')}
            style={{
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              height: '100%',
            }}
            styles={{ body: { padding: '16px 20px' } }}
          >
            <ProjectMemberProgressChart
              members={memberPerf}
              loading={loading}
              showSummaryCards={false}
              compact={false}
              showHeaderTitle={false}
              initialViewMode="chart"
            />
          </Card>
        </Col>

        {/* Biểu đồ 5: Phân bổ mức độ ưu tiên công việc (Horizontal Bar Chart) */}
        <Col xs={24} lg={12}>
          <Card
            title={t('reports.charts.priority_distribution')}
            style={{
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              height: '100%',
            }}
            styles={{ body: { padding: '16px 20px' } }}
          >
            {loading ? (
              <Skeleton active paragraph={{ rows: 6 }} />
            ) : !hasPriorityData ? (
              <div style={{ padding: '40px 0' }}>
                <Empty description={t('reports.charts.empty_priority_data')} />
              </div>
            ) : (
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={priorityData}
                    layout="vertical"
                    margin={{ top: 5, right: 25, left: 10, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      stroke="#94a3b8"
                      tick={{ fontSize: 11 }}
                    />
                    <YAxis
                      type="category"
                      dataKey="priority"
                      width={90}
                      stroke="#475569"
                      tick={{ fontSize: 12, fontWeight: 500 }}
                    />
                    <RechartsTooltip
                      formatter={(val: any, _name: any, item: any) => [
                        `${val} ${t('reports.charts.tasks_unit')} (${item.payload.percent}%)`,
                        t('common.quantity') || 'Số lượng',
                      ]}
                    />
                    <Bar
                      dataKey="count"
                      radius={[0, 4, 4, 0]}
                      barSize={16}
                    >
                      {priorityData.map((entry, index) => (
                        <Cell key={`pcell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </Col>

        {/* Khối 6: Danh sách công việc quá hạn cần xử lý gấp */}
        <Col xs={24} lg={12}>
          <Card
            title={
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span>{t('reports.charts.overdue_urgent')}</span>
                {overdueTasksList.length > 0 && (
                  <Tag color="error" style={{ borderRadius: 10, fontSize: 11, fontWeight: 600 }}>
                    {overdueTasksList.length} {t('reports.charts.tasks_unit')}
                  </Tag>
                )}
              </div>
            }
            style={{
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              height: '100%',
            }}
            styles={{ body: { padding: '12px 16px' } }}
          >
            {loading ? (
              <Skeleton active paragraph={{ rows: 6 }} />
            ) : overdueTasksList.length === 0 ? (
              <div style={{ padding: '36px 0', textAlign: 'center' }}>
                <ProgressRemarkStrip
                  type="success"
                  title={t('reports.charts.overdue_strip_title')}
                  message={t('reports.charts.overdue_strip_desc')}
                />
              </div>
            ) : (
              <Table
                columns={overdueColumns}
                dataSource={overdueTasksList.slice(0, 5)}
                rowKey="id"
                pagination={false}
                size="small"
                locale={{ emptyText: <Empty description={t('reports.charts.no_overdue')} image={Empty.PRESENTED_IMAGE_SIMPLE} /> }}
              />
            )}
          </Card>
        </Col>
      </Row>

      {/* 5. Bảng Tổng Hợp Chi Tiết Dự Án Kèm Bảng Con Nhận Xét Thành Viên */}
      <Card
        title={t('reports.table.projects_detail_title')}
        extra={
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('reports.table.expand_hint')}
          </Text>
        }
        style={{
          borderRadius: 8,
          border: '1px solid #e2e8f0',
          boxShadow: 'none',
        }}
        styles={{ body: { padding: '16px 20px' } }}
      >
        <Table
          columns={projectColumns}
          dataSource={projProgress}
          rowKey="id"
          loading={loading}
          scroll={{ x: isAdmin ? 1180 : 970 }}
          pagination={{ pageSize: 10, showSizeChanger: true }}
          expandable={{
            expandedRowRender: (record: ProjectProgressItem) => (
              <ProjectMembersNestedReport
                projectId={record.id}
                projectName={record.name}
              />
            ),
            rowExpandable: () => true,
          }}
          locale={{ emptyText: <Empty description={t('reports.table.empty_projects')} /> }}
        />
      </Card>
    </div>
  );
};

export default ReportsPage;
