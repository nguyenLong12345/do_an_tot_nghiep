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
  Alert,
  Input,
  Select,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  ArrowLeftOutlined,
  EditOutlined,
  ReloadOutlined,
  UsergroupAddOutlined,
  DeleteOutlined,
  CrownOutlined,
  UserOutlined,
  CalendarOutlined,
  InfoCircleOutlined,
  AppstoreOutlined,
  UnorderedListOutlined,
  ScheduleOutlined,
  FolderOpenOutlined,
  PlusOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import { projectService } from '../../services/project.service';
import { taskService } from '../../services/task.service';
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

  useEffect(() => {
    fetchProjectDetail();
    fetchTasks();
  }, [fetchProjectDetail, fetchTasks]);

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
              icon={isLead ? <CrownOutlined /> : <UserOutlined />}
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
            <Button
              icon={<ReloadOutlined />}
              onClick={() => {
                fetchProjectDetail();
                fetchMembers();
                fetchTasks();
              }}
            >
              Làm mới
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
                        options={members.map((m) => ({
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
                      canEditTask={isManagerOrAdmin}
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
                        options={members.map((m) => ({
                          value: m.userId,
                          label: m.user?.fullName || `User #${m.userId}`,
                        }))}
                      />
                    </Space>

                    {isManagerOrAdmin && (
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
                    canEdit={isManagerOrAdmin}
                    canDelete={isManagerOrAdmin}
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
              key: 'roadmap',
              label: (
                <Space size={6}>
                  <ScheduleOutlined />
                  <span>Lộ Trình & Milestones</span>
                </Space>
              ),
              children: (
                <div style={{ padding: '24px 0' }}>
                  <Alert
                    type="info"
                    showIcon
                    message="Phân Hệ Lộ Trình & Cột Mốc Phát Triển (Sprint 3)"
                    description="Tại Sprint 3, tính năng theo dõi tiến độ theo Roadmap tổng thể và các Milestones bàn giao sẽ được tích hợp."
                  />
                </div>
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
                <div style={{ padding: '24px 0' }}>
                  <Alert
                    type="info"
                    showIcon
                    message="Kho Tài Liệu Dự Án (Project Files)"
                    description="Upload và lưu trữ tài liệu đặc tả, thiết kế kiến trúc và hợp đồng liên quan đến dự án."
                  />
                </div>
              ),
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
        task={viewingTask}
        onEdit={handleOpenEditTask}
        onDelete={handleDeleteTask}
        canEdit={isManagerOrAdmin}
        canDelete={isManagerOrAdmin}
      />
    </div>
  );
};
