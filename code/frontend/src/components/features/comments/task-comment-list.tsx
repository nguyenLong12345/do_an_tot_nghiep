import React, { useRef, useEffect, useState } from 'react';
import { Spin, Empty, Space } from 'antd';
import type { TaskComment } from '../../../types/comment';
import { TaskCommentItem } from './task-comment-item';
import { TaskCommentInput } from './task-comment-input';

interface TaskCommentListProps {
  comments: TaskComment[];
  loading: boolean;
  onAddComment: (content: string, parentId?: number) => Promise<void>;
  onUpdateComment: (id: number, content: string) => Promise<void>;
  onDeleteComment: (id: number) => Promise<void>;
  projectManagerId?: number;
}

export const TaskCommentList: React.FC<TaskCommentListProps> = ({
  comments,
  loading,
  onAddComment,
  onUpdateComment,
  onDeleteComment,
  projectManagerId,
}) => {
  const [replyingTo, setReplyingTo] = useState<TaskComment | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const prevCountRef = useRef<number>(comments.length);

  // Auto scroll to bottom when a new comment is added
  useEffect(() => {
    if (comments.length > prevCountRef.current) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
    prevCountRef.current = comments.length;
  }, [comments.length]);

  const handleAddComment = async (content: string, parentId?: number) => {
    await onAddComment(content, parentId);
    setReplyingTo(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Comments List Container */}
      <div
        style={{
          maxHeight: 340,
          overflowY: 'auto',
          paddingRight: 6,
          paddingLeft: 2,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        {loading && comments.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 0' }}>
            <Spin tip="Đang tải danh sách bình luận..." />
          </div>
        ) : comments.length === 0 ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              <span style={{ color: '#94a3b8', fontSize: 13 }}>
                Chưa có trao đổi nào trong công việc này. Hãy bắt đầu cuộc trò chuyện!
              </span>
            }
            style={{ margin: '20px 0' }}
          />
        ) : (
          <Space direction="vertical" size={10} style={{ width: '100%' }}>
            {comments.map((comment) => (
              <TaskCommentItem
                key={comment.id}
                comment={comment}
                onUpdate={onUpdateComment}
                onDelete={onDeleteComment}
                onReply={(c) => setReplyingTo(c)}
                projectManagerId={projectManagerId}
              />
            ))}
            <div ref={bottomRef} />
          </Space>
        )}
      </div>

      {/* Input box */}
      <TaskCommentInput
        onSubmit={handleAddComment}
        disabled={loading}
        replyingTo={replyingTo}
        onCancelReply={() => setReplyingTo(null)}
      />
    </div>
  );
};
