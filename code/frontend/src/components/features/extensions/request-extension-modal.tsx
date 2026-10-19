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
import { extensionService } from '../../../services/extension.service';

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
  const [form] = Form.useForm<FormValues>();
  const [loading, setLoading] = useState(false);

  const handleFinish = async (values: FormValues) => {
    try {
      setLoading(true);
      await extensionService.requestExtension(taskId, {
        proposedDueDate: values.proposedDueDate.format('YYYY-MM-DD'),
        reason: values.reason.trim(),
      });
      message.success('Đã gửi yêu cầu gia hạn thành công! Vui lòng chờ PM phê duyệt.');
      form.resetFields();
      onSuccess();
    } catch (error: any) {
      message.error(
        error.response?.data?.message || 'Gửi yêu cầu xin gia hạn thất bại. Vui lòng thử lại!',
      );
    } finally {
      setLoading(false);
    }
  };

  const minSelectableDate = currentDueDate ? dayjs(currentDueDate) : dayjs();

  return (
    <Modal
      title="Xin Gia Hạn Deadline Công Việc"
      open={open}
      onCancel={onCancel}
      onOk={() => form.submit()}
      okText="Gửi Yêu Cầu"
      cancelText="Hủy Bỏ"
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
              Công việc: <Text strong>{taskTitle}</Text>
            </span>
          }
          style={{ marginBottom: 18 }}
        />

        <Form
          form={form}
          layout="vertical"
          onFinish={handleFinish}
          requiredMark={false}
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
              Hạn hoàn thành hiện tại:
            </Text>
            <Space size={6}>
              <CalendarOutlined style={{ color: '#64748b' }} />
              <Text strong style={{ color: '#0f172a' }}>
                {currentDueDate
                  ? dayjs(currentDueDate).format('DD/MM/YYYY')
                  : 'Chưa thiết lập'}
              </Text>
            </Space>
          </div>

          <Form.Item
            name="proposedDueDate"
            label="Hạn hoàn thành mới đề xuất"
            rules={[
              { required: true, message: 'Vui lòng chọn ngày hoàn thành mới' },
            ]}
          >
            <DatePicker
              style={{ width: '100%' }}
              format="DD/MM/YYYY"
              placeholder="Chọn ngày đề xuất hoàn thành mới"
              disabledDate={(current) =>
                Boolean(current && current <= minSelectableDate.endOf('day'))
              }
            />
          </Form.Item>

          <Form.Item
            name="reason"
            label="Lý do xin gia hạn"
            rules={[
              { required: true, message: 'Vui lòng nhập lý do xin gia hạn' },
              { min: 5, message: 'Lý do phải có ít nhất 5 ký tự' },
              { max: 2000, message: 'Lý do không được vượt quá 2000 ký tự' },
            ]}
          >
            <Input.TextArea
              rows={4}
              maxLength={2000}
              showCount
              placeholder="Trình bày rõ khó khăn, vướng mắc phát sinh hoặc phụ thuộc kỹ thuật dẫn đến đề xuất gia hạn..."
            />
          </Form.Item>
        </Form>
      </div>
    </Modal>
  );
};
