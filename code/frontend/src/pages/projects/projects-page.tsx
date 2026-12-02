import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Table,
  Button,
  Input,
  Select,
  Space,
  Row,
  Col,
  Typography,
  Popconfirm,
  Tooltip,
  Segmented,
  Pagination,
  Skeleton,
  Avatar,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  PlusOutlined,
  SearchOutlined,
  EditOutlined,
  DeleteOutlined,
  EyeOutlined,
  AppstoreOutlined,
  BarsOutlined,
  ProjectOutlined,
  CalendarOutlined,
  UsergroupAddOutlined,
  ClearOutlined,
  ClockCircleFilled,
  ExclamationCircleFilled,
} from '@ant-design/icons';
import { projectService } from '../../services/project.service';
import {
  ProjectStatus,
  type Project,
} from '../../types/project';
import { UserRole } from '../../types/auth';
import { useAuth } from '../../hooks/use-auth';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '../../components/common/page-header';
import { UserAvatar } from '../../components/common/user-avatar';
import { ProjectStatusTag } from '../../components/features/projects/project-status-tag';
import { ProjectCard } from '../../components/features/projects/project-card';
import { ProjectFormModal } from '../../components/features/projects/project-form-modal';
import { getProjectDeadlineInfo } from '../../utils/project.helper';

const { Text } = Typography;

export const ProjectsPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, role } = useAuth();

  const isAdmin = role === UserRole.ADMIN;
  const isPM = role === UserRole.PM;
  const isMember = role === UserRole.MEMBER;

  const urlStatus = searchParams.get('status') as ProjectStatus | null;
  const initialStatus =
    urlStatus && Object.values(ProjectStatus).includes(urlStatus)
      ? urlStatus
      : undefined;

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalItems, setTotalItems] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | undefined>(initialStatus);
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const res = await projectService.getProjects({
        page: currentPage,
        limit: pageSize,
        search: searchTerm.trim() || undefined,
        status: statusFilter,
      });
      setProjects(res.data.data);
      setTotalItems(res.data.meta.totalItems);
    } catch (error: any) {
      message.error(
        error.response?.data?.message || t('common.messages.network_error'),
      );
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageSize, searchTerm, statusFilter, t]);

  // Đồng bộ searchParams vào statusFilter khi URL thay đổi
  useEffect(() => {
    const s = searchParams.get('status') as ProjectStatus | null;
    if (s && Object.values(ProjectStatus).includes(s)) {
      setStatusFilter(s);
      setCurrentPage(1);
    } else if (!s && searchParams.has('status')) {
      setStatusFilter(undefined);
      setCurrentPage(1);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  const handleStatusChange = (value: ProjectStatus | undefined) => {
    setStatusFilter(value);
    setCurrentPage(1);
    const nextParams = new URLSearchParams(searchParams);
    if (value) {
      nextParams.set('status', value);
    } else {
      nextParams.delete('status');
    }
    setSearchParams(nextParams, { replace: true });
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilter(undefined);
    setCurrentPage(1);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('status');
    setSearchParams(nextParams, { replace: true });
  };

  const handleDelete = async (id: number) => {
    try {
      await projectService.deleteProject(id);
      message.success(t('common.messages.delete_success'));
      fetchProjects();
    } catch (error: any) {
      message.error(
        error.response?.data?.message || t('common.messages.network_error'),
      );
    }
  };

  const canCreate = isAdmin || isPM;
  const canEdit = (project: Project) => isAdmin || project.managerId === user?.id;
  const canDelete = isAdmin;

  // Tiêu đề trang theo Role
  const pageTitle = isMember || isPM ? t('nav.items.my_projects') : t('projects.title');
  const pageSubtitle = isMember
    ? (isEn ? 'Track projects you participate in' : 'Theo dõi các dự án bạn đang tham gia')
    : isPM
      ? (isEn ? 'Manage and track projects you are responsible for' : 'Quản lý và theo dõi các dự án bạn phụ trách')
      : t('projects.description');

  // Cột bảng dữ liệu
  const columns: ColumnsType<Project> = [
    {
      title: t('projects.form.name_label'),
      dataIndex: 'name',
      key: 'name',
      render: (name: string, record: Project) => (
        <div style={{ maxWidth: 360 }}>
          <Text
            strong
            style={{
              color: '#0f172a',
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 600,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              lineHeight: 1.4,
            }}
            onClick={() => navigate(`/projects/${record.id}`)}
          >
            {name}
          </Text>
          {record.description && (
            <Tooltip title={record.description}>
              <Text
                type="secondary"
                style={{
                  fontSize: 12,
                  color: '#64748b',
                  display: 'block',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  marginTop: 2,
                }}
              >
                {record.description}
              </Text>
            </Tooltip>
          )}
        </div>
      ),
    },
    {
      title: t('projects.form.pm_label'),
      dataIndex: 'manager',
      key: 'manager',
      width: 200,
      render: (_, record: Project) =>
        record.manager ? (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, maxWidth: 190 }}>
            <UserAvatar
              fullName={record.manager.fullName}
              avatarUrl={record.manager.avatarUrl}
              role={record.manager.role}
              size={26}
              showName={false}
            />
            <div style={{ minWidth: 0, lineHeight: 1.25 }}>
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: 500,
                  color: '#0f172a',
                  display: 'block',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {record.manager.fullName}
              </Text>
              {record.manager.email && (
                <Text
                  type="secondary"
                  style={{
                    fontSize: 11,
                    color: '#94a3b8',
                    display: 'block',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {record.manager.email}
                </Text>
              )}
            </div>
          </div>
        ) : (
          <Text type="secondary" style={{ fontSize: 13, color: '#94a3b8' }}>
            {isEn ? 'Unassigned' : 'Chưa chỉ định'}
          </Text>
        ),
    },
    {
      title: t('projects.form.status_label'),
      dataIndex: 'status',
      key: 'status',
      width: 140,
      render: (status: ProjectStatus) => <ProjectStatusTag status={status} />,
    },
    {
      title: t('common.dates.due_date'),
      key: 'timeline',
      width: 190,
      render: (_, record: Project) => {
        const start = record.startDate
          ? new Date(record.startDate).toLocaleDateString(isEn ? 'en-US' : 'vi-VN')
          : '---';
        const deadline = getProjectDeadlineInfo(record.dueDate, record.status, isEn);

        return (
          <div style={{ fontSize: 12, lineHeight: 1.4 }}>
            <div
              style={{
                color:
                  deadline.type === 'danger'
                    ? '#ef4444'
                    : deadline.type === 'warning'
                      ? '#d97706'
                      : '#475569',
                fontWeight: deadline.type !== 'normal' ? 600 : 400,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              {deadline.type === 'danger' ? (
                <ClockCircleFilled style={{ color: '#ef4444' }} />
              ) : deadline.type === 'warning' ? (
                <ExclamationCircleFilled style={{ color: '#f59e0b' }} />
              ) : (
                <CalendarOutlined style={{ color: '#94a3b8' }} />
              )}
              <span>
                {start} → {deadline.formatted}
              </span>
              {deadline.label && (
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 600,
                    padding: '0 4px',
                    borderRadius: 3,
                    backgroundColor: deadline.type === 'danger' ? '#fef2f2' : '#fffbeb',
                    color: deadline.type === 'danger' ? '#dc2626' : '#d97706',
                    border: deadline.type === 'danger' ? '1px solid #fecaca' : '1px solid #fde68a',
                  }}
                >
                  {deadline.label}
                </span>
              )}
            </div>
          </div>
        );
      },
    },
    {
      title: t('projects.tabs.members'),
      key: 'members',
      width: 170,
      render: (_, record: Project) => {
        const membersList = record.members || [];
        const count = membersList.length || record.membersCount || 0;
        return (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              whiteSpace: 'nowrap',
            }}
          >
            {membersList.length > 0 ? (
              <Avatar.Group
                maxCount={3}
                maxStyle={{
                  color: '#475569',
                  backgroundColor: '#f1f5f9',
                  fontSize: 11,
                  fontWeight: 600,
                  border: '1.5px solid #ffffff',
                }}
                size={26}
              >
                {membersList.map((m) => {
                  const u = m.user;
                  const name = u?.fullName || `Thành viên #${m.userId}`;
                  return (
                    <Tooltip key={m.id} title={`${name} (${m.roleInProject})`}>
                      <span>
                        <UserAvatar
                          fullName={name}
                          avatarUrl={u?.avatarUrl}
                          role={u?.role}
                          size={26}
                          showName={false}
                        />
                      </span>
                    </Tooltip>
                  );
                })}
              </Avatar.Group>
            ) : (
              <UsergroupAddOutlined style={{ color: '#94a3b8', fontSize: 14 }} />
            )}
            <Text
              style={{
                fontSize: 12,
                color: '#475569',
                fontWeight: 500,
                whiteSpace: 'nowrap',
              }}
            >
              {count} {isEn ? 'members' : 'thành viên'}
            </Text>
          </div>
        );
      },
    },
    {
      title: t('common.actions.detail'),
      key: 'actions',
      width: 110,
      align: 'right',
      render: (_, record: Project) => (
        <Space size={2}>
          <Tooltip title={isEn ? 'View Details' : 'Xem chi tiết dự án'}>
            <Button
              type="text"
              size="small"
              icon={<EyeOutlined style={{ color: '#2563eb' }} />}
              onClick={() => navigate(`/projects/${record.id}`)}
            />
          </Tooltip>

          {canEdit(record) && (
            <Tooltip title={isEn ? 'Edit Project' : 'Chỉnh sửa dự án'}>
              <Button
                type="text"
                size="small"
                icon={<EditOutlined style={{ color: '#64748b' }} />}
                onClick={() => {
                  setSelectedProject(record);
                  setIsModalOpen(true);
                }}
              />
            </Tooltip>
          )}

          {canDelete && (
            <Tooltip title={isEn ? 'Delete Project' : 'Xóa dự án'}>
              <Popconfirm
                title={isEn ? 'Delete Project Confirmation' : 'Xác nhận xóa dự án'}
                description={
                  isEn
                    ? `Are you sure you want to delete project "${record.name}"? All associated data will be removed.`
                    : `Bạn có chắc muốn xóa dự án "${record.name}"? Dữ liệu liên quan sẽ bị xóa vĩnh viễn.`
                }
                onConfirm={() => handleDelete(record.id)}
                okText={t('common.actions.delete')}
                cancelText={t('common.actions.cancel')}
                okButtonProps={{ danger: true }}
              >
                <Button
                  type="text"
                  size="small"
                  danger
                  icon={<DeleteOutlined style={{ color: '#ef4444' }} />}
                />
              </Popconfirm>
            </Tooltip>
          )}
        </Space>
      ),
    },
  ];

  const isFiltering = Boolean(searchTerm.trim() || statusFilter);

  return (
    <div>
      {/* 1. Header (Compact, Modern SaaS) */}
      <PageHeader
        title={pageTitle}
        description={pageSubtitle}
        extra={
          canCreate ? (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => {
                setSelectedProject(null);
                setIsModalOpen(true);
              }}
              style={{
                backgroundColor: '#2563eb',
                borderColor: '#2563eb',
                fontWeight: 500,
                borderRadius: 6,
              }}
            >
              {t('projects.new_project')}
            </Button>
          ) : undefined
        }
      />

      {/* 2. Filter Bar */}
      <div
        style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: 8,
          padding: '14px 16px',
          marginBottom: 16,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        {/* Row 1: Search */}
        <Input
          placeholder={t('projects.search_placeholder')}
          prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
          allowClear
          value={searchTerm}
          onChange={(e) => handleSearch(e.target.value)}
          style={{ maxWidth: 420, borderRadius: 6 }}
        />

        {/* Row 2: Status & Reset Filter */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <Space wrap size={10}>
            <Select
              placeholder={t('projects.filter_status')}
              allowClear
              value={statusFilter}
              onChange={handleStatusChange}
              style={{ width: 170 }}
            >
              <Select.Option value={ProjectStatus.PLANNING}>
                {t('common.status.planning')}
              </Select.Option>
              <Select.Option value={ProjectStatus.IN_PROGRESS}>
                {t('common.status.in_progress')}
              </Select.Option>
              <Select.Option value={ProjectStatus.COMPLETED}>
                {t('common.status.completed')}
              </Select.Option>
              <Select.Option value={ProjectStatus.ON_HOLD}>
                {t('common.status.on_hold')}
              </Select.Option>
              <Select.Option value={ProjectStatus.CANCELLED}>
                {t('common.status.cancelled')}
              </Select.Option>
            </Select>
          </Space>

          {isFiltering && (
            <Button
              type="text"
              icon={<ClearOutlined />}
              onClick={handleResetFilters}
              style={{ color: '#64748b', fontSize: 13 }}
            >
              {t('common.actions.reset')}
            </Button>
          )}
        </div>
      </div>

      {/* 3. Toolbar: Project count & View Switcher */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 12,
          padding: '0 2px',
        }}
      >
        <Text style={{ fontSize: 13, color: '#64748b', fontWeight: 500 }}>
          {totalItems} {isEn ? 'projects' : 'dự án'}
        </Text>

        <Segmented
          value={viewMode}
          onChange={(val) => setViewMode(val as 'table' | 'grid')}
          options={[
            {
              value: 'table',
              icon: <BarsOutlined />,
              label: isEn ? 'Table' : 'Dạng bảng',
            },
            {
              value: 'grid',
              icon: <AppstoreOutlined />,
              label: isEn ? 'Grid' : 'Dạng thẻ',
            },
          ]}
        />
      </div>

      {/* 4. Dạng Bảng (Table View) */}
      {viewMode === 'table' ? (
        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: 8,
            overflow: 'hidden',
          }}
        >
          <Table
            columns={columns}
            dataSource={projects}
            rowKey="id"
            loading={loading}
            locale={{
              emptyText: (
                <div style={{ padding: '36px 0', textAlign: 'center' }}>
                  <Text
                    strong
                    style={{ fontSize: 15, color: '#0f172a', display: 'block', marginBottom: 6 }}
                  >
                    {isFiltering ? 'Không tìm thấy dự án phù hợp' : 'Chưa có dự án'}
                  </Text>
                  <Text type="secondary" style={{ fontSize: 13, color: '#64748b', display: 'block', marginBottom: 16 }}>
                    {isFiltering
                      ? 'Vui lòng thử điều chỉnh lại từ khóa hoặc bộ lọc trạng thái.'
                      : 'Hiện chưa có dự án nào trong hệ thống.'}
                  </Text>
                  {isFiltering ? (
                    <Button onClick={handleResetFilters}>Đặt lại bộ lọc</Button>
                  ) : canCreate ? (
                    <Button
                      type="primary"
                      icon={<PlusOutlined />}
                      onClick={() => {
                        setSelectedProject(null);
                        setIsModalOpen(true);
                      }}
                      style={{ backgroundColor: '#2563eb', borderColor: '#2563eb' }}
                    >
                      Tạo dự án mới
                    </Button>
                  ) : null}
                </div>
              ),
            }}
            pagination={{
              current: currentPage,
              pageSize,
              total: totalItems,
              showSizeChanger: true,
              pageSizeOptions: ['10', '20', '50'],
              showTotal: (total, range) =>
                `Hiển thị ${range[0]}–${range[1]} trên tổng số ${total} dự án`,
              onChange: (page, size) => {
                setCurrentPage(page);
                setPageSize(size);
              },
            }}
            scroll={{ x: 950 }}
          />
        </div>
      ) : (
        /* 5. Dạng Thẻ (Grid Cards View) */
        <div>
          {loading ? (
            <Row gutter={[16, 16]}>
              {Array.from({ length: 6 }).map((_, index) => (
                <Col xs={24} md={12} lg={8} key={index}>
                  <div
                    style={{
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: 8,
                      padding: 16,
                      height: 200,
                    }}
                  >
                    <Skeleton active paragraph={{ rows: 4 }} />
                  </div>
                </Col>
              ))}
            </Row>
          ) : projects.length === 0 ? (
            <div
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: 8,
                padding: '48px 24px',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 28,
                  backgroundColor: '#eff6ff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 16px auto',
                }}
              >
                <ProjectOutlined style={{ fontSize: 28, color: '#2563eb' }} />
              </div>
              <Text
                strong
                style={{ fontSize: 16, color: '#0f172a', display: 'block', marginBottom: 6 }}
              >
                {isFiltering ? 'Không tìm thấy dự án phù hợp' : 'Chưa có dự án'}
              </Text>
              <Text
                type="secondary"
                style={{ fontSize: 13, color: '#64748b', display: 'block', marginBottom: 20 }}
              >
                {isFiltering
                  ? 'Vui lòng thử điều chỉnh lại từ khóa hoặc bộ lọc trạng thái.'
                  : 'Hiện chưa có dự án nào trong hệ thống.'}
              </Text>
              {isFiltering ? (
                <Button onClick={handleResetFilters}>Đặt lại bộ lọc</Button>
              ) : canCreate ? (
                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  onClick={() => {
                    setSelectedProject(null);
                    setIsModalOpen(true);
                  }}
                  style={{ backgroundColor: '#2563eb', borderColor: '#2563eb' }}
                >
                  Tạo dự án mới
                </Button>
              ) : null}
            </div>
          ) : (
            <>
              <Row gutter={[16, 16]}>
                {projects.map((item) => (
                  <Col xs={24} md={12} lg={8} key={item.id}>
                    <ProjectCard
                      project={item}
                      onView={(id) => navigate(`/projects/${id}`)}
                      onEdit={(p) => {
                        setSelectedProject(p);
                        setIsModalOpen(true);
                      }}
                      onDelete={handleDelete}
                      canEdit={canEdit(item)}
                      canDelete={canDelete}
                    />
                  </Col>
                ))}
              </Row>

              {totalItems > pageSize && (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    marginTop: 20,
                    padding: '8px 0',
                  }}
                >
                  <Pagination
                    current={currentPage}
                    pageSize={pageSize}
                    total={totalItems}
                    showSizeChanger
                    pageSizeOptions={['10', '20', '50']}
                    showTotal={(total, range) =>
                      `Hiển thị ${range[0]}–${range[1]} trên tổng số ${total} dự án`
                    }
                    onChange={(page, size) => {
                      setCurrentPage(page);
                      setPageSize(size);
                    }}
                  />
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Modal Tạo / Chỉnh sửa dự án */}
      <ProjectFormModal
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        onSuccess={() => {
          setIsModalOpen(false);
          fetchProjects();
        }}
        initialData={selectedProject}
        currentUserRole={role || undefined}
      />
    </div>
  );
};
export default ProjectsPage;
