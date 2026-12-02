import { ApiProperty } from '@nestjs/swagger';

export class ReportSummaryDto {
  @ApiProperty({ description: 'Tổng số dự án' })
  totalProjects: number;

  @ApiProperty({ description: 'Số dự án đang hoạt động' })
  activeProjects: number;

  @ApiProperty({ description: 'Số dự án đã hoàn thành' })
  completedProjects: number;

  @ApiProperty({ description: 'Số dự án đang lập kế hoạch' })
  planningProjects: number;

  @ApiProperty({ description: 'Tổng số công việc' })
  totalTasks: number;

  @ApiProperty({ description: 'Số công việc đã hoàn thành' })
  completedTasks: number;

  @ApiProperty({ description: 'Số công việc đang thực hiện' })
  inProgressTasks: number;

  @ApiProperty({ description: 'Số công việc cần làm' })
  todoTasks: number;

  @ApiProperty({ description: 'Số công việc quá hạn' })
  overdueTasks: number;

  @ApiProperty({ description: 'Tỷ lệ hoàn thành công việc (%)' })
  completionRate: number;

  @ApiProperty({ description: 'Tỷ lệ hoàn thành đúng hạn (%)' })
  onTimeRate: number;
}

export class DonutStatusItemDto {
  @ApiProperty({ description: 'Tên hiển thị' })
  name: string;

  @ApiProperty({ description: 'Mã định danh trạng thái' })
  key: string;

  @ApiProperty({ description: 'Số lượng' })
  value: number;

  @ApiProperty({ description: 'Tỷ lệ phần trăm (%)' })
  percent: number;

  @ApiProperty({ description: 'Mã màu hiển thị' })
  color: string;
}

export class TaskDistributionDto {
  @ApiProperty({ description: 'Phân bố theo trạng thái' })
  byStatus: {
    TODO: number;
    IN_PROGRESS: number;
    DONE: number;
  };

  @ApiProperty({ description: 'Phân bố 4 nhóm cho biểu đồ Donut' })
  donutData: DonutStatusItemDto[];

  @ApiProperty({ description: 'Phân bố theo mức độ ưu tiên' })
  byPriority: {
    LOW: number;
    MEDIUM: number;
    HIGH: number;
    URGENT: number;
  };

  @ApiProperty({ description: 'Danh sách công việc trễ hạn' })
  overdueTasksList: Array<{
    id: number;
    title: string;
    projectId: number;
    projectName: string;
    dueDate?: string;
    priority: string;
    status: string;
    assigneeName?: string;
    assigneeAvatar?: string;
  }>;
}

export class CompletionTrendItemDto {
  @ApiProperty({ description: 'Mốc thời gian (DD/MM hoặc YYYY-MM-DD)' })
  date: string;

  @ApiProperty({ description: 'Số công việc hoàn thành' })
  completedTasks: number;

  @ApiProperty({ description: 'Nhãn chi tiết', required: false })
  label?: string;
}

export class MemberPerformanceItemDto {
  @ApiProperty({ description: 'ID người dùng' })
  userId: number;

  @ApiProperty({ description: 'Họ và tên' })
  fullName: string;

  @ApiProperty({ description: 'Email' })
  email: string;

  @ApiProperty({ description: 'URL avatar', required: false })
  avatarUrl?: string;

  @ApiProperty({ description: 'Phòng ban', required: false })
  department?: string;

  @ApiProperty({ description: 'Chức danh', required: false })
  position?: string;

  @ApiProperty({ description: 'Tổng số việc được giao' })
  totalTasks: number;

  @ApiProperty({ description: 'Số việc đã hoàn thành' })
  completedTasks: number;

  @ApiProperty({ description: 'Số việc đang thực hiện' })
  inProgressTasks: number;

  @ApiProperty({ description: 'Số việc cần làm / chưa bắt đầu' })
  todoTasks: number;

  @ApiProperty({ description: 'Số việc quá hạn' })
  overdueTasks: number;

  @ApiProperty({ description: 'Tỷ lệ hoàn thành (%)' })
  completionRate: number;

  @ApiProperty({
    description: 'Xếp loại hiệu suất / tiến độ (EXCELLENT, GOOD, NEEDS_ATTENTION, OVERDUE_RISK, OVERLOADED, NOT_STARTED)',
    required: false,
  })
  performanceRating?: string;

  @ApiProperty({
    description: 'Nhận xét tiến độ chi tiết của nhân sự',
    required: false,
  })
  progressRemark?: string;

  @ApiProperty({
    description: 'ID dự án liên kết nếu lọc theo dự án',
    required: false,
  })
  projectId?: number;
}

export class ProjectManagerInfoDto {
  @ApiProperty({ description: 'ID người quản lý' })
  id: number;

  @ApiProperty({ description: 'Họ và tên' })
  fullName: string;

  @ApiProperty({ description: 'Email' })
  email: string;

  @ApiProperty({ description: 'URL avatar', required: false })
  avatarUrl?: string;
}

export class ProjectProgressItemDto {
  @ApiProperty({ description: 'ID dự án' })
  id: number;

  @ApiProperty({ description: 'Tên dự án' })
  name: string;

  @ApiProperty({ description: 'Trạng thái dự án' })
  status: string;

  @ApiProperty({ description: 'Ngày bắt đầu', required: false })
  startDate?: string;

  @ApiProperty({ description: 'Hạn hoàn thành', required: false })
  dueDate?: string;

  @ApiProperty({ description: 'Tổng số task' })
  totalTasks: number;

  @ApiProperty({ description: 'Số task đã hoàn thành' })
  completedTasks: number;

  @ApiProperty({ description: 'Số task đang thực hiện' })
  inProgressTasks: number;

  @ApiProperty({ description: 'Tiến độ hoàn thành (%)' })
  progress: number;

  @ApiProperty({ description: 'Số task quá hạn' })
  overdueTasks: number;

  @ApiProperty({ description: 'Thông tin người quản lý dự án', required: false })
  manager?: ProjectManagerInfoDto;
}
