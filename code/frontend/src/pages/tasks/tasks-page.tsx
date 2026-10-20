import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Card,
  Row,
  Col,
  Statistic,
  Input,
  Select,
  Button,
  Space,
  Segmented,
  Typography,
  Skeleton,
  Modal,
  Switch,
  message,
} from 'antd';
import {
  AppstoreOutlined,
  UnorderedListOutlined,
  SearchOutlined,
  PlusOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  SyncOutlined,
  WarningOutlined,
  FolderOutlined,
} from '@ant-design/icons';
import { taskService } from '../../services/task.service';
import { projectService } from '../../services/project.service';
import {
  TaskPriority,
  TaskStatus,
  type Task,
  type QueryTaskParams,
} from '../../types/task';
import type { Project, ProjectMember } from '../../types/project';
import { UserRole } from '../../types/auth';
import { useAuth } from '../../hooks/use-auth';
import { PageHeader } from '../../components/common/page-header';
import { KanbanBoard } from '../../components/features/tasks/kanban-board';
import { TaskListTable } from '../../components/features/tasks/task-list-table';
import { TaskDetailModal } from '../../components/features/tasks/task-detail-modal';
import { TaskFormModal } from '../../components/features/tasks/task-form-modal';

const { Text } = Typography;

export const TasksPage: React.FC = () => {
  const { user, role } = useAuth();
  const isAdmin = role === UserRole.ADMIN;
  const isPM = role === UserRole.PM;
  const isMember = role === UserRole.MEMBER;

  // View mode: kanban or table
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');

  // Query params (đọc taskId từ URL khi click vào thông báo)
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTaskId = searchParams.get('taskId');

  // Task data & state
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  // Projects list for filter & task creation
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(false);

  // Filter states
  const [search, setSearch] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState<number | undefined>(undefined);
  const [selectedPriority, setSelectedPriority] = useState<TaskPriority | undefined>(undefined);
  const [selectedStatus, setSelectedStatus] = useState<TaskStatus | undefined>(undefined);
  const [selectedAssigneeId, setSelectedAssigneeId] = useState<number | undefined>(undefined);
  const [isOverdueOnly, setIsOverdueOnly] = useState<boolean>(false);

  // Modals
  const [viewingTask, setViewingTask] = useState<Task | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isTaskFormModalOpen, setIsTaskFormModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [formProjectId, setFormProjectId] = useState<number | null>(null);
  const [projectMembers, setProjectMembers] = useState<ProjectMember[]>([]);

  // Project picker modal for creating task if no project is pre-selected
  const [isPickProjectModalOpen, setIsPickProjectModalOpen] = useState(false);
  const [pickedProjectId, setPickedProjectId] = useState<number | undefined>(undefined);

  // 1. Fetch danh sách dự án có sẵn
  const fetchProjects = useCallback(async () => {
    setProjectsLoading(true);
    try {
      const res = await projectService.getProjects({ limit: 100 });
      setProjects(res.data.data);
    } catch {
      message.error('Không thể tải danh sách dự án');
    } finally {
      setProjectsLoading(false);
    }
  }, []);

  // 2. Fetch danh sách tasks tập trung từ API GET /tasks
  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const params: QueryTaskParams = {
        projectId: selectedProjectId,
        priority: selectedPriority,
        status: selectedStatus,
        assigneeId: selectedAssigneeId,
        isOverdue: isOverdueOnly ? true : undefined,
      };

      if (search.trim()) {
        params.search = search.trim();
      }

      const res = await taskService.getAllTasks(params);
      setTasks(res.data);
    } catch (err: any) {
      message.error(
        err.response?.data?.message || 'Không thể tải danh sách công việc',
      );
    } finally {
      setLoading(false);
    }
  }, [
    selectedProjectId,
    selectedPriority,
    selectedStatus,
    selectedAssigneeId,
    isOverdueOnly,
    search,
  ]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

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
          .catch(() => {});
      }
    }
  }, [urlTaskId, tasks]);

  // Danh sách nhân sự để lọc (tổng hợp từ các dự án đã tải)
  const assigneeOptions = useMemo(() => {
    const map = new Map<number, string>();
    for (const t of tasks) {
      if (t.assignees) {
        for (const a of t.assignees) {
          if (a.role !== UserRole.ADMIN) {
            map.set(a.id, a.fullName);
          }
        }
      }
      if (t.assignee && t.assignee.role !== UserRole.ADMIN) {
        map.set(t.assignee.id, t.assignee.fullName);
      }
    }
    return Array.from(map.entries()).map(([id, name]) => ({
      value: id,
      label: name,
    }));
  }, [tasks]);

  // Thống kê KPIs từ tập dữ liệu công việc hiện tại
  const kpiStats = useMemo(() => {
    const total = tasks.length;
    const todo = tasks.filter((t) => t.status === TaskStatus.TODO).length;
    const inProgress = tasks.filter((t) => t.status === TaskStatus.IN_PROGRESS).length;
    const done = tasks.filter((t) => t.status === TaskStatus.DONE).length;
    const overdue = tasks.filter(
      (t) =>
        t.dueDate &&
        t.status !== TaskStatus.DONE &&
        new Date(t.dueDate).getTime() < new Date().setHours(0, 0, 0, 0),
    ).length;

    return { total, todo, inProgress, done, overdue };
  }, [tasks]);

  // Cập nhật trạng thái Task (hỗ trợ kéo thả trên Kanban hoặc đổi trạng thái nhanh)
  const handleStatusChange = async (taskId: number, newStatus: TaskStatus) => {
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
      if (viewingTask?.id === taskId) {
        setViewingTask((prev) => (prev ? { ...prev, status: newStatus } : null));
      }
    } catch (err: any) {
      setTasks(prevTasks);
      message.error(
        err.response?.data?.message || 'Không thể cập nhật trạng thái công việc',
      );
    }
  };

  // Mở modal tạo công việc mới (chỉ PM hoặc Admin)
  const handleOpenCreateTask = async (targetProjectId?: number) => {
    const effectiveProjectId = targetProjectId || selectedProjectId;

    if (!effectiveProjectId) {
      // Nếu chưa chọn dự án nào, mở modal chọn dự án trước
      setIsPickProjectModalOpen(true);
      return;
    }

    try {
      const res = await projectService.getProjectMembers(effectiveProjectId);
      setProjectMembers(res.data);
      setFormProjectId(effectiveProjectId);
      setEditingTask(null);
      setIsTaskFormModalOpen(true);
    } catch {
      message.error('Không thể tải thành viên của dự án đã chọn');
    }
  };

  // Mở modal chỉnh sửa công việc
  const handleOpenEditTask = async (task: Task) => {
    try {
      const res = await projectService.getProjectMembers(task.projectId);
      setProjectMembers(res.data);
      setFormProjectId(task.projectId);
      setEditingTask(task);
      setIsTaskFormModalOpen(true);
      if (isDetailModalOpen) {
        setIsDetailModalOpen(false);
      }
    } catch {
      message.error('Không thể tải danh sách thành viên dự án');
    }
  };

  // Xóa công việc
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

  const handleOpenDetail = (task: Task) => {
    setViewingTask(task);
    setIsDetailModalOpen(true);
  };

  const handleResetFilters = () => {
    setSearch('');
    setSelectedProjectId(undefined);
    setSelectedPriority(undefined);
    setSelectedStatus(undefined);
    setSelectedAssigneeId(undefined);
    setIsOverdueOnly(false);
  };

  return (
    <div>
      {/* Tiêu đề trang & Thanh chuyển đổi chế độ xem */}
      <PageHeader
        title={
          isMember
            ? 'Công Việc Của Tôi'
            : isAdmin
              ? 'Quản Lý Công Việc Toàn Doanh Nghiệp'
              : 'Quản Lý Công Việc Dự Án'
        }
        description={
          isMember
            ? 'Theo dõi toàn bộ các đầu việc được phân công, hạn chót và tiến độ thực hiện'
            : 'Giám sát tiến độ công việc tập trung trên toàn bộ các dự án phụ trách'
        }
        extra={
          <Space size={12} wrap>
            <Segmented
              value={viewMode}
              onChange={(val) => setViewMode(val as 'kanban' | 'table')}
              options={[
                {
                  label: 'Bảng Kanban',
                  value: 'kanban',
                  icon: <AppstoreOutlined />,
                },
                {
                  label: 'Danh Sách',
                  value: 'table',
                  icon: <UnorderedListOutlined />,
                },
              ]}
            />

            {(isAdmin || isPM) && (
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => handleOpenCreateTask()}
              >
                Thêm Công Việc Mới
              </Button>
            )}
          </Space>
        }
      />

      {/* 5 Thẻ Thống Kê Tiến Độ KPI Nhanh */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={12} sm={8} lg={4} style={{ flex: '1 1 200px' }}>
          <Card bordered={false} styles={{ body: { padding: '16px 20px' } }}>
            <Statistic
              title={<Text type="secondary" style={{ fontSize: 13 }}>Tổng Công Việc</Text>}
              value={kpiStats.total}
              prefix={<FolderOutlined style={{ color: '#2563eb', marginRight: 6 }} />}
              valueStyle={{ fontWeight: 700, fontSize: 24, color: '#0f172a' }}
            />
          </Card>
        </Col>

        <Col xs={12} sm={8} lg={4} style={{ flex: '1 1 200px' }}>
          <Card bordered={false} styles={{ body: { padding: '16px 20px' } }}>
            <Statistic
              title={<Text type="secondary" style={{ fontSize: 13 }}>Cần Làm</Text>}
              value={kpiStats.todo}
              prefix={<ClockCircleOutlined style={{ color: '#64748b', marginRight: 6 }} />}
              valueStyle={{ fontWeight: 700, fontSize: 24, color: '#475569' }}
            />
          </Card>
        </Col>

        <Col xs={12} sm={8} lg={4} style={{ flex: '1 1 200px' }}>
          <Card bordered={false} styles={{ body: { padding: '16px 20px' } }}>
            <Statistic
              title={<Text type="secondary" style={{ fontSize: 13 }}>Đang Thực Hiện</Text>}
              value={kpiStats.inProgress}
              prefix={<SyncOutlined spin={kpiStats.inProgress > 0} style={{ color: '#0284c7', marginRight: 6 }} />}
              valueStyle={{ fontWeight: 700, fontSize: 24, color: '#0284c7' }}
            />
          </Card>
        </Col>

        <Col xs={12} sm={8} lg={4} style={{ flex: '1 1 200px' }}>
          <Card bordered={false} styles={{ body: { padding: '16px 20px' } }}>
            <Statistic
              title={<Text type="secondary" style={{ fontSize: 13 }}>Đã Hoàn Thành</Text>}
              value={kpiStats.done}
              prefix={<CheckCircleOutlined style={{ color: '#16a34a', marginRight: 6 }} />}
              valueStyle={{ fontWeight: 700, fontSize: 24, color: '#16a34a' }}
            />
          </Card>
        </Col>

        <Col xs={12} sm={8} lg={4} style={{ flex: '1 1 200px' }}>
          <Card
            bordered={false}
            styles={{ body: { padding: '16px 20px' } }}
            style={{
              backgroundColor: kpiStats.overdue > 0 ? '#fff1f2' : undefined,
              borderColor: kpiStats.overdue > 0 ? '#fecdd3' : undefined,
            }}
          >
            <Statistic
              title={
                <Text
                  style={{
                    fontSize: 13,
                    color: kpiStats.overdue > 0 ? '#e11d48' : undefined,
                    fontWeight: kpiStats.overdue > 0 ? 600 : 400,
                  }}
                >
                  Quá Hạn Deadline
                </Text>
              }
              value={kpiStats.overdue}
              prefix={<WarningOutlined style={{ color: '#e11d48', marginRight: 6 }} />}
              valueStyle={{
                fontWeight: 700,
                fontSize: 24,
                color: kpiStats.overdue > 0 ? '#e11d48' : '#64748b',
              }}
            />
          </Card>
        </Col>
      </Row>

      {/* Thanh Bộ Lọc Đa Năng */}
      <Card bordered={false} style={{ marginBottom: 16 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <Space wrap size={10}>
            {/* Ô tìm kiếm tiêu đề hoặc mô tả */}
            <Input
              placeholder="Tìm kiếm công việc..."
              prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
              allowClear
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: 220 }}
            />

            {/* Chọn dự án */}
            <Select
              placeholder="Chọn dự án"
              allowClear
              showSearch
              optionFilterProp="label"
              loading={projectsLoading}
              value={selectedProjectId}
              onChange={setSelectedProjectId}
              style={{ width: 200 }}
              options={projects.map((p) => ({
                value: p.id,
                label: `[${p.code}] ${p.name}`,
              }))}
            />

            {/* Độ ưu tiên */}
            <Select
              placeholder="Độ ưu tiên"
              allowClear
              value={selectedPriority}
              onChange={setSelectedPriority}
              style={{ width: 140 }}
            >
              <Select.Option value={TaskPriority.URGENT}>Khẩn cấp</Select.Option>
              <Select.Option value={TaskPriority.HIGH}>Cao</Select.Option>
              <Select.Option value={TaskPriority.MEDIUM}>Trung bình</Select.Option>
              <Select.Option value={TaskPriority.LOW}>Thấp</Select.Option>
            </Select>

            {/* Trạng thái (chỉ hiện khi xem Bảng, vì Kanban đã chia cột theo trạng thái) */}
            {viewMode === 'table' && (
              <Select
                placeholder="Trạng thái"
                allowClear
                value={selectedStatus}
                onChange={setSelectedStatus}
                style={{ width: 140 }}
              >
                <Select.Option value={TaskStatus.TODO}>Cần làm</Select.Option>
                <Select.Option value={TaskStatus.IN_PROGRESS}>Đang làm</Select.Option>
                <Select.Option value={TaskStatus.DONE}>Hoàn thành</Select.Option>
              </Select>
            )}

            {/* Lọc theo nhân sự phân công (dành cho PM/Admin) */}
            {!isMember && assigneeOptions.length > 0 && (
              <Select
                placeholder="Người thực hiện"
                allowClear
                showSearch
                optionFilterProp="label"
                value={selectedAssigneeId}
                onChange={setSelectedAssigneeId}
                style={{ width: 180 }}
                options={assigneeOptions}
              />
            )}



            {/* Toggle chỉ xem quá hạn */}
            <Space size={6}>
              <Switch
                size="small"
                checked={isOverdueOnly}
                onChange={setIsOverdueOnly}
              />
              <Text
                style={{
                  fontSize: 13,
                  color: isOverdueOnly ? '#e11d48' : undefined,
                  fontWeight: isOverdueOnly ? 600 : 400,
                }}
              >
                Chỉ việc quá hạn
              </Text>
            </Space>
          </Space>

          <Space size={8}>
            <Button onClick={handleResetFilters}>Đặt lại bộ lọc</Button>
          </Space>
        </div>
      </Card>

      {/* Vùng Hiển Thị Nội Dung (Kanban Board hoặc Table View) */}
      <Card bordered={false}>
        {loading ? (
          <Skeleton active paragraph={{ rows: 10 }} />
        ) : viewMode === 'kanban' ? (
          <KanbanBoard
            tasks={tasks}
            onStatusChange={handleStatusChange}
            onCardClick={handleOpenDetail}
            canEditTask={isAdmin || isPM}
            currentUserId={user?.id}
            currentUserRole={role || undefined}
            onEditTask={handleOpenEditTask}
            onDeleteTask={handleDeleteTask}
            showProjectTag={true}
          />
        ) : (
          <TaskListTable
            tasks={tasks}
            loading={loading}
            onTaskClick={handleOpenDetail}
            onEditTask={handleOpenEditTask}
            onDeleteTask={handleDeleteTask}
            canEdit={isAdmin || isPM}
            canDelete={isAdmin || isPM}
            showProjectColumn={true}
          />
        )}
      </Card>

      {/* Modal Chọn Dự Án Đích (Khi PM/Admin bấm Tạo công việc mới mà chưa chọn dự án) */}
      <Modal
        title="Chọn Dự Án Cho Công Việc Mới"
        open={isPickProjectModalOpen}
        onCancel={() => setIsPickProjectModalOpen(false)}
        onOk={() => {
          if (pickedProjectId) {
            setIsPickProjectModalOpen(false);
            handleOpenCreateTask(pickedProjectId);
          } else {
            message.warning('Vui lòng chọn một dự án');
          }
        }}
        okText="Tiếp Tục Tạo Công Việc"
        cancelText="Hủy"
        width={450}
      >
        <div style={{ padding: '16px 0' }}>
          <Text type="secondary" style={{ display: 'block', marginBottom: 8 }}>
            Vui lòng chọn dự án mà công việc này thuộc về:
          </Text>
          <Select
            placeholder="Tìm và chọn dự án..."
            showSearch
            optionFilterProp="label"
            value={pickedProjectId}
            onChange={setPickedProjectId}
            style={{ width: '100%' }}
            options={projects.map((p) => ({
              value: p.id,
              label: `[${p.code}] ${p.name}`,
            }))}
          />
        </div>
      </Modal>

      {/* Modal Xem Chi Tiết Công Việc (Bình luận realtime & Xin gia hạn deadline) */}
      <TaskDetailModal
        open={isDetailModalOpen}
        onClose={() => {
          setIsDetailModalOpen(false);
          setViewingTask(null);
          if (searchParams.get('taskId')) {
            const nextParams = new URLSearchParams(searchParams);
            nextParams.delete('taskId');
            setSearchParams(nextParams, { replace: true });
          }
        }}
        task={viewingTask}
        canEdit={isAdmin || isPM}
        canDelete={isAdmin || isPM}
        onEdit={handleOpenEditTask}
        onDelete={handleDeleteTask}
        onTaskUpdated={fetchTasks}
      />

      {/* Modal Tạo / Chỉnh Sửa Công Việc */}
      {formProjectId && (
        <TaskFormModal
          open={isTaskFormModalOpen}
          onCancel={() => {
            setIsTaskFormModalOpen(false);
            setEditingTask(null);
            setFormProjectId(null);
          }}
          onSuccess={() => {
            setIsTaskFormModalOpen(false);
            setEditingTask(null);
            setFormProjectId(null);
            fetchTasks();
          }}
          projectId={formProjectId}
          projectMembers={projectMembers}
          initialData={editingTask}
        />
      )}
    </div>
  );
};
export default TasksPage;
