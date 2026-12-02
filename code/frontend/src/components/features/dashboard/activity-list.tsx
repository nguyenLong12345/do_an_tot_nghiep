import React from 'react';
import { Card, Typography, Empty, Tag } from 'antd';
import { useTranslation } from 'react-i18next';
import type { DashboardActivity } from '../../../types/dashboard';
import type { UserRole } from '../../../types/auth';
import { UserAvatar } from '../../common/user-avatar';

const { Text } = Typography;

interface ActivityListProps {
  title?: string;
  activities: DashboardActivity[];
  loading?: boolean;
  emptyText?: string;
}

const formatRelativeTime = (dateStr: string, isEn: boolean): string => {
  try {
    const diffMs = Date.now() - new Date(dateStr).getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return isEn ? 'Just now' : 'Vừa xong';
    if (diffMins < 60) return isEn ? `${diffMins}m ago` : `${diffMins} phút trước`;
    if (diffHours < 24) return isEn ? `${diffHours}h ago` : `${diffHours} giờ trước`;
    if (diffDays === 1) return isEn ? 'Yesterday' : 'Hôm qua';
    if (diffDays < 7) return isEn ? `${diffDays}d ago` : `${diffDays} ngày trước`;

    return new Date(dateStr).toLocaleDateString(isEn ? 'en-US' : 'vi-VN');
  } catch {
    return dateStr;
  }
};

const getActionLabel = (
  action?: string | null,
  entityType?: string | null,
  isEn?: boolean,
): string => {
  const act = (action || '').toUpperCase();
  const eType = (entityType || '').toUpperCase();

  const entityMapVi: Record<string, string> = {
    PROJECT: 'dự án',
    TASK: 'công việc',
    USER: 'nhân sự',
    DOCUMENT: 'tài liệu',
    MILESTONE: 'cột mốc',
    DEADLINE_EXTENSION: 'yêu cầu gia hạn',
    EXTENSION: 'yêu cầu gia hạn',
    MEMBER: 'thành viên',
    COMMENT: 'bình luận',
    FILE: 'tệp tin',
    ROADMAP: 'lộ trình',
  };

  const entityMapEn: Record<string, string> = {
    PROJECT: 'project',
    TASK: 'task',
    USER: 'user',
    DOCUMENT: 'document',
    MILESTONE: 'milestone',
    DEADLINE_EXTENSION: 'deadline extension',
    EXTENSION: 'deadline extension',
    MEMBER: 'member',
    COMMENT: 'comment',
    FILE: 'file',
    ROADMAP: 'roadmap',
  };

  const target = isEn
    ? entityMapEn[eType] || (entityType ? entityType.toLowerCase() : 'item')
    : entityMapVi[eType] || (entityType ? entityType.toLowerCase() : 'đối tượng');

  if (isEn) {
    switch (act) {
      case 'CREATE':
      case 'CREATED':
        return `created ${target}`;
      case 'UPDATE':
      case 'UPDATED':
        return `updated ${target}`;
      case 'DELETE':
      case 'DELETED':
        return `deleted ${target}`;
      case 'COMPLETE':
      case 'COMPLETED':
        return `completed ${target}`;
      case 'ASSIGN':
      case 'ASSIGNED':
        return `assigned ${target}`;
      case 'STATUS_CHANGE':
        return `changed status of ${target}`;
      case 'APPROVE':
      case 'APPROVED':
        return `approved ${target}`;
      case 'REJECT':
      case 'REJECTED':
        return `rejected ${target}`;
      default:
        return `${action ? action.toLowerCase() : 'performed'} ${target}`;
    }
  }

  switch (act) {
    case 'CREATE':
    case 'CREATED':
      return `đã tạo ${target}`;
    case 'UPDATE':
    case 'UPDATED':
      return `đã cập nhật ${target}`;
    case 'DELETE':
    case 'DELETED':
      return `đã xóa ${target}`;
    case 'COMPLETE':
    case 'COMPLETED':
      return `đã hoàn thành ${target}`;
    case 'ASSIGN':
    case 'ASSIGNED':
      return `đã giao ${target}`;
    case 'STATUS_CHANGE':
      return `đã chuyển trạng thái ${target}`;
    case 'APPROVE':
    case 'APPROVED':
      return `đã phê duyệt ${target}`;
    case 'REJECT':
    case 'REJECTED':
      return `đã từ chối ${target}`;
    default:
      return `${action ? action.toLowerCase() : 'thao tác'} ${target}`;
  }
};

export const ActivityList: React.FC<ActivityListProps> = ({
  title,
  activities,
  emptyText,
}) => {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');
  const displayTitle = title || t('dashboard.widgets.recent_activity');
  const displayEmpty = emptyText || t('dashboard.widgets.no_activities');
  const list = Array.isArray(activities) ? activities : [];

  return (
    <Card
      title={
        <span style={{ fontSize: 15, fontWeight: 600, color: '#0f172a' }}>
          {displayTitle}
        </span>
      }
      style={{
        borderRadius: 10,
        border: '1px solid #e2e8f0',
        background: '#ffffff',
        boxShadow: 'none',
      }}
      styles={{ body: { padding: '12px 18px' } }}
    >
      {list.length === 0 ? (
        <div style={{ padding: '24px 0', textAlign: 'center' }}>
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={displayEmpty} />
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {list.map((act, idx) => {
            const isLast = idx === list.length - 1;
            const userName = act.user?.fullName || (isEn ? 'User' : 'Người dùng');
            return (
              <div
                key={act.id}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  padding: '10px 0',
                  borderBottom: isLast ? 'none' : '1px solid #f1f5f9',
                  gap: 10,
                }}
              >
                <UserAvatar
                  fullName={userName}
                  avatarUrl={act.user?.avatarUrl}
                  role={act.user?.role as UserRole}
                  size="small"
                  showName={false}
                />

                <div style={{ flex: 1, minWidth: 0, lineHeight: 1.4 }}>
                  <div style={{ fontSize: 13, color: '#0f172a' }}>
                    <Text strong style={{ color: '#0f172a', marginRight: 4 }}>
                      {userName}
                    </Text>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {getActionLabel(act.action, act.entityType, isEn)}
                    </Text>
                  </div>

                  {(act.entityName || act.details) && (
                    <Text
                      ellipsis
                      style={{
                        fontSize: 12,
                        color: '#2563eb',
                        fontWeight: 500,
                        display: 'block',
                        marginTop: 2,
                      }}
                    >
                      {act.entityName || act.details}
                    </Text>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                    <Text type="secondary" style={{ fontSize: 11, color: '#94a3b8' }}>
                      {formatRelativeTime(act.createdAt, isEn)}
                    </Text>
                    {(act.projectName || act.project?.name) && (
                      <Tag
                        style={{
                          margin: 0,
                          fontSize: 10,
                          borderRadius: 4,
                          padding: '0 4px',
                          border: 'none',
                          backgroundColor: '#f1f5f9',
                          color: '#475569',
                        }}
                      >
                        {act.projectName || act.project?.name}
                      </Tag>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
};
