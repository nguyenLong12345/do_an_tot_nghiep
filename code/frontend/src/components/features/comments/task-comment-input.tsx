import React, { useState, useRef, useEffect } from 'react';
import { Button, Input, Space, Typography, message } from 'antd';
import { SendOutlined, RollbackOutlined, CloseOutlined } from '@ant-design/icons';
import type { TaskComment } from '../../../types/comment';
import { useAuth } from '../../../hooks/use-auth';
import { UserAvatar } from '../../common/user-avatar';

const { Text } = Typography;

interface TaskCommentInputProps {
  onSubmit: (content: string, parentId?: number) => Promise<void>;
  disabled?: boolean;
  replyingTo?: TaskComment | null;
  onCancelReply?: () => void;
}

export const TaskCommentInput: React.FC<TaskCommentInputProps> = ({
  onSubmit,
  disabled = false,
  replyingTo,
  onCancelReply,
}) => {
  const { user } = useAuth();
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const textareaRef = useRef<any>(null);

  useEffect(() => {
    if (replyingTo) {
      textareaRef.current?.focus();
    }
  }, [replyingTo]);

  const handleSubmit = async () => {
    const trimmed = content.trim();
    if (!trimmed) {
      message.warning('Vui lòng nhập nội dung bình luận');
      return;
    }

    try {
      setIsSubmitting(true);
      await onSubmit(trimmed, replyingTo?.id);
      setContent('');
    } catch {
      // Error handled by parent
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Submit on Ctrl+Enter or Cmd+Enter
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSubmit();
    } else if (e.key === 'Escape' && replyingTo && onCancelReply) {
      e.preventDefault();
      onCancelReply();
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        gap: 12,
        alignItems: 'flex-start',
        padding: '12px 14px',
        background: '#f8fafc',
        borderRadius: 8,
        border: '1px solid #e2e8f0',
      }}
    >
      <div style={{ flexShrink: 0, paddingTop: 4 }}>
        <UserAvatar
          fullName={user?.fullName || 'Người dùng'}
          avatarUrl={user?.avatarUrl}
          role={user?.role}
          size="default"
          showName={false}
        />
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        {/* Replying banner */}
        {replyingTo && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '4px 10px',
              marginBottom: 8,
              background: '#eff6ff',
              borderLeft: '3px solid #1677ff',
              borderRadius: '0 4px 4px 0',
              fontSize: 12,
            }}
          >
            <Space size={6} wrap style={{ flex: 1, minWidth: 0 }}>
              <RollbackOutlined style={{ transform: 'scaleX(-1)', color: '#1677ff', fontSize: 11 }} />
              <Text style={{ fontSize: 12, color: '#1e40af' }}>
                Đang trả lời <Text strong style={{ color: '#1d4ed8' }}>@{replyingTo.user?.fullName || 'Người dùng'}</Text>:
              </Text>
              <Text
                ellipsis
                style={{
                  fontSize: 12,
                  color: '#3b82f6',
                  maxWidth: 240,
                  fontStyle: 'italic',
                }}
              >
                "{replyingTo.content}"
              </Text>
            </Space>
            {onCancelReply && (
              <Button
                type="text"
                size="small"
                icon={<CloseOutlined style={{ fontSize: 11, color: '#64748b' }} />}
                onClick={onCancelReply}
                title="Hủy trả lời"
                style={{ height: 20, width: 20, padding: 0 }}
              />
            )}
          </div>
        )}

        <Input.TextArea
          ref={textareaRef}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            replyingTo
              ? `Trả lời @${replyingTo.user?.fullName || 'Người dùng'}...`
              : 'Viết trao đổi hoặc cập nhật tiến độ công việc...'
          }
          autoSize={{ minRows: 2, maxRows: 5 }}
          maxLength={3000}
          disabled={disabled || isSubmitting}
          style={{
            borderRadius: 6,
            borderColor: replyingTo ? '#93c5fd' : '#cbd5e1',
            background: '#ffffff',
          }}
        />

        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
            marginTop: 8,
          }}
        >
          <Space size={8}>
            {replyingTo && onCancelReply && (
              <Button size="small" onClick={onCancelReply} disabled={isSubmitting}>
                Hủy
              </Button>
            )}
            <Button
              type="primary"
              size="middle"
              icon={<SendOutlined />}
              loading={isSubmitting}
              disabled={disabled || !content.trim()}
              onClick={handleSubmit}
              style={{
                borderRadius: 6,
                paddingLeft: 16,
                paddingRight: 16,
              }}
            >
              Gửi
            </Button>
          </Space>
        </div>
      </div>
    </div>
  );
};
