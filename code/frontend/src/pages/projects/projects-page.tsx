import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card,
  Table,
  Button,
  Input,
  Select,
  Tag,
  Space,
  Row,
  Col,
  Typography,
  Popconfirm,
  Tooltip,
  Segmented,
  message,
  Empty,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  PlusOutlined,
  SearchOutlined,
  EditOutlined,
  DeleteOutlined,
  EyeOutlined,
  ReloadOutlined,
  AppstoreOutlined,
  BarsOutlined,
  ProjectOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
  UsergroupAddOutlined,
  CalendarOutlined,
} from '@ant-design/icons';
import { projectService } from '../../services/project.service';
import {
  ProjectStatus,
  type Project,
} from '../../types/project';
import { UserRole } from '../../types/auth';
import { useAuth } from '../../hooks/use-auth';
import { PageHeader } from '../../components/common/page-header';
import { UserAvatar } from '../../components/common/user-avatar';
import { ProjectStatusTag } from '../../components/features/projects/project-status-tag';
import { ProjectFormModal } from '../../components/features/projects/project-form-modal';

const { Text, Title, Paragraph } = Typography;

export const ProjectsPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, role } = useAuth();

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalItems, setTotalItems] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | undefined>(undefined);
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
        error.response?.data?.message || 'Không thể tải danh sách dự án',
      );
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageSize, searchTerm, statusFilter]);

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
  };

  const handleDelete = async (id: number) => {
    try {
      await projectService.deleteProject(id);
      message.success('Đã xóa dự án thành công');
      fetchProjects();
    } catch (error: any) {
      message.error(
        error.response?.data?.message || 'Không thể xóa dự án này',
      );
    }
  };

  // Quick statistics calculation
  const stats = useMemo(() => {
    const total = totalItems;
    const inProgress = projects.filter(
      (p) => p.status === ProjectStatus.IN_PROGRESS,
    ).length;
    const planning = projects.filter(
      (p) => p.status === ProjectStatus.PLANNING,
    ).length;
    const completed = projects.filter(
      (p) => p.status === ProjectStatus.COMPLETED,
    ).length;

    return { total, inProgress, planning, completed };
  }, [projects, totalItems]);

  const canCreate = role === UserRole.ADMIN || role === UserRole.PM;
  const canEdit = (project: Project) =>
    role === UserRole.ADMIN || project.managerId === user?.id;
  const canDelete = role === UserRole.ADMIN;

  const columns: ColumnsType<Project> = [
    {
      title: 'Mã Dự Án',
      dataIndex: 'code',
      key: 'code',
      width: 130,
      render: (code: string) => (
        <Tag
          style={{
            fontFamily: 'monospace',
            fontWeight: 600,
            fontSize: 12,
            padding: '2px 8px',
            backgroundColor: '#f1f5f9',
            borderColor: '#cbd5e1',
            color: '#334155',
          }}
        >
          {code}
        </Tag>
      ),
    },
    {
      title: 'Tên Dự Án',
      dataIndex: 'name',
      key: 'name',
      render: (name: string, record: Project) => (
        <div style={{ maxWidth: 320 }}>
          <Text
            strong
            style={{
              color: '#0f172a',
              cursor: 'pointer',
              fontSize: 14,
              display: 'block',
            }}
            onClick={() => navigate(`/projects/${record.id}`)}
          >
            {name}
          </Text>
          {record.description && (
            <Tooltip title={record.description}>
              <Text
                type="secondary"
                ellipsis
                style={{ fontSize: 12, color: '#64748b', display: 'block' }}
              >
                {record.description}
              </Text>
            </Tooltip>
          )}
        </div>
      ),
    },
    {
      title: 'Quản Lý (PM)',
      dataIndex: 'manager',
      key: 'manager',
      width: 220,
      render: (_, record: Project) =>
        record.manager ? (
          <UserAvatar
            fullName={record.manager.fullName}
            avatarUrl={record.manager.avatarUrl}
            subtitle={record.manager.email}
            role={record.manager.role}
            size="small"
          />
        ) : (
          <Text type="secondary">Chưa chỉ định</Text>
        ),
    },
    {
      title: 'Trạng Thái',
      dataIndex: 'status',
      key: 'status',
      width: 140,
      render: (status: ProjectStatus) => <ProjectStatusTag status={status} />,
    },
    {
      title: 'Thời Hạn',
      key: 'timeline',
      width: 190,
      render: (_, record: Project) => {
        const start = record.startDate
          ? new Date(record.startDate).toLocaleDateString('vi-VN')
          : '---';
        const due = record.dueDate
          ? new Date(record.dueDate).toLocaleDateString('vi-VN')
          : '---';

        return (
          <div style={{ fontSize: 12, lineHeight: 1.3 }}>
            <div style={{ color: '#475569' }}>
              <CalendarOutlined style={{ marginRight: 6, color: '#94a3b8' }} />
              <span>{start} - {due}</span>
            </div>
          </div>
        );
      },
    },
    {
      title: 'Thành Viên',
      key: 'members',
      width: 120,
      align: 'center',
      render: (_, record: Project) => {
        const count = record.members?.length || record.membersCount || 0;
        return (
          <Space orientation="horizontal" size={6}>
            <UsergroupAddOutlined style={{ color: '#64748b' }} />
            <Text strong style={{ color: '#0f172a', fontSize: 13 }}>
              {count}
            </Text>
          </Space>
        );
      },
    },
    {
      title: 'Thao Tác',
      key: 'actions',
      width: 130,
      align: 'right',
      render: (_, record: Project) => (
        <Space size={4}>
          <Tooltip title="Xem chi tiết dự án">
            <Button
              type="text"
              size="small"
              icon={<EyeOutlined style={{ color: '#1677ff' }} />}
              onClick={() => navigate(`/projects/${record.id}`)}
            />
          </Tooltip>

          {canEdit(record) && (
            <Tooltip title="Chỉnh sửa dự án">
              <Button
                type="text"
                size="small"
                icon={<EditOutlined style={{ color: '#d97706' }} />}
                onClick={() => {
                  setSelectedProject(record);
                  setIsModalOpen(true);
                }}
              />
            </Tooltip>
          )}

          {canDelete && (
            <Tooltip title="Xóa dự án">
              <Popconfirm
                title="Xác nhận xóa dự án"
                description={`Bạn có chắc chắn muốn xóa dự án "${record.name}"? Dữ liệu liên quan sẽ bị xóa vĩnh viễn.`}
                onConfirm={() => handleDelete(record.id)}
                okText="Xóa"
                cancelText="Hủy"
                okButtonProps={{ danger: true }}
              >
                <Button
                  type="text"
                  size="small"
                  danger
                  icon={<DeleteOutlined />}
                />
              </Popconfirm>
            </Tooltip>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Quản Lý Danh Mục Dự Án"
        description="Theo dõi vòng đời phát triển dự án, tiến độ hoàn thành và phân bổ nhân sự toàn doanh nghiệp."
        breadcrumbs={[
          { title: 'Trang chủ', href: '/dashboard' },
          { title: 'Quản lý dự án' },
        ]}
        extra={
          <Space>
            <Button
              icon={<ReloadOutlined />}
              onClick={() => fetchProjects()}
              loading={loading}
            >
              Làm mới
            </Button>
            {canCreate && (
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => {
                  setSelectedProject(null);
                  setIsModalOpen(true);
                }}
                style={{
                  background: '#1677ff',
                  boxShadow: '0 2px 4px rgba(22,119,255,0.2)',
                }}
              >
                Tạo Dự Án Mới
              </Button>
            )}
          </Space>
        }
      />

      {/* Metric Cards Row */}
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        <Col xs={12} sm={6}>
          <Card
            bordered={false}
            style={{
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              background: '#ffffff',
            }}
            styles={{ body: { padding: '16px' } }}
          >
            <Space align="center" size={12}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 8,
                  background: '#eff6ff',
                  color: '#2563eb',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 20,
                }}
              >
                <ProjectOutlined />
              </div>
              <div>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  Tổng số dự án
                </Text>
                <Title level={4} style={{ margin: 0, color: '#0f172a' }}>
                  {stats.total}
                </Title>
              </div>
            </Space>
          </Card>
        </Col>

        <Col xs={12} sm={6}>
          <Card
            bordered={false}
            style={{
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              background: '#ffffff',
            }}
            styles={{ body: { padding: '16px' } }}
          >
            <Space align="center" size={12}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 8,
                  background: '#eff6ff',
                  color: '#1d4ed8',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 20,
                }}
              >
                <ClockCircleOutlined />
              </div>
              <div>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  Đang thực hiện
                </Text>
                <Title level={4} style={{ margin: 0, color: '#1d4ed8' }}>
                  {stats.inProgress}
                </Title>
              </div>
            </Space>
          </Card>
        </Col>

        <Col xs={12} sm={6}>
          <Card
            bordered={false}
            style={{
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              background: '#ffffff',
            }}
            styles={{ body: { padding: '16px' } }}
          >
            <Space align="center" size={12}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 8,
                  background: '#f0f9ff',
                  color: '#0284c7',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 20,
                }}
              >
                <CalendarOutlined />
              </div>
              <div>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  Đang lập kế hoạch
                </Text>
                <Title level={4} style={{ margin: 0, color: '#0284c7' }}>
                  {stats.planning}
                </Title>
              </div>
            </Space>
          </Card>
        </Col>

        <Col xs={12} sm={6}>
          <Card
            bordered={false}
            style={{
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              background: '#ffffff',
            }}
            styles={{ body: { padding: '16px' } }}
          >
            <Space align="center" size={12}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 8,
                  background: '#f0fdf4',
                  color: '#16a34a',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 20,
                }}
              >
                <CheckCircleOutlined />
              </div>
              <div>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  Đã hoàn thành
                </Text>
                <Title level={4} style={{ margin: 0, color: '#16a34a' }}>
                  {stats.completed}
                </Title>
              </div>
            </Space>
          </Card>
        </Col>
      </Row>

      {/* Main Filter & Action Card */}
      <Card
        bordered={false}
        style={{
          borderRadius: 8,
          border: '1px solid #e2e8f0',
          background: '#ffffff',
        }}
        styles={{ body: { padding: '20px' } }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            marginBottom: 20,
          }}
        >
          <Space size={12} wrap>
            <Input
              placeholder="Tìm kiếm theo tên hoặc mã dự án..."
              prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
              allowClear
              value={searchTerm}
              onChange={(e) => handleSearch(e.target.value)}
              style={{ width: 280 }}
            />

            <Select
              placeholder="Lọc theo trạng thái"
              allowClear
              value={statusFilter}
              onChange={handleStatusChange}
              style={{ width: 170 }}
            >
              <Select.Option value={ProjectStatus.PLANNING}>
                Lập kế hoạch
              </Select.Option>
              <Select.Option value={ProjectStatus.IN_PROGRESS}>
                Đang thực hiện
              </Select.Option>
              <Select.Option value={ProjectStatus.COMPLETED}>
                Hoàn thành
              </Select.Option>
              <Select.Option value={ProjectStatus.ON_HOLD}>
                Tạm dừng
              </Select.Option>
              <Select.Option value={ProjectStatus.CANCELLED}>
                Đã hủy
              </Select.Option>
            </Select>
          </Space>

          <Segmented
            value={viewMode}
            onChange={(val) => setViewMode(val as 'table' | 'grid')}
            options={[
              {
                value: 'table',
                icon: <BarsOutlined />,
                label: 'Dạng Bảng',
              },
              {
                value: 'grid',
                icon: <AppstoreOutlined />,
                label: 'Dạng Thẻ',
              },
            ]}
          />
        </div>

        {/* View Mode: Table */}
        {viewMode === 'table' ? (
          <Table
            columns={columns}
            dataSource={projects}
            rowKey="id"
            loading={loading}
            pagination={{
              current: currentPage,
              pageSize,
              total: totalItems,
              showSizeChanger: true,
              pageSizeOptions: ['10', '20', '50'],
              showTotal: (total, range) =>
                `Hiển thị ${range[0]}-${range[1]} trên tổng số ${total} dự án`,
              onChange: (page, size) => {
                setCurrentPage(page);
                setPageSize(size);
              },
            }}
            scroll={{ x: 1000 }}
          />
        ) : (
          /* View Mode: Grid Cards */
          <div>
            {projects.length === 0 && !loading ? (
              <Empty
                description="Không tìm thấy dự án nào phù hợp"
                style={{ padding: '40px 0' }}
              />
            ) : (
              <Row gutter={[16, 16]}>
                {projects.map((item) => (
                  <Col xs={24} md={12} lg={8} key={item.id}>
                    <Card
                      hoverable
                      style={{
                        borderRadius: 8,
                        border: '1px solid #e2e8f0',
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                      }}
                      styles={{
                        body: {
                          flex: 1,
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          padding: '18px',
                        },
                      }}
                      onClick={() => navigate(`/projects/${item.id}`)}
                    >
                      <div>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: 10,
                          }}
                        >
                          <Tag
                            style={{
                              fontFamily: 'monospace',
                              fontWeight: 600,
                              fontSize: 11,
                              backgroundColor: '#f1f5f9',
                              borderColor: '#cbd5e1',
                              color: '#334155',
                            }}
                          >
                            {item.code}
                          </Tag>
                          <ProjectStatusTag status={item.status} />
                        </div>

                        <Title
                          level={5}
                          style={{
                            margin: '0 0 8px 0',
                            color: '#0f172a',
                            cursor: 'pointer',
                          }}
                        >
                          {item.name}
                        </Title>

                        <Paragraph
                          ellipsis={{ rows: 2 }}
                          type="secondary"
                          style={{ fontSize: 13, color: '#64748b', marginBottom: 14 }}
                        >
                          {item.description || 'Chưa có mô tả chi tiết dự án.'}
                        </Paragraph>
                      </div>

                      <div
                        style={{
                          borderTop: '1px solid #f1f5f9',
                          paddingTop: 12,
                          marginTop: 8,
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: 8,
                          }}
                        >
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            Quản lý (PM):
                          </Text>
                          <Text strong style={{ fontSize: 12, color: '#0f172a' }}>
                            {item.manager?.fullName || 'Chưa có'}
                          </Text>
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                          }}
                        >
                          <div style={{ fontSize: 11, color: '#64748b' }}>
                            <CalendarOutlined style={{ marginRight: 4 }} />
                            <span>
                              {item.startDate ? new Date(item.startDate).toLocaleDateString('vi-VN') : '---'}
                              {' → '}
                              {item.dueDate ? new Date(item.dueDate).toLocaleDateString('vi-VN') : '---'}
                            </span>
                          </div>

                          <Space orientation="horizontal" size={4}>
                            <UsergroupAddOutlined style={{ color: '#64748b' }} />
                            <Text style={{ fontSize: 12, color: '#475569' }}>
                              {item.members?.length || item.membersCount || 0} TV
                            </Text>
                          </Space>
                        </div>
                      </div>
                    </Card>
                  </Col>
                ))}
              </Row>
            )}
          </div>
        )}
      </Card>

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
