import React from 'react';
import { Card, Typography, Dropdown, Button, Tooltip, Tag, Avatar } from 'antd';
import type { MenuProps } from 'antd';
import {
  MoreOutlined,
  CalendarOutlined,
  CheckCircleFilled,
  ClockCircleFilled,
  ExclamationCircleFilled,
  ArrowRightOutlined,
} from '@ant-design/icons';
import { Draggable } from '@hello-pangea/dnd';
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';
import { TaskStatus, type Task } from '../../../types/task';
import { TaskPriorityTag } from './task-priority-tag';
import { UserAvatar } from '../../common/user-avatar';
import { formatShortDate, getDaysDiffFromToday } from '../../../utils/date';

const { Text } = Typography;

interface KanbanCardProps {
  task: Task;
  index: number;
  onClick: (task: Task) => void;
  onStatusChange: (taskId: number, status: TaskStatus) => void;
  canChangeStatus: boolean;
  canEdit: boolean;
  onEdit: (task: Task) => void;
  onDelete: (taskId: number) => void;
  showProjectTag?: boolean;
}

export const KanbanCard: React.FC<KanbanCardProps> = ({
  task,
  index,
  onClick,
  onStatusChange,
  canChangeStatus,
  canEdit,
  onEdit,
  onDelete,
  showProjectTag = true,
}) => {
  const { t } = useTranslation();
  const isDone = task.status === TaskStatus.DONE;

  const diffDays = task.dueDate ? getDaysDiffFromToday(task.dueDate) : null;

  const isOverdue = !isDone && diffDays !== null && diffDays < 0;
  const isDueSoon = !isDone && diffDays !== null && diffDays >= 0 && diffDays <= 2;

  // Quick move items
  const statusOptions: { key: TaskStatus; label: string }[] = [
    { key: TaskStatus.TODO, label: t('tasks.kanban.move_to', { status: t('common.status.todo') }) },
    { key: TaskStatus.IN_PROGRESS, label: t('tasks.kanban.move_to', { status: t('common.status.in_progress') }) },
    { key: TaskStatus.DONE, label: t('tasks.kanban.move_to', { status: t('common.status.done') }) },
  ];

  const menuItems: MenuProps['items'] = [
    ...(canChangeStatus
      ? [
          {
            key: 'move-group',
            type: 'group' as const,
            label: t('tasks.kanban.quick_move'),
            children: statusOptions
              .filter((opt) => opt.key !== task.status)
              .map((opt) => ({
                key: `move-${opt.key}`,
                icon: <ArrowRightOutlined />,
                label: opt.label,
                onClick: (e: any) => {
                  e.domEvent.stopPropagation();
                  onStatusChange(task.id, opt.key);
                },
              })),
          },
          { type: 'divider' as const },
        ]
      : []),
    {
      key: 'view',
      label: t('tasks.kanban.view_details'),
      onClick: (e: any) => {
        e.domEvent.stopPropagation();
        onClick(task);
      },
    },
    ...(canEdit
      ? [
          {
            key: 'edit',
            label: t('tasks.kanban.edit_task'),
            onClick: (e: any) => {
              e.domEvent.stopPropagation();
              onEdit(task);
            },
          },
          {
            key: 'delete',
            danger: true,
            label: t('tasks.kanban.delete_task'),
            onClick: (e: any) => {
              e.domEvent.stopPropagation();
              onDelete(task.id);
            },
          },
        ]
      : []),
  ];

  const assignees =
    task.assignees && task.assignees.length > 0
      ? task.assignees
      : task.assignee
        ? [task.assignee]
        : [];

  return (
    <Draggable draggableId={String(task.id)} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          style={{
            userSelect: 'none',
            marginBottom: 10,
            ...provided.draggableProps.style,
          }}
        >
          <Card
            hoverable
            onClick={() => onClick(task)}
            style={{
              borderRadius: 8,
              border: snapshot.isDragging
                ? '2px solid #2563eb'
                : '1px solid #e2e8f0',
              boxShadow: snapshot.isDragging
                ? '0 10px 20px -4px rgba(37,99,235,0.2)'
                : '0 1px 2px 0 rgba(0,0,0,0.03)',
              background: '#ffffff',
              transition: 'border 0.2s, box-shadow 0.2s',
            }}
            styles={{ body: { padding: '12px 14px' } }}
          >
            {/* Top row: Project code & Action menu */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 6,
              }}
            >
              <div>
                {showProjectTag && task.project ? (
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      color: '#1d4ed8',
                      backgroundColor: '#eff6ff',
                      border: '1px solid #bfdbfe',
                      padding: '1px 6px',
                      borderRadius: 4,
                      display: 'inline-block',
                      maxWidth: 160,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                    title={task.project.name}
                  >
                    {task.project.name}
                  </span>
                ) : (
                  <span />
                )}
              </div>

              <Dropdown
                menu={{ items: menuItems }}
                trigger={['click']}
                placement="bottomRight"
              >
                <Button
                  type="text"
                  size="small"
                  icon={<MoreOutlined style={{ color: '#94a3b8', fontSize: 16 }} />}
                  onClick={(e) => e.stopPropagation()}
                  style={{ width: 24, height: 24, borderRadius: 4 }}
                />
              </Dropdown>
            </div>

            {/* Task Title */}
            <Text
              strong
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: '#0f172a',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
                lineHeight: 1.4,
                marginBottom: 8,
              }}
            >
              {task.title}
            </Text>

            {/* Priority Tag */}
            <div style={{ marginBottom: 10 }}>
              <TaskPriorityTag priority={task.priority} />
            </div>

            {/* Footer: Assignees & Deadline */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingTop: 8,
                borderTop: '1px solid #f1f5f9',
              }}
            >
              {/* Left: Assignees */}
              <div>
                {assignees.length > 0 ? (
                  <Avatar.Group
                    maxCount={2}
                    size={22}
                    maxStyle={{
                      color: '#1e293b',
                      backgroundColor: '#e2e8f0',
                      fontSize: 10,
                      fontWeight: 600,
                    }}
                  >
                    {assignees.map((assignee) => (
                      <Tooltip
                        key={assignee.id}
                        title={`${assignee.fullName} (${assignee.email})`}
                      >
                        <UserAvatar
                          fullName={assignee.fullName}
                          avatarUrl={assignee.avatarUrl}
                          role={assignee.role}
                          size={22}
                          showName={false}
                        />
                      </Tooltip>
                    ))}
                  </Avatar.Group>
                ) : (
                  <Text type="secondary" style={{ fontSize: 11, color: '#94a3b8' }}>
                    {t('tasks.kanban.unassigned')}
                  </Text>
                )}
              </div>

              {/* Right: Deadline */}
              <div>
                {isDone ? (
                  <Tooltip title={t('common.status.done')}>
                    <Tag
                      color="success"
                      icon={<CheckCircleFilled />}
                      style={{ fontSize: 11, margin: 0, borderRadius: 10, padding: '0 6px' }}
                    >
                      {t('tasks.kanban.done_badge')}
                    </Tag>
                  </Tooltip>
                ) : task.dueDate ? (
                  <Tooltip
                    title={
                      isOverdue
                        ? t('tasks.kanban.overdue_tooltip')
                        : isDueSoon
                          ? t('tasks.kanban.due_soon_tooltip')
                          : t('tasks.kanban.due_date_tooltip', {
                              date: dayjs(task.dueDate).format('DD/MM/YYYY'),
                            })
                    }
                  >
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: isOverdue || isDueSoon ? 600 : 400,
                        color: isOverdue
                          ? '#ef4444'
                          : isDueSoon
                            ? '#d97706'
                            : '#64748b',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      {isOverdue ? (
                        <ClockCircleFilled style={{ color: '#ef4444', fontSize: 11 }} />
                      ) : isDueSoon ? (
                        <ExclamationCircleFilled style={{ color: '#f59e0b', fontSize: 11 }} />
                      ) : (
                        <CalendarOutlined style={{ color: '#94a3b8', fontSize: 11 }} />
                      )}
                      {formatShortDate(task.dueDate)}
                    </span>
                  </Tooltip>
                ) : null}
              </div>
            </div>
          </Card>
        </div>
      )}
    </Draggable>
  );
};
export default KanbanCard;
