import React from 'react';
import { Tag, Badge } from 'antd';
import { ProjectStatus } from '../../../types/project';

interface ProjectStatusTagProps {
  status: ProjectStatus | string;
  showBadge?: boolean;
}

interface StatusConfig {
  label: string;
  color: string;
  bg: string;
  borderColor: string;
  badgeStatus: 'default' | 'processing' | 'success' | 'warning' | 'error';
}

const statusConfigMap: Record<ProjectStatus, StatusConfig> = {
  [ProjectStatus.PLANNING]: {
    label: 'Lập kế hoạch',
    color: '#0284c7',
    bg: '#f0f9ff',
    borderColor: '#bae6fd',
    badgeStatus: 'processing',
  },
  [ProjectStatus.IN_PROGRESS]: {
    label: 'Đang thực hiện',
    color: '#2563eb',
    bg: '#eff6ff',
    borderColor: '#bfdbfe',
    badgeStatus: 'processing',
  },
  [ProjectStatus.COMPLETED]: {
    label: 'Hoàn thành',
    color: '#16a34a',
    bg: '#f0fdf4',
    borderColor: '#bbf7d0',
    badgeStatus: 'success',
  },
  [ProjectStatus.ON_HOLD]: {
    label: 'Tạm dừng',
    color: '#d97706',
    bg: '#fffbeb',
    borderColor: '#fde68a',
    badgeStatus: 'warning',
  },
  [ProjectStatus.CANCELLED]: {
    label: 'Đã hủy',
    color: '#dc2626',
    bg: '#fef2f2',
    borderColor: '#fecaca',
    badgeStatus: 'error',
  },
};

export const ProjectStatusTag: React.FC<ProjectStatusTagProps> = ({
  status,
  showBadge = true,
}) => {
  const config =
    statusConfigMap[status as ProjectStatus] || {
      label: status,
      color: '#475569',
      bg: '#f8fafc',
      borderColor: '#e2e8f0',
      badgeStatus: 'default' as const,
    };

  return (
    <Tag
      style={{
        borderRadius: 12,
        padding: '2px 10px',
        fontSize: 12,
        fontWeight: 500,
        border: '1px solid',
        borderColor: config.borderColor,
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
