import React, { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  Layout,
  Menu,
  Button,
  Dropdown,
  Space,
  Typography,
  Tag,
  Modal,
  Form,
  Input,
  Descriptions,
  Badge,
  Tooltip,
  message,
} from 'antd';
import type { MenuProps } from 'antd';
import {
  DashboardOutlined,
  ProjectOutlined,
  TeamOutlined,
  BellOutlined,
  LogoutOutlined,
  UserOutlined,
  KeyOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  AppstoreOutlined,
} from '@ant-design/icons';
import { useAuth } from '../hooks/use-auth';
import { authService } from '../services/auth.service';
import { UserRole, type ChangePasswordPayload } from '../types/auth';
import { UserAvatar } from '../components/common/user-avatar';

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

const SIDER_WIDTH = 240;
const SIDER_COLLAPSED_WIDTH = 72;
const HEADER_HEIGHT = 56;

export const MainLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isChangePasswordModalOpen, setIsChangePasswordModalOpen] = useState(false);
  const [changePasswordLoading, setChangePasswordLoading] = useState(false);
  const [passwordForm] = Form.useForm<ChangePasswordPayload & { confirmPassword: string }>();

  const navigate = useNavigate();
  const location = useLocation();
  const { user, role, logout } = useAuth();

  // Menu điều hướng phân quyền theo Role
  const menuItems: MenuProps['items'] = [
    {
      key: '/dashboard',
      icon: <DashboardOutlined style={{ fontSize: 16 }} />,
      label: 'Tổng quan (Dashboard)',
      onClick: () => navigate('/dashboard'),
    },
    {
      key: '/projects',
      icon: <ProjectOutlined style={{ fontSize: 16 }} />,
      label: 'Quản lý dự án',
      onClick: () => navigate('/projects'),
    },
    ...(role === UserRole.ADMIN
      ? [
          {
            key: '/users',
            icon: <TeamOutlined style={{ fontSize: 16 }} />,
            label: 'Quản lý nhân sự',
            onClick: () => navigate('/users'),
          },
        ]
      : []),
  ];

  const handleChangePasswordSubmit = async (
    values: ChangePasswordPayload & { confirmPassword: string },
  ) => {
    setChangePasswordLoading(true);
    try {
      await authService.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      message.success('Đổi mật khẩu thành công!');
      setIsChangePasswordModalOpen(false);
      passwordForm.resetFields();
    } catch (error: any) {
      message.error(
        error.response?.data?.message ||
          'Không thể đổi mật khẩu. Vui lòng kiểm tra lại mật khẩu hiện tại.',
      );
    } finally {
      setChangePasswordLoading(false);
    }
  };

  const userMenuItems: MenuProps['items'] = [
    {
      key: 'user-summary',
      disabled: true,
      label: (
        <div style={{ padding: '4px 0' }}>
          <Text strong style={{ display: 'block', color: '#0f172a' }}>
            {user?.fullName}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {user?.email}
          </Text>
        </div>
      ),
    },
    { type: 'divider' },
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: 'Hồ sơ cá nhân',
      onClick: () => setIsProfileModalOpen(true),
    },
    {
      key: 'change-password',
      icon: <KeyOutlined />,
      label: 'Đổi mật khẩu',
      onClick: () => setIsChangePasswordModalOpen(true),
    },
    { type: 'divider' },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: 'Đăng xuất',
      danger: true,
      onClick: () => {
        logout();
        navigate('/login');
      },
    },
  ];

  const roleTagColor: Record<UserRole, string> = {
    [UserRole.ADMIN]: 'red',
    [UserRole.PM]: 'blue',
    [UserRole.MEMBER]: 'green',
  };

  return (
    <Layout style={{ minHeight: '100vh', background: '#f8fafc' }}>
      {/* Sidebar #0f172a (Slate-900) */}
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        width={SIDER_WIDTH}
        collapsedWidth={SIDER_COLLAPSED_WIDTH}
        style={{
          background: '#0f172a',
          borderRight: '1px solid #1e293b',
          position: 'sticky',
          top: 0,
          height: '100vh',
          zIndex: 100,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Logo / Brand Header */}
        <div
          style={{
            height: HEADER_HEIGHT,
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'flex-start',
            padding: collapsed ? '0' : '0 18px',
            borderBottom: '1px solid #1e293b',
            gap: 10,
          }}
        >
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 6,
              background: '#1677ff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              fontSize: 16,
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            <AppstoreOutlined />
          </div>
          {!collapsed && (
            <div style={{ lineHeight: 1.2 }}>
              <div
                style={{
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: 14,
                  letterSpacing: '0.02em',
                }}
              >
                HTQLCV
              </div>
              <div
                style={{
                  color: '#64748b',
                  fontSize: 11,
                  fontWeight: 500,
                }}
              >
                Project & Task Management
              </div>
            </div>
          )}
        </div>

        {/* Menu Items */}
        <div style={{ flex: 1, padding: '12px 0', overflowY: 'auto' }}>
          <Menu
            theme="dark"
            mode="inline"
            selectedKeys={[location.pathname]}
            items={menuItems}
            style={{
              background: 'transparent',
              borderRight: 0,
            }}
          />
        </div>

        {/* Sidebar Footer */}
        <div
          style={{
            padding: collapsed ? '12px 8px' : '14px 18px',
            borderTop: '1px solid #1e293b',
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'space-between',
          }}
        >
          {!collapsed && (
            <Text style={{ fontSize: 11, color: '#64748b' }}>
              Phiên bản 1.0.0
            </Text>
          )}
          <Tag
            color={role ? roleTagColor[role] : 'default'}
            style={{
              fontSize: 10,
              margin: 0,
              padding: '0 6px',
              borderRadius: 4,
              border: 'none',
              textTransform: 'uppercase',
            }}
          >
            {role || 'USER'}
          </Tag>
        </div>
      </Sider>

      {/* Main Layout Area */}
      <Layout style={{ background: '#f8fafc', minWidth: 0 }}>
        {/* Header (Compact 56px, White, Clean Border) */}
        <Header
          style={{
            height: HEADER_HEIGHT,
            padding: '0 24px',
            background: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid #e2e8f0',
            position: 'sticky',
            top: 0,
            zIndex: 99,
          }}
        >
          <Button
            type="text"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed(!collapsed)}
            style={{
              fontSize: 16,
              width: 36,
              height: 36,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#475569',
            }}
          />

          <Space size={16} align="center">
            {/* Notification Bell */}
            <Tooltip title="Thông báo hệ thống">
              <Badge count={0} size="small" offset={[-2, 4]}>
                <Button
                  type="text"
                  shape="circle"
                  icon={<BellOutlined style={{ fontSize: 16, color: '#475569' }} />}
                  style={{ width: 36, height: 36 }}
                />
              </Badge>
            </Tooltip>

            {/* User Profile Dropdown */}
            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight" arrow>
              <div
                style={{
                  cursor: 'pointer',
                  padding: '4px 8px',
                  borderRadius: 6,
                  transition: 'background 0.2s',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <UserAvatar
                  fullName={user?.fullName || 'Người dùng'}
                  avatarUrl={user?.avatarUrl}
                  role={role || undefined}
                  subtitle={role || undefined}
                  size={32}
                />
              </div>
            </Dropdown>
          </Space>
        </Header>

        {/* Content Area (#f8fafc) */}
        <Content
          style={{
            padding: '24px',
            minHeight: 'calc(100vh - 56px)',
            maxWidth: 1600,
            width: '100%',
            margin: '0 auto',
            boxSizing: 'border-box',
          }}
        >
          <Outlet />
        </Content>
      </Layout>

      {/* Modal Hồ Sơ Cá Nhân */}
      <Modal
        title="Thông Tin Hồ Sơ Cá Nhân"
        open={isProfileModalOpen}
        onCancel={() => setIsProfileModalOpen(false)}
        footer={[
          <Button key="close" type="primary" onClick={() => setIsProfileModalOpen(false)}>
            Đóng
          </Button>,
        ]}
        destroyOnClose
      >
        {user && (
          <Descriptions
            column={1}
            bordered
            size="middle"
            style={{ marginTop: 16 }}
            labelStyle={{ width: 140, fontWeight: 500, color: '#475569' }}
          >
            <Descriptions.Item label="Mã ID">#{user.id}</Descriptions.Item>
            <Descriptions.Item label="Họ và tên">{user.fullName}</Descriptions.Item>
            <Descriptions.Item label="Email">{user.email}</Descriptions.Item>
            <Descriptions.Item label="Số điện thoại">
              {user.phone || 'Chưa cập nhật'}
            </Descriptions.Item>
            <Descriptions.Item label="Vai trò">
              <Tag color={roleTagColor[user.role]}>{user.role}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Trạng thái">
              <Tag color="success">Đang hoạt động</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Ngày tham gia">
              {user.createdAt
                ? new Date(user.createdAt).toLocaleDateString('vi-VN')
                : '---'}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Modal>

      {/* Modal Đổi Mật Khẩu */}
      <Modal
        title="Đổi Mật Khẩu Tài Khoản"
        open={isChangePasswordModalOpen}
        onCancel={() => {
          setIsChangePasswordModalOpen(false);
          passwordForm.resetFields();
        }}
        footer={null}
        destroyOnClose
      >
        <Form
          form={passwordForm}
          layout="vertical"
          onFinish={handleChangePasswordSubmit}
          style={{ marginTop: 16 }}
        >
          <Form.Item
            label="Mật khẩu hiện tại"
            name="currentPassword"
            rules={[{ required: true, message: 'Vui lòng nhập mật khẩu hiện tại' }]}
          >
            <Input.Password placeholder="••••••••" />
          </Form.Item>

          <Form.Item
            label="Mật khẩu mới"
            name="newPassword"
            rules={[
              { required: true, message: 'Vui lòng nhập mật khẩu mới' },
              { min: 6, message: 'Mật khẩu phải từ 6 ký tự trở lên' },
            ]}
          >
            <Input.Password placeholder="Tối thiểu 6 ký tự" />
          </Form.Item>

          <Form.Item
            label="Xác nhận mật khẩu mới"
            name="confirmPassword"
            dependencies={['newPassword']}
            rules={[
              { required: true, message: 'Vui lòng xác nhận mật khẩu mới' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('newPassword') === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error('Mật khẩu xác nhận không khớp!'));
                },
              }),
            ]}
          >
            <Input.Password placeholder="Nhập lại mật khẩu mới" />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setIsChangePasswordModalOpen(false)}>
                Hủy
              </Button>
              <Button
                type="primary"
                htmlType="submit"
                loading={changePasswordLoading}
              >
                Cập Nhật Mật Khẩu
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </Layout>
  );
};
