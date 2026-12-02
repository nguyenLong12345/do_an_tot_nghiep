import React from 'react';
import { Card, Typography, Space, Tooltip } from 'antd';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

const { Text } = Typography;

interface StatusOverviewProps {
  title?: string;
  total: number;
  completed: number;
  inProgress: number;
  todo: number;
  overdue: number;
  loading?: boolean;
}

export const StatusOverview: React.FC<StatusOverviewProps> = ({
  title,
  total,
  completed,
  inProgress,
  todo,
  overdue,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const displayTitle = title || t('dashboard.widgets.status_overview');

  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
  const inProgressRate = total > 0 ? Math.round((inProgress / total) * 100) : 0;
  const todoRate = total > 0 ? Math.round((todo / total) * 100) : 0;

  const items = [
    {
      label: t('common.status.done'),
      count: completed,
      pct: completionRate,
      color: '#16a34a',
      bg: '#f0fdf4',
      statusKey: 'DONE',
    },
    {
      label: t('common.status.in_progress'),
      count: inProgress,
      pct: inProgressRate,
      color: '#2563eb',
      bg: '#eff6ff',
      statusKey: 'IN_PROGRESS',
    },
    {
      label: t('common.status.todo'),
      count: todo,
      pct: todoRate,
      color: '#64748b',
      bg: '#f8fafc',
      statusKey: 'TODO',
    },
    {
      label: t('common.dates.overdue'),
      count: overdue,
      pct: total > 0 ? Math.round((overdue / total) * 100) : 0,
      color: '#ef4444',
      bg: '#fef2f2',
      overdueKey: true,
    },
  ];

  return (
    <Card
      title={
        <span style={{ fontSize: 15, fontWeight: 600, color: '#0f172a' }}>
          {displayTitle}
        </span>
      }
      extra={
        <Text style={{ fontSize: 13, color: '#16a34a', fontWeight: 600 }}>
          {completionRate}% {t('common.status.done').toLowerCase()}
        </Text>
      }
      style={{
        borderRadius: 10,
        border: '1px solid #e2e8f0',
        background: '#ffffff',
        boxShadow: 'none',
      }}
      styles={{ body: { padding: '20px' } }}
    >
      {/* Visual Multi-Segment Bar */}
      <div
        style={{
          height: 10,
          borderRadius: 5,
          backgroundColor: '#f1f5f9',
          display: 'flex',
          overflow: 'hidden',
          marginBottom: 20,
        }}
      >
        {completed > 0 && (
          <Tooltip title={`${t('common.status.done')}: ${completed} (${completionRate}%)`}>
            <div
              style={{
                width: `${completionRate}%`,
                backgroundColor: '#16a34a',
                transition: 'width 0.4s ease',
              }}
            />
          </Tooltip>
        )}
        {inProgress > 0 && (
          <Tooltip title={`${t('common.status.in_progress')}: ${inProgress} (${inProgressRate}%)`}>
            <div
              style={{
                width: `${inProgressRate}%`,
                backgroundColor: '#2563eb',
                transition: 'width 0.4s ease',
              }}
            />
          </Tooltip>
        )}
        {todo > 0 && (
          <Tooltip title={`${t('common.status.todo')}: ${todo} (${todoRate}%)`}>
            <div
              style={{
                width: `${todoRate}%`,
                backgroundColor: '#cbd5e1',
                transition: 'width 0.4s ease',
              }}
            />
          </Tooltip>
        )}
      </div>

      {/* Status Item Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: 12,
        }}
      >
        {items.map((item) => (
          <div
            key={item.label}
            onClick={() => {
              if (item.overdueKey) {
                navigate('/tasks?overdue=true');
              } else if (item.statusKey) {
                navigate(`/tasks?status=${item.statusKey}`);
              }
            }}
            style={{
              padding: '12px 14px',
              borderRadius: 8,
              backgroundColor: item.bg,
              border: `1px solid ${item.color}20`,
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Space orientation="horizontal" size={6} align="center">
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    backgroundColor: item.color,
                    display: 'inline-block',
                  }}
                />
                <Text style={{ fontSize: 12, color: '#475569', fontWeight: 500 }}>
                  {item.label}
                </Text>
              </Space>
              <span
                style={{
                  fontSize: 16,
                  fontWeight: 700,
                  color: item.color,
                }}
              >
                {item.count}
              </span>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
};
