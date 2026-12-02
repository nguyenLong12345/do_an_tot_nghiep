import React, { useState, useEffect, useCallback, useTransition, useMemo } from 'react';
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
  Table,
  Tabs,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  CheckOutlined,
  DeleteOutlined,
  ArrowRightOutlined,
  SendOutlined,
  InboxOutlined,
  HistoryOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { notificationService } from '../../services/notification.service';
import { taskService } from '../../services/task.service';
import {
  NotificationType,
  ReferenceType,
  type NotificationItem,
  type BroadcastHistoryItem,
} from '../../types/notification';
import { UserRole } from '../../types/auth';
import { useAuth } from '../../hooks/use-auth';
import { useSocket } from '../../hooks/use-socket';
import { PageHeader } from '../../components/common/page-header';
import { UserAvatar } from '../../components/common/user-avatar';
import { BroadcastModal } from '../../components/features/notifications/broadcast-modal';
import { localizeNotification } from '../../utils/notification-helper';

const { Text, Paragraph } = Typography;

export const NotificationsPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const socket = useSocket();
  const { role } = useAuth();
  const [, startTransition] = useTransition();

  const isAdmin = role === UserRole.ADMIN;

  const notificationTypeMap: Record<
    NotificationType,
    { label: string; color: string }
  > = useMemo(() => ({
    [NotificationType.TASK_CREATED]: { label: t('notifications.types.task_created'), color: 'blue' },
    [NotificationType.TASK_ASSIGNED]: { label: t('notifications.types.task_assigned'), color: 'cyan' },
    [NotificationType.TASK_UPDATED]: { label: t('notifications.types.task_updated'), color: 'geekblue' },
    [NotificationType.TASK_STATUS_CHANGED]: { label: t('notifications.types.task_status_changed'), color: 'purple' },
    [NotificationType.DEADLINE_CHANGED]: { label: t('notifications.types.deadline_changed'), color: 'orange' },
    [NotificationType.DEADLINE_REQUEST]: { label: t('notifications.types.deadline_request'), color: 'gold' },
    [NotificationType.DEADLINE_APPROVED]: { label: t('notifications.types.deadline_approved'), color: 'green' },
    [NotificationType.DEADLINE_REJECTED]: { label: t('notifications.types.deadline_rejected'), color: 'red' },
    [NotificationType.COMMENT_ADDED]: { label: t('notifications.types.comment_added'), color: 'blue' },
    [NotificationType.COMMENT_REPLIED]: { label: t('notifications.types.comment_replied'), color: 'cyan' },
    [NotificationType.PROJECT_MEMBER_ADDED]: { label: t('notifications.types.project_member_added'), color: 'green' },
    [NotificationType.PROJECT_MEMBER_REMOVED]: { label: t('notifications.types.project_member_removed'), color: 'orange' },
    [NotificationType.PROJECT_UPDATED]: { label: t('notifications.types.project_updated'), color: 'volcano' },
    [NotificationType.FILE_UPLOADED]: { label: t('notifications.types.file_uploaded'), color: 'magenta' },
    [NotificationType.TASK_OVERDUE]: { label: t('notifications.types.task_overdue'), color: 'red' },
    [NotificationType.SYSTEM]: { label: t('notifications.types.system'), color: 'default' },
  }), [t]);

  const formatFullTime = useCallback((dateString: string): string => {
    const date = new Date(dateString);
    const locale = i18n.language?.startsWith('en') ? 'en-US' : 'vi-VN';
    return date.toLocaleString(locale, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }, [i18n.language]);

  const formatRelativeTime = useCallback((dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffSec = Math.max(0, Math.floor((now.getTime() - date.getTime()) / 1000));

    if (diffSec < 60) return t('notifications.time_just_now');
    if (diffSec < 3600) return t('notifications.time_minutes_ago', { minutes: Math.floor(diffSec / 60) });
    if (diffSec < 86400) return t('notifications.time_hours_ago', { hours: Math.floor(diffSec / 3600) });
    if (diffSec < 259200) return t('notifications.time_days_ago', { days: Math.floor(diffSec / 86400) });
    const locale = i18n.language?.startsWith('en') ? 'en-US' : 'vi-VN';
    return date.toLocaleDateString(locale, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  }, [t, i18n.language]);

  // Tabs for Admin
  const [activeTabKey, setActiveTabKey] = useState<'inbox' | 'history'>('inbox');
  const [broadcastModalOpen, setBroadcastModalOpen] = useState<boolean>(false);

  // Inbox State
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [total, setTotal] = useState<number>(0);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(10);
  const [readFilter, setReadFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [typeFilter, setTypeFilter] = useState<NotificationType | 'all'>('all');

  // Broadcast History State (Admin only)
  const [broadcastHistory, setBroadcastHistory] = useState<BroadcastHistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState<boolean>(false);
  const [historyTotal, setHistoryTotal] = useState<number>(0);
  const [historyPage, setHistoryPage] = useState<number>(1);
  const [historyLimit, setHistoryLimit] = useState<number>(10);

  // Load Inbox Notifications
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
      message.error(t('common.load_error'));
    } finally {
      setLoading(false);
    }
  }, [page, limit, readFilter, typeFilter, t]);

  // Load Broadcast History (Admin only)
  const fetchBroadcastHistory = useCallback(async () => {
    if (!isAdmin) return;
    setHistoryLoading(true);
    try {
      const res = await notificationService.getBroadcastHistory({
        page: historyPage,
        limit: historyLimit,
      });
      if (res.success && res.data) {
        setBroadcastHistory(res.data.items);
        setHistoryTotal(res.data.total);
      }
    } catch {
      // ignore
    } finally {
      setHistoryLoading(false);
    }
  }, [isAdmin, historyPage, historyLimit]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    if (isAdmin) {
      fetchBroadcastHistory();
    }
  }, [isAdmin, activeTabKey, fetchBroadcastHistory]);

  // Realtime new notification listener
  useEffect(() => {
    const handleNewNotification = (newNotif: NotificationItem) => {
      setUnreadCount((prev) => prev + 1);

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
      message.success(t('notifications.action_mark_read'));
    } catch {
      message.error(t('common.error_occurred'));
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
      message.success(t('notifications.mark_all_read'));
    } catch {
      message.error(t('common.error_occurred'));
    }
  };

  // Delete notification
  const handleDelete = async (id: number) => {
    try {
      await notificationService.deleteNotification(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      setTotal((prev) => Math.max(0, prev - 1));
      message.success(t('common.delete_success') || 'Đã xóa thông báo');
    } catch {
      message.error(t('common.error_occurred'));
    }
  };

  // Navigate to referenced resource
  const handleNavigate = async (item: NotificationItem) => {
    if (!item.isRead) {
      handleMarkAsRead(item);
    }

    if (
      item.type === NotificationType.DEADLINE_REQUEST ||
      item.type === NotificationType.DEADLINE_APPROVED ||
      item.type === NotificationType.DEADLINE_REJECTED ||
      item.referenceType === ReferenceType.EXTENSION
    ) {
      navigate('/extensions');
    } else if (item.type === NotificationType.FILE_UPLOADED && (item.projectId || item.referenceId)) {
      const pId = item.projectId || item.referenceId;
      navigate(`/projects/${pId}?tab=files`);
    } else if (item.referenceType === ReferenceType.PROJECT && item.referenceId) {
      navigate(`/projects/${item.referenceId}`);
    } else if (item.referenceType === ReferenceType.TASK && item.referenceId) {
      if (item.projectId) {
        navigate(`/projects/${item.projectId}?tab=tasks&taskId=${item.referenceId}`);
      } else {
        try {
          const res = await taskService.getTask(item.referenceId);
          if (res.data?.projectId) {
            navigate(`/projects/${res.data.projectId}?tab=tasks&taskId=${item.referenceId}`);
          } else {
            navigate(`/tasks?taskId=${item.referenceId}`);
          }
        } catch {
          navigate('/tasks');
        }
      }
    } else if (item.referenceType === ReferenceType.TASK) {
      navigate('/tasks');
    } else {
      navigate('/dashboard');
    }
  };

  // Broadcast History Table Columns
  const historyColumns: ColumnsType<BroadcastHistoryItem> = [
    {
      title: t('notifications.broadcast_modal.msg_title_label'),
      dataIndex: 'title',
      key: 'title',
      render: (title: string, record: BroadcastHistoryItem) => (
        <Space direction="vertical" size={2}>
          <Text strong style={{ color: '#0f172a' }}>
            {title}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('common.type') || 'Loại'}: {record.type} {record.referenceType ? `(${record.referenceType})` : ''}
          </Text>
          {record.referenceType === ReferenceType.PROJECT && record.referenceId && (
            <Button
              type="link"
              size="small"
              icon={<ArrowRightOutlined />}
              onClick={() => navigate(`/projects/${record.referenceId}`)}
              style={{ padding: 0, fontSize: 12, height: 'auto', textAlign: 'left' }}
            >
              {t('notifications.action_open_project')}
            </Button>
          )}
        </Space>
      ),
    },
    {
      title: t('notifications.broadcast_modal.msg_content_label'),
      dataIndex: 'content',
      key: 'content',
      render: (content: string) => (
        <Paragraph
          ellipsis={{ rows: 2, tooltip: content }}
          style={{ margin: 0, fontSize: 13, color: '#475569', maxWidth: 360 }}
        >
          {content}
        </Paragraph>
      ),
    },
    {
      title: t('notifications.broadcast_modal.scope_label'),
      dataIndex: 'recipientsCount',
      key: 'recipientsCount',
      width: 140,
      render: (count: number) => (
        <Tag color="blue" style={{ borderRadius: 4, fontWeight: 500 }}>
          {t('notifications.recipients_count', { count: count || 1 })}
        </Tag>
      ),
    },
    {
      title: t('common.author') || 'Người phát',
      dataIndex: 'sender',
      key: 'sender',
      width: 220,
      render: (_: any, record: BroadcastHistoryItem) => (
        <UserAvatar
          fullName={record.sender?.fullName || t('notifications.history_sender_default')}
          avatarUrl={record.sender?.avatarUrl}
          subtitle={record.sender?.email}
          size="small"
        />
      ),
    },
    {
      title: t('common.created_at') || 'Thời gian phát',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 170,
      render: (d: string) => (
        <Tooltip title={formatFullTime(d)}>
          <Text style={{ fontSize: 13, color: '#334155' }}>
            {formatRelativeTime(d)}
          </Text>
        </Tooltip>
      ),
    },
  ];

  return (
    <div style={{ maxWidth: 1040, margin: '0 auto' }}>
      {/* 1. Page Header */}
      <PageHeader
        title={t('notifications.title')}
        description={
          isAdmin
            ? t('notifications.admin_desc')
            : t('notifications.member_desc')
        }
        breadcrumbs={[
          { title: t('nav.dashboard'), href: '/dashboard' },
          { title: t('notifications.title') },
        ]}
        extra={
          <Space size={10} wrap>
            {isAdmin && (
              <Button
                type="primary"
                icon={<SendOutlined />}
                onClick={() => setBroadcastModalOpen(true)}
                style={{ borderRadius: 8 }}
              >
                {t('notifications.create_broadcast_btn')}
              </Button>
            )}
            <Button
              icon={<CheckOutlined />}
              onClick={handleMarkAllAsRead}
              disabled={unreadCount === 0}
              style={{ borderRadius: 8 }}
            >
              {t('notifications.mark_all_read')}
            </Button>
          </Space>
        }
      />

      {/* 2. Admin Tabs Switcher (Inbox vs Outbox History) */}
      {isAdmin && (
        <div style={{ marginBottom: 16 }}>
          <Tabs
            activeKey={activeTabKey}
            onChange={(key) => setActiveTabKey(key as 'inbox' | 'history')}
            items={[
              {
                key: 'inbox',
                label: (
                  <Space size={6}>
                    <InboxOutlined />
                    <span>{t('notifications.inbox_tab_count', { count: total })}</span>
                  </Space>
                ),
              },
              {
                key: 'history',
                label: (
                  <Space size={6}>
                    <HistoryOutlined />
                    <span>{t('notifications.history_tab_count', { count: historyTotal })}</span>
                  </Space>
                ),
              },
            ]}
          />
        </div>
      )}

      {/* 3. Tab: Inbox Notifications */}
      {activeTabKey === 'inbox' && (
        <>
          {/* Filter Toolbar */}
          <Card
            size="small"
            style={{
              marginBottom: 16,
              borderRadius: 8,
              borderColor: '#e2e8f0',
            }}
            styles={{ body: { padding: '12px 16px' } }}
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
                  { label: t('notifications.filter_all'), value: 'all' },
                  {
                    label: `${t('notifications.filter_unread')}${unreadCount > 0 ? ` (${unreadCount})` : ''}`,
                    value: 'unread',
                  },
                  { label: t('notifications.filter_read'), value: 'read' },
                ]}
              />

              {/* Type Filter */}
              <Space size={12} align="center">
                <Text type="secondary" style={{ fontSize: 13 }}>
                  {t('notifications.category_label')}
                </Text>
                <Select
                  value={typeFilter}
                  onChange={(val) => {
                    setTypeFilter(val);
                    setPage(1);
                  }}
                  style={{ width: 180 }}
                  options={[
                    { label: t('notifications.all_categories'), value: 'all' },
                    { label: t('notifications.types.deadline_request'), value: NotificationType.DEADLINE_REQUEST },
                    { label: t('notifications.types.deadline_approved'), value: NotificationType.DEADLINE_APPROVED },
                    { label: t('notifications.types.deadline_rejected'), value: NotificationType.DEADLINE_REJECTED },
                    { label: t('notifications.types.task_created'), value: NotificationType.TASK_CREATED },
                    { label: t('notifications.types.task_assigned'), value: NotificationType.TASK_ASSIGNED },
                    { label: t('notifications.types.task_updated'), value: NotificationType.TASK_UPDATED },
                    { label: t('notifications.types.task_status_changed'), value: NotificationType.TASK_STATUS_CHANGED },
                    { label: t('notifications.types.comment_added'), value: NotificationType.COMMENT_ADDED },
                    { label: t('notifications.types.project_updated'), value: NotificationType.PROJECT_UPDATED },
                    { label: t('notifications.types.project_member_added'), value: NotificationType.PROJECT_MEMBER_ADDED },
                    { label: t('notifications.types.task_overdue'), value: NotificationType.TASK_OVERDUE },
                    { label: t('notifications.types.system'), value: NotificationType.SYSTEM },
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
            styles={{ body: { padding: 0 } }}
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
                      ? t('notifications.empty_unread')
                      : t('notifications.empty_in_category')
                  }
                />
              </div>
            ) : (
              <div>
                {notifications.map((item, index) => {
                  const isEn = i18n.language?.startsWith('en');
                  const localized = localizeNotification(item, isEn);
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
                              {localized.title}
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
                          {localized.content}
                        </Paragraph>

                        {/* Actions Row */}
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 12,
                          }}
                        >
                          {item.type === NotificationType.DEADLINE_REQUEST && (
                            <Button
                              type="link"
                              size="small"
                              icon={<ArrowRightOutlined />}
                              onClick={() => handleNavigate(item)}
                              style={{ padding: 0, fontSize: 12, fontWeight: 500 }}
                            >
                              {t('notifications.action_view_and_approve')}
                            </Button>
                          )}

                          {item.referenceType &&
                            item.referenceType !== ReferenceType.SYSTEM &&
                            item.type !== NotificationType.DEADLINE_REQUEST && (
                              <Button
                                type="link"
                                size="small"
                                icon={<ArrowRightOutlined />}
                                onClick={() => handleNavigate(item)}
                                style={{ padding: 0, fontSize: 12 }}
                              >
                                {item.referenceType === ReferenceType.PROJECT
                                  ? t('notifications.action_open_project')
                                  : t('notifications.action_view_task')}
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
                              {t('notifications.action_mark_read')}
                            </Button>
                          )}

                          <Popconfirm
                            title={t('notifications.confirm_delete_title')}
                            description={t('notifications.confirm_delete_desc')}
                            okText={t('common.delete')}
                            cancelText={t('common.cancel')}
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
                              {t('common.delete')}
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
                  showTotal={(totalItems) => t('notifications.total_notifications', { total: totalItems })}
                />
              </div>
            )}
          </Card>
        </>
      )}

      {/* 4. Tab: Broadcast History (Admin only) */}
      {isAdmin && activeTabKey === 'history' && (
        <Card
          title={t('notifications.history_title')}
          style={{
            borderRadius: 8,
            borderColor: '#e2e8f0',
            boxShadow: 'none',
          }}
          styles={{ body: { padding: '16px 20px' } }}
        >
          <Table
            columns={historyColumns}
            dataSource={broadcastHistory}
            rowKey="id"
            loading={historyLoading}
            pagination={{
              current: historyPage,
              pageSize: historyLimit,
              total: historyTotal,
              showSizeChanger: true,
              pageSizeOptions: ['10', '20', '50'],
              onChange: (newPage, newLimit) => {
                setHistoryPage(newPage);
                if (newLimit !== historyLimit) {
                  setHistoryLimit(newLimit);
                }
              },
              showTotal: (totalItems) => t('notifications.total_broadcasts', { total: totalItems }),
            }}
            locale={{
              emptyText: <Empty description={t('notifications.history_empty')} />,
            }}
          />
        </Card>
      )}

      {/* 5. Broadcast Modal for Admin */}
      {isAdmin && (
        <BroadcastModal
          open={broadcastModalOpen}
          onClose={() => setBroadcastModalOpen(false)}
          onSuccess={() => {
            fetchNotifications();
            fetchBroadcastHistory();
            message.success(t('common.load_error'));
          }}
        />
      )}
    </div>
  );
};

export default NotificationsPage;
