import React from 'react';
import {
  Modal,
  Button,
  Descriptions,
  Space,
  Typography,
  Popconfirm,
  Tag,
} from 'antd';
import {
  EditOutlined,
  DeleteOutlined,
  CalendarOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import { TaskStatus, type Task } from '../../../types/task';
import { TaskPriorityTag } from './task-priority-tag';
import { TaskStatusTag } from './task-status-tag';
import { UserAvatar } from '../../common/user-avatar';

const { Title, Paragraph, Text } = Typography;

interface TaskDetailModalProps {
  open: boolean;
  onClose: () => void;
  task: Task | null;
  onEdit?: (task: Task) => void;
  onDelete?: (taskId: number) => void;
  canEdit?: boolean;
  canDelete?: boolean;
}

export const TaskDetailModal: React.FC<TaskDetailModalProps> = ({
  open,
  onClose,
  task,
  onEdit,
  onDelete,
  canEdit = false,
  canDelete = false,
}) => {
  if (!task) return null;

  const isOverdue =
    task.dueDate &&
    task.status !== TaskStatus.DONE &&
    new Date(task.dueDate).getTime() < new Date().setHours(0, 0, 0, 0);

  return (
    <Modal
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Tag style={{ fontFamily: 'monospace', fontWeight: 700 }}>
            #{task.id}
          </Tag>
          <span style={{ fontSize: 16, fontWeight: 600 }}>Chi Tiết Công Việc</span>
        </div>
      }
      open={open}
      onCancel={onClose}
      footer={[
        canDelete && (
          <Popconfirm
            key="delete"
            title="Xác nhận xóa công việc"
            description="Bạn có chắc muốn xóa công việc này vĩnh viễn?"
            onConfirm={() => onDelete && onDelete(task.id)}
            okText="Xóa"
            cancelText="Hủy"
            okButtonProps={{ danger: true }}
          >
            <Button danger icon={<DeleteOutlined />}>
              Xóa
            </Button>
          </Popconfirm>
        ),
        canEdit && (
          <Button
            key="edit"
            type="primary"
            icon={<EditOutlined />}
            onClick={() => onEdit && onEdit(task)}
          >
            Chỉnh Sửa
          </Button>
        ),
        <Button key="close" onClick={onClose}>
          Đóng
        </Button>,
      ]}
      width={680}
      destroyOnClose
    >
      <div style={{ padding: '8px 0' }}>
        <div style={{ marginBottom: 16 }}>
          <Title level={4} style={{ margin: '0 0 10px 0', color: '#0f172a' }}>
            {task.title}
          </Title>
          <Space wrap size={8}>
            <TaskStatusTag status={task.status} />
            <TaskPriorityTag priority={task.priority} />
            {isOverdue && (
              <Tag color="error" style={{ borderRadius: 12 }}>
                Đã quá hạn
              </Tag>
            )}
          </Space>
        </div>

        <Descriptions
          bordered
          size="middle"
          column={{ xs: 1, sm: 2 }}
          style={{ marginBottom: 20 }}
        >
          <Descriptions.Item label="Người thực hiện">
            {task.assignees && task.assignees.length > 0 ? (
              <Space direction="vertical" size={8} style={{ width: '100%' }}>
                {task.assignees.map((assignee) => (
                  <UserAvatar
                    key={assignee.id}
                    fullName={assignee.fullName}
                    avatarUrl={assignee.avatarUrl}
                    subtitle={assignee.email}
                    role={assignee.role}
                    size="small"
                  />
                ))}
              </Space>
            ) : task.assignee ? (
              <UserAvatar
                fullName={task.assignee.fullName}
                avatarUrl={task.assignee.avatarUrl}
                subtitle={task.assignee.email}
                role={task.assignee.role}
                size="small"
              />
            ) : (
              <Text type="secondary">Chưa giao cho ai</Text>
            )}
          </Descriptions.Item>

          <Descriptions.Item label="Người tạo việc">
            {task.creator ? (
              <UserAvatar
                fullName={task.creator.fullName}
                avatarUrl={task.creator.avatarUrl}
                subtitle={task.creator.email}
                role={task.creator.role}
                size="small"
              />
            ) : (
              <Text type="secondary">---</Text>
            )}
          </Descriptions.Item>

          <Descriptions.Item label="Ngày bắt đầu">
            <Space size={6}>
              <CalendarOutlined style={{ color: '#64748b' }} />
              <span>
                {task.startDate
                  ? new Date(task.startDate).toLocaleDateString('vi-VN')
                  : 'Chưa đặt'}
              </span>
            </Space>
          </Descriptions.Item>

          <Descriptions.Item label="Hạn hoàn thành">
            <Space size={6}>
              <ClockCircleOutlined
                style={{ color: isOverdue ? '#dc2626' : '#64748b' }}
              />
              <span style={{ color: isOverdue ? '#dc2626' : undefined, fontWeight: isOverdue ? 600 : undefined }}>
                {task.dueDate
                  ? new Date(task.dueDate).toLocaleDateString('vi-VN')
                  : 'Chưa đặt'}
              </span>
            </Space>
          </Descriptions.Item>

          {task.completedAt && (
            <Descriptions.Item label="Thời điểm hoàn thành" span={2}>
              <Space size={6}>
                <CheckCircleOutlined style={{ color: '#16a34a' }} />
                <span style={{ color: '#16a34a', fontWeight: 500 }}>
                  {new Date(task.completedAt).toLocaleString('vi-VN')}
                </span>
              </Space>
            </Descriptions.Item>
          )}

          <Descriptions.Item label="Ngày tạo hệ thống">
            {new Date(task.createdAt).toLocaleString('vi-VN')}
          </Descriptions.Item>

          <Descriptions.Item label="Cập nhật gần nhất">
            {new Date(task.updatedAt).toLocaleString('vi-VN')}
          </Descriptions.Item>
        </Descriptions>

        <div style={{ marginTop: 12 }}>
          <Text strong style={{ fontSize: 13, color: '#334155', display: 'block', marginBottom: 6 }}>
            Mô Tả Công Việc:
          </Text>
          <div
            style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 6,
              padding: '12px 16px',
            }}
          >
            <Paragraph
              style={{
                margin: 0,
                color: task.description ? '#1e293b' : '#94a3b8',
                fontStyle: task.description ? 'normal' : 'italic',
                whiteSpace: 'pre-wrap',
              }}
            >
              {task.description || 'Chưa có mô tả chi tiết cho công việc này.'}
            </Paragraph>
          </div>
        </div>
      </div>
    </Modal>
  );
};
