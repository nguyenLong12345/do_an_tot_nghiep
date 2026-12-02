import { NotificationType, type NotificationItem } from '../types/notification';

interface LocalizedNotification {
  title: string;
  content: string;
}

const TITLE_TRANSLATIONS: Record<string, string> = {
  'Cập nhật thông tin dự án': 'Project details updated',
  'Khởi tạo dự án thành công': 'Project created successfully',
  'Dự án mới được khởi tạo': 'New project created',
  'Tham gia dự án mới': 'Added to project',
  'Rời khỏi dự án': 'Removed from project',
  'Phân công công việc mới': 'New task assigned',
  'Bạn được giao một công việc mới': 'New task assigned',
  'Công việc mới trong dự án': 'New task in project',
  'Cập nhật công việc': 'Task updated',
  'Cập nhật thông tin công việc': 'Task updated',
  'Trạng thái công việc đã thay đổi': 'Task status changed',
  'Cập nhật trạng thái công việc': 'Task status changed',
  'Công việc quá hạn': 'Task overdue',
  'Hạn chót công việc đã thay đổi': 'Task deadline changed',
  'Bình luận mới trong công việc': 'New comment on task',
  'Phản hồi bình luận': 'Comment reply',
  'Yêu cầu gia hạn hạn chót': 'Deadline extension requested',
  'Yêu cầu gia hạn được chấp thuận': 'Deadline extension approved',
  'Yêu cầu gia hạn được phê duyệt': 'Deadline extension approved',
  'Yêu cầu gia hạn bị từ chối': 'Deadline extension rejected',
  'Tài liệu mới trong dự án': 'New file uploaded',
  'Thông báo hệ thống': 'System announcement',
};

const DEFAULT_TITLES_BY_TYPE: Partial<Record<NotificationType, string>> = {
  [NotificationType.TASK_CREATED]: 'New task created',
  [NotificationType.TASK_ASSIGNED]: 'Task assigned',
  [NotificationType.TASK_UPDATED]: 'Task updated',
  [NotificationType.TASK_STATUS_CHANGED]: 'Task status changed',
  [NotificationType.DEADLINE_CHANGED]: 'Task deadline changed',
  [NotificationType.DEADLINE_REQUEST]: 'Deadline extension requested',
  [NotificationType.DEADLINE_APPROVED]: 'Deadline extension approved',
  [NotificationType.DEADLINE_REJECTED]: 'Deadline extension rejected',
  [NotificationType.COMMENT_ADDED]: 'New comment on task',
  [NotificationType.COMMENT_REPLIED]: 'Comment reply',
  [NotificationType.PROJECT_MEMBER_ADDED]: 'Added to project',
  [NotificationType.PROJECT_MEMBER_REMOVED]: 'Removed from project',
  [NotificationType.PROJECT_UPDATED]: 'Project updated',
  [NotificationType.FILE_UPLOADED]: 'File uploaded',
  [NotificationType.TASK_OVERDUE]: 'Task overdue',
  [NotificationType.SYSTEM]: 'System announcement',
};

const CONTENT_PATTERNS: Array<{
  regex: RegExp;
  replace: (...args: string[]) => string;
}> = [
  {
    regex: /^Thông tin dự án "([^"]+)" vừa được cập nhật$/i,
    replace: (_, p1) => `Project "${p1}" details have been updated`,
  },
  {
    regex: /^Dự án "([^"]+)" vừa được cập nhật bởi (.+)$/i,
    replace: (_, p1, p2) => `Project "${p1}" was updated by ${p2}`,
  },
  {
    regex: /^Bạn đã khởi tạo thành công dự án "([^"]+)"$/i,
    replace: (_, p1) => `You have successfully created project "${p1}"`,
  },
  {
    regex: /^(.+?) vừa khởi tạo dự án mới "([^"]+)"$/i,
    replace: (_, p1, p2) => `${p1} created new project "${p2}"`,
  },
  {
    regex: /^Bạn vừa được thêm vào dự án "([^"]+)" với vai trò (.+)$/i,
    replace: (_, p1, p2) => `You were added to project "${p1}" with role ${p2}`,
  },
  {
    regex: /^Bạn đã được gỡ khỏi dự án "([^"]+)"$/i,
    replace: (_, p1) => `You were removed from project "${p1}"`,
  },
  {
    regex: /^Bạn được phân công công việc "([^"]+)" trong dự án (.+)$/i,
    replace: (_, p1, p2) => `You were assigned to task "${p1}" in project ${p2}`,
  },
  {
    regex: /^Bạn đã được phân công công việc "([^"]+)" trong dự án (.+)$/i,
    replace: (_, p1, p2) => `You were assigned to task "${p1}" in project ${p2}`,
  },
  {
    regex: /^(.+?) đã tạo công việc "([^"]+)" trong dự án (.+)$/i,
    replace: (_, p1, p2, p3) => `${p1} created task "${p2}" in project ${p3}`,
  },
  {
    regex: /^(.+?) đã cập nhật thông tin công việc "([^"]+)"$/i,
    replace: (_, p1, p2) => `${p1} updated task "${p2}"`,
  },
  {
    regex: /^(.+?) đã chuyển trạng thái công việc "([^"]+)" sang (.+)$/i,
    replace: (_, p1, p2, p3) => `${p1} changed status of task "${p2}" to ${p3}`,
  },
  {
    regex: /^Công việc "([^"]+)" đã được chuyển sang trạng thái (.+)$/i,
    replace: (_, p1, p2) => `Task "${p1}" status changed to ${p2}`,
  },
  {
    regex: /^Công việc "([^"]+)" đã quá hạn hoàn thành$/i,
    replace: (_, p1) => `Task "${p1}" is overdue`,
  },
  {
    regex: /^Hạn chót công việc "([^"]+)" đã được cập nhật$/i,
    replace: (_, p1) => `Deadline for task "${p1}" has been updated`,
  },
  {
    regex: /^(.+?) đã trả lời bình luận của bạn trong công việc "([^"]+)"$/i,
    replace: (_, p1, p2) => `${p1} replied to your comment on task "${p2}"`,
  },
  {
    regex: /^(.+?) đã bình luận vào công việc "([^"]+)"$/i,
    replace: (_, p1, p2) => `${p1} commented on task "${p2}"`,
  },
  {
    regex: /^(.+?) đã gửi đơn xin gia hạn công việc "([^"]+)"$/i,
    replace: (_, p1, p2) => `${p1} requested a deadline extension for task "${p2}"`,
  },
  {
    regex: /^Đơn xin gia hạn công việc "([^"]+)" của bạn đã được (phê duyệt|chấp thuận) bởi (.+)$/i,
    replace: (_, p1, _p2, p3) => `Your deadline extension request for task "${p1}" was approved by ${p3}`,
  },
  {
    regex: /^Đơn xin gia hạn công việc "([^"]+)" của bạn đã được từ chối bởi (.+)$/i,
    replace: (_, p1, p2) => `Your deadline extension request for task "${p1}" was rejected by ${p2}`,
  },
  {
    regex: /^(.+?) vừa tải lên tệp tài liệu "([^"]+)"$/i,
    replace: (_, p1, p2) => `${p1} uploaded document "${p2}"`,
  },
];

export function localizeNotification(
  item: Pick<NotificationItem, 'title' | 'content'> & { type?: NotificationType },
  isEn: boolean,
): LocalizedNotification {
  if (!isEn) {
    return {
      title: item.title,
      content: item.content,
    };
  }

  // 1. Dịch Tiêu đề
  let translatedTitle = item.title;
  const trimmedTitle = item.title.trim();
  if (TITLE_TRANSLATIONS[trimmedTitle]) {
    translatedTitle = TITLE_TRANSLATIONS[trimmedTitle];
  } else if (item.type && DEFAULT_TITLES_BY_TYPE[item.type]) {
    // Nếu tiêu đề tiếng Việt gốc có dạng chuẩn tương ứng loại thông báo
    const defaultByType = DEFAULT_TITLES_BY_TYPE[item.type];
    if (defaultByType) {
      translatedTitle = defaultByType;
    }
  }

  // 2. Dịch Nội dung
  let translatedContent = item.content;
  const trimmedContent = item.content.trim();
  for (const pattern of CONTENT_PATTERNS) {
    const match = trimmedContent.match(pattern.regex);
    if (match) {
      translatedContent = pattern.replace(...match);
      break;
    }
  }

  return {
    title: translatedTitle,
    content: translatedContent,
  };
}
