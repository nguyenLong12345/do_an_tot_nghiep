import React, { useEffect, useState } from 'react';
import {
  Modal,
  Button,
  Descriptions,
  Tag,
  Space,
  Typography,
  Spin,
  theme,
} from 'antd';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { userService } from '../../../services/user.service';
import {
  ProjectMemberRole,
  type ProjectMember,
} from '../../../types/project';
import { Gender, UserRole, type User } from '../../../types/auth';
import { UserAvatar } from '../../common/user-avatar';
import { StatusTag } from '../../common/status-tag';

const { Text } = Typography;

interface MemberDetailModalProps {
  open: boolean;
  onCancel: () => void;
  member: ProjectMember | null;
  isMainPM?: boolean;
}

/**
 * Modal hiển thị thông tin chi tiết của thành viên trong dự án.
 * Mọi thành viên trong dự án đều có quyền xem thông tin này.
 */
export const MemberDetailModal: React.FC<MemberDetailModalProps> = ({
  open,
  onCancel,
  member,
  isMainPM = false,
}) => {
  const { t } = useTranslation();
  const { token } = theme.useToken();
  const [userDetail, setUserDetail] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !member) {
      setUserDetail(null);
      setLoading(false);
      return;
    }

    setUserDetail(member.user || null);

    let cancelled = false;
    setLoading(!member.user);

    userService
      .getUser(member.userId)
      .then((res) => {
        if (!cancelled && res.data) {
          setUserDetail(res.data);
        }
      })
      .catch(() => {
        // Giữ nguyên dữ liệu member.user sẵn có nếu không tải thêm được
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, member]);

  const roleLabelMap: Record<UserRole, string> = {
    [UserRole.ADMIN]: t('common.roles.admin'),
    [UserRole.PM]: t('common.roles.pm'),
    [UserRole.MEMBER]: t('common.roles.member'),
  };

  const renderGender = (gender?: Gender) => {
    if (gender === Gender.MALE) return t('users.form.gender_male');
    if (gender === Gender.FEMALE) return t('users.form.gender_female');
    if (gender === Gender.OTHER) return t('users.form.gender_other');
    return '---';
  };

  const isLead = member?.roleInProject === ProjectMemberRole.LEAD;

  return (
    <Modal
      title={t('projects.members_tab.member_detail_title')}
      open={open}
      onCancel={onCancel}
      footer={[
        <Button key="close" onClick={onCancel}>
          {t('common.close')}
        </Button>,
      ]}
      width={640}
      destroyOnClose
    >
      <Spin spinning={loading}>
        {member && userDetail && (
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: token.margin,
                padding: token.padding,
                background: token.colorFillAlter,
                borderRadius: token.borderRadiusLG,
                border: `1px solid ${token.colorBorderSecondary}`,
                marginBottom: token.marginLG,
              }}
            >
              <UserAvatar
                fullName={userDetail.fullName}
                avatarUrl={userDetail.avatarUrl}
                role={userDetail.role}
                size={56}
                showName={false}
              />
              <div style={{ minWidth: 0, flex: 1 }}>
                <Text
                  strong
                  style={{
                    fontSize: token.fontSizeLG,
                    color: token.colorText,
                    display: 'block',
                  }}
                >
                  {userDetail.fullName}
                </Text>
                <Text
                  type="secondary"
                  style={{
                    fontSize: token.fontSizeSM + 1,
                    color: token.colorTextSecondary,
                  }}
                >
                  {userDetail.email}
                </Text>
              </div>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-end',
                  gap: 6,
                }}
              >
                <StatusTag status={userDetail.status} />
                <Tag style={{ margin: 0 }}>
                  {roleLabelMap[userDetail.role] || userDetail.role}
                </Tag>
              </div>
            </div>

            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label={t('projects.members_tab.col_role')}>
                <Space size={6} wrap>
                  <Tag color={isLead ? 'gold' : 'blue'} style={{ margin: 0 }}>
                    {isLead
                      ? t('projects.detail.lead_role')
                      : t('projects.detail.member_role')}
                  </Tag>
                  {isMainPM && (
                    <Tag color="cyan" style={{ margin: 0 }}>
                      {t('projects.detail.main_pm')}
                    </Tag>
                  )}
                </Space>
              </Descriptions.Item>
              <Descriptions.Item label={t('projects.members_tab.joined_project_at')}>
                {member.joinedAt
                  ? dayjs(member.joinedAt).format('DD/MM/YYYY')
                  : '---'}
              </Descriptions.Item>

              <Descriptions.Item label={t('users.form.phone_label')}>
                {userDetail.phone || '---'}
              </Descriptions.Item>
              <Descriptions.Item label={t('users.form.gender_label')}>
                {renderGender(userDetail.gender)}
              </Descriptions.Item>

              <Descriptions.Item label={t('users.form.department_label')}>
                {userDetail.department || '---'}
              </Descriptions.Item>
              <Descriptions.Item label={t('users.form.position_label')}>
                {userDetail.position || '---'}
              </Descriptions.Item>

              <Descriptions.Item label={t('users.form.date_of_birth_label')}>
                {userDetail.dateOfBirth
                  ? dayjs(userDetail.dateOfBirth).format('DD/MM/YYYY')
                  : '---'}
              </Descriptions.Item>
              <Descriptions.Item label={t('users.form.account_created_at')}>
                {userDetail.createdAt
                  ? dayjs(userDetail.createdAt).format('DD/MM/YYYY')
                  : '---'}
              </Descriptions.Item>

              <Descriptions.Item label={t('users.form.address_label')} span={2}>
                {userDetail.address || '---'}
              </Descriptions.Item>

              <Descriptions.Item label={t('users.form.bio_label')} span={2}>
                {userDetail.bio || t('users.form.no_bio')}
              </Descriptions.Item>
            </Descriptions>
          </div>
        )}
      </Spin>
    </Modal>
  );
};
