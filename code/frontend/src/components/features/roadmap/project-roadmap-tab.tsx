import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Space,
  Typography,
  Button,
  Tag,
  Progress,
  Popconfirm,
  Tooltip,
  Empty,
  Skeleton,
  Segmented,
  Table,
  message,
  Select,
  Input,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  CalendarOutlined,
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  SearchOutlined,
  RightOutlined,
  DownOutlined,
  LeftOutlined,
  EyeOutlined,
  AimOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import isoWeek from 'dayjs/plugin/isoWeek';
import isBetween from 'dayjs/plugin/isBetween';
import { useTranslation } from 'react-i18next';

dayjs.extend(isoWeek);
dayjs.extend(isBetween);

import { roadmapService } from '../../../services/roadmap.service';
import { milestoneService } from '../../../services/milestone.service';
import { taskService } from '../../../services/task.service';
import {
  MilestoneStatus,
  type Roadmap,
  type Milestone,
} from '../../../types/roadmap';
import {
  TaskStatus,
  TaskPriority,
  type Task,
} from '../../../types/task';
import { useAuth } from '../../../hooks/use-auth';
import { UserRole } from '../../../types/auth';
import { type ProjectMember } from '../../../types/project';
import { MilestoneStatusTag } from './milestone-status-tag';
import { TaskStatusTag } from '../tasks/task-status-tag';
import { TaskPriorityTag } from '../tasks/task-priority-tag';
import { UserAvatar } from '../../common/user-avatar';
import { MilestoneFormModal } from './milestone-form-modal';
import { MilestoneDetailDrawer } from './milestone-detail-drawer';
import { TaskFormModal } from '../tasks/task-form-modal';
import { TaskDetailModal } from '../tasks/task-detail-modal';
import { ProgressRemarkStrip } from '../../common/progress-remark-strip';
import { evaluateProjectRoadmapProgress } from '../../../utils/progress-evaluation.helper';

const { Text } = Typography;

interface ProjectRoadmapTabProps {
  projectId: number;
  projectManagerId: number;
  members: ProjectMember[];
  onTaskClick?: (task: Task) => void;
}

type ViewMode = 'timeline' | 'list' | 'milestones';
type TimelineScale = 'week' | 'month';

// Chiều cao đồng bộ giữa cột cố định bên trái và Gantt bên phải
const ROW_HEIGHT_MILESTONE = 46;
const ROW_HEIGHT_TASK = 38;

export const ProjectRoadmapTab: React.FC<ProjectRoadmapTabProps> = ({
  projectId,
  projectManagerId,
  members,
  onTaskClick,
}) => {
  const { t, i18n } = useTranslation();
  const { user, role } = useAuth();
  const [roadmaps, setRoadmaps] = useState<Roadmap[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [allTasks, setAllTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  // Chế độ xem: 'timeline' (Mặc định) | 'list' | 'milestones'
  const [viewMode, setViewMode] = useState<ViewMode>('timeline');

  // Thước đo thời gian trên Timeline: 'week' | 'month'
  const [timelineScale, setTimelineScale] = useState<TimelineScale>('week');

  // Bộ lọc cho chế độ xem Danh sách
  const [search, setSearch] = useState('');
  const [selectedMilestoneFilter, setSelectedMilestoneFilter] = useState<'ALL' | number | 'UNASSIGNED'>('ALL');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<'ALL' | TaskStatus>('ALL');

  // Trạng thái thu gọn/mở rộng từng Milestone trong Timeline
  const [expandedMilestoneIds, setExpandedMilestoneIds] = useState<number[]>([]);
  const [isUnassignedExpanded, setIsUnassignedExpanded] = useState<boolean>(true);

  // Ref container cuộn Timeline bên phải
  const timelineScrollRef = useRef<HTMLDivElement>(null);

  // Modals & Drawer state
  const [isMilestoneModalOpen, setIsMilestoneModalOpen] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState<Milestone | null>(null);

  const [isDetailDrawerOpen, setIsDetailDrawerOpen] = useState(false);
  const [viewingMilestone, setViewingMilestone] = useState<Milestone | null>(null);

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [taskModalMilestoneId, setTaskModalMilestoneId] = useState<number | undefined>(undefined);

  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [viewingTask, setViewingTask] = useState<Task | null>(null);

  const isManagerOrAdmin = role === UserRole.ADMIN || projectManagerId === user?.id;

  // Tải dữ liệu lộ trình
  const fetchData = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const [roadmapsRes, milestonesRes, tasksRes] = await Promise.all([
        roadmapService.getProjectRoadmaps(projectId),
        milestoneService.getProjectMilestones(projectId),
        taskService.getTasks(projectId),
      ]);
      setRoadmaps(roadmapsRes.data);
      setMilestones(milestonesRes.data);
      setAllTasks(tasksRes.data);

      // Mặc định mở rộng tất cả các cột mốc
      setExpandedMilestoneIds(milestonesRes.data.map((m) => m.id));
    } catch (err: unknown) {
      const errorMsg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || t('common.load_error');
      message.error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, [projectId, t]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Roadmap duy nhất của Project
  const singleRoadmap = roadmaps[0] || null;

  // Thống kê tổng hợp nhỏ gọn
  const totalMilestonesCount = milestones.length;
  const totalTasksCount = allTasks.length;
  const doneTasksCount = allTasks.filter((t) => t.status === TaskStatus.DONE).length;
  const overallPercentage =
    totalTasksCount > 0
      ? Math.round((doneTasksCount / totalTasksCount) * 100)
      : 0;

  // Nhóm tasks theo Milestone và tasks chưa gắn Milestone
  const unassignedTasks = useMemo(() => {
    return allTasks.filter((t) => !t.milestoneId);
  }, [allTasks]);

  const tasksByMilestone = useMemo(() => {
    const map = new Map<number, Task[]>();
    for (const m of milestones) {
      map.set(m.id, []);
    }
    for (const t of allTasks) {
      if (t.milestoneId && map.has(t.milestoneId)) {
        map.get(t.milestoneId)!.push(t);
      }
    }
    return map;
  }, [milestones, allTasks]);

  // Đánh giá và sinh nhận xét tiến độ Lộ trình hiện tại
  const isEn = i18n.language?.startsWith('en');
  const roadmapRemark = useMemo(() => {
    return evaluateProjectRoadmapProgress(milestones, allTasks, isEn);
  }, [milestones, allTasks, isEn]);

  // Toggle mở rộng / thu gọn Milestone
  const toggleMilestone = (mId: number) => {
    setExpandedMilestoneIds((prev) =>
      prev.includes(mId) ? prev.filter((id) => id !== mId) : [...prev, mId],
    );
  };

  // Click vào Task để xem chi tiết
  const handleTaskClick = (task: Task) => {
    if (onTaskClick) {
      onTaskClick(task);
    } else {
      setViewingTask(task);
      setIsDetailModalOpen(true);
    }
  };

  // Mở Drawer chi tiết Milestone
  const handleOpenMilestoneDetail = (m: Milestone) => {
    setViewingMilestone(m);
    setIsDetailDrawerOpen(true);
  };

  // Mở Modal tạo / sửa Milestone
  const handleOpenCreateMilestone = () => {
    setEditingMilestone(null);
    setIsMilestoneModalOpen(true);
  };

  const handleOpenEditMilestone = (m: Milestone) => {
    setEditingMilestone(m);
    setIsMilestoneModalOpen(true);
  };

  const handleDeleteMilestone = async (mId: number) => {
    try {
      await milestoneService.deleteMilestone(mId);
      message.success(t('roadmap.drawer.delete_success'));
      fetchData();
    } catch {
      message.error(t('common.error_occurred'));
    }
  };

  // Mở Modal tạo / sửa Task
  const handleOpenCreateTask = (milestoneId?: number) => {
    setEditingTask(null);
    setTaskModalMilestoneId(milestoneId);
    setIsTaskModalOpen(true);
  };

  const handleOpenEditTask = (task: Task) => {
    setEditingTask(task);
    setTaskModalMilestoneId(task.milestoneId);
    setIsTaskModalOpen(true);
  };

  const handleDeleteTask = async (taskId: number) => {
    try {
      await taskService.deleteTask(taskId);
      message.success(t('tasks.messages.delete_success'));
      fetchData();
    } catch {
      message.error(t('common.error_occurred'));
    }
  };

  // ==========================================
  // TÍNH TOÁN DỮ LIỆU TIMELINE GRID (THÁNG / TUẦN)
  // ==========================================
  const timelineData = useMemo(() => {
    const dates: dayjs.Dayjs[] = [];
    milestones.forEach((m) => {
      if (m.dueDate) dates.push(dayjs(m.dueDate));
    });
    allTasks.forEach((t) => {
      if (t.startDate) dates.push(dayjs(t.startDate));
      if (t.dueDate) dates.push(dayjs(t.dueDate));
    });

    const now = dayjs().startOf('day');
    dates.push(now);

    let minD = now.subtract(7, 'day');
    let maxD = now.add(45, 'day');

    if (dates.length > 0) {
      minD = dates.reduce((min, d) => (d.isBefore(min) ? d : min), dates[0]);
      maxD = dates.reduce((max, d) => (d.isAfter(max) ? d : max), dates[0]);
    }

    if (maxD.diff(minD, 'day') < 45) {
      maxD = minD.add(45, 'day');
    }

    if (timelineScale === 'week') {
      const startGrid = minD.subtract(7, 'day').startOf('isoWeek');
      const endGrid = maxD.add(14, 'day').endOf('isoWeek');
      const totalDays = endGrid.diff(startGrid, 'day') + 1;

      const columns: {
        key: string;
        label: string;
        subLabel: string;
        start: dayjs.Dayjs;
        end: dayjs.Dayjs;
        width: number;
      }[] = [];

      let curr = startGrid;
      const colWidth = 130;
      while (curr.isBefore(endGrid)) {
        const weekEnd = curr.add(6, 'day');
        columns.push({
          key: curr.format('YYYY-WW'),
          label: `${t('roadmap.week_prefix')} ${curr.isoWeek()}`,
          subLabel: `${curr.format('DD/MM')} - ${weekEnd.format('DD/MM')}`,
          start: curr,
          end: weekEnd,
          width: colWidth,
        });
        curr = curr.add(7, 'day');
      }

      const totalWidth = columns.length * colWidth;

      return {
        startGrid,
        endGrid,
        totalDays,
        columns,
        colWidth,
        totalWidth,
      };
    } else {
      // Month scale
      const startGrid = minD.subtract(14, 'day').startOf('month');
      const endGrid = maxD.add(30, 'day').endOf('month');
      const totalDays = endGrid.diff(startGrid, 'day') + 1;

      const columns: {
        key: string;
        label: string;
        subLabel: string;
        start: dayjs.Dayjs;
        end: dayjs.Dayjs;
        width: number;
      }[] = [];

      let curr = startGrid;
      const colWidth = 180;
      while (curr.isBefore(endGrid)) {
        const monthEnd = curr.endOf('month');
        columns.push({
          key: curr.format('YYYY-MM'),
          label: `${t('roadmap.month_prefix')} ${curr.format('MM/YYYY')}`,
          subLabel: `${curr.format('DD/MM')} - ${monthEnd.format('DD/MM')}`,
          start: curr,
          end: monthEnd,
          width: colWidth,
        });
        curr = curr.add(1, 'month').startOf('month');
      }

      const totalWidth = columns.length * colWidth;

      return {
        startGrid,
        endGrid,
        totalDays,
        columns,
        colWidth,
        totalWidth,
      };
    }
  }, [milestones, allTasks, timelineScale, t]);

  // Tính vị trí pixel cho 1 khoảng thời gian
  const getBarPosition = useCallback(
    (startStr?: string, endStr?: string, defaultSpanDays = 6) => {
      const { startGrid, totalWidth, totalDays } = timelineData;

      let start = startStr ? dayjs(startStr) : null;
      let end = endStr ? dayjs(endStr) : null;

      if (!start && !end) return null;

      if (start && !end) {
        end = start.add(defaultSpanDays, 'day');
      } else if (!start && end) {
        start = end.subtract(defaultSpanDays, 'day');
      }

      if (!start || !end) return null;

      if (end.isBefore(start)) {
        end = start.add(1, 'day');
      }

      const offsetStart = start.diff(startGrid, 'day');
      const spanDays = Math.max(1, end.diff(start, 'day') + 1);

      const left = Math.round((offsetStart / totalDays) * totalWidth);
      const width = Math.max(24, Math.round((spanDays / totalDays) * totalWidth));

      return { left, width, start, end };
    },
    [timelineData],
  );

  // Vị trí hôm nay (Today Marker)
  const todayPosition = useMemo(() => {
    const { startGrid, totalWidth, totalDays, endGrid } = timelineData;
    const now = dayjs().startOf('day');
    if (now.isBefore(startGrid) || now.isAfter(endGrid)) return null;

    const offset = now.diff(startGrid, 'day');
    return Math.round((offset / totalDays) * totalWidth);
  }, [timelineData]);

  // Cuộn tới ngày hôm nay
  const handleScrollToToday = useCallback(() => {
    if (todayPosition !== null && timelineScrollRef.current) {
      timelineScrollRef.current.scrollTo({
        left: Math.max(0, todayPosition - 220),
        behavior: 'smooth',
      });
    }
  }, [todayPosition]);

  // Cuộn sang trái / phải
  const handleShiftTimeline = (direction: 'left' | 'right') => {
    if (timelineScrollRef.current) {
      const delta = direction === 'left' ? -350 : 350;
      timelineScrollRef.current.scrollBy({
        left: delta,
        behavior: 'smooth',
      });
    }
  };

  // Tự động cuộn đến Today khi dữ liệu nạp xong
  useEffect(() => {
    if (!loading && todayPosition !== null && timelineScrollRef.current) {
      const timer = setTimeout(() => {
        handleScrollToToday();
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [loading, timelineScale, todayPosition, handleScrollToToday]);

  // ==========================================
  // BẢNG DANH SÁCH (TABLE VIEW) COLUMNS
  // ==========================================
  const filteredTasksForList = useMemo(() => {
    return allTasks.filter((t) => {
      // 1. Tìm kiếm từ khóa
      if (search.trim()) {
        const kw = search.trim().toLowerCase();
        const matchTitle = t.title.toLowerCase().includes(kw);
        const matchDesc = t.description?.toLowerCase().includes(kw) || false;
        if (!matchTitle && !matchDesc) return false;
      }

      // 2. Lọc theo Cột mốc
      if (selectedMilestoneFilter === 'UNASSIGNED') {
        if (t.milestoneId) return false;
      } else if (selectedMilestoneFilter !== 'ALL') {
        if (t.milestoneId !== selectedMilestoneFilter) return false;
      }

      // 3. Lọc theo trạng thái
      if (selectedStatusFilter !== 'ALL') {
        if (t.status !== selectedStatusFilter) return false;
      }

      return true;
    });
  }, [allTasks, search, selectedMilestoneFilter, selectedStatusFilter]);

  const listTableColumns: ColumnsType<Task> = [
    {
      title: t('tasks.table.task_name'),
      dataIndex: 'title',
      key: 'title',
      render: (title: string, record: Task) => (
        <div>
          <Text
            strong
            style={{ color: '#0f172a', cursor: 'pointer', fontSize: 13 }}
            onClick={() => handleTaskClick(record)}
          >
            {title}
          </Text>
          {record.description && (
            <Text
              type="secondary"
              ellipsis
              style={{ fontSize: 12, display: 'block', maxWidth: 360 }}
            >
              {record.description}
            </Text>
          )}
        </div>
      ),
    },
    {
      title: t('tasks.table.milestone'),
      key: 'milestone',
      width: 220,
      render: (_, record) => {
        if (!record.milestoneId) {
          return (
            <Tag color="default" style={{ borderRadius: 4, fontSize: 11 }}>
              {t('roadmap.unassigned_milestone')}
            </Tag>
          );
        }
        const m = milestones.find((item) => item.id === record.milestoneId);
        if (!m) return '-';
        return (
          <Tooltip title={`${t('roadmap.milestones.due_date')}: ${dayjs(m.dueDate).format('DD/MM/YYYY')}`}>
            <Tag
              color="blue"
              style={{
                borderRadius: 4,
                fontSize: 12,
                cursor: 'pointer',
                fontWeight: 500,
              }}
              onClick={() => handleOpenMilestoneDetail(m)}
            >
              ◆ {m.title}
            </Tag>
          </Tooltip>
        );
      },
    },
    {
      title: t('tasks.table.status'),
      dataIndex: 'status',
      key: 'status',
      width: 130,
      render: (status: TaskStatus) => <TaskStatusTag status={status} />,
    },
    {
      title: t('tasks.table.priority'),
      dataIndex: 'priority',
      key: 'priority',
      width: 110,
      render: (priority: TaskPriority) => <TaskPriorityTag priority={priority} />,
    },
    {
      title: t('tasks.table.assignee'),
      key: 'assignees',
      width: 140,
      render: (_, record) => {
        const assignees = record.assignees || (record.assignee ? [record.assignee] : []);
        if (assignees.length === 0) {
          return <Text type="secondary" style={{ fontSize: 12 }}>{t('common.unassigned')}</Text>;
        }
        return (
          <Space size={-6}>
            {assignees.map((a) => (
              <UserAvatar
                key={a.id}
                fullName={a.fullName}
                avatarUrl={a.avatarUrl}
                role={a.role}
                size={22}
                showName={false}
              />
            ))}
          </Space>
        );
      },
    },
    {
      title: t('tasks.table.due_date'),
      dataIndex: 'dueDate',
      key: 'dueDate',
      width: 120,
      render: (dueDate: string) => {
        if (!dueDate) return '-';
        const isOverdue = dayjs(dueDate).isBefore(dayjs(), 'day');
        return (
          <Text
            style={{
              fontSize: 12,
              color: isOverdue ? '#ef4444' : '#475569',
              fontWeight: isOverdue ? 600 : 400,
            }}
          >
            {dayjs(dueDate).format('DD/MM/YYYY')}
          </Text>
        );
      },
    },
    {
      title: t('common.actions_col'),
      key: 'actions',
      width: 110,
      align: 'right',
      render: (_, record) => (
        <Space size={4}>
          <Tooltip title={t('common.view_details')}>
            <Button
              type="text"
              size="small"
              icon={<EyeOutlined style={{ color: '#1677ff' }} />}
              onClick={() => handleTaskClick(record)}
            />
          </Tooltip>
          {isManagerOrAdmin && (
            <>
              <Tooltip title={t('common.edit')}>
                <Button
                  type="text"
                  size="small"
                  icon={<EditOutlined style={{ color: '#d97706' }} />}
                  onClick={() => handleOpenEditTask(record)}
                />
              </Tooltip>
              <Tooltip title={t('common.delete')}>
                <Popconfirm
                  title={t('common.confirm_delete')}
                  description={t('roadmap.delete_task_confirm')}
                  onConfirm={() => handleDeleteTask(record.id)}
                  okText={t('common.delete')}
                  cancelText={t('common.cancel')}
                  okButtonProps={{ danger: true }}
                >
                  <Button type="text" size="small" danger icon={<DeleteOutlined />} />
                </Popconfirm>
              </Tooltip>
            </>
          )}
        </Space>
      ),
    },
  ];

  // ==========================================
  // BẢNG CỘT MỐC (MILESTONES VIEW) COLUMNS
  // ==========================================
  const milestoneTableColumns: ColumnsType<Milestone> = [
    {
      title: t('roadmap.milestones.title'),
      dataIndex: 'title',
      key: 'title',
      render: (title: string, record: Milestone) => (
        <div>
          <Space size={6}>
            <span style={{ color: '#2563eb', fontSize: 14 }}>◆</span>
            <Text
              strong
              style={{ color: '#0f172a', cursor: 'pointer', fontSize: 13 }}
              onClick={() => handleOpenMilestoneDetail(record)}
            >
              {title}
            </Text>
          </Space>
          {record.description && (
            <Text
              type="secondary"
              ellipsis
              style={{ fontSize: 12, display: 'block', maxWidth: 400, marginTop: 2 }}
            >
              {record.description}
            </Text>
          )}
        </div>
      ),
    },
    {
      title: t('roadmap.milestones.due_date'),
      dataIndex: 'dueDate',
      key: 'dueDate',
      width: 170,
      render: (dueDate: string) => (
        <Space size={6}>
          <CalendarOutlined style={{ color: '#64748b', fontSize: 12 }} />
          <Text style={{ fontSize: 13, color: '#334155' }}>
            {dueDate ? dayjs(dueDate).format('DD/MM/YYYY') : '-'}
          </Text>
        </Space>
      ),
    },
    {
      title: t('common.progress'),
      key: 'progress',
      width: 220,
      render: (_, record: Milestone) => {
        const mTasks = tasksByMilestone.get(record.id) || [];
        const total = mTasks.length;
        const done = mTasks.filter((t) => t.status === TaskStatus.DONE).length;
        const pct = total > 0 ? Math.round((done / total) * 100) : 0;

        return (
          <div style={{ maxWidth: 180 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
              <Text type="secondary" style={{ fontSize: 11 }}>
                {done}/{total} {t('roadmap.tasks_count').toLowerCase()}
              </Text>
              <Text strong style={{ fontSize: 11, color: pct === 100 ? '#16a34a' : '#2563eb' }}>
                {pct}%
              </Text>
            </div>
            <Progress
              percent={pct}
              size="small"
              strokeColor={pct === 100 ? '#22c55e' : '#3b82f6'}
              showInfo={false}
            />
          </div>
        );
      },
    },
    {
      title: t('roadmap.milestones.status'),
      dataIndex: 'status',
      key: 'status',
      width: 140,
      render: (status: MilestoneStatus) => <MilestoneStatusTag status={status} />,
    },
    {
      title: t('common.actions_col'),
      key: 'actions',
      width: 140,
      align: 'right',
      render: (_, record) => (
        <Space size={6}>
          <Button
            size="small"
            type="link"
            onClick={() => handleOpenMilestoneDetail(record)}
            style={{ padding: 0, fontSize: 12 }}
          >
            {t('common.view_details')}
          </Button>
          {isManagerOrAdmin && (
            <>
              <Button
                size="small"
                type="text"
                icon={<EditOutlined style={{ color: '#d97706' }} />}
                onClick={() => handleOpenEditMilestone(record)}
              />
              <Popconfirm
                title={t('common.confirm_delete')}
                description={t('roadmap.delete_milestone_confirm')}
                onConfirm={() => handleDeleteMilestone(record.id)}
                okText={t('common.delete')}
                cancelText={t('common.cancel')}
                okButtonProps={{ danger: true }}
              >
                <Button size="small" type="text" danger icon={<DeleteOutlined />} />
              </Popconfirm>
            </>
          )}
        </Space>
      ),
    },
  ];

  if (loading) {
    return (
      <div style={{ padding: '24px 0' }}>
        <Skeleton active paragraph={{ rows: 8 }} />
      </div>
    );
  }

  return (
    <div style={{ background: '#ffffff', borderRadius: 8 }}>
      {/* ========================================================= */}
      {/* 1. HEADER & OVERVIEW BAR                                  */}
      {/* ========================================================= */}
      <div
        style={{
          padding: '16px 20px',
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <AimOutlined style={{ fontSize: 18, color: '#2563eb' }} />
            <Text strong style={{ fontSize: 16, color: '#0f172a' }}>
              {t('roadmap.tab_title')}
            </Text>
          </div>
          <Text type="secondary" style={{ fontSize: 13 }}>
            {t('roadmap.tab_subtitle')}
          </Text>
        </div>

        {/* Thông số tổng quan nhỏ gọn + Progress bar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 6,
              padding: '6px 14px',
            }}
          >
            <Text style={{ fontSize: 12, color: '#334155' }}>
              <strong style={{ color: '#0f172a' }}>{totalMilestonesCount}</strong> {t('roadmap.milestones_count')}
            </Text>
            <span style={{ color: '#cbd5e1' }}>•</span>
            <Text style={{ fontSize: 12, color: '#334155' }}>
              <strong style={{ color: '#0f172a' }}>{totalTasksCount}</strong> {t('roadmap.tasks_count')}
            </Text>
            <span style={{ color: '#cbd5e1' }}>•</span>
            <Text style={{ fontSize: 12, color: overallPercentage === 100 ? '#16a34a' : '#2563eb' }}>
              <strong>{overallPercentage}%</strong> {t('roadmap.completed')}
            </Text>
            <div style={{ width: 60, marginLeft: 4 }}>
              <Progress
                percent={overallPercentage}
                size="small"
                showInfo={false}
                strokeColor={overallPercentage === 100 ? '#22c55e' : '#3b82f6'}
              />
            </div>
          </div>

          {isManagerOrAdmin && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={handleOpenCreateMilestone}
              style={{ fontWeight: 500 }}
            >
              {t('roadmap.create_milestone_btn')}
            </Button>
          )}
        </div>
      </div>

      {/* ========================================================= */}
      {/* 1.1. PROGRESS REMARK STRIP (DÒNG NHẬN XÉT TIẾN ĐỘ LỘ TRÌNH) */}
      {/* ========================================================= */}
      <div style={{ padding: '12px 20px 0 20px' }}>
        <ProgressRemarkStrip
          type={roadmapRemark.type}
          title={roadmapRemark.title}
          message={roadmapRemark.message}
          style={{ marginBottom: 0 }}
        />
      </div>

      {/* ========================================================= */}
      {/* 2. CONTROLS BAR: VIEW SWITCHER + TIMELINE NAV CONTROLS    */}
      {/* ========================================================= */}
      <div
        style={{
          padding: '12px 20px',
          borderBottom: '1px solid #f1f5f9',
          background: '#f8fafc',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        {/* View Switcher: [ Timeline ] [ Danh sách ] [ Milestones ] */}
        <Segmented
          value={viewMode}
          onChange={(val) => setViewMode(val as ViewMode)}
          options={[
            { label: t('roadmap.view_timeline'), value: 'timeline' },
            { label: t('roadmap.view_list'), value: 'list' },
            { label: `${t('roadmap.view_milestones')} (${totalMilestonesCount})`, value: 'milestones' },
          ]}
        />

        {/* Timeline Controls (chỉ hiển thị khi đang ở viewMode === 'timeline') */}
        {viewMode === 'timeline' && (
          <Space size={10} wrap>
            <Segmented
              size="small"
              value={timelineScale}
              onChange={(val) => setTimelineScale(val as TimelineScale)}
              options={[
                { label: t('roadmap.scale_week'), value: 'week' },
                { label: t('roadmap.scale_month'), value: 'month' },
              ]}
            />

            <Button
              size="small"
              onClick={handleScrollToToday}
              disabled={todayPosition === null}
              style={{ fontSize: 12 }}
            >
              {t('roadmap.today')}
            </Button>

            <Space.Compact size="small">
              <Button icon={<LeftOutlined />} onClick={() => handleShiftTimeline('left')} />
              <Button icon={<RightOutlined />} onClick={() => handleShiftTimeline('right')} />
            </Space.Compact>
          </Space>
        )}
      </div>

      {/* ========================================================= */}
      {/* 3. MAIN CONTENT: TIMELINE / LIST / MILESTONES             */}
      {/* ========================================================= */}

      {/* CHẾ ĐỘ 1: TIMELINE (GANTT CHART THEO MILESTONES) */}
      {viewMode === 'timeline' && (
        <div style={{ padding: '16px 20px' }}>
          {milestones.length === 0 && unassignedTasks.length === 0 ? (
            <div style={{ padding: '64px 0', textAlign: 'center' }}>
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={
                  <div>
                    <Text strong style={{ fontSize: 15, display: 'block', marginBottom: 4 }}>
                      {t('roadmap.empty_roadmap')}
                    </Text>
                    <Text type="secondary" style={{ fontSize: 13 }}>
                      {t('roadmap.empty_roadmap_desc')}
                    </Text>
                  </div>
                }
              >
                {isManagerOrAdmin && (
                  <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={handleOpenCreateMilestone}
                  >
                    {t('roadmap.add_first_milestone')}
                  </Button>
                )}
              </Empty>
            </div>
          ) : (
            <div
              style={{
                display: 'flex',
                border: '1px solid #e2e8f0',
                borderRadius: 8,
                overflow: 'hidden',
                background: '#ffffff',
              }}
            >
              {/* CỘT CỐ ĐỊNH BÊN TRÁI: MILESTONES & TASKS */}
              <div
                style={{
                  width: 380,
                  minWidth: 340,
                  maxWidth: 420,
                  flexShrink: 0,
                  borderRight: '1px solid #e2e8f0',
                  background: '#ffffff',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                {/* Header Bên Trái */}
                <div
                  style={{
                    height: 48,
                    padding: '0 14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: '#f8fafc',
                    borderBottom: '1px solid #e2e8f0',
                    fontWeight: 600,
                    fontSize: 12,
                    color: '#475569',
                  }}
                >
                  <span>{t('roadmap.col_milestone_and_tasks')}</span>
                  <span>{t('roadmap.col_status')}</span>
                </div>

                {/* Danh Sách Các Hàng (Milestones và Tasks con) */}
                <div style={{ flex: 1 }}>
                  {milestones.map((m) => {
                    const isExpanded = expandedMilestoneIds.includes(m.id);
                    const mTasks = tasksByMilestone.get(m.id) || [];
                    const doneCount = mTasks.filter((t) => t.status === TaskStatus.DONE).length;
                    const pct = mTasks.length > 0 ? Math.round((doneCount / mTasks.length) * 100) : 0;

                    return (
                      <React.Fragment key={m.id}>
                        {/* Hàng Cột Mốc (Milestone Row) */}
                        <div
                          style={{
                            height: ROW_HEIGHT_MILESTONE,
                            padding: '0 12px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            background: '#f8fafc',
                            borderBottom: '1px solid #e2e8f0',
                            borderLeft: '3px solid #2563eb',
                            boxSizing: 'border-box',
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 6,
                              flex: 1,
                              minWidth: 0,
                              cursor: 'pointer',
                            }}
                            onClick={() => toggleMilestone(m.id)}
                          >
                            <span style={{ fontSize: 10, color: '#64748b', width: 14 }}>
                              {isExpanded ? <DownOutlined /> : <RightOutlined />}
                            </span>
                            <span style={{ color: '#2563eb', fontSize: 13, flexShrink: 0 }}>◆</span>
                            <Tooltip title={m.title}>
                              <Text
                                strong
                                ellipsis
                                style={{
                                  fontSize: 13,
                                  color: '#0f172a',
                                  maxWidth: 180,
                                }}
                              >
                                {m.title}
                              </Text>
                            </Tooltip>
                            <span
                              style={{
                                fontSize: 11,
                                color: '#64748b',
                                background: '#e2e8f0',
                                padding: '1px 6px',
                                borderRadius: 10,
                                flexShrink: 0,
                              }}
                            >
                              {mTasks.length}
                            </span>
                          </div>

                          <Space size={6} style={{ flexShrink: 0 }}>
                            <span
                              style={{
                                fontSize: 11,
                                fontWeight: 600,
                                color: pct === 100 ? '#16a34a' : '#2563eb',
                              }}
                            >
                              {pct}%
                            </span>
                            <MilestoneStatusTag status={m.status} />
                          </Space>
                        </div>

                        {/* Các Hàng Task Con Thuộc Cột Mốc (Nếu mở rộng) */}
                        {isExpanded &&
                          mTasks.map((task) => (
                            <div
                              key={task.id}
                              style={{
                                height: ROW_HEIGHT_TASK,
                                padding: '0 12px 0 34px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                background: '#ffffff',
                                borderBottom: '1px solid #f1f5f9',
                                boxSizing: 'border-box',
                                transition: 'background 0.15s',
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.backgroundColor = '#f8fafc';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.backgroundColor = '#ffffff';
                              }}
                            >
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 6,
                                  flex: 1,
                                  minWidth: 0,
                                  cursor: 'pointer',
                                }}
                                onClick={() => handleTaskClick(task)}
                              >
                                <span style={{ color: '#94a3b8', fontSize: 8 }}>●</span>
                                <Tooltip title={task.title}>
                                  <Text
                                    ellipsis
                                    style={{
                                      fontSize: 12,
                                      color: '#334155',
                                      maxWidth: 180,
                                    }}
                                  >
                                    {task.title}
                                  </Text>
                                </Tooltip>
                              </div>

                              <Space size={6} style={{ flexShrink: 0 }}>
                                {(() => {
                                  const assignees = task.assignees || (task.assignee ? [task.assignee] : []);
                                  if (assignees.length === 0) return null;
                                  const first = assignees[0];
                                  return (
                                    <UserAvatar
                                      fullName={first.fullName}
                                      avatarUrl={first.avatarUrl}
                                      role={first.role}
                                      size={20}
                                      showName={false}
                                    />
                                  );
                                })()}
                                <TaskStatusTag status={task.status} />
                              </Space>
                            </div>
                          ))}
                      </React.Fragment>
                    );
                  })}

                  {/* KHU VỰC: CÁC CÔNG VIỆC CHƯA GẮN MILESTONE (Nếu có) */}
                  {unassignedTasks.length > 0 && (
                    <React.Fragment>
                      {/* Hàng Tiêu Đề Chưa Gắn Milestone */}
                      <div
                        style={{
                          height: ROW_HEIGHT_MILESTONE,
                          padding: '0 12px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          background: '#f8fafc',
                          borderBottom: '1px solid #e2e8f0',
                          borderLeft: '3px solid #94a3b8',
                          boxSizing: 'border-box',
                          cursor: 'pointer',
                        }}
                        onClick={() => setIsUnassignedExpanded(!isUnassignedExpanded)}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1 }}>
                          <span style={{ fontSize: 10, color: '#64748b', width: 14 }}>
                            {isUnassignedExpanded ? <DownOutlined /> : <RightOutlined />}
                          </span>
                          <span style={{ color: '#94a3b8', fontSize: 14 }}>○</span>
                          <Text strong style={{ fontSize: 13, color: '#475569' }}>
                            {t('roadmap.unassigned_milestones_group')}
                          </Text>
                          <span
                            style={{
                              fontSize: 11,
                              color: '#64748b',
                              background: '#e2e8f0',
                              padding: '1px 6px',
                              borderRadius: 10,
                            }}
                          >
                            {unassignedTasks.length}
                          </span>
                        </div>
                        <Tag color="default" style={{ margin: 0, borderRadius: 4, fontSize: 11 }}>
                          {t('roadmap.optional_badge')}
                        </Tag>
                      </div>

                      {/* Các Task Chưa Gắn Milestone */}
                      {isUnassignedExpanded &&
                        unassignedTasks.map((task) => (
                          <div
                            key={task.id}
                            style={{
                              height: ROW_HEIGHT_TASK,
                              padding: '0 12px 0 34px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              background: '#ffffff',
                              borderBottom: '1px solid #f1f5f9',
                              boxSizing: 'border-box',
                              transition: 'background 0.15s',
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.backgroundColor = '#f8fafc';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.backgroundColor = '#ffffff';
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 6,
                                flex: 1,
                                minWidth: 0,
                                cursor: 'pointer',
                              }}
                              onClick={() => handleTaskClick(task)}
                            >
                              <span style={{ color: '#cbd5e1', fontSize: 8 }}>○</span>
                              <Tooltip title={task.title}>
                                <Text
                                  ellipsis
                                  style={{
                                    fontSize: 12,
                                    color: '#475569',
                                    maxWidth: 180,
                                  }}
                                >
                                  {task.title}
                                </Text>
                              </Tooltip>
                            </div>

                            <Space size={6} style={{ flexShrink: 0 }}>
                              {(() => {
                                const assignees = task.assignees || (task.assignee ? [task.assignee] : []);
                                if (assignees.length === 0) return null;
                                const first = assignees[0];
                                return (
                                  <UserAvatar
                                    fullName={first.fullName}
                                    avatarUrl={first.avatarUrl}
                                    role={first.role}
                                    size={20}
                                    showName={false}
                                  />
                                );
                              })()}
                              <TaskStatusTag status={task.status} />
                            </Space>
                          </div>
                        ))}
                    </React.Fragment>
                  )}
                </div>
              </div>

              {/* KHU VỰC CUỘN NGANG BÊN PHẢI: TIMELINE GANTT BARS */}
              <div
                ref={timelineScrollRef}
                style={{
                  flex: 1,
                  overflowX: 'auto',
                  overflowY: 'hidden',
                  background: '#ffffff',
                  position: 'relative',
                }}
              >
                <div style={{ width: timelineData.totalWidth, minWidth: '100%', position: 'relative' }}>
                  {/* Grid Header (Tuần / Tháng) */}
                  <div
                    style={{
                      height: 48,
                      display: 'flex',
                      borderBottom: '1px solid #e2e8f0',
                      background: '#f8fafc',
                    }}
                  >
                    {timelineData.columns.map((col) => (
                      <div
                        key={col.key}
                        style={{
                          width: col.width,
                          minWidth: col.width,
                          borderRight: '1px solid #e2e8f0',
                          padding: '6px 8px',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'center',
                          alignItems: 'center',
                          boxSizing: 'border-box',
                        }}
                      >
                        <Text strong style={{ fontSize: 12, color: '#334155' }}>
                          {col.label}
                        </Text>
                        <Text type="secondary" style={{ fontSize: 10 }}>
                          {col.subLabel}
                        </Text>
                      </div>
                    ))}
                  </div>

                  {/* Vạch Kẻ Hôm Nay (Today Marker) */}
                  {todayPosition !== null && (
                    <div
                      style={{
                        position: 'absolute',
                        left: todayPosition,
                        top: 0,
                        bottom: 0,
                        width: 2,
                        backgroundColor: '#ef4444',
                        zIndex: 4,
                        pointerEvents: 'none',
                      }}
                    >
                      <div
                        style={{
                          position: 'absolute',
                          top: 4,
                          left: -28,
                          background: '#ef4444',
                          color: '#ffffff',
                          fontSize: 10,
                          fontWeight: 600,
                          padding: '1px 6px',
                          borderRadius: 4,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {t('roadmap.today')}
                      </div>
                    </div>
                  )}

                  {/* Body Hàng Milestone & Tasks trên Timeline */}
                  {milestones.map((m) => {
                    const isExpanded = expandedMilestoneIds.includes(m.id);
                    const mTasks = tasksByMilestone.get(m.id) || [];
                    const doneCount = mTasks.filter((t) => t.status === TaskStatus.DONE).length;
                    const pct = mTasks.length > 0 ? Math.round((doneCount / mTasks.length) * 100) : 0;

                    // Tính vị trí cột mốc trên timeline
                    const mPos = getBarPosition(undefined, m.dueDate, 10);

                    return (
                      <React.Fragment key={m.id}>
                        {/* Hàng Milestone Bar */}
                        <div
                          style={{
                            height: ROW_HEIGHT_MILESTONE,
                            borderBottom: '1px solid #e2e8f0',
                            position: 'relative',
                            background: '#fafafa',
                            boxSizing: 'border-box',
                          }}
                        >
                          {mPos && (
                            <Tooltip
                              title={
                                <div>
                                  <div style={{ fontWeight: 600 }}>{m.title}</div>
                                  <div>{t('roadmap.milestones.due_date')}: {dayjs(m.dueDate).format('DD/MM/YYYY')}</div>
                                  <div>{t('common.progress')}: {pct}% ({doneCount}/{mTasks.length} {t('roadmap.tasks_count').toLowerCase()})</div>
                                </div>
                              }
                            >
                              <div
                                onClick={() => handleOpenMilestoneDetail(m)}
                                style={{
                                  position: 'absolute',
                                  left: Math.max(0, mPos.left),
                                  width: Math.max(80, mPos.width),
                                  top: 10,
                                  height: 26,
                                  borderRadius: 4,
                                  background:
                                    pct === 100
                                      ? 'linear-gradient(90deg, #16a34a, #22c55e)'
                                      : 'linear-gradient(90deg, #1d4ed8, #3b82f6)',
                                  color: '#ffffff',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  padding: '0 8px',
                                  fontSize: 11,
                                  fontWeight: 600,
                                  boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                                  cursor: 'pointer',
                                  zIndex: 2,
                                }}
                              >
                                <span style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                                  ◆ {m.title}
                                </span>
                                <span style={{ marginLeft: 6, flexShrink: 0 }}>{pct}%</span>
                              </div>
                            </Tooltip>
                          )}
                        </div>

                        {/* Các Hàng Task Bars Thuộc Cột Mốc */}
                        {isExpanded &&
                          mTasks.map((task) => {
                            const tPos = getBarPosition(task.startDate, task.dueDate, 5);
                            const isOverdue =
                              task.dueDate &&
                              task.status !== TaskStatus.DONE &&
                              dayjs(task.dueDate).isBefore(dayjs(), 'day');

                            return (
                              <div
                                key={task.id}
                                style={{
                                  height: ROW_HEIGHT_TASK,
                                  borderBottom: '1px solid #f1f5f9',
                                  position: 'relative',
                                  boxSizing: 'border-box',
                                }}
                              >
                                {tPos && (
                                  <Tooltip
                                    title={
                                      <div>
                                        <div style={{ fontWeight: 600 }}>{task.title}</div>
                                        <div>
                                          {t('projects.start_date')}:{' '}
                                          {task.startDate ? dayjs(task.startDate).format('DD/MM') : '?'}{' '}
                                          → {task.dueDate ? dayjs(task.dueDate).format('DD/MM/YYYY') : '?'}
                                        </div>
                                        <div>{t('tasks.table.status')}: {task.status}</div>
                                      </div>
                                    }
                                  >
                                    <div
                                      onClick={() => handleTaskClick(task)}
                                      style={{
                                        position: 'absolute',
                                        left: Math.max(0, tPos.left),
                                        width: Math.max(36, tPos.width),
                                        top: 8,
                                        height: 22,
                                        borderRadius: 4,
                                        backgroundColor:
                                          task.status === TaskStatus.DONE
                                            ? '#22c55e'
                                            : task.status === TaskStatus.IN_PROGRESS
                                              ? '#3b82f6'
                                              : '#94a3b8',
                                        border: isOverdue ? '1.5px solid #ef4444' : 'none',
                                        color: '#ffffff',
                                        display: 'flex',
                                        alignItems: 'center',
                                        padding: '0 6px',
                                        fontSize: 11,
                                        cursor: 'pointer',
                                        overflow: 'hidden',
                                        whiteSpace: 'nowrap',
                                        textOverflow: 'ellipsis',
                                        boxShadow: '0 1px 2px rgba(0,0,0,0.06)',
                                        zIndex: 2,
                                      }}
                                    >
                                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                        {task.title}
                                      </span>
                                    </div>
                                  </Tooltip>
                                )}
                              </div>
                            );
                          })}
                      </React.Fragment>
                    );
                  })}

                  {/* Timeline Cho Các Task Chưa Gắn Milestone */}
                  {unassignedTasks.length > 0 && (
                    <React.Fragment>
                      {/* Hàng trống ngăn cách */}
                      <div
                        style={{
                          height: ROW_HEIGHT_MILESTONE,
                          borderBottom: '1px solid #e2e8f0',
                          background: '#f8fafc',
                        }}
                      />

                      {/* Các Task Bars Chưa Gắn Milestone */}
                      {isUnassignedExpanded &&
                        unassignedTasks.map((task) => {
                          const tPos = getBarPosition(task.startDate, task.dueDate, 5);
                          return (
                            <div
                              key={task.id}
                              style={{
                                height: ROW_HEIGHT_TASK,
                                borderBottom: '1px solid #f1f5f9',
                                position: 'relative',
                                boxSizing: 'border-box',
                              }}
                            >
                              {tPos && (
                                <Tooltip
                                  title={
                                    <div>
                                      <div style={{ fontWeight: 600 }}>{task.title}</div>
                                      <div>({t('roadmap.unassigned_milestone')})</div>
                                      <div>
                                        {t('projects.start_date')}:{' '}
                                        {task.startDate ? dayjs(task.startDate).format('DD/MM') : '?'}{' '}
                                        → {task.dueDate ? dayjs(task.dueDate).format('DD/MM/YYYY') : '?'}
                                      </div>
                                    </div>
                                  }
                                >
                                  <div
                                    onClick={() => handleTaskClick(task)}
                                    style={{
                                      position: 'absolute',
                                      left: Math.max(0, tPos.left),
                                      width: Math.max(36, tPos.width),
                                      top: 8,
                                      height: 22,
                                      borderRadius: 4,
                                      backgroundColor:
                                        task.status === TaskStatus.DONE
                                          ? '#22c55e'
                                          : task.status === TaskStatus.IN_PROGRESS
                                            ? '#3b82f6'
                                            : '#94a3b8',
                                      color: '#ffffff',
                                      display: 'flex',
                                      alignItems: 'center',
                                      padding: '0 6px',
                                      fontSize: 11,
                                      cursor: 'pointer',
                                      overflow: 'hidden',
                                      whiteSpace: 'nowrap',
                                      textOverflow: 'ellipsis',
                                      zIndex: 2,
                                    }}
                                  >
                                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                      {task.title}
                                    </span>
                                  </div>
                                </Tooltip>
                              )}
                            </div>
                          );
                        })}
                    </React.Fragment>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* CHẾ ĐỘ 2: DANH SÁCH (TABLE VIEW) */}
      {viewMode === 'list' && (
        <div style={{ padding: '16px 20px' }}>
          {/* Bộ lọc thanh toolbar */}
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
                placeholder={t('roadmap.search_tasks_placeholder')}
                prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ width: 240 }}
                allowClear
              />

              <Select
                value={selectedMilestoneFilter}
                onChange={setSelectedMilestoneFilter}
                style={{ width: 220 }}
                options={[
                  { value: 'ALL', label: t('roadmap.all_milestones') },
                  ...milestones.map((m) => ({
                    value: m.id,
                    label: `◆ ${m.title}`,
                  })),
                  { value: 'UNASSIGNED', label: `○ ${t('roadmap.unassigned_milestone')}` },
                ]}
              />

              <Select
                value={selectedStatusFilter}
                onChange={setSelectedStatusFilter}
                style={{ width: 160 }}
                options={[
                  { value: 'ALL', label: t('tasks.filters.all_status') },
                  { value: TaskStatus.TODO, label: t('tasks.status.todo') },
                  { value: TaskStatus.IN_PROGRESS, label: t('tasks.status.in_progress') },
                  { value: TaskStatus.DONE, label: t('tasks.status.done') },
                ]}
              />
            </Space>

            {isManagerOrAdmin && (
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => handleOpenCreateTask()}
              >
                {t('roadmap.add_task_btn')}
              </Button>
            )}
          </div>

          <Table
            columns={listTableColumns}
            dataSource={filteredTasksForList}
            rowKey="id"
            pagination={{
              pageSize: 10,
              showSizeChanger: true,
              pageSizeOptions: ['10', '20', '50'],
            }}
            scroll={{ x: 950 }}
          />
        </div>
      )}

      {/* CHẾ ĐỘ 3: CỘT MỐC (MILESTONES VIEW) */}
      {viewMode === 'milestones' && (
        <div style={{ padding: '16px 20px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 16,
            }}
          >
            <Text type="secondary" style={{ fontSize: 13 }}>
              {t('roadmap.milestones_list_subtitle')}
            </Text>

            {isManagerOrAdmin && (
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={handleOpenCreateMilestone}
              >
                {t('roadmap.create_milestone_btn')}
              </Button>
            )}
          </div>

          <Table
            columns={milestoneTableColumns}
            dataSource={milestones}
            rowKey="id"
            pagination={false}
            scroll={{ x: 800 }}
          />
        </div>
      )}

      {/* ========================================================= */}
      {/* 4. MODALS & DRAWER                                        */}
      {/* ========================================================= */}

      {/* Modal Tạo / Sửa Milestone */}
      <MilestoneFormModal
        open={isMilestoneModalOpen}
        onCancel={() => {
          setIsMilestoneModalOpen(false);
          setEditingMilestone(null);
        }}
        onSuccess={() => {
          setIsMilestoneModalOpen(false);
          setEditingMilestone(null);
          fetchData();
        }}
        projectId={projectId}
        initialData={editingMilestone}
        defaultRoadmapId={singleRoadmap?.id}
      />

      {/* Drawer Chi Tiết Milestone */}
      <MilestoneDetailDrawer
        open={isDetailDrawerOpen}
        onClose={() => {
          setIsDetailDrawerOpen(false);
          setViewingMilestone(null);
        }}
        milestone={viewingMilestone}
        tasks={allTasks}
        canEdit={isManagerOrAdmin}
        onEditMilestone={handleOpenEditMilestone}
        onDeleteMilestone={handleDeleteMilestone}
        onAddTask={(mId) => {
          setIsDetailDrawerOpen(false);
          handleOpenCreateTask(mId);
        }}
        onTaskClick={handleTaskClick}
      />

      {/* Modal Tạo / Sửa Task */}
      <TaskFormModal
        open={isTaskModalOpen}
        onCancel={() => {
          setIsTaskModalOpen(false);
          setEditingTask(null);
          setTaskModalMilestoneId(undefined);
        }}
        onSuccess={() => {
          setIsTaskModalOpen(false);
          setEditingTask(null);
          setTaskModalMilestoneId(undefined);
          fetchData();
        }}
        projectId={projectId}
        projectMembers={members}
        initialData={editingTask}
        initialMilestoneId={taskModalMilestoneId}
      />

      {/* Modal Xem Chi Tiết Task (Bình luận realtime & Xin gia hạn deadline) */}
      <TaskDetailModal
        open={isDetailModalOpen}
        onClose={() => {
          setIsDetailModalOpen(false);
          setViewingTask(null);
        }}
        task={viewingTask}
        canEdit={isManagerOrAdmin}
        canDelete={isManagerOrAdmin}
        onEdit={handleOpenEditTask}
        onDelete={handleDeleteTask}
        onTaskUpdated={fetchData}
      />
    </div>
  );
};

export default ProjectRoadmapTab;
