import React from 'react';
import { Typography, Space, Tag } from 'antd';
import { useTranslation } from 'react-i18next';
import { UserRole } from '../../../types/auth';

const { Title, Text } = Typography;

interface DashboardHeaderProps {
  userName?: string;
  role: UserRole;
  extra?: React.ReactNode;
}

const roleTagColor: Record<UserRole, string> = {
  [UserRole.ADMIN]: 'red',
  [UserRole.PM]: 'blue',
  [UserRole.MEMBER]: 'green',
};

export const DashboardHeader: React.FC<DashboardHeaderProps> = ({
  userName = 'User',
  role,
  extra,
}) => {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');

  let title = t('dashboard.header.welcome_member', { name: userName });
  let subtitle = t('dashboard.header.member_desc');
  let tagLabel = t('common.roles.member');

  if (role === UserRole.ADMIN) {
    title = t('dashboard.header.welcome_admin', { name: userName });
    subtitle = t('dashboard.header.admin_desc');
    tagLabel = t('common.roles.admin');
  } else if (role === UserRole.PM) {
    title = t('dashboard.header.welcome_pm', { name: userName });
    subtitle = t('dashboard.header.pm_desc');
    tagLabel = t('common.roles.pm');
  }

  const currentDateStr = new Intl.DateTimeFormat(isEn ? 'en-US' : 'vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date());

  const formattedDate =
    currentDateStr.charAt(0).toUpperCase() + currentDateStr.slice(1);

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        flexWrap: 'wrap',
        gap: 16,
        marginBottom: 24,
      }}
    >
      <div>
        <Space orientation="horizontal" size={8} align="center">
          <Title
            level={3}
            style={{
              margin: 0,
              color: '#0f172a',
              fontWeight: 700,
              letterSpacing: '-0.02em',
            }}
          >
            {title}
          </Title>
          <Tag
            color={roleTagColor[role] || 'default'}
            style={{
              borderRadius: 6,
              fontSize: 11,
              fontWeight: 600,
              border: 'none',
              padding: '1px 8px',
            }}
          >
            {tagLabel}
          </Tag>
        </Space>
        <div style={{ marginTop: 4 }}>
          <Text type="secondary" style={{ fontSize: 14, color: '#64748b' }}>
            {subtitle} • {formattedDate}
          </Text>
        </div>
      </div>

      {extra && <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>{extra}</div>}
    </div>
  );
};

