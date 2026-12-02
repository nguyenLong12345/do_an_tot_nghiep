import { ProjectStatus } from '../types/project';
import { formatDate, getDaysDiffFromToday } from './date';

export interface ProjectDeadlineInfo {
  type: 'none' | 'normal' | 'danger' | 'warning';
  formatted: string;
  label?: string;
}

export const getProjectDeadlineInfo = (
  dueDate?: string,
  status?: ProjectStatus,
  isEn = false,
): ProjectDeadlineInfo => {
  if (!dueDate) {
    return {
      type: 'none',
      formatted: isEn ? 'No deadline' : 'Không có hạn',
    };
  }

  const diffDays = getDaysDiffFromToday(dueDate);
  const formatted = formatDate(dueDate, dueDate);

  if (status === ProjectStatus.COMPLETED || diffDays === null) {
    return { type: 'normal', formatted, label: undefined };
  }

  if (diffDays < 0) {
    return {
      type: 'danger',
      formatted,
      label: isEn ? 'Overdue' : 'Quá hạn',
    };
  }
  if (diffDays <= 7) {
    return {
      type: 'warning',
      formatted,
      label:
        diffDays === 0
          ? isEn
            ? 'Today'
            : 'Hôm nay'
          : isEn
            ? `${diffDays} days left`
            : `Còn ${diffDays} ngày`,
    };
  }
  return { type: 'normal', formatted, label: undefined };
};
