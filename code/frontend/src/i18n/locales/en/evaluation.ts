export const evaluation = {
  tasks: {
    title: 'Task Progress',
    empty: 'This project has no tasks yet. Add new tasks to start executing the project plan.',
    all_done: 'Outstanding! All {{total}} tasks have been 100% completed.',
    healthy: 'Progress is on track: Completed {{done}}/{{total}} tasks ({{rate}}%), no overdue tasks.',
    warning_overdue: 'Attention needed: Completed {{done}}/{{total}} tasks ({{rate}}%), but {{overdue}} tasks are overdue.',
    in_progress: 'In progress: Completed {{done}}/{{total}} tasks ({{rate}}%), {{inProgress}} tasks currently underway.',
    low_rate: 'Behind schedule: Only {{rate}}% completed ({{done}}/{{total}} tasks), {{overdue}} overdue tasks require follow-up.',
  },
  roadmap: {
    title: 'Milestone Progress',
    empty: 'No roadmap or milestones established for this project yet.',
    all_done: 'All {{total}} roadmap milestones have been successfully completed!',
    healthy: 'Roadmap execution is on track: Completed {{done}}/{{total}} milestones ({{rate}}%).',
    warning_overdue: 'Milestone alert: {{overdue}} milestones are past their due dates.',
  },
  workload: {
    title: 'Team Workload Distribution',
    empty: 'No task assignment data available for team members.',
    overloaded: 'Some team members are assigned more than 5 concurrent tasks, consider rebalancing workload.',
    balanced: 'Workload is evenly balanced across all team members.',
  },
};
