import React, { useState } from 'react';
import { Card, Form, Input, Button, Typography, Space, Alert, Tag } from 'antd';
import { MailOutlined, LockOutlined, LoginOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/use-auth';
import type { LoginPayload } from '../../types/auth';

const { Title, Text } = Typography;

export const LoginPage: React.FC = () => {
  const [form] = Form.useForm<LoginPayload>();
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleFinish = async (values: LoginPayload) => {
    setLoading(true);
    setErrorMessage(null);
    try {
      await login(values);
      navigate('/dashboard');
    } catch (error: any) {
      const msg =
        error.response?.data?.message ||
        'Đăng nhập không thành công. Vui lòng kiểm tra lại email hoặc mật khẩu.';
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleFillDemo = (email: string, pass: string) => {
    form.setFieldsValue({
      email,
      password: pass,
    });
    setErrorMessage(null);
  };

  return (
    <Card
      style={{
        width: '100%',
        borderRadius: 8,
        border: '1px solid #e2e8f0',
        boxShadow: '0 4px 12px rgba(15, 23, 42, 0.05)',
      }}
      styles={{ body: { padding: '32px' } }}
    >
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <Title level={3} style={{ marginBottom: 6, color: '#0f172a', fontWeight: 600 }}>
          Đăng Nhập
        </Title>
        <Text type="secondary" style={{ fontSize: 13, color: '#64748b' }}>
          Nhập thông tin xác thực để truy cập hệ thống doanh nghiệp
        </Text>
      </div>

      {errorMessage && (
        <Alert
          message={errorMessage}
          type="error"
          showIcon
          style={{ marginBottom: 16, borderRadius: 6 }}
        />
      )}

      <Form
        form={form}
        layout="vertical"
        onFinish={handleFinish}
        requiredMark={false}
      >
        <Form.Item
          label={<span style={{ fontWeight: 500, color: '#334155' }}>Email công việc</span>}
          name="email"
          rules={[
            { required: true, message: 'Vui lòng nhập email công việc' },
            { type: 'email', message: 'Email không đúng định dạng' },
          ]}
        >
          <Input
            prefix={<MailOutlined style={{ color: '#94a3b8' }} />}
            placeholder="admin@htqlcv.com"
            size="large"
          />
        </Form.Item>

        <Form.Item
          label={<span style={{ fontWeight: 500, color: '#334155' }}>Mật khẩu</span>}
          name="password"
          rules={[
            { required: true, message: 'Vui lòng nhập mật khẩu' },
            { min: 6, message: 'Mật khẩu phải từ 6 ký tự trở lên' },
          ]}
        >
          <Input.Password
            prefix={<LockOutlined style={{ color: '#94a3b8' }} />}
            placeholder="••••••••"
            size="large"
          />
        </Form.Item>

        <Form.Item style={{ marginBottom: 16 }}>
          <Button
            type="primary"
            htmlType="submit"
            size="large"
            block
            loading={loading}
            icon={<LoginOutlined />}
            style={{ fontWeight: 500, height: 42 }}
          >
            Đăng nhập
          </Button>
        </Form.Item>

        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <Space>
            <Text type="secondary" style={{ fontSize: 13 }}>Quên mật khẩu?</Text>
            <Button
              type="link"
              style={{ padding: 0, fontSize: 13 }}
              onClick={() => navigate('/forgot-password')}
            >
              Khôi phục ngay
            </Button>
          </Space>
        </div>

        {/* Demo Fast Login Helpers */}
        <div
          style={{
            background: '#f8fafc',
            padding: '12px 14px',
            borderRadius: 6,
            border: '1px dashed #cbd5e1',
          }}
        >
          <Text
            type="secondary"
            style={{ fontSize: 12, display: 'block', marginBottom: 8, fontWeight: 500 }}
          >
            Tài khoản demo:
          </Text>
          <Space size={[6, 6]} wrap>
            <Tag
              color="geekblue"
              style={{ cursor: 'pointer', borderRadius: 4, padding: '2px 8px' }}
              onClick={() => handleFillDemo('admin@htqlcv.com', 'Admin@123456')}
            >
              Admin
            </Tag>
            <Tag
              color="blue"
              style={{ cursor: 'pointer', borderRadius: 4, padding: '2px 8px' }}
              onClick={() => handleFillDemo('pm@htqlcv.com', 'Pm@123456')}
            >
              Project Manager
            </Tag>
            <Tag
              color="green"
              style={{ cursor: 'pointer', borderRadius: 4, padding: '2px 8px' }}
              onClick={() => handleFillDemo('member@htqlcv.com', 'Member@123456')}
            >
              Member
            </Tag>
          </Space>
        </div>
      </Form>
    </Card>
  );
};
