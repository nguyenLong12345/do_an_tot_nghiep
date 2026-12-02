import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Card,
  Table,
  Button,
  Select,
  Space,
  Typography,
  Tabs,
  Badge,
  Empty,
  message,
  Row,
  Col,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  ClockCircleOutlined,
  CheckCircleOutlined,
  ReloadOutlined,
  EyeOutlined,
  FilterOutlined,
} from '@ant-design/icons';
import { useNavigate, useSearchParams } from 'react-router-dom';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { extensionService } from '../../services/extension.service';
import { projectService } from '../../services/project.service';
import { useAuth } from '../../hooks/use-auth';
import { useSocket } from '../../hooks/use-socket';
import { PageHeader } from '../../components/common/page-header';
import { UserAvatar } from '../../components/common/user-avatar';
import { ExtensionStatusTag } from '../../components/features/extensions/extension-status-tag';
import { ReviewExtensionModal } from '../../components/features/extensions/review-extension-modal';
import {
  ExtensionStatus,
  type DeadlineExtension,
} from '../../types/extension';
import type { Project } from '../../types/project';
import { UserRole } from '../../types/auth';

const { Text, Paragraph } = Typography;

export const DeadlineExtensionsPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, role } = useAuth();
  const socket = useSocket();

  const isMember = role === UserRole.MEMBER;
  const isPM = role === UserRole.PM;
  const isAdmin = role === UserRole.ADMIN;

  const urlStatus = searchParams.get('status') as ExtensionStatus | null;
  const urlTab = searchParams.get('tab') || (isMember ? 'my' : 'pending');

  // State
  const [activeTab, setActiveTab] = useState<string>(urlTab);
  const [allExtensions, setAllExtensions] = useState<DeadlineExtension[]>([]);
  const [myExtensions, setMyExtensions] = useState<DeadlineExtension[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [selectedProjectId, setSelectedProjectId] = useState<number | undefined>(undefined);
  const [selectedStatus, setSelectedStatus] = useState<ExtensionStatus | undefined>(
    urlStatus && Object.values(ExtensionStatus).includes(urlStatus) ? urlStatus : undefined,
  );

  // Review Modal State
  const [reviewingExtension, setReviewingExtension] = useState<DeadlineExtension | null>(null);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);

  // Load project list for filtering
  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const res = await projectService.getProjects({ limit: 100 });
        setProjects(res.data.data);
      } catch {
        // silent
      }
    };
    fetchProjects();
  }, []);

  // Fetch extension data
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [allRes, myRes] = await Promise.all([
        extensionService.getAllExtensions({
          projectId: selectedProjectId,
          status: selectedStatus,
        }),
        extensionService.getMyExtensions({
          projectId: selectedProjectId,
        }),
      ]);
      setAllExtensions(allRes.data || []);
      setMyExtensions(myRes.data || []);
    } catch (err: any) {
      message.error(err.response?.data?.message || t('common.error_occurred'));
    } finally {
      setLoading(false);
    }
  }, [selectedProjectId, selectedStatus, t]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Realtime Socket updates
  useEffect(() => {
    if (!socket) return;

    const handleUpdate = () => {
      fetchData();
    };

    socket.on('deadline:requested', handleUpdate);
    socket.on('deadline:responded', handleUpdate);

    return () => {
      socket.off('deadline:requested', handleUpdate);
      socket.off('deadline:responded', handleUpdate);
    };
  }, [socket, fetchData]);

  // Handle open review modal
  const handleOpenReview = (ext: DeadlineExtension) => {
    setReviewingExtension(ext);
    setIsReviewModalOpen(true);
  };

  const handleReviewSuccess = () => {
    setIsReviewModalOpen(false);
    setReviewingExtension(null);
    fetchData();
  };

  // Người dùng có quyền xét duyệt nếu là Admin, PM, hoặc là Quản lý phụ (LEAD) có đơn cần duyệt trong dự án
  const hasReviewPermission = useMemo(() => {
    if (isAdmin || isPM) return true;
    return allExtensions.some((ext) => ext.requesterId !== user?.id);
  }, [isAdmin, isPM, allExtensions, user]);

  // Pending count for PM / Lead badge
  const pendingCount = useMemo(() => {
    return allExtensions.filter(
      (e) => e.status === ExtensionStatus.PENDING && (isAdmin || isPM || e.requesterId !== user?.id),
    ).length;
  }, [allExtensions, isAdmin, isPM, user]);

  // Table Columns Definition
  const buildColumns = (isMyTab = false): ColumnsType<DeadlineExtension> => [
    {
      title: t('extensions.col_task_project'),
      key: 'task',
      render: (_: any, record: DeadlineExtension) => (
        <Space direction="vertical" size={2}>
          <Text
            strong
            style={{ color: '#0f172a', cursor: 'pointer' }}
            onClick={() => navigate(`/tasks?taskId=${record.taskId}`)}
          >
            {record.task?.title || t('tasks.title')}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('extensions.project_prefix')} {record.task?.project?.name || '---'}
          </Text>
        </Space>
      ),
    },
    ...(!isMyTab
      ? [
          {
            title: t('extensions.col_requester'),
            key: 'requester',
            width: 200,
            render: (_: any, record: DeadlineExtension) => (
              <UserAvatar
                avatarUrl={record.requester?.avatarUrl}
                fullName={record.requester?.fullName || '---'}
                role={record.requester?.role}
                size="small"
                showName={true}
              />
            ),
          },
        ]
      : []),
    {
      title: t('extensions.col_current_due'),
      dataIndex: 'currentDueDate',
      key: 'currentDueDate',
      width: 130,
      render: (d: string) => (
        <Text type="secondary" style={{ fontSize: 13 }}>
          {d ? dayjs(d).format('DD/MM/YYYY') : t('extensions.no_due_date')}
        </Text>
      ),
    },
    {
      title: t('extensions.col_proposed_due'),
      dataIndex: 'proposedDueDate',
      key: 'proposedDueDate',
      width: 140,
      render: (d: string) => (
        <Text strong style={{ color: '#2563eb', fontSize: 13 }}>
          {d ? dayjs(d).format('DD/MM/YYYY') : '---'}
        </Text>
      ),
    },
    {
      title: t('extensions.col_reason'),
      dataIndex: 'reason',
      key: 'reason',
      ellipsis: true,
      render: (reason: string, record: DeadlineExtension) => (
        <Space direction="vertical" size={2}>
          <Paragraph
            ellipsis={{ rows: 2, tooltip: reason }}
            style={{ margin: 0, fontSize: 13, color: '#334155' }}
          >
            {reason}
          </Paragraph>
          {record.note && (
            <Text type="secondary" italic style={{ fontSize: 11 }}>
              {t('extensions.feedback_prefix')} {record.note}
            </Text>
          )}
        </Space>
      ),
    },
    {
      title: t('extensions.col_status'),
      dataIndex: 'status',
      key: 'status',
      width: 140,
      render: (status: any) => <ExtensionStatusTag status={status} />,
    },
    {
      title: t('extensions.col_created_at'),
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 140,
      render: (d: string) => (
        <Text type="secondary" style={{ fontSize: 12 }}>
          {d ? dayjs(d).format('DD/MM/YYYY HH:mm') : '---'}
        </Text>
      ),
    },
    {
      title: t('extensions.col_actions'),
      key: 'actions',
      width: 110,
      align: 'center',
      render: (_: any, record: DeadlineExtension) => {
        const isPending = record.status === ExtensionStatus.PENDING;
        const canReviewThis =
          hasReviewPermission &&
          (isAdmin || isPM || record.requesterId !== user?.id);

        if (canReviewThis && isPending && !isMyTab) {
          return (
            <Button
              type="primary"
              size="small"
              onClick={() => handleOpenReview(record)}
              style={{ fontSize: 12, borderRadius: 6 }}
            >
              {t('extensions.review_btn')}
            </Button>
          );
        }
        return (
          <Button
            size="small"
            icon={<EyeOutlined />}
            onClick={() => handleOpenReview(record)}
            style={{ fontSize: 12, borderRadius: 6 }}
          >
            {t('extensions.view_btn')}
          </Button>
        );
      },
    },
  ];

  // Filter pending items
  const pendingItems = useMemo(() => {
    return allExtensions.filter(
      (e) => e.status === ExtensionStatus.PENDING && (isAdmin || isPM || e.requesterId !== user?.id),
    );
  }, [allExtensions, isAdmin, isPM, user]);

  return (
    <div>
      {/* 1. Page Header */}
      <PageHeader
        title={t('extensions.title')}
        description={t('extensions.description')}
        breadcrumbs={[
          { title: t('nav.dashboard'), href: '/dashboard' },
          { title: t('extensions.title') },
        ]}
        extra={
          <Button
            icon={<ReloadOutlined spin={loading} />}
            onClick={fetchData}
            style={{ borderRadius: 8 }}
          >
            {t('extensions.refresh_btn')}
          </Button>
        }
      />

      {/* 2. Filter Bar */}
      <Card
        style={{
          borderRadius: 10,
          border: '1px solid #e2e8f0',
          marginBottom: 20,
          boxShadow: 'none',
        }}
        styles={{ body: { padding: '14px 18px' } }}
      >
        <Row gutter={[16, 12]} align="middle" justify="space-between">
          <Col xs={24} sm={12} md={10}>
            <Space size={10} style={{ width: '100%' }} wrap>
              <Text strong style={{ fontSize: 13, color: '#475569' }}>
                {t('extensions.filter_project')}
              </Text>
              <Select
                placeholder={t('extensions.all_projects')}
                allowClear
                value={selectedProjectId}
                onChange={(val) => setSelectedProjectId(val)}
                style={{ minWidth: 220 }}
                options={projects.map((p) => ({
                  value: p.id,
                  label: p.name,
                }))}
              />
            </Space>
          </Col>

          {activeTab === 'all' && (
            <Col xs={24} sm={12} md={8}>
              <Space size={10} style={{ width: '100%', justifyContent: 'flex-end' }}>
                <Text strong style={{ fontSize: 13, color: '#475569' }}>
                  {t('extensions.filter_status')}
                </Text>
                <Select
                  placeholder={t('extensions.all_statuses')}
                  allowClear
                  value={selectedStatus}
                  onChange={(val) => setSelectedStatus(val)}
                  style={{ width: 170 }}
                  options={[
                    { value: ExtensionStatus.PENDING, label: t('common.status.pending') },
                    { value: ExtensionStatus.APPROVED, label: t('common.status.approved') },
                    { value: ExtensionStatus.REJECTED, label: t('common.status.rejected') },
                  ]}
                />
              </Space>
            </Col>
          )}
        </Row>
      </Card>

      {/* 3. Main Tabs & Tables */}
      <Card
        style={{
          borderRadius: 10,
          border: '1px solid #e2e8f0',
          boxShadow: 'none',
        }}
        styles={{ body: { padding: '16px 20px' } }}
      >
        <Tabs
          activeKey={activeTab}
          onChange={(key) => {
            setActiveTab(key);
            setSearchParams({ tab: key });
          }}
          items={[
            ...(hasReviewPermission
              ? [
                  {
                    key: 'pending',
                    label: (
                      <Space size={6}>
                        <ClockCircleOutlined />
                        <span>{t('extensions.tab_pending')}</span>
                        {pendingCount > 0 && (
                          <Badge
                            count={pendingCount}
                            style={{ backgroundColor: '#f59e0b' }}
                            size="small"
                          />
                        )}
                      </Space>
                    ),
                    children: (
                      <div>
                        {pendingCount === 0 && !loading ? (
                          <Empty
                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                            description={t('extensions.empty_pending')}
                          />
                        ) : (
                          <Table
                            columns={buildColumns(false)}
                            dataSource={pendingItems}
                            rowKey="id"
                            loading={loading}
                            pagination={{ pageSize: 10 }}
                          />
                        )}
                      </div>
                    ),
                  },
                  {
                    key: 'all',
                    label: (
                      <Space size={6}>
                        <FilterOutlined />
                        <span>{t('extensions.tab_all', { count: allExtensions.length })}</span>
                      </Space>
                    ),
                    children: (
                      <Table
                        columns={buildColumns(false)}
                        dataSource={allExtensions}
                        rowKey="id"
                        loading={loading}
                        pagination={{ pageSize: 10 }}
                        locale={{ emptyText: <Empty description={t('extensions.empty_all')} /> }}
                      />
                    ),
                  },
                ]
              : []),
            {
              key: 'my',
              label: (
                <Space size={6}>
                  <CheckCircleOutlined />
                  <span>{t('extensions.tab_my', { count: myExtensions.length })}</span>
                </Space>
              ),
              children: (
                <Table
                  columns={buildColumns(true)}
                  dataSource={myExtensions}
                  rowKey="id"
                  loading={loading}
                  pagination={{ pageSize: 10 }}
                  locale={{ emptyText: <Empty description={t('extensions.empty_my')} /> }}
                />
              ),
            },
          ]}
        />
      </Card>

      {/* Review / Details Modal */}
      {reviewingExtension && (
        <ReviewExtensionModal
          open={isReviewModalOpen}
          onCancel={() => {
            setIsReviewModalOpen(false);
            setReviewingExtension(null);
          }}
          onSuccess={handleReviewSuccess}
          extension={reviewingExtension}
          canReview={
            reviewingExtension.status === ExtensionStatus.PENDING &&
            (isAdmin || isPM || reviewingExtension.requesterId !== user?.id)
          }
        />
      )}
    </div>
  );
};
export default DeadlineExtensionsPage;
