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
import { useTranslation } from 'react-i18next';
import { milestoneService } from '../../../services/milestone.service';
import {
  MilestoneStatus,
  type Milestone,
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
  initialData?: Milestone | null;
  defaultRoadmapId?: number;
}

export const MilestoneFormModal: React.FC<MilestoneFormModalProps> = ({
  open,
  onCancel,
  onSuccess,
  projectId,
  initialData,
  defaultRoadmapId,
}) => {
  const { t } = useTranslation();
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
        message.success(t('roadmap.form_milestone.update_success'));
      } else {
        const payload: CreateMilestonePayload = {
          title: values.title.trim(),
          description: values.description?.trim(),
          dueDate,
          roadmapId: values.roadmapId || undefined,
          status: values.status,
        };
        await milestoneService.createMilestone(projectId, payload);
        message.success(t('roadmap.form_milestone.create_success'));
      }
      onSuccess();
    } catch (err: unknown) {
      const errorMsg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || t('common.error_occurred');
      message.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title={isEdit ? t('roadmap.form_milestone.edit_title') : t('roadmap.form_milestone.create_title')}
      open={open}
      onCancel={onCancel}
      onOk={() => form.submit()}
      confirmLoading={loading}
      okText={isEdit ? t('projects.form.submit_update') : t('projects.form.submit_create')}
      cancelText={t('common.cancel')}
      width={560}
      destroyOnClose
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        style={{ marginTop: 16 }}
      >
        <Form.Item
          label={t('roadmap.form_milestone.title_label')}
          name="title"
          rules={[{ required: true, message: t('roadmap.form_milestone.title_required') }]}
        >
          <Input placeholder={t('roadmap.form_milestone.title_placeholder')} />
        </Form.Item>

        <Form.Item label={t('roadmap.form_milestone.desc_label')} name="description">
          <TextArea
            rows={3}
            placeholder={t('roadmap.form_milestone.desc_placeholder')}
          />
        </Form.Item>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              label={t('roadmap.form_milestone.due_date_label')}
              name="dueDate"
              rules={[{ required: true, message: t('roadmap.form_milestone.due_date_required') }]}
            >
              <DatePicker
                style={{ width: '100%' }}
                format="DD/MM/YYYY"
                placeholder={t('roadmap.form_milestone.due_date_placeholder')}
              />
            </Form.Item>
          </Col>

          <Col span={12}>
            <Form.Item label={t('roadmap.form_milestone.status_label')} name="status">
              <Select>
                <Select.Option value={MilestoneStatus.PENDING}>
                  {t('common.status.todo')}
                </Select.Option>
                <Select.Option value={MilestoneStatus.IN_PROGRESS}>
                  {t('common.status.in_progress')}
                </Select.Option>
                <Select.Option value={MilestoneStatus.COMPLETED}>
                  {t('common.status.completed')}
                </Select.Option>
              </Select>
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
};
