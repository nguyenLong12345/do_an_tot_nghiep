import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Card,
  Tabs,
  Table,
  Button,
  Tag,
  Space,
  Typography,
  Descriptions,
  Popconfirm,
  Tooltip,
  Skeleton,
  Result,
  Row,
  Col,
  Input,
  Select,
  message,
  Badge,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  ArrowLeftOutlined,
  EditOutlined,
  UsergroupAddOutlined,
  DeleteOutlined,
  CalendarOutlined,
  InfoCircleOutlined,
  AppstoreOutlined,
  UnorderedListOutlined,
  ScheduleOutlined,
  FolderOpenOutlined,
  HistoryOutlined,
  PlusOutlined,
  SearchOutlined,
  FieldTimeOutlined,
  ArrowRightOutlined,
  EyeOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { projectService } from '../../services/project.service';
import { taskService } from '../../services/task.service';
import { extensionService } from '../../services/extension.service';
import {
  ExtensionStatus,
  type DeadlineExtension,
} from '../../types/extension';
import { ExtensionStatusTag } from '../../components/features/extensions/extension-status-tag';
import { ReviewExtensionModal } from '../../components/features/extensions/review-extension-modal';
import { useSocket } from '../../hooks/use-socket';
import {
  ProjectMemberRole,
  type Project,
  type ProjectMember,
} from '../../types/project';
import {
  TaskPriority,
  TaskStatus,
  type Task,
} from '../../types/task';
import { UserRole } from '../../types/auth';
import { useAuth } from '../../hooks/use-auth';
import { PageHeader } from '../../components/common/page-header';
import { UserAvatar } from '../../components/common/user-avatar';
import { ProjectStatusTag } from '../../components/features/projects/project-status-tag';
import { ProjectFormModal } from '../../components/features/projects/project-form-modal';
import { AddMemberModal } from '../../components/features/projects/add-member-modal';
import { MemberDetailModal } from '../../components/features/projects/member-detail-modal';
import { KanbanBoard } from '../../components/features/tasks/kanban-board';
import { TaskListTable } from '../../components/features/tasks/task-list-table';
import { TaskFormModal } from '../../components/features/tasks/task-form-modal';
import { TaskDetailModal } from '../../components/features/tasks/task-detail-modal';
import { ProjectDocumentsTab } from '../../components/features/documents/project-documents-tab';
import { ProjectRoadmapTab } from '../../components/features/roadmap/project-roadmap-tab';
import { ProjectActivityTab } from '../../components/features/activity-logs/project-activity-tab';
import { ProgressRemarkStrip } from '../../components/common/progress-remark-strip';
import {
  evaluateProjectTasksProgress,
  evaluateKanbanFlow,
} from '../../utils/progress-evaluation.helper';

const { Title, Text, Paragraph } = Typography;

export const ProjectDetailPage: React.FC = () => {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const currentTab = searchParams.get('tab') || 'overview';
  const urlTaskId = searchParams.get('taskId');
  const { user, role } = useAuth();

  const [project, setProject] = useState<Project | null>(null);
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [membersLoading, setMembersLoading] = useState(false);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filters for Kanban tab
  const [kanbanSearch, setKanbanSearch] = useState('');
  const [kanbanPriority, setKanbanPriority] = useState<TaskPriority | undefined>(undefined);
  const [kanbanAssigneeId, setKanbanAssigneeId] = useState<number | undefined>(undefined);

  // Filters for Task List tab
  const [tableSearch, setTableSearch] = useState('');
  const [tableStatus, setTableStatus] = useState<TaskStatus | undefined>(undefined);
  const [tablePriority, setTablePriority] = useState<TaskPriority | undefined>(undefined);
  const [tableAssigneeId, setTableAssigneeId] = useState<number | undefined>(undefined);

  // Project modals
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isAddMemberModalOpen, setIsAddMemberModalOpen] = useState(false);
  const [viewingMember, setViewingMember] = useState<ProjectMember | null>(null);
  const [isMemberDetailModalOpen, setIsMemberDetailModalOpen] = useState(false);

  // Task modals
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [initialTaskStatus, setInitialTaskStatus] = useState<TaskStatus>(TaskStatus.TODO);

  // Task Detail Modal
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [viewingTask, setViewingTask] = useState<Task | null>(null);

  // Deadline Extensions
  const socket = useSocket();
  const [extensions, setExtensions] = useState<DeadlineExtension[]>([]);
  const [extensionsLoading, setExtensionsLoading] = useState(false);
  const [extensionStatusFilter, setExtensionStatusFilter] = useState<ExtensionStatus | undefined>(undefined);
  const [reviewingExtension, setReviewingExtension] = useState<DeadlineExtension | null>(null);
  const [isReviewExtensionModalOpen, setIsReviewExtensionModalOpen] = useState(false);

  const projectId = Number(id);

  const fetchProjectDetail = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await projectService.getProject(projectId);
      setProject(res.data);
      if (res.data.members) {
        setMembers(res.data.members);
      }
    } catch (err: any) {
      setError(
        err.response?.data?.message || t('projects.detail.not_found_desc'),
      );
    } finally {
      setLoading(false);
    }
  }, [projectId, t]);

  const fetchMembers = useCallback(async () => {
    if (!projectId) return;
    setMembersLoading(true);
    try {
      const res = await projectService.getProjectMembers(projectId);
      setMembers(res.data);
    } catch (err: any) {
      message.error(
        err.response?.data?.message || t('common.error_occurred'),
      );
    } finally {
      setMembersLoading(false);
    }
  }, [projectId, t]);

  const fetchTasks = useCallback(async () => {
    if (!projectId) return;
    setTasksLoading(true);
    try {
      const res = await taskService.getTasks(projectId);
      setTasks(res.data);
    } catch (err: any) {
      message.error(
        err.response?.data?.message || t('common.error_occurred'),
      );
    } finally {
      setTasksLoading(false);
    }
  }, [projectId, t]);

  const fetchExtensions = useCallback(async () => {
    if (!projectId) return;
    setExtensionsLoading(true);
    try {
      const res = await extensionService.getProjectExtensions(projectId, {
        status: extensionStatusFilter,
      });
      setExtensions(res.data);
    } catch {
      // Bỏ qua lỗi ngầm khi tải danh sách gia hạn
    } finally {
      setExtensionsLoading(false);
    }
  }, [projectId, extensionStatusFilter]);

  useEffect(() => {
    fetchProjectDetail();
    fetchTasks();
    fetchExtensions();
  }, [fetchProjectDetail, fetchTasks, fetchExtensions]);

  // Tự động mở chi tiết công việc nếu có param taskId trên URL (ví dụ từ thông báo)
  useEffect(() => {
    if (urlTaskId) {
      const targetId = Number(urlTaskId);
      const found = tasks.find((t) => t.id === targetId);
      if (found) {
        setViewingTask(found);
        setIsDetailModalOpen(true);
      } else {
        taskService
          .getTask(targetId)
          .then((res) => {
            if (res.data) {
              setViewingTask(res.data);
              setIsDetailModalOpen(true);
            }
          })
          .catch(() => {
            // Task có thể đã bị xóa hoặc không có quyền xem
          });
      }
    }
  }, [urlTaskId, tasks]);

  // Lắng nghe sự kiện realtime của dự án qua Socket.IO
  useEffect(() => {
    if (!projectId) return;

    socket.emit('join_project', { projectId });

    const handleDeadlineRequested = () => {
      fetchExtensions();
      message.info(t('extensions.deadline_requested_notice', { defaultValue: 'Có yêu cầu gia hạn deadline mới trong dự án' }));
    };

    const handleDeadlineResponded = () => {
      fetchExtensions();
      fetchTasks();
    };

    socket.on('deadline:requested', handleDeadlineRequested);
    socket.on('deadline:responded', handleDeadlineResponded);

    return () => {
      socket.emit('leave_project', { projectId });
      socket.off('deadline:requested', handleDeadlineRequested);
      socket.off('deadline:responded', handleDeadlineResponded);
    };
  }, [projectId, socket, fetchExtensions, fetchTasks, t]);

  const handleRemoveMember = async (targetUserId: number) => {
    try {
      await projectService.removeProjectMember(projectId, targetUserId);
      message.success(t('projects.detail.remove_member_success'));
      fetchMembers();
      fetchProjectDetail();
    } catch (err: any) {
      message.error(
        err.response?.data?.message || t('common.error_occurred'),
      );
    }
  };

  const handleStatusChange = async (taskId: number, newStatus: TaskStatus) => {
    // Cập nhật lạc quan (Optimistic update)
    const prevTasks = [...tasks];
    setTasks((current) =>
      current.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: newStatus,
              completedAt:
                newStatus === TaskStatus.DONE
                  ? new Date().toISOString()
                  : undefined,
            }
          : t,
      ),
    );

    try {
      await taskService.updateTaskStatus(taskId, newStatus);
      message.success(t('tasks.detail.update_status_success', { defaultValue: 'Cập nhật trạng thái công việc thành công' }));
    } catch (err: any) {
      // Rollback nếu có lỗi
      setTasks(prevTasks);
      message.error(
        err.response?.data?.message || t('common.error_occurred'),
      );
    }
  };

  const handleDeleteTask = async (taskId: number) => {
    try {
      await taskService.deleteTask(taskId);
      message.success(t('tasks.detail.delete_success', { defaultValue: 'Đã xóa công việc thành công' }));
      if (viewingTask?.id === taskId) {
        setIsDetailModalOpen(false);
        setViewingTask(null);
        if (searchParams.has('taskId')) {
          const nextParams = new URLSearchParams(searchParams);
          nextParams.delete('taskId');
          setSearchParams(nextParams, { replace: true });
        }
      }
      fetchTasks();
    } catch (err: any) {
      message.error(
        err.response?.data?.message || t('common.error_occurred'),
      );
    }
  };

  const handleOpenCreateTask = (status: TaskStatus = TaskStatus.TODO) => {
    setSelectedTask(null);
    setInitialTaskStatus(status);
    setIsTaskModalOpen(true);
  };

  const handleOpenEditTask = (task: Task) => {
    setSelectedTask(task);
    setIsTaskModalOpen(true);
    if (isDetailModalOpen) {
      setIsDetailModalOpen(false);
    }
  };

  const handleOpenTaskDetail = (task: Task) => {
    setViewingTask(task);
    setIsDetailModalOpen(true);
  };

  const isManagerOrAdmin =
    role === UserRole.ADMIN || project?.managerId === user?.id;

  const isLead = useMemo(() => {
    return members.some(
      (m) => m.userId === user?.id && m.roleInProject === ProjectMemberRole.LEAD,
    );
  }, [members, user]);

  const canManageTasks = isManagerOrAdmin || isLead;

  // Lọc danh sách task cho Kanban
  const filteredKanbanTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (kanbanSearch.trim()) {
        const query = kanbanSearch.trim().toLowerCase();
        const matchTitle = t.title.toLowerCase().includes(query);
        const matchDesc = t.description?.toLowerCase().includes(query) ?? false;
        if (!matchTitle && !matchDesc) return false;
      }
      if (kanbanPriority && t.priority !== kanbanPriority) {
        return false;
      }
      if (kanbanAssigneeId) {
        const isAssigned =
          t.assignees?.some((u) => u.id === kanbanAssigneeId) ||
          t.assigneeId === kanbanAssigneeId;
        if (!isAssigned) return false;
      }
      return true;
    });
  }, [tasks, kanbanSearch, kanbanPriority, kanbanAssigneeId]);

  // Lọc danh sách task cho Bảng Table
  const filteredTableTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (tableSearch.trim()) {
        const query = tableSearch.trim().toLowerCase();
        const matchTitle = t.title.toLowerCase().includes(query);
        const matchDesc = t.description?.toLowerCase().includes(query) ?? false;
        if (!matchTitle && !matchDesc) return false;
      }
      if (tableStatus && t.status !== tableStatus) {
        return false;
      }
      if (tablePriority && t.priority !== tablePriority) {
        return false;
      }
      if (tableAssigneeId) {
        const isAssigned =
          t.assignees?.some((u) => u.id === tableAssigneeId) ||
          t.assigneeId === tableAssigneeId;
        if (!isAssigned) return false;
      }
      return true;
    });
  }, [tasks, tableSearch, tableStatus, tablePriority, tableAssigneeId]);

  // Đánh giá và sinh nhận xét tiến độ thông minh cho các Tab
  const tasksProgressRemark = useMemo(() => {
    return evaluateProjectTasksProgress(tasks);
  }, [tasks]);

  const kanbanFlowRemark = useMemo(() => {
    return evaluateKanbanFlow(tasks);
  }, [tasks]);

  if (loading) {
    return (
      <Card
        bordered={false}
        style={{ borderRadius: 8, padding: 24, background: '#ffffff' }}
      >
        <Skeleton active avatar paragraph={{ rows: 6 }} />
      </Card>
    );
  }

  if (error || !project) {
    return (
      <Card
        bordered={false}
        style={{ borderRadius: 8, padding: 24, background: '#ffffff' }}
      >
        <Result
          status="404"
          title={t('projects.detail.not_found_title')}
          subTitle={error || t('projects.detail.not_found_desc')}
          extra={
            <Button type="primary" onClick={() => navigate('/projects')}>
              {t('projects.detail.back_to_list')}
            </Button>
          }
        />
      </Card>
    );
  }

  const memberColumns: ColumnsType<ProjectMember> = [
    {
      title: t('projects.members_tab.col_name'),
      key: 'user',
      width: 240,
      render: (_, record: ProjectMember) =>
        record.user ? (
          <UserAvatar
            fullName={record.user.fullName}
            avatarUrl={record.user.avatarUrl}
            subtitle={record.user.email}
            role={record.user.role}
          />
        ) : (
          <Text>{t('projects.members_tab.unknown_member')}</Text>
        ),
    },
    {
      title: t('projects.members_tab.col_role'),
      dataIndex: 'roleInProject',
      key: 'roleInProject',
      width: 220,
      render: (roleInProj: ProjectMemberRole, record: ProjectMember) => {
        const isLeadUser = roleInProj === ProjectMemberRole.LEAD;
        const isMainPM = project.managerId === record.userId;

        return (
          <Space direction="horizontal" size={6}>
            <Tag
              color={isLeadUser ? 'gold' : 'blue'}
              style={{
                borderRadius: 12,
                padding: '2px 10px',
                fontWeight: 600,
                fontSize: 12,
              }}
            >
              {isLeadUser
                ? t('projects.detail.lead_role')
                : t('projects.detail.member_role')}
            </Tag>
            {isMainPM && (
              <Tag color="cyan" style={{ borderRadius: 12, fontSize: 11 }}>
                {t('projects.detail.main_pm')}
              </Tag>
            )}
          </Space>
        );
      },
    },
    {
      title: t('projects.members_tab.col_system_role'),
      key: 'systemRole',
      width: 160,
      render: (_, record: ProjectMember) => (
        <Tag
          color={
            record.user?.role === UserRole.ADMIN
              ? 'red'
              : record.user?.role === UserRole.PM
                ? 'blue'
                : 'green'
          }
          style={{ textTransform: 'uppercase', fontSize: 11 }}
        >
          {record.user?.role || 'MEMBER'}
        </Tag>
      ),
    },
    {
      title: t('projects.members_tab.col_joined_at'),
      dataIndex: 'joinedAt',
      key: 'joinedAt',
      width: 150,
      render: (joinedAt: string) =>
        joinedAt ? dayjs(joinedAt).format('DD/MM/YYYY') : '---',
    },
    {
      title: t('projects.members_tab.col_actions'),
      key: 'actions',
      width: 110,
      align: 'right',
      render: (_, record: ProjectMember) => {
        const isMainPM = project.managerId === record.userId;

        return (
          <Space size={4}>
            <Tooltip title={t('projects.members_tab.view_member_tooltip')}>
              <Button
                type="text"
                size="small"
                icon={<EyeOutlined />}
                onClick={() => {
                  setViewingMember(record);
                  setIsMemberDetailModalOpen(true);
                }}
              />
            </Tooltip>

            {isManagerOrAdmin && !isMainPM && (
              <Tooltip title={t('projects.detail.remove_member_tooltip')}>
                <Popconfirm
                  title={t('projects.detail.remove_member_title')}
                  description={t('projects.detail.remove_member_confirm', {
                    name: record.user?.fullName || 'thành viên',
                  })}
                  onConfirm={() => handleRemoveMember(record.userId)}
                  okText={t('common.confirm')}
                  cancelText={t('common.cancel')}
                  okButtonProps={{ danger: true }}
                >
                  <Button
                    type="text"
                    danger
                    size="small"
                    icon={<DeleteOutlined />}
                  />
                </Popconfirm>
              </Tooltip>
            )}
          </Space>
        );
      },
    },
  ];

  return (
    <div>
      <PageHeader
        title={project.name}
        description={project.description || t('projects.description')}
        breadcrumbs={[
          { title: t('nav.dashboard'), href: '/dashboard' },
          { title: t('nav.projects'), href: '/projects' },
          { title: project.name },
        ]}
        extra={
          <Space>
            <Button
              icon={<ArrowLeftOutlined />}
              onClick={() => navigate('/projects')}
            >
              {t('projects.detail.back_to_list')}
            </Button>
            {isManagerOrAdmin && (
              <Button
                type="primary"
                icon={<EditOutlined />}
                onClick={() => setIsEditModalOpen(true)}
              >
                {t('projects.detail.edit_project')}
              </Button>
            )}
          </Space>
        }
      />

      {/* Project Overview Card */}
      <Card
        bordered={false}
        style={{
          borderRadius: 8,
          border: '1px solid #e2e8f0',
          background: '#ffffff',
          marginBottom: 20,
        }}
        styles={{ body: { padding: '20px' } }}
      >
        <Row gutter={[24, 16]} align="middle">
          <Col xs={24} md={14}>
            <Space direction="vertical" size={8} style={{ width: '100%' }}>
              <Space wrap size={10} align="center">
                <ProjectStatusTag status={project.status} />
              </Space>

              <Paragraph
                style={{
                  fontSize: 14,
                  color: '#475569',
                  margin: '8px 0 0 0',
                  lineHeight: 1.6,
                }}
              >
                {project.description || t('projects.overview_tab.no_description')}
              </Paragraph>
            </Space>
          </Col>

          <Col xs={24} md={10}>
            <div
              style={{
                background: '#f8fafc',
                borderRadius: 8,
                padding: '14px 18px',
                border: '1px solid #e2e8f0',
              }}
            >
              <Row gutter={[16, 12]}>
                <Col span={12}>
                  <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>
                    {t('projects.form.pm_label')}
                  </Text>
                  <div style={{ marginTop: 4 }}>
                    {project.manager ? (
                      <UserAvatar
                        fullName={project.manager.fullName}
                        avatarUrl={project.manager.avatarUrl}
                        subtitle={project.manager.email}
                        role={project.manager.role}
                        size="small"
                      />
                    ) : (
                      <Text strong>{t('projects.detail.not_assigned')}</Text>
                    )}
                  </div>
                </Col>

                <Col span={12}>
                  <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>
                    {t('projects.detail.project_period')}
                  </Text>
                  <div
                    style={{
                      marginTop: 4,
                      fontSize: 13,
                      fontWeight: 500,
                      color: '#0f172a',
                    }}
                  >
                    <CalendarOutlined
                      style={{ marginRight: 6, color: '#3b82f6' }}
                    />
                    <span>
                      {project.startDate
                        ? dayjs(project.startDate).format('DD/MM/YYYY')
                        : '---'}
                      {' → '}
                      {project.dueDate
                        ? dayjs(project.dueDate).format('DD/MM/YYYY')
                        : '---'}
                    </span>
                  </div>
                </Col>
              </Row>
            </div>
          </Col>
        </Row>
      </Card>

      {/* Detail Tabs */}
      <Card
        bordered={false}
        style={{
          borderRadius: 8,
          border: '1px solid #e2e8f0',
          background: '#ffffff',
        }}
        styles={{ body: { padding: '8px 20px 20px 20px' } }}
      >
        <Tabs
          activeKey={currentTab}
          onChange={(tabKey) => setSearchParams({ tab: tabKey })}
          items={[
            {
              key: 'overview',
              label: (
                <Space size={6}>
                  <InfoCircleOutlined />
                  <span>{t('projects.tabs.overview')}</span>
                </Space>
              ),
              children: (
                <div style={{ marginTop: 12 }}>
                  <ProgressRemarkStrip
                    type={tasksProgressRemark.type}
                    title={tasksProgressRemark.title}
                    message={tasksProgressRemark.message}
                    style={{ marginBottom: 16 }}
                  />
                  <Descriptions
                    bordered
                    column={{ xs: 1, sm: 2, md: 3 }}
                    size="middle"
                  >
                    <Descriptions.Item label={t('projects.form.name_label')}>
                      <Text strong>{project.name}</Text>
                    </Descriptions.Item>
                    <Descriptions.Item label={t('projects.form.status_label')}>
                      <ProjectStatusTag status={project.status} />
                    </Descriptions.Item>
                    <Descriptions.Item label={t('projects.form.start_date')}>
                      {project.startDate
                        ? dayjs(project.startDate).format('DD/MM/YYYY')
                        : t('projects.detail.not_set')}
                    </Descriptions.Item>
                    <Descriptions.Item label={t('projects.form.end_date')}>
                      {project.dueDate
                        ? dayjs(project.dueDate).format('DD/MM/YYYY')
                        : t('projects.detail.not_set')}
                    </Descriptions.Item>
                    <Descriptions.Item label={t('projects.cards.members_count', { count: members.length })}>
                      <Text strong>{t('projects.detail.total_members_count', { count: members.length })}</Text>
                    </Descriptions.Item>
                    <Descriptions.Item label={t('projects.cards.tasks_count', { count: tasks.length })}>
                      <Text strong>{t('projects.detail.total_tasks_count', { count: tasks.length })}</Text>
                    </Descriptions.Item>
                    <Descriptions.Item label={t('projects.detail.created_at')}>
                      {dayjs(project.createdAt).format('DD/MM/YYYY HH:mm')}
                    </Descriptions.Item>
                    <Descriptions.Item label={t('projects.detail.updated_at')}>
                      {dayjs(project.updatedAt).format('DD/MM/YYYY HH:mm')}
                    </Descriptions.Item>
                    <Descriptions.Item label={t('projects.overview_tab.description')} span={3}>
                      {project.description || t('projects.overview_tab.no_description')}
                    </Descriptions.Item>
                  </Descriptions>
                </div>
              ),
            },
            {
              key: 'kanban',
              label: (
                <Space size={6}>
                  <AppstoreOutlined />
                  <span>{t('projects.tabs.kanban')} ({tasks.length})</span>
                </Space>
              ),
              children: (
                <div style={{ paddingTop: 8 }}>
                  <ProgressRemarkStrip
                    type={kanbanFlowRemark.type}
                    title={kanbanFlowRemark.title}
                    message={kanbanFlowRemark.message}
                    style={{ marginBottom: 16 }}
                  />
                  {/* Kanban Toolbar */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 12,
                      marginBottom: 16,
                    }}
                  >
                    <Space size={10} wrap>
                      <Input
                        placeholder={t('tasks.search_placeholder')}
                        prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
                        allowClear
                        value={kanbanSearch}
                        onChange={(e) => setKanbanSearch(e.target.value)}
                        style={{ width: 220 }}
                      />

                      <Select
                        placeholder={t('tasks.filter_priority')}
                        allowClear
                        value={kanbanPriority}
                        onChange={setKanbanPriority}
                        style={{ width: 150 }}
                      >
                        <Select.Option value={TaskPriority.URGENT}>{t('common.priority.urgent')}</Select.Option>
                        <Select.Option value={TaskPriority.HIGH}>{t('common.priority.high')}</Select.Option>
                        <Select.Option value={TaskPriority.MEDIUM}>{t('common.priority.medium')}</Select.Option>
                        <Select.Option value={TaskPriority.LOW}>{t('common.priority.low')}</Select.Option>
                      </Select>

                      <Select
                        placeholder={t('tasks.filter_assignee')}
                        allowClear
                        value={kanbanAssigneeId}
                        onChange={setKanbanAssigneeId}
                        style={{ width: 180 }}
                        options={members
                          .filter((m) => m.user?.role !== UserRole.ADMIN)
                          .map((m) => ({
                            value: m.userId,
                            label: m.user?.fullName || `User #${m.userId}`,
                          }))}
                      />
                    </Space>
                  </div>

                  {/* Kanban Board Component */}
                  {tasksLoading ? (
                    <Skeleton active paragraph={{ rows: 8 }} />
                  ) : (
                    <KanbanBoard
                      tasks={filteredKanbanTasks}
                      onStatusChange={handleStatusChange}
                      onCardClick={handleOpenTaskDetail}
                      canEditTask={canManageTasks}
                      currentUserId={user?.id}
                      currentUserRole={role || undefined}
                      projectManagerId={project.managerId}
                      onEditTask={handleOpenEditTask}
                      onDeleteTask={handleDeleteTask}
                    />
                  )}
                </div>
              ),
            },
            {
              key: 'tasks',
              label: (
                <Space size={6}>
                  <UnorderedListOutlined />
                  <span>{t('projects.tabs.tasks')}</span>
                </Space>
              ),
              children: (
                <div style={{ paddingTop: 8 }}>
                  <ProgressRemarkStrip
                    type={tasksProgressRemark.type}
                    title={tasksProgressRemark.title}
                    message={tasksProgressRemark.message}
                    style={{ marginBottom: 16 }}
                  />
                  {/* Task List Toolbar */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 12,
                      marginBottom: 16,
                    }}
                  >
                    <Space size={10} wrap>
                      <Input
                        placeholder={t('tasks.search_placeholder')}
                        prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
                        allowClear
                        value={tableSearch}
                        onChange={(e) => setTableSearch(e.target.value)}
                        style={{ width: 220 }}
                      />

                      <Select
                        placeholder={t('tasks.filter_status')}
                        allowClear
                        value={tableStatus}
                        onChange={setTableStatus}
                        style={{ width: 140 }}
                      >
                        <Select.Option value={TaskStatus.TODO}>{t('common.status.todo')}</Select.Option>
                        <Select.Option value={TaskStatus.IN_PROGRESS}>{t('common.status.in_progress')}</Select.Option>
                        <Select.Option value={TaskStatus.DONE}>{t('common.status.done')}</Select.Option>
                      </Select>

                      <Select
                        placeholder={t('tasks.filter_priority')}
                        allowClear
                        value={tablePriority}
                        onChange={setTablePriority}
                        style={{ width: 140 }}
                      >
                        <Select.Option value={TaskPriority.URGENT}>{t('common.priority.urgent')}</Select.Option>
                        <Select.Option value={TaskPriority.HIGH}>{t('common.priority.high')}</Select.Option>
                        <Select.Option value={TaskPriority.MEDIUM}>{t('common.priority.medium')}</Select.Option>
                        <Select.Option value={TaskPriority.LOW}>{t('common.priority.low')}</Select.Option>
                      </Select>

                      <Select
                        placeholder={t('tasks.filter_assignee')}
                        allowClear
                        value={tableAssigneeId}
                        onChange={setTableAssigneeId}
                        style={{ width: 180 }}
                        options={members
                          .filter((m) => m.user?.role !== UserRole.ADMIN)
                          .map((m) => ({
                            value: m.userId,
                            label: m.user?.fullName || `User #${m.userId}`,
                          }))}
                      />
                    </Space>

                    {canManageTasks && (
                      <Button
                        type="primary"
                        icon={<PlusOutlined />}
                        onClick={() => handleOpenCreateTask(TaskStatus.TODO)}
                      >
                        {t('tasks.new_task')}
                      </Button>
                    )}
                  </div>

                  <TaskListTable
                    tasks={filteredTableTasks}
                    loading={tasksLoading}
                    onTaskClick={handleOpenTaskDetail}
                    onEditTask={handleOpenEditTask}
                    onDeleteTask={handleDeleteTask}
                    canEdit={canManageTasks}
                    canDelete={canManageTasks}
                  />
                </div>
              ),
            },
            {
              key: 'members',
              label: (
                <Space size={6}>
                  <UsergroupAddOutlined />
                  <span>{t('projects.tabs.members')} ({members.length})</span>
                </Space>
              ),
              children: (
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 16,
                      marginTop: 8,
                    }}
                  >
                    <div>
                      <Title level={5} style={{ margin: 0, color: '#0f172a' }}>
                        {t('projects.detail.members_section_title')}
                      </Title>
                      <Text type="secondary" style={{ fontSize: 13 }}>
                        {t('projects.detail.members_section_desc')}
                      </Text>
                    </div>

                    {isManagerOrAdmin && (
                      <Button
                        type="primary"
                        icon={<UsergroupAddOutlined />}
                        onClick={() => setIsAddMemberModalOpen(true)}
                      >
                        {t('projects.members_tab.add_member_btn')}
                      </Button>
                    )}
                  </div>

                  <Table
                    columns={memberColumns}
                    dataSource={members}
                    rowKey="id"
                    loading={membersLoading}
                    pagination={false}
                    scroll={{ x: 880 }}
                  />
                </div>
              ),
            },
            {
              key: 'extensions',
              label: (
                <Space size={6}>
                  <FieldTimeOutlined />
                  <span>{t('projects.tabs.extensions')}</span>
                  {extensions.filter((e) => e.status === ExtensionStatus.PENDING).length > 0 && (
                    <Badge
                      count={extensions.filter((e) => e.status === ExtensionStatus.PENDING).length}
                      size="small"
                      style={{ backgroundColor: '#f59e0b' }}
                    />
                  )}
                </Space>
              ),
              children: (
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 16,
                      marginTop: 8,
                      flexWrap: 'wrap',
                      gap: 12,
                    }}
                  >
                    <div>
                      <Title level={5} style={{ margin: 0, color: '#0f172a' }}>
                        {t('projects.detail.extensions_section_title')}
                      </Title>
                      <Text type="secondary" style={{ fontSize: 13 }}>
                        {t('projects.detail.extensions_section_desc')}
                      </Text>
                    </div>

                    <Space size={10}>
                      <Select
                        placeholder={t('projects.detail.filter_extension_status')}
                        allowClear
                        value={extensionStatusFilter}
                        onChange={(val) => setExtensionStatusFilter(val)}
                        style={{ width: 180 }}
                        options={[
                          { value: ExtensionStatus.PENDING, label: t('common.status.pending') },
                          { value: ExtensionStatus.APPROVED, label: t('common.status.approved') },
                          { value: ExtensionStatus.REJECTED, label: t('common.status.rejected') },
                        ]}
                      />
                    </Space>
                  </div>

                  <Table
                    columns={[
                      {
                        title: t('projects.detail.col_extension_code'),
                        dataIndex: 'id',
                        key: 'id',
                        width: 70,
                        render: (val: number) => (
                          <Tag style={{ fontFamily: 'monospace', fontWeight: 600 }}>#{val}</Tag>
                        ),
                      },
                      {
                        title: t('projects.detail.col_extension_task'),
                        key: 'task',
                        render: (_, record: DeadlineExtension) => (
                          <div>
                            <Text
                              strong
                              style={{ color: '#1677ff', cursor: 'pointer' }}
                              onClick={() => {
                                if (record.task) {
                                  handleOpenTaskDetail(record.task);
                                }
                              }}
                            >
                              {record.task?.title || t('tasks.title')}
                            </Text>
                          </div>
                        ),
                      },
                      {
                        title: t('projects.detail.col_extension_requester'),
                        key: 'requester',
                        width: 180,
                        render: (_, record: DeadlineExtension) => (
                          <UserAvatar
                            fullName={record.requester?.fullName || 'User'}
                            avatarUrl={record.requester?.avatarUrl}
                            subtitle={record.requester?.email}
                            role={record.requester?.role}
                            size="small"
                          />
                        ),
                      },
                      {
                        title: t('projects.detail.col_extension_adjustment'),
                        key: 'dates',
                        width: 220,
                        render: (_, record: DeadlineExtension) => {
                          const diff = dayjs(record.proposedDueDate).diff(
                            dayjs(record.currentDueDate),
                            'day',
                          );
                          return (
                            <Space size={6} align="center">
                              <Text delete type="secondary" style={{ fontSize: 12 }}>
                                {dayjs(record.currentDueDate).format('DD/MM/YYYY')}
                              </Text>
                              <ArrowRightOutlined style={{ color: '#94a3b8', fontSize: 10 }} />
                              <Text strong style={{ color: '#1677ff', fontSize: 13 }}>
                                {dayjs(record.proposedDueDate).format('DD/MM/YYYY')}
                              </Text>
                              {diff > 0 && (
                                <Tag color="blue" style={{ fontSize: 11, borderRadius: 8 }}>
                                  +{diff}d
                                </Tag>
                              )}
                            </Space>
                          );
                        },
                      },
                      {
                        title: t('projects.detail.col_extension_reason'),
                        dataIndex: 'reason',
                        key: 'reason',
                        ellipsis: true,
                        render: (text: string) => (
                          <Tooltip title={text} placement="topLeft">
                            <span style={{ color: '#475569' }}>{text}</span>
                          </Tooltip>
                        ),
                      },
                      {
                        title: t('projects.detail.col_extension_status'),
                        dataIndex: 'status',
                        key: 'status',
                        width: 140,
                        render: (status: ExtensionStatus) => <ExtensionStatusTag status={status} />,
                      },
                      {
                        title: t('projects.detail.col_extension_created_at'),
                        dataIndex: 'createdAt',
                        key: 'createdAt',
                        width: 130,
                        render: (date: string) => (
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {dayjs(date).format('DD/MM/YYYY')}
                          </Text>
                        ),
                      },
                      {
                        title: t('common.actions_col'),
                        key: 'actions',
                        width: 110,
                        fixed: 'right',
                        render: (_, record: DeadlineExtension) => {
                          const isPending = record.status === ExtensionStatus.PENDING;
                          const canReviewThis = isManagerOrAdmin || isLead;
                          return (
                            <Button
                              type={isPending && canReviewThis ? 'primary' : 'default'}
                              size="small"
                              icon={isPending && canReviewThis ? <FieldTimeOutlined /> : <EyeOutlined />}
                              onClick={() => {
                                setReviewingExtension(record);
                                setIsReviewExtensionModalOpen(true);
                              }}
                            >
                              {isPending && canReviewThis
                                ? t('projects.detail.review_btn')
                                : t('projects.detail.detail_btn')}
                            </Button>
                          );
                        },
                      },
                    ]}
                    dataSource={extensions}
                    rowKey="id"
                    loading={extensionsLoading}
                    pagination={{
                      pageSize: 8,
                      showTotal: (total) => t('projects.detail.total_extensions', { total }),
                    }}
                    scroll={{ x: 950 }}
                  />
                </div>
              ),
            },
            {
              key: 'roadmap',
              label: (
                <Space size={6}>
                  <ScheduleOutlined />
                  <span>{t('projects.tabs.roadmap')}</span>
                </Space>
              ),
              children: (
                <ProjectRoadmapTab
                  projectId={projectId}
                  projectManagerId={project.managerId}
                  members={members}
                  onTaskClick={handleOpenTaskDetail}
                />
              ),
            },
            {
              key: 'files',
              label: (
                <Space size={6}>
                  <FolderOpenOutlined />
                  <span>{t('projects.tabs.documents')}</span>
                </Space>
              ),
              children: (
                <ProjectDocumentsTab
                  projectId={projectId}
                  projectManagerId={project.managerId}
                  members={members}
                />
              ),
            },
            {
              key: 'activity',
              label: (
                <Space size={6}>
                  <HistoryOutlined />
                  <span>{t('projects.tabs.activities')}</span>
                </Space>
              ),
              children: <ProjectActivityTab projectId={projectId} />,
            },
          ]}
        />
      </Card>

      {/* Modal Chỉnh Sửa Dự Án */}
      <ProjectFormModal
        open={isEditModalOpen}
        onCancel={() => setIsEditModalOpen(false)}
        onSuccess={() => {
          setIsEditModalOpen(false);
          fetchProjectDetail();
        }}
        initialData={project}
        currentUserRole={role || undefined}
      />

      {/* Modal Thêm Thành Viên */}
      <AddMemberModal
        open={isAddMemberModalOpen}
        onCancel={() => setIsAddMemberModalOpen(false)}
        onSuccess={() => {
          setIsAddMemberModalOpen(false);
          fetchMembers();
          fetchProjectDetail();
        }}
        projectId={projectId}
        existingMemberUserIds={members.map((m) => m.userId)}
      />

      {/* Modal Xem Thông Tin Thành Viên */}
      <MemberDetailModal
        open={isMemberDetailModalOpen}
        onCancel={() => {
          setIsMemberDetailModalOpen(false);
          setViewingMember(null);
        }}
        member={viewingMember}
        isMainPM={viewingMember ? project.managerId === viewingMember.userId : false}
      />

      {/* Modal Tạo / Chỉnh Sửa Task */}
      <TaskFormModal
        open={isTaskModalOpen}
        onCancel={() => setIsTaskModalOpen(false)}
        onSuccess={() => {
          setIsTaskModalOpen(false);
          fetchTasks();
        }}
        projectId={projectId}
        projectMembers={members}
        initialData={selectedTask}
        initialStatus={initialTaskStatus}
      />

      {/* Modal Xem Chi Tiết Task */}
      <TaskDetailModal
        open={isDetailModalOpen}
        onClose={() => {
          setIsDetailModalOpen(false);
          setViewingTask(null);
          if (searchParams.has('taskId')) {
            const nextParams = new URLSearchParams(searchParams);
            nextParams.delete('taskId');
            setSearchParams(nextParams, { replace: true });
          }
        }}
        task={viewingTask ? { ...viewingTask, project: viewingTask.project || project || undefined } : null}
        onEdit={handleOpenEditTask}
        onDelete={handleDeleteTask}
        onTaskUpdated={() => {
          fetchTasks();
          fetchExtensions();
        }}
        canEdit={canManageTasks}
        canDelete={canManageTasks}
      />

      {/* Modal Xét Duyệt Yêu Cầu Gia Hạn (PM/Admin) */}
      <ReviewExtensionModal
        open={isReviewExtensionModalOpen}
        onCancel={() => {
          setIsReviewExtensionModalOpen(false);
          setReviewingExtension(null);
        }}
        onSuccess={() => {
          setIsReviewExtensionModalOpen(false);
          setReviewingExtension(null);
          fetchExtensions();
          fetchTasks();
        }}
        extension={reviewingExtension}
        canReview={isManagerOrAdmin || isLead}
      />
    </div>
  );
};
