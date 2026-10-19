import React from 'react';
import { Outlet } from 'react-router-dom';
import { Typography, Row, Col } from 'antd';
import { AppstoreOutlined } from '@ant-design/icons';
import loginIllustration from '../assets/login-illustration.jpg';

const { Title, Text } = Typography;

export const AuthLayout: React.FC = () => {
  return (
    <div style={{ minHeight: '100vh', width: '100%', display: 'flex' }}>
      <Row style={{ width: '100%', minHeight: '100vh', margin: 0 }}>
        {/* Left Side: Illustration & Branding Pane (Hidden on Mobile) */}
        <Col
          xs={0}
          md={12}
          lg={12}
          xl={12}
          style={{
            background: '#ffffff',
            padding: '40px 48px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderRight: '1px solid #e2e8f0',
          }}
        >
          {/* Top Brand Logo */}
          <div style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 8,
                background: '#1677ff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                fontSize: 20,
                flexShrink: 0,
              }}
            >
              <AppstoreOutlined />
            </div>
            <div>
              <Text
                strong
                style={{
                  color: '#0f172a',
                  fontSize: 18,
                  fontWeight: 700,
                  letterSpacing: '0.02em',
                  display: 'block',
                  lineHeight: 1.2,
                }}
              >
                HTQLCV
              </Text>
              <Text style={{ color: '#64748b', fontSize: 13 }}>
                Project & Task Management
              </Text>
            </div>
          </div>

          {/* Middle Center: Illustration + Slogan */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              width: '100%',
              maxWidth: 520,
              margin: 'auto 0',
              padding: '16px 0',
            }}
          >
            <img
              src={loginIllustration}
              alt="Quản lý dự án và công việc tập trung"
              style={{
                width: '100%',
                maxWidth: 470,
                height: 'auto',
                objectFit: 'contain',
                marginBottom: 20,
              }}
            />
            <Title
              level={3}
              style={{
                color: '#0f172a',
                fontWeight: 700,
                margin: '0 0 8px 0',
                textAlign: 'center',
                fontSize: 22,
              }}
            >
              Quản lý dự án và công việc tập trung
            </Title>
            <Text
              style={{
                color: '#64748b',
                fontSize: 14,
                textAlign: 'center',
                display: 'block',
                lineHeight: 1.5,
                maxWidth: 440,
              }}
            >
              Theo dõi tiến độ, phân công nhiệm vụ và phối hợp nhóm trên một nền tảng duy nhất.
            </Text>
          </div>

          
        </Col>

        {/* Right Side: Form Container */}
        <Col
          xs={24}
          md={12}
          lg={12}
          xl={12}
          style={{
            background: '#f8fafc',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '32px 24px',
          }}
        >
          <div style={{ width: '100%', maxWidth: 420 }}>
            <Outlet />
          </div>
        </Col>
      </Row>
    </div>
  );
};
