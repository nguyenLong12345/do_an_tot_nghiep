import React, { useState, useEffect, useCallback } from 'react';
import {
  Space,
  Typography,
  Select,
  Timeline,
  Tag,
  Pagination,
  Spin,
  Empty,
  Card,
} from 'antd';
import {
  PlusCircleOutlined,
  EditOutlined,
  DeleteOutlined,
  SwapOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  UserOutlined,
  LoginOutlined,
  LockOutlined,
  UnlockOutlined,
  NotificationOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { activityLogService } from '../../../services/activity-log.service';
import {
  ActivityAction,
  ActivityEntityType,
  type ActivityLogItem,
} from '../../../types/activity-log';
import { UserRole } from '../../../types/auth';
import { UserAvatar } from '../../common/user-avatar';

const { Text } = Typography;

interface ProjectActivityTabProps {
  projectId: number;
}

const PAGE_SIZE = 15;

export const ProjectActivityTab: React.FC<ProjectActivityTabProps> = ({
  projectId,
}) => {
  const { t } = useTranslation();
  const [logs, setLogs] = useState<ActivityLogItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [actionFilter, setActionFilter] = useState<ActivityAction | undefined>(
    undefined,
  );
  const [entityFilter, setEntityFilter] = useState<
    ActivityEntityType | undefined
  >(undefined);

  const actionTagConfig: Record<
    ActivityAction,
    { color: string; label: string; icon: React.ReactNode }
  > = {
    [ActivityAction.CREATE]: {
      color: 'success',
      label: t('activity.actions.create'),
      icon: <PlusCircleOutlined />,
    },
    [ActivityAction.UPDATE]: {
      color: 'processing',
      label: t('activity.actions.update'),
      icon: <EditOutlined />,
    },
    [ActivityAction.STATUS_CHANGE]: {
      color: 'purple',
      label: t('activity.actions.status_change'),
      icon: <SwapOutlined />,
    },
    [ActivityAction.DELETE]: {
      color: 'error',
      label: t('activity.actions.delete'),
      icon: <DeleteOutlined />,
    },
    [ActivityAction.APPROVE]: {
      color: 'cyan',
      label: t('activity.actions.approve'),
      icon: <CheckCircleOutlined />,
    },
    [ActivityAction.REJECT]: {
      color: 'magenta',
      label: t('activity.actions.reject'),
      icon: <CloseCircleOutlined />,
    },
    [ActivityAction.ASSIGN]: {
      color: 'gold',
      label: t('activity.actions.assign'),
      icon: <UserOutlined />,
    },
    [ActivityAction.LOGIN]: {
      color: 'cyan',
      label: t('activity.actions.login'),
      icon: <LoginOutlined />,
    },
    [ActivityAction.LOCK]: {
      color: 'error',
      label: t('activity.actions.lock'),
      icon: <LockOutlined />,
    },
    [ActivityAction.UNLOCK]: {
      color: 'success',
      label: t('activity.actions.unlock'),
      icon: <UnlockOutlined />,
    },
    [ActivityAction.BROADCAST]: {
      color: 'purple',
      label: t('activity.actions.broadcast'),
      icon: <NotificationOutlined />,
    },
  };

  const entityTypeLabel: Record<ActivityEntityType, string> = {
    [ActivityEntityType.PROJECT]: t('activity.entities.project'),
    [ActivityEntityType.TASK]: t('activity.entities.task'),
    [ActivityEntityType.EXTENSION]: t('activity.entities.deadline_extension'),
    [ActivityEntityType.MEMBER]: t('projects.tabs.members'),
    [ActivityEntityType.COMMENT]: t('activity.entities.comment'),
    [ActivityEntityType.ROADMAP]: t('activity.entities.roadmap'),
    [ActivityEntityType.MILESTONE]: t('activity.entities.milestone'),
    [ActivityEntityType.USER]: t('activity.entities.user'),
    [ActivityEntityType.FILE]: t('activity.entities.project_file'),
    [ActivityEntityType.SYSTEM]: 'System',
    [ActivityEntityType.AUTH]: 'Auth',
  };

  const fetchLogs = useCallback(
    async (targetPage = 1) => {
      setLoading(true);
      try {
        const res = await activityLogService.getProjectActivityLogs(projectId, {
          page: targetPage,
          limit: PAGE_SIZE,
          action: actionFilter,
          entityType: entityFilter,
        });

        if (res.success && res.data) {
          setLogs(res.data.items);
          setTotal(res.data.total);
          setPage(res.data.page);
        }
      } catch {
        // Im lặng khi tải thất bại
      } finally {
        setLoading(false);
      }
    },
    [projectId, actionFilter, entityFilter],
  );

  useEffect(() => {
    fetchLogs(1);
  }, [fetchLogs]);

  const handlePageChange = (newPage: number) => {
    fetchLogs(newPage);
  };

  const timelineItems = logs.map((log) => {
    const actionConfig = actionTagConfig[log.action] || {
      color: 'default',
      label: log.action,
      icon: null,
    };
    const entityLabel = entityTypeLabel[log.entityType] || log.entityType;

    return {
      dot: actionConfig.icon,
      color:
        actionConfig.color === 'processing'
          ? 'blue'
          : actionConfig.color === 'success'
            ? 'green'
            : actionConfig.color === 'error'
              ? 'red'
              : 'gray',
      children: (
        <div style={{ paddingBottom: 16 }}>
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
            <Space size={8} align="center">
              <UserAvatar
                fullName={log.user?.fullName || 'User'}
                avatarUrl={log.user?.avatarUrl}
                role={log.user?.role as UserRole | undefined}
                size={24}
                showName={false}
              />
              <Text strong style={{ fontSize: 13, color: '#0f172a' }}>
                {log.user?.fullName || 'System'}
              </Text>
              <Tag color={actionConfig.color} style={{ margin: 0 }}>
                {actionConfig.label}
              </Tag>
              <Tag
                style={{
                  margin: 0,
                  backgroundColor: '#f1f5f9',
                  borderColor: '#e2e8f0',
                  color: '#475569',
                }}
              >
                {entityLabel}
              </Tag>
            </Space>

            <Text type="secondary" style={{ fontSize: 12 }}>
              {dayjs(log.createdAt).format('DD/MM/YYYY HH:mm:ss')}
            </Text>
          </div>

          {log.details && (
            <div
              style={{
                background: '#f8fafc',
                padding: '8px 12px',
                borderRadius: 6,
                border: '1px solid #f1f5f9',
                fontSize: 13,
                color: '#334155',
                lineHeight: 1.5,
              }}
            >
              {log.details}
            </div>
          )}
        </div>
      ),
    };
  });

  return (
    <div style={{ marginTop: 8 }}>
      {/* Header & Filter Bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 20,
        }}
      >
        <div>
          <Text strong style={{ fontSize: 15, color: '#0f172a', display: 'block' }}>
            {t('activity.title')} (Audit Trail)
          </Text>
          <Text type="secondary" style={{ fontSize: 13 }}>
            {t('activity.description')}
          </Text>
        </div>

        <Space size={10} wrap>
          <Select
            placeholder={t('activity.filter_action')}
            allowClear
            value={actionFilter}
            onChange={(val) => setActionFilter(val)}
            style={{ width: 160 }}
          >
            <Select.Option value={ActivityAction.CREATE}>{t('activity.actions.create')}</Select.Option>
            <Select.Option value={ActivityAction.UPDATE}>{t('activity.actions.update')}</Select.Option>
            <Select.Option value={ActivityAction.STATUS_CHANGE}>{t('activity.actions.status_change')}</Select.Option>
            <Select.Option value={ActivityAction.DELETE}>{t('activity.actions.delete')}</Select.Option>
            <Select.Option value={ActivityAction.APPROVE}>{t('activity.actions.approve')}</Select.Option>
            <Select.Option value={ActivityAction.REJECT}>{t('activity.actions.reject')}</Select.Option>
          </Select>

          <Select
            placeholder={t('activity.filter_entity')}
            allowClear
            value={entityFilter}
            onChange={(val) => setEntityFilter(val)}
            style={{ width: 170 }}
          >
            <Select.Option value={ActivityEntityType.TASK}>{t('activity.entities.task')}</Select.Option>
            <Select.Option value={ActivityEntityType.FILE}>{t('activity.entities.project_file')}</Select.Option>
            <Select.Option value={ActivityEntityType.MEMBER}>{t('projects.tabs.members')}</Select.Option>
            <Select.Option value={ActivityEntityType.ROADMAP}>{t('activity.entities.roadmap')}</Select.Option>
            <Select.Option value={ActivityEntityType.MILESTONE}>{t('activity.entities.milestone')}</Select.Option>
            <Select.Option value={ActivityEntityType.EXTENSION}>{t('activity.entities.deadline_extension')}</Select.Option>
            <Select.Option value={ActivityEntityType.COMMENT}>{t('activity.entities.comment')}</Select.Option>
          </Select>
        </Space>
      </div>

      {/* Timeline View */}
      {loading ? (
        <div style={{ padding: '48px 0', textAlign: 'center' }}>
          <Spin />
        </div>
      ) : logs.length === 0 ? (
        <Card bordered={false} style={{ background: '#f8fafc', borderRadius: 8, textAlign: 'center' }}>
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={t('activity.empty_desc')}
          />
        </Card>
      ) : (
        <div style={{ background: '#ffffff', borderRadius: 8, padding: '20px 24px', border: '1px solid #e2e8f0' }}>
          <Timeline items={timelineItems} />

          {total > PAGE_SIZE && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
              <Pagination
                current={page}
                pageSize={PAGE_SIZE}
                total={total}
                onChange={handlePageChange}
                showTotal={(totalItems) => t('reports.task_summary_table.total_tasks', { total: totalItems, defaultValue: `Tổng cộng ${totalItems} hoạt động` })}
                showSizeChanger={false}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
