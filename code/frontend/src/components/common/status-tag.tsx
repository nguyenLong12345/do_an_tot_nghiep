import React from 'react';
import { Tag, Badge } from 'antd';
import { useTranslation } from 'react-i18next';
import { UserStatus } from '../../types/auth';

interface StatusTagProps {
  status: UserStatus | string;
  text?: string;
}

export const StatusTag: React.FC<StatusTagProps> = ({ status, text }) => {
  const { t } = useTranslation();
  const isUserActive = status === UserStatus.ACTIVE;
  const displayText =
    text || (isUserActive ? t('common.status.active') : t('common.status.inactive'));

  return (
    <Tag
      style={{
        borderRadius: 12,
        padding: '1px 10px',
        fontSize: 12,
        fontWeight: 500,
        border: '1px solid',
        borderColor: isUserActive ? '#bbf7d0' : '#fecaca',
        backgroundColor: isUserActive ? '#f0fdf4' : '#fef2f2',
        color: isUserActive ? '#15803d' : '#b91c1c',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
      }}
    >
      <Badge
        status={isUserActive ? 'success' : 'error'}
        style={{ verticalAlign: 'middle' }}
      />
      <span>{displayText}</span>
    </Tag>
  );
};
