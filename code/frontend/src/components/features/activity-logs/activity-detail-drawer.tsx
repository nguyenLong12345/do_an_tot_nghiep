import React from 'react';
import {
  Drawer,
  Descriptions,
  Tag,
  Typography,
  Space,
  Button,
  Divider,
} from 'antd';
import {
  FolderOutlined,
  ArrowRightOutlined,
  FieldTimeOutlined,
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

const { Text, Paragraph } = Typography;

interface ActivityDetailDrawerProps {
  open: boolean;
  log: ActivityLogItem | null;
  onClose: () => void;
}

const actionColorMap: Record<string, string> = {
  [ActivityAction.CREATE]: 'green',
  [ActivityAction.UPDATE]: 'blue',
  [ActivityAction.DELETE]: 'red',
  [ActivityAction.STATUS_CHANGE]: 'purple',
  [ActivityAction.ASSIGN]: 'gold',
  [ActivityAction.APPROVE]: 'success',
  [ActivityAction.REJECT]: 'error',
  [ActivityAction.LOGIN]: 'cyan',
  [ActivityAction.LOCK]: 'error',
  [ActivityAction.UNLOCK]: 'green',
  [ActivityAction.BROADCAST]: 'purple',
};

export const ActivityDetailDrawer: React.FC<ActivityDetailDrawerProps> = ({
  open,
  log,
  onClose,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  if (!log) return null;

  const actionKeyMap: Record<string, string> = {
    [ActivityAction.CREATE]: t('activity.actions.create'),
    [ActivityAction.UPDATE]: t('activity.actions.update'),
    [ActivityAction.DELETE]: t('activity.actions.delete'),
    [ActivityAction.STATUS_CHANGE]: t('activity.actions.status_change'),
    [ActivityAction.ASSIGN]: t('activity.actions.assign'),
    [ActivityAction.APPROVE]: t('activity.actions.approve'),
    [ActivityAction.REJECT]: t('activity.actions.reject'),
    [ActivityAction.LOGIN]: t('activity.actions.login'),
    [ActivityAction.LOCK]: t('activity.actions.lock'),
    [ActivityAction.UNLOCK]: t('activity.actions.unlock'),
    [ActivityAction.BROADCAST]: t('activity.actions.broadcast'),
  };

  const entityKeyMap: Record<string, string> = {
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

  const actionLabel = actionKeyMap[log.action] || log.action;
  const actionColor = actionColorMap[log.action] || 'default';
  const entityLabel = entityKeyMap[log.entityType] || log.entityType;

  return (
    <Drawer
      title={t('activity.drawer.title')}
      placement="right"
      width={480}
      open={open}
      onClose={onClose}
      styles={{
        body: { padding: '20px 24px' },
      }}
    >
      {/* 1. Người thực hiện */}
      <div style={{ marginBottom: 20 }}>
        <Text strong style={{ fontSize: 13, color: '#64748b', display: 'block', marginBottom: 10 }}>
          {t('activity.drawer.section_actor')}
        </Text>
        <div
          style={{
            padding: 12,
            backgroundColor: '#f8fafc',
            borderRadius: 8,
            border: '1px solid #e2e8f0',
          }}
        >
          <UserAvatar
            fullName={log.user?.fullName || t('activity.drawer.actor_system')}
            avatarUrl={log.user?.avatarUrl}
            subtitle={log.user?.email || t('activity.drawer.actor_auto_desc')}
            role={log.user?.role as UserRole | undefined}
            size="default"
            showName={true}
          />
        </div>
      </div>

      <Divider style={{ margin: '16px 0' }} />

      {/* 2. Thông tin đối tượng & Thao tác */}
      <Descriptions
        title={
          <Text strong style={{ fontSize: 13, color: '#64748b' }}>
            {t('activity.drawer.section_info')}
          </Text>
        }
        column={1}
        size="small"
        bordered
      >
        <Descriptions.Item label={t('activity.drawer.col_action')}>
          <Tag color={actionColor} style={{ fontWeight: 600, borderRadius: 4 }}>
            {actionLabel}
          </Tag>
        </Descriptions.Item>

        <Descriptions.Item label={t('activity.drawer.col_entity_type')}>
          <Tag style={{ borderRadius: 4, backgroundColor: '#f1f5f9', color: '#334155' }}>
            {entityLabel}
          </Tag>
        </Descriptions.Item>

        <Descriptions.Item label={t('activity.drawer.col_entity_id')}>
          <Text code>#{log.entityId}</Text>
        </Descriptions.Item>

        <Descriptions.Item label={t('activity.drawer.col_project')}>
          {log.project ? (
            <Space size={6}>
              <FolderOutlined style={{ color: '#2563eb' }} />
              <Text
                strong
                style={{ color: '#2563eb', cursor: 'pointer' }}
                onClick={() => {
                  onClose();
                  navigate(`/projects/${log.project?.id}`);
                }}
              >
                {log.project.name}
              </Text>
            </Space>
          ) : (
            <Text type="secondary">{t('activity.drawer.system_wide')}</Text>
          )}
        </Descriptions.Item>

        <Descriptions.Item label={t('activity.drawer.col_exact_time')}>
          <Space size={6}>
            <FieldTimeOutlined style={{ color: '#64748b' }} />
            <Text style={{ fontSize: 13, color: '#0f172a' }}>
              {dayjs(log.createdAt).format('DD/MM/YYYY HH:mm:ss')}
            </Text>
          </Space>
        </Descriptions.Item>
      </Descriptions>

      <Divider style={{ margin: '16px 0' }} />

      {/* 3. Nội dung diễn giải chi tiết */}
      <div>
        <Text strong style={{ fontSize: 13, color: '#64748b', display: 'block', marginBottom: 8 }}>
          {t('activity.drawer.section_diff')}
        </Text>
        <div
          style={{
            padding: 14,
            backgroundColor: '#ffffff',
            borderRadius: 8,
            border: '1px solid #e2e8f0',
            lineHeight: 1.6,
          }}
        >
          <Paragraph style={{ margin: 0, fontSize: 13, color: '#1e293b' }}>
            {log.details || t('activity.drawer.no_details')}
          </Paragraph>
        </div>
      </div>

      {/* 4. Phím tắt điều hướng nhanh */}
      <div style={{ marginTop: 24, textAlign: 'right' }}>
        {log.entityType === ActivityEntityType.TASK && log.entityId && (
          <Button
            type="primary"
            icon={<ArrowRightOutlined />}
            onClick={() => {
              onClose();
              navigate(`/tasks?taskId=${log.entityId}`);
            }}
          >
            {t('activity.drawer.btn_open_task')}
          </Button>
        )}

        {log.entityType === ActivityEntityType.PROJECT && log.projectId && (
          <Button
            type="primary"
            icon={<ArrowRightOutlined />}
            onClick={() => {
              onClose();
              navigate(`/projects/${log.projectId}`);
            }}
          >
            {t('activity.drawer.btn_open_project')}
          </Button>
        )}
      </div>
    </Drawer>
  );
};

export default ActivityDetailDrawer;
