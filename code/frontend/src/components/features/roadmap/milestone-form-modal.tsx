import React, { useEffect, useState } from 'react';
import {
  Modal,
  Form,
  Input,
  DatePicker,
  Select,
  Row,
  Col,
  message,
} from 'antd';
import dayjs from 'dayjs';
import type { Dayjs } from 'dayjs';
import { milestoneService } from '../../../services/milestone.service';
import {
  MilestoneStatus,
  type Milestone,
  type Roadmap,
  type CreateMilestonePayload,
  type UpdateMilestonePayload,
} from '../../../types/roadmap';

const { TextArea } = Input;

interface MilestoneFormValues {
  title: string;
  description?: string;
  dueDate: Dayjs;
  roadmapId?: number;
  status: MilestoneStatus;
}

interface MilestoneFormModalProps {
  open: boolean;
  onCancel: () => void;
  onSuccess: () => void;
  projectId: number;
  roadmaps: Roadmap[];
  initialData?: Milestone | null;
  defaultRoadmapId?: number;
}

export const MilestoneFormModal: React.FC<MilestoneFormModalProps> = ({
  open,
  onCancel,
  onSuccess,
  projectId,
  roadmaps,
  initialData,
  defaultRoadmapId,
}) => {
  const [form] = Form.useForm<MilestoneFormValues>();
  const [loading, setLoading] = useState(false);
  const isEdit = Boolean(initialData);

  useEffect(() => {
    if (open) {
      if (initialData) {
        form.setFieldsValue({
          title: initialData.title,
          description: initialData.description,
          dueDate: dayjs(initialData.dueDate),
          roadmapId: initialData.roadmapId,
          status: initialData.status,
        });
      } else {
        form.resetFields();
        form.setFieldsValue({
          status: MilestoneStatus.PENDING,
          roadmapId: defaultRoadmapId,
        });
      }
    }
  }, [open, initialData, defaultRoadmapId, form]);

  const handleSubmit = async (values: MilestoneFormValues) => {
    setLoading(true);
    try {
      const dueDate = values.dueDate.format('YYYY-MM-DD');

      if (isEdit && initialData) {
        const payload: UpdateMilestonePayload = {
          title: values.title.trim(),
          description: values.description?.trim(),
          dueDate,
          roadmapId: values.roadmapId || undefined,
          status: values.status,
        };
        await milestoneService.updateMilestone(initialData.id, payload);
        message.success('Cập nhật cột mốc bàn giao thành công');
      } else {
        const payload: CreateMilestonePayload = {
          title: values.title.trim(),
          description: values.description?.trim(),
          dueDate,
          roadmapId: values.roadmapId || undefined,
          status: values.status,
        };
        await milestoneService.createMilestone(projectId, payload);
        message.success('Tạo mới cột mốc bàn giao thành công');
      }
      onSuccess();
    } catch (err: unknown) {
      const errorMsg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Có lỗi xảy ra khi lưu cột mốc';
      message.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title={isEdit ? 'Chỉnh Sửa Cột Mốc Bàn Giao' : 'Thêm Cột Mốc Bàn Giao Mới'}
      open={open}
      onCancel={onCancel}
      onOk={() => form.submit()}
      confirmLoading={loading}
      okText={isEdit ? 'Lưu Thay Đổi' : 'Tạo Cột Mốc'}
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
          label="Tiêu đề cột mốc"
          name="title"
          rules={[{ required: true, message: 'Vui lòng nhập tiêu đề cột mốc' }]}
        >
          <Input placeholder="Ví dụ: Hoàn thành kiểm thử UAT Sprint 1" />
        </Form.Item>

        <Form.Item label="Mô tả tiêu chí nghiệm thu" name="description">
          <TextArea
            rows={3}
            placeholder="Mô tả chi tiết các sản phẩm, tính năng cần bàn giao..."
          />
        </Form.Item>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              label="Hạn bàn giao (Deadline)"
              name="dueDate"
              rules={[{ required: true, message: 'Vui lòng chọn hạn bàn giao' }]}
            >
              <DatePicker
                style={{ width: '100%' }}
                format="DD/MM/YYYY"
                placeholder="Chọn ngày hạn chót"
              />
            </Form.Item>
          </Col>

          <Col span={12}>
            <Form.Item label="Trạng thái mốc" name="status">
              <Select>
                <Select.Option value={MilestoneStatus.PENDING}>
                  Chưa bắt đầu
                </Select.Option>
                <Select.Option value={MilestoneStatus.IN_PROGRESS}>
                  Đang thực hiện
                </Select.Option>
                <Select.Option value={MilestoneStatus.COMPLETED}>
                  Đã hoàn thành
                </Select.Option>
              </Select>
            </Form.Item>
          </Col>
        </Row>

        <Form.Item label="Giai đoạn lộ trình (Roadmap Phase)" name="roadmapId">
          <Select
            allowClear
            placeholder="Gắn vào giai đoạn lộ trình (tùy chọn)"
            options={roadmaps.map((r) => ({
              value: r.id,
              label: r.title,
            }))}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};
