import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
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
import { KanbanBoard } from '../../components/features/tasks/kanban-board';
import { TaskListTable } from '../../components/features/tasks/task-list-table';
import { TaskFormModal } from '../../components/features/tasks/task-form-modal';
import { TaskDetailModal } from '../../components/features/tasks/task-detail-modal';
import { ProjectDocumentsTab } from '../../components/features/documents/project-documents-tab';
import { ProjectRoadmapTab } from '../../components/features/roadmap/project-roadmap-tab';
import { ProjectActivityTab } from '../../components/features/activity-logs/project-activity-tab';

const { Title, Text, Paragraph } = Typography;

export const ProjectDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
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
        err.response?.data?.message || 'Không thể tải thông tin chi tiết dự án',
      );
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  const fetchMembers = useCallback(async () => {
    if (!projectId) return;
    setMembersLoading(true);
    try {
      const res = await projectService.getProjectMembers(projectId);
      setMembers(res.data);
    } catch (err: any) {
      message.error(
        err.response?.data?.message || 'Không thể tải danh sách thành viên',
      );
    } finally {
      setMembersLoading(false);
    }
  }, [projectId]);

  const fetchTasks = useCallback(async () => {
    if (!projectId) return;
    setTasksLoading(true);
    try {
      const res = await taskService.getTasks(projectId);
      setTasks(res.data);
    } catch (err: any) {
      message.error(
        err.response?.data?.message || 'Không thể tải danh sách công việc',
      );
    } finally {
      setTasksLoading(false);
    }
  }, [projectId]);

  const fetchExtensions = useCallback(async () => {
    if (!projectId) return;
    setExtensionsLoading(true);
    try {
      const res = await extensionService.getProjectExtensions(projectId, {
        status: extensionStatusFilter,
      });
      setExtensions(res.data);
    } catch (err: any) {
      console.error('Không thể tải danh sách gia hạn:', err);
    } finally {
      setExtensionsLoading(false);
    }
  }, [projectId, extensionStatusFilter]);

  useEffect(() => {
    fetchProjectDetail();
    fetchTasks();
    fetchExtensions();
  }, [fetchProjectDetail, fetchTasks, fetchExtensions]);

  // Lắng nghe sự kiện realtime của dự án qua Socket.IO
  useEffect(() => {
    if (!projectId) return;

    socket.emit('join_project', { projectId });

    const handleDeadlineRequested = () => {
      fetchExtensions();
      message.info('Có yêu cầu gia hạn deadline mới trong dự án');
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
  }, [projectId, socket, fetchExtensions, fetchTasks]);

  const handleRemoveMember = async (targetUserId: number) => {
    try {
      await projectService.removeProjectMember(projectId, targetUserId);
      message.success('Đã gỡ thành viên khỏi dự án');
      fetchMembers();
      fetchProjectDetail();
    } catch (err: any) {
      message.error(
        err.response?.data?.message || 'Không thể xóa thành viên khỏi dự án',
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
      message.success('Cập nhật trạng thái công việc thành công');
    } catch (err: any) {
      // Rollback nếu có lỗi
      setTasks(prevTasks);
      message.error(
        err.response?.data?.message || 'Không thể cập nhật trạng thái công việc',
      );
    }
  };

  const handleDeleteTask = async (taskId: number) => {
    try {
      await taskService.deleteTask(taskId);
      message.success('Đã xóa công việc thành công');
      if (viewingTask?.id === taskId) {
        setIsDetailModalOpen(false);
        setViewingTask(null);
      }
      fetchTasks();
    } catch (err: any) {
      message.error(
        err.response?.data?.message || 'Không thể xóa công việc này',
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
          title="Không Tìm Thấy Dự Án"
          subTitle={error || 'Dự án này không tồn tại hoặc bạn không có quyền truy cập.'}
          extra={
            <Button type="primary" onClick={() => navigate('/projects')}>
              Quay lại danh sách dự án
            </Button>
          }
        />
      </Card>
    );
  }

  const memberColumns: ColumnsType<ProjectMember> = [
    {
      title: 'Thành Viên',
      key: 'user',
      render: (_, record: ProjectMember) =>
        record.user ? (
          <UserAvatar
            fullName={record.user.fullName}
            avatarUrl={record.user.avatarUrl}
            subtitle={record.user.email}
            role={record.user.role}
          />
        ) : (
          <Text>ID #{record.userId}</Text>
        ),
    },
    {
      title: 'Vai Trò Trong Dự Án',
      dataIndex: 'roleInProject',
      key: 'roleInProject',
      width: 220,
      render: (roleInProj: ProjectMemberRole, record: ProjectMember) => {
        const isLead = roleInProj === ProjectMemberRole.LEAD;
        const isMainPM = project.managerId === record.userId;

        return (
          <Space direction="horizontal" size={6}>
            <Tag
              color={isLead ? 'gold' : 'blue'}
              style={{
                borderRadius: 12,
                padding: '2px 10px',
                fontWeight: 600,
                fontSize: 12,
              }}
            >
              {isLead ? 'Trưởng Nhóm (LEAD)' : 'Thành Viên (MEMBER)'}
            </Tag>
            {isMainPM && (
              <Tag color="cyan" style={{ borderRadius: 12, fontSize: 11 }}>
                Quản lý chính
              </Tag>
            )}
          </Space>
        );
      },
    },
    {
      title: 'Vai Trò Hệ Thống',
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
      title: 'Ngày Tham Gia',
      dataIndex: 'joinedAt',
      key: 'joinedAt',
      width: 150,
      render: (joinedAt: string) =>
        joinedAt ? new Date(joinedAt).toLocaleDateString('vi-VN') : '---',
    },
    {
      title: 'Thao Tác',
      key: 'actions',
      width: 110,
      align: 'right',
      render: (_, record: ProjectMember) => {
        const isMainPM = project.managerId === record.userId;

        if (!isManagerOrAdmin || isMainPM) {
          return null;
        }

        return (
          <Tooltip title="Gỡ thành viên khỏi dự án">
            <Popconfirm
              title="Xác nhận gỡ thành viên"
              description={`Bạn có chắc muốn gỡ ${record.user?.fullName || 'thành viên'} khỏi dự án này?`}
              onConfirm={() => handleRemoveMember(record.userId)}
              okText="Gỡ"
              cancelText="Hủy"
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
        );
      },
    },
  ];

  return (
    <div>
      <PageHeader
        title={project.name}
        description={`Mã dự án: ${project.code}`}
        breadcrumbs={[
          { title: 'Trang chủ', href: '/dashboard' },
          { title: 'Quản lý dự án', href: '/projects' },
          { title: project.code },
        ]}
        extra={
          <Space>
            <Button
              icon={<ArrowLeftOutlined />}
              onClick={() => navigate('/projects')}
            >
              Quay lại
            </Button>
            {isManagerOrAdmin && (
              <Button
                type="primary"
                icon={<EditOutlined />}
                onClick={() => setIsEditModalOpen(true)}
              >
                Chỉnh Sửa Dự Án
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
                <Tag
                  style={{
                    fontFamily: 'monospace',
                    fontWeight: 700,
                    fontSize: 13,
                    padding: '2px 10px',
                    backgroundColor: '#f1f5f9',
                    borderColor: '#cbd5e1',
                    color: '#1e293b',
                  }}
                >
                  {project.code}
                </Tag>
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
                {project.description || 'Chưa có mô tả chi tiết cho dự án này.'}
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
                    Quản Lý Phụ Trách (PM)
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
                      <Text strong>Chưa chỉ định</Text>
                    )}
                  </div>
                </Col>

                <Col span={12}>
                  <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>
                    Thời Hạn Dự Án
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
                        ? new Date(project.startDate).toLocaleDateString('vi-VN')
                        : '---'}
                      {' → '}
                      {project.dueDate
                        ? new Date(project.dueDate).toLocaleDateString('vi-VN')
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
          defaultActiveKey="overview"
          items={[
            {
              key: 'overview',
              label: (
                <Space size={6}>
                  <InfoCircleOutlined />
                  <span>Tổng Quan</span>
                </Space>
              ),
              children: (
                <div style={{ marginTop: 12 }}>
                  <Descriptions
                    bordered
                    column={{ xs: 1, sm: 2, md: 3 }}
                    size="middle"
                  >
                    <Descriptions.Item label="Mã Định Danh">
                      <Tag style={{ fontFamily: 'monospace', fontWeight: 600 }}>
                        {project.code}
                      </Tag>
                    </Descriptions.Item>
                    <Descriptions.Item label="Tên Dự Án">
                      <Text strong>{project.name}</Text>
                    </Descriptions.Item>
                    <Descriptions.Item label="Trạng Thái">
                      <ProjectStatusTag status={project.status} />
                    </Descriptions.Item>
                    <Descriptions.Item label="Ngày Bắt Đầu">
                      {project.startDate
                        ? new Date(project.startDate).toLocaleDateString('vi-VN')
                        : 'Chưa đặt'}
                    </Descriptions.Item>
                    <Descriptions.Item label="Hạn Hoàn Thành">
                      {project.dueDate
                        ? new Date(project.dueDate).toLocaleDateString('vi-VN')
                        : 'Chưa đặt'}
                    </Descriptions.Item>
                    <Descriptions.Item label="Tổng Số Thành Viên">
                      <Text strong>{members.length} người</Text>
                    </Descriptions.Item>
                    <Descriptions.Item label="Tổng Số Công Việc">
                      <Text strong>{tasks.length} công việc</Text>
                    </Descriptions.Item>
                    <Descriptions.Item label="Ngày Khởi Tạo">
                      {new Date(project.createdAt).toLocaleString('vi-VN')}
                    </Descriptions.Item>
                    <Descriptions.Item label="Cập Nhật Lần Cuối">
                      {new Date(project.updatedAt).toLocaleString('vi-VN')}
                    </Descriptions.Item>
                    <Descriptions.Item label="Mô Tả Dự Án" span={3}>
                      {project.description || 'Không có mô tả chi tiết.'}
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
                  <span>Bảng Kanban ({tasks.length})</span>
                </Space>
              ),
              children: (
                <div style={{ paddingTop: 8 }}>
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
                        placeholder="Tìm kiếm công việc..."
                        prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
                        allowClear
                        value={kanbanSearch}
                        onChange={(e) => setKanbanSearch(e.target.value)}
                        style={{ width: 220 }}
                      />

                      <Select
                        placeholder="Lọc độ ưu tiên"
                        allowClear
                        value={kanbanPriority}
                        onChange={setKanbanPriority}
                        style={{ width: 150 }}
                      >
                        <Select.Option value={TaskPriority.URGENT}>Khẩn cấp</Select.Option>
                        <Select.Option value={TaskPriority.HIGH}>Cao</Select.Option>
                        <Select.Option value={TaskPriority.MEDIUM}>Trung bình</Select.Option>
                        <Select.Option value={TaskPriority.LOW}>Thấp</Select.Option>
                      </Select>

                      <Select
                        placeholder="Lọc theo nhân sự"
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
                  <span>Danh Sách Công Việc</span>
                </Space>
              ),
              children: (
                <div style={{ paddingTop: 8 }}>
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
                        placeholder="Tìm kiếm công việc..."
                        prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
                        allowClear
                        value={tableSearch}
                        onChange={(e) => setTableSearch(e.target.value)}
                        style={{ width: 220 }}
                      />

                      <Select
                        placeholder="Lọc trạng thái"
                        allowClear
                        value={tableStatus}
                        onChange={setTableStatus}
                        style={{ width: 140 }}
                      >
                        <Select.Option value={TaskStatus.TODO}>Cần làm</Select.Option>
                        <Select.Option value={TaskStatus.IN_PROGRESS}>Đang làm</Select.Option>
                        <Select.Option value={TaskStatus.DONE}>Hoàn thành</Select.Option>
                      </Select>

                      <Select
                        placeholder="Lọc độ ưu tiên"
                        allowClear
                        value={tablePriority}
                        onChange={setTablePriority}
                        style={{ width: 140 }}
                      >
                        <Select.Option value={TaskPriority.URGENT}>Khẩn cấp</Select.Option>
                        <Select.Option value={TaskPriority.HIGH}>Cao</Select.Option>
                        <Select.Option value={TaskPriority.MEDIUM}>Trung bình</Select.Option>
                        <Select.Option value={TaskPriority.LOW}>Thấp</Select.Option>
                      </Select>

                      <Select
                        placeholder="Lọc theo nhân sự"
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
                        Thêm Công Việc Mới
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
                  <span>Thành Viên ({members.length})</span>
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
                        Danh Sách Nhân Sự Tham Gia Dự Án
                      </Title>
                      <Text type="secondary" style={{ fontSize: 13 }}>
                        Quản lý các thành viên và phân công vai trò phụ trách trong nhóm.
                      </Text>
                    </div>

                    {isManagerOrAdmin && (
                      <Button
                        type="primary"
                        icon={<UsergroupAddOutlined />}
                        onClick={() => setIsAddMemberModalOpen(true)}
                      >
                        Thêm Thành Viên
                      </Button>
                    )}
                  </div>

                  <Table
                    columns={memberColumns}
                    dataSource={members}
                    rowKey="id"
                    loading={membersLoading}
                    pagination={false}
                    scroll={{ x: 700 }}
                  />
                </div>
              ),
            },
            {
              key: 'extensions',
              label: (
                <Space size={6}>
                  <FieldTimeOutlined />
                  <span>Yêu Cầu Gia Hạn</span>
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
                        Danh Sách Yêu Cầu Gia Hạn Deadline
                      </Title>
                      <Text type="secondary" style={{ fontSize: 13 }}>
                        Theo dõi các đề xuất xin lùi hạn hoàn thành và thực hiện xét duyệt (dành cho Quản lý dự án).
                      </Text>
                    </div>

                    <Space size={10}>
                      <Select
                        placeholder="Lọc theo trạng thái"
                        allowClear
                        value={extensionStatusFilter}
                        onChange={(val) => setExtensionStatusFilter(val)}
                        style={{ width: 180 }}
                        options={[
                          { value: ExtensionStatus.PENDING, label: 'Chờ phê duyệt' },
                          { value: ExtensionStatus.APPROVED, label: 'Đã chấp thuận' },
                          { value: ExtensionStatus.REJECTED, label: 'Đã từ chối' },
                        ]}
                      />
                    </Space>
                  </div>

                  <Table
                    columns={[
                      {
                        title: 'Mã',
                        dataIndex: 'id',
                        key: 'id',
                        width: 70,
                        render: (val: number) => (
                          <Tag style={{ fontFamily: 'monospace', fontWeight: 600 }}>#{val}</Tag>
                        ),
                      },
                      {
                        title: 'Công Việc',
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
                              {record.task?.title || 'Công việc'}
                            </Text>
                          </div>
                        ),
                      },
                      {
                        title: 'Người Gửi Đơn',
                        key: 'requester',
                        width: 180,
                        render: (_, record: DeadlineExtension) => (
                          <UserAvatar
                            fullName={record.requester?.fullName || 'Người dùng'}
                            avatarUrl={record.requester?.avatarUrl}
                            subtitle={record.requester?.email}
                            role={record.requester?.role}
                            size="small"
                          />
                        ),
                      },
                      {
                        title: 'Điều Chỉnh Hạn',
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
                        title: 'Lý Do Xin Gia Hạn',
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
                        title: 'Trạng Thái',
                        dataIndex: 'status',
                        key: 'status',
                        width: 140,
                        render: (status: ExtensionStatus) => <ExtensionStatusTag status={status} />,
                      },
                      {
                        title: 'Thời Gian',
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
                        title: 'Thao Tác',
                        key: 'actions',
                        width: 110,
                        fixed: 'right',
                        render: (_, record: DeadlineExtension) => {
                          const isPending = record.status === ExtensionStatus.PENDING;
                          return (
                            <Button
                              type={isPending && isManagerOrAdmin ? 'primary' : 'default'}
                              size="small"
                              icon={isPending && isManagerOrAdmin ? <FieldTimeOutlined /> : <EyeOutlined />}
                              onClick={() => {
                                setReviewingExtension(record);
                                setIsReviewExtensionModalOpen(true);
                              }}
                            >
                              {isPending && isManagerOrAdmin ? 'Xét Duyệt' : 'Chi Tiết'}
                            </Button>
                          );
                        },
                      },
                    ]}
                    dataSource={extensions}
                    rowKey="id"
                    loading={extensionsLoading}
                    pagination={{ pageSize: 8, showTotal: (total) => `Tổng cộng ${total} yêu cầu` }}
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
                  <span>Lộ Trình & Milestones</span>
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
                  <span>Tài Liệu Đính Kèm</span>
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
                  <span>Nhật Ký Hoạt Động</span>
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
        canReview={isManagerOrAdmin}
      />
    </div>
  );
};
