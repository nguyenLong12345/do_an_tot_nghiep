import React from 'react';
import { Tag } from 'antd';
import {
  FireOutlined,
  ArrowUpOutlined,
  MinusOutlined,
  ArrowDownOutlined,
} from '@ant-design/icons';
import { TaskPriority } from '../../../types/task';

interface TaskPriorityTagProps {
  priority: TaskPriority | string;
  showIcon?: boolean;
}

interface PriorityConfig {
  label: string;
  color: string;
  bg: string;
  border: string;
  icon: React.ReactNode;
}

const priorityConfigMap: Record<TaskPriority, PriorityConfig> = {
  [TaskPriority.URGENT]: {
    label: 'Khẩn cấp',
    color: '#dc2626',
    bg: '#fef2f2',
    border: '#fecaca',
    icon: <FireOutlined />,
  },
  [TaskPriority.HIGH]: {
    label: 'Cao',
    color: '#ea580c',
    bg: '#fff7ed',
    border: '#ffedd5',
    icon: <ArrowUpOutlined />,
  },
  [TaskPriority.MEDIUM]: {
    label: 'Trung bình',
    color: '#2563eb',
    bg: '#eff6ff',
    border: '#dbeafe',
    icon: <MinusOutlined />,
  },
  [TaskPriority.LOW]: {
    label: 'Thấp',
    color: '#475569',
    bg: '#f8fafc',
    border: '#e2e8f0',
    icon: <ArrowDownOutlined />,
  },
};

export const TaskPriorityTag: React.FC<TaskPriorityTagProps> = ({
  priority,
  showIcon = true,
}) => {
  const config =
    priorityConfigMap[priority as TaskPriority] || {
      label: priority,
      color: '#475569',
      bg: '#f8fafc',
      border: '#e2e8f0',
      icon: null,
    };

  return (
    <Tag
      style={{
        borderRadius: 12,
        padding: '1px 8px',
        fontSize: 11,
        fontWeight: 600,
        border: '1px solid',
        borderColor: config.border,
        backgroundColor: config.bg,
        color: config.color,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        margin: 0,
      }}
    >
      {showIcon && config.icon}
      <span>{config.label}</span>
    </Tag>
  );
};
