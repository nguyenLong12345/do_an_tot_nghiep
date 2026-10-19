import React from 'react';
import { Tag } from 'antd';
import {
  ClockCircleOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
} from '@ant-design/icons';
import { ExtensionStatus } from '../../../types/extension';

interface ExtensionStatusTagProps {
  status: ExtensionStatus;
}

export const ExtensionStatusTag: React.FC<ExtensionStatusTagProps> = ({
  status,
}) => {
  switch (status) {
    case ExtensionStatus.PENDING:
      return (
        <Tag
          color="warning"
          icon={<ClockCircleOutlined />}
          style={{ borderRadius: 6, fontWeight: 500 }}
        >
          Chờ phê duyệt
        </Tag>
      );
    case ExtensionStatus.APPROVED:
      return (
        <Tag
          color="success"
          icon={<CheckCircleOutlined />}
          style={{ borderRadius: 6, fontWeight: 500 }}
        >
          Đã chấp thuận
        </Tag>
      );
    case ExtensionStatus.REJECTED:
      return (
        <Tag
          color="error"
          icon={<CloseCircleOutlined />}
          style={{ borderRadius: 6, fontWeight: 500 }}
        >
          Đã từ chối
        </Tag>
      );
    default:
      return <Tag>{status}</Tag>;
  }
};
