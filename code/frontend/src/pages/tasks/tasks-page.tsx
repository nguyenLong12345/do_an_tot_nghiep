import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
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
  ProjectOutlined,
  ClearOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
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
import { useSocket } from '../../hooks/use-socket';
import { PageHeader } from '../../components/common/page-header';
import { KanbanBoard } from '../../components/features/tasks/kanban-board';
import { TaskListTable } from '../../components/features/tasks/task-list-table';
import { TaskDetailModal } from '../../components/features/tasks/task-detail-modal';
import { TaskFormModal } from '../../components/features/tasks/task-form-modal';

const { Text } = Typography;

export const TasksPage: React.FC = () => {
  const { t } = useTranslation();
  const { user, role } = useAuth();
  const isAdmin = role === UserRole.ADMIN;
  const isPM = role === UserRole.PM;
  const isMember = role === UserRole.MEMBER;
  const socket = useSocket();

  // Query params
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTaskId = searchParams.get('taskId');
  const urlStatus = searchParams.get('status') as TaskStatus | null;
  const urlOverdue = searchParams.get('overdue') === 'true';
  const urlProjectId = searchParams.get('projectId')
    ? Number(searchParams.get('projectId'))
    : undefined;

  // View mode: Mặc định luôn mở view "Danh sách" (table)
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');

  // Task data & state
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  // Projects list
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(false);

  // Filter states
  const [search, setSearch] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState<number | undefined>(
    urlProjectId && !isNaN(urlProjectId) ? urlProjectId : undefined,
  );
  const [selectedPriority, setSelectedPriority] = useState<TaskPriority | undefined>(undefined);
  const [selectedStatus, setSelectedStatus] = useState<TaskStatus | undefined>(
    urlStatus && Object.values(TaskStatus).includes(urlStatus) ? urlStatus : undefined,
  );
  const [selectedAssigneeId, setSelectedAssigneeId] = useState<number | undefined>(undefined);
  const [isOverdueOnly, setIsOverdueOnly] = useState<boolean>(urlOverdue);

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

  // 1. Fetch danh sách dự án (Backend tự động giới hạn phạm vi theo vai trò)
  const fetchProjects = useCallback(async () => {
    setProjectsLoading(true);
    try {
      const res = await projectService.getProjects({ limit: 100 });
      setProjects(res.data.data);
    } catch {
      message.error(t('common.error_occurred'));
    } finally {
      setProjectsLoading(false);
    }
  }, [t]);

  // 2. Fetch danh sách tasks theo bộ lọc
  const fetchTasks = useCallback(async () => {
    // Nếu đang ở Kanban và chưa chọn dự án, không tải toàn bộ task của hệ thống
    if (viewMode === 'kanban' && !selectedProjectId) {
      setTasks([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const params: QueryTaskParams = {
        projectId: selectedProjectId,
        priority: selectedPriority,
        status: viewMode === 'kanban' ? undefined : selectedStatus,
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
        err.response?.data?.message || t('common.error_occurred'),
      );
    } finally {
      setLoading(false);
    }
  }, [
    viewMode,
    selectedProjectId,
    selectedPriority,
    selectedStatus,
    selectedAssigneeId,
    isOverdueOnly,
    search,
    t,
  ]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  // Realtime Socket.IO: Lắng nghe cập nhật khi đã chọn một dự án cụ thể
  useEffect(() => {
    if (!selectedProjectId) return;

    socket.emit('join_project', { projectId: selectedProjectId });

    const handleTaskStatusChanged = (updatedTask: Task) => {
      setTasks((current) =>
        current.map((t) => (t.id === updatedTask.id ? { ...t, ...updatedTask } : t)),
      );
    };

    const handleTaskAssigned = (newTask: Task) => {
      setTasks((current) => {
        const exists = current.some((t) => t.id === newTask.id);
        if (exists) {
          return current.map((t) => (t.id === newTask.id ? newTask : t));
        }
        return [newTask, ...current];
      });
    };

    socket.on('task:status-changed', handleTaskStatusChanged);
    socket.on('task:assigned', handleTaskAssigned);

    return () => {
      socket.emit('leave_project', { projectId: selectedProjectId });
      socket.off('task:status-changed', handleTaskStatusChanged);
      socket.off('task:assigned', handleTaskAssigned);
    };
  }, [selectedProjectId, socket]);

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

  // Đồng bộ URL search params vào filter state khi URL thay đổi
  useEffect(() => {
    const s = searchParams.get('status') as TaskStatus | null;
    const o = searchParams.get('overdue');
    const p = searchParams.get('projectId');

    if (s && Object.values(TaskStatus).includes(s)) {
      setSelectedStatus(s);
    } else if (!s && searchParams.has('status')) {
      setSelectedStatus(undefined);
    }

    if (o === 'true') {
      setIsOverdueOnly(true);
    } else if (o === 'false' || (!o && searchParams.has('overdue'))) {
      setIsOverdueOnly(false);
    }

    if (p && !isNaN(Number(p))) {
      setSelectedProjectId(Number(p));
    }
  }, [searchParams]);

  // Danh sách nhân sự để lọc
  const assigneeOptions = useMemo(() => {
    const map = new Map<number, string>();
    for (const tItem of tasks) {
      if (tItem.assignees) {
        for (const a of tItem.assignees) {
          if (a.role !== UserRole.ADMIN) {
            map.set(a.id, a.fullName);
          }
        }
      }
      if (tItem.assignee && tItem.assignee.role !== UserRole.ADMIN) {
        map.set(tItem.assignee.id, tItem.assignee.fullName);
      }
    }
    return Array.from(map.entries()).map(([id, name]) => ({
      value: id,
      label: name,
    }));
  }, [tasks]);

  // Cập nhật trạng thái Task (hỗ trợ kéo thả trên Kanban hoặc đổi trạng thái nhanh)
  const handleStatusChange = async (taskId: number, newStatus: TaskStatus) => {
    const prevTasks = [...tasks];
    const updateTaskItem = (tItem: Task) =>
      tItem.id === taskId
        ? {
            ...tItem,
            status: newStatus,
            completedAt:
              newStatus === TaskStatus.DONE
                ? new Date().toISOString()
                : undefined,
          }
        : tItem;

    setTasks((current) => current.map(updateTaskItem));

    try {
      await taskService.updateTaskStatus(taskId, newStatus);
      message.success(t('tasks.detail.update_status_success'));
      if (viewingTask?.id === taskId) {
        setViewingTask((prev) => (prev ? { ...prev, status: newStatus } : null));
      }
    } catch (err: any) {
      setTasks(prevTasks);
      message.error(
        err.response?.data?.message || t('common.error_occurred'),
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
      message.error(t('common.error_occurred'));
    }
  };

  // Mở modal chỉnh sửa công việc
  const handleOpenEditTask = async (taskItem: Task) => {
    try {
      const res = await projectService.getProjectMembers(taskItem.projectId);
      setProjectMembers(res.data);
      setFormProjectId(taskItem.projectId);
      setEditingTask(taskItem);
      setIsTaskFormModalOpen(true);
      if (isDetailModalOpen) {
        setIsDetailModalOpen(false);
      }
    } catch {
      message.error(t('common.error_occurred'));
    }
  };

  // Xóa công việc
  const handleDeleteTask = async (taskId: number) => {
    try {
      await taskService.deleteTask(taskId);
      message.success(t('tasks.detail.delete_success'));
      if (viewingTask?.id === taskId) {
        setIsDetailModalOpen(false);
        setViewingTask(null);
      }
      fetchTasks();
    } catch (err: any) {
      message.error(
        err.response?.data?.message || t('common.error_occurred'),
      );
    }
  };

  const handleOpenDetail = (taskItem: Task) => {
    setViewingTask(taskItem);
    setIsDetailModalOpen(true);
  };

  const handleSelectProjectId = (id: number | undefined) => {
    setSelectedProjectId(id);
    const nextParams = new URLSearchParams(searchParams);
    if (id) {
      nextParams.set('projectId', String(id));
    } else {
      nextParams.delete('projectId');
    }
    setSearchParams(nextParams, { replace: true });
  };

  const handleResetFilters = () => {
    setSearch('');
    if (viewMode === 'table') {
      setSelectedProjectId(undefined);
    }
    setSelectedPriority(undefined);
    setSelectedStatus(undefined);
    setSelectedAssigneeId(undefined);
    setIsOverdueOnly(false);

    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('status');
    nextParams.delete('overdue');
    if (viewMode === 'table') {
      nextParams.delete('projectId');
    }
    setSearchParams(nextParams, { replace: true });
  };

  // Tiêu đề & mô tả theo Role
  const pageTitle = isMember ? t('tasks.page_title_member') : t('tasks.title');
  const pageSubtitle = isMember
    ? t('tasks.page_subtitle_member')
    : t('tasks.description');

  return (
    <div>
      {/* 1. Page Header */}
      <PageHeader
        title={pageTitle}
        description={pageSubtitle}
        extra={
          <Space size={12} wrap>
            {/* View Switcher */}
            <Segmented
              value={viewMode}
              onChange={(val) => setViewMode(val as 'table' | 'kanban')}
              options={[
                {
                  label: t('tasks.view_list'),
                  value: 'table',
                  icon: <UnorderedListOutlined />,
                },
                {
                  label: t('tasks.view_kanban'),
                  value: 'kanban',
                  icon: <AppstoreOutlined />,
                },
              ]}
            />

            {(isAdmin || isPM) && (
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => handleOpenCreateTask()}
                style={{
                  backgroundColor: '#2563eb',
                  borderColor: '#2563eb',
                  fontWeight: 500,
                  borderRadius: 6,
                }}
              >
                {t('tasks.new_task')}
              </Button>
            )}
          </Space>
        }
      />

      {/* 2. CHẾ ĐỘ DANH SÁCH (Default View) */}
      {viewMode === 'table' && (
        <>
          {/* Filter Bar */}
          <div
            style={{
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: 8,
              padding: '14px 16px',
              marginBottom: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            {/* Row 1: Search task */}
            <Input
              placeholder={t('tasks.search_placeholder')}
              prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
              allowClear
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ maxWidth: 420, borderRadius: 6 }}
            />

            {/* Row 2: Dropdowns & Toggles */}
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
                {/* Chọn dự án */}
                <Select
                  placeholder={t('tasks.filter_project')}
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  loading={projectsLoading}
                  value={selectedProjectId}
                  onChange={handleSelectProjectId}
                  style={{ width: 220 }}
                  options={projects.map((p) => ({
                    value: p.id,
                    label: p.name,
                  }))}
                />

                {/* Trạng thái */}
                <Select
                  placeholder={t('tasks.filter_status')}
                  allowClear
                  value={selectedStatus}
                  onChange={setSelectedStatus}
                  style={{ width: 140 }}
                >
                  <Select.Option value={TaskStatus.TODO}>{t('common.status.todo')}</Select.Option>
                  <Select.Option value={TaskStatus.IN_PROGRESS}>{t('common.status.in_progress')}</Select.Option>
                  <Select.Option value={TaskStatus.DONE}>{t('common.status.done')}</Select.Option>
                </Select>

                {/* Độ ưu tiên */}
                <Select
                  placeholder={t('tasks.filter_priority')}
                  allowClear
                  value={selectedPriority}
                  onChange={setSelectedPriority}
                  style={{ width: 140 }}
                >
                  <Select.Option value={TaskPriority.URGENT}>{t('common.priority.urgent')}</Select.Option>
                  <Select.Option value={TaskPriority.HIGH}>{t('common.priority.high')}</Select.Option>
                  <Select.Option value={TaskPriority.MEDIUM}>{t('common.priority.medium')}</Select.Option>
                  <Select.Option value={TaskPriority.LOW}>{t('common.priority.low')}</Select.Option>
                </Select>

                {/* Người thực hiện (chỉ Admin / PM) */}
                {!isMember && assigneeOptions.length > 0 && (
                  <Select
                    placeholder={t('tasks.filter_assignee')}
                    allowClear
                    showSearch
                    optionFilterProp="label"
                    value={selectedAssigneeId}
                    onChange={setSelectedAssigneeId}
                    style={{ width: 180 }}
                    options={assigneeOptions}
                  />
                )}

                {/* Toggle Chỉ quá hạn */}
                <Space size={6} style={{ cursor: 'pointer' }}>
                  <Switch
                    size="small"
                    checked={isOverdueOnly}
                    onChange={setIsOverdueOnly}
                  />
                  <Text
                    style={{
                      fontSize: 13,
                      color: isOverdueOnly ? '#ef4444' : '#475569',
                      fontWeight: isOverdueOnly ? 600 : 400,
                    }}
                  >
                    {t('tasks.overdue_only')}
                  </Text>
                </Space>
              </Space>

              {/* Nút đặt lại bộ lọc */}
              <Button
                type="text"
                icon={<ClearOutlined />}
                onClick={handleResetFilters}
                style={{ color: '#64748b', fontSize: 13 }}
              >
                {t('tasks.reset_filters')}
              </Button>
            </div>
          </div>

          {/* Dòng hiển thị số lượng công việc */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 10,
              padding: '0 2px',
            }}
          >
            <Text style={{ fontSize: 13, color: '#64748b', fontWeight: 500 }}>
              {t('tasks.total_tasks_count', { count: tasks.length })}
            </Text>
          </div>

          {/* Bảng danh sách công việc */}
          <div
            style={{
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: 8,
              overflow: 'hidden',
            }}
          >
            {loading ? (
              <div style={{ padding: 24 }}>
                <Skeleton active paragraph={{ rows: 8 }} />
              </div>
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
          </div>
        </>
      )}

      {/* 3. CHẾ ĐỘ KANBAN */}
      {viewMode === 'kanban' && (
        <div>
          {/* Nếu chưa chọn dự án: Hiển thị Empty State yêu cầu chọn dự án */}
          {!selectedProjectId ? (
            <div
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: 8,
                padding: '64px 24px',
                textAlign: 'center',
                minHeight: 450,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <div
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 32,
                  backgroundColor: '#eff6ff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 16,
                }}
              >
                <ProjectOutlined style={{ fontSize: 32, color: '#2563eb' }} />
              </div>
              <Text
                strong
                style={{
                  fontSize: 18,
                  color: '#0f172a',
                  display: 'block',
                  marginBottom: 8,
                }}
              >
                {t('tasks.kanban_select_project_title')}
              </Text>
              <Text
                type="secondary"
                style={{
                  fontSize: 13,
                  color: '#64748b',
                  maxWidth: 440,
                  display: 'block',
                  marginBottom: 24,
                  lineHeight: 1.5,
                }}
              >
                {t('tasks.kanban_select_project_desc')}
              </Text>

              <Select
                placeholder={t('tasks.kanban_select_project_placeholder')}
                showSearch
                optionFilterProp="label"
                loading={projectsLoading}
                value={selectedProjectId}
                onChange={handleSelectProjectId}
                style={{ width: 340, maxWidth: '100%' }}
                options={projects.map((p) => ({
                  value: p.id,
                  label: p.name,
                }))}
              />
            </div>
          ) : (
            /* Khi đã chọn dự án: Hiển thị Kanban Selector, Filters và Kanban Board */
            <div>
              {/* Kanban Control Bar */}
              <div
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: 8,
                  padding: '14px 16px',
                  marginBottom: 16,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                {/* Hàng 1: Project Selector & Task count */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 12,
                  }}
                >
                  <Space align="center" size={10} wrap>
                    <Text strong style={{ fontSize: 14, color: '#0f172a' }}>
                      {t('tasks.filter_project')}:
                    </Text>
                    <Select
                      style={{ minWidth: 280, maxWidth: 420 }}
                      showSearch
                      optionFilterProp="label"
                      loading={projectsLoading}
                      value={selectedProjectId}
                      onChange={handleSelectProjectId}
                      options={projects.map((p) => ({
                        value: p.id,
                        label: p.name,
                      }))}
                    />
                  </Space>

                  <Text style={{ fontSize: 13, color: '#64748b', fontWeight: 500 }}>
                    {t('tasks.total_tasks_count', { count: tasks.length })}
                  </Text>
                </div>

                {/* Hàng 2: Bộ lọc Search, Priority, Assignee, Overdue */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 12,
                    paddingTop: 10,
                    borderTop: '1px solid #f1f5f9',
                  }}
                >
                  <Space wrap size={10}>
                    <Input
                      placeholder={t('tasks.search_placeholder')}
                      prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
                      allowClear
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      style={{ width: 220, borderRadius: 6 }}
                    />

                    {/* Độ ưu tiên */}
                    <Select
                      placeholder={t('tasks.filter_priority')}
                      allowClear
                      value={selectedPriority}
                      onChange={setSelectedPriority}
                      style={{ width: 140 }}
                    >
                      <Select.Option value={TaskPriority.URGENT}>{t('common.priority.urgent')}</Select.Option>
                      <Select.Option value={TaskPriority.HIGH}>{t('common.priority.high')}</Select.Option>
                      <Select.Option value={TaskPriority.MEDIUM}>{t('common.priority.medium')}</Select.Option>
                      <Select.Option value={TaskPriority.LOW}>{t('common.priority.low')}</Select.Option>
                    </Select>

                    {/* Người thực hiện */}
                    {!isMember && assigneeOptions.length > 0 && (
                      <Select
                        placeholder={t('tasks.filter_assignee')}
                        allowClear
                        showSearch
                        optionFilterProp="label"
                        value={selectedAssigneeId}
                        onChange={setSelectedAssigneeId}
                        style={{ width: 180 }}
                        options={assigneeOptions}
                      />
                    )}

                    {/* Toggle Chỉ quá hạn */}
                    <Space size={6} style={{ cursor: 'pointer' }}>
                      <Switch
                        size="small"
                        checked={isOverdueOnly}
                        onChange={setIsOverdueOnly}
                      />
                      <Text
                        style={{
                          fontSize: 13,
                          color: isOverdueOnly ? '#ef4444' : '#475569',
                          fontWeight: isOverdueOnly ? 600 : 400,
                        }}
                      >
                        {t('tasks.overdue_only')}
                      </Text>
                    </Space>
                  </Space>

                  <Button
                    type="text"
                    icon={<ClearOutlined />}
                    onClick={handleResetFilters}
                    style={{ color: '#64748b', fontSize: 13 }}
                  >
                    {t('tasks.reset_filters')}
                  </Button>
                </div>
              </div>

              {/* Bảng Kanban kéo thả */}
              {loading ? (
                <div
                  style={{
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: 8,
                    padding: 24,
                  }}
                >
                  <Skeleton active paragraph={{ rows: 10 }} />
                </div>
              ) : (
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
              )}
            </div>
          )}
        </div>
      )}

      {/* Modal Chọn Dự Án Đích (Khi PM/Admin bấm Tạo công việc mới mà chưa chọn dự án) */}
      <Modal
        title={t('tasks.pick_project_modal_title')}
        open={isPickProjectModalOpen}
        onCancel={() => setIsPickProjectModalOpen(false)}
        onOk={() => {
          if (pickedProjectId) {
            setIsPickProjectModalOpen(false);
            handleOpenCreateTask(pickedProjectId);
          } else {
            message.warning(t('tasks.pick_project_warning'));
          }
        }}
        okText={t('tasks.pick_project_modal_btn')}
        cancelText={t('common.cancel')}
        width={450}
        okButtonProps={{
          style: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
        }}
      >
        <div style={{ padding: '16px 0' }}>
          <Text type="secondary" style={{ display: 'block', marginBottom: 8 }}>
            {t('tasks.pick_project_modal_desc')}
          </Text>
          <Select
            placeholder={t('tasks.filter_project')}
            showSearch
            optionFilterProp="label"
            value={pickedProjectId}
            onChange={setPickedProjectId}
            style={{ width: '100%' }}
            options={projects.map((p) => ({
              value: p.id,
              label: p.name,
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
