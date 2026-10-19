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
import { ExtensionStatus, type DeadlineExtension } from '../../../types/extension';
import { extensionService } from '../../../services/extension.service';
import { useAuth } from '../../../hooks/use-auth';
import { UserRole } from '../../../types/auth';
import { UserAvatar } from '../../common/user-avatar';
import { ExtensionStatusTag } from './extension-status-tag';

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
  const { user } = useAuth();
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);

  if (!extension) return null;

  // Quyền xét duyệt: Chỉ Quản trị viên (ADMIN) hoặc Quản lý chính (LEAD của dự án)
  const isManagerOrAdmin = Boolean(
    user &&
      (user.role === UserRole.ADMIN ||
        (extension.task?.project &&
          extension.task.project.managerId === user.id)),
  );
  const canReview =
    canReviewProp !== undefined ? canReviewProp : isManagerOrAdmin;

  const handleReview = async (status: ExtensionStatus) => {
    try {
      setLoading(true);
      await extensionService.reviewExtension(extension.id, {
        status,
        note: note.trim() || undefined,
      });
      message.success(
        status === ExtensionStatus.APPROVED
          ? 'Đã phê duyệt gia hạn deadline thành công!'
          : 'Đã từ chối yêu cầu gia hạn deadline.',
      );
      setNote('');
      onSuccess();
    } catch (error: any) {
      message.error(
        error.response?.data?.message || 'Xét duyệt yêu cầu thất bại. Vui lòng thử lại!',
      );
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
              ? 'Xét Duyệt Yêu Cầu Gia Hạn Deadline'
              : 'Chi Tiết Yêu Cầu Gia Hạn Deadline'}
          </span>
        </div>
      }
      open={open}
      onCancel={onCancel}
      footer={
        canPerformAction
          ? [
              <Button key="cancel" onClick={onCancel} disabled={loading}>
                Đóng
              </Button>,
              <Button
                key="reject"
                danger
                icon={<CloseOutlined />}
                loading={loading}
                onClick={() => handleReview(ExtensionStatus.REJECTED)}
              >
                Từ Chối
              </Button>,
              <Button
                key="approve"
                type="primary"
                icon={<CheckOutlined />}
                loading={loading}
                style={{ backgroundColor: '#16a34a', borderColor: '#16a34a' }}
                onClick={() => handleReview(ExtensionStatus.APPROVED)}
              >
                Chấp Thuận Gia Hạn
              </Button>,
            ]
          : [
              <Button key="close" type="primary" onClick={onCancel}>
                Đóng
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
          <Descriptions.Item label="Công việc liên quan">
            <Text strong style={{ color: '#0f172a' }}>
              {extension.task?.title || 'Công việc'}
            </Text>
          </Descriptions.Item>

          <Descriptions.Item label="Người gửi yêu cầu">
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

          <Descriptions.Item label="Điều chỉnh thời hạn">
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
                  +{currentDays} ngày
                </Tag>
              )}
            </Space>
          </Descriptions.Item>

          <Descriptions.Item label="Trạng thái hiện tại">
            <ExtensionStatusTag status={extension.status} />
          </Descriptions.Item>

          <Descriptions.Item label="Thời điểm gửi yêu cầu">
            {dayjs(extension.createdAt).format('HH:mm - DD/MM/YYYY')}
          </Descriptions.Item>

          {extension.reviewer && (
            <Descriptions.Item label="Người xét duyệt">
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
            Lý Do Xin Gia Hạn Của Nhân Viên:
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
                Ý Kiến Phản Hồi / Ghi Chú Của Quản Lý:
              </Text>
              <Input.TextArea
                rows={3}
                maxLength={1000}
                showCount
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Nhập lý do phê duyệt/từ chối hoặc nhắc nhở tiến độ gửi tới nhân viên..."
              />
            </div>
          ) : (
            <Alert
              type="info"
              showIcon
              icon={<ClockCircleOutlined />}
              message="Yêu cầu đang chờ quản lý xét duyệt"
              style={{ marginTop: 12, borderRadius: 6 }}
            />
          )
        ) : (
          extension.note && (
            <div>
              <Text strong style={{ fontSize: 13, color: '#334155', display: 'block', marginBottom: 6 }}>
                Phản Hồi Của Quản Lý:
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
