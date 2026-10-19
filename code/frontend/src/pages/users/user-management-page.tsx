import React, { useState, useEffect, useCallback } from 'react';
import {
  Card,
  Table,
  Button,
  Input,
  Select,
  Tag,
  Space,
  Modal,
  Form,
  Popconfirm,
  message,
  Typography,
  Row,
  Col,
  Tooltip,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  UserAddOutlined,
  SearchOutlined,
  EditOutlined,
  LockOutlined,
  UnlockOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { userService } from '../../services/user.service';
import {
  UserRole,
  UserStatus,
  type User,
  type CreateUserPayload,
  type UpdateUserPayload,
} from '../../types/auth';
import { PageHeader } from '../../components/common/page-header';
import { StatusTag } from '../../components/common/status-tag';
import { UserAvatar } from '../../components/common/user-avatar';

const { Text } = Typography;
const { Option } = Select;

export const UserManagementPage: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalItems, setTotalItems] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | undefined>(undefined);
  const [statusFilter, setStatusFilter] = useState<UserStatus | undefined>(undefined);

  // Modal states
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [createForm] = Form.useForm<CreateUserPayload>();
  const [editForm] = Form.useForm<UpdateUserPayload>();
  const [submitting, setSubmitting] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await userService.getUsers({
        page: currentPage,
        limit: pageSize,
        search: searchTerm ? searchTerm.trim() : undefined,
        role: roleFilter,
        status: statusFilter,
      });

      if (res?.data) {
        setUsers(res.data.data);
        setTotalItems(res.data.meta.totalItems);
      }
    } catch (error: any) {
      message.error(
        error.response?.data?.message || 'Không thể tải danh sách người dùng',
      );
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageSize, searchTerm, roleFilter, statusFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleSearch = () => {
    setCurrentPage(1);
    fetchUsers();
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setRoleFilter(undefined);
    setStatusFilter(undefined);
    setCurrentPage(1);
  };

  // Tạo nhân sự mới
  const handleCreateSubmit = async (values: CreateUserPayload) => {
    setSubmitting(true);
    try {
      await userService.createUser(values);
      message.success('Tạo tài khoản người dùng thành công!');
      setIsCreateModalOpen(false);
      createForm.resetFields();
      fetchUsers();
    } catch (error: any) {
      message.error(
        error.response?.data?.message || 'Không thể tạo người dùng mới',
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Mở modal sửa người dùng
  const handleOpenEditModal = (user: User) => {
    setSelectedUser(user);
    editForm.setFieldsValue({
      fullName: user.fullName,
      phone: user.phone,
      avatarUrl: user.avatarUrl,
      role: user.role,
    });
    setIsEditModalOpen(true);
  };

  // Cập nhật người dùng
  const handleEditSubmit = async (values: UpdateUserPayload) => {
    if (!selectedUser) return;
    setSubmitting(true);
    try {
      await userService.updateUser(selectedUser.id, values);
      message.success('Cập nhật thông tin thành công!');
      setIsEditModalOpen(false);
      fetchUsers();
    } catch (error: any) {
      message.error(
        error.response?.data?.message || 'Không thể cập nhật người dùng',
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Khóa / Kích hoạt tài khoản
  const handleToggleStatus = async (user: User) => {
    const newStatus =
      user.status === UserStatus.ACTIVE
        ? UserStatus.INACTIVE
        : UserStatus.ACTIVE;
    try {
      await userService.updateUserStatus(user.id, newStatus);
      message.success(
        newStatus === UserStatus.ACTIVE
          ? `Đã kích hoạt tài khoản ${user.email}`
          : `Đã khóa tài khoản ${user.email}`,
      );
      fetchUsers();
    } catch (error: any) {
      message.error(
        error.response?.data?.message || 'Không thể thay đổi trạng thái tài khoản',
      );
    }
  };

  const roleTagConfig: Record<UserRole, { color: string; label: string }> = {
    [UserRole.ADMIN]: { color: '#fef2f2', label: 'Quản trị viên' },
    [UserRole.PM]: { color: '#eff6ff', label: 'Quản lý dự án' },
    [UserRole.MEMBER]: { color: '#f0fdf4', label: 'Thành viên' },
  };

  const columns: ColumnsType<User> = [
    {
      title: 'Nhân sự',
      key: 'user',
      width: 250,
      render: (_, record) => (
        <UserAvatar
          fullName={record.fullName}
          avatarUrl={record.avatarUrl}
          role={record.role}
          subtitle={`Mã: #${record.id}`}
        />
      ),
    },
    {
      title: 'Email công việc',
      dataIndex: 'email',
      key: 'email',
      width: 220,
      ellipsis: { showTitle: false },
      render: (email: string) => (
        <Tooltip placement="topLeft" title={email}>
          <Text style={{ color: '#334155' }}>{email}</Text>
        </Tooltip>
      ),
    },
    {
      title: 'Số điện thoại',
      dataIndex: 'phone',
      key: 'phone',
      width: 140,
      render: (phone: string) =>
        phone ? (
          <Text style={{ color: '#475569' }}>{phone}</Text>
        ) : (
          <Text type="secondary" style={{ color: '#94a3b8' }}>
            ---
          </Text>
        ),
    },
    {
      title: 'Vai trò',
      dataIndex: 'role',
      key: 'role',
      width: 140,
      render: (role: UserRole) => {
        const config = roleTagConfig[role] || { color: '#f8fafc', label: role };
        const borderMap: Record<UserRole, string> = {
          [UserRole.ADMIN]: '#fca5a5',
          [UserRole.PM]: '#93c5fd',
          [UserRole.MEMBER]: '#86efac',
        };
        const textMap: Record<UserRole, string> = {
          [UserRole.ADMIN]: '#b91c1c',
          [UserRole.PM]: '#1d4ed8',
          [UserRole.MEMBER]: '#15803d',
        };
        return (
          <Tag
            style={{
              backgroundColor: config.color,
              borderColor: borderMap[role],
              color: textMap[role],
              fontWeight: 500,
              borderRadius: 4,
              padding: '1px 8px',
            }}
          >
            {config.label}
          </Tag>
        );
      },
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      width: 130,
      render: (status: UserStatus) => <StatusTag status={status} />,
    },
    {
      title: 'Ngày tham gia',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 130,
      render: (dateStr: string) => (
        <Text style={{ color: '#64748b', fontSize: 13 }}>
          {dateStr ? new Date(dateStr).toLocaleDateString('vi-VN') : '---'}
        </Text>
      ),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 110,
      fixed: 'right',
      align: 'center',
      render: (_, record) => (
        <Space size={6}>
          <Tooltip title="Chỉnh sửa hồ sơ">
            <Button
              type="text"
              size="small"
              icon={<EditOutlined style={{ color: '#1677ff', fontSize: 14 }} />}
              onClick={() => handleOpenEditModal(record)}
            />
          </Tooltip>

          {record.role !== UserRole.ADMIN && (
            <Popconfirm
              title={
                record.status === UserStatus.ACTIVE
                  ? 'Khóa tài khoản này?'
                  : 'Kích hoạt lại tài khoản này?'
              }
              description={`Bạn có chắc chắn muốn ${
                record.status === UserStatus.ACTIVE ? 'khóa' : 'kích hoạt'
              } tài khoản "${record.email}"?`}
              onConfirm={() => handleToggleStatus(record)}
              okText="Đồng ý"
              cancelText="Hủy"
              okButtonProps={{
                danger: record.status === UserStatus.ACTIVE,
              }}
            >
              <Tooltip
                title={
                  record.status === UserStatus.ACTIVE
                    ? 'Khóa tài khoản'
                    : 'Kích hoạt tài khoản'
                }
              >
                <Button
                  type="text"
                  size="small"
                  danger={record.status === UserStatus.ACTIVE}
                  icon={
                    record.status === UserStatus.ACTIVE ? (
                      <LockOutlined style={{ fontSize: 14 }} />
                    ) : (
                      <UnlockOutlined style={{ color: '#16a34a', fontSize: 14 }} />
                    )
                  }
                />
              </Tooltip>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      {/* Page Header */}
      <PageHeader
        title="Quản Lý Nhân Sự & Người Dùng"
        description="Xem danh sách, phân quyền vai trò (Admin, PM, Member) và kiểm soát trạng thái tài khoản."
        breadcrumbs={[
          { title: 'Trang chủ' },
          { title: 'Quản lý nhân sự' },
        ]}
        extra={
          <Button
            type="primary"
            icon={<UserAddOutlined />}
            onClick={() => setIsCreateModalOpen(true)}
            style={{ fontWeight: 500 }}
          >
            Thêm Nhân Sự Mới
          </Button>
        }
      />

      {/* Filter Card (Clean, Minimal, Non-distracting) */}
      <Card
        style={{
          marginBottom: 16,
          borderRadius: 8,
          border: '1px solid #e2e8f0',
          boxShadow: 'none',
        }}
        styles={{ body: { padding: '16px' } }}
      >
        <Row gutter={[12, 12]} align="middle">
          <Col xs={24} sm={10} md={9} lg={8}>
            <Input
              placeholder="Tìm kiếm theo họ tên hoặc email..."
              prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onPressEnter={handleSearch}
              allowClear
            />
          </Col>
          <Col xs={12} sm={6} md={5} lg={4}>
            <Select
              placeholder="Vai trò"
              style={{ width: '100%' }}
              value={roleFilter}
              onChange={(val) => setRoleFilter(val)}
              allowClear
            >
              <Option value={UserRole.ADMIN}>Quản trị viên (Admin)</Option>
              <Option value={UserRole.PM}>Quản lý dự án (PM)</Option>
              <Option value={UserRole.MEMBER}>Thành viên (Member)</Option>
            </Select>
          </Col>
          <Col xs={12} sm={6} md={5} lg={4}>
            <Select
              placeholder="Trạng thái"
              style={{ width: '100%' }}
              value={statusFilter}
              onChange={(val) => setStatusFilter(val)}
              allowClear
            >
              <Option value={UserStatus.ACTIVE}>Đang hoạt động</Option>
              <Option value={UserStatus.INACTIVE}>Đã khóa</Option>
            </Select>
          </Col>
          <Col xs={24} sm={24} md={5} lg={8} style={{ textAlign: 'right' }}>
            <Space>
              <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>
                Tìm kiếm
              </Button>
              <Button icon={<ReloadOutlined />} onClick={handleResetFilters}>
                Đặt lại
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

      {/* Users Table Card */}
      <Card
        style={{
          borderRadius: 8,
          border: '1px solid #e2e8f0',
          boxShadow: 'none',
        }}
        styles={{ body: { padding: 0 } }}
      >
        <Table<User>
          columns={columns}
          dataSource={users}
          rowKey="id"
          loading={loading}
          scroll={{ x: 1050 }}
          pagination={{
            current: currentPage,
            pageSize: pageSize,
            total: totalItems,
            showSizeChanger: true,
            pageSizeOptions: ['10', '20', '50'],
            showTotal: (total, range) => (
              <span style={{ fontSize: 13, color: '#64748b' }}>
                Hiển thị <strong>{range[0]}-{range[1]}</strong> trên tổng số{' '}
                <strong>{total}</strong> nhân sự
              </span>
            ),
            onChange: (page, size) => {
              setCurrentPage(page);
              setPageSize(size);
            },
            style: { padding: '16px 20px', margin: 0 },
          }}
        />
      </Card>

      {/* Modal Thêm Nhân Sự Mới */}
      <Modal
        title="Thêm Nhân Sự Mới Vào Hệ Thống"
        open={isCreateModalOpen}
        onCancel={() => {
          setIsCreateModalOpen(false);
          createForm.resetFields();
        }}
        footer={null}
        destroyOnClose
        width={480}
      >
        <Form
          form={createForm}
          layout="vertical"
          onFinish={handleCreateSubmit}
          initialValues={{ role: UserRole.MEMBER }}
          style={{ marginTop: 16 }}
        >
          <Form.Item
            label="Email công việc"
            name="email"
            rules={[
              { required: true, message: 'Vui lòng nhập email công việc' },
              { type: 'email', message: 'Email không đúng định dạng' },
            ]}
          >
            <Input placeholder="member@company.com" />
          </Form.Item>

          <Form.Item
            label="Họ và tên đầy đủ"
            name="fullName"
            rules={[{ required: true, message: 'Vui lòng nhập họ và tên' }]}
          >
            <Input placeholder="Nguyễn Văn A" />
          </Form.Item>

          <Form.Item
            label="Mật khẩu khởi tạo"
            name="password"
            rules={[
              { required: true, message: 'Vui lòng nhập mật khẩu khởi tạo' },
              { min: 6, message: 'Mật khẩu phải từ 6 ký tự trở lên' },
            ]}
          >
            <Input.Password placeholder="••••••••" />
          </Form.Item>

          <Form.Item label="Số điện thoại" name="phone">
            <Input placeholder="0987654321" />
          </Form.Item>

          <Form.Item
            label="Vai trò trong hệ thống"
            name="role"
            rules={[{ required: true, message: 'Vui lòng chọn vai trò' }]}
          >
            <Select>
              <Option value={UserRole.PM}>Quản trị dự án (PM)</Option>
              <Option value={UserRole.MEMBER}>Thành viên (Member)</Option>
            </Select>
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, textAlign: 'right', marginTop: 24 }}>
            <Space>
              <Button onClick={() => setIsCreateModalOpen(false)}>Hủy</Button>
              <Button type="primary" htmlType="submit" loading={submitting}>
                Tạo Nhân Sự
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* Modal Sửa Thông Tin Nhân Sự */}
      <Modal
        title={`Chỉnh Sửa Thông Tin: ${selectedUser?.fullName || ''}`}
        open={isEditModalOpen}
        onCancel={() => {
          setIsEditModalOpen(false);
          setSelectedUser(null);
        }}
        footer={null}
        destroyOnClose
        width={480}
      >
        <Form
          form={editForm}
          layout="vertical"
          onFinish={handleEditSubmit}
          style={{ marginTop: 16 }}
        >
          <Form.Item
            label="Họ và tên"
            name="fullName"
            rules={[{ required: true, message: 'Vui lòng nhập họ và tên' }]}
          >
            <Input />
          </Form.Item>

          <Form.Item label="Số điện thoại" name="phone">
            <Input />
          </Form.Item>

          <Form.Item label="Avatar URL" name="avatarUrl">
            <Input placeholder="https://..." />
          </Form.Item>

          {selectedUser?.role !== UserRole.ADMIN && (
            <Form.Item
              label="Vai trò"
              name="role"
              rules={[{ required: true, message: 'Vui lòng chọn vai trò' }]}
            >
              <Select>
                <Option value={UserRole.PM}>Quản trị dự án (PM)</Option>
                <Option value={UserRole.MEMBER}>Thành viên (Member)</Option>
              </Select>
            </Form.Item>
          )}

          <Form.Item style={{ marginBottom: 0, textAlign: 'right', marginTop: 24 }}>
            <Space>
              <Button onClick={() => setIsEditModalOpen(false)}>Hủy</Button>
              <Button type="primary" htmlType="submit" loading={submitting}>
                Lưu Thay Đổi
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};
