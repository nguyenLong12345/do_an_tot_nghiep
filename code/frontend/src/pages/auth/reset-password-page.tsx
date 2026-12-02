import React, { useState } from 'react';
import { Card, Form, Input, Button, Typography, Alert, message } from 'antd';
import { CheckCircleOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { authService } from '../../services/auth.service';

const { Title, Text } = Typography;

interface ResetPasswordFormValues {
  newPassword: string;
  confirmPassword: string;
}

export const ResetPasswordPage: React.FC = () => {
  const { t } = useTranslation();
  const [form] = Form.useForm<ResetPasswordFormValues>();
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get('token') || '';

  const handleFinish = async (values: ResetPasswordFormValues) => {
    if (!token) {
      setErrorMessage(
        'Đường dẫn đặt lại mật khẩu không hợp lệ hoặc thiếu mã token. Vui lòng yêu cầu lại liên kết từ trang Quên mật khẩu.',
      );
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    try {
      await authService.resetPassword({
        token,
        newPassword: values.newPassword,
      });
      setIsSuccess(true);
      message.success(t('auth.reset_password.success_message'));
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (error: any) {
      setErrorMessage(
        error.response?.data?.message || t('common.messages.network_error'),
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
          {t('auth.reset_password.title')}
        </Title>
        <Text type="secondary" style={{ fontSize: 13, color: '#64748b' }}>
          {t('auth.reset_password.subtitle')}
        </Text>
      </div>

      {!token && (
        <Alert
          message="Thiếu mã token xác thực"
          description="Đường dẫn không chứa mã token hợp lệ. Vui lòng kiểm tra lại liên kết trong email hoặc gửi lại yêu cầu khôi phục."
          type="warning"
          showIcon
          style={{ marginBottom: 16, borderRadius: 6 }}
        />
      )}

      {isSuccess && (
        <Alert
          message={t('auth.reset_password.success_message')}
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
      >
        <Form.Item
          label={<span style={{ fontWeight: 500, color: '#334155' }}>{t('auth.reset_password.new_password_label')}</span>}
          name="newPassword"
          rules={[
            { required: true, message: t('auth.reset_password.validation.password_required') },
            { min: 6, message: t('auth.reset_password.validation.password_min') },
          ]}
        >
          <Input.Password
            placeholder={t('auth.reset_password.new_password_placeholder')}
            size="large"
          />
        </Form.Item>

        <Form.Item
          label={<span style={{ fontWeight: 500, color: '#334155' }}>{t('auth.reset_password.confirm_password_label')}</span>}
          name="confirmPassword"
          dependencies={['newPassword']}
          rules={[
            { required: true, message: t('auth.reset_password.validation.confirm_required') },
            ({ getFieldValue }) => ({
              validator(_, value) {
                if (!value || getFieldValue('newPassword') === value) {
                  return Promise.resolve();
                }
                return Promise.reject(new Error(t('auth.reset_password.validation.password_mismatch')));
              },
            }),
          ]}
        >
          <Input.Password
            placeholder={t('auth.reset_password.confirm_password_placeholder')}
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
            {t('auth.reset_password.submit_button')}
          </Button>
        </Form.Item>

        <div style={{ textAlign: 'center' }}>
          <Button
            type="link"
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate('/login')}
            style={{ fontSize: 13 }}
          >
            {t('auth.reset_password.back_to_login')}
          </Button>
        </div>
      </Form>
    </Card>
  );
};
