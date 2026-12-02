import React from 'react';
import { Table, Typography, Space, Button, Tooltip, Popconfirm, Avatar, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  EyeOutlined,
  EditOutlined,
  DeleteOutlined,
  CalendarOutlined,
  ClockCircleOutlined,
  ExclamationCircleOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { TaskPriority, TaskStatus, type Task } from '../../../types/task';
import { TaskPriorityTag } from './task-priority-tag';
import { TaskStatusTag } from './task-status-tag';
import { UserAvatar } from '../../common/user-avatar';
import { formatDate, getDaysDiffFromToday } from '../../../utils/date';

const { Text } = Typography;

interface TaskListTableProps {
  tasks: Task[];
  loading: boolean;
  onTaskClick: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: number) => void;
  canEdit: boolean;
  canDelete: boolean;
  showProjectColumn?: boolean;
}

const priorityWeight: Record<string, number> = {
  [TaskPriority.URGENT]: 4,
  [TaskPriority.HIGH]: 3,
  [TaskPriority.MEDIUM]: 2,
  [TaskPriority.LOW]: 1,
};

const statusWeight: Record<string, number> = {
  [TaskStatus.TODO]: 1,
  [TaskStatus.IN_PROGRESS]: 2,
  [TaskStatus.DONE]: 3,
};

export const TaskListTable: React.FC<TaskListTableProps> = ({
  tasks,
  loading,
  onTaskClick,
  onEditTask,
  onDeleteTask,
  canEdit,
  canDelete,
  showProjectColumn = true,
}) => {
  const { t } = useTranslation();

  const getDeadlineInfo = (dueDate?: string, status?: TaskStatus) => {
    if (!dueDate) return { type: 'none' as const, formatted: t('tasks.table.no_due_date') };

    const diffDays = getDaysDiffFromToday(dueDate);
    const formatted = formatDate(dueDate, dueDate);

    if (status === TaskStatus.DONE || diffDays === null) {
      return { type: 'normal' as const, formatted, label: undefined };
    }

    if (diffDays < 0) {
      return {
        type: 'danger' as const,
        formatted,
        label: t('tasks.table.overdue'),
      };
    }
    if (diffDays <= 2) {
      return {
        type: 'warning' as const,
        formatted,
        label: diffDays === 0 ? t('tasks.table.today') : t('tasks.table.days_left', { days: diffDays }),
      };
    }
    return { type: 'normal' as const, formatted, label: undefined };
  };

  const columns: ColumnsType<Task> = [
    ...(showProjectColumn
      ? [
          {
            title: t('tasks.table.col_project'),
            key: 'project',
            width: 140,
            render: (_: unknown, record: Task) =>
              record.project ? (
                <Text
                  strong
                  style={{
                    fontSize: 13,
                    color: '#0f172a',
                    display: 'block',
                    maxWidth: 180,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                  title={record.project.name}
                >
                  {record.project.name}
                </Text>
              ) : (
                <Text type="secondary" style={{ fontSize: 13 }}>
                  -
                </Text>
              ),
          },
        ]
      : []),
    {
      title: t('tasks.table.col_title'),
      dataIndex: 'title',
      key: 'title',
      render: (title: string, record: Task) => (
        <div style={{ maxWidth: 420 }}>
          <Text
            strong
            style={{
              color: '#0f172a',
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 600,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              lineHeight: 1.4,
            }}
            onClick={() => onTaskClick(record)}
          >
            {title}
          </Text>
          {record.description && (
            <Tooltip title={record.description}>
              <Text
                type="secondary"
                style={{
                  fontSize: 12,
                  color: '#64748b',
                  display: 'block',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  marginTop: 2,
                }}
              >
                {record.description}
              </Text>
            </Tooltip>
          )}
        </div>
      ),
    },
    {
      title: t('tasks.table.col_priority'),
      dataIndex: 'priority',
      key: 'priority',
      width: 130,
      sorter: (a, b) =>
        (priorityWeight[a.priority] || 0) - (priorityWeight[b.priority] || 0),
      render: (priority) => <TaskPriorityTag priority={priority} />,
    },
    {
      title: t('tasks.table.col_status'),
      dataIndex: 'status',
      key: 'status',
      width: 140,
      sorter: (a, b) => (statusWeight[a.status] || 0) - (statusWeight[b.status] || 0),
      render: (status) => <TaskStatusTag status={status} />,
    },
    {
      title: t('tasks.table.col_assignee'),
      key: 'assignees',
      width: 170,
      render: (_: unknown, record: Task) => {
        const assignees =
          record.assignees && record.assignees.length > 0
            ? record.assignees
            : record.assignee
              ? [record.assignee]
              : [];

        if (assignees.length === 0) {
          return (
            <Text type="secondary" style={{ fontSize: 13, color: '#94a3b8' }}>
              {t('tasks.table.unassigned')}
            </Text>
          );
        }

        if (assignees.length === 1) {
          const user = assignees[0];
          return (
            <Tooltip title={`${user.fullName} (${user.email})`}>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  maxWidth: 160,
                }}
              >
                <UserAvatar
                  fullName={user.fullName}
                  avatarUrl={user.avatarUrl}
                  role={user.role}
                  size={24}
                  showName={false}
                />
                <Text
                  style={{
                    fontSize: 13,
                    color: '#0f172a',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {user.fullName}
                </Text>
              </div>
            </Tooltip>
          );
        }

        return (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Avatar.Group
              maxCount={2}
              size={24}
              maxStyle={{
                color: '#1e293b',
                backgroundColor: '#e2e8f0',
                fontSize: 11,
                fontWeight: 600,
              }}
            >
              {assignees.map((u) => (
                <Tooltip key={u.id} title={`${u.fullName} (${u.email})`}>
                  <UserAvatar
                    fullName={u.fullName}
                    avatarUrl={u.avatarUrl}
                    role={u.role}
                    size={24}
                    showName={false}
                  />
                </Tooltip>
              ))}
            </Avatar.Group>
            <Text style={{ fontSize: 12, color: '#64748b', whiteSpace: 'nowrap' }}>
              {assignees[0].fullName} +{assignees.length - 1}
            </Text>
          </div>
        );
      },
    },
    {
      title: t('tasks.table.col_due_date'),
      key: 'dueDate',
      width: 160,
      sorter: (a, b) =>
        new Date(a.dueDate || 0).getTime() - new Date(b.dueDate || 0).getTime(),
      render: (_: unknown, record: Task) => {
        const info = getDeadlineInfo(record.dueDate, record.status);

        if (info.type === 'none') {
          return (
            <Text type="secondary" style={{ fontSize: 13 }}>
              -
            </Text>
          );
        }

        return (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span
              style={{
                fontSize: 13,
                color:
                  info.type === 'danger'
                    ? '#ef4444'
                    : info.type === 'warning'
                      ? '#d97706'
                      : '#0f172a',
                fontWeight: info.type !== 'normal' ? 600 : 400,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              {info.type === 'danger' ? (
                <ClockCircleOutlined style={{ color: '#ef4444' }} />
              ) : info.type === 'warning' ? (
                <ExclamationCircleOutlined style={{ color: '#f59e0b' }} />
              ) : (
                <CalendarOutlined style={{ color: '#94a3b8' }} />
              )}
              {info.formatted}
            </span>
            {info.label && (
              <Tag
                color={info.type === 'danger' ? 'error' : 'warning'}
                style={{
                  fontSize: 10,
                  padding: '0 5px',
                  lineHeight: '18px',
                  borderRadius: 4,
                  margin: 0,
                  fontWeight: 600,
                }}
              >
                {info.label}
              </Tag>
            )}
          </div>
        );
      },
    },
    {
      title: t('tasks.table.col_actions'),
      key: 'actions',
      width: 110,
      align: 'right',
      render: (_: unknown, record: Task) => (
        <Space size={2}>
          <Tooltip title={t('tasks.table.view_detail')}>
            <Button
              type="text"
              size="small"
              icon={<EyeOutlined style={{ color: '#2563eb' }} />}
              onClick={() => onTaskClick(record)}
            />
          </Tooltip>

          {canEdit && (
            <Tooltip title={t('tasks.table.edit')}>
              <Button
                type="text"
                size="small"
                icon={<EditOutlined style={{ color: '#64748b' }} />}
                onClick={() => onEditTask(record)}
              />
            </Tooltip>
          )}

          {canDelete && (
            <Tooltip title={t('tasks.table.delete')}>
              <Popconfirm
                title={t('tasks.table.confirm_delete_title')}
                description={t('tasks.table.confirm_delete_desc', { title: record.title })}
                onConfirm={() => onDeleteTask(record.id)}
                okText={t('common.confirm')}
                cancelText={t('common.cancel')}
                okButtonProps={{ danger: true }}
              >
                <Button
                  type="text"
                  danger
                  size="small"
                  icon={<DeleteOutlined style={{ color: '#ef4444' }} />}
                />
              </Popconfirm>
            </Tooltip>
          )}
        </Space>
      ),
    },
  ];

  return (
    <Table
      columns={columns}
      dataSource={tasks}
      rowKey="id"
      loading={loading}
      pagination={{
        pageSize: 10,
        showSizeChanger: true,
        pageSizeOptions: ['10', '20', '50'],
        showTotal: (total, range) =>
          t('tasks.table.pagination_total', {
            from: range[0],
            to: range[1],
            total,
          }),
      }}
      scroll={{ x: 950 }}
    />
  );
};
export default TaskListTable;
