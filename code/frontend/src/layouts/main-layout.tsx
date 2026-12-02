import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  Layout,
  Menu,
  Button,
  Dropdown,
  Space,
  Typography,
  Tag,
  Input,
  Drawer,
  ConfigProvider,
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
  SearchOutlined,
  CompassOutlined,
  HistoryOutlined,
  ClockCircleOutlined,
  MenuOutlined,
  BarChartOutlined,
} from '@ant-design/icons';
import { useAuth } from '../hooks/use-auth';
import { UserRole } from '../types/auth';
import { UserAvatar } from '../components/common/user-avatar';
import { NotificationBell } from '../components/features/notifications/notification-bell';
import { NewTaskAlertModal } from '../components/features/tasks/new-task-alert-modal';
import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from '../components/common/language-switcher';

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
  const { t } = useTranslation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [windowWidth, setWindowWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1200,
  );

  const navigate = useNavigate();
  const location = useLocation();
  const { user, role, logout } = useAuth();

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isMobile = windowWidth < 768;

  // Xây dựng Menu theo từng Role cụ thể với Group Header
  const getRoleMenuItems = (): MenuProps['items'] => {
    if (role === UserRole.ADMIN) {
      return [
        {
          type: 'group',
          label: t('nav.groups.overview'),
          children: [
            {
              key: '/dashboard',
              icon: <DashboardOutlined style={{ fontSize: 16 }} />,
              label: t('nav.items.dashboard'),
              onClick: () => {
                navigate('/dashboard');
                if (isMobile) setMobileDrawerOpen(false);
              },
            },
          ],
        },
        {
          type: 'group',
          label: t('nav.groups.management'),
          children: [
            {
              key: '/users',
              icon: <TeamOutlined style={{ fontSize: 16 }} />,
              label: t('nav.items.users'),
              onClick: () => {
                navigate('/users');
                if (isMobile) setMobileDrawerOpen(false);
              },
            },
            {
              key: '/projects',
              icon: <ProjectOutlined style={{ fontSize: 16 }} />,
              label: t('nav.items.projects'),
              onClick: () => {
                navigate('/projects');
                if (isMobile) setMobileDrawerOpen(false);
              },
            },
            {
              key: '/tasks',
              icon: <CheckSquareOutlined style={{ fontSize: 16 }} />,
              label: t('nav.items.tasks'),
              onClick: () => {
                navigate('/tasks');
                if (isMobile) setMobileDrawerOpen(false);
              },
            },
            {
              key: '/extensions',
              icon: <ClockCircleOutlined style={{ fontSize: 16 }} />,
              label: t('nav.items.extensions'),
              onClick: () => {
                navigate('/extensions');
                if (isMobile) setMobileDrawerOpen(false);
              },
            },
          ],
        },
        {
          type: 'group',
          label: t('nav.groups.reports_and_system'),
          children: [
            {
              key: '/reports',
              icon: <BarChartOutlined style={{ fontSize: 16 }} />,
              label: t('nav.items.reports'),
              onClick: () => {
                navigate('/reports');
                if (isMobile) setMobileDrawerOpen(false);
              },
            },
            {
              key: '/notifications',
              icon: <BellOutlined style={{ fontSize: 16 }} />,
              label: t('nav.items.notifications'),
              onClick: () => {
                navigate('/notifications');
                if (isMobile) setMobileDrawerOpen(false);
              },
            },
            {
              key: '/activities',
              icon: <HistoryOutlined style={{ fontSize: 16 }} />,
              label: t('nav.items.activities'),
              onClick: () => {
                navigate('/activities');
                if (isMobile) setMobileDrawerOpen(false);
              },
            },
          ],
        },
      ];
    }

    if (role === UserRole.PM) {
      return [
        {
          type: 'group',
          label: t('nav.groups.overview'),
          children: [
            {
              key: '/dashboard',
              icon: <DashboardOutlined style={{ fontSize: 16 }} />,
              label: t('nav.items.dashboard'),
              onClick: () => {
                navigate('/dashboard');
                if (isMobile) setMobileDrawerOpen(false);
              },
            },
          ],
        },
        {
          type: 'group',
          label: t('nav.groups.workspace'),
          children: [
            {
              key: '/projects',
              icon: <ProjectOutlined style={{ fontSize: 16 }} />,
              label: t('nav.items.my_projects'),
              onClick: () => {
                navigate('/projects');
                if (isMobile) setMobileDrawerOpen(false);
              },
            },
            {
              key: '/tasks',
              icon: <CheckSquareOutlined style={{ fontSize: 16 }} />,
              label: t('nav.items.tasks'),
              onClick: () => {
                navigate('/tasks');
                if (isMobile) setMobileDrawerOpen(false);
              },
            },
            {
              key: '/users',
              icon: <TeamOutlined style={{ fontSize: 16 }} />,
              label: t('nav.items.members'),
              onClick: () => {
                navigate('/users');
                if (isMobile) setMobileDrawerOpen(false);
              },
            },
            {
              key: '/roadmap',
              icon: <CompassOutlined style={{ fontSize: 16 }} />,
              label: t('nav.items.roadmap'),
              onClick: () => {
                navigate('/roadmap');
                if (isMobile) setMobileDrawerOpen(false);
              },
            },
            {
              key: '/extensions',
              icon: <ClockCircleOutlined style={{ fontSize: 16 }} />,
              label: t('nav.items.extensions'),
              onClick: () => {
                navigate('/extensions');
                if (isMobile) setMobileDrawerOpen(false);
              },
            },
          ],
        },
        {
          type: 'group',
          label: t('nav.groups.analytics_and_system'),
          children: [
            {
              key: '/reports',
              icon: <BarChartOutlined style={{ fontSize: 16 }} />,
              label: t('nav.items.reports'),
              onClick: () => {
                navigate('/reports');
                if (isMobile) setMobileDrawerOpen(false);
              },
            },
            {
              key: '/activities',
              icon: <HistoryOutlined style={{ fontSize: 16 }} />,
              label: t('nav.items.activities'),
              onClick: () => {
                navigate('/activities');
                if (isMobile) setMobileDrawerOpen(false);
              },
            },
            {
              key: '/notifications',
              icon: <BellOutlined style={{ fontSize: 16 }} />,
              label: t('nav.items.notifications'),
              onClick: () => {
                navigate('/notifications');
                if (isMobile) setMobileDrawerOpen(false);
              },
            },
          ],
        },
      ];
    }

    // MEMBER
    return [
      {
        type: 'group',
        label: t('nav.groups.overview'),
        children: [
          {
            key: '/dashboard',
            icon: <DashboardOutlined style={{ fontSize: 16 }} />,
            label: t('nav.items.dashboard'),
            onClick: () => {
                navigate('/dashboard');
                if (isMobile) setMobileDrawerOpen(false);
            },
          },
        ],
      },
      {
        type: 'group',
        label: t('nav.groups.workspace'),
        children: [
          {
            key: '/projects',
            icon: <ProjectOutlined style={{ fontSize: 16 }} />,
            label: t('nav.items.my_projects'),
            onClick: () => {
              navigate('/projects');
              if (isMobile) setMobileDrawerOpen(false);
            },
          },
          {
            key: '/tasks',
            icon: <CheckSquareOutlined style={{ fontSize: 16 }} />,
            label: t('nav.items.my_tasks'),
            onClick: () => {
              navigate('/tasks');
              if (isMobile) setMobileDrawerOpen(false);
            },
          },
          {
            key: '/roadmap',
            icon: <CompassOutlined style={{ fontSize: 16 }} />,
            label: t('nav.items.roadmap'),
            onClick: () => {
              navigate('/roadmap');
              if (isMobile) setMobileDrawerOpen(false);
            },
          },
          {
            key: '/extensions',
            icon: <ClockCircleOutlined style={{ fontSize: 16 }} />,
            label: t('nav.items.my_extensions'),
            onClick: () => {
              navigate('/extensions');
              if (isMobile) setMobileDrawerOpen(false);
            },
          },
        ],
      },
      {
        type: 'group',
        label: t('nav.groups.system'),
        children: [
          {
            key: '/notifications',
            icon: <BellOutlined style={{ fontSize: 16 }} />,
            label: t('nav.items.notifications'),
            onClick: () => {
              navigate('/notifications');
              if (isMobile) setMobileDrawerOpen(false);
            },
          },
        ],
      },
    ];
  };

  const handleGlobalSearch = (val: string) => {
    const trimmed = val.trim();
    if (!trimmed) return;
    navigate(`/tasks?search=${encodeURIComponent(trimmed)}`);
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
      label: t('nav.user_menu.profile'),
      onClick: () => navigate('/profile'),
    },
    {
      key: 'notifications',
      icon: <BellOutlined />,
      label: t('nav.user_menu.notifications'),
      onClick: () => navigate('/notifications'),
    },
    {
      key: 'change-password',
      icon: <KeyOutlined />,
      label: t('nav.user_menu.change_password'),
      onClick: () => navigate('/change-password'),
    },
    { type: 'divider' },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: t('nav.user_menu.logout'),
      danger: true,
      onClick: () => {
        logout();
        navigate('/login');
      },
    },
  ];

  const getSelectedKeys = (): string[] => {
    const path = location.pathname;
    if (path.startsWith('/projects')) return ['/projects'];
    if (path.startsWith('/tasks')) return ['/tasks'];
    if (path.startsWith('/users')) return ['/users'];
    if (path.startsWith('/roadmap')) return ['/roadmap'];
    if (path.startsWith('/extensions')) return ['/extensions'];
    if (path.startsWith('/reports')) return ['/reports'];
    if (path.startsWith('/activities')) return ['/activities'];
    if (path.startsWith('/notifications')) return ['/notifications'];
    if (path === '/' || path.startsWith('/dashboard')) return ['/dashboard'];
    return [path];
  };

  // Render Sidebar Content
  const renderSidebarContent = (isDrawer = false) => (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        background: '#0f172a',
      }}
    >
      {/* Brand Header */}
      <div
        style={{
          height: HEADER_HEIGHT,
          display: 'flex',
          alignItems: 'center',
          justifyContent: collapsed && !isDrawer ? 'center' : 'flex-start',
          padding: collapsed && !isDrawer ? '0' : '0 18px',
          borderBottom: '1px solid #1e293b',
          gap: 10,
        }}
      >
        <div
          style={{
            width: 32,
            height: 32,
            borderRadius: 6,
            background: '#2563eb',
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
        {(!collapsed || isDrawer) && (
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

      {/* Menu items */}
      <div style={{ flex: 1, padding: '12px 0', overflowY: 'auto' }}>
        <ConfigProvider
          theme={{
            components: {
              Menu: {
                darkItemBg: '#0f172a',
                darkItemSelectedBg: '#1e293b',
                darkItemColor: '#94a3b8',
                darkItemSelectedColor: '#ffffff',
                darkItemHoverColor: '#ffffff',
                darkItemHoverBg: 'rgba(255, 255, 255, 0.05)',
                darkGroupTitleColor: '#64748b',
                groupTitleFontSize: 11,
                itemBorderRadius: 6,
                itemMarginInline: 8,
              },
            },
          }}
        >
          <Menu
            theme="dark"
            mode="inline"
            selectedKeys={getSelectedKeys()}
            items={getRoleMenuItems()}
            style={{
              background: 'transparent',
              borderRight: 0,
            }}
          />
        </ConfigProvider>
      </div>

      {/* Footer */}
      <div
        style={{
          padding: collapsed && !isDrawer ? '12px 8px' : '14px 18px',
          borderTop: '1px solid #1e293b',
          display: 'flex',
          alignItems: 'center',
          justifyContent: collapsed && !isDrawer ? 'center' : 'space-between',
        }}
      >
        {(!collapsed || isDrawer) && (
          <Text style={{ fontSize: 11, color: '#64748b' }}>
            {t('nav.footer.version')}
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
    </div>
  );

  return (
    <Layout style={{ minHeight: '100vh', background: '#f8fafc' }}>
      {/* 1. Desktop / Tablet Sidebar */}
      {!isMobile && (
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
          }}
        >
          {renderSidebarContent(false)}
        </Sider>
      )}

      {/* 2. Mobile Drawer Sidebar */}
      {isMobile && (
        <Drawer
          placement="left"
          open={mobileDrawerOpen}
          onClose={() => setMobileDrawerOpen(false)}
          closable={false}
          styles={{ body: { padding: 0, background: '#0f172a' } }}
          width={260}
        >
          {renderSidebarContent(true)}
        </Drawer>
      )}

      {/* 3. Main Area */}
      <Layout style={{ background: '#f8fafc', minWidth: 0 }}>
        {/* Topbar */}
        <Header
          style={{
            height: HEADER_HEIGHT,
            padding: isMobile ? '0 16px' : '0 24px',
            background: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid #e2e8f0',
            position: 'sticky',
            top: 0,
            zIndex: 99,
            gap: 16,
          }}
        >
          {/* Left section: Collapse / Mobile Drawer toggle + Global Search */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, maxWidth: 480 }}>
            {isMobile ? (
              <Button
                type="text"
                icon={<MenuOutlined />}
                onClick={() => setMobileDrawerOpen(true)}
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
            ) : (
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
            )}

            {/* Global Search Input */}
            <Input
              placeholder={t('nav.header.search_placeholder')}
              prefix={<SearchOutlined style={{ color: '#94a3b8', marginRight: 4 }} />}
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              onPressEnter={(e) => handleGlobalSearch((e.target as HTMLInputElement).value)}
              allowClear
              style={{
                borderRadius: 8,
                backgroundColor: '#f8fafc',
                borderColor: '#e2e8f0',
                height: 36,
                fontSize: 13,
                width: '100%',
                maxWidth: 340,
              }}
            />
          </div>

          {/* Right section: Language switcher + Notification bell + User profile */}
          <Space size={16} align="center">
            <LanguageSwitcher size="small" />
            <NotificationBell />

            <Dropdown
              menu={{ items: userMenuItems }}
              placement="bottomRight"
              trigger={['click']}
            >
              <div
                style={{
                  cursor: 'pointer',
                  padding: '4px 8px',
                  borderRadius: 6,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  userSelect: 'none',
                }}
              >
                <UserAvatar
                  fullName={user?.fullName || 'Người dùng'}
                  avatarUrl={user?.avatarUrl}
                  role={role || undefined}
                  size={32}
                  showName={false}
                />
                {!isMobile && (
                  <div style={{ lineHeight: 1.2, textAlign: 'left' }}>
                    <Text
                      strong
                      style={{
                        fontSize: 13,
                        color: '#0f172a',
                        display: 'block',
                      }}
                    >
                      {user?.fullName || 'Người dùng'}
                    </Text>
                    <Tag
                      color={role ? roleTagColor[role] : 'default'}
                      style={{
                        fontSize: 10,
                        margin: 0,
                        padding: '0 4px',
                        borderRadius: 4,
                        border: 'none',
                        lineHeight: '14px',
                        textTransform: 'uppercase',
                      }}
                    >
                      {role || 'USER'}
                    </Tag>
                  </div>
                )}
              </div>
            </Dropdown>
          </Space>
        </Header>

        {/* Content Area */}
        <Content
          style={{
            padding: isMobile ? '16px' : '24px',
            minHeight: 'calc(100vh - 56px)',
            maxWidth: 1600,
            width: '100%',
            margin: '0 auto',
            boxSizing: 'border-box',
          }}
        >
          <Outlet />
        </Content>

        {/* Popup thông báo công việc mới cho Member khi vào hệ thống */}
        <NewTaskAlertModal />
      </Layout>
    </Layout>
  );
};
