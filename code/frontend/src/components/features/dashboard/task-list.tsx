import React from 'react';
import { Card, Table, Typography, Button, Empty } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRightOutlined } from '@ant-design/icons';
import type { DashboardPriorityTask } from '../../../types/dashboard';
import { TaskPriority, TaskStatus } from '../../../types/task';
import { TaskStatusTag } from '../tasks/task-status-tag';
import { TaskPriorityTag } from '../tasks/task-priority-tag';
import { formatDate as formatDisplayDate, getTodayDateString } from '../../../utils/date';

const { Text } = Typography;

interface TaskListProps {
  title?: string;
  tasks: DashboardPriorityTask[];
  loading?: boolean;
  onTaskClick?: (task: DashboardPriorityTask) => void;
  viewAllLink?: string;
  emptyText?: string;
}

const formatDate = (
  dateStr?: string,
  isEn?: boolean,
): { text: string; isOverdue: boolean; isToday: boolean } => {
  if (!dateStr) return { text: '—', isOverdue: false, isToday: false };
  const today = getTodayDateString();
  const dStr = dateStr.slice(0, 10);
  const isOverdue = dStr < today;
  const isToday = dStr === today;

  return {
    text: isToday ? (isEn ? 'Today' : 'Hôm nay') : formatDisplayDate(dateStr, dateStr),
    isOverdue,
    isToday,
  };
};

export const TaskList: React.FC<TaskListProps> = ({
  title,
  tasks,
  loading = false,
  onTaskClick,
  viewAllLink = '/tasks',
  emptyText,
}) => {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');
  const navigate = useNavigate();
  const displayTitle = title || t('dashboard.widgets.my_tasks');
  const displayEmpty = emptyText || t('dashboard.widgets.no_tasks');
  const safeTasks = Array.isArray(tasks) ? tasks : [];

  const sortedTasks = [...safeTasks].sort((a, b) => {
    const today = getTodayDateString();
    const aDate = a.dueDate ? a.dueDate.slice(0, 10) : '';
    const bDate = b.dueDate ? b.dueDate.slice(0, 10) : '';

    const aOverdue = Boolean(aDate && aDate < today && a.status !== TaskStatus.DONE);
    const bOverdue = Boolean(bDate && bDate < today && b.status !== TaskStatus.DONE);
    if (aOverdue && !bOverdue) return -1;
    if (!aOverdue && bOverdue) return 1;

    const aToday = Boolean(aDate && aDate === today && a.status !== TaskStatus.DONE);
    const bToday = Boolean(bDate && bDate === today && b.status !== TaskStatus.DONE);
    if (aToday && !bToday) return -1;
    if (!aToday && bToday) return 1;

    if (aDate && bDate) return aDate.localeCompare(bDate);
    if (aDate && !bDate) return -1;
    if (!aDate && bDate) return 1;

    return 0;
  });

  const handleRowClick = (record: DashboardPriorityTask) => {
    if (onTaskClick) {
      onTaskClick(record);
    } else {
      navigate(`/tasks?taskId=${record.id}`);
    }
  };

  const columns: ColumnsType<DashboardPriorityTask> = [
    {
      title: t('tasks.title'),
      key: 'title',
      render: (_, taskRecord) => (
        <div style={{ cursor: 'pointer' }} onClick={() => handleRowClick(taskRecord)}>
          <Text strong style={{ color: '#0f172a', fontSize: 13, display: 'block' }}>
            {taskRecord.title}
          </Text>
          {taskRecord.project?.name && (
            <Text type="secondary" style={{ fontSize: 11, display: 'block', marginTop: 2 }}>
              {taskRecord.project.name}
            </Text>
          )}
        </div>
      ),
    },
    {
      title: t('tasks.table.col_priority'),
      dataIndex: 'priority',
      key: 'priority',
      width: 110,
      render: (priority: TaskPriority) => <TaskPriorityTag priority={priority} />,
    },
    {
      title: t('tasks.table.col_status'),
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (status: TaskStatus) => <TaskStatusTag status={status} />,
    },
    {
      title: t('common.dates.due_date'),
      dataIndex: 'dueDate',
      key: 'dueDate',
      width: 120,
      render: (dueDate: string) => {
        const info = formatDate(dueDate, isEn);
        return (
          <span
            style={{
              fontSize: 12,
              fontWeight: info.isOverdue || info.isToday ? 600 : 400,
              color: info.isOverdue ? '#ef4444' : info.isToday ? '#d97706' : '#475569',
            }}
          >
            {info.text}
          </span>
        );
      },
    },
  ];

  return (
    <Card
      title={
        <span style={{ fontSize: 15, fontWeight: 600, color: '#0f172a' }}>
          {displayTitle}
        </span>
      }
      extra={
        viewAllLink && (
          <Button
            type="link"
            size="small"
            onClick={() => navigate(viewAllLink)}
            style={{
              padding: 0,
              fontSize: 13,
              display: 'flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <span>{t('dashboard.widgets.view_all')}</span>
            <ArrowRightOutlined style={{ fontSize: 11 }} />
          </Button>
        )
      }
      style={{
        borderRadius: 10,
        border: '1px solid #e2e8f0',
        background: '#ffffff',
        boxShadow: 'none',
      }}
      styles={{ body: { padding: 0 } }}
    >
      {sortedTasks.length === 0 && !loading ? (
        <div style={{ padding: '36px 16px', textAlign: 'center' }}>
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={displayEmpty} />
        </div>
      ) : (
        <Table<DashboardPriorityTask>
          columns={columns}
          dataSource={sortedTasks}
          rowKey="id"
          pagination={false}
          loading={loading}
          size="middle"
          scroll={{ x: 500 }}
        />
      )}
    </Card>
  );
};
