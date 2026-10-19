import React, { useState } from 'react';
import { Card, Form, Input, Button, Typography, Alert } from 'antd';
import { MailOutlined, ArrowLeftOutlined, SendOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { authService } from '../../services/auth.service';
import type { ForgotPasswordPayload } from '../../types/auth';

const { Title, Text } = Typography;

export const ForgotPasswordPage: React.FC = () => {
  const [form] = Form.useForm<ForgotPasswordPayload>();
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleFinish = async (values: ForgotPasswordPayload) => {
    setLoading(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const res = await authService.forgotPassword(values);
      setSuccessMessage(
        res.data?.message ||
          'Nếu email tồn tại trong hệ thống, hướng dẫn đặt lại mật khẩu đã được gửi đến hòm thư của bạn.',
      );
      form.resetFields();
    } catch (error: any) {
      setErrorMessage(
        error.response?.data?.message ||
          'Không thể gửi yêu cầu đặt lại mật khẩu. Vui lòng thử lại sau.',
      );
    } finally {
      setLoading(false);
    }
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
          Khôi Phục Mật Khẩu
        </Title>
        <Text type="secondary" style={{ fontSize: 13, color: '#64748b' }}>
          Nhập email đăng ký tài khoản để nhận đường dẫn đặt lại mật khẩu
        </Text>
      </div>

      {successMessage && (
        <Alert
          message={successMessage}
          type="success"
          showIcon
          style={{ marginBottom: 16, borderRadius: 6 }}
        />
      )}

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
          label={<span style={{ fontWeight: 500, color: '#334155' }}>Email tài khoản</span>}
          name="email"
          rules={[
            { required: true, message: 'Vui lòng nhập email của bạn' },
            { type: 'email', message: 'Email không đúng định dạng' },
          ]}
        >
          <Input
            prefix={<MailOutlined style={{ color: '#94a3b8' }} />}
            placeholder="user@htqlcv.com"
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
            icon={<SendOutlined />}
            style={{ fontWeight: 500, height: 42 }}
          >
            Gửi yêu cầu khôi phục
          </Button>
        </Form.Item>

        <div style={{ textAlign: 'center' }}>
          <Button
            type="link"
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate('/login')}
            style={{ fontSize: 13 }}
          >
            Quay lại trang Đăng nhập
          </Button>
        </div>
      </Form>
    </Card>
  );
};
