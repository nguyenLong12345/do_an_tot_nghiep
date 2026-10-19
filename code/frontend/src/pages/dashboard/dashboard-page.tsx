import React from 'react';
import {
  Row,
  Col,
  Card,
  Typography,
  Progress,
  Tag,
  Button,
  Timeline,
  Space,
  Table,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  ProjectOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  AlertOutlined,
  ArrowRightOutlined,
  CalendarOutlined,
  FireOutlined,
  FileTextOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/use-auth';
import { PageHeader } from '../../components/common/page-header';

const { Text } = Typography;

interface ProjectSummaryItem {
  key: string;
  name: string;
  code: string;
  progress: number;
  status: string;
  statusColor: string;
  dueDate: string;
}

interface PriorityTaskItem {
  id: string;
  title: string;
  projectName: string;
  priority: 'URGENT' | 'HIGH' | 'MEDIUM';
  dueDate: string;
  daysLeft: string;
  isOverdue?: boolean;
}

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Dữ liệu mẫu dự án phục vụ trình diễn tổng quan
  const projectSummaries: ProjectSummaryItem[] = [
    {
      key: '1',
      name: 'Hệ thống Quản trị Doanh nghiệp ERP',
      code: 'PRJ-ERP-01',
      progress: 75,
      status: 'Đang triển khai',
      statusColor: 'processing',
      dueDate: '20/10/2026',
    },
    {
      key: '2',
      name: 'Ứng dụng Di động Mobile App',
      code: 'PRJ-MOB-02',
      progress: 45,
      status: 'Đang triển khai',
      statusColor: 'processing',
      dueDate: '15/11/2026',
    },
    {
      key: '3',
      name: 'Cổng thông tin & Landing Page B2B',
      code: 'PRJ-WEB-03',
      progress: 90,
      status: 'Gần hoàn thành',
      statusColor: 'success',
      dueDate: '10/10/2026',
    },
    {
      key: '4',
      name: 'Nâng cấp Hạ tầng & Microservices',
      code: 'PRJ-INF-04',
      progress: 20,
      status: 'Lập kế hoạch',
      statusColor: 'default',
      dueDate: '05/12/2026',
    },
  ];

  const priorityTasks: PriorityTaskItem[] = [
    {
      id: 'TSK-101',
      title: 'Tối ưu hóa API truy vấn CSDL và Indexes TypeORM',
      projectName: 'PRJ-ERP-01',
      priority: 'URGENT',
      dueDate: '08/10/2026',
      daysLeft: 'Còn 1 ngày',
    },
    {
      id: 'TSK-102',
      title: 'Thiết kế giao diện Kanban kéo thả kéo mượt mà',
      projectName: 'PRJ-MOB-02',
      priority: 'HIGH',
      dueDate: '09/10/2026',
      daysLeft: 'Còn 2 ngày',
    },
    {
      id: 'TSK-103',
      title: 'Tích hợp Gateway Socket.IO thông báo realtime',
      projectName: 'PRJ-WEB-03',
      priority: 'HIGH',
      dueDate: '11/10/2026',
      daysLeft: 'Còn 4 ngày',
    },
    {
      id: 'TSK-104',
      title: 'Kiểm thử bảo mật JWT Guards & Phân quyền RBAC',
      projectName: 'PRJ-ERP-01',
      priority: 'MEDIUM',
      dueDate: '14/10/2026',
      daysLeft: 'Còn 7 ngày',
    },
  ];

  const projectColumns: ColumnsType<ProjectSummaryItem> = [
    {
      title: 'Dự án',
      key: 'name',
      render: (_, record) => (
        <div>
          <Text strong style={{ color: '#0f172a', display: 'block' }}>
            {record.name}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {record.code}
          </Text>
        </div>
      ),
    },
    {
      title: 'Tiến độ',
      dataIndex: 'progress',
      key: 'progress',
      width: 180,
      render: (percent: number) => (
        <Progress
          percent={percent}
          size="small"
          strokeColor={percent >= 80 ? '#10b981' : '#1677ff'}
        />
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      width: 140,
      render: (status: string, record) => (
        <Tag color={record.statusColor}>{status}</Tag>
      ),
    },
    {
      title: 'Hạn chót',
      dataIndex: 'dueDate',
      key: 'dueDate',
      width: 110,
      render: (date: string) => (
        <Text style={{ fontSize: 13, color: '#64748b' }}>{date}</Text>
      ),
    },
  ];

  const priorityColorMap: Record<string, string> = {
    URGENT: '#ef4444',
    HIGH: '#f97316',
    MEDIUM: '#1677ff',
  };

  return (
    <div>
      {/* Header */}
      <PageHeader
        title={`Chào mừng, ${user?.fullName || 'Người dùng'}!`}
        description="Tổng quan tiến độ thực hiện dự án, nhiệm vụ ưu tiên và dòng thời gian hoạt động của doanh nghiệp."
        breadcrumbs={[{ title: 'Trang chủ' }, { title: 'Dashboard' }]}
        extra={
          <Button
            type="primary"
            icon={<ProjectOutlined />}
            onClick={() => navigate('/projects')}
          >
            Xem Dự Án
          </Button>
        }
      />

      {/* 4 KPI Statistic Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card
            style={{
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              boxShadow: 'none',
            }}
            styles={{ body: { padding: '20px' } }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
                  Tổng Dự Án
                </Text>
                <div style={{ fontSize: 26, fontWeight: 700, color: '#0f172a', marginTop: 4 }}>
                  4
                </div>
              </div>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 8,
                  backgroundColor: '#eff6ff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#1677ff',
                  fontSize: 20,
                }}
              >
                <ProjectOutlined />
              </div>
            </div>
            <div style={{ marginTop: 12, fontSize: 12, color: '#16a34a' }}>
              <span>● 3 dự án đang hoạt động tích cực</span>
            </div>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card
            style={{
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              boxShadow: 'none',
            }}
            styles={{ body: { padding: '20px' } }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
                  Đang Thực Hiện
                </Text>
                <div style={{ fontSize: 26, fontWeight: 700, color: '#0f172a', marginTop: 4 }}>
                  18
                </div>
              </div>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 8,
                  backgroundColor: '#fffbeb',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#f59e0b',
                  fontSize: 20,
                }}
              >
                <ClockCircleOutlined />
              </div>
            </div>
            <div style={{ marginTop: 12, fontSize: 12, color: '#64748b' }}>
              <span>Tiến độ ổn định theo kế hoạch</span>
            </div>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card
            style={{
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              boxShadow: 'none',
            }}
            styles={{ body: { padding: '20px' } }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
                  Đã Hoàn Thành
                </Text>
                <div style={{ fontSize: 26, fontWeight: 700, color: '#0f172a', marginTop: 4 }}>
                  42
                </div>
              </div>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 8,
                  backgroundColor: '#f0fdf4',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#16a34a',
                  fontSize: 20,
                }}
              >
                <CheckCircleOutlined />
              </div>
            </div>
            <div style={{ marginTop: 12, fontSize: 12, color: '#16a34a' }}>
              <span>+6 nhiệm vụ trong tuần này</span>
            </div>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card
            style={{
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              boxShadow: 'none',
            }}
            styles={{ body: { padding: '20px' } }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
                  Sắp Đến Hạn
                </Text>
                <div style={{ fontSize: 26, fontWeight: 700, color: '#0f172a', marginTop: 4 }}>
                  4
                </div>
              </div>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 8,
                  backgroundColor: '#fef2f2',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ef4444',
                  fontSize: 20,
                }}
              >
                <AlertOutlined />
              </div>
            </div>
            <div style={{ marginTop: 12, fontSize: 12, color: '#ef4444' }}>
              <span>Cần tập trung giải quyết sớm</span>
            </div>
          </Card>
        </Col>
      </Row>

      {/* Main Grid: Projects Overview + Deadlines & Timeline */}
      <Row gutter={[16, 16]}>
        {/* Left Col: Projects Table + Priority Tasks */}
        <Col xs={24} lg={16}>
          {/* Projects Overview */}
          <Card
            title={
              <Space>
                <ProjectOutlined style={{ color: '#1677ff' }} />
                <span style={{ fontWeight: 600, color: '#0f172a' }}>
                  Tiến Độ Dự Án Trọng Điểm
                </span>
              </Space>
            }
            extra={
              <Button
                type="link"
                size="small"
                onClick={() => navigate('/projects')}
                style={{ padding: 0 }}
              >
                Tất cả dự án <ArrowRightOutlined />
              </Button>
            }
            style={{
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              marginBottom: 16,
              boxShadow: 'none',
            }}
            styles={{ body: { padding: 0 } }}
          >
            <Table
              columns={projectColumns}
              dataSource={projectSummaries}
              pagination={false}
              size="middle"
            />
          </Card>

          {/* Priority Tasks List */}
          <Card
            title={
              <Space>
                <FireOutlined style={{ color: '#f97316' }} />
                <span style={{ fontWeight: 600, color: '#0f172a' }}>
                  Nhiệm Vụ Cần Ưu Tiên Xử Lý
                </span>
              </Space>
            }
            style={{
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              boxShadow: 'none',
            }}
            styles={{ body: { padding: '12px 20px' } }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {priorityTasks.map((task) => (
                <div
                  key={task.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    borderRadius: 6,
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    gap: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 200, flex: 1 }}>
                    <Tag
                      style={{
                        backgroundColor: '#ffffff',
                        borderColor: priorityColorMap[task.priority],
                        color: priorityColorMap[task.priority],
                        fontWeight: 600,
                        fontSize: 11,
                        margin: 0,
                      }}
                    >
                      {task.priority}
                    </Tag>
                    <div>
                      <Text strong style={{ color: '#1e293b', fontSize: 13, display: 'block' }}>
                        {task.title}
                      </Text>
                      <Text type="secondary" style={{ fontSize: 11 }}>
                        Dự án: {task.projectName}
                      </Text>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Tag color="volcano" icon={<CalendarOutlined />}>
                      {task.daysLeft} ({task.dueDate})
                    </Tag>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </Col>

        {/* Right Col: Timeline & System Summary */}
        <Col xs={24} lg={8}>
          {/* Recent Activity Trail */}
          <Card
            title={
              <Space>
                <ClockCircleOutlined style={{ color: '#1677ff' }} />
                <span style={{ fontWeight: 600, color: '#0f172a' }}>
                  Nhật Ký Hoạt Động Gần Đây
                </span>
              </Space>
            }
            style={{
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              marginBottom: 16,
              boxShadow: 'none',
            }}
            styles={{ body: { padding: '20px 20px 10px 20px' } }}
          >
            <Timeline
              items={[
                {
                  color: 'blue',
                  children: (
                    <div>
                      <Text strong style={{ fontSize: 12, color: '#1e293b' }}>
                        Nguyễn Quản Trị (PM)
                      </Text>
                      <div style={{ fontSize: 12, color: '#64748b' }}>
                        Cập nhật tiến độ dự án <strong>ERP Doanh Nghiệp</strong> lên 75%
                      </div>
                      <Text type="secondary" style={{ fontSize: 11 }}>
                        15 phút trước
                      </Text>
                    </div>
                  ),
                },
                {
                  color: 'green',
                  children: (
                    <div>
                      <Text strong style={{ fontSize: 12, color: '#1e293b' }}>
                        Trần Lập Trình (Dev)
                      </Text>
                      <div style={{ fontSize: 12, color: '#64748b' }}>
                        Hoàn thành task <strong>Thiết kế CSDL Sprint 0</strong>
                      </div>
                      <Text type="secondary" style={{ fontSize: 11 }}>
                        1 giờ trước
                      </Text>
                    </div>
                  ),
                },
                {
                  color: 'orange',
                  children: (
                    <div>
                      <Text strong style={{ fontSize: 12, color: '#1e293b' }}>
                        Quản Trị Viên (Admin)
                      </Text>
                      <div style={{ fontSize: 12, color: '#64748b' }}>
                        Phân công vai trò nhân sự mới vào hệ thống
                      </div>
                      <Text type="secondary" style={{ fontSize: 11 }}>
                        3 giờ trước
                      </Text>
                    </div>
                  ),
                },
                {
                  color: 'gray',
                  children: (
                    <div>
                      <Text strong style={{ fontSize: 12, color: '#1e293b' }}>
                        Hệ thống HTQLCV
                      </Text>
                      <div style={{ fontSize: 12, color: '#64748b' }}>
                        Đồng bộ dữ liệu báo cáo hàng tuần tự động
                      </div>
                      <Text type="secondary" style={{ fontSize: 11 }}>
                        Hôm qua
                      </Text>
                    </div>
                  ),
                },
              ]}
            />
          </Card>

          {/* Quick Shortcuts */}
          <Card
            title={
              <Space>
                <FileTextOutlined style={{ color: '#16a34a' }} />
                <span style={{ fontWeight: 600, color: '#0f172a' }}>
                  Lối Tắt Nhanh
                </span>
              </Space>
            }
            style={{
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              boxShadow: 'none',
            }}
            styles={{ body: { padding: '16px 20px' } }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <Button
                block
                style={{ textAlign: 'left', height: 40 }}
                onClick={() => navigate('/projects')}
              >
                📁 Xem Danh Sách Dự Án
              </Button>
              {user?.role === 'ADMIN' && (
                <Button
                  block
                  style={{ textAlign: 'left', height: 40 }}
                  onClick={() => navigate('/users')}
                >
                  👥 Quản Lý Danh Sách Nhân Sự
                </Button>
              )}
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  );
};
