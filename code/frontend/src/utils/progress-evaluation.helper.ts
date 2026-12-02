import dayjs from 'dayjs';
import { TaskStatus, type Task } from '../types/task';
import { MilestoneStatus, type Milestone } from '../types/roadmap';
import i18n from '../i18n';

export interface ProgressRemarkResult {
  type: 'success' | 'info' | 'warning' | 'danger';
  title?: string;
  message: string;
  metrics?: {
    total: number;
    done: number;
    inProgress: number;
    overdue: number;
    rate: number;
  };
}

/**
 * Trả về Tag hiển thị xếp loại hiệu suất thành viên
 */
export const getMemberPerformanceTag = (rating?: string) => {
  const isEn = i18n.language?.startsWith('en');
  switch (rating) {
    case 'EXCELLENT':
      return { label: isEn ? 'Excellent' : 'Xuất sắc', color: 'green' };
    case 'GOOD':
      return { label: isEn ? 'On Track' : 'Đúng hạn', color: 'blue' };
    case 'NEEDS_ATTENTION':
      return { label: isEn ? 'Needs Attention' : 'Cần chú ý', color: 'gold' };
    case 'OVERDUE_RISK':
      return { label: isEn ? 'Delayed' : 'Chậm tiến độ', color: 'red' };
    case 'OVERLOADED':
      return { label: isEn ? 'Overloaded' : 'Quá tải', color: 'orange' };
    case 'IN_PROGRESS':
      return { label: isEn ? 'Working' : 'Đang làm', color: 'cyan' };
    case 'NOT_STARTED':
    default:
      return { label: isEn ? 'No Tasks' : 'Chưa có việc', color: 'default' };
  }
};

export interface MemberEvaluationInput {
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  overdueTasks: number;
  completionRate?: number;
  performanceRating?: string;
  progressRemark?: string;
}

/**
 * Trả về nhận xét tiến độ thành viên song ngữ Anh - Việt
 */
export const getMemberProgressRemark = (
  member: MemberEvaluationInput,
  forcedIsEn?: boolean,
): string => {
  const isEn = forcedIsEn !== undefined ? forcedIsEn : i18n.language?.startsWith('en');
  const total = member.totalTasks || 0;
  const completed = member.completedTasks || 0;
  const inProgress = member.inProgressTasks || 0;
  const overdue = member.overdueTasks || 0;
  const rate =
    member.completionRate !== undefined
      ? member.completionRate
      : total > 0
        ? Math.round((completed / total) * 100)
        : 0;

  if (total === 0) {
    return isEn
      ? 'No tasks assigned in this project yet; ready for new assignments.'
      : 'Chưa được phân công công việc trong dự án, sẵn sàng nhận nhiệm vụ mới.';
  }

  if (overdue >= 2) {
    return isEn
      ? `Delayed: ${overdue} overdue task(s) require focused resolution or workload rebalancing.`
      : `Chậm tiến độ: Có ${overdue} công việc quá hạn cần tập trung xử lý hoặc tái phân bổ nguồn lực.`;
  }

  if (overdue === 1) {
    return isEn
      ? 'Needs attention: 1 overdue task should be completed soon to avoid blocking overall progress.'
      : 'Cần chú ý: Có 1 công việc quá hạn cần hoàn thành sớm để không gián đoạn tiến độ chung.';
  }

  if (inProgress >= 5) {
    return isEn
      ? `High workload: Handling ${inProgress} tasks concurrently; monitor closely to prevent overload.`
      : `Tải công việc cao: Đang thực hiện đồng thời ${inProgress} công việc, cần theo dõi tránh quá tải.`;
  }

  if (rate >= 90) {
    return isEn
      ? `Excellent progress: Completed ${completed}/${total} task(s) (${rate}%) with zero overdue.`
      : `Tiến độ xuất sắc: Đã hoàn thành ${completed}/${total} công việc (${rate}%), không có việc trễ hạn.`;
  }

  if (rate >= 70) {
    return isEn
      ? `Steady progress: Reached ${rate}% of workload, all active tasks proceeding on schedule.`
      : `Tiến độ ổn định: Đạt ${rate}% khối lượng công việc, các nhiệm vụ đang triển khai đúng hạn.`;
  }

  return isEn
    ? `In progress: Completed ${completed}/${total} task(s); acceleration needed to reach targets.`
    : `Đang triển khai: Đã hoàn thành ${completed}/${total} việc, cần đẩy nhanh để đạt mục tiêu.`;
};

/**
 * Đánh giá nhận xét tiến độ danh sách công việc (Tab Tasks)
 */
export const evaluateProjectTasksProgress = (tasks: Task[]): ProgressRemarkResult => {
  const isEn = i18n.language?.startsWith('en');
  const total = tasks.length;
  if (total === 0) {
    return {
      type: 'info',
      title: isEn ? 'Task Progress' : 'Tiến độ công việc',
      message: isEn
        ? 'This project has no tasks yet. Add new tasks to start executing the project plan.'
        : 'Dự án hiện chưa có công việc nào. Hãy thêm công việc mới để bắt đầu triển khai kế hoạch.',
      metrics: { total: 0, done: 0, inProgress: 0, overdue: 0, rate: 0 },
    };
  }

  const today = dayjs().startOf('day');
  let done = 0;
  let inProgress = 0;
  let todo = 0;
  let overdue = 0;

  for (const t of tasks) {
    if (t.status === TaskStatus.DONE) {
      done++;
    } else {
      if (t.status === TaskStatus.IN_PROGRESS) inProgress++;
      if (t.status === TaskStatus.TODO) todo++;

      if (t.dueDate) {
        const due = dayjs(t.dueDate).startOf('day');
        if (due.isBefore(today)) {
          overdue++;
        }
      }
    }
  }

  const rate = Math.round((done / total) * 100);

  if (overdue > 0) {
    return {
      type: 'danger',
      title: isEn ? 'Progress Alert' : 'Cảnh báo tiến độ',
      message: isEn
        ? `The project has ${overdue} overdue task(s) requiring immediate attention. Completed ${done}/${total} task(s) (${rate}%). ${inProgress} in progress and ${todo} to do.`
        : `Dự án có ${overdue} công việc quá hạn cần ưu tiên xử lý. Đã hoàn thành ${done}/${total} công việc (${rate}%). Có ${inProgress} việc đang làm và ${todo} việc cần làm.`,
      metrics: { total, done, inProgress, overdue, rate },
    };
  }

  if (rate >= 80) {
    return {
      type: 'success',
      title: isEn ? 'Favorable Progress' : 'Tiến độ khả quan',
      message: isEn
        ? `Completed ${done}/${total} task(s) (${rate}%). All remaining tasks are progressing as scheduled and within deadlines.`
        : `Đã hoàn thành ${done}/${total} công việc (${rate}%). Toàn bộ nhiệm vụ còn lại đang diễn ra đúng kế hoạch và trong hạn kiểm soát.`,
      metrics: { total, done, inProgress, overdue, rate },
    };
  }

  if (rate >= 40) {
    return {
      type: 'info',
      title: isEn ? 'Steady Progress' : 'Tiến độ ổn định',
      message: isEn
        ? `Completed ${done}/${total} task(s) (${rate}%). ${inProgress} task(s) progressing on schedule and ${todo} task(s) pending.`
        : `Đã hoàn thành ${done}/${total} công việc (${rate}%). Có ${inProgress} việc đang triển khai đúng hạn và ${todo} việc chờ thực hiện.`,
      metrics: { total, done, inProgress, overdue, rate },
    };
  }

  return {
    type: 'warning',
    title: isEn ? 'Early Stage Progress' : 'Tiến độ giai đoạn đầu',
    message: isEn
      ? `Completed ${done}/${total} task(s) (${rate}%). Closely monitor ${inProgress} active task(s) to secure the first delivery milestone.`
      : `Đã hoàn thành ${done}/${total} công việc (${rate}%). Cần theo dõi sát ${inProgress} nhiệm vụ đang làm để đảm bảo mốc bàn giao đầu tiên.`,
    metrics: { total, done, inProgress, overdue, rate },
  };
};

/**
 * Đánh giá nhận xét tiến độ Lộ trình & Cột mốc (Tab Roadmap)
 */
export const evaluateProjectRoadmapProgress = (
  milestones: Milestone[],
  tasks: Task[],
  forcedIsEn?: boolean,
): ProgressRemarkResult => {
  const isEn = forcedIsEn !== undefined ? forcedIsEn : i18n.language?.startsWith('en');
  const total = milestones.length;
  if (total === 0) {
    return {
      type: 'info',
      title: isEn ? 'Roadmap Progress' : 'Tiến độ lộ trình',
      message: isEn
        ? 'No roadmap milestones established for this project yet. Create milestones to set key delivery targets.'
        : 'Dự án chưa thiết lập cột mốc lộ trình nào. Hãy tạo cột mốc để xác định các mốc bàn giao quan trọng.',
      metrics: { total: 0, done: 0, inProgress: 0, overdue: 0, rate: 0 },
    };
  }

  const today = dayjs().startOf('day');
  let doneCount = 0;
  let overdueMilestone: Milestone | null = null;
  let nearestUpcoming: { milestone: Milestone; diffDays: number } | null = null;

  for (const m of milestones) {
    if (m.status === MilestoneStatus.COMPLETED) {
      doneCount++;
    } else {
      if (m.dueDate) {
        const due = dayjs(m.dueDate).startOf('day');
        const diff = due.diff(today, 'day');
        if (diff < 0) {
          if (!overdueMilestone) overdueMilestone = m;
        } else {
          if (!nearestUpcoming || diff < nearestUpcoming.diffDays) {
            nearestUpcoming = { milestone: m, diffDays: diff };
          }
        }
      }
    }
  }

  const rate = Math.round((doneCount / total) * 100);

  if (overdueMilestone) {
    const mTasks = tasks.filter((t) => t.milestoneId === overdueMilestone?.id);
    const mPending = mTasks.filter((t) => t.status !== TaskStatus.DONE).length;
    return {
      type: 'danger',
      title: isEn ? 'Roadmap Alert' : 'Cảnh báo lộ trình',
      message: isEn
        ? `Milestone "${overdueMilestone.title}" is overdue with ${mPending} incomplete task(s). Review immediately to adjust schedule.`
        : `Cột mốc "${overdueMilestone.title}" đã quá hạn hoàn thành nhưng vẫn còn ${mPending} công việc chưa xong. Cần rà soát để kịp điều chỉnh tiến độ.`,
      metrics: { total, done: doneCount, inProgress: total - doneCount, overdue: 1, rate },
    };
  }

  if (doneCount === total) {
    return {
      type: 'success',
      title: isEn ? 'Roadmap Completed' : 'Lộ trình hoàn tất',
      message: isEn
        ? `Outstanding! All ${total} roadmap milestone(s) have been successfully completed.`
        : `Xuất sắc! Toàn bộ ${total} cột mốc trong lộ trình dự án đã hoàn thành thành công.`,
      metrics: { total, done: total, inProgress: 0, overdue: 0, rate: 100 },
    };
  }

  if (nearestUpcoming) {
    const { milestone, diffDays } = nearestUpcoming;
    const mTasks = tasks.filter((t) => t.milestoneId === milestone.id);
    const mDone = mTasks.filter((t) => t.status === TaskStatus.DONE).length;
    const mRate = mTasks.length > 0 ? Math.round((mDone / mTasks.length) * 100) : 0;
    const dayText = diffDays === 0
      ? (isEn ? 'today' : 'hôm nay')
      : (isEn ? `${diffDays} day(s) left (due ${dayjs(milestone.dueDate).format('DD/MM/YYYY')})` : `còn ${diffDays} ngày (hạn ${dayjs(milestone.dueDate).format('DD/MM/YYYY')})`);

    return {
      type: 'info',
      title: isEn ? 'Roadmap Focus' : 'Trọng tâm lộ trình',
      message: isEn
        ? `Completed ${doneCount}/${total} milestone(s) (${rate}%). Next milestone "${milestone.title}" is ${dayText}, task completion is at ${mRate}%.`
        : `Đã hoàn thành ${doneCount}/${total} cột mốc (${rate}%). Cột mốc kế tiếp "${milestone.title}" ${dayText}, khối lượng công việc hiện đạt ${mRate}%.`,
      metrics: { total, done: doneCount, inProgress: total - doneCount, overdue: 0, rate },
    };
  }

  return {
    type: 'info',
    title: isEn ? 'Roadmap Progress' : 'Tiến độ lộ trình',
    message: isEn
      ? `Completed ${doneCount}/${total} milestone(s) (${rate}%). Next milestones are being prepared.`
      : `Đã hoàn thành ${doneCount}/${total} cột mốc (${rate}%). Các mốc tiếp theo đang được chuẩn bị triển khai.`,
    metrics: { total, done: doneCount, inProgress: total - doneCount, overdue: 0, rate },
  };
};

/**
 * Đánh giá nhận xét luồng công việc (Tab Kanban)
 */
export const evaluateKanbanFlow = (tasks: Task[]): ProgressRemarkResult => {
  const isEn = i18n.language?.startsWith('en');
  const total = tasks.length;
  if (total === 0) {
    return {
      type: 'info',
      title: isEn ? 'Kanban Workflow' : 'Luồng công việc Kanban',
      message: isEn
        ? 'Kanban board is currently empty. Add new tasks to kick off the workflow.'
        : 'Bảng Kanban đang trống. Hãy tạo công việc mới để bắt đầu luồng luân chuyển.',
      metrics: { total: 0, done: 0, inProgress: 0, overdue: 0, rate: 0 },
    };
  }

  const today = dayjs().startOf('day');
  let done = 0;
  let inProgress = 0;
  let todo = 0;
  let overdue = 0;

  for (const t of tasks) {
    if (t.status === TaskStatus.DONE) {
      done++;
    } else {
      if (t.status === TaskStatus.IN_PROGRESS) inProgress++;
      if (t.status === TaskStatus.TODO) todo++;
      if (t.dueDate && dayjs(t.dueDate).startOf('day').isBefore(today)) {
        overdue++;
      }
    }
  }

  const rate = Math.round((done / total) * 100);

  if (overdue > 0) {
    return {
      type: 'danger',
      title: isEn ? 'Workflow Status' : 'Trạng thái luồng việc',
      message: isEn
        ? `${overdue} overdue task(s) require prioritized resolution. Current breakdown: ${todo} To Do, ${inProgress} In Progress, ${done} Done.`
        : `Có ${overdue} công việc quá hạn cần ưu tiên xử lý dứt điểm. Phân bổ hiện tại: ${todo} Cần làm, ${inProgress} Đang làm, ${done} Đã hoàn thành.`,
      metrics: { total, done, inProgress, overdue, rate },
    };
  }

  return {
    type: 'info',
    title: isEn ? 'Workflow Status' : 'Trạng thái luồng việc',
    message: isEn
      ? `Workflow is operating smoothly: ${todo} To Do, ${inProgress} In Progress, ${done} Done. Completion rate is ${rate}%.`
      : `Luồng công việc đang vận hành ổn định: ${todo} Cần làm, ${inProgress} Đang làm, ${done} Hoàn thành. Tỷ lệ hoàn thành đạt ${rate}%.`,
      metrics: { total, done, inProgress, overdue, rate },
  };
};
