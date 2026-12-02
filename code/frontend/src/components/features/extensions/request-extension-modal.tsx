import React, { useState } from 'react';
import {
  Modal,
  Form,
  Input,
  DatePicker,
  Typography,
  Space,
  Alert,
  message,
} from 'antd';
import { CalendarOutlined } from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import { useTranslation } from 'react-i18next';
import { extensionService } from '../../../services/extension.service';
import { getErrorMessage } from '../../../utils/error';

const { Text } = Typography;

interface RequestExtensionModalProps {
  open: boolean;
  onCancel: () => void;
  onSuccess: () => void;
  taskId: number;
  taskTitle: string;
  currentDueDate?: string;
}

interface FormValues {
  proposedDueDate: Dayjs;
  reason: string;
}

export const RequestExtensionModal: React.FC<RequestExtensionModalProps> = ({
  open,
  onCancel,
  onSuccess,
  taskId,
  taskTitle,
  currentDueDate,
}) => {
  const { t } = useTranslation();
  const [form] = Form.useForm<FormValues>();
  const [loading, setLoading] = useState(false);

  const handleFinish = async (values: FormValues) => {
    try {
      setLoading(true);
      await extensionService.requestExtension(taskId, {
        proposedDueDate: values.proposedDueDate.format('YYYY-MM-DD'),
        reason: values.reason.trim(),
      });
      message.success(t('extensions.request_modal.success'));
      form.resetFields();
      onSuccess();
    } catch (error: any) {
      message.error(getErrorMessage(error, t('common.error_occurred')));
    } finally {
      setLoading(false);
    }
  };

  const minSelectableDate = currentDueDate ? dayjs(currentDueDate) : dayjs();

  return (
    <Modal
      title={t('extensions.request_modal.title')}
      open={open}
      onCancel={onCancel}
      onOk={() => form.submit()}
      okText={t('extensions.request_modal.submit_btn')}
      cancelText={t('extensions.request_modal.cancel_btn')}
      confirmLoading={loading}
      width={560}
      destroyOnClose
    >
      <div style={{ padding: '8px 0' }}>
        <Alert
          type="info"
          showIcon
          message={
            <span>
              {t('extensions.request_modal.task_label')} <Text strong>{taskTitle}</Text>
            </span>
          }
          style={{ marginBottom: 18 }}
        />

        <Form
          form={form}
          layout="vertical"
          onFinish={handleFinish}
        >
          <div
            style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 6,
              padding: '10px 14px',
              marginBottom: 16,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <Text type="secondary" style={{ fontSize: 13 }}>
              {t('extensions.request_modal.current_due_label')}
            </Text>
            <Space size={6}>
              <CalendarOutlined style={{ color: '#64748b' }} />
              <Text strong style={{ color: '#0f172a' }}>
                {currentDueDate
                  ? dayjs(currentDueDate).format('DD/MM/YYYY')
                  : t('extensions.request_modal.not_set')}
              </Text>
            </Space>
          </div>

          <Form.Item
            name="proposedDueDate"
            label={t('extensions.request_modal.proposed_due_label')}
            rules={[
              { required: true, message: t('extensions.request_modal.proposed_due_required') },
            ]}
          >
            <DatePicker
              style={{ width: '100%' }}
              format="DD/MM/YYYY"
              placeholder={t('extensions.request_modal.proposed_due_placeholder')}
              disabledDate={(current) =>
                Boolean(current && current <= minSelectableDate.endOf('day'))
              }
            />
          </Form.Item>

          <Form.Item
            name="reason"
            label={t('extensions.request_modal.reason_label')}
            rules={[
              { required: true, message: t('extensions.request_modal.reason_required') },
              { min: 5, message: t('extensions.request_modal.reason_min') },
              { max: 2000, message: t('extensions.request_modal.reason_max') },
            ]}
          >
            <Input.TextArea
              rows={4}
              maxLength={2000}
              showCount
              placeholder={t('extensions.request_modal.reason_placeholder')}
            />
          </Form.Item>
        </Form>
      </div>
    </Modal>
  );
};
