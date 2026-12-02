import React from 'react';
import { Card, Skeleton, Typography } from 'antd';

const { Text } = Typography;

export type StatCardVariant = 'default' | 'primary' | 'success' | 'warning' | 'danger';

interface StatCardProps {
  title: string;
  value: number | string;
  icon?: React.ReactNode;
  subtitle?: React.ReactNode;
  variant?: StatCardVariant;
  loading?: boolean;
  onClick?: () => void;
  style?: React.CSSProperties;
}

const variantStyles: Record<
  StatCardVariant,
  {
    iconBg: string;
    iconColor: string;
    cardBorder: string;
    cardBg: string;
    valueColor: string;
  }
> = {
  default: {
    iconBg: '#f1f5f9',
    iconColor: '#475569',
    cardBorder: '#e2e8f0',
    cardBg: '#ffffff',
    valueColor: '#0f172a',
  },
  primary: {
    iconBg: '#eff6ff',
    iconColor: '#2563eb',
    cardBorder: '#e2e8f0',
    cardBg: '#ffffff',
    valueColor: '#0f172a',
  },
  success: {
    iconBg: '#f0fdf4',
    iconColor: '#16a34a',
    cardBorder: '#e2e8f0',
    cardBg: '#ffffff',
    valueColor: '#0f172a',
  },
  warning: {
    iconBg: '#fffbeb',
    iconColor: '#f59e0b',
    cardBorder: '#fde68a',
    cardBg: '#fffdf5',
    valueColor: '#b45309',
  },
  danger: {
    iconBg: '#fef2f2',
    iconColor: '#ef4444',
    cardBorder: '#fecdd3',
    cardBg: '#fffbfb',
    valueColor: '#e11d48',
  },
};

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  icon,
  subtitle,
  variant = 'default',
  loading = false,
  onClick,
  style,
}) => {
  const styles = variantStyles[variant] || variantStyles.default;

  return (
    <Card
      hoverable={Boolean(onClick)}
      onClick={onClick}
      style={{
        borderRadius: 10,
        border: `1px solid ${styles.cardBorder}`,
        background: styles.cardBg,
        boxShadow: 'none',
        cursor: onClick ? 'pointer' : 'default',
        transition: 'all 0.2s ease',
        ...style,
      }}
      styles={{ body: { padding: '18px 20px' } }}
    >
      {loading ? (
        <Skeleton active paragraph={{ rows: 2 }} />
      ) : (
        <>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
            }}
          >
            <div>
              <Text
                type="secondary"
                style={{
                  fontSize: 13,
                  fontWeight: 500,
                  color: '#64748b',
                  display: 'block',
                }}
              >
                {title}
              </Text>
              <div
                style={{
                  fontSize: 28,
                  fontWeight: 700,
                  color: styles.valueColor,
                  marginTop: 6,
                  lineHeight: 1.1,
                  letterSpacing: '-0.02em',
                }}
              >
                {value}
              </div>
            </div>

            {icon && (
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 8,
                  backgroundColor: styles.iconBg,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: styles.iconColor,
                  fontSize: 18,
                  flexShrink: 0,
                }}
              >
                {icon}
              </div>
            )}
          </div>

          {subtitle && (
            <div
              style={{
                marginTop: 12,
                fontSize: 12,
                color: '#64748b',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontWeight: 500,
              }}
            >
              {subtitle}
            </div>
          )}
        </>
      )}
    </Card>
  );
};

