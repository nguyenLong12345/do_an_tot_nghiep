import React, { useState, useMemo } from 'react';
import {
  Card,
  Row,
  Col,
  Typography,
  Segmented,
  Select,
  Progress,
  Tag,
  Empty,
  Skeleton,
  Table,
  Tooltip,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
} from 'recharts';
import { useTranslation } from 'react-i18next';
import { UserAvatar } from '../../common/user-avatar';
import {
  getMemberPerformanceTag,
  getMemberProgressRemark,
} from '../../../utils/progress-evaluation.helper';
import type { MemberPerformanceItem } from '../../../types/report';

const { Text, Title } = Typography;

export interface ProjectMemberProgressChartProps {
  members: MemberPerformanceItem[];
  loading?: boolean;
  title?: string;
  subtitle?: string;
  showSummaryCards?: boolean;
  compact?: boolean;
  showHeaderTitle?: boolean;
  initialViewMode?: 'chart' | 'cards' | 'table';
}

type ViewMode = 'chart' | 'cards' | 'table';
type SortKey = 'rate' | 'workload' | 'overdue' | 'name';

export const ProjectMemberProgressChart: React.FC<ProjectMemberProgressChartProps> = ({
  members = [],
  loading = false,
  title,
  subtitle,
  showSummaryCards = true,
  compact = false,
  showHeaderTitle = true,
  initialViewMode = 'chart',
}) => {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');

  const [viewMode, setViewMode] = useState<ViewMode>(initialViewMode);
  const [sortKey, setSortKey] = useState<SortKey>('rate');

  // Summary Metrics
  const summary = useMemo(() => {
    const totalMembers = members.length;
    const totalTasks = members.reduce((sum, m) => sum + m.totalTasks, 0);
    const completedTasks = members.reduce((sum, m) => sum + m.completedTasks, 0);
    const overdueTasks = members.reduce((sum, m) => sum + m.overdueTasks, 0);
    const inProgressTasks = members.reduce((sum, m) => sum + m.inProgressTasks, 0);
    const avgRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    return {
      totalMembers,
      totalTasks,
      completedTasks,
      overdueTasks,
      inProgressTasks,
      avgRate,
    };
  }, [members]);

  // Sorted Members
  const sortedMembers = useMemo(() => {
    const list = [...members];
    list.sort((a, b) => {
      if (sortKey === 'rate') {
        return b.completionRate - a.completionRate || b.totalTasks - a.totalTasks;
      }
      if (sortKey === 'workload') {
        return b.totalTasks - a.totalTasks || b.completionRate - a.completionRate;
      }
      if (sortKey === 'overdue') {
        return b.overdueTasks - a.overdueTasks || b.totalTasks - a.totalTasks;
      }
      if (sortKey === 'name') {
        return a.fullName.localeCompare(b.fullName);
      }
      return 0;
    });
    return list;
  }, [members, sortKey]);

  // Recharts Chart Data
  const chartData = useMemo(() => {
    return sortedMembers.map((m) => ({
      userId: m.userId,
      fullName: m.fullName.length > 20 ? `${m.fullName.slice(0, 18)}...` : m.fullName,
      rawFullName: m.fullName,
      email: m.email,
      avatarUrl: m.avatarUrl,
      department: m.department,
      position: m.position,
      completedTasks: m.completedTasks,
      inProgressTasks: m.inProgressTasks,
      todoTasks: m.todoTasks,
      overdueTasks: m.overdueTasks,
      totalTasks: m.totalTasks,
      completionRate: m.completionRate,
    }));
  }, [sortedMembers]);

  // Table Columns
  const tableColumns: ColumnsType<MemberPerformanceItem> = useMemo(
    () => [
      {
        title: t('reports.nested_report.col_member'),
        key: 'member',
        width: 210,
        render: (_, record) => (
          <UserAvatar
            fullName={record.fullName}
            avatarUrl={record.avatarUrl}
            subtitle={record.position || record.department || record.email}
            size="small"
          />
        ),
      },
      {
        title: t('reports.nested_report.col_rating'),
        dataIndex: 'performanceRating',
        key: 'performanceRating',
        width: 115,
        align: 'center',
        render: (rating?: string) => {
          const tag = getMemberPerformanceTag(rating);
          return (
            <Tag color={tag.color} style={{ borderRadius: 4, fontWeight: 500 }}>
              {tag.label}
            </Tag>
          );
        },
      },
      {
        title: t('reports.member_chart.col_completion_rate'),
        dataIndex: 'completionRate',
        key: 'completionRate',
        width: 140,
        sorter: (a, b) => a.completionRate - b.completionRate,
        render: (rate: number, record) => (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Progress
              percent={rate}
              size="small"
              status={record.overdueTasks > 0 ? 'exception' : rate === 100 ? 'success' : 'normal'}
              strokeColor={record.overdueTasks > 0 ? '#ef4444' : rate === 100 ? '#16a34a' : '#2563eb'}
              style={{ flex: 1, margin: 0 }}
            />
          </div>
        ),
      },
      {
        title: t('reports.nested_report.col_total_short'),
        dataIndex: 'totalTasks',
        key: 'totalTasks',
        width: 80,
        align: 'center',
        sorter: (a, b) => a.totalTasks - b.totalTasks,
        render: (val: number) => <Text strong>{val}</Text>,
      },
      {
        title: t('reports.member_chart.status_done'),
        dataIndex: 'completedTasks',
        key: 'completedTasks',
        width: 80,
        align: 'center',
        sorter: (a, b) => a.completedTasks - b.completedTasks,
        render: (val: number) => (
          <Text strong style={{ color: '#16a34a' }}>
            {val}
          </Text>
        ),
      },
      {
        title: t('reports.member_chart.status_in_progress'),
        dataIndex: 'inProgressTasks',
        key: 'inProgressTasks',
        width: 85,
        align: 'center',
        render: (val: number) => (
          <Text strong style={{ color: '#2563eb' }}>
            {val}
          </Text>
        ),
      },
      {
        title: t('reports.member_chart.status_todo'),
        dataIndex: 'todoTasks',
        key: 'todoTasks',
        width: 80,
        align: 'center',
        render: (val: number) => <Text type="secondary">{val}</Text>,
      },
      {
        title: t('reports.member_chart.status_overdue'),
        dataIndex: 'overdueTasks',
        key: 'overdueTasks',
        width: 80,
        align: 'center',
        sorter: (a, b) => a.overdueTasks - b.overdueTasks,
        render: (val: number) =>
          val > 0 ? (
            <Tag color="error" style={{ borderRadius: 6, fontWeight: 600 }}>
              {val}
            </Tag>
          ) : (
            <Text type="secondary">0</Text>
          ),
      },
      {
        title: t('reports.nested_report.col_remark'),
        key: 'remark',
        render: (_: any, record: MemberPerformanceItem) => {
          const remark = getMemberProgressRemark(record, isEn);
          return (
            <Text style={{ fontSize: 12, color: '#475569', lineHeight: 1.5 }}>
              {remark}
            </Text>
          );
        },
      },
    ],
    [t, isEn],
  );

  // Custom Tooltip for Recharts
  const renderCustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload || !payload.length) return null;
    const data = payload[0]?.payload;
    if (!data) return null;

    return (
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: 8,
          padding: '12px 14px',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
          border: '1px solid #e2e8f0',
          minWidth: 220,
        }}
      >
        <div style={{ marginBottom: 8, borderBottom: '1px solid #f1f5f9', paddingBottom: 6 }}>
          <Text strong style={{ fontSize: 13, color: '#0f172a' }}>
            {data.rawFullName}
          </Text>
          {data.position && (
            <div style={{ fontSize: 11, color: '#64748b' }}>{data.position}</div>
          )}
        </div>

        <div style={{ marginBottom: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 2 }}>
            <Text type="secondary">{t('reports.member_chart.col_completion_rate')}:</Text>
            <Text strong style={{ color: data.completionRate === 100 ? '#16a34a' : '#2563eb' }}>
              {data.completionRate}%
            </Text>
          </div>
          <Progress
            percent={data.completionRate}
            size="small"
            showInfo={false}
            strokeColor={data.overdueTasks > 0 ? '#ef4444' : '#16a34a'}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, fontSize: 11 }}>
          <div style={{ color: '#16a34a' }}>
            {t('reports.member_chart.status_done')}: <strong>{data.completedTasks}</strong>
          </div>
          <div style={{ color: '#2563eb' }}>
            {t('reports.member_chart.status_in_progress')}: <strong>{data.inProgressTasks}</strong>
          </div>
          <div style={{ color: '#64748b' }}>
            {t('reports.member_chart.status_todo')}: <strong>{data.todoTasks}</strong>
          </div>
          <div style={{ color: '#ef4444' }}>
            {t('reports.member_chart.status_overdue')}: <strong>{data.overdueTasks}</strong>
          </div>
        </div>

        <div style={{ marginTop: 8, paddingTop: 6, borderTop: '1px solid #f1f5f9', fontSize: 11, color: '#475569' }}>
          {t('reports.member_chart.workload_summary')}: <strong>{data.totalTasks} {t('reports.member_chart.tasks_unit')}</strong>
        </div>
      </div>
    );
  };

  // Dynamic Chart Height based on member count
  const dynamicChartHeight = Math.max(260, Math.min(550, sortedMembers.length * 42 + 70));

  return (
    <div style={{ width: '100%' }}>
      {/* 1. Header Toolbar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: showHeaderTitle ? 'space-between' : 'flex-end',
          alignItems: 'center',
          gap: 12,
          marginBottom: showSummaryCards ? 16 : 12,
        }}
      >
        {showHeaderTitle && (
          <div>
            <Title level={5} style={{ margin: 0, color: '#0f172a' }}>
              {title || t('reports.member_chart.title')}
            </Title>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {subtitle || t('reports.member_chart.subtitle')}
            </Text>
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <Select<SortKey>
            size="small"
            value={sortKey}
            onChange={(val) => setSortKey(val)}
            style={{ width: 170 }}
            options={[
              { value: 'rate', label: t('reports.member_chart.sort_completion_desc') },
              { value: 'workload', label: t('reports.member_chart.sort_workload_desc') },
              { value: 'overdue', label: t('reports.member_chart.sort_overdue_desc') },
              { value: 'name', label: t('reports.member_chart.sort_name_asc') },
            ]}
          />

          <Segmented<ViewMode>
            size="small"
            value={viewMode}
            onChange={(val) => setViewMode(val)}
            options={[
              { label: t('reports.member_chart.view_chart'), value: 'chart' },
              { label: t('reports.member_chart.view_cards'), value: 'cards' },
              { label: t('reports.member_chart.view_table'), value: 'table' },
            ]}
          />
        </div>
      </div>

      {/* 2. Team Summary Metric Cards */}
      {showSummaryCards && (
        <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
          <Col xs={12} sm={6}>
            <Card
              size="small"
              style={{ borderRadius: 8, border: '1px solid #e2e8f0', backgroundColor: '#f8fafc' }}
              styles={{ body: { padding: '10px 14px' } }}
            >
              <Text type="secondary" style={{ fontSize: 11 }}>
                {t('reports.member_chart.team_total_members')}
              </Text>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#0f172a', marginTop: 2 }}>
                {summary.totalMembers}
              </div>
            </Card>
          </Col>
          <Col xs={12} sm={6}>
            <Card
              size="small"
              style={{ borderRadius: 8, border: '1px solid #e2e8f0', backgroundColor: '#f8fafc' }}
              styles={{ body: { padding: '10px 14px' } }}
            >
              <Text type="secondary" style={{ fontSize: 11 }}>
                {t('reports.member_chart.team_avg_rate')}
              </Text>
              <div
                style={{
                  fontSize: 18,
                  fontWeight: 700,
                  color: summary.avgRate >= 80 ? '#16a34a' : '#2563eb',
                  marginTop: 2,
                }}
              >
                {summary.avgRate}%
              </div>
            </Card>
          </Col>
          <Col xs={12} sm={6}>
            <Card
              size="small"
              style={{ borderRadius: 8, border: '1px solid #e2e8f0', backgroundColor: '#f8fafc' }}
              styles={{ body: { padding: '10px 14px' } }}
            >
              <Text type="secondary" style={{ fontSize: 11 }}>
                {t('reports.member_chart.team_completed_ratio')}
              </Text>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#16a34a', marginTop: 2 }}>
                {summary.completedTasks} <span style={{ fontSize: 13, fontWeight: 400, color: '#64748b' }}>/ {summary.totalTasks}</span>
              </div>
            </Card>
          </Col>
          <Col xs={12} sm={6}>
            <Card
              size="small"
              style={{
                borderRadius: 8,
                border: '1px solid #e2e8f0',
                backgroundColor: summary.overdueTasks > 0 ? '#fef2f2' : '#f8fafc',
              }}
              styles={{ body: { padding: '10px 14px' } }}
            >
              <Text type="secondary" style={{ fontSize: 11, color: summary.overdueTasks > 0 ? '#b91c1c' : undefined }}>
                {t('reports.member_chart.team_overdue_warning')}
              </Text>
              <div
                style={{
                  fontSize: 18,
                  fontWeight: 700,
                  color: summary.overdueTasks > 0 ? '#dc2626' : '#64748b',
                  marginTop: 2,
                }}
              >
                {summary.overdueTasks}
              </div>
            </Card>
          </Col>
        </Row>
      )}

      {/* 3. Main Views */}
      {loading ? (
        <Skeleton active paragraph={{ rows: 6 }} />
      ) : sortedMembers.length === 0 ? (
        <div style={{ padding: '36px 0', textAlign: 'center' }}>
          <Empty description={t('reports.member_chart.empty_data')} />
        </div>
      ) : (
        <>
          {/* VIEW 1: Recharts Horizontal Stacked Bar Chart */}
          {viewMode === 'chart' && (
            <div style={{ width: '100%', height: dynamicChartHeight, marginTop: 4 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  layout="vertical"
                  data={chartData}
                  margin={{ top: 5, right: 25, left: 10, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    stroke="#94a3b8"
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis
                    type="category"
                    dataKey="fullName"
                    width={compact ? 110 : 135}
                    stroke="#475569"
                    tick={{ fontSize: 11 }}
                  />
                  <RechartsTooltip content={renderCustomTooltip} />
                  <Legend
                    verticalAlign="bottom"
                    height={28}
                    formatter={(value) => (
                      <span style={{ color: '#475569', fontSize: 11 }}>{value}</span>
                    )}
                  />
                  <Bar
                    dataKey="completedTasks"
                    stackId="a"
                    fill="#16a34a"
                    name={t('reports.member_chart.status_done')}
                    barSize={16}
                  />
                  <Bar
                    dataKey="inProgressTasks"
                    stackId="a"
                    fill="#2563eb"
                    name={t('reports.member_chart.status_in_progress')}
                    barSize={16}
                  />
                  <Bar
                    dataKey="todoTasks"
                    stackId="a"
                    fill="#94a3b8"
                    name={t('reports.member_chart.status_todo')}
                    barSize={16}
                  />
                  <Bar
                    dataKey="overdueTasks"
                    stackId="a"
                    fill="#ef4444"
                    name={t('reports.member_chart.status_overdue')}
                    barSize={16}
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* VIEW 2: Member Cards Grid */}
          {viewMode === 'cards' && (
            <Row gutter={[12, 12]}>
              {sortedMembers.map((m) => {
                const tag = getMemberPerformanceTag(m.performanceRating);
                const remark = getMemberProgressRemark(m, isEn);

                return (
                  <Col xs={24} sm={12} lg={compact ? 12 : 8} key={m.userId}>
                    <Card
                      size="small"
                      style={{
                        borderRadius: 8,
                        border: '1px solid #e2e8f0',
                        height: '100%',
                      }}
                      styles={{ body: { padding: '14px 16px' } }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                        <UserAvatar
                          fullName={m.fullName}
                          avatarUrl={m.avatarUrl}
                          subtitle={m.position || m.department || m.email}
                          size="default"
                        />
                        <Tag color={tag.color} style={{ borderRadius: 4, margin: 0, fontWeight: 500, fontSize: 11 }}>
                          {tag.label}
                        </Tag>
                      </div>

                      <div style={{ marginBottom: 10 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                          <Text type="secondary">{t('reports.member_chart.col_completion_rate')}</Text>
                          <Text strong style={{ color: m.completionRate === 100 ? '#16a34a' : '#2563eb' }}>
                            {m.completionRate}%
                          </Text>
                        </div>
                        <Progress
                          percent={m.completionRate}
                          size="small"
                          showInfo={false}
                          status={m.overdueTasks > 0 ? 'exception' : m.completionRate === 100 ? 'success' : 'normal'}
                          strokeColor={m.overdueTasks > 0 ? '#ef4444' : m.completionRate === 100 ? '#16a34a' : '#2563eb'}
                        />
                      </div>

                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(4, 1fr)',
                          gap: 6,
                          textAlign: 'center',
                          backgroundColor: '#f8fafc',
                          borderRadius: 6,
                          padding: '6px 4px',
                          marginBottom: 8,
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 11, color: '#64748b' }}>{t('reports.member_chart.status_done')}</div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: '#16a34a' }}>{m.completedTasks}</div>
                        </div>
                        <div>
                          <div style={{ fontSize: 11, color: '#64748b' }}>{t('reports.member_chart.status_in_progress')}</div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: '#2563eb' }}>{m.inProgressTasks}</div>
                        </div>
                        <div>
                          <div style={{ fontSize: 11, color: '#64748b' }}>{t('reports.member_chart.status_todo')}</div>
                          <div style={{ fontSize: 13, fontWeight: 600, color: '#475569' }}>{m.todoTasks}</div>
                        </div>
                        <div>
                          <div style={{ fontSize: 11, color: '#64748b' }}>{t('reports.member_chart.status_overdue')}</div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: m.overdueTasks > 0 ? '#dc2626' : '#94a3b8' }}>
                            {m.overdueTasks}
                          </div>
                        </div>
                      </div>

                      <div style={{ fontSize: 11, color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        <Tooltip title={remark}>{remark}</Tooltip>
                      </div>
                    </Card>
                  </Col>
                );
              })}
            </Row>
          )}

          {/* VIEW 3: Detailed Analytics Table */}
          {viewMode === 'table' && (
            <Table
              columns={tableColumns}
              dataSource={sortedMembers}
              rowKey="userId"
              pagination={false}
              size="small"
              scroll={{ x: 1150 }}
            />
          )}
        </>
      )}
    </div>
  );
};
