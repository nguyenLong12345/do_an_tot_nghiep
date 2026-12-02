import React from 'react';
import { Tag } from 'antd';
import {
  ClockCircleOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { ExtensionStatus } from '../../../types/extension';

interface ExtensionStatusTagProps {
  status: ExtensionStatus;
}

export const ExtensionStatusTag: React.FC<ExtensionStatusTagProps> = ({
  status,
}) => {
  const { t } = useTranslation();

  switch (status) {
    case ExtensionStatus.PENDING:
      return (
        <Tag
          color="warning"
          icon={<ClockCircleOutlined />}
          style={{ borderRadius: 6, fontWeight: 500 }}
        >
          {t('common.status.pending')}
        </Tag>
      );
    case ExtensionStatus.APPROVED:
      return (
        <Tag
          color="success"
          icon={<CheckCircleOutlined />}
          style={{ borderRadius: 6, fontWeight: 500 }}
        >
          {t('common.status.approved')}
        </Tag>
      );
    case ExtensionStatus.REJECTED:
      return (
        <Tag
          color="error"
          icon={<CloseCircleOutlined />}
          style={{ borderRadius: 6, fontWeight: 500 }}
        >
          {t('common.status.rejected')}
        </Tag>
      );
    default:
      return <Tag>{status}</Tag>;
  }
};
