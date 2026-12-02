import React, { useState } from 'react';
import { Card, Form, Input, Button, Alert, message, Divider } from 'antd';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { authService } from '../../services/auth.service';
import { PageHeader } from '../../components/common/page-header';
import type { ChangePasswordPayload } from '../../types/auth';

interface ChangePasswordFormValues extends ChangePasswordPayload {
  confirmPassword: string;
}

export const ChangePasswordPage: React.FC = () => {
  const { t } = useTranslation();
  const [form] = Form.useForm<ChangePasswordFormValues>();
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  const handleFinish = async (values: ChangePasswordFormValues) => {
    setSubmitting(true);
    setSuccess(false);
    try {
      await authService.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      setSuccess(true);
      message.success(t('profile.change_password.success_message'));
      form.resetFields();
    } catch (error: any) {
      message.error(
        error.response?.data?.message || t('common.error_occurred'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: 640, margin: '0 auto', paddingBottom: 32 }}>
      <PageHeader
        title={t('profile.change_password.title')}
        breadcrumbs={[
          { title: t('nav.dashboard'), path: '/dashboard' },
          { title: t('profile.title'), path: '/profile' },
          { title: t('profile.change_password.title') },
        ]}
      />

      <Card
        title={t('profile.change_password.card_title')}
        style={{
          borderRadius: 8,
          border: '1px solid #e2e8f0',
        }}
        styles={{ body: { padding: 28 } }}
      >
        {success && (
          <Alert
            message={t('profile.change_password.success_message')}
            description={t('profile.change_password.success_alert_desc')}
            type="success"
            showIcon
            style={{ marginBottom: 20, borderRadius: 6 }}
          />
        )}

        <Form
          form={form}
          layout="vertical"
          onFinish={handleFinish}
        >
          <Form.Item
            label={<span style={{ fontWeight: 500, color: '#334155' }}>{t('profile.change_password.old_password_label')}</span>}
            name="currentPassword"
            rules={[{ required: true, message: t('profile.change_password.old_password_required') }]}
          >
            <Input.Password
              placeholder={t('profile.change_password.old_password_placeholder')}
              size="middle"
            />
          </Form.Item>

          <Divider style={{ margin: '16px 0' }} />

          <Form.Item
            label={<span style={{ fontWeight: 500, color: '#334155' }}>{t('profile.change_password.new_password_label')}</span>}
            name="newPassword"
            rules={[
              { required: true, message: t('profile.change_password.new_password_required') },
              { min: 6, message: t('profile.change_password.new_password_min') },
            ]}
          >
            <Input.Password
              placeholder={t('profile.change_password.new_password_placeholder')}
              size="middle"
            />
          </Form.Item>

          <Form.Item
            label={<span style={{ fontWeight: 500, color: '#334155' }}>{t('profile.change_password.confirm_password_label')}</span>}
            name="confirmPassword"
            dependencies={['newPassword']}
            rules={[
              { required: true, message: t('profile.change_password.confirm_password_required') },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('newPassword') === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error(t('profile.change_password.confirm_password_mismatch')));
                },
              }),
            ]}
          >
            <Input.Password
              placeholder={t('profile.change_password.confirm_password_placeholder')}
              size="middle"
            />
          </Form.Item>

          <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
            <Button onClick={() => navigate('/profile')}>
              {t('common.cancel')}
            </Button>
            <Button
              type="primary"
              htmlType="submit"
              loading={submitting}
              style={{ background: '#1677ff' }}
            >
              {t('profile.change_password.submit_btn')}
            </Button>
          </div>
        </Form>
      </Card>
    </div>
  );
};

export default ChangePasswordPage;
