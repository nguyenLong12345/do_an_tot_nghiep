import React, { useState } from 'react';
import { Card, Form, Input, Button, Alert, message, Divider } from 'antd';
import { useNavigate } from 'react-router-dom';
import { authService } from '../../services/auth.service';
import { PageHeader } from '../../components/common/page-header';
import type { ChangePasswordPayload } from '../../types/auth';

interface ChangePasswordFormValues extends ChangePasswordPayload {
  confirmPassword: string;
}

export const ChangePasswordPage: React.FC = () => {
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
      message.success('Đổi mật khẩu thành công!');
      form.resetFields();
    } catch (error: any) {
      message.error(
        error.response?.data?.message ||
          'Không thể đổi mật khẩu. Vui lòng kiểm tra lại mật khẩu hiện tại.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: 640, margin: '0 auto', paddingBottom: 32 }}>
      <PageHeader
        title="Đặt Lại Mật Khẩu"
        breadcrumbs={[
          { title: 'Trang chủ', path: '/dashboard' },
          { title: 'Hồ sơ cá nhân', path: '/profile' },
          { title: 'Đặt lại mật khẩu' },
        ]}
      />

      <Card
        title="Thiết Lập Mật Khẩu Mới"
        style={{
          borderRadius: 8,
          border: '1px solid #e2e8f0',
        }}
        styles={{ body: { padding: 28 } }}
      >
        {success && (
          <Alert
            message="Đổi mật khẩu thành công!"
            description="Mật khẩu của bạn đã được cập nhật thành công trong toàn hệ thống."
            type="success"
            showIcon
            style={{ marginBottom: 20, borderRadius: 6 }}
          />
        )}

        <Form
          form={form}
          layout="vertical"
          onFinish={handleFinish}
          requiredMark={false}
        >
          <Form.Item
            label={<span style={{ fontWeight: 500, color: '#334155' }}>Mật khẩu hiện tại</span>}
            name="currentPassword"
            rules={[{ required: true, message: 'Vui lòng nhập mật khẩu hiện tại' }]}
          >
            <Input.Password
              placeholder="Nhập mật khẩu đang sử dụng"
              size="middle"
            />
          </Form.Item>

          <Divider style={{ margin: '16px 0' }} />

          <Form.Item
            label={<span style={{ fontWeight: 500, color: '#334155' }}>Mật khẩu mới</span>}
            name="newPassword"
            rules={[
              { required: true, message: 'Vui lòng nhập mật khẩu mới' },
              { min: 6, message: 'Mật khẩu phải từ 6 ký tự trở lên' },
            ]}
          >
            <Input.Password
              placeholder="Tối thiểu 6 ký tự"
              size="middle"
            />
          </Form.Item>

          <Form.Item
            label={<span style={{ fontWeight: 500, color: '#334155' }}>Xác nhận mật khẩu mới</span>}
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
            <Input.Password
              placeholder="Nhập lại mật khẩu mới"
              size="middle"
            />
          </Form.Item>

          <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
            <Button onClick={() => navigate('/profile')}>
              Hủy
            </Button>
            <Button
              type="primary"
              htmlType="submit"
              loading={submitting}
              style={{ background: '#1677ff' }}
            >
              Cập Nhật Mật Khẩu
            </Button>
          </div>
        </Form>
      </Card>
    </div>
  );
};
