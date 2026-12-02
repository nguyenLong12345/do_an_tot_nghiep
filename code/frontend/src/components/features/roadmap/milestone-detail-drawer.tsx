import React from 'react';
import {
  Drawer,
  Typography,
  Space,
  Button,
  Progress,
  Table,
  Empty,
  Popconfirm,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  CalendarOutlined,
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import type { Milestone } from '../../../types/roadmap';
import { TaskStatus, type Task } from '../../../types/task';
import { MilestoneStatusTag } from './milestone-status-tag';
import { TaskStatusTag } from '../tasks/task-status-tag';
import { TaskPriorityTag } from '../tasks/task-priority-tag';
import { UserAvatar } from '../../common/user-avatar';

const { Title, Text, Paragraph } = Typography;

interface MilestoneDetailDrawerProps {
  open: boolean;
  onClose: () => void;
  milestone: Milestone | null;
  tasks: Task[];
  canEdit: boolean;
  onEditMilestone: (milestone: Milestone) => void;
  onDeleteMilestone: (milestoneId: number) => void;
  onAddTask: (milestoneId: number) => void;
  onTaskClick: (task: Task) => void;
}

export const MilestoneDetailDrawer: React.FC<MilestoneDetailDrawerProps> = ({
  open,
  onClose,
  milestone,
  tasks,
  canEdit,
  onEditMilestone,
  onDeleteMilestone,
  onAddTask,
  onTaskClick,
}) => {
  const { t } = useTranslation();
  if (!milestone) return null;

  const milestoneTasks = tasks.filter((tItem) => tItem.milestoneId === milestone.id);
  const totalTasks = milestoneTasks.length;
  const doneTasks = milestoneTasks.filter((tItem) => tItem.status === TaskStatus.DONE).length;
  const progressPercent = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  const taskColumns: ColumnsType<Task> = [
    {
      title: t('tasks.table.col_title'),
      dataIndex: 'title',
      key: 'title',
      render: (title: string, record: Task) => (
        <Text
          strong
          style={{ cursor: 'pointer', color: '#1677ff' }}
          onClick={() => onTaskClick(record)}
        >
          {title}
        </Text>
      ),
    },
    {
      title: t('tasks.table.col_status'),
      dataIndex: 'status',
      key: 'status',
      width: 130,
      render: (status: TaskStatus) => <TaskStatusTag status={status} />,
    },
    {
      title: t('tasks.table.col_priority'),
      dataIndex: 'priority',
      key: 'priority',
      width: 110,
      render: (priority) => <TaskPriorityTag priority={priority} />,
    },
    {
      title: t('tasks.table.col_assignee'),
      key: 'assignees',
      width: 120,
      render: (_, record) => {
        const assignees = record.assignees || (record.assignee ? [record.assignee] : []);
        if (assignees.length === 0) {
          return <Text type="secondary" style={{ fontSize: 12 }}>{t('roadmap.drawer.unassigned_user')}</Text>;
        }
        return (
          <Space size={-6}>
            {assignees.map((a) => (
              <UserAvatar
                key={a.id}
                fullName={a.fullName}
                avatarUrl={a.avatarUrl}
                role={a.role}
                size={22}
                showName={false}
              />
            ))}
          </Space>
        );
      },
    },
    {
      title: t('tasks.table.col_due_date'),
      dataIndex: 'dueDate',
      key: 'dueDate',
      width: 110,
      render: (dueDate: string) => (
        <Text style={{ fontSize: 12 }}>
          {dueDate ? dayjs(dueDate).format('DD/MM/YYYY') : '-'}
        </Text>
      ),
    },
  ];

  return (
    <Drawer
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ color: '#2563eb', fontSize: 16 }}>◆</span>
          <Text strong style={{ fontSize: 15, color: '#0f172a' }}>
            {t('roadmap.drawer.title')}
          </Text>
        </div>
      }
      placement="right"
      width={680}
      open={open}
      onClose={onClose}
      extra={
        canEdit && (
          <Space size={8}>
            <Button
              size="small"
              icon={<EditOutlined />}
              onClick={() => {
                onEditMilestone(milestone);
              }}
            >
              {t('roadmap.edit_milestone_btn')}
            </Button>
            <Popconfirm
              title={t('roadmap.drawer.confirm_delete_title')}
              description={t('roadmap.drawer.confirm_delete_desc', { title: milestone.title })}
              onConfirm={() => {
                onDeleteMilestone(milestone.id);
                onClose();
              }}
              okText={t('common.confirm')}
              cancelText={t('common.cancel')}
              okButtonProps={{ danger: true }}
            >
              <Button size="small" danger icon={<DeleteOutlined />}>
                {t('roadmap.delete_milestone_btn')}
              </Button>
            </Popconfirm>
          </Space>
        )
      }
    >
      {/* Title & Status */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 8 }}>
          <Title level={4} style={{ margin: 0, color: '#0f172a' }}>
            {milestone.title}
          </Title>
          <MilestoneStatusTag status={milestone.status} />
        </div>

        {milestone.description && (
          <Paragraph style={{ color: '#64748b', fontSize: 13, marginBottom: 12 }}>
            {milestone.description}
          </Paragraph>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: 16, color: '#64748b', fontSize: 13 }}>
          <Space size={6}>
            <CalendarOutlined />
            <span>{t('roadmap.drawer.deadline_label')}</span>
            <Text strong style={{ color: '#0f172a' }}>
              {dayjs(milestone.dueDate).format('DD/MM/YYYY')}
            </Text>
          </Space>
        </div>
      </div>

      {/* Progress Section */}
      <div
        style={{
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: 8,
          padding: '16px',
          marginBottom: 24,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <Text strong style={{ fontSize: 13, color: '#334155' }}>
            {t('roadmap.drawer.progress_title')}
          </Text>
          <Text strong style={{ fontSize: 14, color: progressPercent === 100 ? '#16a34a' : '#2563eb' }}>
            {t('roadmap.drawer.progress_text', {
              percent: progressPercent,
              done: doneTasks,
              total: totalTasks,
            })}
          </Text>
        </div>
        <Progress
          percent={progressPercent}
          status={progressPercent === 100 ? 'success' : 'active'}
          strokeColor={progressPercent === 100 ? '#22c55e' : '#3b82f6'}
        />
      </div>

      {/* Tasks List */}
      <div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 12,
          }}
        >
          <Text strong style={{ fontSize: 14, color: '#0f172a' }}>
            {t('roadmap.drawer.tasks_heading', { count: milestoneTasks.length })}
          </Text>
          {canEdit && (
            <Button
              type="primary"
              size="small"
              icon={<PlusOutlined />}
              onClick={() => onAddTask(milestone.id)}
            >
              {t('roadmap.drawer.add_task_btn')}
            </Button>
          )}
        </div>

        {milestoneTasks.length === 0 ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={t('roadmap.drawer.no_tasks')}
          >
            {canEdit && (
              <Button
                type="dashed"
                size="small"
                icon={<PlusOutlined />}
                onClick={() => onAddTask(milestone.id)}
              >
                {t('roadmap.drawer.assign_first_task')}
              </Button>
            )}
          </Empty>
        ) : (
          <Table
            columns={taskColumns}
            dataSource={milestoneTasks}
            rowKey="id"
            size="small"
            pagination={milestoneTasks.length > 5 ? { pageSize: 5 } : false}
            scroll={{ x: 500 }}
          />
        )}
      </div>
    </Drawer>
  );
};
export default MilestoneDetailDrawer;
