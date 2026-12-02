import React from 'react';
import { Tag, Badge } from 'antd';
import { useTranslation } from 'react-i18next';
import { ProjectStatus } from '../../../types/project';

interface ProjectStatusTagProps {
  status: ProjectStatus | string;
  showBadge?: boolean;
}

interface StatusConfig {
  key: string;
  color: string;
  bg: string;
  borderColor: string;
  badgeStatus: 'default' | 'processing' | 'success' | 'warning' | 'error';
}

const statusConfigMap: Record<ProjectStatus, StatusConfig> = {
  [ProjectStatus.PLANNING]: {
    key: 'common.status.planning',
    color: '#0284c7',
    bg: '#f0f9ff',
    borderColor: '#bae6fd',
    badgeStatus: 'processing',
  },
  [ProjectStatus.IN_PROGRESS]: {
    key: 'common.status.in_progress',
    color: '#2563eb',
    bg: '#eff6ff',
    borderColor: '#bfdbfe',
    badgeStatus: 'processing',
  },
  [ProjectStatus.COMPLETED]: {
    key: 'common.status.completed',
    color: '#16a34a',
    bg: '#f0fdf4',
    borderColor: '#bbf7d0',
    badgeStatus: 'success',
  },
  [ProjectStatus.ON_HOLD]: {
    key: 'common.status.on_hold',
    color: '#d97706',
    bg: '#fffbeb',
    borderColor: '#fde68a',
    badgeStatus: 'warning',
  },
  [ProjectStatus.CANCELLED]: {
    key: 'common.status.cancelled',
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
  const { t } = useTranslation();
  const config = statusConfigMap[status as ProjectStatus];

  const label = config ? t(config.key) : status;
  const color = config ? config.color : '#475569';
  const bg = config ? config.bg : '#f8fafc';
  const borderColor = config ? config.borderColor : '#e2e8f0';
  const badgeStatus = config ? config.badgeStatus : 'default';

  return (
    <Tag
      style={{
        borderRadius: 12,
        padding: '2px 10px',
        fontSize: 12,
        fontWeight: 500,
        border: '1px solid',
        borderColor: borderColor,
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
