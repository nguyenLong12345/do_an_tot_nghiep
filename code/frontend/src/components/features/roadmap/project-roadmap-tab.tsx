import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Card,
  Row,
  Col,
  Space,
  Typography,
  Button,
  Tag,
  Progress,
  Popconfirm,
  Tooltip,
  Empty,
  Skeleton,
  Segmented,
  Table,
  message,
  Select,
  Input,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  CalendarOutlined,
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  ClockCircleOutlined,
  FlagOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { roadmapService } from '../../../services/roadmap.service';
import { milestoneService } from '../../../services/milestone.service';
import {
  MilestoneStatus,
  type Roadmap,
  type Milestone,
} from '../../../types/roadmap';
import { useAuth } from '../../../hooks/use-auth';
import { UserRole } from '../../../types/auth';
import { type ProjectMember } from '../../../types/project';
import { MilestoneStatusTag } from './milestone-status-tag';
import { RoadmapFormModal } from './roadmap-form-modal';
import { MilestoneFormModal } from './milestone-form-modal';

const { Title, Text, Paragraph } = Typography;

interface ProjectRoadmapTabProps {
  projectId: number;
  projectManagerId: number;
  members: ProjectMember[];
}

export const ProjectRoadmapTab: React.FC<ProjectRoadmapTabProps> = ({
  projectId,
  projectManagerId,
}) => {
  const { user, role } = useAuth();
  const [roadmaps, setRoadmaps] = useState<Roadmap[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [loading, setLoading] = useState(true);

  // View state: 'timeline' | 'milestones'
  const [viewMode, setViewMode] = useState<'timeline' | 'milestones'>('timeline');

  // Filter state
  const [statusFilter, setStatusFilter] = useState<MilestoneStatus | undefined>(undefined);
  const [search, setSearch] = useState('');

  // Modals state
  const [isRoadmapModalOpen, setIsRoadmapModalOpen] = useState(false);
  const [selectedRoadmap, setSelectedRoadmap] = useState<Roadmap | null>(null);

  const [isMilestoneModalOpen, setIsMilestoneModalOpen] = useState(false);
  const [selectedMilestone, setSelectedMilestone] = useState<Milestone | null>(null);
  const [defaultRoadmapIdForMilestone, setDefaultRoadmapIdForMilestone] = useState<number | undefined>(undefined);

  const isManagerOrAdmin = role === UserRole.ADMIN || projectManagerId === user?.id;

  const fetchData = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const [roadmapsRes, milestonesRes] = await Promise.all([
        roadmapService.getProjectRoadmaps(projectId),
        milestoneService.getProjectMilestones(projectId),
      ]);
      setRoadmaps(roadmapsRes.data);
      setMilestones(milestonesRes.data);
    } catch (err: unknown) {
      const errorMsg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Không thể tải dữ liệu lộ trình và cột mốc';
      message.error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Thống kê tổng hợp
  const totalPhases = roadmaps.length;
  const totalMilestones = milestones.length;
  const completedMilestones = milestones.filter(
    (m) => m.status === MilestoneStatus.COMPLETED,
  ).length;
  const inProgressMilestones = milestones.filter(
    (m) => m.status === MilestoneStatus.IN_PROGRESS,
  ).length;

  // Lọc cột mốc theo bộ lọc
  const filteredMilestones = useMemo(() => {
    return milestones.filter((m) => {
      if (statusFilter && m.status !== statusFilter) return false;
      if (search.trim()) {
        const query = search.trim().toLowerCase();
        const matchTitle = m.title.toLowerCase().includes(query);
        const matchDesc = m.description?.toLowerCase().includes(query) ?? false;
        if (!matchTitle && !matchDesc) return false;
      }
      return true;
    });
  }, [milestones, statusFilter, search]);

  // Handlers Roadmap
  const handleOpenCreateRoadmap = () => {
    setSelectedRoadmap(null);
    setIsRoadmapModalOpen(true);
  };

  const handleOpenEditRoadmap = (roadmap: Roadmap) => {
    setSelectedRoadmap(roadmap);
    setIsRoadmapModalOpen(true);
  };

  const handleDeleteRoadmap = async (roadmapId: number) => {
    try {
      await roadmapService.deleteRoadmap(roadmapId);
      message.success('Đã xóa giai đoạn lộ trình thành công');
      fetchData();
    } catch (err: unknown) {
      const errorMsg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Không thể xóa giai đoạn lộ trình';
      message.error(errorMsg);
    }
  };

  // Handlers Milestone
  const handleOpenCreateMilestone = (roadmapId?: number) => {
    setSelectedMilestone(null);
    setDefaultRoadmapIdForMilestone(roadmapId);
    setIsMilestoneModalOpen(true);
  };

  const handleOpenEditMilestone = (milestone: Milestone) => {
    setSelectedMilestone(milestone);
    setDefaultRoadmapIdForMilestone(milestone.roadmapId);
    setIsMilestoneModalOpen(true);
  };

  const handleDeleteMilestone = async (milestoneId: number) => {
    try {
      await milestoneService.deleteMilestone(milestoneId);
      message.success('Đã xóa cột mốc bàn giao thành công');
      fetchData();
    } catch (err: unknown) {
      const errorMsg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Không thể xóa cột mốc';
      message.error(errorMsg);
    }
  };

  // Columns for Milestones Table View
  const milestoneColumns: ColumnsType<Milestone> = [
    {
      title: 'Tiêu Đề Cột Mốc',
      key: 'title',
      render: (_, record: Milestone) => (
        <div>
          <Text strong style={{ fontSize: 14, color: '#0f172a' }}>
            {record.title}
          </Text>
          {record.description && (
            <Paragraph
              type="secondary"
              ellipsis={{ rows: 2 }}
              style={{ margin: '4px 0 0 0', fontSize: 13 }}
            >
              {record.description}
            </Paragraph>
          )}
        </div>
      ),
    },
    {
      title: 'Giai Đoạn Lộ Trình',
      key: 'roadmap',
      width: 220,
      render: (_, record: Milestone) => {
        const matchedRoadmap = roadmaps.find((r) => r.id === record.roadmapId);
        return matchedRoadmap ? (
          <Tag color="cyan" style={{ borderRadius: 4, fontWeight: 500 }}>
            {matchedRoadmap.title}
          </Tag>
        ) : (
          <Text type="secondary" style={{ fontSize: 13 }}>
            Cột mốc độc lập
          </Text>
        );
      },
    },
    {
      title: 'Hạn Bàn Giao',
      dataIndex: 'dueDate',
      key: 'dueDate',
      width: 150,
      render: (dueDate: string, record: Milestone) => {
        const isOverdue =
          dayjs(dueDate).isBefore(dayjs(), 'day') &&
          record.status !== MilestoneStatus.COMPLETED;
        return (
          <Space size={6}>
            <CalendarOutlined
              style={{ color: isOverdue ? '#ef4444' : '#64748b' }}
            />
            <Text
              style={{
                color: isOverdue ? '#ef4444' : '#0f172a',
                fontWeight: isOverdue ? 600 : 400,
              }}
            >
              {dayjs(dueDate).format('DD/MM/YYYY')}
            </Text>
          </Space>
        );
      },
    },
    {
      title: 'Trạng Thái',
      dataIndex: 'status',
      key: 'status',
      width: 140,
      render: (status: MilestoneStatus) => <MilestoneStatusTag status={status} />,
    },
    {
      title: 'Tiến Độ Công Việc',
      key: 'progress',
      width: 220,
      render: (_, record: Milestone) => {
        const total = record.totalTasks || 0;
        const done = record.doneTasks || 0;
        const percent = record.progressPercentage || 0;
        return (
          <div style={{ width: 190 }}>
            <Progress
              percent={percent}
              size="small"
              status={percent === 100 ? 'success' : 'active'}
            />
            <Text type="secondary" style={{ fontSize: 11 }}>
              {total > 0
                ? `${done}/${total} công việc đã hoàn thành`
                : 'Chưa có công việc nào gắn mốc'}
            </Text>
          </div>
        );
      },
    },
    {
      title: 'Thao Tác',
      key: 'actions',
      width: 110,
      align: 'right',
      render: (_, record: Milestone) => {
        if (!isManagerOrAdmin) return null;
        return (
          <Space size={4}>
            <Tooltip title="Chỉnh sửa cột mốc">
              <Button
                type="text"
                size="small"
                icon={<EditOutlined />}
                onClick={() => handleOpenEditMilestone(record)}
              />
            </Tooltip>
            <Tooltip title="Xóa cột mốc">
              <Popconfirm
                title="Xác nhận xóa cột mốc"
                description="Bạn có chắc chắn muốn xóa cột mốc bàn giao này?"
                onConfirm={() => handleDeleteMilestone(record.id)}
                okText="Xóa"
                cancelText="Hủy"
                okButtonProps={{ danger: true }}
              >
                <Button
                  type="text"
                  danger
                  size="small"
                  icon={<DeleteOutlined />}
                />
              </Popconfirm>
            </Tooltip>
          </Space>
        );
      },
    },
  ];

  if (loading) {
    return <Skeleton active paragraph={{ rows: 8 }} />;
  }

  return (
    <div style={{ marginTop: 8 }}>
      {/* Metrics Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        <Col xs={12} sm={6}>
          <div
            style={{
              padding: '14px 18px',
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 8,
            }}
          >
            <Text type="secondary" style={{ fontSize: 12 }}>
              GIAI ĐOẠN LỘ TRÌNH
            </Text>
            <div style={{ marginTop: 4 }}>
              <Title level={4} style={{ margin: 0, color: '#0f172a' }}>
                {totalPhases} <span style={{ fontSize: 13, fontWeight: 400, color: '#64748b' }}>giai đoạn</span>
              </Title>
            </div>
          </div>
        </Col>

        <Col xs={12} sm={6}>
          <div
            style={{
              padding: '14px 18px',
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 8,
            }}
          >
            <Text type="secondary" style={{ fontSize: 12 }}>
              TỔNG SỐ CỘT MỐC
            </Text>
            <div style={{ marginTop: 4 }}>
              <Title level={4} style={{ margin: 0, color: '#0f172a' }}>
                {totalMilestones} <span style={{ fontSize: 13, fontWeight: 400, color: '#64748b' }}>mốc bàn giao</span>
              </Title>
            </div>
          </div>
        </Col>

        <Col xs={12} sm={6}>
          <div
            style={{
              padding: '14px 18px',
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 8,
            }}
          >
            <Text type="secondary" style={{ fontSize: 12 }}>
              ĐÃ HOÀN THÀNH
            </Text>
            <div style={{ marginTop: 4 }}>
              <Title level={4} style={{ margin: 0, color: '#16a34a' }}>
                {completedMilestones}{' '}
                <span style={{ fontSize: 13, fontWeight: 400, color: '#64748b' }}>
                  ({totalMilestones > 0 ? Math.round((completedMilestones / totalMilestones) * 100) : 0}%)
                </span>
              </Title>
            </div>
          </div>
        </Col>

        <Col xs={12} sm={6}>
          <div
            style={{
              padding: '14px 18px',
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 8,
            }}
          >
            <Text type="secondary" style={{ fontSize: 12 }}>
              ĐANG THỰC HIỆN
            </Text>
            <div style={{ marginTop: 4 }}>
              <Title level={4} style={{ margin: 0, color: '#2563eb' }}>
                {inProgressMilestones}{' '}
                <span style={{ fontSize: 13, fontWeight: 400, color: '#64748b' }}>mốc đang chạy</span>
              </Title>
            </div>
          </div>
        </Col>
      </Row>

      {/* Toolbar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 16,
        }}
      >
        <Space size={12} wrap>
          <Segmented
            value={viewMode}
            onChange={(val) => setViewMode(val as 'timeline' | 'milestones')}
            options={[
              { label: 'Lộ Trình Giai Đoạn (Timeline)', value: 'timeline' },
              { label: 'Danh Sách Cột Mốc (Milestones)', value: 'milestones' },
            ]}
          />

          {viewMode === 'milestones' && (
            <>
              <Input
                placeholder="Tìm kiếm cột mốc..."
                prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
                allowClear
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ width: 220 }}
              />

              <Select
                placeholder="Lọc trạng thái"
                allowClear
                value={statusFilter}
                onChange={setStatusFilter}
                style={{ width: 160 }}
              >
                <Select.Option value={MilestoneStatus.PENDING}>Chưa bắt đầu</Select.Option>
                <Select.Option value={MilestoneStatus.IN_PROGRESS}>Đang thực hiện</Select.Option>
                <Select.Option value={MilestoneStatus.COMPLETED}>Đã hoàn thành</Select.Option>
              </Select>
            </>
          )}
        </Space>

        {isManagerOrAdmin && (
          <Space size={10}>
            <Button
              icon={<FlagOutlined />}
              onClick={() => handleOpenCreateMilestone()}
            >
              Thêm Cột Mốc
            </Button>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={handleOpenCreateRoadmap}
            >
              Thêm Giai Đoạn Lộ Trình
            </Button>
          </Space>
        )}
      </div>

      {/* View 1: Timeline / Phase View */}
      {viewMode === 'timeline' && (
        <div>
          {roadmaps.length === 0 ? (
            <div style={{ padding: '40px 0', textAlign: 'center' }}>
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="Dự án chưa thiết lập giai đoạn lộ trình nào"
              >
                {isManagerOrAdmin && (
                  <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={handleOpenCreateRoadmap}
                  >
                    Tạo Giai Đoạn Đầu Tiên
                  </Button>
                )}
              </Empty>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {roadmaps.map((roadmap, idx) => {
                const phaseMilestones = milestones.filter(
                  (m) => m.roadmapId === roadmap.id,
                );
                const phaseTotalTasks = phaseMilestones.reduce(
                  (acc, m) => acc + (m.totalTasks || 0),
                  0,
                );
                const phaseDoneTasks = phaseMilestones.reduce(
                  (acc, m) => acc + (m.doneTasks || 0),
                  0,
                );
                const phasePercent =
                  phaseTotalTasks > 0
                    ? Math.round((phaseDoneTasks / phaseTotalTasks) * 100)
                    : 0;

                return (
                  <Card
                    key={roadmap.id}
                    bordered={false}
                    style={{
                      borderRadius: 8,
                      border: '1px solid #e2e8f0',
                      background: '#ffffff',
                    }}
                    styles={{ body: { padding: '20px' } }}
                  >
                    {/* Phase Header */}
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        flexWrap: 'wrap',
                        gap: 12,
                        marginBottom: 12,
                      }}
                    >
                      <Space direction="vertical" size={4}>
                        <Space align="center" size={10}>
                          <Tag color="blue" style={{ borderRadius: 12, fontWeight: 600 }}>
                            Giai đoạn {idx + 1}
                          </Tag>
                          <Title level={5} style={{ margin: 0, color: '#0f172a' }}>
                            {roadmap.title}
                          </Title>
                        </Space>

                        {roadmap.description && (
                          <Text type="secondary" style={{ fontSize: 13 }}>
                            {roadmap.description}
                          </Text>
                        )}
                      </Space>

                      <Space align="center" size={12}>
                        {(roadmap.startDate || roadmap.endDate) && (
                          <div
                            style={{
                              fontSize: 12,
                              color: '#64748b',
                              background: '#f1f5f9',
                              padding: '4px 10px',
                              borderRadius: 6,
                            }}
                          >
                            <CalendarOutlined style={{ marginRight: 6 }} />
                            {roadmap.startDate
                              ? dayjs(roadmap.startDate).format('DD/MM/YYYY')
                              : '---'}
                            {' → '}
                            {roadmap.endDate
                              ? dayjs(roadmap.endDate).format('DD/MM/YYYY')
                              : '---'}
                          </div>
                        )}

                        {isManagerOrAdmin && (
                          <Space size={4}>
                            <Button
                              type="text"
                              size="small"
                              icon={<PlusOutlined />}
                              onClick={() => handleOpenCreateMilestone(roadmap.id)}
                            >
                              Thêm mốc
                            </Button>
                            <Button
                              type="text"
                              size="small"
                              icon={<EditOutlined />}
                              onClick={() => handleOpenEditRoadmap(roadmap)}
                            />
                            <Popconfirm
                              title="Xác nhận xóa giai đoạn"
                              description="Bạn có chắc muốn xóa giai đoạn lộ trình này?"
                              onConfirm={() => handleDeleteRoadmap(roadmap.id)}
                              okText="Xóa"
                              cancelText="Hủy"
                              okButtonProps={{ danger: true }}
                            >
                              <Button
                                type="text"
                                danger
                                size="small"
                                icon={<DeleteOutlined />}
                              />
                            </Popconfirm>
                          </Space>
                        )}
                      </Space>
                    </div>

                    {/* Phase Task Progress */}
                    <div
                      style={{
                        background: '#f8fafc',
                        padding: '12px 16px',
                        borderRadius: 6,
                        marginBottom: 16,
                        border: '1px solid #f1f5f9',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          marginBottom: 6,
                        }}
                      >
                        <Text strong style={{ fontSize: 12, color: '#475569' }}>
                          Tiến Độ Giai Đoạn (Dựa trên công việc đã hoàn thành)
                        </Text>
                        <Text style={{ fontSize: 12, color: '#64748b' }}>
                          {phaseDoneTasks}/{phaseTotalTasks} công việc ({phasePercent}%)
                        </Text>
                      </div>
                      <Progress
                        percent={phasePercent}
                        status={phasePercent === 100 ? 'success' : 'active'}
                      />
                    </div>

                    {/* Milestones inside Phase */}
                    <div>
                      <Text
                        strong
                        style={{
                          fontSize: 13,
                          color: '#334155',
                          display: 'block',
                          marginBottom: 10,
                        }}
                      >
                        Các cột mốc bàn giao trong giai đoạn ({phaseMilestones.length}):
                      </Text>

                      {phaseMilestones.length === 0 ? (
                        <div
                          style={{
                            padding: '16px',
                            background: '#fafafa',
                            borderRadius: 6,
                            textAlign: 'center',
                            border: '1px dashed #e2e8f0',
                          }}
                        >
                          <Text type="secondary" style={{ fontSize: 13 }}>
                            Chưa có cột mốc nào trong giai đoạn này.
                          </Text>
                          {isManagerOrAdmin && (
                            <div style={{ marginTop: 6 }}>
                              <Button
                                type="link"
                                size="small"
                                onClick={() => handleOpenCreateMilestone(roadmap.id)}
                              >
                                + Thêm cột mốc đầu tiên
                              </Button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <Row gutter={[12, 12]}>
                          {phaseMilestones.map((m) => (
                            <Col xs={24} md={12} key={m.id}>
                              <div
                                style={{
                                  padding: '14px 16px',
                                  borderRadius: 6,
                                  border: '1px solid #e2e8f0',
                                  background: '#ffffff',
                                  height: '100%',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  justifyContent: 'space-between',
                                }}
                              >
                                <div>
                                  <div
                                    style={{
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      alignItems: 'flex-start',
                                      gap: 8,
                                    }}
                                  >
                                    <Text strong style={{ fontSize: 14, color: '#0f172a' }}>
                                      {m.title}
                                    </Text>
                                    <MilestoneStatusTag status={m.status} />
                                  </div>

                                  {m.description && (
                                    <Paragraph
                                      type="secondary"
                                      ellipsis={{ rows: 2 }}
                                      style={{ fontSize: 12, margin: '6px 0 10px 0' }}
                                    >
                                      {m.description}
                                    </Paragraph>
                                  )}
                                </div>

                                <div style={{ marginTop: 10 }}>
                                  <div
                                    style={{
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      alignItems: 'center',
                                      fontSize: 12,
                                      marginBottom: 4,
                                    }}
                                  >
                                    <Space size={4}>
                                      <ClockCircleOutlined style={{ color: '#64748b' }} />
                                      <Text type="secondary">
                                        Hạn: {dayjs(m.dueDate).format('DD/MM/YYYY')}
                                      </Text>
                                    </Space>

                                    <Text type="secondary">
                                      {m.doneTasks || 0}/{m.totalTasks || 0} việc
                                    </Text>
                                  </div>

                                  <Progress
                                    percent={m.progressPercentage || 0}
                                    size="small"
                                    status={m.progressPercentage === 100 ? 'success' : 'active'}
                                  />

                                  {isManagerOrAdmin && (
                                    <div
                                      style={{
                                        display: 'flex',
                                        justifyContent: 'flex-end',
                                        gap: 8,
                                        marginTop: 8,
                                        borderTop: '1px solid #f1f5f9',
                                        paddingTop: 6,
                                      }}
                                    >
                                      <Button
                                        type="text"
                                        size="small"
                                        icon={<EditOutlined />}
                                        onClick={() => handleOpenEditMilestone(m)}
                                      >
                                        Sửa
                                      </Button>
                                      <Popconfirm
                                        title="Xác nhận xóa cột mốc"
                                        description="Bạn có chắc muốn xóa cột mốc này?"
                                        onConfirm={() => handleDeleteMilestone(m.id)}
                                        okText="Xóa"
                                        cancelText="Hủy"
                                        okButtonProps={{ danger: true }}
                                      >
                                        <Button
                                          type="text"
                                          danger
                                          size="small"
                                          icon={<DeleteOutlined />}
                                        >
                                          Xóa
                                        </Button>
                                      </Popconfirm>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </Col>
                          ))}
                        </Row>
                      )}
                    </div>
                  </Card>
                );
              })}

              {/* Unassigned Milestones Section */}
              {milestones.some((m) => !m.roadmapId) && (
                <Card
                  bordered={false}
                  style={{
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    background: '#ffffff',
                  }}
                  styles={{ body: { padding: '20px' } }}
                >
                  <Title level={5} style={{ margin: '0 0 12px 0', color: '#0f172a' }}>
                    Các Cột Mốc Độc Lập (Chưa phân giai đoạn)
                  </Title>
                  <Row gutter={[12, 12]}>
                    {milestones
                      .filter((m) => !m.roadmapId)
                      .map((m) => (
                        <Col xs={24} md={12} key={m.id}>
                          <div
                            style={{
                              padding: '14px 16px',
                              borderRadius: 6,
                              border: '1px solid #e2e8f0',
                              background: '#ffffff',
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'flex-start',
                                gap: 8,
                              }}
                            >
                              <Text strong style={{ fontSize: 14 }}>
                                {m.title}
                              </Text>
                              <MilestoneStatusTag status={m.status} />
                            </div>

                            <div style={{ marginTop: 10 }}>
                              <Space size={4} style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>
                                <ClockCircleOutlined style={{ color: '#64748b' }} />
                                <Text type="secondary">Hạn: {dayjs(m.dueDate).format('DD/MM/YYYY')}</Text>
                              </Space>

                              <Progress
                                percent={m.progressPercentage || 0}
                                size="small"
                                status={m.progressPercentage === 100 ? 'success' : 'active'}
                              />
                            </div>

                            {isManagerOrAdmin && (
                              <div
                                style={{
                                  display: 'flex',
                                  justifyContent: 'flex-end',
                                  gap: 8,
                                  marginTop: 8,
                                  borderTop: '1px solid #f1f5f9',
                                  paddingTop: 6,
                                }}
                              >
                                <Button
                                  type="text"
                                  size="small"
                                  icon={<EditOutlined />}
                                  onClick={() => handleOpenEditMilestone(m)}
                                >
                                  Sửa
                                </Button>
                                <Popconfirm
                                  title="Xác nhận xóa cột mốc"
                                  description="Bạn có chắc muốn xóa cột mốc này?"
                                  onConfirm={() => handleDeleteMilestone(m.id)}
                                  okText="Xóa"
                                  cancelText="Hủy"
                                  okButtonProps={{ danger: true }}
                                >
                                  <Button
                                    type="text"
                                    danger
                                    size="small"
                                    icon={<DeleteOutlined />}
                                  >
                                    Xóa
                                  </Button>
                                </Popconfirm>
                              </div>
                            )}
                          </div>
                        </Col>
                      ))}
                  </Row>
                </Card>
              )}
            </div>
          )}
        </div>
      )}

      {/* View 2: Milestones List / Table View */}
      {viewMode === 'milestones' && (
        <Table
          columns={milestoneColumns}
          dataSource={filteredMilestones}
          rowKey="id"
          pagination={
            filteredMilestones.length > 10
              ? { pageSize: 10, showSizeChanger: false }
              : false
          }
          scroll={{ x: 850 }}
        />
      )}

      {/* Modals */}
      <RoadmapFormModal
        open={isRoadmapModalOpen}
        onCancel={() => setIsRoadmapModalOpen(false)}
        onSuccess={() => {
          setIsRoadmapModalOpen(false);
          fetchData();
        }}
        projectId={projectId}
        initialData={selectedRoadmap}
      />

      <MilestoneFormModal
        open={isMilestoneModalOpen}
        onCancel={() => setIsMilestoneModalOpen(false)}
        onSuccess={() => {
          setIsMilestoneModalOpen(false);
          fetchData();
        }}
        projectId={projectId}
        roadmaps={roadmaps}
        initialData={selectedMilestone}
        defaultRoadmapId={defaultRoadmapIdForMilestone}
      />
    </div>
  );
};
