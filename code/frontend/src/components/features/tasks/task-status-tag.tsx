import React from 'react';
import { Tag, Badge } from 'antd';
import { useTranslation } from 'react-i18next';
import { TaskStatus } from '../../../types/task';

interface TaskStatusTagProps {
  status: TaskStatus | string;
  showBadge?: boolean;
}

interface StatusConfig {
  key: string;
  color: string;
  bg: string;
  border: string;
  badgeStatus: 'default' | 'processing' | 'success';
}

const statusConfigMap: Record<TaskStatus, StatusConfig> = {
  [TaskStatus.TODO]: {
    key: 'common.status.todo',
    color: '#475569',
    bg: '#f1f5f9',
    border: '#cbd5e1',
    badgeStatus: 'default',
  },
  [TaskStatus.IN_PROGRESS]: {
    key: 'common.status.in_progress',
    color: '#2563eb',
    bg: '#eff6ff',
    border: '#bfdbfe',
    badgeStatus: 'processing',
  },
  [TaskStatus.DONE]: {
    key: 'common.status.done',
    color: '#16a34a',
    bg: '#f0fdf4',
    border: '#bbf7d0',
    badgeStatus: 'success',
  },
};

export const TaskStatusTag: React.FC<TaskStatusTagProps> = ({
  status,
  showBadge = true,
}) => {
  const { t } = useTranslation();
  const config = statusConfigMap[status as TaskStatus];

  const label = config ? t(config.key) : status;
  const color = config ? config.color : '#475569';
  const bg = config ? config.bg : '#f8fafc';
  const border = config ? config.border : '#e2e8f0';
  const badgeStatus = config ? config.badgeStatus : 'default';

  return (
    <Tag
      style={{
        borderRadius: 12,
        padding: '2px 9px',
        fontSize: 12,
        fontWeight: 500,
        border: '1px solid',
        borderColor: border,
        backgroundColor: bg,
        color: color,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        margin: 0,
      }}
    >
      {showBadge && (
        <Badge status={badgeStatus} style={{ verticalAlign: 'middle' }} />
      )}
      <span>{label}</span>
    </Tag>
  );
};
