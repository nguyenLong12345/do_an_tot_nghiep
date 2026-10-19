import React, { useState, useEffect } from 'react';
import { Card, Form, Input, Button, Typography, Alert, message } from 'antd';
import { LockOutlined, KeyOutlined, CheckCircleOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { authService } from '../../services/auth.service';

const { Title, Text } = Typography;

interface ResetPasswordFormValues {
  token: string;
  newPassword: string;
  confirmPassword: string;
}

export const ResetPasswordPage: React.FC = () => {
  const [form] = Form.useForm<ResetPasswordFormValues>();
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const tokenFromUrl = searchParams.get('token');
    if (tokenFromUrl) {
      form.setFieldsValue({ token: tokenFromUrl });
    }
  }, [searchParams, form]);

  const handleFinish = async (values: ResetPasswordFormValues) => {
    setLoading(true);
    setErrorMessage(null);
    try {
      await authService.resetPassword({
        token: values.token,
        newPassword: values.newPassword,
      });
      setIsSuccess(true);
      message.success('Đặt lại mật khẩu thành công! Đang chuyển hướng...');
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (error: any) {
      setErrorMessage(
        error.response?.data?.message ||
          'Không thể đặt lại mật khẩu. Token có thể đã hết hạn hoặc không hợp lệ.',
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
          Đặt Lại Mật Khẩu
        </Title>
        <Text type="secondary" style={{ fontSize: 13, color: '#64748b' }}>
          Thiết lập mật khẩu an toàn mới cho tài khoản của bạn
        </Text>
      </div>

      {isSuccess && (
        <Alert
          message="Đặt lại mật khẩu thành công!"
          description="Hệ thống đang chuyển hướng bạn về trang Đăng nhập..."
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
          label={<span style={{ fontWeight: 500, color: '#334155' }}>Mã Token xác thực</span>}
          name="token"
          rules={[{ required: true, message: 'Vui lòng cung cấp mã token khôi phục' }]}
        >
          <Input
            prefix={<KeyOutlined style={{ color: '#94a3b8' }} />}
            placeholder="Nhập mã token từ email"
            size="large"
          />
        </Form.Item>

        <Form.Item
          label={<span style={{ fontWeight: 500, color: '#334155' }}>Mật khẩu mới</span>}
          name="newPassword"
          rules={[
            { required: true, message: 'Vui lòng nhập mật khẩu mới' },
            { min: 6, message: 'Mật khẩu phải từ 6 ký tự trở lên' },
          ]}
        >
          <Input.Password
            prefix={<LockOutlined style={{ color: '#94a3b8' }} />}
            placeholder="Tối thiểu 6 ký tự"
            size="large"
          />
        </Form.Item>

        <Form.Item
          label={<span style={{ fontWeight: 500, color: '#334155' }}>Xác nhận mật khẩu mới</span>}
          name="confirmPassword"
          dependencies={['newPassword']}
          rules={[
            { required: true, message: 'Vui lòng xác nhận lại mật khẩu' },
            ({ getFieldValue }) => ({
              validator(_, value) {
                if (!value || getFieldValue('newPassword') === value) {
                  return Promise.resolve();
                }
                return Promise.reject(new Error('Mật khẩu xác nhận không trùng khớp!'));
              },
            }),
          ]}
        >
          <Input.Password
            prefix={<LockOutlined style={{ color: '#94a3b8' }} />}
            placeholder="Nhập lại mật khẩu mới"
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
            icon={<CheckCircleOutlined />}
            disabled={isSuccess}
            style={{ fontWeight: 500, height: 42 }}
          >
            Lưu mật khẩu mới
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
