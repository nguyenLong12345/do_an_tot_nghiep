import React, { useState } from 'react';
import {
  Modal,
  Button,
  Input,
  Descriptions,
  Space,
  Typography,
  Tag,
  Alert,
  message,
} from 'antd';
import {
  CheckOutlined,
  CloseOutlined,
  CalendarOutlined,
  ArrowRightOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { ExtensionStatus, type DeadlineExtension } from '../../../types/extension';
import { extensionService } from '../../../services/extension.service';
import { useAuth } from '../../../hooks/use-auth';
import { UserRole } from '../../../types/auth';
import { UserAvatar } from '../../common/user-avatar';
import { ExtensionStatusTag } from './extension-status-tag';
import { getErrorMessage } from '../../../utils/error';

const { Text, Paragraph } = Typography;

interface ReviewExtensionModalProps {
  open: boolean;
  onCancel: () => void;
  onSuccess: () => void;
  extension: DeadlineExtension | null;
  canReview?: boolean;
}

export const ReviewExtensionModal: React.FC<ReviewExtensionModalProps> = ({
  open,
  onCancel,
  onSuccess,
  extension,
  canReview: canReviewProp,
}) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);

  if (!extension) return null;

  // Quyền xét duyệt: Quản trị viên (ADMIN), Quản lý dự án (PM/Quản lý chính), hoặc Quản lý phụ (LEAD)
  const isManagerOrAdminOrLead = Boolean(
    user &&
      (user.role === UserRole.ADMIN ||
        user.role === UserRole.PM ||
        (extension.task?.project &&
          extension.task.project.managerId === user.id)),
  );
  const canReview =
    canReviewProp !== undefined ? canReviewProp : isManagerOrAdminOrLead;

  const handleReview = async (status: ExtensionStatus) => {
    try {
      setLoading(true);
      await extensionService.reviewExtension(extension.id, {
        status,
        note: note.trim() || undefined,
      });
      message.success(
        status === ExtensionStatus.APPROVED
          ? t('extensions.review_modal.approve_success')
          : t('extensions.review_modal.reject_success'),
      );
      setNote('');
      onSuccess();
    } catch (error: any) {
      message.error(getErrorMessage(error, t('common.error_occurred')));
    } finally {
      setLoading(false);
    }
  };

  const isPending = extension.status === ExtensionStatus.PENDING;
  const canPerformAction = isPending && canReview;
  const currentDays = dayjs(extension.proposedDueDate).diff(
    dayjs(extension.currentDueDate),
    'day',
  );

  return (
    <Modal
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Tag style={{ fontFamily: 'monospace', fontWeight: 700 }}>
            #{extension.id}
          </Tag>
          <span style={{ fontSize: 16, fontWeight: 600 }}>
            {canPerformAction
              ? t('extensions.review_modal.title_review')
              : t('extensions.review_modal.title_detail')}
          </span>
        </div>
      }
      open={open}
      onCancel={onCancel}
      footer={
        canPerformAction
          ? [
              <Button key="cancel" onClick={onCancel} disabled={loading}>
                {t('extensions.review_modal.close_btn')}
              </Button>,
              <Button
                key="reject"
                danger
                icon={<CloseOutlined />}
                loading={loading}
                onClick={() => handleReview(ExtensionStatus.REJECTED)}
              >
                {t('extensions.review_modal.reject_btn')}
              </Button>,
              <Button
                key="approve"
                type="primary"
                icon={<CheckOutlined />}
                loading={loading}
                style={{ backgroundColor: '#16a34a', borderColor: '#16a34a' }}
                onClick={() => handleReview(ExtensionStatus.APPROVED)}
              >
                {t('extensions.review_modal.approve_btn')}
              </Button>,
            ]
          : [
              <Button key="close" type="primary" onClick={onCancel}>
                {t('extensions.review_modal.close_btn')}
              </Button>,
            ]
      }
      width={620}
      destroyOnClose
    >
      <div style={{ padding: '8px 0' }}>
        <Descriptions
          bordered
          size="middle"
          column={1}
          style={{ marginBottom: 16 }}
        >
          <Descriptions.Item label={t('extensions.review_modal.task_label')}>
            <Text strong style={{ color: '#0f172a' }}>
              {extension.task?.title || t('tasks.title')}
            </Text>
          </Descriptions.Item>

          <Descriptions.Item label={t('extensions.review_modal.requester_label')}>
            {extension.requester ? (
              <UserAvatar
                fullName={extension.requester.fullName}
                avatarUrl={extension.requester.avatarUrl}
                subtitle={extension.requester.email}
                role={extension.requester.role}
                size="small"
              />
            ) : (
              <Text type="secondary">---</Text>
            )}
          </Descriptions.Item>

          <Descriptions.Item label={t('extensions.review_modal.timeline_shift')}>
            <Space size={10} align="center">
              <Space size={4}>
                <CalendarOutlined style={{ color: '#64748b' }} />
                <Text delete type="secondary">
                  {dayjs(extension.currentDueDate).format('DD/MM/YYYY')}
                </Text>
              </Space>

              <ArrowRightOutlined style={{ color: '#94a3b8', fontSize: 12 }} />

              <Text strong style={{ color: '#2563eb' }}>
                {dayjs(extension.proposedDueDate).format('DD/MM/YYYY')}
              </Text>

              {currentDays > 0 && (
                <Tag color="blue" style={{ borderRadius: 10, marginLeft: 4 }}>
                  {t('extensions.days_diff', { days: currentDays })}
                </Tag>
              )}
            </Space>
          </Descriptions.Item>

          <Descriptions.Item label={t('extensions.review_modal.current_status')}>
            <ExtensionStatusTag status={extension.status} />
          </Descriptions.Item>

          <Descriptions.Item label={t('extensions.review_modal.created_at')}>
            {dayjs(extension.createdAt).format('HH:mm - DD/MM/YYYY')}
          </Descriptions.Item>

          {extension.reviewer && (
            <Descriptions.Item label={t('extensions.review_modal.reviewer')}>
              <UserAvatar
                fullName={extension.reviewer.fullName}
                avatarUrl={extension.reviewer.avatarUrl}
                subtitle={extension.reviewer.email}
                role={extension.reviewer.role}
                size="small"
              />
            </Descriptions.Item>
          )}
        </Descriptions>

        <div style={{ marginBottom: 16 }}>
          <Text strong style={{ fontSize: 13, color: '#334155', display: 'block', marginBottom: 6 }}>
            {t('extensions.review_modal.reason_heading')}
          </Text>
          <div
            style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 6,
              padding: '12px 14px',
            }}
          >
            <Paragraph style={{ margin: 0, color: '#1e293b', whiteSpace: 'pre-wrap' }}>
              {extension.reason}
            </Paragraph>
          </div>
        </div>

        {isPending ? (
          canReview ? (
            <div>
              <Text strong style={{ fontSize: 13, color: '#334155', display: 'block', marginBottom: 6 }}>
                {t('extensions.review_modal.feedback_heading')}
              </Text>
              <Input.TextArea
                rows={3}
                maxLength={1000}
                showCount
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t('extensions.review_modal.feedback_placeholder')}
              />
            </div>
          ) : (
            <Alert
              type="info"
              showIcon
              icon={<ClockCircleOutlined />}
              message={t('extensions.review_modal.pending_alert')}
              style={{ marginTop: 12, borderRadius: 6 }}
            />
          )
        ) : (
          extension.note && (
            <div>
              <Text strong style={{ fontSize: 13, color: '#334155', display: 'block', marginBottom: 6 }}>
                {t('extensions.review_modal.pm_response_heading')}
              </Text>
              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 6,
                  padding: '12px 14px',
                }}
              >
                <Paragraph style={{ margin: 0, color: '#475569', fontStyle: 'italic', whiteSpace: 'pre-wrap' }}>
                  {extension.note}
                </Paragraph>
              </div>
            </div>
          )
        )}
      </div>
    </Modal>
  );
};
export default ReviewExtensionModal;
