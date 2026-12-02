import React from 'react';
import { Typography, Tag, Space, Tooltip } from 'antd';
import {
  PlusCircleOutlined,
  EditOutlined,
  DeleteOutlined,
  SwapOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  UserOutlined,
  FolderOutlined,
  LoginOutlined,
  LockOutlined,
  UnlockOutlined,
  NotificationOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ActivityAction,
  ActivityEntityType,
  type ActivityLogItem,
} from '../../../types/activity-log';
import { UserRole } from '../../../types/auth';
import { UserAvatar } from '../../common/user-avatar';

const { Text } = Typography;

interface ActivityTimelineItemProps {
  log: ActivityLogItem;
  onClick: (log: ActivityLogItem) => void;
  isLast?: boolean;
}

export const ActivityTimelineItem: React.FC<ActivityTimelineItemProps> = ({
  log,
  onClick,
  isLast = false,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const actionConfigMap: Record<
    string,
    { label: string; color: string; icon: React.ReactNode }
  > = {
    [ActivityAction.CREATE]: {
      label: t('activity.actions.create'),
      color: '#16a34a',
      icon: <PlusCircleOutlined />,
    },
    [ActivityAction.UPDATE]: {
      label: t('activity.actions.update'),
      color: '#2563eb',
      icon: <EditOutlined />,
    },
    [ActivityAction.STATUS_CHANGE]: {
      label: t('activity.actions.status_change'),
      color: '#7c3aed',
      icon: <SwapOutlined />,
    },
    [ActivityAction.ASSIGN]: {
      label: t('activity.actions.assign'),
      color: '#d97706',
      icon: <UserOutlined />,
    },
    [ActivityAction.APPROVE]: {
      label: t('activity.actions.approve'),
      color: '#059669',
      icon: <CheckCircleOutlined />,
    },
    [ActivityAction.REJECT]: {
      label: t('activity.actions.reject'),
      color: '#dc2626',
      icon: <CloseCircleOutlined />,
    },
    [ActivityAction.DELETE]: {
      label: t('activity.actions.delete'),
      color: '#e11d48',
      icon: <DeleteOutlined />,
    },
    [ActivityAction.LOGIN]: {
      label: t('activity.actions.login'),
      color: '#0891b2',
      icon: <LoginOutlined />,
    },
    [ActivityAction.LOCK]: {
      label: t('activity.actions.lock'),
      color: '#dc2626',
      icon: <LockOutlined />,
    },
    [ActivityAction.UNLOCK]: {
      label: t('activity.actions.unlock'),
      color: '#16a34a',
      icon: <UnlockOutlined />,
    },
    [ActivityAction.BROADCAST]: {
      label: t('activity.actions.broadcast'),
      color: '#9333ea',
      icon: <NotificationOutlined />,
    },
  };

  const entityTypeLabels: Record<string, string> = {
    [ActivityEntityType.PROJECT]: t('activity.entities.project'),
    [ActivityEntityType.TASK]: t('activity.entities.task'),
    [ActivityEntityType.EXTENSION]: t('activity.entities.deadline_extension'),
    [ActivityEntityType.MEMBER]: t('activity.entities.member'),
    [ActivityEntityType.COMMENT]: t('activity.entities.comment'),
    [ActivityEntityType.ROADMAP]: t('activity.entities.roadmap'),
    [ActivityEntityType.MILESTONE]: t('activity.entities.milestone'),
    [ActivityEntityType.FILE]: t('activity.entities.project_file'),
    [ActivityEntityType.USER]: t('activity.entities.user'),
    [ActivityEntityType.SYSTEM]: t('activity.entities.system'),
    [ActivityEntityType.AUTH]: t('activity.entities.auth'),
  };

  const actionCfg = actionConfigMap[log.action] || {
    label: log.action,
    color: '#64748b',
    icon: null,
  };

  const entityLabel = entityTypeLabels[log.entityType] || log.entityType;

  // Trích xuất diff "từ X sang Y" hoặc "from X to Y" nếu có trong chuỗi details
  const renderParsedDetails = (details: string | null | undefined) => {
    if (!details) return null;

    const changeRegex = /(?:từ|from)\s+([\w\s\-:/]+)\s+(?:sang|to)\s+([\w\s\-:/]+)/i;
    const match = details.match(changeRegex);

    if (match) {
      const beforeVal = match[1].trim();
      const afterVal = match[2].trim();
      const prefix = details.split(/(?:từ|from)\s+/i)[0].trim();

      return (
        <div style={{ marginTop: 4 }}>
          {prefix && (
            <Text style={{ fontSize: 13, color: '#334155', marginRight: 6 }}>
              {prefix}
            </Text>
          )}
          <Space size={6} align="center">
            <span
              style={{
                fontSize: 12,
                backgroundColor: '#f1f5f9',
                color: '#64748b',
                padding: '1px 8px',
                borderRadius: 4,
                textDecoration: 'line-through',
              }}
            >
              {beforeVal}
            </span>
            <span style={{ color: '#94a3b8', fontSize: 12 }}>→</span>
            <span
              style={{
                fontSize: 12,
                backgroundColor: '#eff6ff',
                color: '#2563eb',
                fontWeight: 600,
                padding: '1px 8px',
                borderRadius: 4,
                border: '1px solid #bfdbfe',
              }}
            >
              {afterVal}
            </span>
          </Space>
        </div>
      );
    }

    return (
      <Text style={{ fontSize: 13, color: '#334155', display: 'block', marginTop: 2 }}>
        {details}
      </Text>
    );
  };

  return (
    <div
      style={{
        display: 'flex',
        position: 'relative',
        paddingBottom: isLast ? 8 : 20,
      }}
    >
      {/* 1. Trục kết nối Timeline (Connector Line) */}
      {!isLast && (
        <div
          style={{
            position: 'absolute',
            left: 17,
            top: 36,
            bottom: 0,
            width: 2,
            backgroundColor: '#e2e8f0',
          }}
        />
      )}

      {/* 2. Avatar Node */}
      <div
        style={{
          width: 36,
          height: 36,
          marginRight: 14,
          flexShrink: 0,
          position: 'relative',
          zIndex: 2,
        }}
      >
        <UserAvatar
          fullName={log.user?.fullName || t('activity.drawer.actor_system')}
          avatarUrl={log.user?.avatarUrl}
          role={log.user?.role as UserRole | undefined}
          size={36}
          showName={false}
        />
      </div>

      {/* 3. Nội dung hoạt động */}
      <div
        onClick={() => onClick(log)}
        style={{
          flex: 1,
          minWidth: 0,
          backgroundColor: '#ffffff',
          border: '1px solid #f1f5f9',
          borderRadius: 8,
          padding: '12px 16px',
          cursor: 'pointer',
          transition: 'all 0.15s ease-in-out',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = '#f8fafc';
          e.currentTarget.style.borderColor = '#cbd5e1';
          e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.05)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = '#ffffff';
          e.currentTarget.style.borderColor = '#f1f5f9';
          e.currentTarget.style.boxShadow = 'none';
        }}
      >
        {/* Top bar: Actor name, Action badge, Entity Tag, Time */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 8,
            marginBottom: 4,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Text strong style={{ fontSize: 13, color: '#0f172a' }}>
              {log.user?.fullName || t('activity.drawer.actor_system')}
            </Text>

            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 11,
                fontWeight: 600,
                color: actionCfg.color,
                backgroundColor: `${actionCfg.color}14`,
                padding: '2px 8px',
                borderRadius: 4,
              }}
            >
              {actionCfg.icon}
              {actionCfg.label}
            </span>

            <Tag
              style={{
                fontSize: 11,
                margin: 0,
                backgroundColor: '#f8fafc',
                color: '#475569',
                borderColor: '#e2e8f0',
                borderRadius: 4,
              }}
            >
              {entityLabel}
            </Tag>

            {log.project && (
              <span
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(`/projects/${log.project?.id}`);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 12,
                  color: '#2563eb',
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                <FolderOutlined style={{ fontSize: 11 }} />
                {log.project.name}
              </span>
            )}
          </div>

          {/* Time */}
          <Tooltip title={dayjs(log.createdAt).format('DD/MM/YYYY HH:mm:ss')}>
            <Text type="secondary" style={{ fontSize: 12, flexShrink: 0 }}>
              {dayjs(log.createdAt).format('HH:mm')}
            </Text>
          </Tooltip>
        </div>

        {/* Action Details / Diff */}
        {renderParsedDetails(log.details)}
      </div>
    </div>
  );
};

export default ActivityTimelineItem;
