import React from 'react';
import { Tag } from 'antd';
import { useTranslation } from 'react-i18next';
import { MilestoneStatus } from '../../../types/roadmap';

interface MilestoneStatusTagProps {
  status: MilestoneStatus;
}

export const MilestoneStatusTag: React.FC<MilestoneStatusTagProps> = ({ status }) => {
  const { t } = useTranslation();

  switch (status) {
    case MilestoneStatus.COMPLETED:
      return (
        <Tag color="success" style={{ borderRadius: 12, fontWeight: 500 }}>
          {t('common.status.completed')}
        </Tag>
      );
    case MilestoneStatus.IN_PROGRESS:
      return (
        <Tag color="processing" style={{ borderRadius: 12, fontWeight: 500 }}>
          {t('common.status.in_progress')}
        </Tag>
      );
    case MilestoneStatus.PENDING:
    default:
      return (
        <Tag color="default" style={{ borderRadius: 12, fontWeight: 500 }}>
          {t('common.status.todo')}
        </Tag>
      );
  }
};
