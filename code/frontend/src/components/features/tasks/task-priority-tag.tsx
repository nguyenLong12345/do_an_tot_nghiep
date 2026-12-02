import React from 'react';
import { Tag } from 'antd';
import {
  FireOutlined,
  ArrowUpOutlined,
  MinusOutlined,
  ArrowDownOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { TaskPriority } from '../../../types/task';

interface TaskPriorityTagProps {
  priority: TaskPriority | string;
  showIcon?: boolean;
}

interface PriorityConfig {
  key: string;
  color: string;
  bg: string;
  border: string;
  icon: React.ReactNode;
}

const priorityConfigMap: Record<TaskPriority, PriorityConfig> = {
  [TaskPriority.URGENT]: {
    key: 'common.priority.urgent',
    color: '#dc2626',
    bg: '#fef2f2',
    border: '#fecaca',
    icon: <FireOutlined />,
  },
  [TaskPriority.HIGH]: {
    key: 'common.priority.high',
    color: '#ea580c',
    bg: '#fff7ed',
    border: '#ffedd5',
    icon: <ArrowUpOutlined />,
  },
  [TaskPriority.MEDIUM]: {
    key: 'common.priority.medium',
    color: '#2563eb',
    bg: '#eff6ff',
    border: '#dbeafe',
    icon: <MinusOutlined />,
  },
  [TaskPriority.LOW]: {
    key: 'common.priority.low',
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
  const { t } = useTranslation();
  const config = priorityConfigMap[priority as TaskPriority];

  const label = config ? t(config.key) : priority;
  const color = config ? config.color : '#475569';
  const bg = config ? config.bg : '#f8fafc';
  const border = config ? config.border : '#e2e8f0';
  const icon = config ? config.icon : null;

  return (
    <Tag
      style={{
        borderRadius: 12,
        padding: '1px 8px',
        fontSize: 11,
        fontWeight: 600,
        border: '1px solid',
        borderColor: border,
        backgroundColor: bg,
        color: color,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        margin: 0,
      }}
    >
      {showIcon && icon}
      <span>{label}</span>
    </Tag>
  );
};
