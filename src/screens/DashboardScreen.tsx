import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock,
  Layers,
  Plus,
} from 'lucide-react';
import { Project, Task, TaskStatus, User } from '../types';
import {
  calculateTaskProgress,
  formatThaiDate,
  getOverdueDays,
  getRemainingDays,
} from '../utils/dateUtils';
import { TimelineCalendar } from '../components/TimelineCalendar';
import { TaskDrawer } from '../components/TaskDrawer';
import {
  Avatar,
  Button,
  Card,
  EmptyState,
  OverdueBadge,
  ProgressBar,
  StatusBadge,
  TASK_STATUS_CONFIG,
} from '../components/ui/DesignSystem';

interface DashboardScreenProps {
  currentUser: User;
  tasks: Task[];
  users: User[];
  projects: Project[];
  searchQuery: string;
  onCreateTask: () => void;
  onOpenTaskDetail: (taskId: string) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onUpdateManualProgress: (taskId: string, progress: number) => void;
  onChangeStatus: (taskId: string, status: TaskStatus) => void;
  onAddQuickNote: (taskId: string, content: string) => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  currentUser,
  tasks,
  users,
  projects,
  searchQuery,
  onCreateTask,
  onOpenTaskDetail,
  onToggleSubtask,
  onUpdateManualProgress,
  onChangeStatus,
  onAddQuickNote,
}) => {
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  const userMap = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);
  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const canFilterByAssignee = currentUser.role === 'manager' || currentUser.role === 'admin';

  // Department members available for manager/admin assignee filter
  const filterableUsers = useMemo(() => {
    if (currentUser.role === 'admin') return users.filter((u) => u.status === 'active');
    if (currentUser.role === 'manager') {
      return users.filter((u) => u.department === currentUser.department && u.status === 'active');
    }
    return [];
  }, [currentUser, users]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (canFilterByAssignee && assigneeFilter !== 'all' && t.assigneeId !== assigneeFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const proj = projectMap.get(t.projectId)?.name.toLowerCase() ?? '';
        const user = userMap.get(t.assigneeId)?.name.toLowerCase() ?? '';
        return (
          t.title.toLowerCase().includes(q) || proj.includes(q) || user.includes(q)
        );
      }
      return true;
    });
  }, [tasks, canFilterByAssignee, assigneeFilter, searchQuery, projectMap, userMap]);

  const stats = useMemo(() => {
    const total = filteredTasks.length;
    const notStarted = filteredTasks.filter((t) => t.status === 'not_started').length;
    const inProgress = filteredTasks.filter((t) => t.status === 'in_progress').length;
    const completed = filteredTasks.filter((t) => t.status === 'completed').length;
    const overdue = filteredTasks.filter((t) => getOverdueDays(t) > 0).length;
    const avgProgress =
      total === 0
        ? 0
        : Math.round(
            filteredTasks.reduce((sum, t) => sum + calculateTaskProgress(t), 0) / total
          );
    return { total, notStarted, inProgress, completed, overdue, avgProgress };
  }, [filteredTasks]);

  // Tasks due within 7 days (0..7 days remaining, not completed)
  const upcomingTasks = useMemo(() => {
    return filteredTasks
      .map((task) => ({ task, remaining: getRemainingDays(task) }))
      .filter((item) => item.remaining !== null && item.remaining <= 7)
      .sort((a, b) => (a.remaining ?? 99) - (b.remaining ?? 99));
  }, [filteredTasks]);

  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) ?? null,
    [tasks, selectedTaskId]
  );

  // SVG Donut chart geometry
  const donutRadius = 52;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const safeTotal = stats.total || 1;
  const completedArc = (stats.completed / safeTotal) * donutCircumference;
  const inProgressArc = (stats.inProgress / safeTotal) * donutCircumference;
  const notStartedArc = (stats.notStarted / safeTotal) * donutCircumference;

  return (
    <div className="space-y-6">
      {/* Top Greeting Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] sm:text-[26px] font-bold text-[#0F172A] leading-tight">
            สวัสดี, {currentUser.name}
          </h1>
          <p className="text-[14px] text-[#334155] mt-1">
            แผนก{currentUser.department} ·{' '}
            {currentUser.role === 'employee'
              ? 'ภาพรวมรายการงานที่คุณรับผิดชอบ'
              : currentUser.role === 'manager'
                ? `ภาพรวมงานทั้งหมดในแผนก${currentUser.department}`
                : 'ภาพรวมงานทุกแผนกในระบบ'}
            {' · '}วันพฤหัสบดีที่ 27 พฤศจิกายน 2569
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {canFilterByAssignee && (
            <div className="flex items-center gap-2">
              <label
                htmlFor="dashboard-assignee-filter"
                className="text-[13px] font-semibold text-[#334155] whitespace-nowrap"
              >
                ผู้รับผิดชอบ:
              </label>
              <select
                id="dashboard-assignee-filter"
                value={assigneeFilter}
                onChange={(e) => setAssigneeFilter(e.target.value)}
                className="min-h-[44px] px-3.5 rounded-xl bg-white border border-[#CBD5E1] text-[14px] text-[#0F172A] font-medium focus:border-[#4F46E5] outline-none cursor-pointer"
              >
                <option value="all">
                  {currentUser.role === 'manager' ? 'ทุกคนในแผนก' : 'พนักงานทุกคน'}
                </option>
                {filterableUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <Button
            variant="primary"
            icon={<Plus className="w-5 h-5" />}
            onClick={onCreateTask}
          >
            สร้างงานใหม่
          </Button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Card padding="md" className="flex items-center justify-between">
          <div>
            <p className="text-[14px] font-medium text-[#334155]">งานทั้งหมด</p>
            <p className="text-[32px] font-bold text-[#0F172A] tabular-nums mt-1">
              {stats.total}
            </p>
            {stats.overdue > 0 ? (
              <p className="text-[13px] font-semibold text-[#C81E1E] mt-1 inline-flex items-center gap-1 tabular-nums">
                <AlertTriangle className="w-3.5 h-3.5 text-[#E5484D]" />
                <span>เกินกำหนด {stats.overdue} งาน</span>
              </p>
            ) : (
              <p className="text-[13px] text-[#334155] mt-1">ไม่มีงานเกินกำหนด</p>
            )}
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center shrink-0">
            <Layers className="w-6 h-6" aria-hidden="true" />
          </div>
        </Card>

        <Card padding="md" className="flex items-center justify-between">
          <div>
            <p className="text-[14px] font-medium text-[#334155]">ยังไม่เริ่มดำเนินการ</p>
            <p className="text-[32px] font-bold text-[#334155] tabular-nums mt-1">
              {stats.notStarted}
            </p>
            <p className="text-[13px] text-[#475569] mt-1 tabular-nums">
              คิดเป็น {stats.total ? Math.round((stats.notStarted / stats.total) * 100) : 0}%
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#F1F5F9] text-[#475569] flex items-center justify-center shrink-0">
            <Circle className="w-6 h-6" aria-hidden="true" />
          </div>
        </Card>

        <Card padding="md" className="flex items-center justify-between">
          <div>
            <p className="text-[14px] font-medium text-[#334155]">กำลังดำเนินการ</p>
            <p className="text-[32px] font-bold text-[#B45309] tabular-nums mt-1">
              {stats.inProgress}
            </p>
            <p className="text-[13px] text-[#475569] mt-1 tabular-nums">
              คิดเป็น {stats.total ? Math.round((stats.inProgress / stats.total) * 100) : 0}%
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#FEF3C7] text-[#D97706] flex items-center justify-center shrink-0">
            <Clock className="w-6 h-6" aria-hidden="true" />
          </div>
        </Card>

        <Card padding="md" className="flex items-center justify-between">
          <div>
            <p className="text-[14px] font-medium text-[#334155]">เสร็จสิ้น</p>
            <p className="text-[32px] font-bold text-[#15803D] tabular-nums mt-1">
              {stats.completed}
            </p>
            <p className="text-[13px] text-[#475569] mt-1 tabular-nums">
              คิดเป็น {stats.total ? Math.round((stats.completed / stats.total) * 100) : 0}%
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
          </div>
        </Card>
      </div>

      {/* Empty State when user has zero tasks */}
      {filteredTasks.length === 0 ? (
        <EmptyState
          title="ยังไม่มีรายการงานในขณะนี้"
          description={
            searchQuery.trim()
              ? `ไม่พบรายการงานที่ตรงกับคำค้นหา "${searchQuery}"`
              : 'เริ่มต้นสร้างรายการงานแรกของคุณเพื่อติดตามความคืบหน้าและกำหนดส่งอย่างเป็นระบบ'
          }
          actionLabel="สร้างงานแรก"
          onAction={onCreateTask}
        />
      ) : (
        <>
          {/* Progress Overview + Donut Chart & Upcoming Deadlines (7 Days) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Overall Progress & Status Donut */}
            <Card padding="md" className="lg:col-span-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-4 mb-2">
                  <h2 className="text-[18px] font-bold text-[#0F172A]">
                    ภาพรวมความคืบหน้ารวม
                  </h2>
                  <span className="text-[22px] font-bold text-[#4F46E5] tabular-nums">
                    {stats.avgProgress}%
                  </span>
                </div>
                <p className="text-[13px] text-[#334155] mb-3">
                  คำนวณเฉลี่ยจากความสำเร็จของงานทั้งหมด {stats.total} รายการ
                </p>
                <ProgressBar value={stats.avgProgress} />
              </div>

              <div className="mt-6 pt-5 border-t border-[#EDEFF7] flex flex-col sm:flex-row items-center gap-6">
                {/* Donut Chart */}
                <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
                  <svg className="w-36 h-36 -rotate-90" viewBox="0 0 130 130" aria-label="กราฟสรุปสถานะงาน">
                    <circle
                      cx="65"
                      cy="65"
                      r={donutRadius}
                      fill="none"
                      stroke="#EDEFF7"
                      strokeWidth="16"
                    />
                    {stats.completed > 0 && (
                      <circle
                        cx="65"
                        cy="65"
                        r={donutRadius}
                        fill="none"
                        stroke="#16A34A"
                        strokeWidth="16"
                        strokeDasharray={`${completedArc} ${donutCircumference}`}
                        strokeDashoffset={0}
                      />
                    )}
                    {stats.inProgress > 0 && (
                      <circle
                        cx="65"
                        cy="65"
                        r={donutRadius}
                        fill="none"
                        stroke="#D97706"
                        strokeWidth="16"
                        strokeDasharray={`${inProgressArc} ${donutCircumference}`}
                        strokeDashoffset={-completedArc}
                      />
                    )}
                    {stats.notStarted > 0 && (
                      <circle
                        cx="65"
                        cy="65"
                        r={donutRadius}
                        fill="none"
                        stroke="#64748B"
                        strokeWidth="16"
                        strokeDasharray={`${notStartedArc} ${donutCircumference}`}
                        strokeDashoffset={-(completedArc + inProgressArc)}
                      />
                    )}
                  </svg>
                  <div className="absolute text-center">
                    <div className="text-[22px] font-bold text-[#0F172A] tabular-nums leading-none">
                      {stats.total}
                    </div>
                    <div className="text-[12px] text-[#334155] mt-1">งานทั้งหมด</div>
                  </div>
                </div>

                {/* Status Breakdown List */}
                <div className="flex-1 w-full space-y-3">
                  {(
                    [
                      { status: 'completed' as TaskStatus, count: stats.completed },
                      { status: 'in_progress' as TaskStatus, count: stats.inProgress },
                      { status: 'not_started' as TaskStatus, count: stats.notStarted },
                    ]
                  ).map((item) => {
                    const cfg = TASK_STATUS_CONFIG[item.status];
                    const pct = stats.total ? Math.round((item.count / stats.total) * 100) : 0;
                    return (
                      <div key={item.status} className="space-y-1">
                        <div className="flex items-center justify-between text-[14px]">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-3 h-3 rounded-full shrink-0"
                              style={{ backgroundColor: cfg.solidColor }}
                              aria-hidden="true"
                            />
                            <span className="font-medium text-[#0F172A]">{cfg.label}</span>
                          </div>
                          <span className="font-semibold text-[#1E293B] tabular-nums">
                            {item.count} งาน ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 bg-[#F1F5F9] rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${pct}%`, backgroundColor: cfg.solidColor }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </Card>

            {/* Upcoming Deadlines (Within 7 Days) */}
            <Card padding="md" className="lg:col-span-5 flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2">
                  <CalendarClock className="w-5 h-5 text-[#4F46E5]" aria-hidden="true" />
                  <h2 className="text-[18px] font-bold text-[#0F172A]">ใกล้ครบกำหนด</h2>
                </div>
                <span className="text-[13px] font-semibold text-[#334155] tabular-nums">
                  ภายใน 7 วัน ({upcomingTasks.length})
                </span>
              </div>

              {upcomingTasks.length === 0 ? (
                <div className="flex-1 flex items-center justify-center py-8 text-center text-[14px] text-[#334155]">
                  ไม่มีรายการงานที่จะครบกำหนดใน 7 วันข้างหน้า
                </div>
              ) : (
                <div className="space-y-3 flex-1 overflow-y-auto max-h-[260px] pr-1">
                  {upcomingTasks.map(({ task, remaining }) => {
                    const assignee = userMap.get(task.assigneeId);
                    const progress = calculateTaskProgress(task);
                    const isUrgent = (remaining ?? 7) <= 2;
                    return (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => setSelectedTaskId(task.id)}
                        className="w-full text-left p-3.5 rounded-xl bg-[#F5F6FB] hover:bg-[#EEF2FF] transition-colors cursor-pointer space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[14px] font-semibold text-[#0F172A] truncate">
                              {task.title}
                            </div>
                            <div className="text-[13px] text-[#334155] mt-0.5 tabular-nums">
                              กำหนดส่ง {formatThaiDate(task.dueDate)}
                            </div>
                          </div>
                          <span
                            className={`px-2.5 py-1 rounded-lg text-[13px] font-semibold whitespace-nowrap tabular-nums shrink-0 ${
                              isUrgent
                                ? 'bg-[#FEF2F2] text-[#C81E1E]'
                                : 'bg-[#FEF3C7] text-[#92400E]'
                            }`}
                          >
                            {remaining === 0 ? 'ครบกำหนดวันนี้' : `เหลือ ${remaining} วัน`}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          {assignee && (
                            <div className="flex items-center gap-2 min-w-0">
                              <Avatar
                                initials={assignee.initials}
                                name={assignee.name}
                                color={assignee.avatarColor}
                                size="sm"
                              />
                              <span className="text-[13px] text-[#1E293B] truncate">
                                {assignee.shortName}
                              </span>
                            </div>
                          )}
                          <div className="w-28 shrink-0">
                            <ProgressBar value={progress} status={task.status} showLabel />
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Also highlight overdue tasks clearly if any */}
              {stats.overdue > 0 && (
                <div className="mt-4 pt-3 border-t border-[#EDEFF7] space-y-2">
                  <div className="text-[13px] font-semibold text-[#C81E1E]">
                    งานที่เลยกำหนดส่งแล้ว
                  </div>
                  {filteredTasks
                    .filter((t) => getOverdueDays(t) > 0)
                    .slice(0, 2)
                    .map((task) => (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => setSelectedTaskId(task.id)}
                        className="w-full text-left px-3 py-2.5 rounded-xl bg-[#FEF2F2] hover:bg-[#FEE2E2] transition-colors flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <span className="text-[13px] font-semibold text-[#0F172A] truncate">
                          {task.title}
                        </span>
                        <OverdueBadge days={getOverdueDays(task)} />
                      </button>
                    ))}
                </div>
              )}
            </Card>
          </div>

          {/* Interactive Calendar Timeline */}
          <TimelineCalendar
            tasks={filteredTasks}
            users={users}
            projects={projects}
            onSelectTask={(task) => setSelectedTaskId(task.id)}
          />
        </>
      )}

      {/* Right Slide-Over Task Detail Drawer */}
      <TaskDrawer
        task={selectedTask}
        project={selectedTask ? projectMap.get(selectedTask.projectId) : undefined}
        assignee={selectedTask ? userMap.get(selectedTask.assigneeId) : undefined}
        onClose={() => setSelectedTaskId(null)}
        onToggleSubtask={onToggleSubtask}
        onUpdateManualProgress={onUpdateManualProgress}
        onChangeStatus={onChangeStatus}
        onAddQuickNote={onAddQuickNote}
        onOpenFullDetail={onOpenTaskDetail}
      />
    </div>
  );
};
