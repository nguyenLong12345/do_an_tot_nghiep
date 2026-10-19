import React, { useEffect, useState } from 'react';
import { Modal, Form, Select, Tag, Typography, message } from 'antd';
import { projectService } from '../../../services/project.service';
import { userService } from '../../../services/user.service';
import {
  ProjectMemberRole,
  type AddProjectMemberPayload,
} from '../../../types/project';
import { UserRole, UserStatus, type User } from '../../../types/auth';

const { Text } = Typography;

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

  const selectedUserId = Form.useWatch('userId', form);
  const selectedUser = availableUsers.find((u) => u.id === selectedUserId);

  useEffect(() => {
    if (open) {
      form.resetFields();

      setFetchingUsers(true);
      userService
        .getUsers({ limit: 100, status: UserStatus.ACTIVE })
        .then((res) => {
          // Lọc ra các user chưa có trong dự án và loại bỏ Quản trị viên (Admin có toàn quyền mặc định)
          const filtered = res.data.data.filter(
            (u) =>
              !existingMemberUserIds.includes(u.id) &&
              u.role !== UserRole.ADMIN,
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
      const targetUser = availableUsers.find((u) => u.id === values.userId);
      const autoRole =
        targetUser?.role === UserRole.PM
          ? ProjectMemberRole.LEAD
          : ProjectMemberRole.MEMBER;

      await projectService.addProjectMember(projectId, {
        userId: values.userId,
        roleInProject: autoRole,
      });
      message.success(
        `Thêm thành viên thành công! Đã tự động phân cấp vai trò: ${autoRole}`,
      );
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

        {selectedUser && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 12px',
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 6,
              marginTop: 4,
            }}
          >
            <Text style={{ fontSize: 13, color: '#475569' }}>Vai trò trong dự án:</Text>
            {selectedUser.role === UserRole.PM ? (
              <Tag
                color="gold"
                style={{ fontWeight: 600, margin: 0 }}
              >
                Trưởng nhóm
              </Tag>
            ) : (
              <Tag
                color="blue"
                style={{ fontWeight: 600, margin: 0 }}
              >
                Thành viên
              </Tag>
            )}
          </div>
        )}
      </Form>
    </Modal>
  );
};
