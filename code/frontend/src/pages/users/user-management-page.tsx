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
  Descriptions,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  UserAddOutlined,
  SearchOutlined,
  EditOutlined,
  LockOutlined,
  UnlockOutlined,
  ReloadOutlined,
  EyeOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { userService } from '../../services/user.service';
import { useAuth } from '../../hooks/use-auth';
import {
  UserRole,
  UserStatus,
  Gender,
  type User,
  type CreateUserPayload,
  type UpdateUserPayload,
} from '../../types/auth';
import { PageHeader } from '../../components/common/page-header';
import { StatusTag } from '../../components/common/status-tag';
import { UserAvatar } from '../../components/common/user-avatar';
import { getDaysDiffFromToday, getTodayDateString } from '../../utils/date';

const { Text } = Typography;
const { Option } = Select;
const { TextArea } = Input;

export const UserManagementPage: React.FC = () => {
  const { t } = useTranslation();
  const { role } = useAuth();
  const isAdmin = role === UserRole.ADMIN;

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
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [detailUser, setDetailUser] = useState<User | null>(null);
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
        error.response?.data?.message || t('common.error_occurred'),
      );
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageSize, searchTerm, roleFilter, statusFilter, t]);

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
      message.success(t('users.form.create_success'));
      setIsCreateModalOpen(false);
      createForm.resetFields();
      fetchUsers();
    } catch (error: any) {
      message.error(
        error.response?.data?.message || t('common.error_occurred'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Mở modal sửa người dùng
  const handleOpenEditModal = (targetUser: User) => {
    setSelectedUser(targetUser);
    editForm.setFieldsValue({
      fullName: targetUser.fullName,
      phone: targetUser.phone || '',
      role: targetUser.role,
      department: targetUser.department || '',
      position: targetUser.position || '',
      gender: targetUser.gender,
      dateOfBirth: targetUser.dateOfBirth ? targetUser.dateOfBirth.substring(0, 10) : undefined,
      address: targetUser.address || '',
      bio: targetUser.bio || '',
    });
    setIsEditModalOpen(true);
  };

  // Cập nhật người dùng
  const handleEditSubmit = async (values: UpdateUserPayload) => {
    if (!selectedUser) return;
    setSubmitting(true);
    try {
      await userService.updateUser(selectedUser.id, values);
      message.success(t('users.form.update_success'));
      setIsEditModalOpen(false);
      fetchUsers();
    } catch (error: any) {
      message.error(
        error.response?.data?.message || t('common.error_occurred'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Khóa / Kích hoạt tài khoản
  const handleToggleStatus = async (targetUser: User) => {
    const newStatus =
      targetUser.status === UserStatus.ACTIVE
        ? UserStatus.INACTIVE
        : UserStatus.ACTIVE;
    try {
      await userService.updateUserStatus(targetUser.id, newStatus);
      message.success(
        newStatus === UserStatus.ACTIVE
          ? t('users.table.unlock_success', { email: targetUser.email })
          : t('users.table.lock_success', { email: targetUser.email }),
      );
      fetchUsers();
    } catch (error: any) {
      message.error(
        error.response?.data?.message || t('common.error_occurred'),
      );
    }
  };

  const roleTagConfig: Record<UserRole, { color: string; label: string }> = {
    [UserRole.ADMIN]: { color: '#fef2f2', label: t('common.roles.admin') },
    [UserRole.PM]: { color: '#eff6ff', label: t('common.roles.pm') },
    [UserRole.MEMBER]: { color: '#f0fdf4', label: t('common.roles.member') },
  };

  const columns: ColumnsType<User> = [
    {
      title: t('users.table.col_user'),
      key: 'user',
      width: 250,
      render: (_, record) => (
        <UserAvatar
          fullName={record.fullName}
          avatarUrl={record.avatarUrl}
          role={record.role}
          subtitle={record.position || record.department || undefined}
        />
      ),
    },
    {
      title: t('users.table.col_email'),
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
      title: t('users.table.col_phone'),
      dataIndex: 'phone',
      key: 'phone',
      width: 140,
      render: (phone: string) =>
        phone ? (
          <Text style={{ color: '#475569' }}>{phone}</Text>
        ) : (
          <Text type="secondary" style={{ color: '#94a3b8' }}>
            {t('users.table.no_phone')}
          </Text>
        ),
    },
    {
      title: t('users.table.col_role'),
      dataIndex: 'role',
      key: 'role',
      width: 140,
      render: (userRole: UserRole) => {
        const config = roleTagConfig[userRole] || { color: '#f8fafc', label: userRole };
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
              borderColor: borderMap[userRole],
              color: textMap[userRole],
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
      title: t('users.table.col_status'),
      dataIndex: 'status',
      key: 'status',
      width: 130,
      render: (status: UserStatus) => <StatusTag status={status} />,
    },
    {
      title: t('users.table.col_created_at'),
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 130,
      render: (dateStr: string) => (
        <Text style={{ color: '#64748b', fontSize: 13 }}>
          {dateStr ? dayjs(dateStr).format('DD/MM/YYYY') : '---'}
        </Text>
      ),
    },
    {
      title: t('users.table.col_actions'),
      key: 'actions',
      width: isAdmin ? 130 : 80,
      fixed: 'right',
      align: 'center',
      render: (_, record) => (
        <Space size={4}>
          <Tooltip title={t('users.table.view_profile')}>
            <Button
              type="text"
              size="small"
              icon={<EyeOutlined style={{ color: '#2563eb', fontSize: 14 }} />}
              onClick={() => {
                setDetailUser(record);
                setIsDetailModalOpen(true);
              }}
            />
          </Tooltip>

          {isAdmin && (
            <>
              <Tooltip title={t('users.table.edit_profile')}>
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
                      ? t('users.table.confirm_lock_title')
                      : t('users.table.confirm_unlock_title')
                  }
                  description={
                    record.status === UserStatus.ACTIVE
                      ? t('users.table.confirm_lock_desc', { email: record.email })
                      : t('users.table.confirm_unlock_desc', { email: record.email })
                  }
                  onConfirm={() => handleToggleStatus(record)}
                  okText={t('common.confirm')}
                  cancelText={t('common.cancel')}
                  okButtonProps={{
                    danger: record.status === UserStatus.ACTIVE,
                  }}
                >
                  <Tooltip
                    title={
                      record.status === UserStatus.ACTIVE
                        ? t('users.table.lock_btn')
                        : t('users.table.unlock_btn')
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
            </>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      {/* Page Header */}
      <PageHeader
        title={isAdmin ? t('users.title') : t('users.title_member')}
        description={
          isAdmin
            ? t('users.description')
            : t('users.description_member')
        }
        breadcrumbs={[
          { title: t('nav.dashboard'), href: '/dashboard' },
          { title: isAdmin ? t('users.title') : t('users.title_member') },
        ]}
        extra={
          isAdmin ? (
            <Button
              type="primary"
              icon={<UserAddOutlined />}
              onClick={() => setIsCreateModalOpen(true)}
              style={{ fontWeight: 500 }}
            >
              {t('users.new_user')}
            </Button>
          ) : undefined
        }
      />

      {/* Filter Card */}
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
              placeholder={t('users.search_placeholder')}
              prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onPressEnter={handleSearch}
              allowClear
            />
          </Col>
          <Col xs={12} sm={6} md={5} lg={4}>
            <Select
              placeholder={t('users.filter_role')}
              style={{ width: '100%' }}
              value={roleFilter}
              onChange={(val) => setRoleFilter(val)}
              allowClear
            >
              <Option value={UserRole.ADMIN}>{t('common.roles.admin')}</Option>
              <Option value={UserRole.PM}>{t('common.roles.pm')}</Option>
              <Option value={UserRole.MEMBER}>{t('common.roles.member')}</Option>
            </Select>
          </Col>
          <Col xs={12} sm={6} md={5} lg={4}>
            <Select
              placeholder={t('users.filter_status')}
              style={{ width: '100%' }}
              value={statusFilter}
              onChange={(val) => setStatusFilter(val)}
              allowClear
            >
              <Option value={UserStatus.ACTIVE}>{t('common.status.active')}</Option>
              <Option value={UserStatus.INACTIVE}>{t('common.status.inactive')}</Option>
            </Select>
          </Col>
          <Col xs={24} sm={24} md={5} lg={8} style={{ textAlign: 'right' }}>
            <Space>
              <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>
                {t('users.search_btn')}
              </Button>
              <Button icon={<ReloadOutlined />} onClick={handleResetFilters}>
                {t('users.reset_btn')}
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
                {t('users.table.total_showing', {
                  from: range[0],
                  to: range[1],
                  total,
                })}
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
        title={t('users.modal_create_title')}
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
            label={t('users.form.email_label')}
            name="email"
            rules={[
              { required: true, message: t('users.form.email_required') },
              { type: 'email', message: t('users.form.email_invalid') },
            ]}
          >
            <Input placeholder={t('users.form.email_placeholder')} />
          </Form.Item>

          <Form.Item
            label={t('users.form.full_name_label')}
            name="fullName"
            rules={[{ required: true, message: t('users.form.full_name_required') }]}
          >
            <Input placeholder={t('users.form.full_name_placeholder')} />
          </Form.Item>

          <Form.Item label={t('users.form.phone_label')} name="phone">
            <Input placeholder={t('users.form.phone_placeholder')} />
          </Form.Item>

          <Form.Item
            label={t('users.form.role_label')}
            name="role"
            rules={[{ required: true, message: t('users.form.role_required') }]}
          >
            <Select>
              <Option value={UserRole.PM}>{t('common.roles.pm')} (PM)</Option>
              <Option value={UserRole.MEMBER}>{t('common.roles.member')} (Member)</Option>
            </Select>
          </Form.Item>

          <div
            style={{
              padding: '8px 12px',
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 6,
              fontSize: 12,
              color: '#64748b',
              marginBottom: 16,
            }}
          >
            {t('users.form.default_password_note')}
          </div>

          <Form.Item style={{ marginBottom: 0, textAlign: 'right', marginTop: 16 }}>
            <Space>
              <Button onClick={() => setIsCreateModalOpen(false)}>{t('common.cancel')}</Button>
              <Button type="primary" htmlType="submit" loading={submitting}>
                {t('users.form.create_btn')}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* Modal Sửa Thông Tin Nhân Sự */}
      <Modal
        title={t('users.modal_edit_title', { name: selectedUser?.fullName || '' })}
        open={isEditModalOpen}
        onCancel={() => {
          setIsEditModalOpen(false);
          setSelectedUser(null);
        }}
        footer={null}
        destroyOnClose
        width={640}
      >
        {selectedUser && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              marginBottom: 16,
              padding: '12px 16px',
              background: '#f8fafc',
              borderRadius: 8,
              border: '1px solid #e2e8f0',
            }}
          >
            <UserAvatar
              fullName={selectedUser.fullName}
              avatarUrl={selectedUser.avatarUrl}
              role={selectedUser.role}
              size={48}
              showName={false}
            />
            <div style={{ minWidth: 0, flex: 1 }}>
              <Text strong style={{ fontSize: 14, color: '#0f172a', display: 'block' }}>
                {selectedUser.fullName}
              </Text>
              <Text type="secondary" style={{ fontSize: 12, color: '#64748b' }}>
                {selectedUser.email}
              </Text>
            </div>
            <StatusTag status={selectedUser.status} />
          </div>
        )}

        <Form
          form={editForm}
          layout="vertical"
          onFinish={handleEditSubmit}
          style={{ marginTop: 8 }}
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label={t('users.form.full_name_label')}
                name="fullName"
                rules={[{ required: true, message: t('users.form.full_name_required') }]}
              >
                <Input placeholder={t('users.form.full_name_placeholder')} />
              </Form.Item>
            </Col>

            <Col span={12}>
              <Form.Item label={t('users.form.phone_label')} name="phone">
                <Input placeholder={t('users.form.phone_placeholder')} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label={t('users.form.department_label')} name="department">
                <Input placeholder={t('users.form.department_placeholder')} />
              </Form.Item>
            </Col>

            <Col span={12}>
              <Form.Item label={t('users.form.position_label')} name="position">
                <Input placeholder={t('users.form.position_placeholder')} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label={t('users.form.gender_label')} name="gender">
                <Select placeholder={t('users.form.gender_placeholder')} allowClear>
                  <Option value={Gender.MALE}>{t('users.form.gender_male')}</Option>
                  <Option value={Gender.FEMALE}>{t('users.form.gender_female')}</Option>
                  <Option value={Gender.OTHER}>{t('users.form.gender_other')}</Option>
                </Select>
              </Form.Item>
            </Col>

            <Col span={12}>
              <Form.Item
                label={t('users.form.date_of_birth_label')}
                name="dateOfBirth"
                rules={[
                  {
                    validator: async (_, value) => {
                      if (!value) return;
                      const diff = getDaysDiffFromToday(value);
                      if (diff !== null && diff > 0) {
                        throw new Error(t('users.form.date_of_birth_future'));
                      }
                    },
                  },
                ]}
              >
                <Input type="date" max={getTodayDateString()} />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item label={t('users.form.address_label')} name="address">
            <Input placeholder={t('users.form.address_placeholder')} />
          </Form.Item>

          <Form.Item label={t('users.form.bio_label')} name="bio">
            <TextArea rows={2} placeholder={t('users.form.bio_placeholder')} />
          </Form.Item>

          {selectedUser?.role !== UserRole.ADMIN && (
            <Form.Item
              label={t('users.form.role_label')}
              name="role"
              rules={[{ required: true, message: t('users.form.role_required') }]}
            >
              <Select>
                <Option value={UserRole.PM}>{t('common.roles.pm')} (PM)</Option>
                <Option value={UserRole.MEMBER}>{t('common.roles.member')} (Member)</Option>
              </Select>
            </Form.Item>
          )}

          <Form.Item style={{ marginBottom: 0, textAlign: 'right', marginTop: 16 }}>
            <Space>
              <Button onClick={() => setIsEditModalOpen(false)}>{t('common.cancel')}</Button>
              <Button type="primary" htmlType="submit" loading={submitting}>
                {t('users.form.save_btn')}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* Modal Xem Chi Tiết Nhân Sự */}
      <Modal
        title={t('users.modal_detail_title')}
        open={isDetailModalOpen}
        onCancel={() => {
          setIsDetailModalOpen(false);
          setDetailUser(null);
        }}
        footer={[
          <Button key="close" onClick={() => setIsDetailModalOpen(false)}>
            {t('common.close', { defaultValue: 'Đóng' })}
          </Button>,
        ]}
        width={640}
        destroyOnClose
      >
        {detailUser && (
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                padding: '16px',
                background: '#f8fafc',
                borderRadius: 8,
                border: '1px solid #e2e8f0',
                marginBottom: 20,
              }}
            >
              <UserAvatar
                fullName={detailUser.fullName}
                avatarUrl={detailUser.avatarUrl}
                role={detailUser.role}
                size={56}
                showName={false}
              />
              <div style={{ minWidth: 0, flex: 1 }}>
                <Text strong style={{ fontSize: 16, color: '#0f172a', display: 'block' }}>
                  {detailUser.fullName}
                </Text>
                <Text type="secondary" style={{ fontSize: 13, color: '#64748b' }}>
                  {detailUser.email}
                </Text>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                <StatusTag status={detailUser.status} />
                <Tag style={{ margin: 0 }}>
                  {roleTagConfig[detailUser.role]?.label || detailUser.role}
                </Tag>
              </div>
            </div>

            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label={t('users.form.phone_label')}>
                {detailUser.phone || '---'}
              </Descriptions.Item>
              <Descriptions.Item label={t('users.form.gender_label')}>
                {detailUser.gender === Gender.MALE
                  ? t('users.form.gender_male')
                  : detailUser.gender === Gender.FEMALE
                    ? t('users.form.gender_female')
                    : detailUser.gender === Gender.OTHER
                      ? t('users.form.gender_other')
                      : '---'}
              </Descriptions.Item>

              <Descriptions.Item label={t('users.form.department_label')}>
                {detailUser.department || '---'}
              </Descriptions.Item>
              <Descriptions.Item label={t('users.form.position_label')}>
                {detailUser.position || '---'}
              </Descriptions.Item>

              <Descriptions.Item label={t('users.form.date_of_birth_label')}>
                {detailUser.dateOfBirth
                  ? dayjs(detailUser.dateOfBirth).format('DD/MM/YYYY')
                  : '---'}
              </Descriptions.Item>
              <Descriptions.Item label={t('users.table.col_created_at')}>
                {detailUser.createdAt
                  ? dayjs(detailUser.createdAt).format('DD/MM/YYYY')
                  : '---'}
              </Descriptions.Item>

              <Descriptions.Item label={t('users.form.address_label')} span={2}>
                {detailUser.address || '---'}
              </Descriptions.Item>

              <Descriptions.Item label={t('users.form.bio_label')} span={2}>
                {detailUser.bio || t('users.form.no_bio')}
              </Descriptions.Item>

              <Descriptions.Item label={t('users.form.last_updated')} span={2}>
                {detailUser.updatedAt
                  ? dayjs(detailUser.updatedAt).format('DD/MM/YYYY HH:mm')
                  : '---'}
              </Descriptions.Item>
            </Descriptions>
          </div>
        )}
      </Modal>
    </div>
  );
};
export default UserManagementPage;
