import React, { useState, useEffect, useCallback } from 'react';
import {
  Badge,
  Button,
  Popover,
  Typography,
  Empty,
  Spin,
  Segmented,
  Tooltip,
  notification as antdNotification,
} from 'antd';
import {
  BellOutlined,
  CheckOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { notificationService } from '../../../services/notification.service';
import {
  NotificationType,
  ReferenceType,
  type NotificationItem,
} from '../../../types/notification';
import { useSocket } from '../../../hooks/use-socket';

const { Text, Paragraph } = Typography;

const formatRelativeTime = (dateString: string): string => {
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

export const NotificationBell: React.FC = () => {
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'all' | 'unread'>('all');
  const [popoverOpen, setPopoverOpen] = useState<boolean>(false);

  const navigate = useNavigate();
  const socket = useSocket();

  // 1. Tải số lượng thông báo chưa đọc
  const fetchUnreadCount = useCallback(async () => {
    try {
      const res = await notificationService.getUnreadCount();
      if (res.success && res.data) {
        setUnreadCount(res.data.unreadCount);
      }
    } catch {
      // Bỏ qua lỗi kết nối nền
    }
  }, []);

  // 2. Tải danh sách thông báo
  const fetchNotifications = useCallback(async (isUnreadOnly = false) => {
    setLoading(true);
    try {
      const res = await notificationService.getNotifications({
        limit: 20,
        isRead: isUnreadOnly ? false : undefined,
      });
      if (res.success && res.data) {
        setNotifications(res.data.items);
        setUnreadCount(res.data.unreadCount);
      }
    } catch {
      // Im lặng nếu lỗi mạng
    } finally {
      setLoading(false);
    }
  }, []);

  // Khởi tạo ban đầu
  useEffect(() => {
    fetchUnreadCount();
  }, [fetchUnreadCount]);

  // Tải lại danh sách khi mở popover hoặc đổi tab
  useEffect(() => {
    if (popoverOpen) {
      fetchNotifications(activeTab === 'unread');
    }
  }, [popoverOpen, activeTab, fetchNotifications]);

  // 3. Lắng nghe thông báo realtime qua Socket.IO
  useEffect(() => {
    const handleNewNotification = (newNotif: NotificationItem) => {
      // Hiển thị toast góc phải màn hình
      antdNotification.info({
        message: newNotif.title,
        description: newNotif.content,
        placement: 'topRight',
        duration: 4.5,
      });

      // Tăng số đếm chưa đọc
      setUnreadCount((prev) => prev + 1);

      // Thêm vào đầu danh sách đang hiển thị
      setNotifications((prev) => [newNotif, ...prev]);
    };

    socket.on('notification:new', handleNewNotification);

    return () => {
      socket.off('notification:new', handleNewNotification);
    };
  }, [socket]);

  // 4. Xử lý đánh dấu một thông báo là đã đọc
  const handleMarkAsRead = async (item: NotificationItem, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
    }
    if (item.isRead) return;

    try {
      await notificationService.markAsRead(item.id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      // ignore
    }
  };

  // 5. Xử lý đánh dấu tất cả là đã đọc
  const handleMarkAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  // 6. Nhấp vào thông báo để điều hướng đến đúng màn hình
  const handleItemClick = async (item: NotificationItem) => {
    await handleMarkAsRead(item);
    setPopoverOpen(false);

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
    } else if (item.referenceType === ReferenceType.EXTENSION) {
      navigate('/tasks');
    } else {
      navigate('/dashboard');
    }
  };

  const filteredNotifications =
    activeTab === 'unread'
      ? notifications.filter((n) => !n.isRead)
      : notifications;

  const popoverContent = (
    <div style={{ width: 360, margin: '-12px -16px' }}>
      {/* Popover Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '12px 16px',
          borderBottom: '1px solid #f1f5f9',
        }}
      >
        <Text strong style={{ fontSize: 15, color: '#0f172a' }}>
          Thông Báo
        </Text>
        {unreadCount > 0 && (
          <Button
            type="link"
            size="small"
            icon={<CheckOutlined />}
            onClick={handleMarkAllAsRead}
            style={{ padding: 0, fontSize: 12 }}
          >
            Đã đọc tất cả
          </Button>
        )}
      </div>

      {/* Tabs Filter */}
      <div style={{ padding: '8px 16px', background: '#f8fafc', borderBottom: '1px solid #f1f5f9' }}>
        <Segmented
          block
          size="small"
          value={activeTab}
          onChange={(val) => setActiveTab(val as 'all' | 'unread')}
          options={[
            { label: 'Tất cả', value: 'all' },
            {
              label: `Chưa đọc${unreadCount > 0 ? ` (${unreadCount})` : ''}`,
              value: 'unread',
            },
          ]}
        />
      </div>

      {/* Notification Items List */}
      <div
        style={{
          maxHeight: 380,
          overflowY: 'auto',
          padding: '4px 0',
        }}
      >
        {loading ? (
          <div style={{ padding: '32px 0', textAlign: 'center' }}>
            <Spin size="small" />
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div style={{ padding: '32px 16px', textAlign: 'center' }}>
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={
                activeTab === 'unread'
                  ? 'Không có thông báo chưa đọc'
                  : 'Chưa có thông báo nào'
              }
            />
          </div>
        ) : (
          filteredNotifications.map((item) => (
            <div
              key={item.id}
              onClick={() => handleItemClick(item)}
              style={{
                padding: '12px 16px',
                cursor: 'pointer',
                borderBottom: '1px solid #f8fafc',
                background: item.isRead ? '#ffffff' : '#f0f9ff',
                transition: 'background 0.2s',
                display: 'flex',
                gap: 12,
                alignItems: 'flex-start',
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
              {/* Unread dot */}
              <div
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  marginTop: 6,
                  flexShrink: 0,
                  backgroundColor: item.isRead ? 'transparent' : '#0284c7',
                }}
              />

              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    marginBottom: 2,
                  }}
                >
                  <Text
                    strong={!item.isRead}
                    style={{
                      fontSize: 13,
                      color: item.isRead ? '#334155' : '#0f172a',
                      lineHeight: 1.4,
                    }}
                  >
                    {item.title}
                  </Text>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0, marginLeft: 8 }}>
                    <Text
                      type="secondary"
                      style={{ fontSize: 11 }}
                    >
                      {formatRelativeTime(item.createdAt)}
                    </Text>
                    {!item.isRead && (
                      <Tooltip title="Đánh dấu đã đọc">
                        <Button
                          type="text"
                          size="small"
                          icon={<CheckOutlined style={{ fontSize: 11, color: '#1677ff' }} />}
                          onClick={(e) => handleMarkAsRead(item, e)}
                          style={{ width: 20, height: 20, padding: 0 }}
                        />
                      </Tooltip>
                    )}
                  </div>
                </div>

                <Paragraph
                  ellipsis={{ rows: 2 }}
                  style={{
                    margin: 0,
                    fontSize: 12,
                    color: '#64748b',
                    lineHeight: 1.5,
                  }}
                >
                  {item.content}
                </Paragraph>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Popover Footer */}
      <div
        style={{
          padding: '10px 16px',
          borderTop: '1px solid #f1f5f9',
          textAlign: 'center',
          background: '#ffffff',
        }}
      >
        <Button
          type="link"
          size="small"
          onClick={() => {
            setPopoverOpen(false);
            navigate('/notifications');
          }}
          style={{ fontSize: 12, fontWeight: 500, padding: 0 }}
        >
          Xem tất cả thông báo
        </Button>
      </div>
    </div>
  );

  return (
    <Popover
      content={popoverContent}
      trigger="click"
      placement="bottomRight"
      open={popoverOpen}
      onOpenChange={setPopoverOpen}
      overlayInnerStyle={{ padding: '12px 16px' }}
    >
      <Badge count={unreadCount} overflowCount={99} size="small" offset={[-2, 4]}>
        <Button
          type="text"
          shape="circle"
          icon={<BellOutlined style={{ fontSize: 16, color: '#475569' }} />}
          style={{ width: 36, height: 36 }}
        />
      </Badge>
    </Popover>
  );
};
