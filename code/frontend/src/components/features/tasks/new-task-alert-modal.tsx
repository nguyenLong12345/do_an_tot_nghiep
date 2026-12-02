import React, { useState, useEffect, useCallback } from 'react';
import { Modal, Typography, Space, Button } from 'antd';
import { FolderOutlined, CalendarOutlined, ArrowRightOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { Task } from '../../../types/task';
import { UserRole } from '../../../types/auth';
import { NotificationType } from '../../../types/notification';
import { useAuth } from '../../../hooks/use-auth';
import { useSocket } from '../../../hooks/use-socket';
import { taskService } from '../../../services/task.service';
import { TaskPriorityTag } from './task-priority-tag';
import { TaskDetailModal } from './task-detail-modal';
import { UserAvatar } from '../../common/user-avatar';

const { Text, Paragraph } = Typography;

const SESSION_STORAGE_KEY = 'member_new_tasks_modal_dismissed';

export const NewTaskAlertModal: React.FC = () => {
  const { t } = useTranslation();
  const { role } = useAuth();
  const socket = useSocket();
  const navigate = useNavigate();

  const [open, setOpen] = useState<boolean>(false);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedDetailTask, setSelectedDetailTask] = useState<Task | null>(null);
  const [detailModalOpen, setDetailModalOpen] = useState<boolean>(false);

  const isMember = role === UserRole.MEMBER;

  // Tải danh sách công việc mới được phân công
  const checkNewTasks = useCallback(async (forceShow = false) => {
    if (!isMember) return;

    // Nếu đã đóng popup trong phiên làm việc hiện tại và không bị ép buộc (forceShow)
    const dismissedInSession = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (dismissedInSession === 'true' && !forceShow) {
      return;
    }

    try {
      const res = await taskService.getMyNewTasks();
      if (res.success && res.data && res.data.length > 0) {
        setTasks(res.data);
        setOpen(true);
      } else {
        setTasks([]);
        setOpen(false);
      }
    } catch {
      // Bỏ qua lỗi nền
    }
  }, [isMember]);

  // Kiểm tra khi vừa vào hệ thống
  useEffect(() => {
    checkNewTasks();
  }, [checkNewTasks]);

  // Lắng nghe sự kiện phân công công việc mới theo thời gian thực (Socket.IO)
  useEffect(() => {
    if (!isMember || !socket) return;

    const handleNewNotification = (item: { type?: string }) => {
      if (item && item.type === NotificationType.TASK_ASSIGNED) {
        // Xóa cờ đã đóng phiên và bật popup ngay lập tức
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
        checkNewTasks(true);
      }
    };

    socket.on('notification:new', handleNewNotification);

    return () => {
      socket.off('notification:new', handleNewNotification);
    };
  }, [isMember, socket, checkNewTasks]);

  // Đóng modal và đánh dấu đã xem trong phiên
  const handleDismiss = async () => {
    setOpen(false);
    sessionStorage.setItem(SESSION_STORAGE_KEY, 'true');
    try {
      await taskService.acknowledgeNewTasks();
    } catch {
      // ignore
    }
  };

  // Mở xem chi tiết 1 task
  const handleOpenTaskDetail = async (task: Task) => {
    setSelectedDetailTask(task);
    setDetailModalOpen(true);
    setOpen(false);
    sessionStorage.setItem(SESSION_STORAGE_KEY, 'true');
    try {
      await taskService.acknowledgeNewTasks([task.id]);
    } catch {
      // ignore
    }
  };

  // Xem tất cả task trên trang /tasks
  const handleViewAllTasks = async () => {
    setOpen(false);
    sessionStorage.setItem(SESSION_STORAGE_KEY, 'true');
    try {
      await taskService.acknowledgeNewTasks();
    } catch {
      // ignore
    }
    navigate('/tasks');
  };

  if (!isMember || tasks.length === 0) {
    return (
      <TaskDetailModal
        open={detailModalOpen}
        task={selectedDetailTask}
        onClose={() => {
          setDetailModalOpen(false);
          setSelectedDetailTask(null);
        }}
      />
    );
  }

  const isSingleTask = tasks.length === 1;

  return (
    <>
      <Modal
        open={open}
        title={t('tasks.new_task_alert.title')}
        onCancel={handleDismiss}
        width={560}
        destroyOnClose
        styles={{
          body: { padding: '16px 20px' },
        }}
        footer={
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <Button onClick={handleDismiss} style={{ borderRadius: 8 }}>
              {t('tasks.new_task_alert.close_btn')}
            </Button>
            {isSingleTask ? (
              <Button
                type="primary"
                icon={<ArrowRightOutlined />}
                onClick={() => handleOpenTaskDetail(tasks[0])}
                style={{ borderRadius: 8 }}
              >
                {t('tasks.new_task_alert.view_details_btn')}
              </Button>
            ) : (
              <Button
                type="primary"
                icon={<ArrowRightOutlined />}
                onClick={handleViewAllTasks}
                style={{ borderRadius: 8 }}
              >
                {t('tasks.new_task_alert.view_all_btn')} ({tasks.length})
              </Button>
            )}
          </div>
        }
      >
        <div style={{ marginBottom: 14, color: '#475569', fontSize: 13 }}>
          {t('tasks.new_task_alert.message')}
        </div>

        {/* Danh sách thẻ công việc */}
        <div
          style={{
            maxHeight: 340,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            paddingRight: 4,
          }}
        >
          {tasks.map((task) => {
            const isNearDeadline =
              task.dueDate &&
              dayjs(task.dueDate).isBefore(dayjs().add(2, 'day')) &&
              dayjs(task.dueDate).isAfter(dayjs().subtract(1, 'day'));

            return (
              <div
                key={task.id}
                onClick={() => handleOpenTaskDetail(task)}
                style={{
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 8,
                  padding: '12px 16px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease-in-out',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#f1f5f9';
                  e.currentTarget.style.borderColor = '#cbd5e1';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = '#f8fafc';
                  e.currentTarget.style.borderColor = '#e2e8f0';
                }}
              >
                {/* Dòng 1: Tiêu đề task & Độ ưu tiên */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    marginBottom: 6,
                  }}
                >
                  <Text
                    strong
                    style={{
                      fontSize: 14,
                      color: '#0f172a',
                      flex: 1,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {task.title}
                  </Text>
                  <TaskPriorityTag priority={task.priority} />
                </div>

                {/* Dòng 2: Mô tả ngắn (nếu có) */}
                {task.description && (
                  <Paragraph
                    ellipsis={{ rows: 1 }}
                    style={{
                      margin: '0 0 8px 0',
                      fontSize: 12,
                      color: '#64748b',
                    }}
                  >
                    {task.description}
                  </Paragraph>
                )}

                {/* Dòng 3: Dự án, Deadline & Người giao */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 8,
                    fontSize: 12,
                  }}
                >
                  <Space size={12} wrap>
                    {task.project && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          color: '#2563eb',
                          fontWeight: 500,
                        }}
                      >
                        <FolderOutlined style={{ fontSize: 12 }} />
                        {task.project.name}
                      </span>
                    )}

                    {task.dueDate && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          color: isNearDeadline ? '#dc2626' : '#64748b',
                          fontWeight: isNearDeadline ? 600 : 400,
                        }}
                      >
                        <CalendarOutlined style={{ fontSize: 12 }} />
                        {t('tasks.new_task_alert.due_date_label')} {dayjs(task.dueDate).format('DD/MM/YYYY')}
                      </span>
                    )}
                  </Space>

                  {task.creator && (
                    <UserAvatar
                      fullName={task.creator.fullName}
                      avatarUrl={task.creator.avatarUrl}
                      size="small"
                      subtitle={t('tasks.detail.creator')}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Modal>

      {/* Modal xem chi tiết công việc khi click */}
      <TaskDetailModal
        open={detailModalOpen}
        task={selectedDetailTask}
        onClose={() => {
          setDetailModalOpen(false);
          setSelectedDetailTask(null);
        }}
      />
    </>
  );
};
export default NewTaskAlertModal;
