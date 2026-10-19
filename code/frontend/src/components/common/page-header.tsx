import React from 'react';
import { Breadcrumb, Typography, Space } from 'antd';
import type { BreadcrumbItemType } from 'antd/es/breadcrumb/Breadcrumb';

const { Title, Text } = Typography;

interface PageHeaderProps {
  title: string;
  description?: string;
  breadcrumbs?: BreadcrumbItemType[];
  extra?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  breadcrumbs,
  extra,
}) => {
  return (
    <div style={{ marginBottom: 20 }}>
      {breadcrumbs && breadcrumbs.length > 0 && (
        <Breadcrumb items={breadcrumbs} style={{ marginBottom: 8 }} />
      )}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <Title
            level={4}
            style={{
              margin: 0,
              color: '#0f172a',
              fontWeight: 600,
              letterSpacing: '-0.02em',
            }}
          >
            {title}
          </Title>
          {description && (
            <Text
              type="secondary"
              style={{ fontSize: 13, color: '#64748b', marginTop: 4, display: 'block' }}
            >
              {description}
            </Text>
          )}
        </div>
        {extra && <Space size="middle">{extra}</Space>}
      </div>
    </div>
  );
};
