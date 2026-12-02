import React, { useState, useEffect, useCallback } from 'react';
import {
  Card,
  Select,
  Space,
  Typography,
  Button,
  Empty,
  Skeleton,
  Row,
  Col,
} from 'antd';
import {
  ArrowRightOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';
import { projectService } from '../../services/project.service';
import { PageHeader } from '../../components/common/page-header';
import { ProjectRoadmapTab } from '../../components/features/roadmap/project-roadmap-tab';
import type { Project, ProjectMember } from '../../types/project';
import { ProjectStatusTag } from '../../components/features/projects/project-status-tag';
import { useAuth } from '../../hooks/use-auth';
import { UserRole } from '../../types/auth';

const { Text } = Typography;

export const RoadmapOverviewPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { role } = useAuth();

  const urlProjectId = searchParams.get('projectId')
    ? Number(searchParams.get('projectId'))
    : undefined;

  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<number | undefined>(urlProjectId);
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [loadingProjects, setLoadingProjects] = useState<boolean>(true);
  const [loadingDetail, setLoadingDetail] = useState<boolean>(false);

  // 1. Fetch accessible projects
  useEffect(() => {
    const fetchProjects = async () => {
      setLoadingProjects(true);
      try {
        const res = await projectService.getProjects({ limit: 100 });
        const list = res.data.data || [];
        setProjects(list);

        if (list.length > 0) {
          // Default to urlProjectId if valid, else first active project, else first project
          const defaultProject =
            list.find((p) => p.id === urlProjectId) ||
            list.find((p) => p.status === 'IN_PROGRESS') ||
            list[0];

          setSelectedProjectId(defaultProject.id);
        }
      } catch {
        // silent
      } finally {
        setLoadingProjects(false);
      }
    };
    fetchProjects();
  }, [urlProjectId]);

  // 2. Fetch project details and members when selectedProjectId changes
  const fetchProjectDetails = useCallback(async (pId: number) => {
    setLoadingDetail(true);
    try {
      const [projRes, membersRes] = await Promise.all([
        projectService.getProject(pId),
        projectService.getProjectMembers(pId),
      ]);
      setCurrentProject(projRes.data);
      setMembers(membersRes.data || []);
    } catch {
      // silent
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    if (selectedProjectId) {
      fetchProjectDetails(selectedProjectId);
      setSearchParams({ projectId: selectedProjectId.toString() });
    }
  }, [selectedProjectId, fetchProjectDetails, setSearchParams]);

  const handleProjectChange = (pId: number) => {
    setSelectedProjectId(pId);
  };

  return (
    <div>
      {/* 1. Page Header */}
      <PageHeader
        title={t('roadmap.title')}
        description={t('roadmap.description')}
        breadcrumbs={[
          { title: t('nav.dashboard'), href: '/dashboard' },
          { title: t('roadmap.title') },
        ]}
        extra={
          currentProject && (
            <Button
              type="default"
              icon={<ArrowRightOutlined />}
              onClick={() => navigate(`/projects/${currentProject.id}`)}
              style={{ borderRadius: 8 }}
            >
              {t('roadmap.back_to_project')}
            </Button>
          )
        }
      />

      {/* 2. Project Switcher Bar */}
      <Card
        style={{
          borderRadius: 10,
          border: '1px solid #e2e8f0',
          marginBottom: 20,
          boxShadow: 'none',
        }}
        styles={{ body: { padding: '14px 18px' } }}
      >
        <Row gutter={[16, 12]} align="middle" justify="space-between">
          <Col xs={24} md={14}>
            <Space size={10} style={{ width: '100%' }} wrap>
              <Text strong style={{ fontSize: 13, color: '#475569', minWidth: 100 }}>
                {t('roadmap.select_project_label')}
              </Text>
              <Select
                placeholder={t('roadmap.select_project_placeholder')}
                loading={loadingProjects}
                value={selectedProjectId}
                onChange={handleProjectChange}
                style={{ minWidth: 280 }}
                options={projects.map((p) => ({
                  value: p.id,
                  label: (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                      <span>{p.name}</span>
                      <span style={{ fontSize: 11, color: '#94a3b8' }}>
                        {p.status === 'IN_PROGRESS'
                          ? t('common.status.in_progress')
                          : p.status === 'COMPLETED'
                            ? t('common.status.completed')
                            : t('common.status.planning')}
                      </span>
                    </div>
                  ),
                }))}
              />

              {currentProject && (
                <ProjectStatusTag status={currentProject.status} />
              )}
            </Space>
          </Col>

          {currentProject?.dueDate && (
            <Col xs={24} md={10} style={{ textAlign: 'right' }}>
              <Text type="secondary" style={{ fontSize: 13 }}>
                {t('roadmap.project_deadline')}{' '}
                <Text strong style={{ color: '#0f172a' }}>
                  {dayjs(currentProject.dueDate).format('DD/MM/YYYY')}
                </Text>
              </Text>
            </Col>
          )}
        </Row>
      </Card>

      {/* 3. Main Roadmap Container */}
      {loadingProjects ? (
        <Card style={{ borderRadius: 10 }}>
          <Skeleton active paragraph={{ rows: 8 }} />
        </Card>
      ) : projects.length === 0 ? (
        <Card style={{ borderRadius: 10, textAlign: 'center', padding: '40px 0' }}>
          <Empty
            description={t('roadmap.no_projects')}
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          >
            {role !== UserRole.MEMBER && (
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => navigate('/projects')}
                style={{ borderRadius: 8, marginTop: 12 }}
              >
                {t('roadmap.create_project_btn')}
              </Button>
            )}
          </Empty>
        </Card>
      ) : loadingDetail && !currentProject ? (
        <Card style={{ borderRadius: 10 }}>
          <Skeleton active paragraph={{ rows: 8 }} />
        </Card>
      ) : currentProject ? (
        <Card
          style={{
            borderRadius: 10,
            border: '1px solid #e2e8f0',
            boxShadow: 'none',
          }}
          styles={{ body: { padding: '16px 20px' } }}
        >
          <ProjectRoadmapTab
            projectId={currentProject.id}
            projectManagerId={currentProject.managerId}
            members={members}
            onTaskClick={(task) => navigate(`/tasks?taskId=${task.id}`)}
          />
        </Card>
      ) : null}
    </div>
  );
};
export default RoadmapOverviewPage;
