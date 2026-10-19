import React from 'react';
import { Table, Tag, Typography, Space, Button, Tooltip, Popconfirm, Avatar } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  EyeOutlined,
  EditOutlined,
  DeleteOutlined,
  CalendarOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import { TaskStatus, type Task } from '../../../types/task';
import { TaskPriorityTag } from './task-priority-tag';
import { TaskStatusTag } from './task-status-tag';
import { UserAvatar } from '../../common/user-avatar';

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

export const TaskListTable: React.FC<TaskListTableProps> = ({
  tasks,
  loading,
  onTaskClick,
  onEditTask,
  onDeleteTask,
  canEdit,
  canDelete,
  showProjectColumn = false,
}) => {
  const columns: ColumnsType<Task> = [

    ...(showProjectColumn
      ? [
          {
            title: 'Dự Án',
            key: 'project',
            width: 140,
            render: (_: any, record: Task) =>
              record.project ? (
                <Tooltip title={record.project.name}>
                  <Tag
                    color="blue"
                    style={{
                      fontWeight: 600,
                      borderRadius: 4,
                      padding: '1px 8px',
                    }}
                  >
                    {record.project.code}
                  </Tag>
                </Tooltip>
              ) : (
                <Text type="secondary" style={{ fontSize: 12 }}>
                  -
                </Text>
              ),
          },
        ]
      : []),
    {
      title: 'Tiêu Đề Công Việc',
      dataIndex: 'title',
      key: 'title',
      render: (title: string, record: Task) => (
        <div style={{ maxWidth: 360 }}>
          <Text
            strong
            style={{
              color: '#0f172a',
              cursor: 'pointer',
              fontSize: 13,
              display: 'block',
            }}
            onClick={() => onTaskClick(record)}
          >
            {title}
          </Text>
          {record.description && (
            <Tooltip title={record.description}>
              <Text
                type="secondary"
                ellipsis
                style={{ fontSize: 12, color: '#64748b', display: 'block' }}
              >
                {record.description}
              </Text>
            </Tooltip>
          )}
        </div>
      ),
    },
    {
      title: 'Độ Ưu Tiên',
      dataIndex: 'priority',
      key: 'priority',
      width: 130,
      render: (priority) => <TaskPriorityTag priority={priority} />,
    },
    {
      title: 'Trạng Thái',
      dataIndex: 'status',
      key: 'status',
      width: 140,
      render: (status) => <TaskStatusTag status={status} />,
    },
    {
      title: 'Người Thực Hiện',
      key: 'assignees',
      width: 140,
      render: (_, record: Task) => {
        const assignees =
          record.assignees && record.assignees.length > 0
            ? record.assignees
            : record.assignee
              ? [record.assignee]
              : [];

        if (assignees.length === 0) {
          return (
            <Text type="secondary" style={{ fontSize: 12 }}>
              Chưa phân công
            </Text>
          );
        }

        return (
          <Avatar.Group
            maxCount={3}
            size="small"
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
                  size="small"
                  showName={false}
                />
              </Tooltip>
            ))}
          </Avatar.Group>
        );
      },
    },
    {
      title: 'Hạn Hoàn Thành',
      key: 'dueDate',
      width: 150,
      render: (_, record: Task) => {
        const isOverdue =
          record.dueDate &&
          record.status !== TaskStatus.DONE &&
          new Date(record.dueDate).getTime() < new Date().setHours(0, 0, 0, 0);

        return (
          <div style={{ fontSize: 12, lineHeight: 1.4 }}>
            <div
              style={{
                color: isOverdue ? '#dc2626' : '#475569',
                fontWeight: isOverdue ? 600 : 400,
              }}
            >
              <CalendarOutlined
                style={{
                  marginRight: 6,
                  color: isOverdue ? '#dc2626' : '#94a3b8',
                }}
              />
              <span>
                {record.dueDate
                  ? new Date(record.dueDate).toLocaleDateString('vi-VN')
                  : 'Không có hạn'}
              </span>
            </div>
            {isOverdue && (
              <Tag
                color="error"
                icon={<ClockCircleOutlined />}
                style={{ fontSize: 10, padding: '0 6px', margin: '2px 0 0 0' }}
              >
                Quá hạn
              </Tag>
            )}
          </div>
        );
      },
    },
    {
      title: 'Thao Tác',
      key: 'actions',
      width: 120,
      align: 'right',
      render: (_, record: Task) => (
        <Space size={4}>
          <Tooltip title="Xem chi tiết">
            <Button
              type="text"
              size="small"
              icon={<EyeOutlined style={{ color: '#1677ff' }} />}
              onClick={() => onTaskClick(record)}
            />
          </Tooltip>

          {canEdit && (
            <Tooltip title="Chỉnh sửa">
              <Button
                type="text"
                size="small"
                icon={<EditOutlined style={{ color: '#d97706' }} />}
                onClick={() => onEditTask(record)}
              />
            </Tooltip>
          )}

          {canDelete && (
            <Tooltip title="Xóa">
              <Popconfirm
                title="Xác nhận xóa công việc"
                description={`Bạn có chắc muốn xóa công việc "${record.title}"?`}
                onConfirm={() => onDeleteTask(record.id)}
                okText="Xóa"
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
          `Hiển thị ${range[0]}-${range[1]} trên tổng số ${total} công việc`,
      }}
      scroll={{ x: 950 }}
    />
  );
};
