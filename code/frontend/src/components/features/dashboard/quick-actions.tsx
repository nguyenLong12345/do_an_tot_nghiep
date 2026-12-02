import React from 'react';
import { Card, Button } from 'antd';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

export interface QuickActionItem {
  key: string;
  label: string;
  icon?: React.ReactNode;
  primary?: boolean;
  onClick?: () => void;
  link?: string;
  badge?: number;
}

interface QuickActionsProps {
  title?: string;
  actions: QuickActionItem[];
}

export const QuickActions: React.FC<QuickActionsProps> = ({
  title,
  actions,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const displayTitle = title || t('dashboard.widgets.quick_actions');

  return (
    <Card
      title={
        <span style={{ fontSize: 15, fontWeight: 600, color: '#0f172a' }}>
          {displayTitle}
        </span>
      }
      style={{
        borderRadius: 10,
        border: '1px solid #e2e8f0',
        background: '#ffffff',
        boxShadow: 'none',
      }}
      styles={{ body: { padding: '16px 20px' } }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
          gap: 10,
        }}
      >
        {actions.map((act) => (
          <Button
            key={act.key}
            type={act.primary ? 'primary' : 'default'}
            icon={act.icon}
            onClick={() => {
              if (act.onClick) {
                act.onClick();
              } else if (act.link) {
                navigate(act.link);
              }
            }}
            style={{
              height: 38,
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 500,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              borderColor: act.primary ? undefined : '#cbd5e1',
            }}
          >
            <span>{act.label}</span>
            {typeof act.badge === 'number' && act.badge > 0 && (
              <span
                style={{
                  backgroundColor: '#ef4444',
                  color: '#ffffff',
                  fontSize: 10,
                  fontWeight: 700,
                  borderRadius: 10,
                  padding: '1px 6px',
                  lineHeight: 1.2,
                }}
              >
                {act.badge}
              </span>
            )}
          </Button>
        ))}
      </div>
    </Card>
  );
};
