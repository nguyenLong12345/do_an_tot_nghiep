import React, { useState } from 'react';
import { Space, Typography, Tag, Button, Input, Popconfirm, message } from 'antd';
import {
  EditOutlined,
  DeleteOutlined,
  CheckOutlined,
  CloseOutlined,
  RollbackOutlined,
} from '@ant-design/icons';
import type { TaskComment } from '../../../types/comment';
import { UserRole } from '../../../types/auth';
import { UserAvatar } from '../../common/user-avatar';
import { useAuth } from '../../../hooks/use-auth';

const { Text, Paragraph } = Typography;

interface TaskCommentItemProps {
  comment: TaskComment;
  onUpdate: (id: number, content: string) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  onReply?: (comment: TaskComment) => void;
  projectManagerId?: number;
}

const roleTagMap: Record<UserRole, { color: string; label: string }> = {
  [UserRole.ADMIN]: { color: 'red', label: 'Quản trị viên' },
  [UserRole.PM]: { color: 'blue', label: 'Quản lý (PM)' },
  [UserRole.MEMBER]: { color: 'green', label: 'Thành viên' },
};

const formatCommentTime = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const diffSec = Math.max(0, Math.floor((now.getTime() - date.getTime()) / 1000));

  if (diffSec < 60) return 'Vừa xong';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} phút trước`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} giờ trước`;
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const TaskCommentItem: React.FC<TaskCommentItemProps> = ({
  comment,
  onUpdate,
  onDelete,
  onReply,
  projectManagerId,
}) => {
  const { user } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(comment.content);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const isAuthor = user?.id === comment.userId;
  const isAdmin = user?.role === UserRole.ADMIN;
  const isProjectManager = Boolean(projectManagerId && user?.id === projectManagerId);
  const canEdit = isAuthor;
  const canDelete = isAuthor || isAdmin || isProjectManager;

  const isEdited =
    new Date(comment.updatedAt).getTime() - new Date(comment.createdAt).getTime() > 1000;

  const handleSaveEdit = async () => {
    if (!editContent.trim()) {
      message.warning('Nội dung bình luận không được để trống');
      return;
    }
    if (editContent.trim() === comment.content.trim()) {
      setIsEditing(false);
      return;
    }

    try {
      setIsSubmitting(true);
      await onUpdate(comment.id, editContent.trim());
      setIsEditing(false);
    } catch {
      // Error handled by parent
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    try {
      setIsDeleting(true);
      await onDelete(comment.id);
    } catch {
      // Error handled by parent
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        gap: 12,
        padding: '12px 14px',
        borderRadius: 8,
        border: '1px solid #f1f5f9',
        backgroundColor: '#ffffff',
        transition: 'background-color 0.2s',
      }}
    >
      <div style={{ flexShrink: 0, paddingTop: 2 }}>
        <UserAvatar
          fullName={comment.user?.fullName || 'Người dùng'}
          avatarUrl={comment.user?.avatarUrl}
          role={comment.user?.role}
          size="default"
          showName={false}
        />
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        {/* Header: Name, Role, Timestamp, and Actions */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 4,
          }}
        >
          <Space size={8} wrap>
            <Text strong style={{ fontSize: 13, color: '#0f172a' }}>
              {comment.user?.fullName || 'Người dùng'}
            </Text>
            {comment.user?.role && roleTagMap[comment.user.role] && (
              <Tag
                color={roleTagMap[comment.user.role].color}
                style={{ fontSize: 11, padding: '0 6px', margin: 0, borderRadius: 4 }}
              >
                {roleTagMap[comment.user.role].label}
              </Tag>
            )}
            <Text type="secondary" style={{ fontSize: 12 }}>
              {formatCommentTime(comment.createdAt)}
            </Text>
            {isEdited && (
              <Text type="secondary" style={{ fontSize: 11, fontStyle: 'italic' }}>
                (đã chỉnh sửa)
              </Text>
            )}
          </Space>

          {/* Action buttons */}
          {!isEditing && (
            <Space size={2}>
              {onReply && (
                <Button
                  type="text"
                  size="small"
                  icon={<RollbackOutlined style={{ fontSize: 12 }} />}
                  onClick={() => onReply(comment)}
                  title="Trả lời bình luận này"
                  style={{ color: '#64748b', fontSize: 12 }}
                >
                  Trả lời
                </Button>
              )}
              {canEdit && (
                <Button
                  type="text"
                  size="small"
                  icon={<EditOutlined style={{ fontSize: 13 }} />}
                  onClick={() => {
                    setEditContent(comment.content);
                    setIsEditing(true);
                  }}
                  title="Chỉnh sửa bình luận"
                />
              )}
              {canDelete && (
                <Popconfirm
                  title="Xác nhận xóa bình luận"
                  description="Bạn có chắc chắn muốn xóa bình luận này không?"
                  onConfirm={handleDelete}
                  okText="Xóa"
                  cancelText="Hủy"
                  okButtonProps={{ danger: true, loading: isDeleting }}
                >
                  <Button
                    type="text"
                    size="small"
                    danger
                    icon={<DeleteOutlined style={{ fontSize: 13 }} />}
                    title={
                      isProjectManager && !isAuthor && !isAdmin
                        ? 'Xóa bình luận với tư cách Quản lý dự án'
                        : 'Xóa bình luận'
                    }
                  />
                </Popconfirm>
              )}
            </Space>
          )}
        </div>

        {/* Quote if this is a reply */}
        {comment.parent && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              marginBottom: 6,
              padding: '4px 8px',
              backgroundColor: '#f8fafc',
              borderLeft: '3px solid #94a3b8',
              borderRadius: '0 4px 4px 0',
              fontSize: 12,
              color: '#64748b',
            }}
          >
            <RollbackOutlined style={{ transform: 'scaleX(-1)', fontSize: 11, color: '#94a3b8' }} />
            <Text type="secondary" style={{ fontSize: 12 }}>
              Trả lời <Text strong style={{ fontSize: 12, color: '#475569' }}>@{comment.parent.user?.fullName || 'Người dùng'}</Text>:
            </Text>
            <Text
              ellipsis
              style={{
                fontSize: 12,
                color: '#64748b',
                maxWidth: 280,
                fontStyle: 'italic',
              }}
            >
              "{comment.parent.content}"
            </Text>
          </div>
        )}

        {/* Comment Content / Inline Edit */}
        {isEditing ? (
          <div style={{ marginTop: 8 }}>
            <Input.TextArea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              autoSize={{ minRows: 2, maxRows: 6 }}
              maxLength={3000}
              placeholder="Nhập nội dung chỉnh sửa..."
              style={{ borderRadius: 6, marginBottom: 8 }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  handleSaveEdit();
                } else if (e.key === 'Escape') {
                  setIsEditing(false);
                }
              }}
            />
            <Space size={8}>
              <Button
                type="primary"
                size="small"
                icon={<CheckOutlined />}
                loading={isSubmitting}
                onClick={handleSaveEdit}
              >
                Lưu
              </Button>
              <Button
                size="small"
                icon={<CloseOutlined />}
                disabled={isSubmitting}
                onClick={() => setIsEditing(false)}
              >
                Hủy
              </Button>
            </Space>
          </div>
        ) : (
          <Paragraph
            style={{
              margin: 0,
              fontSize: 13,
              color: '#334155',
              whiteSpace: 'pre-wrap',
              lineHeight: 1.55,
            }}
          >
            {comment.content}
          </Paragraph>
        )}
      </div>
    </div>
  );
};
