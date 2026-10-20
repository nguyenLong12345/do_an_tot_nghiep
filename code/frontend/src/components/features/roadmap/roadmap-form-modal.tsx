import React, { useEffect, useState } from 'react';
import {
  Modal,
  Form,
  Input,
  DatePicker,
  InputNumber,
  Row,
  Col,
  message,
} from 'antd';
import dayjs from 'dayjs';
import type { Dayjs } from 'dayjs';
import { roadmapService } from '../../../services/roadmap.service';
import type {
  Roadmap,
  CreateRoadmapPayload,
  UpdateRoadmapPayload,
} from '../../../types/roadmap';

const { TextArea } = Input;
const { RangePicker } = DatePicker;

interface RoadmapFormValues {
  title: string;
  description?: string;
  dateRange?: [Dayjs | null, Dayjs | null];
  orderIndex?: number;
}

interface RoadmapFormModalProps {
  open: boolean;
  onCancel: () => void;
  onSuccess: () => void;
  projectId: number;
  initialData?: Roadmap | null;
}

export const RoadmapFormModal: React.FC<RoadmapFormModalProps> = ({
  open,
  onCancel,
  onSuccess,
  projectId,
  initialData,
}) => {
  const [form] = Form.useForm<RoadmapFormValues>();
  const [loading, setLoading] = useState(false);
  const isEdit = Boolean(initialData);

  useEffect(() => {
    if (open) {
      if (initialData) {
        form.setFieldsValue({
          title: initialData.title,
          description: initialData.description,
          dateRange: [
            initialData.startDate ? dayjs(initialData.startDate) : null,
            initialData.endDate ? dayjs(initialData.endDate) : null,
          ],
          orderIndex: initialData.orderIndex,
        });
      } else {
        form.resetFields();
        form.setFieldsValue({
          orderIndex: 0,
        });
      }
    }
  }, [open, initialData, form]);

  const handleSubmit = async (values: RoadmapFormValues) => {
    setLoading(true);
    try {
      const startDate = values.dateRange?.[0]
        ? values.dateRange[0].format('YYYY-MM-DD')
        : undefined;
      const endDate = values.dateRange?.[1]
        ? values.dateRange[1].format('YYYY-MM-DD')
        : undefined;

      if (isEdit && initialData) {
        const payload: UpdateRoadmapPayload = {
          title: values.title.trim(),
          description: values.description?.trim(),
          startDate,
          endDate,
          orderIndex: values.orderIndex,
        };
        await roadmapService.updateRoadmap(initialData.id, payload);
        message.success('Cập nhật giai đoạn lộ trình thành công');
      } else {
        const payload: CreateRoadmapPayload = {
          title: values.title.trim(),
          description: values.description?.trim(),
          startDate,
          endDate,
          orderIndex: values.orderIndex,
        };
        await roadmapService.createRoadmap(projectId, payload);
        message.success('Tạo mới giai đoạn lộ trình thành công');
      }
      onSuccess();
    } catch (err: unknown) {
      const errorMsg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Có lỗi xảy ra khi lưu giai đoạn lộ trình';
      message.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title={isEdit ? 'Chỉnh Sửa Giai Đoạn Lộ Trình' : 'Thêm Giai Đoạn Lộ Trình Mới'}
      open={open}
      onCancel={onCancel}
      onOk={() => form.submit()}
      confirmLoading={loading}
      okText={isEdit ? 'Lưu Thay Đổi' : 'Tạo Giai Đoạn'}
      cancelText="Hủy"
      width={560}
      destroyOnClose
    >
      <Form
        form={form}
        layout="vertical"
        requiredMark={false}
        onFinish={handleSubmit}
        style={{ marginTop: 16 }}
      >
        <Form.Item
          label="Tên giai đoạn phát triển"
          name="title"
          rules={[
            { required: true, message: 'Vui lòng nhập tên giai đoạn lộ trình' },
          ]}
        >
          <Input placeholder="Ví dụ: Giai đoạn 1 - Khảo sát & Thiết kế MVP" />
        </Form.Item>

        <Form.Item label="Mục tiêu & Mô tả chi tiết" name="description">
          <TextArea
            rows={3}
            placeholder="Mô tả các kết quả bàn giao then chốt trong giai đoạn này..."
          />
        </Form.Item>

        <Row gutter={16}>
          <Col span={16}>
            <Form.Item
              label="Thời gian thực hiện (Bắt đầu → Kết thúc)"
              name="dateRange"
            >
              <RangePicker
                style={{ width: '100%' }}
                format="DD/MM/YYYY"
                placeholder={['Bắt đầu', 'Kết thúc']}
              />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item label="Thứ tự hiển thị" name="orderIndex">
              <InputNumber min={0} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
};
