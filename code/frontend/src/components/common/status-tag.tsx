import React from 'react';
import { Tag, Badge } from 'antd';
import { UserStatus } from '../../types/auth';

interface StatusTagProps {
  status: UserStatus | string;
  text?: string;
}

export const StatusTag: React.FC<StatusTagProps> = ({ status, text }) => {
  const isUserActive = status === UserStatus.ACTIVE;
  const displayText =
    text || (isUserActive ? 'Hoạt động' : 'Đã khóa');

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
