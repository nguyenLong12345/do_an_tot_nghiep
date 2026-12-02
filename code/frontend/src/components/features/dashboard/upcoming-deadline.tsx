import React from 'react';
import { Card, Typography, Empty, Space, Tag } from 'antd';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CalendarOutlined } from '@ant-design/icons';
import type { DashboardPriorityTask } from '../../../types/dashboard';
import { getDaysDiffFromToday } from '../../../utils/date';

const { Text } = Typography;

interface UpcomingDeadlineProps {
  title?: string;
  tasks: DashboardPriorityTask[];
  loading?: boolean;
}

const getDeadlineBadge = (
  dateStr?: string,
  isEn?: boolean,
): { label: string; color: string; bg: string } => {
  if (!dateStr) return { label: isEn ? 'No date' : 'Chưa đặt', color: '#64748b', bg: '#f1f5f9' };

  const diffDays = getDaysDiffFromToday(dateStr);
  if (diffDays === null) {
    return { label: dateStr, color: '#64748b', bg: '#f1f5f9' };
  }

  if (diffDays < 0) {
    return {
      label: isEn ? `${Math.abs(diffDays)}d overdue` : `Trễ ${Math.abs(diffDays)} ngày`,
      color: '#ef4444',
      bg: '#fef2f2',
    };
  }
  if (diffDays === 0) {
    return { label: isEn ? 'Today' : 'Hôm nay', color: '#d97706', bg: '#fffbeb' };
  }
  if (diffDays === 1) {
    return { label: isEn ? 'Tomorrow' : 'Ngày mai', color: '#2563eb', bg: '#eff6ff' };
  }
  return {
    label: isEn ? `${diffDays} days left` : `Còn ${diffDays} ngày`,
    color: '#475569',
    bg: '#f8fafc',
  };
};

export const UpcomingDeadline: React.FC<UpcomingDeadlineProps> = ({
  title,
  tasks,
}) => {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');
  const navigate = useNavigate();
  const displayTitle = title || t('dashboard.widgets.upcoming_deadlines');

  // Filter tasks with dueDate and take up to 5
  const deadlineTasks = (Array.isArray(tasks) ? tasks : [])
    .filter((t) => Boolean(t.dueDate))
    .slice(0, 5);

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
      styles={{ body: { padding: '12px 18px' } }}
    >
      {deadlineTasks.length === 0 ? (
        <div style={{ padding: '24px 0', textAlign: 'center' }}>
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={t('dashboard.widgets.no_upcoming_deadlines')}
          />
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {deadlineTasks.map((task, idx) => {
            const badge = getDeadlineBadge(task.dueDate, isEn);
            const isLast = idx === deadlineTasks.length - 1;

            return (
              <div
                key={task.id}
                onClick={() => navigate(`/tasks?taskId=${task.id}`)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 0',
                  borderBottom: isLast ? 'none' : '1px solid #f1f5f9',
                  cursor: 'pointer',
                  transition: 'background 0.2s',
                }}
              >
                <div style={{ flex: 1, minWidth: 0, paddingRight: 8 }}>
                  <Text
                    ellipsis
                    strong
                    style={{
                      fontSize: 13,
                      color: '#0f172a',
                      display: 'block',
                    }}
                  >
                    {task.title}
                  </Text>
                  <Space orientation="horizontal" size={6} style={{ marginTop: 2 }}>
                    <CalendarOutlined style={{ fontSize: 11, color: '#94a3b8' }} />
                    <Text type="secondary" style={{ fontSize: 11 }}>
                      {task.project?.name || t('nav.items.projects')}
                    </Text>
                  </Space>
                </div>

                <Tag
                  style={{
                    margin: 0,
                    borderRadius: 6,
                    fontSize: 11,
                    fontWeight: 600,
                    color: badge.color,
                    backgroundColor: badge.bg,
                    border: `1px solid ${badge.color}30`,
                    padding: '2px 8px',
                  }}
                >
                  {badge.label}
                </Tag>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
};
