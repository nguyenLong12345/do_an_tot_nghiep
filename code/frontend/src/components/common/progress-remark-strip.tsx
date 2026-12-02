import React from 'react';
import { Typography, Space } from 'antd';

const { Text } = Typography;

export interface ProgressRemarkStripProps {
  type?: 'success' | 'info' | 'warning' | 'danger';
  title?: string;
  message: React.ReactNode;
  extra?: React.ReactNode;
  style?: React.CSSProperties;
}

const colorMap = {
  success: {
    border: '#16a34a',
    bg: '#f8fafc',
    tagColor: '#16a34a',
  },
  info: {
    border: '#2563eb',
    bg: '#f8fafc',
    tagColor: '#2563eb',
  },
  warning: {
    border: '#d97706',
    bg: '#f8fafc',
    tagColor: '#d97706',
  },
  danger: {
    border: '#ef4444',
    bg: '#f8fafc',
    tagColor: '#ef4444',
  },
};

export const ProgressRemarkStrip: React.FC<ProgressRemarkStripProps> = ({
  type = 'info',
  title,
  message,
  extra,
  style,
}) => {
  const current = colorMap[type] || colorMap.info;

  return (
    <div
      style={{
        background: current.bg,
        border: '1px solid #e2e8f0',
        borderLeft: `3px solid ${current.border}`,
        borderRadius: 6,
        padding: '10px 16px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 12,
        marginBottom: 16,
        ...style,
      }}
    >
      <div style={{ flex: 1, minWidth: 260 }}>
        <Space size={8} wrap align="baseline">
          {title && (
            <Text
              strong
              style={{
                fontSize: 13,
                color: current.tagColor,
                textTransform: 'uppercase',
                letterSpacing: '0.4px',
              }}
            >
              {title}:
            </Text>
          )}
          <Text style={{ fontSize: 13, color: '#334155', lineHeight: 1.5 }}>
            {message}
          </Text>
        </Space>
      </div>

      {extra && <div style={{ flexShrink: 0 }}>{extra}</div>}
    </div>
  );
};
