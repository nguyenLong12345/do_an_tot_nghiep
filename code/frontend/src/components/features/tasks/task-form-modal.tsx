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
        : undefined;
      const dueDate = values.dateRange?.[1]
        ? values.dateRange[1].format('YYYY-MM-DD')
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
        message.success('Cập nhật công việc thành công!');
      } else {
        const payload: CreateTaskPayload = {
          title: values.title.trim(),
          description: values.description?.trim(),
          priority: values.priority || TaskPriority.MEDIUM,
          status: TaskStatus.TODO,
          assigneeIds: values.assigneeIds || [],
          milestoneId: values.milestoneId || undefined,
          startDate,
          dueDate,
        };
        await taskService.createTask(projectId, payload);
        message.success('Tạo công việc mới thành công!');
      }
      onSuccess();
    } catch (error: any) {
      message.error(
        error.response?.data?.message || 'Có lỗi xảy ra khi lưu công việc',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title={isEdit ? 'Chỉnh Sửa Công Việc' : 'Tạo Công Việc Mới'}
      open={open}
      onCancel={onCancel}
      onOk={() => form.submit()}
      okText={isEdit ? 'Lưu Thay Đổi' : 'Tạo Công Việc'}
      cancelText="Hủy"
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
          label="Tiêu đề công việc"
          name="title"
          rules={[
            { required: true, message: 'Vui lòng nhập tiêu đề công việc' },
            { max: 255, message: 'Tiêu đề tối đa 255 ký tự' },
          ]}
        >
          <Input placeholder="Ví dụ: Thiết kế cơ sở dữ liệu cho Kanban" />
        </Form.Item>

        <Row gutter={16}>
          <Col span={isEdit ? 12 : 24}>
            <Form.Item
              label="Mức độ ưu tiên"
              name="priority"
              rules={[{ required: true, message: 'Vui lòng chọn độ ưu tiên' }]}
            >
              <Select placeholder="Chọn độ ưu tiên">
                <Select.Option value={TaskPriority.LOW}>Thấp (Low)</Select.Option>
                <Select.Option value={TaskPriority.MEDIUM}>
                  Trung bình (Medium)
                </Select.Option>
                <Select.Option value={TaskPriority.HIGH}>
                  Cao (High)
                </Select.Option>
                <Select.Option value={TaskPriority.URGENT}>
                  Khẩn cấp (Urgent)
                </Select.Option>
              </Select>
            </Form.Item>
          </Col>

          {isEdit && (
            <Col span={12}>
              <Form.Item
                label="Trạng thái"
                name="status"
                rules={[{ required: true, message: 'Vui lòng chọn trạng thái' }]}
              >
                <Select placeholder="Chọn trạng thái">
                  <Select.Option value={TaskStatus.TODO}>Cần làm</Select.Option>
                  <Select.Option value={TaskStatus.IN_PROGRESS}>
                    Đang thực hiện
                  </Select.Option>
                  <Select.Option value={TaskStatus.DONE}>
                    Hoàn thành
                  </Select.Option>
                </Select>
              </Form.Item>
            </Col>
          )}
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item label="Người thực hiện" name="assigneeIds">
              <Select
                mode="multiple"
                placeholder="Chọn các thành viên đảm nhiệm"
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
            <Form.Item label="Thời hạn công việc" name="dateRange">
              <RangePicker
                style={{ width: '100%' }}
                format="DD/MM/YYYY"
                placeholder={['Bắt đầu', 'Hạn chót']}
              />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item label="Cột mốc phát triển (Milestone)" name="milestoneId">
          <Select
            allowClear
            placeholder="Gắn công việc vào cột mốc đo lường tiến độ (tùy chọn)"
            options={milestones.map((m) => ({
              value: m.id,
              label: `${m.title} (Hạn: ${dayjs(m.dueDate).format('DD/MM/YYYY')})`,
            }))}
          />
        </Form.Item>

        <Form.Item label="Mô tả chi tiết" name="description">
          <TextArea
            rows={4}
            placeholder="Nêu rõ yêu cầu kỹ thuật, checklist hoàn thành hoặc tài liệu tham khảo..."
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};
