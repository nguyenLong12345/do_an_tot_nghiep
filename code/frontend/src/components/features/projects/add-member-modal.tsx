import React, { useEffect, useState } from 'react';
import { Modal, Form, Select, message } from 'antd';
import { projectService } from '../../../services/project.service';
import { userService } from '../../../services/user.service';
import {
  ProjectMemberRole,
  type AddProjectMemberPayload,
} from '../../../types/project';
import { UserStatus, type User } from '../../../types/auth';

interface AddMemberModalProps {
  open: boolean;
  onCancel: () => void;
  onSuccess: () => void;
  projectId: number;
  existingMemberUserIds: number[];
}

export const AddMemberModal: React.FC<AddMemberModalProps> = ({
  open,
  onCancel,
  onSuccess,
  projectId,
  existingMemberUserIds,
}) => {
  const [form] = Form.useForm<AddProjectMemberPayload>();
  const [loading, setLoading] = useState(false);
  const [availableUsers, setAvailableUsers] = useState<User[]>([]);
  const [fetchingUsers, setFetchingUsers] = useState(false);

  useEffect(() => {
    if (open) {
      form.resetFields();
      form.setFieldsValue({
        roleInProject: ProjectMemberRole.MEMBER,
      });

      setFetchingUsers(true);
      userService
        .getUsers({ limit: 100, status: UserStatus.ACTIVE })
        .then((res) => {
          // Lọc ra các user chưa có trong dự án
          const filtered = res.data.data.filter(
            (u) => !existingMemberUserIds.includes(u.id),
          );
          setAvailableUsers(filtered);
        })
        .catch(() => {
          message.error('Không thể tải danh sách nhân sự');
        })
        .finally(() => {
          setFetchingUsers(false);
        });
    }
  }, [open, existingMemberUserIds, form]);

  const handleSubmit = async (values: AddProjectMemberPayload) => {
    setLoading(true);
    try {
      await projectService.addProjectMember(projectId, values);
      message.success('Thêm thành viên vào dự án thành công!');
      onSuccess();
    } catch (error: any) {
      message.error(
        error.response?.data?.message || 'Có lỗi xảy ra khi thêm thành viên',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title="Phân Bổ Thành Viên Vào Dự Án"
      open={open}
      onCancel={onCancel}
      onOk={() => form.submit()}
      okText="Thêm Vào Dự Án"
      cancelText="Hủy"
      confirmLoading={loading}
      width={480}
      destroyOnClose
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        style={{ marginTop: 16 }}
      >
        <Form.Item
          label="Chọn nhân sự"
          name="userId"
          rules={[{ required: true, message: 'Vui lòng chọn nhân sự' }]}
        >
          <Select
            placeholder="Tìm kiếm theo họ tên hoặc email..."
            loading={fetchingUsers}
            showSearch
            optionFilterProp="label"
            options={availableUsers.map((u) => ({
              value: u.id,
              label: `${u.fullName} (${u.email}) - [${u.role}]`,
            }))}
          />
        </Form.Item>

        <Form.Item
          label="Vai trò trong dự án"
          name="roleInProject"
          rules={[{ required: true, message: 'Vui lòng chọn vai trò' }]}
        >
          <Select placeholder="Chọn vai trò">
            <Select.Option value={ProjectMemberRole.MEMBER}>
              Thành viên thực hiện (MEMBER)
            </Select.Option>
            <Select.Option value={ProjectMemberRole.LEAD}>
              Trưởng nhóm / Phụ trách chuyên môn (LEAD)
            </Select.Option>
          </Select>
        </Form.Item>
      </Form>
    </Modal>
  );
};
