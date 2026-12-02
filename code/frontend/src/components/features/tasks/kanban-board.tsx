import React from 'react';
import { Row, Col, Typography, Empty } from 'antd';
import { DragDropContext, Droppable } from '@hello-pangea/dnd';
import type { DropResult } from '@hello-pangea/dnd';
import { useTranslation } from 'react-i18next';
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
  titleKey: string;
  badgeBg: string;
  badgeColor: string;
}

const columnsConfig: ColumnConfig[] = [
  {
    id: TaskStatus.TODO,
    titleKey: 'tasks.kanban.todo',
    badgeBg: '#e2e8f0',
    badgeColor: '#475569',
  },
  {
    id: TaskStatus.IN_PROGRESS,
    titleKey: 'tasks.kanban.in_progress',
    badgeBg: '#dbeafe',
    badgeColor: '#1d4ed8',
  },
  {
    id: TaskStatus.DONE,
    titleKey: 'tasks.kanban.done',
    badgeBg: '#dcfce7',
    badgeColor: '#15803d',
  },
];

const DEFAULT_COLUMN_LIMIT = 25;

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
  showProjectTag = true,
}) => {
  const { t } = useTranslation();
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
    <div style={{ overflowX: 'auto', width: '100%', paddingBottom: 8 }}>
      <DragDropContext onDragEnd={handleDragEnd}>
        <Row
          gutter={[16, 16]}
          style={{
            minWidth: 840,
            flexWrap: 'nowrap',
          }}
        >
          {columnsConfig.map((col) => {
            const colTasks = tasks.filter((t) => t.status === col.id);
            const limit = columnLimits[col.id] || DEFAULT_COLUMN_LIMIT;
            const visibleTasks = colTasks.slice(0, limit);
            const hasMore = colTasks.length > limit;
            const isExpanded =
              colTasks.length > DEFAULT_COLUMN_LIMIT && limit >= colTasks.length;

            return (
              <Col flex="1 1 0" key={col.id} style={{ minWidth: 280 }}>
                <div
                  style={{
                    background: '#f8fafc',
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    display: 'flex',
                    flexDirection: 'column',
                    height: '100%',
                    minHeight: 580,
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
                      background: '#ffffff',
                      borderTopLeftRadius: 7,
                      borderTopRightRadius: 7,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Text
                        strong
                        style={{
                          fontSize: 12,
                          fontWeight: 700,
                          letterSpacing: '0.04em',
                          color: '#334155',
                        }}
                      >
                        {t(col.titleKey)}
                      </Text>
                      <span
                        style={{
                          backgroundColor: col.badgeBg,
                          color: col.badgeColor,
                          fontWeight: 700,
                          fontSize: 11,
                          padding: '1px 7px',
                          borderRadius: 10,
                          lineHeight: '18px',
                          display: 'inline-block',
                        }}
                      >
                        {colTasks.length}
                      </span>
                    </div>

                    {colTasks.length > DEFAULT_COLUMN_LIMIT && (
                      <Text type="secondary" style={{ fontSize: 11 }}>
                        {visibleTasks.length}/{colTasks.length}
                      </Text>
                    )}
                  </div>

                  {/* Droppable Card List Area */}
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
                            : '#f8fafc',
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
                                  {t('tasks.kanban.no_tasks_in_column')}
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
                        borderBottomLeftRadius: 8,
                        borderBottomRightRadius: 8,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => handleLoadMore(col.id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#2563eb',
                          fontSize: 12,
                          fontWeight: 500,
                          cursor: 'pointer',
                          padding: '2px 6px',
                        }}
                      >
                        {t('tasks.kanban.load_more', {
                          count: Math.min(DEFAULT_COLUMN_LIMIT, colTasks.length - limit),
                        })}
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
                        {t('tasks.kanban.show_all', { count: colTasks.length })}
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
                        borderBottomLeftRadius: 8,
                        borderBottomRightRadius: 8,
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
                        {t('tasks.kanban.collapse', { limit: DEFAULT_COLUMN_LIMIT })}
                      </button>
                    </div>
                  )}
                </div>
              </Col>
            );
          })}
        </Row>
      </DragDropContext>
    </div>
  );
};
export default KanbanBoard;
