import React, { useState } from 'react';
import { Card, Form, Input, Button, Typography, Alert } from 'antd';
import { ArrowLeftOutlined, SendOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { authService } from '../../services/auth.service';
import type { ForgotPasswordPayload } from '../../types/auth';

const { Title, Text } = Typography;

export const ForgotPasswordPage: React.FC = () => {
  const { t } = useTranslation();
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
        res.data?.message || t('auth.forgot_password.success_message'),
      );
      form.resetFields();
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
          {t('auth.forgot_password.title')}
        </Title>
        <Text type="secondary" style={{ fontSize: 13, color: '#64748b' }}>
          {t('auth.forgot_password.subtitle')}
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
      >
        <Form.Item
          label={<span style={{ fontWeight: 500, color: '#334155' }}>{t('auth.forgot_password.email_label')}</span>}
          name="email"
          rules={[
            { required: true, message: t('auth.forgot_password.validation.email_required') },
            { type: 'email', message: t('auth.forgot_password.validation.email_invalid') },
          ]}
        >
          <Input
            placeholder={t('auth.forgot_password.email_placeholder')}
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
            {t('auth.forgot_password.submit_button')}
          </Button>
        </Form.Item>

        <div style={{ textAlign: 'center' }}>
          <Button
            type="link"
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate('/login')}
            style={{ fontSize: 13 }}
          >
            {t('auth.forgot_password.back_to_login')}
          </Button>
        </div>
      </Form>
    </Card>
  );
};
