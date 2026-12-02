import React from 'react';
import { Card, Button, Typography, Space, Tag } from 'antd';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  AlertOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
  ArrowRightOutlined,
  ExclamationCircleOutlined,
} from '@ant-design/icons';
import type { DashboardProjectSummary } from '../../../types/dashboard';

const { Text } = Typography;

interface PmAttentionSectionProps {
  overdueTasks: number;
  upcomingDeadlines: number;
  pendingExtensions: number;
  projects: DashboardProjectSummary[];
}

export const PmAttentionSection: React.FC<PmAttentionSectionProps> = ({
  overdueTasks,
  upcomingDeadlines,
  pendingExtensions,
  projects,
}) => {
  const { i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');
  const navigate = useNavigate();
  const safeProjects = Array.isArray(projects) ? projects : [];

  // Find active projects with progress under 30%
  const lowProgressProjects = safeProjects.filter(
    (p) => p.status === 'IN_PROGRESS' && (p.progress ?? 0) < 30,
  );

  const hasIssues =
    overdueTasks > 0 ||
    pendingExtensions > 0 ||
    upcomingDeadlines > 0 ||
    lowProgressProjects.length > 0;

  if (!hasIssues) {
    return (
      <Card
        style={{
          borderRadius: 10,
          border: '1px solid #bbf7d0',
          backgroundColor: '#f0fdf4',
          marginBottom: 20,
        }}
        styles={{ body: { padding: '16px 20px' } }}
      >
        <Space orientation="horizontal" size={10} align="center">
          <CheckCircleOutlined style={{ color: '#16a34a', fontSize: 18 }} />
          <div>
            <Text strong style={{ color: '#166534', fontSize: 14 }}>
              {isEn ? 'Everything is under control!' : 'Mọi công việc đang trong tầm kiểm soát!'}
            </Text>
            <div style={{ fontSize: 12, color: '#15803d', marginTop: 2 }}>
              {isEn
                ? 'No overdue tasks or pending extension requests.'
                : 'Không có công việc quá hạn hoặc yêu cầu gia hạn nào đang tồn đọng.'}
            </div>
          </div>
        </Space>
      </Card>
    );
  }

  return (
    <Card
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 15, fontWeight: 600, color: '#0f172a' }}>
            {isEn ? 'Tasks Requiring Attention' : 'Khu vực cần chú ý xử lý'}
          </span>
          <Tag
            color="error"
            style={{
              borderRadius: 10,
              fontSize: 11,
              fontWeight: 600,
              padding: '0 6px',
            }}
          >
            {isEn ? 'Priority' : 'Ưu tiên'}
          </Tag>
        </div>
      }
      style={{
        borderRadius: 10,
        border: '1px solid #fed7aa',
        background: '#fffaf5',
        boxShadow: 'none',
        marginBottom: 20,
      }}
      styles={{ body: { padding: '16px 20px' } }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: 12,
        }}
      >
        {/* Item 1: Quá hạn */}
        {overdueTasks > 0 && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 8,
              backgroundColor: '#fef2f2',
              border: '1px solid #fecdd3',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <Space orientation="horizontal" size={6} align="center">
                <AlertOutlined style={{ color: '#ef4444' }} />
                <Text strong style={{ color: '#991b1b', fontSize: 13 }}>
                  {isEn
                    ? `${overdueTasks} overdue task(s)`
                    : `${overdueTasks} công việc đã quá hạn`}
                </Text>
              </Space>
              <div style={{ fontSize: 12, color: '#b91c1c', marginTop: 4 }}>
                {isEn
                  ? 'Urge assignees or review delivery timeline.'
                  : 'Cần đốc thúc nhân sự hoặc rà soát tiến độ hoàn thành.'}
              </div>
            </div>
            <div style={{ marginTop: 10 }}>
              <Button
                size="small"
                danger
                type="primary"
                onClick={() => navigate('/tasks?overdue=true')}
                style={{ fontSize: 12, borderRadius: 6 }}
              >
                {isEn ? 'Resolve Now' : 'Xử lý ngay'}
              </Button>
            </div>
          </div>
        )}

        {/* Item 2: Yêu cầu gia hạn chờ duyệt */}
        {pendingExtensions > 0 && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 8,
              backgroundColor: '#fffbeb',
              border: '1px solid #fde68a',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <Space orientation="horizontal" size={6} align="center">
                <ClockCircleOutlined style={{ color: '#d97706' }} />
                <Text strong style={{ color: '#92400e', fontSize: 13 }}>
                  {isEn
                    ? `${pendingExtensions} pending extension(s)`
                    : `${pendingExtensions} yêu cầu gia hạn chờ duyệt`}
                </Text>
              </Space>
              <div style={{ fontSize: 12, color: '#b45309', marginTop: 4 }}>
                {isEn
                  ? 'Members submitted deadline extension proposals.'
                  : 'Thành viên đã gửi đề xuất lùi hạn deadline cần phản hồi.'}
              </div>
            </div>
            <div style={{ marginTop: 10 }}>
              <Button
                size="small"
                onClick={() => navigate('/extensions?status=PENDING')}
                style={{
                  fontSize: 12,
                  borderRadius: 6,
                  borderColor: '#d97706',
                  color: '#b45309',
                }}
              >
                {isEn ? 'Review Now' : 'Xem và duyệt'}
              </Button>
            </div>
          </div>
        )}

        {/* Item 3: Sắp đến hạn */}
        {upcomingDeadlines > 0 && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 8,
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <Space orientation="horizontal" size={6} align="center">
                <ExclamationCircleOutlined style={{ color: '#2563eb' }} />
                <Text strong style={{ color: '#1e293b', fontSize: 13 }}>
                  {isEn
                    ? `${upcomingDeadlines} upcoming deadline(s)`
                    : `${upcomingDeadlines} công việc sắp đến hạn`}
                </Text>
              </Space>
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                {isEn ? 'Due within the next 7 days.' : 'Thời hạn hoàn thành trong 7 ngày tới.'}
              </div>
            </div>
            <div style={{ marginTop: 10 }}>
              <Button
                size="small"
                onClick={() => navigate('/tasks')}
                style={{ fontSize: 12, borderRadius: 6 }}
              >
                {isEn ? 'Check Progress' : 'Kiểm tra tiến độ'}
              </Button>
            </div>
          </div>
        )}

        {/* Item 4: Dự án tiến độ chậm */}
        {lowProgressProjects.length > 0 && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 8,
              backgroundColor: '#fef2f2',
              border: '1px solid #fecdd3',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <Text strong style={{ color: '#991b1b', fontSize: 13 }}>
                {isEn
                  ? `${lowProgressProjects.length} slow progress project(s) (< 30%)`
                  : `${lowProgressProjects.length} dự án tiến độ thấp (< 30%)`}
              </Text>
              <div style={{ fontSize: 12, color: '#b91c1c', marginTop: 4 }}>
                {lowProgressProjects.map((p) => p.name).join(', ')}
              </div>
            </div>
            <div style={{ marginTop: 10 }}>
              <Button
                size="small"
                type="link"
                onClick={() => {
                  if (lowProgressProjects[0]?.id) {
                    navigate(`/projects/${lowProgressProjects[0].id}`);
                  } else {
                    navigate('/projects');
                  }
                }}
                style={{ padding: 0, fontSize: 12, color: '#dc2626' }}
              >
                {isEn ? 'Project Details' : 'Chi tiết dự án'} <ArrowRightOutlined />
              </Button>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};
