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
} from 'antd';
import type { MenuProps } from 'antd';
import {
  DashboardOutlined,
  ProjectOutlined,
  TeamOutlined,
  LogoutOutlined,
  UserOutlined,
  KeyOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  AppstoreOutlined,
  CheckSquareOutlined,
  BellOutlined,
} from '@ant-design/icons';
import { useAuth } from '../hooks/use-auth';
import { UserRole } from '../types/auth';
import { UserAvatar } from '../components/common/user-avatar';
import { NotificationBell } from '../components/features/notifications/notification-bell';

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

const SIDER_WIDTH = 240;
const SIDER_COLLAPSED_WIDTH = 72;
const HEADER_HEIGHT = 56;

const roleTagColor: Record<UserRole, string> = {
  [UserRole.ADMIN]: 'red',
  [UserRole.PM]: 'blue',
  [UserRole.MEMBER]: 'green',
};

export const MainLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);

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
    {
      key: '/tasks',
      icon: <CheckSquareOutlined style={{ fontSize: 16 }} />,
      label: role === UserRole.MEMBER ? 'Công việc của tôi' : 'Quản lý công việc',
      onClick: () => navigate('/tasks'),
    },
    {
      key: '/notifications',
      icon: <BellOutlined style={{ fontSize: 16 }} />,
      label: 'Thông báo',
      onClick: () => navigate('/notifications'),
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
      onClick: () => navigate('/profile'),
    },
    {
      key: 'notifications',
      icon: <BellOutlined />,
      label: 'Thông báo cá nhân',
      onClick: () => navigate('/notifications'),
    },
    {
      key: 'change-password',
      icon: <KeyOutlined />,
      label: 'Đặt lại mật khẩu',
      onClick: () => navigate('/change-password'),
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
            {/* Realtime Notification Bell */}
            <NotificationBell />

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
    </Layout>
  );
};
