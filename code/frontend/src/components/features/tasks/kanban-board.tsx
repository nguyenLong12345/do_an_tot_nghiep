import React from 'react';
import { Row, Col, Typography, Badge, Empty } from 'antd';
import { DragDropContext, Droppable } from '@hello-pangea/dnd';
import type { DropResult } from '@hello-pangea/dnd';
import { TaskStatus, type Task } from '../../../types/task';
import { UserRole } from '../../../types/auth';
import { KanbanCard } from './kanban-card';

const { Text } = Typography;

interface KanbanBoardProps {
  tasks: Task[];
  onStatusChange: (taskId: number, newStatus: TaskStatus) => void;
  onCardClick: (task: Task) => void;
  canEditTask?: boolean;
  currentUserId?: number;
  currentUserRole?: UserRole;
  projectManagerId?: number;
  onEditTask?: (task: Task) => void;
  onDeleteTask?: (taskId: number) => void;
  showProjectTag?: boolean;
}

interface ColumnConfig {
  id: TaskStatus;
  title: string;
  badgeColor: string;
  headerBg: string;
  borderTopColor: string;
}

const columnsConfig: ColumnConfig[] = [
  {
    id: TaskStatus.TODO,
    title: 'Cần Làm',
    badgeColor: '#64748b',
    headerBg: '#f8fafc',
    borderTopColor: '#94a3b8',
  },
  {
    id: TaskStatus.IN_PROGRESS,
    title: 'Đang Thực Hiện',
    badgeColor: '#2563eb',
    headerBg: '#eff6ff',
    borderTopColor: '#3b82f6',
  },
  {
    id: TaskStatus.DONE,
    title: 'Hoàn Thành',
    badgeColor: '#16a34a',
    headerBg: '#f0fdf4',
    borderTopColor: '#22c55e',
  },
];

const DEFAULT_COLUMN_LIMIT = 20;

export const KanbanBoard: React.FC<KanbanBoardProps> = ({
  tasks,
  onStatusChange,
  onCardClick,
  canEditTask = false,
  currentUserId,
  currentUserRole,
  projectManagerId,
  onEditTask = () => {},
  onDeleteTask = () => {},
  showProjectTag = false,
}) => {
  // Giới hạn số lượng thẻ hiển thị trên mỗi cột để đảm bảo hiệu năng 60 FPS
  const [columnLimits, setColumnLimits] = React.useState<Record<TaskStatus, number>>({
    [TaskStatus.TODO]: DEFAULT_COLUMN_LIMIT,
    [TaskStatus.IN_PROGRESS]: DEFAULT_COLUMN_LIMIT,
    [TaskStatus.DONE]: DEFAULT_COLUMN_LIMIT,
  });

  const handleLoadMore = (status: TaskStatus) => {
    setColumnLimits((prev) => ({
      ...prev,
      [status]: prev[status] + DEFAULT_COLUMN_LIMIT,
    }));
  };

  const handleShowAll = (status: TaskStatus, total: number) => {
    setColumnLimits((prev) => ({
      ...prev,
      [status]: total,
    }));
  };

  const handleCollapse = (status: TaskStatus) => {
    setColumnLimits((prev) => ({
      ...prev,
      [status]: DEFAULT_COLUMN_LIMIT,
    }));
  };

  const handleDragEnd = (result: DropResult) => {
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (
      destination.droppableId === source.droppableId &&
      destination.index === source.index
    ) {
      return;
    }

    const taskId = Number(draggableId);
    const newStatus = destination.droppableId as TaskStatus;
    onStatusChange(taskId, newStatus);
  };

  const checkCanChangeStatus = (task: Task) => {
    if (currentUserRole === UserRole.ADMIN) return true;
    if (projectManagerId && projectManagerId === currentUserId) return true;
    if (task.project?.managerId && task.project.managerId === currentUserId) return true;
    if (task.assignees?.some((a) => a.id === currentUserId)) return true;
    if (task.assigneeId === currentUserId) return true;
    return false;
  };

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <Row gutter={16} style={{ minHeight: 600 }}>
        {columnsConfig.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.id);
          const limit = columnLimits[col.id] || DEFAULT_COLUMN_LIMIT;
          const visibleTasks = colTasks.slice(0, limit);
          const hasMore = colTasks.length > limit;
          const isExpanded = colTasks.length > DEFAULT_COLUMN_LIMIT && limit >= colTasks.length;

          return (
            <Col xs={24} md={8} key={col.id} style={{ marginBottom: 16 }}>
              <div
                style={{
                  background: '#f8fafc',
                  borderRadius: 8,
                  border: '1px solid #e2e8f0',
                  borderTop: `3px solid ${col.borderTopColor}`,
                  display: 'flex',
                  flexDirection: 'column',
                  height: '100%',
                  minHeight: 560,
                }}
              >
                {/* Column Header */}
                <div
                  style={{
                    padding: '12px 14px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    borderBottom: '1px solid #e2e8f0',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Text strong style={{ fontSize: 13, color: '#0f172a' }}>
                      {col.title}
                    </Text>
                    <Badge
                      count={colTasks.length}
                      style={{
                        backgroundColor: col.badgeColor,
                        fontWeight: 600,
                        fontSize: 11,
                      }}
                    />
                  </div>
                  {colTasks.length > DEFAULT_COLUMN_LIMIT && (
                    <Text type="secondary" style={{ fontSize: 11 }}>
                      Hiển thị {visibleTasks.length}/{colTasks.length}
                    </Text>
                  )}
                </div>

                {/* Droppable Area */}
                <Droppable droppableId={col.id}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      style={{
                        padding: '12px',
                        flex: 1,
                        background: snapshot.isDraggingOver
                          ? '#f1f5f9'
                          : 'transparent',
                        transition: 'background-color 0.2s ease',
                        minHeight: 460,
                        overflowY: 'auto',
                      }}
                    >
                      {colTasks.length === 0 ? (
                        <div
                          style={{
                            height: '100%',
                            minHeight: 180,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Empty
                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                            description={
                              <span style={{ fontSize: 12, color: '#94a3b8' }}>
                                Chưa có công việc nào
                              </span>
                            }
                          />
                        </div>
                      ) : (
                        visibleTasks.map((task, index) => (
                          <KanbanCard
                            key={task.id}
                            task={task}
                            index={index}
                            onClick={onCardClick}
                            onStatusChange={onStatusChange}
                            canChangeStatus={checkCanChangeStatus(task)}
                            canEdit={canEditTask}
                            onEdit={onEditTask}
                            onDelete={onDeleteTask}
                            showProjectTag={showProjectTag}
                          />
                        ))
                      )}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>

                {/* Progressive Loading Footer */}
                {hasMore && (
                  <div
                    style={{
                      padding: '8px 12px',
                      textAlign: 'center',
                      borderTop: '1px solid #e2e8f0',
                      background: '#ffffff',
                      display: 'flex',
                      justifyContent: 'center',
                      gap: 12,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => handleLoadMore(col.id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#1677ff',
                        fontSize: 12,
                        fontWeight: 500,
                        cursor: 'pointer',
                        padding: '2px 6px',
                      }}
                    >
                      + Tải thêm {Math.min(DEFAULT_COLUMN_LIMIT, colTasks.length - limit)} việc
                    </button>
                    <button
                      type="button"
                      onClick={() => handleShowAll(col.id, colTasks.length)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#64748b',
                        fontSize: 12,
                        cursor: 'pointer',
                        padding: '2px 6px',
                      }}
                    >
                      Xem tất cả ({colTasks.length})
                    </button>
                  </div>
                )}

                {isExpanded && (
                  <div
                    style={{
                      padding: '6px 12px',
                      textAlign: 'center',
                      borderTop: '1px solid #e2e8f0',
                      background: '#ffffff',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => handleCollapse(col.id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#64748b',
                        fontSize: 12,
                        cursor: 'pointer',
                      }}
                    >
                      Thu gọn về {DEFAULT_COLUMN_LIMIT} việc
                    </button>
                  </div>
                )}
              </div>
            </Col>
          );
        })}
      </Row>
    </DragDropContext>
  );
};
