import React, { useEffect, useState } from 'react';
import {
  Modal,
  Form,
  Input,
  Select,
  DatePicker,
  Row,
  Col,
  message,
} from 'antd';
import dayjs from 'dayjs';
import type { Dayjs } from 'dayjs';
import { useTranslation } from 'react-i18next';
import { taskService } from '../../../services/task.service';
import { milestoneService } from '../../../services/milestone.service';
import type { Milestone } from '../../../types/roadmap';
import {
  TaskPriority,
  TaskStatus,
  type Task,
  type CreateTaskPayload,
  type UpdateTaskPayload,
} from '../../../types/task';
import type { ProjectMember } from '../../../types/project';
import { UserRole } from '../../../types/auth';
import { getErrorMessage } from '../../../utils/error';

const { TextArea } = Input;
const { RangePicker } = DatePicker;

interface TaskFormValues {
  title: string;
  description?: string;
  priority: TaskPriority;
  status: TaskStatus;
  assigneeIds?: number[];
  milestoneId?: number;
  dateRange?: [Dayjs | null, Dayjs | null];
}

interface TaskFormModalProps {
  open: boolean;
  onCancel: () => void;
  onSuccess: () => void;
  projectId: number;
  projectMembers: ProjectMember[];
  initialData?: Task | null;
  initialStatus?: TaskStatus;
  initialMilestoneId?: number;
}

export const TaskFormModal: React.FC<TaskFormModalProps> = ({
  open,
  onCancel,
  onSuccess,
  projectId,
  projectMembers,
  initialData,
  initialStatus = TaskStatus.TODO,
  initialMilestoneId,
}) => {
  const { t } = useTranslation();
  const [form] = Form.useForm<TaskFormValues>();
  const [loading, setLoading] = useState(false);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const isEdit = Boolean(initialData);

  // Nghiệp vụ: Loại bỏ Admin khỏi danh sách có thể giao việc
  const assignableMembers = projectMembers.filter(
    (m) => m.user?.role !== UserRole.ADMIN,
  );

  useEffect(() => {
    if (open) {
      milestoneService
        .getProjectMilestones(projectId)
        .then((res) => {
          setMilestones(res.data);
        })
        .catch(() => {});

      if (initialData) {
        const rawAssignees =
          initialData.assignees && initialData.assignees.length > 0
            ? initialData.assignees
            : initialData.assignee
              ? [initialData.assignee]
              : [];

        // Lọc bỏ Admin nếu có trong dữ liệu cũ
        const currentAssigneeIds = rawAssignees
          .filter((u) => u.role !== UserRole.ADMIN)
          .map((u) => u.id);

        form.setFieldsValue({
          title: initialData.title,
          description: initialData.description,
          priority: initialData.priority,
          status: initialData.status,
          assigneeIds: currentAssigneeIds,
          milestoneId: initialData.milestoneId,
          dateRange: [
            initialData.startDate ? dayjs(initialData.startDate) : null,
            initialData.dueDate ? dayjs(initialData.dueDate) : null,
          ],
        });
      } else {
        form.resetFields();
        form.setFieldsValue({
          priority: TaskPriority.MEDIUM,
          status: initialStatus,
          assigneeIds: [],
          milestoneId: initialMilestoneId || undefined,
        });
      }
    }
  }, [open, initialData, initialStatus, initialMilestoneId, projectId, form]);

  const handleSubmit = async (values: TaskFormValues) => {
    setLoading(true);
    try {
      const startDate = values.dateRange?.[0]
        ? values.dateRange[0].format('YYYY-MM-DD')
        : isEdit
          ? null
          : undefined;
      const dueDate = values.dateRange?.[1]
        ? values.dateRange[1].format('YYYY-MM-DD')
        : isEdit
          ? null
          : undefined;

      if (isEdit && initialData) {
        const payload: UpdateTaskPayload = {
          title: values.title.trim(),
          description: values.description?.trim(),
          priority: values.priority,
          status: values.status,
          assigneeIds: values.assigneeIds || [],
          milestoneId: values.milestoneId || null,
          startDate,
          dueDate,
        };
        await taskService.updateTask(initialData.id, payload);
        message.success(t('tasks.form.success_update'));
      } else {
        const payload: CreateTaskPayload = {
          title: values.title.trim(),
          description: values.description?.trim(),
          priority: values.priority || TaskPriority.MEDIUM,
          status: TaskStatus.TODO,
          assigneeIds: values.assigneeIds || [],
          milestoneId: values.milestoneId || undefined,
          startDate: startDate ?? undefined,
          dueDate: dueDate ?? undefined,
        };
        await taskService.createTask(projectId, payload);
        message.success(t('tasks.form.success_create'));
      }
      onSuccess();
    } catch (error: any) {
      message.error(getErrorMessage(error, t('common.error_occurred')));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title={isEdit ? t('tasks.form.title_edit') : t('tasks.form.title_create')}
      open={open}
      onCancel={onCancel}
      onOk={() => form.submit()}
      okText={isEdit ? t('tasks.form.submit_update') : t('tasks.form.submit_create')}
      cancelText={t('common.cancel')}
      confirmLoading={loading}
      width={600}
      destroyOnClose
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        style={{ marginTop: 16 }}
      >
        <Form.Item
          label={t('tasks.form.task_title_label')}
          name="title"
          rules={[
            { required: true, message: t('tasks.form.task_title_required') },
            { max: 255, message: t('common.max_length', { max: 255, defaultValue: 'Tối đa 255 ký tự' }) },
          ]}
        >
          <Input placeholder={t('tasks.form.task_title_placeholder')} />
        </Form.Item>

        <Row gutter={16}>
          <Col span={isEdit ? 12 : 24}>
            <Form.Item
              label={t('tasks.form.priority_label')}
              name="priority"
              rules={[{ required: true, message: t('tasks.form.priority_required') }]}
            >
              <Select placeholder={t('tasks.filter_priority')}>
                <Select.Option value={TaskPriority.LOW}>{t('common.priority.low')}</Select.Option>
                <Select.Option value={TaskPriority.MEDIUM}>
                  {t('common.priority.medium')}
                </Select.Option>
                <Select.Option value={TaskPriority.HIGH}>
                  {t('common.priority.high')}
                </Select.Option>
                <Select.Option value={TaskPriority.URGENT}>
                  {t('common.priority.urgent')}
                </Select.Option>
              </Select>
            </Form.Item>
          </Col>

          {isEdit && (
            <Col span={12}>
              <Form.Item
                label={t('tasks.form.status_label')}
                name="status"
                rules={[{ required: true, message: t('tasks.form.status_required') }]}
              >
                <Select placeholder={t('tasks.form.status_label')}>
                  <Select.Option value={TaskStatus.TODO}>{t('common.status.todo')}</Select.Option>
                  <Select.Option value={TaskStatus.IN_PROGRESS}>
                    {t('common.status.in_progress')}
                  </Select.Option>
                  <Select.Option value={TaskStatus.DONE}>
                    {t('common.status.done')}
                  </Select.Option>
                </Select>
              </Form.Item>
            </Col>
          )}
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item label={t('tasks.form.assignee_label')} name="assigneeIds">
              <Select
                mode="multiple"
                placeholder={t('tasks.form.assignee_placeholder')}
                allowClear
                showSearch
                optionFilterProp="label"
                maxTagCount="responsive"
                options={assignableMembers.map((m) => ({
                  value: m.userId,
                  label: `${m.user?.fullName || `User #${m.userId}`} [${m.roleInProject}]`,
                }))}
              />
            </Form.Item>
          </Col>

          <Col span={12}>
            <Form.Item label={t('tasks.form.due_date_label')} name="dateRange">
              <RangePicker
                style={{ width: '100%' }}
                format="DD/MM/YYYY"
                placeholder={[t('tasks.form.start_date_placeholder'), t('tasks.form.end_date_placeholder')]}
              />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item label={t('tasks.form.milestone_label')} name="milestoneId">
          <Select
            allowClear
            placeholder={t('tasks.form.milestone_placeholder')}
            options={milestones.map((m) => ({
              value: m.id,
              label: `${m.title} (Hạn: ${dayjs(m.dueDate).format('DD/MM/YYYY')})`,
            }))}
          />
        </Form.Item>

        <Form.Item label={t('tasks.form.desc_label')} name="description">
          <TextArea
            rows={4}
            placeholder={t('tasks.form.desc_placeholder')}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};
