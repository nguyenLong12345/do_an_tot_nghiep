import React, { useState, useEffect } from 'react';
import {
  Modal,
  Button,
  Descriptions,
  Space,
  Typography,
  Popconfirm,
  Tag,
  Divider,
  Alert,
  Collapse,
  message,
} from 'antd';
import {
  EditOutlined,
  DeleteOutlined,
  CalendarOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  FieldTimeOutlined,
  HistoryOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { TaskStatus, type Task } from '../../../types/task';
import type { TaskComment } from '../../../types/comment';
import {
  ExtensionStatus,
  type DeadlineExtension,
} from '../../../types/extension';
import { commentService } from '../../../services/comment.service';
import { extensionService } from '../../../services/extension.service';
import { projectService } from '../../../services/project.service';
import { ProjectMemberRole } from '../../../types/project';
import { UserRole } from '../../../types/auth';
import { useSocket } from '../../../hooks/use-socket';
import { useAuth } from '../../../hooks/use-auth';
import { TaskPriorityTag } from './task-priority-tag';
import { TaskStatusTag } from './task-status-tag';
import { UserAvatar } from '../../common/user-avatar';
import { TaskCommentList } from '../comments/task-comment-list';
import { RequestExtensionModal } from '../extensions/request-extension-modal';
import { ReviewExtensionModal } from '../extensions/review-extension-modal';
import { ExtensionStatusTag } from '../extensions/extension-status-tag';

const { Title, Paragraph, Text } = Typography;

interface TaskDetailModalProps {
  open: boolean;
  onClose: () => void;
  task: Task | null;
  onEdit?: (task: Task) => void;
  onDelete?: (taskId: number) => void;
  onTaskUpdated?: () => void;
  canEdit?: boolean;
  canDelete?: boolean;
}

export const TaskDetailModal: React.FC<TaskDetailModalProps> = ({
  open,
  onClose,
  task,
  onEdit,
  onDelete,
  onTaskUpdated,
  canEdit = false,
  canDelete = false,
}) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const socket = useSocket();

  const [comments, setComments] = useState<TaskComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);

  const [extensions, setExtensions] = useState<DeadlineExtension[]>([]);
  const [currentDueDate, setCurrentDueDate] = useState<string | undefined>(undefined);

  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [reviewingExtension, setReviewingExtension] = useState<DeadlineExtension | null>(null);

  // Khởi tạo và đồng bộ hạn chót hiện tại
  useEffect(() => {
    if (task) {
      setCurrentDueDate(task.dueDate);
    }
  }, [task]);

  // Kiểm tra vai trò LEAD của người dùng trong dự án
  const [isLead, setIsLead] = useState(false);

  useEffect(() => {
    if (!task?.projectId || !user) {
      setIsLead(false);
      return;
    }
    if (user.role === UserRole.ADMIN || task.project?.managerId === user.id) {
      setIsLead(true);
      return;
    }
    let isMounted = true;
    projectService
      .getProjectMembers(task.projectId)
      .then((res) => {
        if (!isMounted) return;
        const found = res.data.some(
          (m) =>
            m.userId === user.id && m.roleInProject === ProjectMemberRole.LEAD,
        );
        setIsLead(found);
      })
      .catch(() => {
        if (isMounted) setIsLead(false);
      });

    return () => {
      isMounted = false;
    };
  }, [task?.projectId, task?.project?.managerId, user]);

  // Tải bình luận & lịch sử gia hạn, kết nối Socket.IO
  useEffect(() => {
    if (!open || !task) {
      setComments([]);
      setExtensions([]);
      return;
    }

    let isMounted = true;
    const currentTaskId = task.id;

    // 1. Tải danh sách bình luận
    setCommentsLoading(true);
    commentService
      .getComments(currentTaskId)
      .then((res) => {
        if (isMounted && res.data) {
          setComments(res.data);
        }
      })
      .catch(() => {
        // Bỏ qua lỗi ngầm khi tải bình luận
      })
      .finally(() => {
        if (isMounted) setCommentsLoading(false);
      });

    // 2. Tải lịch sử yêu cầu gia hạn
    extensionService
      .getTaskExtensions(currentTaskId)
      .then((res) => {
        if (isMounted && res.data) {
          setExtensions(res.data);
        }
      })
      .catch(() => {
        // Bỏ qua lỗi ngầm khi tải lịch sử gia hạn
      });

    // 3. Tham gia phòng Socket theo Task
    socket.emit('join_task', { taskId: currentTaskId });

    const handleCommentCreated = (newComment: TaskComment) => {
      if (newComment.taskId === currentTaskId) {
        setComments((prev) => {
          if (prev.some((c) => c.id === newComment.id)) return prev;
          return [...prev, newComment];
        });
      }
    };

    const handleCommentUpdated = (updatedComment: TaskComment) => {
      if (updatedComment.taskId === currentTaskId) {
        setComments((prev) =>
          prev.map((c) => (c.id === updatedComment.id ? updatedComment : c)),
        );
      }
    };

    const handleCommentDeleted = (data: { id: number; taskId: number }) => {
      if (data.taskId === currentTaskId) {
        setComments((prev) => prev.filter((c) => c.id !== data.id));
      }
    };

    const handleDeadlineRequested = (newExtension: DeadlineExtension) => {
      if (newExtension.taskId === currentTaskId) {
        setExtensions((prev) => [newExtension, ...prev.filter((e) => e.id !== newExtension.id)]);
      }
    };

    const handleDeadlineResponded = (updatedExtension: DeadlineExtension) => {
      if (updatedExtension.taskId === currentTaskId) {
        setExtensions((prev) =>
          prev.map((e) => (e.id === updatedExtension.id ? updatedExtension : e)),
        );
        if (updatedExtension.status === ExtensionStatus.APPROVED) {
          setCurrentDueDate(updatedExtension.proposedDueDate);
          onTaskUpdated?.();
        }
      }
    };

    socket.on('comment:created', handleCommentCreated);
    socket.on('comment:updated', handleCommentUpdated);
    socket.on('comment:deleted', handleCommentDeleted);
    socket.on('deadline:requested', handleDeadlineRequested);
    socket.on('deadline:responded', handleDeadlineResponded);

    return () => {
      isMounted = false;
      socket.emit('leave_task', { taskId: currentTaskId });
      socket.off('comment:created', handleCommentCreated);
      socket.off('comment:updated', handleCommentUpdated);
      socket.off('comment:deleted', handleCommentDeleted);
      socket.off('deadline:requested', handleDeadlineRequested);
      socket.off('deadline:responded', handleDeadlineResponded);
    };
  }, [open, task, socket, onTaskUpdated]);

  const refreshExtensions = async () => {
    if (!task) return;
    try {
      const res = await extensionService.getTaskExtensions(task.id);
      if (res.data) {
        setExtensions(res.data);
      }
    } catch {
      // Ignore
    }
  };

  const handleAddComment = async (content: string, parentId?: number) => {
    if (!task) return;
    try {
      const res = await commentService.createComment(task.id, { content, parentId });
      if (res.data) {
        setComments((prev) => {
          if (prev.some((c) => c.id === res.data.id)) return prev;
          return [...prev, res.data];
        });
        message.success(t('tasks.detail.send_comment_btn', { defaultValue: 'Đã gửi bình luận' }));
      }
    } catch {
      message.error(t('common.error_occurred'));
      throw new Error('Create comment failed');
    }
  };

  const handleUpdateComment = async (id: number, content: string) => {
    try {
      const res = await commentService.updateComment(id, { content });
      if (res.data) {
        setComments((prev) =>
          prev.map((c) => (c.id === id ? res.data : c)),
        );
        message.success(t('common.update_success', { defaultValue: 'Đã cập nhật bình luận' }));
      }
    } catch {
      message.error(t('common.error_occurred'));
      throw new Error('Update comment failed');
    }
  };

  const handleDeleteComment = async (id: number) => {
    try {
      await commentService.deleteComment(id);
      setComments((prev) => prev.filter((c) => c.id !== id));
      message.success(t('common.delete_success', { defaultValue: 'Đã xóa bình luận' }));
    } catch {
      message.error(t('common.error_occurred'));
      throw new Error('Delete comment failed');
    }
  };

  if (!task) return null;

  const isOverdue =
    currentDueDate &&
    task.status !== TaskStatus.DONE &&
    new Date(currentDueDate).getTime() < new Date().setHours(0, 0, 0, 0);

  const pendingExtension = extensions.find(
    (e) => e.status === ExtensionStatus.PENDING,
  );

  const isAssignee =
    user &&
    (task.assigneeId === user.id ||
      (task.assignees && task.assignees.some((u) => u.id === user.id)));

  const isManagerOrAdmin =
    user?.role === UserRole.ADMIN ||
    (task.project && task.project.managerId === user?.id);

  const effectiveCanEdit = Boolean(canEdit || isManagerOrAdmin || isLead);
  const effectiveCanDelete = Boolean(canDelete || isManagerOrAdmin || isLead);

  // Chỉ Member thường (được giao task và không có quyền Lead/PM/Admin) mới xin gia hạn deadline
  const canRequestExtension =
    !effectiveCanEdit &&
    Boolean(isAssignee) &&
    task.status !== TaskStatus.DONE &&
    Boolean(task.dueDate) &&
    !pendingExtension;

  return (
    <>
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 16, fontWeight: 600 }}>{t('tasks.detail.title')}</span>
          </div>
        }
        open={open}
        onCancel={onClose}
        footer={[
          canRequestExtension && (
            <Button
              key="request-extension"
              icon={<FieldTimeOutlined />}
              onClick={() => setIsRequestModalOpen(true)}
            >
              {t('tasks.detail.request_extension_btn')}
            </Button>
          ),
          effectiveCanDelete && (
            <Popconfirm
              key="delete"
              title={t('tasks.detail.confirm_delete_title')}
              description={t('tasks.detail.confirm_delete_desc')}
              onConfirm={() => onDelete && onDelete(task.id)}
              okText={t('common.confirm')}
              cancelText={t('common.cancel')}
              okButtonProps={{ danger: true }}
            >
              <Button danger icon={<DeleteOutlined />}>
                {t('tasks.detail.delete_btn')}
              </Button>
            </Popconfirm>
          ),
          effectiveCanEdit && (
            <Button
              key="edit"
              type="primary"
              icon={<EditOutlined />}
              onClick={() => onEdit && onEdit(task)}
            >
              {t('tasks.detail.edit_btn')}
            </Button>
          ),
          <Button key="close" onClick={onClose}>
            {t('tasks.detail.close_btn')}
          </Button>,
        ]}
        width={760}
        destroyOnClose
      >
        <div style={{ padding: '8px 0' }}>
          {/* Header Title & Tags */}
          <div style={{ marginBottom: 14 }}>
            <Title level={4} style={{ margin: '0 0 10px 0', color: '#0f172a' }}>
              {task.title}
            </Title>
            <Space wrap size={8}>
              <TaskStatusTag status={task.status} />
              <TaskPriorityTag priority={task.priority} />
              {isOverdue && (
                <Tag color="error" style={{ borderRadius: 12 }}>
                  {t('tasks.detail.overdue_tag')}
                </Tag>
              )}
            </Space>
          </div>

          {/* Cảnh báo nếu đang có yêu cầu xin gia hạn PENDING */}
          {pendingExtension && (
            <Alert
              type="warning"
              showIcon
              icon={<ClockCircleOutlined />}
              message={t('tasks.detail.pending_alert_title')}
              description={
                <div style={{ marginTop: 4 }}>
                  <div>
                    {t('tasks.detail.proposed_date')}{' '}
                    <Text strong style={{ color: '#b45309' }}>
                      {dayjs(pendingExtension.proposedDueDate).format('DD/MM/YYYY')}
                    </Text>
                  </div>
                  <div style={{ marginTop: 2 }}>
                    {t('tasks.detail.reason')} <Text italic>"{pendingExtension.reason}"</Text>
                  </div>
                  {isManagerOrAdmin && (
                    <div style={{ marginTop: 8 }}>
                      <Button
                        size="small"
                        type="primary"
                        onClick={() => {
                          setReviewingExtension(pendingExtension);
                          setIsReviewModalOpen(true);
                        }}
                      >
                        {t('tasks.detail.review_button')}
                      </Button>
                    </div>
                  )}
                </div>
              }
              style={{ marginBottom: 16, borderRadius: 6 }}
            />
          )}

          {/* Thông tin mô tả & chi tiết */}
          <Descriptions
            bordered
            size="middle"
            column={{ xs: 1, sm: 2 }}
            style={{ marginBottom: 16 }}
          >
            <Descriptions.Item label={t('tasks.detail.assignee')}>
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
                <Text type="secondary">{t('tasks.detail.unassigned')}</Text>
              )}
            </Descriptions.Item>

            <Descriptions.Item label={t('tasks.detail.creator')}>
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

            <Descriptions.Item label={t('tasks.detail.start_date')}>
              <Space size={6}>
                <CalendarOutlined style={{ color: '#64748b' }} />
                <span>
                  {task.startDate
                    ? dayjs(task.startDate).format('DD/MM/YYYY')
                    : t('tasks.detail.not_set')}
                </span>
              </Space>
            </Descriptions.Item>

            <Descriptions.Item label={t('tasks.detail.due_date')}>
              <Space size={6}>
                <ClockCircleOutlined
                  style={{ color: isOverdue ? '#dc2626' : '#64748b' }}
                />
                <span
                  style={{
                    color: isOverdue ? '#dc2626' : undefined,
                    fontWeight: isOverdue ? 600 : undefined,
                  }}
                >
                  {currentDueDate
                    ? dayjs(currentDueDate).format('DD/MM/YYYY')
                    : t('tasks.detail.not_set')}
                </span>
              </Space>
            </Descriptions.Item>

            {task.completedAt && (
              <Descriptions.Item label={t('tasks.detail.completed_at')} span={2}>
                <Space size={6}>
                  <CheckCircleOutlined style={{ color: '#16a34a' }} />
                  <span style={{ color: '#16a34a', fontWeight: 500 }}>
                    {dayjs(task.completedAt).format('HH:mm - DD/MM/YYYY')}
                  </span>
                </Space>
              </Descriptions.Item>
            )}

            <Descriptions.Item label={t('tasks.detail.created_at')}>
              {dayjs(task.createdAt).format('HH:mm - DD/MM/YYYY')}
            </Descriptions.Item>

            <Descriptions.Item label={t('tasks.detail.updated_at')}>
              {dayjs(task.updatedAt).format('HH:mm - DD/MM/YYYY')}
            </Descriptions.Item>
          </Descriptions>

          {/* Mô tả công việc */}
          <div style={{ marginTop: 12 }}>
            <Text strong style={{ fontSize: 13, color: '#334155', display: 'block', marginBottom: 6 }}>
              {t('tasks.detail.description')}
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
                {task.description || t('tasks.detail.no_desc')}
              </Paragraph>
            </div>
          </div>

          {/* Lịch sử xin gia hạn nếu có */}
          {extensions.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <Collapse
                size="small"
                items={[
                  {
                    key: 'extension-history',
                    label: (
                      <Space size={6}>
                        <HistoryOutlined />
                        <span>{t('tasks.detail.extension_history_title', { count: extensions.length })}</span>
                      </Space>
                    ),
                    children: (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {extensions.map((ext) => (
                          <div
                            key={ext.id}
                            style={{
                              padding: '10px 12px',
                              background: '#f8fafc',
                              border: '1px solid #e2e8f0',
                              borderRadius: 6,
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                marginBottom: 4,
                              }}
                            >
                              <Space size={8}>
                                <Text strong style={{ fontSize: 13 }}>
                                  {t('tasks.detail.proposed_to')} {dayjs(ext.proposedDueDate).format('DD/MM/YYYY')}
                                </Text>
                                <ExtensionStatusTag status={ext.status} />
                              </Space>
                              <Text type="secondary" style={{ fontSize: 11 }}>
                                {dayjs(ext.createdAt).format('HH:mm - DD/MM/YYYY')}
                              </Text>
                            </div>
                            <div style={{ fontSize: 12, color: '#475569', marginBottom: 4 }}>
                              {t('tasks.detail.reason')} {ext.reason}
                            </div>
                            {ext.note && (
                              <div
                                style={{
                                  fontSize: 12,
                                  color: '#0369a1',
                                  background: '#e0f2fe',
                                  padding: '4px 8px',
                                  borderRadius: 4,
                                }}
                              >
                                {t('tasks.detail.pm_feedback')} {ext.note}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ),
                  },
                ]}
              />
            </div>
          )}

          {/* Khối Trao Đổi & Bình Luận */}
          <Divider style={{ margin: '20px 0 16px 0' }} />

          <div>
            <div
              style={{
                marginBottom: 12,
              }}
            >
              <Text strong style={{ fontSize: 14, color: '#0f172a' }}>
                {t('tasks.detail.comments_heading', { count: comments.length })}
              </Text>
            </div>

            <TaskCommentList
              comments={comments}
              loading={commentsLoading}
              onAddComment={handleAddComment}
              onUpdateComment={handleUpdateComment}
              onDeleteComment={handleDeleteComment}
              projectManagerId={task?.project?.managerId}
            />
          </div>
        </div>
      </Modal>

      {/* Modal Xin Gia Hạn Deadline */}
      <RequestExtensionModal
        open={isRequestModalOpen}
        onCancel={() => setIsRequestModalOpen(false)}
        onSuccess={() => {
          setIsRequestModalOpen(false);
          refreshExtensions();
        }}
        taskId={task.id}
        taskTitle={task.title}
        currentDueDate={currentDueDate}
      />

      {/* Modal Xét Duyệt Gia Hạn (PM/Admin) */}
      <ReviewExtensionModal
        open={isReviewModalOpen}
        onCancel={() => {
          setIsReviewModalOpen(false);
          setReviewingExtension(null);
        }}
        onSuccess={() => {
          setIsReviewModalOpen(false);
          setReviewingExtension(null);
          refreshExtensions();
          onTaskUpdated?.();
        }}
        extension={reviewingExtension}
        canReview={isManagerOrAdmin}
      />
    </>
  );
};
