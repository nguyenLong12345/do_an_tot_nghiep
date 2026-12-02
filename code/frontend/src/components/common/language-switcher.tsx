import React from 'react';
import { Dropdown, Button, Space, Typography } from 'antd';
import type { MenuProps } from 'antd';
import { GlobalOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { changeAppLanguage } from '../../i18n';
import type { LocaleKey } from '../../i18n/types';

const { Text } = Typography;

export interface LanguageSwitcherProps {
  size?: 'small' | 'middle';
  showLabel?: boolean;
  style?: React.CSSProperties;
}

const languages: { key: LocaleKey; label: string; flag: string }[] = [
  { key: 'vi', label: 'Tiếng Việt', flag: '🇻🇳' },
  { key: 'en', label: 'English', flag: '🇬🇧' },
];

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  size = 'small',
  showLabel = true,
  style,
}) => {
  const { i18n } = useTranslation();
  const currentLang = (i18n.language?.startsWith('en') ? 'en' : 'vi') as LocaleKey;
  const activeItem = languages.find((item) => item.key === currentLang) || languages[0];

  const menuItems: MenuProps['items'] = languages.map((item) => ({
    key: item.key,
    label: (
      <Space size={8}>
        <span>{item.flag}</span>
        <Text strong={item.key === currentLang}>{item.label}</Text>
      </Space>
    ),
    onClick: () => changeAppLanguage(item.key),
  }));

  return (
    <Dropdown menu={{ items: menuItems }} placement="bottomRight" trigger={['click']}>
      <Button
        size={size}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          borderRadius: 6,
          borderColor: '#e2e8f0',
          backgroundColor: '#ffffff',
          fontWeight: 500,
          fontSize: size === 'small' ? 12 : 13,
          ...style,
        }}
      >
        <Space size={4}>
          <GlobalOutlined style={{ fontSize: 13, color: '#64748b' }} />
          <span>{activeItem.flag}</span>
          {showLabel && <span>{activeItem.label}</span>}
        </Space>
      </Button>
    </Dropdown>
  );
};
