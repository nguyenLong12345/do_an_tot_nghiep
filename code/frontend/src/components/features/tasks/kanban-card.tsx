import React from 'react';
import { Card, Typography, Space, Dropdown, Button, Tooltip, Tag, Avatar } from 'antd';
import type { MenuProps } from 'antd';
import {
  MoreOutlined,
  CalendarOutlined,
  CheckCircleFilled,
  ClockCircleOutlined,
  ArrowRightOutlined,
} from '@ant-design/icons';
import { Draggable } from '@hello-pangea/dnd';
import { TaskStatus, type Task } from '../../../types/task';
import { TaskPriorityTag } from './task-priority-tag';
import { UserAvatar } from '../../common/user-avatar';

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
  showProjectTag,
}) => {
  const isOverdue =
    task.dueDate &&
    task.status !== TaskStatus.DONE &&
    new Date(task.dueDate).getTime() < new Date().setHours(0, 0, 0, 0);

  // Quick move items
  const statusOptions: { key: TaskStatus; label: string }[] = [
    { key: TaskStatus.TODO, label: 'Chuyển sang Cần làm' },
    { key: TaskStatus.IN_PROGRESS, label: 'Chuyển sang Đang thực hiện' },
    { key: TaskStatus.DONE, label: 'Chuyển sang Hoàn thành' },
  ];

  const menuItems: MenuProps['items'] = [
    ...(canChangeStatus
      ? [
          {
            key: 'move-group',
            type: 'group' as const,
            label: 'Chuyển trạng thái nhanh',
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
      label: 'Xem chi tiết',
      onClick: (e) => {
        e.domEvent.stopPropagation();
        onClick(task);
      },
    },
    ...(canEdit
      ? [
          {
            key: 'edit',
            label: 'Chỉnh sửa',
            onClick: (e: any) => {
              e.domEvent.stopPropagation();
              onEdit(task);
            },
          },
          {
            key: 'delete',
            danger: true,
            label: 'Xóa công việc',
            onClick: (e: any) => {
              e.domEvent.stopPropagation();
              onDelete(task.id);
            },
          },
        ]
      : []),
  ];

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
                ? '0 12px 24px -6px rgba(37,99,235,0.25)'
                : '0 1px 3px 0 rgba(0,0,0,0.02)',
              background: '#ffffff',
              transition: 'border 0.2s, box-shadow 0.2s',
            }}
            styles={{ body: { padding: '12px 14px' } }}
          >
            {/* Header: ID, Priority, Quick Menu */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 8,
              }}
            >
              <Space size={6} wrap>

                {showProjectTag && task.project && (
                  <Tag
                    color="blue"
                    style={{
                      fontSize: 10,
                      margin: 0,
                      padding: '0 5px',
                      lineHeight: '18px',
                      fontWeight: 600,
                      borderRadius: 4,
                    }}
                  >
                    {task.project.code}
                  </Tag>
                )}
                <TaskPriorityTag priority={task.priority} />
              </Space>

              <Dropdown
                menu={{ items: menuItems }}
                trigger={['click']}
                placement="bottomRight"
              >
                <Button
                  type="text"
                  size="small"
                  icon={<MoreOutlined style={{ color: '#94a3b8' }} />}
                  onClick={(e) => e.stopPropagation()}
                  style={{ width: 22, height: 22, borderRadius: 4 }}
                />
              </Dropdown>
            </div>

            {/* Task Title */}
            <Text
              strong
              style={{
                fontSize: 13,
                color: '#0f172a',
                display: 'block',
                lineHeight: 1.4,
                marginBottom: 8,
              }}
            >
              {task.title}
            </Text>

            {/* Description Preview (if any) */}
            {task.description && (
              <Text
                type="secondary"
                ellipsis
                style={{
                  fontSize: 12,
                  color: '#64748b',
                  display: 'block',
                  marginBottom: 10,
                }}
              >
                {task.description}
              </Text>
            )}

            {/* Footer: Assignee & Due Date */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingTop: 8,
                borderTop: '1px solid #f1f5f9',
              }}
            >
              <div>
                {task.assignees && task.assignees.length > 0 ? (
                  <Avatar.Group
                    maxCount={3}
                    size={24}
                    maxStyle={{
                      color: '#1e293b',
                      backgroundColor: '#e2e8f0',
                      fontSize: 10,
                      fontWeight: 600,
                    }}
                  >
                    {task.assignees.map((assignee) => (
                      <Tooltip
                        key={assignee.id}
                        title={`${assignee.fullName} (${assignee.email})`}
                      >
                        <UserAvatar
                          fullName={assignee.fullName}
                          avatarUrl={assignee.avatarUrl}
                          role={assignee.role}
                          size={24}
                          showName={false}
                        />
                      </Tooltip>
                    ))}
                  </Avatar.Group>
                ) : task.assignee ? (
                  <Tooltip
                    title={`${task.assignee.fullName} (${task.assignee.email})`}
                  >
                    <UserAvatar
                      fullName={task.assignee.fullName}
                      avatarUrl={task.assignee.avatarUrl}
                      role={task.assignee.role}
                      size={24}
                      showName={false}
                    />
                  </Tooltip>
                ) : (
                  <Text type="secondary" style={{ fontSize: 11 }}>
                    Chưa phân công
                  </Text>
                )}
              </div>

              <div>
                {task.status === TaskStatus.DONE ? (
                  <Tooltip title="Đã hoàn thành">
                    <Tag
                      color="success"
                      icon={<CheckCircleFilled />}
                      style={{ fontSize: 11, margin: 0, borderRadius: 10 }}
                    >
                      Xong
                    </Tag>
                  </Tooltip>
                ) : task.dueDate ? (
                  <Tooltip
                    title={
                      isOverdue
                        ? 'Công việc đã quá hạn hoàn thành!'
                        : `Hạn chót: ${new Date(task.dueDate).toLocaleDateString('vi-VN')}`
                    }
                  >
                    <Tag
                      color={isOverdue ? 'error' : 'default'}
                      icon={
                        isOverdue ? (
                          <ClockCircleOutlined />
                        ) : (
                          <CalendarOutlined />
                        )
                      }
                      style={{
                        fontSize: 11,
                        margin: 0,
                        borderRadius: 10,
                        fontWeight: isOverdue ? 600 : 400,
                      }}
                    >
                      {new Date(task.dueDate).toLocaleDateString('vi-VN')}
                    </Tag>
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
