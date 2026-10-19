import React, { useState, useEffect } from 'react';
import {
  Card,
  Row,
  Col,
  Form,
  Input,
  Button,
  Typography,
  Tag,
  Descriptions,
  Divider,
  Upload,
  message,
} from 'antd';
import { CameraOutlined } from '@ant-design/icons';
import { useAuth } from '../../hooks/use-auth';
import { userService } from '../../services/user.service';
import { PageHeader } from '../../components/common/page-header';
import { UserAvatar } from '../../components/common/user-avatar';
import { UserRole } from '../../types/auth';

const { Title, Text } = Typography;

interface ProfileFormValues {
  fullName: string;
  phone?: string;
}

const roleTagConfig: Record<UserRole, { color: string; label: string }> = {
  [UserRole.ADMIN]: { color: 'red', label: 'Quản trị viên' },
  [UserRole.PM]: { color: 'blue', label: 'Quản lý dự án' },
  [UserRole.MEMBER]: { color: 'green', label: 'Thành viên' },
};

export const ProfilePage: React.FC = () => {
  const { user, updateCurrentUser } = useAuth();
  const [form] = Form.useForm<ProfileFormValues>();
  const [submitting, setSubmitting] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  useEffect(() => {
    if (user) {
      form.setFieldsValue({
        fullName: user.fullName,
        phone: user.phone || '',
      });
    }
  }, [user, form]);

  const handleFinish = async (values: ProfileFormValues) => {
    setSubmitting(true);
    try {
      const res = await userService.updateProfile({
        fullName: values.fullName.trim(),
        phone: values.phone?.trim() || undefined,
      });

      if (res.data) {
        updateCurrentUser(res.data);
        message.success('Cập nhật thông tin thành công!');
      }
    } catch (error: any) {
      message.error(
        error.response?.data?.message || 'Không thể cập nhật hồ sơ cá nhân. Vui lòng thử lại!',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleBeforeAvatarUpload = (file: File) => {
    const isImage = file.type.startsWith('image/');
    if (!isImage) {
      message.error('Chỉ được tải lên tệp định dạng hình ảnh (PNG, JPG, WEBP, GIF)!');
      return Upload.LIST_IGNORE;
    }
    const isLt5M = file.size / 1024 / 1024 < 5;
    if (!isLt5M) {
      message.error('Dung lượng hình ảnh không được vượt quá 5MB!');
      return Upload.LIST_IGNORE;
    }
    return true;
  };

  const handleCustomAvatarUpload = async (options: any) => {
    const { file } = options;
    setUploadingAvatar(true);
    try {
      const res = await userService.uploadAvatar(file as File);
      if (res.data) {
        updateCurrentUser(res.data);
        message.success('Cập nhật ảnh đại diện thành công!');
      }
    } catch (err: any) {
      message.error(
        err.response?.data?.message || 'Không thể tải lên ảnh đại diện. Vui lòng thử lại!',
      );
    } finally {
      setUploadingAvatar(false);
    }
  };

  if (!user) {
    return null;
  }

  return (
    <div style={{ maxWidth: 1080, margin: '0 auto', paddingBottom: 32 }}>
      <PageHeader
        title="Hồ Sơ Cá Nhân"
        breadcrumbs={[
          { title: 'Trang chủ', path: '/dashboard' },
          { title: 'Hồ sơ cá nhân' },
        ]}
      />

      <Row gutter={[24, 24]}>
        {/* Left Column: User Summary Card */}
        <Col xs={24} md={8}>
          <Card
            style={{
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              textAlign: 'center',
            }}
            styles={{ body: { padding: '32px 24px' } }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 16 }}>
              <UserAvatar
                fullName={user.fullName}
                avatarUrl={user.avatarUrl}
                role={user.role}
                size={80}
                showName={false}
              />
              <div style={{ marginTop: 12 }}>
                <Upload
                  showUploadList={false}
                  beforeUpload={handleBeforeAvatarUpload}
                  customRequest={handleCustomAvatarUpload}
                  accept="image/png,image/jpeg,image/webp,image/gif"
                >
                  <Button
                    icon={<CameraOutlined />}
                    size="small"
                    loading={uploadingAvatar}
                    style={{ borderRadius: 6 }}
                  >
                    Đổi Ảnh Đại Diện
                  </Button>
                </Upload>
              </div>
            </div>

            <Title level={4} style={{ margin: '0 0 4px 0', color: '#0f172a' }}>
              {user.fullName}
            </Title>
            <Text type="secondary" style={{ display: 'block', fontSize: 13, marginBottom: 12 }}>
              {user.email}
            </Text>

            <div style={{ marginBottom: 20 }}>
              <Tag
                color={roleTagConfig[user.role]?.color || 'default'}
                style={{ fontSize: 12, padding: '2px 8px', borderRadius: 4 }}
              >
                {roleTagConfig[user.role]?.label || user.role}
              </Tag>
              <Tag color="success" style={{ fontSize: 12, padding: '2px 8px', borderRadius: 4 }}>
                Đang hoạt động
              </Tag>
            </div>

            <Divider style={{ margin: '16px 0' }} />

            <Descriptions column={1} size="small" style={{ textAlign: 'left' }}>
              <Descriptions.Item label="Ngày tham gia">
                <Text type="secondary">
                  {user.createdAt
                    ? new Date(user.createdAt).toLocaleDateString('vi-VN', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                      })
                    : '---'}
                </Text>
              </Descriptions.Item>
            </Descriptions>
          </Card>
        </Col>

        {/* Right Column: Editable Profile Form */}
        <Col xs={24} md={16}>
          <Card
            title="Chỉnh Sửa Thông Tin Cá Nhân"
            style={{
              borderRadius: 8,
              border: '1px solid #e2e8f0',
            }}
            styles={{ body: { padding: 24 } }}
          >
            <Form
              form={form}
              layout="vertical"
              onFinish={handleFinish}
              requiredMark={false}
            >
              <Form.Item
                label={<span style={{ fontWeight: 500, color: '#334155' }}>Họ và tên đầy đủ</span>}
                name="fullName"
                rules={[
                  { required: true, message: 'Vui lòng nhập họ và tên của bạn' },
                  { min: 2, message: 'Họ và tên phải có tối thiểu 2 ký tự' },
                ]}
              >
                <Input
                  placeholder="Nhập họ và tên"
                  size="middle"
                />
              </Form.Item>

              <Form.Item
                label={<span style={{ fontWeight: 500, color: '#334155' }}>Số điện thoại liên hệ</span>}
                name="phone"
              >
                <Input
                  placeholder="0912345678"
                  size="middle"
                />
              </Form.Item>

              <Form.Item
                label={<span style={{ fontWeight: 500, color: '#64748b' }}>Email tài khoản</span>}
              >
                <Input
                  value={user.email}
                  disabled
                  size="middle"
                  style={{ background: '#f8fafc', color: '#64748b' }}
                />
              </Form.Item>

              <Form.Item
                label={<span style={{ fontWeight: 500, color: '#64748b' }}>Vai trò hệ thống</span>}
              >
                <Input
                  value={roleTagConfig[user.role]?.label || user.role}
                  disabled
                  size="middle"
                  style={{ background: '#f8fafc', color: '#64748b' }}
                />
              </Form.Item>

              <Divider style={{ margin: '20px 0' }} />

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={submitting}
                  style={{ background: '#1677ff' }}
                >
                  Lưu Thay Đổi
                </Button>
              </div>
            </Form>
          </Card>
        </Col>
      </Row>
    </div>
  );
};
