import React, { useState, useEffect } from 'react';
import {
  Modal,
  Form,
  Input,
  Select,
  Button,
  Space,
  message,
} from 'antd';
import { useTranslation } from 'react-i18next';
import { notificationService } from '../../../services/notification.service';
import { projectService } from '../../../services/project.service';
import { userService } from '../../../services/user.service';
import {
  BroadcastTargetType,
  ReferenceType,
  type BroadcastNotificationPayload,
} from '../../../types/notification';
import { UserRole } from '../../../types/auth';
import type { User } from '../../../types/auth';
import type { Project } from '../../../types/project';

interface BroadcastModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const BroadcastModal: React.FC<BroadcastModalProps> = ({
  open,
  onClose,
  onSuccess,
}) => {
  const { t } = useTranslation();
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [targetType, setTargetType] = useState<BroadcastTargetType>(
    BroadcastTargetType.ALL,
  );

  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  // Tải danh sách dự án và nhân sự khi mở modal
  useEffect(() => {
    if (open) {
      const loadData = async () => {
        try {
          const [projRes, userRes] = await Promise.all([
            projectService.getProjects({ limit: 100 }),
            userService.getUsers({ limit: 100 }),
          ]);
          setProjects(projRes.data.data);
          setUsers(userRes.data.data);
        } catch {
          // Bỏ qua lỗi kết nối nền
        }
      };
      loadData();
    }
  }, [open]);

  const handleSubmit = async (values: any) => {
    setSubmitting(true);
    try {
      const payload: BroadcastNotificationPayload = {
        title: values.title.trim(),
        content: values.content.trim(),
        targetType: values.targetType,
        targetRole:
          values.targetType === BroadcastTargetType.BY_ROLE
            ? values.targetRole
            : undefined,
        targetProjectId:
          values.targetType === BroadcastTargetType.BY_PROJECT
            ? values.targetProjectId
            : undefined,
        targetUserId:
          values.targetType === BroadcastTargetType.SPECIFIC_USER
            ? values.targetUserId
            : undefined,
        referenceType:
          values.targetType === BroadcastTargetType.BY_PROJECT
            ? ReferenceType.PROJECT
            : undefined,
        referenceId:
          values.targetType === BroadcastTargetType.BY_PROJECT
            ? values.targetProjectId
            : undefined,
      };

      const res = await notificationService.broadcastNotification(payload);
      if (res.success) {
        message.success(
          res.data?.message || t('notifications.broadcast_modal.success_message'),
        );
        form.resetFields();
        setTargetType(BroadcastTargetType.ALL);
        onSuccess();
        onClose();
      }
    } catch {
      message.error(t('notifications.broadcast_modal.load_error'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={t('notifications.broadcast_modal.title')}
      open={open}
      onCancel={() => {
        form.resetFields();
        setTargetType(BroadcastTargetType.ALL);
        onClose();
      }}
      footer={null}
      destroyOnClose
      width={560}
      styles={{ body: { paddingTop: 16 } }}
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{ targetType: BroadcastTargetType.ALL }}
        onFinish={handleSubmit}
      >
        <Form.Item
          name="title"
          label={t('notifications.broadcast_modal.msg_title_label')}
          rules={[
            { required: true, message: t('notifications.broadcast_modal.msg_title_required') },
            { max: 255, message: t('notifications.broadcast_modal.msg_title_max') },
          ]}
        >
          <Input placeholder={t('notifications.broadcast_modal.msg_title_placeholder')} />
        </Form.Item>

        <Form.Item
          name="targetType"
          label={t('notifications.broadcast_modal.scope_label')}
          rules={[{ required: true, message: t('notifications.broadcast_modal.scope_required') }]}
        >
          <Select
            onChange={(val) => {
              setTargetType(val);
              form.setFieldsValue({
                targetRole: undefined,
                targetProjectId: undefined,
                targetUserId: undefined,
              });
            }}
            options={[
              { label: t('notifications.broadcast_modal.scope_all'), value: BroadcastTargetType.ALL },
              { label: t('notifications.broadcast_modal.scope_by_role'), value: BroadcastTargetType.BY_ROLE },
              { label: t('notifications.broadcast_modal.scope_by_project'), value: BroadcastTargetType.BY_PROJECT },
              { label: t('notifications.broadcast_modal.scope_specific_user'), value: BroadcastTargetType.SPECIFIC_USER },
            ]}
          />
        </Form.Item>

        {targetType === BroadcastTargetType.BY_ROLE && (
          <Form.Item
            name="targetRole"
            label={t('notifications.broadcast_modal.select_role_label')}
            rules={[{ required: true, message: t('notifications.broadcast_modal.select_role_required') }]}
          >
            <Select
              placeholder={t('notifications.broadcast_modal.select_role_placeholder')}
              options={[
                { label: t('notifications.broadcast_modal.role_all_pm'), value: UserRole.PM },
                { label: t('notifications.broadcast_modal.role_all_member'), value: UserRole.MEMBER },
              ]}
            />
          </Form.Item>
        )}

        {targetType === BroadcastTargetType.BY_PROJECT && (
          <Form.Item
            name="targetProjectId"
            label={t('notifications.broadcast_modal.select_project_label')}
            rules={[{ required: true, message: t('notifications.broadcast_modal.select_project_required') }]}
          >
            <Select
              placeholder={t('notifications.broadcast_modal.select_project_placeholder')}
              showSearch
              filterOption={(input, option) =>
                (option?.label as string || '').toLowerCase().includes(input.toLowerCase())
              }
              options={projects.map((p) => ({
                label: p.name,
                value: p.id,
              }))}
            />
          </Form.Item>
        )}

        {targetType === BroadcastTargetType.SPECIFIC_USER && (
          <Form.Item
            name="targetUserId"
            label={t('notifications.broadcast_modal.select_user_label')}
            rules={[{ required: true, message: t('notifications.broadcast_modal.select_user_required') }]}
          >
            <Select
              placeholder={t('notifications.broadcast_modal.select_user_placeholder')}
              showSearch
              filterOption={(input, option) =>
                (option?.label as string || '').toLowerCase().includes(input.toLowerCase())
              }
              options={users.map((u) => ({
                label: `${u.fullName} (${u.email}) - ${u.role}`,
                value: u.id,
              }))}
            />
          </Form.Item>
        )}

        <Form.Item
          name="content"
          label={t('notifications.broadcast_modal.msg_content_label')}
          rules={[{ required: true, message: t('notifications.broadcast_modal.msg_content_required') }]}
        >
          <Input.TextArea
            rows={4}
            placeholder={t('notifications.broadcast_modal.msg_content_placeholder')}
          />
        </Form.Item>

        <Form.Item style={{ marginBottom: 0, marginTop: 24, textAlign: 'right' }}>
          <Space size={10}>
            <Button
              onClick={() => {
                form.resetFields();
                setTargetType(BroadcastTargetType.ALL);
                onClose();
              }}
            >
              {t('common.cancel')}
            </Button>
            <Button type="primary" htmlType="submit" loading={submitting}>
              {t('notifications.broadcast_modal.submit_btn')}
            </Button>
          </Space>
        </Form.Item>
      </Form>
    </Modal>
  );
};
