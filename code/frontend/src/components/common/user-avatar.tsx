import React from 'react';
import { Avatar, Space, Typography } from 'antd';
import { UserOutlined } from '@ant-design/icons';
import { UserRole } from '../../types/auth';
import { getAvatarUrl } from '../../utils/avatar';

const { Text } = Typography;

interface UserAvatarProps {
  fullName: string;
  avatarUrl?: string;
  subtitle?: string;
  role?: UserRole;
  size?: 'small' | 'default' | 'large' | number;
  showName?: boolean;
}

const roleBgMap: Record<UserRole, string> = {
  [UserRole.ADMIN]: '#ef4444',
  [UserRole.PM]: '#1677ff',
  [UserRole.MEMBER]: '#10b981',
};

export const UserAvatar: React.FC<UserAvatarProps> = ({
  fullName,
  avatarUrl,
  subtitle,
  role,
  size = 'default',
  showName = true,
}) => {
  const getInitials = (name: string) => {
    if (!name) return 'U';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  };

  const resolvedAvatarUrl = getAvatarUrl(avatarUrl);

  const avatarNode = (
    <Avatar
      src={resolvedAvatarUrl}
      icon={!resolvedAvatarUrl && !fullName ? <UserOutlined /> : undefined}
      size={size}
      style={{
        backgroundColor: role ? roleBgMap[role] : '#64748b',
        color: '#ffffff',
        fontWeight: 600,
        flexShrink: 0,
      }}
    >
      {!resolvedAvatarUrl && getInitials(fullName)}
    </Avatar>
  );

  if (!showName) {
    return avatarNode;
  }

  return (
    <Space size={10} style={{ minWidth: 0 }}>
      {avatarNode}
      <div style={{ minWidth: 0, lineHeight: 1.25 }}>
        <Text
          strong
          style={{
            display: 'block',
            fontSize: 13,
            color: '#0f172a',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {fullName}
        </Text>
        {subtitle && (
          <Text
            type="secondary"
            style={{
              fontSize: 12,
              color: '#64748b',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              display: 'block',
            }}
          >
            {subtitle}
          </Text>
        )}
      </div>
    </Space>
  );
};
