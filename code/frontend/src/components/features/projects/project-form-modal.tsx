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
import { projectService } from '../../../services/project.service';
import { userService } from '../../../services/user.service';
import {
  ProjectStatus,
  type Project,
  type CreateProjectPayload,
  type UpdateProjectPayload,
} from '../../../types/project';
import { UserRole, UserStatus, type User } from '../../../types/auth';
import { getErrorMessage } from '../../../utils/error';

const { TextArea } = Input;
const { RangePicker } = DatePicker;

interface ProjectFormValues {
  name: string;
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
  const { t } = useTranslation();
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
        : isEdit
          ? null
          : undefined;
      const dueDate = values.dateRange?.[1]
        ? values.dateRange[1].format('YYYY-MM-DD')
        : isEdit
          ? null
          : undefined;

      if (isEdit && initialData) {
        const payload: UpdateProjectPayload = {
          name: values.name.trim(),
          description: values.description?.trim(),
          status: values.status,
          startDate,
          dueDate,
          managerId: values.managerId,
        };
        await projectService.updateProject(initialData.id, payload);
        message.success(t('projects.form.success_update'));
      } else {
        const payload: CreateProjectPayload = {
          name: values.name.trim(),
          description: values.description?.trim(),
          status: values.status || ProjectStatus.PLANNING,
          startDate: startDate ?? undefined,
          dueDate: dueDate ?? undefined,
          managerId: values.managerId,
        };
        await projectService.createProject(payload);
        message.success(t('projects.form.success_create'));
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
      title={isEdit ? t('projects.form.title_edit') : t('projects.form.title_create')}
      open={open}
      onCancel={onCancel}
      onOk={() => form.submit()}
      okText={isEdit ? t('projects.form.submit_update') : t('projects.form.submit_create')}
      cancelText={t('common.cancel')}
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
        <Form.Item
          label={t('projects.form.name_label')}
          name="name"
          rules={[
            { required: true, message: t('projects.form.name_required') },
            { max: 255, message: t('common.max_length', { max: 255, defaultValue: 'Tối đa 255 ký tự' }) },
          ]}
        >
          <Input placeholder={t('projects.form.name_placeholder')} />
        </Form.Item>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              label={t('projects.form.status_label')}
              name="status"
              rules={[{ required: true, message: t('projects.form.status_placeholder') }]}
            >
              <Select placeholder={t('projects.form.status_placeholder')}>
                <Select.Option value={ProjectStatus.PLANNING}>
                  {t('common.status.planning')}
                </Select.Option>
                <Select.Option value={ProjectStatus.IN_PROGRESS}>
                  {t('common.status.in_progress')}
                </Select.Option>
                <Select.Option value={ProjectStatus.COMPLETED}>
                  {t('common.status.completed')}
                </Select.Option>
                <Select.Option value={ProjectStatus.ON_HOLD}>
                  {t('common.status.on_hold')}
                </Select.Option>
                <Select.Option value={ProjectStatus.CANCELLED}>
                  {t('common.status.cancelled')}
                </Select.Option>
              </Select>
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item label={t('projects.form.dates_label')} name="dateRange">
              <RangePicker
                style={{ width: '100%' }}
                format="DD/MM/YYYY"
                placeholder={[t('projects.form.start_date'), t('projects.form.end_date')]}
              />
            </Form.Item>
          </Col>
        </Row>

        {currentUserRole === UserRole.ADMIN && (
          <Form.Item
            label={t('projects.form.pm_label')}
            name="managerId"
            rules={[
              {
                required: !isEdit,
                message: t('projects.form.pm_required'),
              },
            ]}
          >
            <Select
              placeholder={t('projects.form.pm_placeholder')}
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

        <Form.Item label={t('projects.form.desc_label')} name="description">
          <TextArea
            rows={4}
            placeholder={t('projects.form.desc_placeholder')}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};
