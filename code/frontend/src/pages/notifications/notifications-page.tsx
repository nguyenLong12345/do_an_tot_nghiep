import React, { useState, useEffect, useCallback, useTransition } from 'react';
import {
  Card,
  Button,
  Space,
  Segmented,
  Select,
  Typography,
  Tag,
  Tooltip,
  Popconfirm,
  Pagination,
  Empty,
  Skeleton,
  message,
} from 'antd';
import {
  CheckOutlined,
  DeleteOutlined,
  ArrowRightOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { notificationService } from '../../services/notification.service';
import {
  NotificationType,
  ReferenceType,
  type NotificationItem,
} from '../../types/notification';
import { useSocket } from '../../hooks/use-socket';
import { PageHeader } from '../../components/common/page-header';

const { Text, Paragraph } = Typography;

const notificationTypeMap: Record<
  NotificationType,
  { label: string; color: string }
> = {
  [NotificationType.TASK_CREATED]: { label: 'Công việc mới', color: 'blue' },
  [NotificationType.TASK_ASSIGNED]: { label: 'Giao việc', color: 'cyan' },
  [NotificationType.TASK_UPDATED]: { label: 'Cập nhật việc', color: 'geekblue' },
  [NotificationType.TASK_STATUS_CHANGED]: { label: 'Đổi trạng thái', color: 'purple' },
  [NotificationType.DEADLINE_CHANGED]: { label: 'Thay đổi hạn', color: 'orange' },
  [NotificationType.DEADLINE_REQUEST]: { label: 'Xin gia hạn', color: 'gold' },
  [NotificationType.DEADLINE_APPROVED]: { label: 'Duyệt gia hạn', color: 'green' },
  [NotificationType.DEADLINE_REJECTED]: { label: 'Từ chối gia hạn', color: 'red' },
  [NotificationType.COMMENT_ADDED]: { label: 'Bình luận mới', color: 'blue' },
  [NotificationType.COMMENT_REPLIED]: { label: 'Phản hồi bình luận', color: 'cyan' },
  [NotificationType.PROJECT_MEMBER_ADDED]: { label: 'Thêm vào dự án', color: 'green' },
  [NotificationType.PROJECT_MEMBER_REMOVED]: { label: 'Rời dự án', color: 'orange' },
  [NotificationType.PROJECT_UPDATED]: { label: 'Cập nhật dự án', color: 'volcano' },
  [NotificationType.FILE_UPLOADED]: { label: 'Tài liệu mới', color: 'magenta' },
  [NotificationType.TASK_OVERDUE]: { label: 'Quá hạn', color: 'red' },
  [NotificationType.SYSTEM]: { label: 'Hệ thống', color: 'default' },
};

const formatFullTime = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
};

const formatRelativeTime = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const diffSec = Math.max(0, Math.floor((now.getTime() - date.getTime()) / 1000));

  if (diffSec < 60) return 'Vừa xong';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} phút trước`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} giờ trước`;
  if (diffSec < 259200) return `${Math.floor(diffSec / 86400)} ngày trước`;
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

export const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const socket = useSocket();
  const [, startTransition] = useTransition();

  // State
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [total, setTotal] = useState<number>(0);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(10);
  const [readFilter, setReadFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [typeFilter, setTypeFilter] = useState<NotificationType | 'all'>('all');

  // Load notifications
  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const isReadParam =
        readFilter === 'unread' ? false : readFilter === 'read' ? true : undefined;
      const typeParam = typeFilter === 'all' ? undefined : typeFilter;

      const res = await notificationService.getNotifications({
        page,
        limit,
        isRead: isReadParam,
        type: typeParam,
      });

      if (res.success && res.data) {
        startTransition(() => {
          setNotifications(res.data.items);
          setTotal(res.data.total);
          setUnreadCount(res.data.unreadCount);
        });
      }
    } catch {
      message.error('Không thể tải danh sách thông báo');
    } finally {
      setLoading(false);
    }
  }, [page, limit, readFilter, typeFilter]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Realtime new notification listener
  useEffect(() => {
    const handleNewNotification = (newNotif: NotificationItem) => {
      setUnreadCount((prev) => prev + 1);

      // Prepend if matches current filter
      if (
        readFilter !== 'read' &&
        (typeFilter === 'all' || typeFilter === newNotif.type)
      ) {
        setNotifications((prev) => [newNotif, ...prev.slice(0, limit - 1)]);
        setTotal((prev) => prev + 1);
      }
    };

    socket.on('notification:new', handleNewNotification);
    return () => {
      socket.off('notification:new', handleNewNotification);
    };
  }, [socket, readFilter, typeFilter, limit]);

  // Mark single as read
  const handleMarkAsRead = async (item: NotificationItem) => {
    if (item.isRead) return;
    try {
      await notificationService.markAsRead(item.id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      if (readFilter === 'unread') {
        setTotal((prev) => Math.max(0, prev - 1));
      }
      message.success('Đã đánh dấu là đã đọc');
    } catch {
      message.error('Thao tác thất bại');
    }
  };

  // Mark all as read
  const handleMarkAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      if (readFilter === 'unread') {
        setNotifications([]);
        setTotal(0);
      }
      message.success('Đã đánh dấu tất cả thông báo là đã đọc');
    } catch {
      message.error('Thao tác thất bại');
    }
  };

  // Delete notification
  const handleDelete = async (id: number) => {
    try {
      await notificationService.deleteNotification(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      setTotal((prev) => Math.max(0, prev - 1));
      message.success('Đã xóa thông báo');
    } catch {
      message.error('Không thể xóa thông báo');
    }
  };

  // Navigate to referenced resource
  const handleNavigate = (item: NotificationItem) => {
    if (!item.isRead) {
      handleMarkAsRead(item);
    }
    if (item.type === NotificationType.FILE_UPLOADED && item.referenceId) {
      navigate(`/projects/${item.referenceId}?tab=documents`);
    } else if (item.referenceType === ReferenceType.PROJECT && item.referenceId) {
      navigate(`/projects/${item.referenceId}`);
    } else if (item.referenceType === ReferenceType.TASK && item.referenceId) {
      navigate(`/tasks?taskId=${item.referenceId}`);
    } else if (item.referenceType === ReferenceType.EXTENSION && item.referenceId) {
      navigate(`/tasks?taskId=${item.referenceId}`);
    } else if (item.referenceType === ReferenceType.TASK) {
      navigate('/tasks');
    }
  };

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto' }}>
      <PageHeader
        title="Thông Báo"
        description="Theo dõi toàn bộ thông báo phân công công việc, cập nhật tiến độ và phê duyệt trong hệ thống."
        breadcrumbs={[
          { title: 'Trang chủ', href: '/dashboard' },
          { title: 'Thông báo' },
        ]}
        extra={
          <Button
            icon={<CheckOutlined />}
            onClick={handleMarkAllAsRead}
            disabled={unreadCount === 0}
          >
            Đánh dấu tất cả đã đọc
          </Button>
        }
      />

      {/* Filter Toolbar */}
      <Card
        size="small"
        style={{
          marginBottom: 16,
          borderRadius: 8,
          borderColor: '#e2e8f0',
        }}
        bodyStyle={{ padding: '12px 16px' }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          {/* Read/Unread Filter */}
          <Segmented
            value={readFilter}
            onChange={(val) => {
              setReadFilter(val as 'all' | 'unread' | 'read');
              setPage(1);
            }}
            options={[
              { label: 'Tất cả', value: 'all' },
              {
                label: `Chưa đọc${unreadCount > 0 ? ` (${unreadCount})` : ''}`,
                value: 'unread',
              },
              { label: 'Đã đọc', value: 'read' },
            ]}
          />

          {/* Type Filter */}
          <Space size={12} align="center">
            <Text type="secondary" style={{ fontSize: 13 }}>
              Phân loại:
            </Text>
            <Select
              value={typeFilter}
              onChange={(val) => {
                setTypeFilter(val);
                setPage(1);
              }}
              style={{ width: 180 }}
              options={[
                { label: 'Tất cả phân loại', value: 'all' },
                { label: 'Phân công việc', value: NotificationType.TASK_ASSIGNED },
                { label: 'Công việc mới', value: NotificationType.TASK_CREATED },
                { label: 'Cập nhật việc', value: NotificationType.TASK_UPDATED },
                { label: 'Đổi trạng thái', value: NotificationType.TASK_STATUS_CHANGED },
                { label: 'Bình luận mới', value: NotificationType.COMMENT_ADDED },
                { label: 'Phản hồi bình luận', value: NotificationType.COMMENT_REPLIED },
                { label: 'Gia hạn deadline', value: NotificationType.DEADLINE_REQUEST },
                { label: 'Duyệt gia hạn', value: NotificationType.DEADLINE_APPROVED },
                { label: 'Từ chối gia hạn', value: NotificationType.DEADLINE_REJECTED },
                { label: 'Thêm vào dự án', value: NotificationType.PROJECT_MEMBER_ADDED },
                { label: 'Rời dự án', value: NotificationType.PROJECT_MEMBER_REMOVED },
                { label: 'Cập nhật dự án', value: NotificationType.PROJECT_UPDATED },
                { label: 'Tài liệu mới', value: NotificationType.FILE_UPLOADED },
                { label: 'Quá hạn việc', value: NotificationType.TASK_OVERDUE },
                { label: 'Hệ thống', value: NotificationType.SYSTEM },
              ]}
            />
          </Space>
        </div>
      </Card>

      {/* Notification Items List */}
      <Card
        style={{
          borderRadius: 8,
          borderColor: '#e2e8f0',
          boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.03)',
        }}
        bodyStyle={{ padding: 0 }}
      >
        {loading ? (
          <div style={{ padding: 24 }}>
            <Skeleton active avatar paragraph={{ rows: 2 }} />
            <Skeleton active avatar paragraph={{ rows: 2 }} style={{ marginTop: 24 }} />
            <Skeleton active avatar paragraph={{ rows: 2 }} style={{ marginTop: 24 }} />
          </div>
        ) : notifications.length === 0 ? (
          <div style={{ padding: '48px 24px', textAlign: 'center' }}>
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={
                readFilter === 'unread'
                  ? 'Không có thông báo chưa đọc nào'
                  : 'Không có thông báo nào trong danh mục này'
              }
            />
          </div>
        ) : (
          <div>
            {notifications.map((item, index) => {
              const typeCfg =
                notificationTypeMap[item.type] || {
                  label: item.type,
                  color: 'default',
                };
              const isLast = index === notifications.length - 1;

              return (
                <div
                  key={item.id}
                  style={{
                    padding: '16px 20px',
                    borderBottom: isLast ? 'none' : '1px solid #f1f5f9',
                    backgroundColor: item.isRead ? '#ffffff' : '#f0f9ff',
                    borderLeft: item.isRead
                      ? '3px solid transparent'
                      : '3px solid #1677ff',
                    transition: 'background-color 0.2s',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 16,
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = item.isRead
                      ? '#f8fafc'
                      : '#e0f2fe';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = item.isRead
                      ? '#ffffff'
                      : '#f0f9ff';
                  }}
                >
                  {/* Content Area */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: 8,
                        marginBottom: 6,
                      }}
                    >
                      <Space size={8} wrap align="center">
                        <Tag
                          color={typeCfg.color}
                          style={{
                            margin: 0,
                            borderRadius: 4,
                            fontSize: 11,
                            fontWeight: 500,
                          }}
                        >
                          {typeCfg.label}
                        </Tag>
                        <Text
                          strong={!item.isRead}
                          style={{
                            fontSize: 14,
                            color: item.isRead ? '#1e293b' : '#0f172a',
                          }}
                        >
                          {item.title}
                        </Text>
                      </Space>

                      <Tooltip title={formatFullTime(item.createdAt)}>
                        <Text
                          type="secondary"
                          style={{ fontSize: 12, flexShrink: 0 }}
                        >
                          {formatRelativeTime(item.createdAt)}
                        </Text>
                      </Tooltip>
                    </div>

                    <Paragraph
                      style={{
                        margin: '0 0 10px 0',
                        fontSize: 13,
                        color: '#475569',
                        lineHeight: 1.6,
                      }}
                    >
                      {item.content}
                    </Paragraph>

                    {/* Actions Row */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                      }}
                    >
                      {item.referenceType && item.referenceType !== ReferenceType.SYSTEM && (
                        <Button
                          type="link"
                          size="small"
                          icon={<ArrowRightOutlined />}
                          onClick={() => handleNavigate(item)}
                          style={{ padding: 0, fontSize: 12 }}
                        >
                          {item.referenceType === ReferenceType.PROJECT
                            ? 'Mở dự án'
                            : 'Xem công việc'}
                        </Button>
                      )}

                      {!item.isRead && (
                        <Button
                          type="link"
                          size="small"
                          icon={<CheckOutlined />}
                          onClick={() => handleMarkAsRead(item)}
                          style={{ padding: 0, fontSize: 12, color: '#1677ff' }}
                        >
                          Đánh dấu đã đọc
                        </Button>
                      )}

                      <Popconfirm
                        title="Xóa thông báo"
                        description="Bạn có chắc chắn muốn xóa thông báo này?"
                        okText="Xóa"
                        cancelText="Hủy"
                        okButtonProps={{ danger: true }}
                        onConfirm={() => handleDelete(item.id)}
                      >
                        <Button
                          type="text"
                          size="small"
                          danger
                          icon={<DeleteOutlined />}
                          style={{ fontSize: 12, padding: '0 4px', height: 'auto' }}
                        >
                          Xóa
                        </Button>
                      </Popconfirm>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination Footer */}
        {total > 0 && (
          <div
            style={{
              padding: '12px 20px',
              borderTop: '1px solid #f1f5f9',
              display: 'flex',
              justifyContent: 'flex-end',
            }}
          >
            <Pagination
              size="small"
              current={page}
              pageSize={limit}
              total={total}
              showSizeChanger
              pageSizeOptions={['10', '20', '50']}
              onChange={(newPage, newLimit) => {
                setPage(newPage);
                if (newLimit !== limit) {
                  setLimit(newLimit);
                }
              }}
              showTotal={(totalItems) => `Tổng cộng ${totalItems} thông báo`}
            />
          </div>
        )}
      </Card>
    </div>
  );
};

export default NotificationsPage;
