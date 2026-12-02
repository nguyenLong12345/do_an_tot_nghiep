import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Card,
  Input,
  Select,
  Button,
  DatePicker,
  Row,
  Col,
  Empty,
  Pagination,
  Skeleton,
  Segmented,
} from 'antd';
import {
  SearchOutlined,
  ReloadOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import type { Dayjs } from 'dayjs';
import { useTranslation } from 'react-i18next';
import { activityLogService } from '../../services/activity-log.service';
import { projectService } from '../../services/project.service';
import { userService } from '../../services/user.service';
import { useAuth } from '../../hooks/use-auth';
import { PageHeader } from '../../components/common/page-header';
import { ActivityTimelineItem } from '../../components/features/activity-logs/activity-timeline-item';
import { ActivityDetailDrawer } from '../../components/features/activity-logs/activity-detail-drawer';
import {
  ActivityAction,
  ActivityEntityType,
  type ActivityLogItem,
} from '../../types/activity-log';
import { UserRole, type User } from '../../types/auth';
import type { Project } from '../../types/project';

const { RangePicker } = DatePicker;

export const ActivityLogsPage: React.FC = () => {
  const { t } = useTranslation();
  const { role } = useAuth();
  const isAdmin = role === UserRole.ADMIN;

  const actionOptions = useMemo(() => [
    { value: ActivityAction.CREATE, label: t('activity.actions.create') },
    { value: ActivityAction.UPDATE, label: t('activity.actions.update') },
    { value: ActivityAction.STATUS_CHANGE, label: t('activity.actions.status_change') },
    { value: ActivityAction.ASSIGN, label: t('activity.actions.assign') },
    { value: ActivityAction.APPROVE, label: t('activity.actions.approve') },
    { value: ActivityAction.REJECT, label: t('activity.actions.reject') },
    { value: ActivityAction.DELETE, label: t('activity.actions.delete') },
    { value: ActivityAction.LOGIN, label: t('activity.actions.login') },
    { value: ActivityAction.LOCK, label: t('activity.actions.lock') },
    { value: ActivityAction.UNLOCK, label: t('activity.actions.unlock') },
    { value: ActivityAction.BROADCAST, label: t('activity.actions.broadcast') },
  ], [t]);

  const entityTypeOptions = useMemo(() => [
    { value: ActivityEntityType.PROJECT, label: t('activity.entities.project') },
    { value: ActivityEntityType.TASK, label: t('activity.entities.task') },
    { value: ActivityEntityType.USER, label: t('activity.entities.user') },
    { value: ActivityEntityType.SYSTEM, label: t('activity.entities.system') },
    { value: ActivityEntityType.AUTH, label: t('activity.entities.auth') },
    { value: ActivityEntityType.MEMBER, label: t('activity.entities.member') },
    { value: ActivityEntityType.ROADMAP, label: t('activity.entities.roadmap') },
    { value: ActivityEntityType.MILESTONE, label: t('activity.entities.milestone') },
    { value: ActivityEntityType.COMMENT, label: t('activity.entities.comment') },
    { value: ActivityEntityType.FILE, label: t('activity.entities.project_file') },
    { value: ActivityEntityType.EXTENSION, label: t('activity.entities.deadline_extension') },
  ], [t]);

  // Filter States
  const [page, setPage] = useState<number>(1);
  const limit = 20;
  const [selectedScope, setSelectedScope] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [selectedProjectId, setSelectedProjectId] = useState<number | undefined>(undefined);
  const [selectedUserId, setSelectedUserId] = useState<number | undefined>(undefined);
  const [selectedAction, setSelectedAction] = useState<ActivityAction | undefined>(undefined);
  const [selectedEntityType, setSelectedEntityType] = useState<ActivityEntityType | undefined>(undefined);
  const [dateRange, setDateRange] = useState<[Dayjs, Dayjs] | null>(null);

  // Data States
  const [logs, setLogs] = useState<ActivityLogItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Drawer Detail State
  const [selectedLog, setSelectedLog] = useState<ActivityLogItem | null>(null);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  // Load Projects and Users for dropdown filters
  useEffect(() => {
    const loadFilterMetadata = async () => {
      try {
        const [projRes, userRes] = await Promise.all([
          projectService.getProjects({ limit: 100 }),
          userService.getUsers({ limit: 100 }),
        ]);
        if (projRes.data?.data) {
          setProjects(projRes.data.data);
        }
        if (userRes.data?.data) {
          setUsers(userRes.data.data);
        }
      } catch {
        // silent
      }
    };

    loadFilterMetadata();
  }, []);

  // Fetch Activity Logs
  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const startDate = dateRange?.[0] ? dateRange[0].format('YYYY-MM-DD') : undefined;
      const endDate = dateRange?.[1] ? dateRange[1].format('YYYY-MM-DD') : undefined;

      const res = await activityLogService.getActivityLogs({
        page,
        limit,
        search: debouncedSearch.trim() || undefined,
        projectId: selectedProjectId,
        userId: selectedUserId,
        action: selectedAction,
        entityType: selectedEntityType,
        startDate,
        endDate,
        scope: isAdmin && selectedScope !== 'ALL' ? selectedScope : undefined,
      });

      if (res.data) {
        setLogs(res.data.items || []);
        setTotal(res.data.total || 0);
      }
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  }, [
    page,
    limit,
    debouncedSearch,
    selectedProjectId,
    selectedUserId,
    selectedAction,
    selectedEntityType,
    dateRange,
    selectedScope,
    isAdmin,
  ]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  // Reset all filters
  const handleResetFilters = () => {
    setSearchTerm('');
    setDebouncedSearch('');
    setSelectedProjectId(undefined);
    setSelectedUserId(undefined);
    setSelectedAction(undefined);
    setSelectedEntityType(undefined);
    setDateRange(null);
    setSelectedScope('ALL');
    setPage(1);
  };

  const isFilterActive =
    Boolean(searchTerm) ||
    Boolean(selectedProjectId) ||
    Boolean(selectedUserId) ||
    Boolean(selectedAction) ||
    Boolean(selectedEntityType) ||
    Boolean(dateRange) ||
    (isAdmin && selectedScope !== 'ALL');

  // Group logs by Day
  const groupedLogs = useMemo(() => {
    const groups: Array<{
      dateKey: string;
      dateLabel: string;
      items: ActivityLogItem[];
    }> = [];

    logs.forEach((log) => {
      const dateKey = dayjs(log.createdAt).format('YYYY-MM-DD');
      let group = groups.find((g) => g.dateKey === dateKey);

      if (!group) {
        let label = dayjs(log.createdAt).format('DD/MM/YYYY');
        const now = dayjs();
        if (dayjs(log.createdAt).isSame(now, 'day')) {
          label = `${t('activity.today')} - ${now.format('DD/MM/YYYY')}`;
        } else if (dayjs(log.createdAt).isSame(now.subtract(1, 'day'), 'day')) {
          label = `${t('activity.yesterday')} - ${now.subtract(1, 'day').format('DD/MM/YYYY')}`;
        }

        group = {
          dateKey,
          dateLabel: label,
          items: [],
        };
        groups.push(group);
      }

      group.items.push(log);
    });

    return groups;
  }, [logs, t]);

  const handleOpenDetail = (log: ActivityLogItem) => {
    setSelectedLog(log);
    setDrawerOpen(true);
  };

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', paddingBottom: 32 }}>
      {/* 1. Page Header */}
      <PageHeader
        title={t('activity.title')}
        description={
          isAdmin
            ? t('activity.admin_desc')
            : t('activity.pm_desc')
        }
      />

      {/* 2. Admin Scope Filter Tabs */}
      {isAdmin && (
        <div style={{ marginBottom: 16 }}>
          <Segmented
            value={selectedScope}
            onChange={(val) => {
              setSelectedScope(val as string);
              setPage(1);
            }}
            options={[
              { label: t('activity.scope.all'), value: 'ALL' },
              { label: t('activity.scope.user'), value: 'USER' },
              { label: t('activity.scope.security'), value: 'SECURITY' },
              { label: t('activity.scope.system'), value: 'SYSTEM' },
              { label: t('activity.scope.project'), value: 'PROJECT' },
            ]}
          />
        </div>
      )}

      {/* 3. Filter Toolbar */}
      <Card
        style={{
          borderRadius: 8,
          border: '1px solid #e2e8f0',
          marginBottom: 24,
          boxShadow: 'none',
        }}
        styles={{ body: { padding: '16px 20px' } }}
      >
        <Row gutter={[12, 12]} align="middle">
          {/* Search Input */}
          <Col xs={24} sm={12} md={8}>
            <Input
              placeholder={t('activity.search_placeholder')}
              prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              allowClear
            />
          </Col>

          {/* Project Filter */}
          <Col xs={24} sm={12} md={5}>
            <Select
              placeholder={t('activity.all_projects')}
              allowClear
              value={selectedProjectId}
              onChange={(val) => {
                setSelectedProjectId(val);
                setPage(1);
              }}
              style={{ width: '100%' }}
              options={projects.map((p) => ({
                value: p.id,
                label: p.name,
              }))}
            />
          </Col>

          {/* Actor Filter */}
          <Col xs={24} sm={12} md={5}>
            <Select
              placeholder={t('activity.filter_user')}
              allowClear
              value={selectedUserId}
              onChange={(val) => {
                setSelectedUserId(val);
                setPage(1);
              }}
              style={{ width: '100%' }}
              options={users.map((u) => ({
                value: u.id,
                label: `${u.fullName} (${u.role})`,
              }))}
            />
          </Col>

          {/* DateRange Filter */}
          <Col xs={24} sm={12} md={6}>
            <RangePicker
              placeholder={[t('reports.start_date_placeholder'), t('reports.end_date_placeholder')]}
              value={dateRange}
              onChange={(dates) => {
                setDateRange(dates as [Dayjs, Dayjs] | null);
                setPage(1);
              }}
              style={{ width: '100%' }}
              format="DD/MM/YYYY"
            />
          </Col>
        </Row>

        <Row gutter={[12, 12]} align="middle" style={{ marginTop: 12 }}>
          {/* Action Filter */}
          <Col xs={24} sm={12} md={5}>
            <Select
              placeholder={t('activity.filter_action')}
              allowClear
              value={selectedAction}
              onChange={(val) => {
                setSelectedAction(val);
                setPage(1);
              }}
              style={{ width: '100%' }}
              options={actionOptions}
            />
          </Col>

          {/* Entity Type Filter */}
          <Col xs={24} sm={12} md={5}>
            <Select
              placeholder={t('activity.filter_entity')}
              allowClear
              value={selectedEntityType}
              onChange={(val) => {
                setSelectedEntityType(val);
                setPage(1);
              }}
              style={{ width: '100%' }}
              options={entityTypeOptions}
            />
          </Col>

          {/* Reset Filters Action */}
          {isFilterActive && (
            <Col xs={24} sm={12} md={6}>
              <Button
                type="link"
                icon={<ReloadOutlined />}
                onClick={handleResetFilters}
                style={{ paddingLeft: 0, color: '#64748b' }}
              >
                {t('activity.reset_filters')}
              </Button>
            </Col>
          )}
        </Row>
      </Card>

      {/* 3. Activity Timeline Feed */}
      {loading ? (
        <Card
          style={{
            borderRadius: 8,
            border: '1px solid #e2e8f0',
            boxShadow: 'none',
          }}
          styles={{ body: { padding: '24px' } }}
        >
          <Skeleton active avatar paragraph={{ rows: 3 }} />
          <Skeleton active avatar paragraph={{ rows: 3 }} style={{ marginTop: 24 }} />
          <Skeleton active avatar paragraph={{ rows: 3 }} style={{ marginTop: 24 }} />
        </Card>
      ) : groupedLogs.length === 0 ? (
        <Card
          style={{
            borderRadius: 8,
            border: '1px solid #e2e8f0',
            textAlign: 'center',
            padding: '48px 0',
            boxShadow: 'none',
          }}
        >
          {isFilterActive ? (
            <Empty
              description={t('activity.empty_filter_desc')}
              image={Empty.PRESENTED_IMAGE_SIMPLE}
            >
              <Button type="primary" onClick={handleResetFilters}>
                {t('activity.reset_filters')}
              </Button>
            </Empty>
          ) : (
            <Empty
              description={
                <div>
                  <div style={{ fontWeight: 600, color: '#1e293b', fontSize: 15, marginBottom: 4 }}>
                    {t('activity.empty_title')}
                  </div>
                  <div style={{ color: '#64748b', fontSize: 13 }}>
                    {t('activity.empty_system_desc')}
                  </div>
                </div>
              }
              image={Empty.PRESENTED_IMAGE_SIMPLE}
            />
          )}
        </Card>
      ) : (
        <div>
          {groupedLogs.map((group, groupIndex) => (
            <div key={group.dateKey} style={{ marginBottom: 28 }}>
              {/* Day Header Badge */}
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '4px 12px',
                  backgroundColor: '#e2e8f0',
                  color: '#334155',
                  borderRadius: 20,
                  fontSize: 12,
                  fontWeight: 600,
                  letterSpacing: '0.02em',
                  marginBottom: 16,
                }}
              >
                <ClockCircleOutlined style={{ fontSize: 11, color: '#64748b' }} />
                {group.dateLabel}
              </div>

              {/* Items in this Day */}
              <div style={{ paddingLeft: 4 }}>
                {group.items.map((item, itemIndex) => {
                  const isLastOverall =
                    groupIndex === groupedLogs.length - 1 &&
                    itemIndex === group.items.length - 1;

                  return (
                    <ActivityTimelineItem
                      key={item.id}
                      log={item}
                      onClick={handleOpenDetail}
                      isLast={isLastOverall}
                    />
                  );
                })}
              </div>
            </div>
          ))}

          {/* 4. Pagination */}
          {total > limit && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                marginTop: 24,
                paddingTop: 16,
                borderTop: '1px solid #e2e8f0',
              }}
            >
              <Pagination
                current={page}
                pageSize={limit}
                total={total}
                onChange={(newPage) => setPage(newPage)}
                showSizeChanger={false}
              />
            </div>
          )}
        </div>
      )}

      {/* 5. Detail Drawer */}
      <ActivityDetailDrawer
        open={drawerOpen}
        log={selectedLog}
        onClose={() => {
          setDrawerOpen(false);
          setSelectedLog(null);
        }}
      />
    </div>
  );
};

export default ActivityLogsPage;
