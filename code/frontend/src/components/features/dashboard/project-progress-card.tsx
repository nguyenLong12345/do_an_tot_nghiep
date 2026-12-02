import React from 'react';
import { Card, Table, Typography, Progress, Button, Empty } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRightOutlined } from '@ant-design/icons';
import type { DashboardProjectSummary } from '../../../types/dashboard';
import { ProjectStatusTag } from '../projects/project-status-tag';
import { formatDate as formatDisplayDate } from '../../../utils/date';

const { Text } = Typography;

interface ProjectProgressCardProps {
  title?: string;
  projects: DashboardProjectSummary[];
  loading?: boolean;
  showManager?: boolean;
  viewAllLink?: string;
  emptyText?: string;
}

const formatDate = (dateStr?: string | null): string => {
  if (!dateStr) return '—';
  return formatDisplayDate(dateStr, dateStr);
};

export const ProjectProgressCard: React.FC<ProjectProgressCardProps> = ({
  title,
  projects,
  loading = false,
  showManager = false,
  viewAllLink = '/projects',
  emptyText,
}) => {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');
  const navigate = useNavigate();
  const displayTitle = title || t('dashboard.widgets.project_progress');
  const displayEmpty = emptyText || t('dashboard.widgets.no_projects');
  const safeProjects = Array.isArray(projects) ? projects : [];

  const columns: ColumnsType<DashboardProjectSummary> = [
    {
      title: t('projects.title'),
      key: 'name',
      render: (_, p) => (
        <div
          style={{ cursor: 'pointer' }}
          onClick={() => navigate(`/projects/${p.id}`)}
        >
          <Text
            strong
            style={{
              color: '#0f172a',
              fontSize: 13,
              transition: 'color 0.2s',
            }}
          >
            {p.name}
          </Text>
          {showManager && p.manager && (
            <div style={{ marginTop: 2, fontSize: 11, color: '#64748b' }}>
              PM: {p.manager.fullName}
            </div>
          )}
        </div>
      ),
    },
    {
      title: t('projects.cards.progress'),
      key: 'progress',
      width: 170,
      render: (_, p) => {
        const progress = p.progress ?? 0;
        const strokeColor =
          progress === 100
            ? '#16a34a'
            : progress > 50
              ? '#2563eb'
              : '#f59e0b';
        return (
          <div style={{ maxWidth: 150 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: 3,
                fontSize: 11,
                color: '#64748b',
              }}
            >
              <span>{p.completedTasks ?? 0}/{p.totalTasks ?? 0} {isEn ? 'tasks' : 'việc'}</span>
              <span style={{ fontWeight: 600, color: strokeColor }}>
                {progress}%
              </span>
            </div>
            <Progress
              percent={progress}
              size="small"
              strokeColor={strokeColor}
              showInfo={false}
            />
          </div>
        );
      },
    },
    {
      title: t('projects.form.status_label'),
      key: 'status',
      width: 130,
      render: (_, p) => <ProjectStatusTag status={p.status} />,
    },
    {
      title: t('common.dates.due_date'),
      key: 'dueDate',
      width: 120,
      render: (_, p) => (
        <Text style={{ fontSize: 12, color: '#475569' }}>
          {formatDate(p.dueDate)}
        </Text>
      ),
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
        viewAllLink && (
          <Button
            type="link"
            size="small"
            onClick={() => navigate(viewAllLink)}
            style={{
              padding: 0,
              fontSize: 13,
              display: 'flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <span>{isEn ? 'All projects' : 'Tất cả dự án'}</span>
            <ArrowRightOutlined style={{ fontSize: 11 }} />
          </Button>
        )
      }
      style={{
        borderRadius: 10,
        border: '1px solid #e2e8f0',
        background: '#ffffff',
        boxShadow: 'none',
      }}
      styles={{ body: { padding: '8px 16px' } }}
    >
      {safeProjects.length === 0 ? (
        <div style={{ padding: '24px 0', textAlign: 'center' }}>
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={displayEmpty} />
        </div>
      ) : (
        <Table
          columns={columns}
          dataSource={safeProjects}
          rowKey="id"
          pagination={false}
          loading={loading}
          size="middle"
        />
      )}
    </Card>
  );
};
