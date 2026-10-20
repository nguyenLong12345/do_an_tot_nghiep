import React from 'react';
import { Tag } from 'antd';
import { MilestoneStatus } from '../../../types/roadmap';

interface MilestoneStatusTagProps {
  status: MilestoneStatus;
}

export const MilestoneStatusTag: React.FC<MilestoneStatusTagProps> = ({ status }) => {
  switch (status) {
    case MilestoneStatus.COMPLETED:
      return (
        <Tag color="success" style={{ borderRadius: 12, fontWeight: 500 }}>
          Đã hoàn thành
        </Tag>
      );
    case MilestoneStatus.IN_PROGRESS:
      return (
        <Tag color="processing" style={{ borderRadius: 12, fontWeight: 500 }}>
          Đang thực hiện
        </Tag>
      );
    case MilestoneStatus.PENDING:
    default:
      return (
        <Tag color="default" style={{ borderRadius: 12, fontWeight: 500 }}>
          Chưa bắt đầu
        </Tag>
      );
  }
};
