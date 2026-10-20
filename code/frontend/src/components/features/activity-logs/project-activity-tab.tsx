import React, { useState, useEffect, useCallback } from 'react';
import {
  Space,
  Typography,
  Select,
  Timeline,
  Tag,
  Pagination,
  Spin,
  Empty,
  Card,
} from 'antd';
import {
  PlusCircleOutlined,
  EditOutlined,
  DeleteOutlined,
  SwapOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { activityLogService } from '../../../services/activity-log.service';
import {
  ActivityAction,
  ActivityEntityType,
  type ActivityLogItem,
} from '../../../types/activity-log';
import { UserRole } from '../../../types/auth';
import { UserAvatar } from '../../common/user-avatar';

const { Text } = Typography;

interface ProjectActivityTabProps {
  projectId: number;
}

const PAGE_SIZE = 15;

const actionTagConfig: Record<
  ActivityAction,
  { color: string; label: string; icon: React.ReactNode }
> = {
  [ActivityAction.CREATE]: {
    color: 'success',
    label: 'Khởi tạo',
    icon: <PlusCircleOutlined />,
  },
  [ActivityAction.UPDATE]: {
    color: 'processing',
    label: 'Cập nhật',
    icon: <EditOutlined />,
  },
  [ActivityAction.STATUS_CHANGE]: {
    color: 'purple',
    label: 'Đổi trạng thái',
    icon: <SwapOutlined />,
  },
  [ActivityAction.DELETE]: {
    color: 'error',
    label: 'Xóa',
    icon: <DeleteOutlined />,
  },
  [ActivityAction.APPROVE]: {
    color: 'cyan',
    label: 'Phê duyệt',
    icon: <CheckCircleOutlined />,
  },
  [ActivityAction.REJECT]: {
    color: 'magenta',
    label: 'Từ chối',
    icon: <CloseCircleOutlined />,
  },
  [ActivityAction.ASSIGN]: {
    color: 'gold',
    label: 'Phân công',
    icon: <UserOutlined />,
  },
};

const entityTypeLabel: Record<ActivityEntityType, string> = {
  [ActivityEntityType.PROJECT]: 'Dự án',
  [ActivityEntityType.TASK]: 'Công việc',
  [ActivityEntityType.EXTENSION]: 'Gia hạn deadline',
  [ActivityEntityType.MEMBER]: 'Thành viên',
  [ActivityEntityType.COMMENT]: 'Bình luận',
  [ActivityEntityType.ROADMAP]: 'Giai đoạn lộ trình',
  [ActivityEntityType.MILESTONE]: 'Cột mốc',
  [ActivityEntityType.USER]: 'Tài khoản',
  [ActivityEntityType.FILE]: 'Tài liệu',
};

export const ProjectActivityTab: React.FC<ProjectActivityTabProps> = ({
  projectId,
}) => {
  const [logs, setLogs] = useState<ActivityLogItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [actionFilter, setActionFilter] = useState<ActivityAction | undefined>(
    undefined,
  );
  const [entityFilter, setEntityFilter] = useState<
    ActivityEntityType | undefined
  >(undefined);

  const fetchLogs = useCallback(
    async (targetPage = 1) => {
      setLoading(true);
      try {
        const res = await activityLogService.getProjectActivityLogs(projectId, {
          page: targetPage,
          limit: PAGE_SIZE,
          action: actionFilter,
          entityType: entityFilter,
        });

        if (res.success && res.data) {
          setLogs(res.data.items);
          setTotal(res.data.total);
          setPage(res.data.page);
        }
      } catch {
        // Im lặng khi tải thất bại
      } finally {
        setLoading(false);
      }
    },
    [projectId, actionFilter, entityFilter],
  );

  useEffect(() => {
    fetchLogs(1);
  }, [fetchLogs]);

  const handlePageChange = (newPage: number) => {
    fetchLogs(newPage);
  };

  const timelineItems = logs.map((log) => {
    const actionConfig = actionTagConfig[log.action] || {
      color: 'default',
      label: log.action,
      icon: null,
    };
    const entityLabel = entityTypeLabel[log.entityType] || log.entityType;

    return {
      dot: actionConfig.icon,
      color: actionConfig.color === 'processing' ? 'blue' : actionConfig.color === 'success' ? 'green' : actionConfig.color === 'error' ? 'red' : 'gray',
      children: (
        <div style={{ paddingBottom: 16 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 8,
              marginBottom: 6,
            }}
          >
            <Space size={8} align="center">
              <UserAvatar
                fullName={log.user?.fullName || 'Người dùng'}
                avatarUrl={log.user?.avatarUrl}
                role={log.user?.role as UserRole | undefined}
                size={24}
              />
              <Text strong style={{ fontSize: 13, color: '#0f172a' }}>
                {log.user?.fullName || 'Hệ thống'}
              </Text>
              <Tag color={actionConfig.color} style={{ margin: 0 }}>
                {actionConfig.label}
              </Tag>
              <Tag style={{ margin: 0, backgroundColor: '#f1f5f9', borderColor: '#e2e8f0', color: '#475569' }}>
                {entityLabel}
              </Tag>
            </Space>

            <Text type="secondary" style={{ fontSize: 12 }}>
              {new Date(log.createdAt).toLocaleString('vi-VN', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })}
            </Text>
          </div>

          {log.details && (
            <div
              style={{
                background: '#f8fafc',
                padding: '8px 12px',
                borderRadius: 6,
                border: '1px solid #f1f5f9',
                fontSize: 13,
                color: '#334155',
                lineHeight: 1.5,
              }}
            >
              {log.details}
            </div>
          )}
        </div>
      ),
    };
  });

  return (
    <div style={{ marginTop: 8 }}>
      {/* Header & Filter Bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 20,
        }}
      >
        <div>
          <Text strong style={{ fontSize: 15, color: '#0f172a', display: 'block' }}>
            Nhật Ký Kiểm Toán Hoạt Động (Audit Trail)
          </Text>
          <Text type="secondary" style={{ fontSize: 13 }}>
            Lưu vết tự động toàn bộ thay đổi đối với công việc, tài liệu, thành viên, lộ trình và cột mốc.
          </Text>
        </div>

        <Space size={10} wrap>
          <Select
            placeholder="Lọc theo hành động"
            allowClear
            value={actionFilter}
            onChange={(val) => setActionFilter(val)}
            style={{ width: 160 }}
          >
            <Select.Option value={ActivityAction.CREATE}>Khởi tạo</Select.Option>
            <Select.Option value={ActivityAction.UPDATE}>Cập nhật</Select.Option>
            <Select.Option value={ActivityAction.STATUS_CHANGE}>Đổi trạng thái</Select.Option>
            <Select.Option value={ActivityAction.DELETE}>Xóa</Select.Option>
            <Select.Option value={ActivityAction.APPROVE}>Phê duyệt</Select.Option>
            <Select.Option value={ActivityAction.REJECT}>Từ chối</Select.Option>
          </Select>

          <Select
            placeholder="Lọc theo loại thực thể"
            allowClear
            value={entityFilter}
            onChange={(val) => setEntityFilter(val)}
            style={{ width: 170 }}
          >
            <Select.Option value={ActivityEntityType.TASK}>Công việc</Select.Option>
            <Select.Option value={ActivityEntityType.FILE}>Tài liệu</Select.Option>
            <Select.Option value={ActivityEntityType.MEMBER}>Thành viên</Select.Option>
            <Select.Option value={ActivityEntityType.ROADMAP}>Lộ trình</Select.Option>
            <Select.Option value={ActivityEntityType.MILESTONE}>Cột mốc</Select.Option>
            <Select.Option value={ActivityEntityType.EXTENSION}>Gia hạn deadline</Select.Option>
            <Select.Option value={ActivityEntityType.COMMENT}>Bình luận</Select.Option>
          </Select>
        </Space>
      </div>

      {/* Timeline View */}
      {loading ? (
        <div style={{ padding: '48px 0', textAlign: 'center' }}>
          <Spin />
        </div>
      ) : logs.length === 0 ? (
        <Card bordered={false} style={{ background: '#f8fafc', borderRadius: 8, textAlign: 'center' }}>
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="Chưa có nhật ký hoạt động nào được ghi nhận cho dự án này"
          />
        </Card>
      ) : (
        <div style={{ background: '#ffffff', borderRadius: 8, padding: '20px 24px', border: '1px solid #e2e8f0' }}>
          <Timeline items={timelineItems} />

          {total > PAGE_SIZE && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
              <Pagination
                current={page}
                pageSize={PAGE_SIZE}
                total={total}
                onChange={handlePageChange}
                showTotal={(totalItems) => `Tổng cộng ${totalItems} hoạt động`}
                showSizeChanger={false}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
