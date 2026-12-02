import React from 'react';
import { Card, Typography, Dropdown, Button, Tooltip, Tag, Popconfirm } from 'antd';
import type { MenuProps } from 'antd';
import { useTranslation } from 'react-i18next';
import {
  MoreOutlined,
  CalendarOutlined,
  UsergroupAddOutlined,
  EyeOutlined,
  EditOutlined,
  DeleteOutlined,
  ClockCircleFilled,
  ExclamationCircleFilled,
} from '@ant-design/icons';
import type { Project } from '../../../types/project';
import { ProjectStatusTag } from './project-status-tag';
import { UserAvatar } from '../../common/user-avatar';
import { getProjectDeadlineInfo } from '../../../utils/project.helper';

const { Text } = Typography;

interface ProjectCardProps {
  project: Project;
  onView: (id: number) => void;
  onEdit?: (project: Project) => void;
  onDelete?: (id: number) => void;
  canEdit?: boolean;
  canDelete?: boolean;
}

export const ProjectCard: React.FC<ProjectCardProps> = ({
  project,
  onView,
  onEdit,
  onDelete,
  canEdit = false,
  canDelete = false,
}) => {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');
  const deadline = getProjectDeadlineInfo(project.dueDate, project.status, isEn);
  const memberCount = project.members?.length || project.membersCount || 0;

  const menuItems: MenuProps['items'] = [
    {
      key: 'view',
      icon: <EyeOutlined style={{ color: '#2563eb' }} />,
      label: t('common.actions.detail'),
      onClick: (e: any) => {
        e.domEvent.stopPropagation();
        onView(project.id);
      },
    },
    ...(canEdit && onEdit
      ? [
          {
            key: 'edit',
            icon: <EditOutlined style={{ color: '#64748b' }} />,
            label: t('common.actions.edit'),
            onClick: (e: any) => {
              e.domEvent.stopPropagation();
              onEdit(project);
            },
          },
        ]
      : []),
    ...(canDelete && onDelete
      ? [
          {
            key: 'delete-divider',
            type: 'divider' as const,
          },
          {
            key: 'delete',
            danger: true,
            icon: <DeleteOutlined />,
            label: (
              <Popconfirm
                title={isEn ? 'Confirm Delete Project' : 'Xác nhận xóa dự án'}
                description={
                  isEn
                    ? `Are you sure you want to delete "${project.name}"?`
                    : `Bạn có chắc muốn xóa dự án "${project.name}"?`
                }
                onConfirm={(e: any) => {
                  e?.stopPropagation();
                  onDelete(project.id);
                }}
                onCancel={(e: any) => e?.stopPropagation()}
                okText={t('common.actions.delete')}
                cancelText={t('common.actions.cancel')}
                okButtonProps={{ danger: true }}
              >
                <span onClick={(e) => e.stopPropagation()}>{t('common.actions.delete')}</span>
              </Popconfirm>
            ),
          },
        ]
      : []),
  ];

  return (
    <Card
      hoverable
      onClick={() => onView(project.id)}
      style={{
        borderRadius: 8,
        border: '1px solid #e2e8f0',
        background: '#ffffff',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.02)',
        transition: 'all 0.2s ease',
      }}
      styles={{
        body: {
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '16px',
        },
      }}
    >
      <div>
        {/* Top Header: Status tag & Actions */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 10,
          }}
        >
          <ProjectStatusTag status={project.status} />

          <Dropdown
            menu={{ items: menuItems }}
            trigger={['click']}
            placement="bottomRight"
          >
            <Button
              type="text"
              size="small"
              icon={<MoreOutlined style={{ color: '#94a3b8', fontSize: 16 }} />}
              onClick={(e) => e.stopPropagation()}
              style={{ width: 24, height: 24, borderRadius: 4 }}
            />
          </Dropdown>
        </div>

        {/* Project Name */}
        <Text
          strong
          style={{
            fontSize: 14,
            fontWeight: 600,
            color: '#0f172a',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            lineHeight: 1.4,
            marginBottom: 6,
          }}
        >
          {project.name}
        </Text>

        {/* Description */}
        {project.description && (
          <Text
            type="secondary"
            style={{
              fontSize: 12,
              color: '#64748b',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              lineHeight: 1.4,
              marginBottom: 10,
            }}
          >
            {project.description}
          </Text>
        )}
      </div>

      {/* Footer Info */}
      <div
        style={{
          borderTop: '1px solid #f1f5f9',
          paddingTop: 12,
          marginTop: 8,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        {/* PM Info */}
        {project.manager ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <UserAvatar
              fullName={project.manager.fullName}
              avatarUrl={project.manager.avatarUrl}
              role={project.manager.role}
              size={20}
              showName={false}
            />
            <Text
              style={{
                fontSize: 12,
                color: '#334155',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              PM: {project.manager.fullName}
            </Text>
          </div>
        ) : (
          <Text type="secondary" style={{ fontSize: 12 }}>
            {isEn ? 'No PM' : 'Chưa có PM'}
          </Text>
        )}

        {/* Bottom row: Members & Deadline */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          {/* Members count */}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <UsergroupAddOutlined style={{ color: '#64748b', fontSize: 13 }} />
            <Text style={{ fontSize: 12, color: '#475569' }}>
              {memberCount} {isEn ? 'members' : 'thành viên'}
            </Text>
          </div>

          {/* Deadline */}
          {project.dueDate ? (
            <Tooltip
              title={
                deadline.type === 'danger'
                  ? (isEn ? 'Project is overdue!' : 'Dự án đã quá hạn hoàn thành!')
                  : deadline.type === 'warning'
                    ? (isEn ? 'Project is approaching deadline!' : 'Dự án sắp đến hạn hoàn thành!')
                    : `${t('common.dates.due_date')}: ${deadline.formatted}`
              }
            >
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 12,
                  color:
                    deadline.type === 'danger'
                      ? '#ef4444'
                      : deadline.type === 'warning'
                        ? '#d97706'
                        : '#64748b',
                  fontWeight: deadline.type !== 'normal' ? 600 : 400,
                }}
              >
                {deadline.type === 'danger' ? (
                  <ClockCircleFilled style={{ color: '#ef4444', fontSize: 11 }} />
                ) : deadline.type === 'warning' ? (
                  <ExclamationCircleFilled style={{ color: '#f59e0b', fontSize: 11 }} />
                ) : (
                  <CalendarOutlined style={{ color: '#94a3b8', fontSize: 11 }} />
                )}
                <span>{deadline.formatted}</span>
                {deadline.label && (
                  <Tag
                    color={deadline.type === 'danger' ? 'error' : 'warning'}
                    style={{
                      fontSize: 10,
                      padding: '0 4px',
                      lineHeight: '16px',
                      borderRadius: 3,
                      margin: 0,
                    }}
                  >
                    {deadline.label}
                  </Tag>
                )}
              </div>
            </Tooltip>
          ) : (
            <Text type="secondary" style={{ fontSize: 12 }}>
              {isEn ? 'No deadline' : 'Không có hạn'}
            </Text>
          )}
        </div>
      </div>
    </Card>
  );
};
export default ProjectCard;
