import React, { useState, useEffect, useMemo } from 'react';
import {
  Card,
  Row,
  Col,
  Form,
  Input,
  Select,
  Button,
  Typography,
  Tag,
  Descriptions,
  Divider,
  Upload,
  message,
} from 'antd';
import { CameraOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/use-auth';
import { userService } from '../../services/user.service';
import { PageHeader } from '../../components/common/page-header';
import { UserAvatar } from '../../components/common/user-avatar';
import { UserRole, Gender } from '../../types/auth';
import { formatDate, getDaysDiffFromToday, getTodayDateString } from '../../utils/date';

const { Title, Text } = Typography;
const { TextArea } = Input;
const { Option } = Select;

interface ProfileFormValues {
  fullName: string;
  phone?: string;
  department?: string;
  position?: string;
  gender?: Gender;
  dateOfBirth?: string;
  address?: string;
  bio?: string;
}

export const ProfilePage: React.FC = () => {
  const { t } = useTranslation();
  const { user, updateCurrentUser } = useAuth();
  const [form] = Form.useForm<ProfileFormValues>();
  const [submitting, setSubmitting] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const roleTagConfig: Record<UserRole, { color: string; label: string }> = useMemo(() => ({
    [UserRole.ADMIN]: { color: 'red', label: t('users.roles.admin') },
    [UserRole.PM]: { color: 'blue', label: t('users.roles.pm') },
    [UserRole.MEMBER]: { color: 'green', label: t('users.roles.member') },
  }), [t]);

  useEffect(() => {
    if (user) {
      form.setFieldsValue({
        fullName: user.fullName,
        phone: user.phone || '',
        department: user.department || '',
        position: user.position || '',
        gender: user.gender,
        dateOfBirth: user.dateOfBirth ? user.dateOfBirth.substring(0, 10) : undefined,
        address: user.address || '',
        bio: user.bio || '',
      });
    }
  }, [user, form]);

  const handleFinish = async (values: ProfileFormValues) => {
    setSubmitting(true);
    try {
      const res = await userService.updateProfile({
        fullName: values.fullName.trim(),
        phone: values.phone?.trim() || undefined,
        department: values.department?.trim() || undefined,
        position: values.position?.trim() || undefined,
        gender: values.gender,
        dateOfBirth: values.dateOfBirth || undefined,
        address: values.address?.trim() || undefined,
        bio: values.bio?.trim() || undefined,
      });

      if (res.data) {
        updateCurrentUser(res.data);
        message.success(t('profile.info_card.update_success'));
      }
    } catch (error: any) {
      message.error(
        error.response?.data?.message || t('common.error_occurred'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleBeforeAvatarUpload = (file: File) => {
    const isImage = file.type.startsWith('image/');
    if (!isImage) {
      message.error(t('profile.avatar_card.upload_format_error'));
      return Upload.LIST_IGNORE;
    }
    const isLt5M = file.size / 1024 / 1024 < 5;
    if (!isLt5M) {
      message.error(t('profile.avatar_card.upload_size_error'));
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
        message.success(t('profile.avatar_card.upload_success'));
      }
    } catch (err: any) {
      message.error(
        err.response?.data?.message || t('common.error_occurred'),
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
        title={t('profile.title')}
        breadcrumbs={[
          { title: t('nav.dashboard'), path: '/dashboard' },
          { title: t('profile.title') },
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
                    {t('profile.avatar_card.change_avatar_btn')}
                  </Button>
                </Upload>
              </div>
            </div>

            <Title level={4} style={{ margin: '0 0 4px 0', color: '#0f172a' }}>
              {user.fullName}
            </Title>
            <Text type="secondary" style={{ display: 'block', fontSize: 13, marginBottom: 4 }}>
              {user.email}
            </Text>

            {(user.position || user.department) && (
              <div style={{ marginBottom: 12 }}>
                {user.position && (
                  <Text strong style={{ fontSize: 13, color: '#334155', display: 'block' }}>
                    {user.position}
                  </Text>
                )}
                {user.department && (
                  <Text type="secondary" style={{ fontSize: 12, color: '#64748b' }}>
                    {user.department}
                  </Text>
                )}
              </div>
            )}

            <div style={{ marginBottom: 20 }}>
              <Tag
                color={roleTagConfig[user.role]?.color || 'default'}
                style={{ fontSize: 12, padding: '2px 8px', borderRadius: 4 }}
              >
                {roleTagConfig[user.role]?.label || user.role}
              </Tag>
              <Tag color="success" style={{ fontSize: 12, padding: '2px 8px', borderRadius: 4 }}>
                {t('profile.info_card.status_active')}
              </Tag>
            </div>

            <Divider style={{ margin: '16px 0' }} />

            <Descriptions column={1} size="small" style={{ textAlign: 'left' }}>
              <Descriptions.Item label={t('profile.info_card.gender_label')}>
                <Text style={{ color: '#334155' }}>
                  {user.gender === Gender.MALE
                    ? t('profile.info_card.gender_male')
                    : user.gender === Gender.FEMALE
                      ? t('profile.info_card.gender_female')
                      : user.gender === Gender.OTHER
                        ? t('profile.info_card.gender_other')
                        : '---'}
                </Text>
              </Descriptions.Item>

              <Descriptions.Item label={t('profile.info_card.dob_label')}>
                <Text style={{ color: '#334155' }}>
                  {formatDate(user.dateOfBirth, '---')}
                </Text>
              </Descriptions.Item>

              <Descriptions.Item label={t('profile.info_card.phone_label')}>
                <Text style={{ color: '#334155' }}>{user.phone || '---'}</Text>
              </Descriptions.Item>

              <Descriptions.Item label={t('profile.info_card.address_label')}>
                <Text style={{ color: '#334155' }}>{user.address || '---'}</Text>
              </Descriptions.Item>

              <Descriptions.Item label={t('profile.info_card.joined_date')}>
                <Text type="secondary">
                  {formatDate(user.createdAt, '---')}
                </Text>
              </Descriptions.Item>
            </Descriptions>
          </Card>
        </Col>

        {/* Right Column: Editable Profile Form */}
        <Col xs={24} md={16}>
          <Card
            title={t('profile.info_card.edit_card_title')}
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
            >
              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item
                    label={<span style={{ fontWeight: 500, color: '#334155' }}>{t('profile.info_card.full_name_label')}</span>}
                    name="fullName"
                    rules={[
                      { required: true, message: t('profile.info_card.full_name_required') },
                      { min: 2, message: t('profile.info_card.full_name_min') },
                    ]}
                  >
                    <Input placeholder={t('profile.info_card.full_name_placeholder')} size="middle" />
                  </Form.Item>
                </Col>

                <Col span={12}>
                  <Form.Item
                    label={<span style={{ fontWeight: 500, color: '#334155' }}>{t('profile.info_card.phone_label')}</span>}
                    name="phone"
                  >
                    <Input placeholder={t('profile.info_card.phone_placeholder')} size="middle" />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item
                    label={<span style={{ fontWeight: 500, color: '#334155' }}>{t('profile.info_card.department_label')}</span>}
                    name="department"
                  >
                    <Input placeholder={t('profile.info_card.department_placeholder')} size="middle" />
                  </Form.Item>
                </Col>

                <Col span={12}>
                  <Form.Item
                    label={<span style={{ fontWeight: 500, color: '#334155' }}>{t('profile.info_card.position_label')}</span>}
                    name="position"
                  >
                    <Input placeholder={t('profile.info_card.position_placeholder')} size="middle" />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item
                    label={<span style={{ fontWeight: 500, color: '#334155' }}>{t('profile.info_card.gender_label')}</span>}
                    name="gender"
                  >
                    <Select placeholder={t('profile.info_card.gender_placeholder')} allowClear size="middle">
                      <Option value={Gender.MALE}>{t('profile.info_card.gender_male')}</Option>
                      <Option value={Gender.FEMALE}>{t('profile.info_card.gender_female')}</Option>
                      <Option value={Gender.OTHER}>{t('profile.info_card.gender_other')}</Option>
                    </Select>
                  </Form.Item>
                </Col>

                <Col span={12}>
                  <Form.Item
                    label={<span style={{ fontWeight: 500, color: '#334155' }}>{t('profile.info_card.dob_label')}</span>}
                    name="dateOfBirth"
                    rules={[
                      {
                        validator: async (_, value) => {
                          if (!value) return;
                          const diff = getDaysDiffFromToday(value);
                          if (diff !== null && diff > 0) {
                            throw new Error(t('profile.info_card.dob_future'));
                          }
                        },
                      },
                    ]}
                  >
                    <Input type="date" max={getTodayDateString()} size="middle" />
                  </Form.Item>
                </Col>
              </Row>

              <Form.Item
                label={<span style={{ fontWeight: 500, color: '#334155' }}>{t('profile.info_card.address_label')}</span>}
                name="address"
              >
                <Input placeholder={t('profile.info_card.address_placeholder')} size="middle" />
              </Form.Item>

              <Form.Item
                label={<span style={{ fontWeight: 500, color: '#334155' }}>{t('profile.info_card.bio_label')}</span>}
                name="bio"
              >
                <TextArea
                  rows={3}
                  placeholder={t('profile.info_card.bio_placeholder')}
                />
              </Form.Item>

              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item
                    label={<span style={{ fontWeight: 500, color: '#64748b' }}>{t('profile.info_card.email_label')}</span>}
                  >
                    <Input
                      value={user.email}
                      disabled
                      size="middle"
                      style={{ background: '#f8fafc', color: '#64748b' }}
                    />
                  </Form.Item>
                </Col>

                <Col span={12}>
                  <Form.Item
                    label={<span style={{ fontWeight: 500, color: '#64748b' }}>{t('profile.info_card.role_label')}</span>}
                  >
                    <Input
                      value={roleTagConfig[user.role]?.label || user.role}
                      disabled
                      size="middle"
                      style={{ background: '#f8fafc', color: '#64748b' }}
                    />
                  </Form.Item>
                </Col>
              </Row>

              <Divider style={{ margin: '20px 0' }} />

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={submitting}
                  style={{ background: '#1677ff' }}
                >
                  {t('profile.info_card.save_btn')}
                </Button>
              </div>
            </Form>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default ProfilePage;
