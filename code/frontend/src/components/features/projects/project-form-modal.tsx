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
import { projectService } from '../../../services/project.service';
import { userService } from '../../../services/user.service';
import {
  ProjectStatus,
  type Project,
  type CreateProjectPayload,
  type UpdateProjectPayload,
} from '../../../types/project';
import { UserRole, UserStatus, type User } from '../../../types/auth';

const { TextArea } = Input;
const { RangePicker } = DatePicker;

interface ProjectFormValues {
  name: string;
  code: string;
  description?: string;
  status?: ProjectStatus;
  dateRange?: [Dayjs | null, Dayjs | null];
  managerId?: number;
}

interface ProjectFormModalProps {
  open: boolean;
  onCancel: () => void;
  onSuccess: () => void;
  initialData?: Project | null;
  currentUserRole?: UserRole;
}

export const ProjectFormModal: React.FC<ProjectFormModalProps> = ({
  open,
  onCancel,
  onSuccess,
  initialData,
  currentUserRole,
}) => {
  const [form] = Form.useForm<ProjectFormValues>();
  const [loading, setLoading] = useState(false);
  const [pmUsers, setPmUsers] = useState<User[]>([]);
  const isEdit = Boolean(initialData);

  useEffect(() => {
    if (open) {
      if (currentUserRole === UserRole.ADMIN) {
        userService
          .getUsers({ limit: 100, status: UserStatus.ACTIVE })
          .then((res) => {
            const managers = res.data.data.filter(
              (u) => u.role === UserRole.ADMIN || u.role === UserRole.PM,
            );
            setPmUsers(managers);
          })
          .catch(() => {});
      }

      if (initialData) {
        form.setFieldsValue({
          name: initialData.name,
          code: initialData.code,
          description: initialData.description,
          status: initialData.status,
          managerId: initialData.managerId,
          dateRange: [
            initialData.startDate ? dayjs(initialData.startDate) : null,
            initialData.dueDate ? dayjs(initialData.dueDate) : null,
          ],
        });
      } else {
        form.resetFields();
        form.setFieldsValue({
          status: ProjectStatus.PLANNING,
        });
      }
    }
  }, [open, initialData, form, currentUserRole]);

  const handleSubmit = async (values: ProjectFormValues) => {
    setLoading(true);
    try {
      const startDate = values.dateRange?.[0]
        ? values.dateRange[0].format('YYYY-MM-DD')
        : undefined;
      const dueDate = values.dateRange?.[1]
        ? values.dateRange[1].format('YYYY-MM-DD')
        : undefined;

      if (isEdit && initialData) {
        const payload: UpdateProjectPayload = {
          name: values.name.trim(),
          code: values.code.trim().toUpperCase(),
          description: values.description?.trim(),
          status: values.status,
          startDate,
          dueDate,
          managerId: values.managerId,
        };
        await projectService.updateProject(initialData.id, payload);
        message.success('Cập nhật dự án thành công!');
      } else {
        const payload: CreateProjectPayload = {
          name: values.name.trim(),
          code: values.code.trim().toUpperCase(),
          description: values.description?.trim(),
          status: values.status || ProjectStatus.PLANNING,
          startDate,
          dueDate,
          managerId: values.managerId,
        };
        await projectService.createProject(payload);
        message.success('Tạo dự án mới thành công!');
      }
      onSuccess();
    } catch (error: any) {
      message.error(
        error.response?.data?.message || 'Có lỗi xảy ra trong quá trình lưu dự án',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title={isEdit ? 'Chỉnh Sửa Thông Tin Dự Án' : 'Khởi Tạo Dự Án Mới'}
      open={open}
      onCancel={onCancel}
      onOk={() => form.submit()}
      okText={isEdit ? 'Lưu Thay Đổi' : 'Tạo Dự Án'}
      cancelText="Hủy"
      confirmLoading={loading}
      width={640}
      destroyOnClose
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        style={{ marginTop: 16 }}
      >
        <Row gutter={16}>
          <Col span={16}>
            <Form.Item
              label="Tên dự án"
              name="name"
              rules={[
                { required: true, message: 'Vui lòng nhập tên dự án' },
                { max: 255, message: 'Tên dự án tối đa 255 ký tự' },
              ]}
            >
              <Input placeholder="Ví dụ: Hệ thống ERP Doanh Nghiệp" />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              label="Mã dự án (Code)"
              name="code"
              rules={[
                { required: true, message: 'Vui lòng nhập mã dự án' },
                { max: 50, message: 'Mã tối đa 50 ký tự' },
                {
                  pattern: /^[A-Za-z0-9_-]+$/,
                  message: 'Chỉ chấp nhận chữ, số, gạch ngang',
                },
              ]}
            >
              <Input
                placeholder="PRJ-ERP"
                style={{ textTransform: 'uppercase' }}
              />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              label="Trạng thái tiến độ"
              name="status"
              rules={[{ required: true, message: 'Vui lòng chọn trạng thái' }]}
            >
              <Select placeholder="Chọn trạng thái">
                <Select.Option value={ProjectStatus.PLANNING}>
                  Lập kế hoạch
                </Select.Option>
                <Select.Option value={ProjectStatus.IN_PROGRESS}>
                  Đang thực hiện
                </Select.Option>
                <Select.Option value={ProjectStatus.COMPLETED}>
                  Hoàn thành
                </Select.Option>
                <Select.Option value={ProjectStatus.ON_HOLD}>
                  Tạm dừng
                </Select.Option>
                <Select.Option value={ProjectStatus.CANCELLED}>
                  Đã hủy
                </Select.Option>
              </Select>
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item label="Thời hạn dự án" name="dateRange">
              <RangePicker
                style={{ width: '100%' }}
                format="DD/MM/YYYY"
                placeholder={['Bắt đầu', 'Kết thúc']}
              />
            </Form.Item>
          </Col>
        </Row>

        {currentUserRole === UserRole.ADMIN && (
          <Form.Item
            label="Quản lý dự án (Project Manager)"
            name="managerId"
            rules={[
              {
                required: !isEdit,
                message: 'Vui lòng chỉ định Quản lý cho dự án',
              },
            ]}
          >
            <Select
              placeholder="Chọn Quản lý phụ trách (PM)"
              allowClear
              showSearch
              optionFilterProp="label"
              options={pmUsers.map((u) => ({
                value: u.id,
                label: `${u.fullName} (${u.email}) - [${u.role}]`,
              }))}
            />
          </Form.Item>
        )}

        <Form.Item label="Mô tả mục tiêu dự án" name="description">
          <TextArea
            rows={4}
            placeholder="Nêu tóm tắt mục tiêu, phạm vi và yêu cầu chính của dự án..."
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};
