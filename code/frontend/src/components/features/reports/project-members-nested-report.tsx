import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { reportService } from '../../../services/report.service';
import { ProgressRemarkStrip } from '../../common/progress-remark-strip';
import { ProjectMemberProgressChart } from './project-member-progress-chart';
import type { MemberPerformanceItem } from '../../../types/report';

interface ProjectMembersNestedReportProps {
  projectId: number;
  projectName: string;
}

export const ProjectMembersNestedReport: React.FC<ProjectMembersNestedReportProps> = ({
  projectId,
  projectName,
}) => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState<boolean>(true);
  const [members, setMembers] = useState<MemberPerformanceItem[]>([]);

  useEffect(() => {
    let isMounted = true;
    const fetchProjectMembers = async () => {
      setLoading(true);
      try {
        const res = await reportService.getMemberPerformance({ projectId });
        if (isMounted) {
          setMembers(res);
        }
      } catch {
        // im lặng nếu có lỗi mạng
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchProjectMembers();
    return () => {
      isMounted = false;
    };
  }, [projectId]);

  // Tổng hợp chỉ số đội ngũ của dự án
  const totalTasks = members.reduce((sum, m) => sum + m.totalTasks, 0);
  const completedTasks = members.reduce((sum, m) => sum + m.completedTasks, 0);
  const overdueTasks = members.reduce((sum, m) => sum + m.overdueTasks, 0);
  const inProgressTasks = members.reduce((sum, m) => sum + m.inProgressTasks, 0);
  const overallRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const teamRemarkType =
    overdueTasks > 0 ? 'danger' : overallRate >= 80 ? 'success' : 'info';

  const teamRemarkText =
    overdueTasks > 0
      ? t('reports.nested_report.overdue_remark', {
          overdueTasks,
          completedTasks,
          totalTasks,
          overallRate,
        })
      : overallRate >= 80
        ? t('reports.nested_report.excellent_remark', {
            completedTasks,
            totalTasks,
            overallRate,
          })
        : members.length === 0
          ? t('reports.nested_report.empty_remark')
          : t('reports.nested_report.normal_remark', {
              count: members.length,
              overallRate,
              completedTasks,
              totalTasks,
              inProgressTasks,
            });

  return (
    <div
      style={{
        background: '#f8fafc',
        padding: '14px 18px',
        borderRadius: 8,
        border: '1px solid #e2e8f0',
      }}
    >
      <ProgressRemarkStrip
        type={teamRemarkType}
        title={t('reports.nested_report.team_eval_title', { projectName })}
        message={teamRemarkText}
        style={{ marginBottom: 14 }}
      />
      <ProjectMemberProgressChart
        members={members}
        loading={loading}
        compact={true}
        showSummaryCards={false}
        showHeaderTitle={false}
        initialViewMode="table"
      />
    </div>
  );
};
