import React from 'react';
import { Tag, Badge } from 'antd';
import { TaskStatus } from '../../../types/task';

interface TaskStatusTagProps {
  status: TaskStatus | string;
  showBadge?: boolean;
}

interface StatusConfig {
  label: string;
  color: string;
  bg: string;
  border: string;
  badgeStatus: 'default' | 'processing' | 'success';
}

const statusConfigMap: Record<TaskStatus, StatusConfig> = {
  [TaskStatus.TODO]: {
    label: 'Cần làm',
    color: '#475569',
    bg: '#f1f5f9',
    border: '#cbd5e1',
    badgeStatus: 'default',
  },
  [TaskStatus.IN_PROGRESS]: {
    label: 'Đang làm',
    color: '#2563eb',
    bg: '#eff6ff',
    border: '#bfdbfe',
    badgeStatus: 'processing',
  },
  [TaskStatus.DONE]: {
    label: 'Hoàn thành',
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
  const config =
    statusConfigMap[status as TaskStatus] || {
      label: status,
      color: '#475569',
      bg: '#f8fafc',
      border: '#e2e8f0',
      badgeStatus: 'default' as const,
    };

  return (
    <Tag
      style={{
        borderRadius: 12,
        padding: '2px 9px',
        fontSize: 12,
        fontWeight: 500,
        border: '1px solid',
        borderColor: config.border,
        backgroundColor: config.bg,
        color: config.color,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        margin: 0,
      }}
    >
      {showBadge && (
        <Badge status={config.badgeStatus} style={{ verticalAlign: 'middle' }} />
      )}
      <span>{config.label}</span>
    </Tag>
  );
};
