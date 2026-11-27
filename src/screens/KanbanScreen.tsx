import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Columns3,
  GripVertical,
  List,
  Plus,
} from 'lucide-react';
import { Priority, Project, Task, TaskStatus, User } from '../types';
import {
  calculateTaskProgress,
  formatThaiDate,
  getOverdueDays,
} from '../utils/dateUtils';
import {
  ApprovalBadge,
  Avatar,
  Button,
  Card,
  EmptyState,
  OverdueBadge,
  PriorityBadge,
  ProgressBar,
  StatusBadge,
  TASK_STATUS_CONFIG,
} from '../components/ui/DesignSystem';

interface KanbanScreenProps {
  currentUser: User;
  tasks: Task[];
  users: User[];
  projects: Project[];
  searchQuery: string;
  onCreateTask: () => void;
  onOpenTaskDetail: (taskId: string) => void;
  onChangeStatus: (taskId: string, status: TaskStatus) => void;
}

const COLUMNS: TaskStatus[] = ['not_started', 'in_progress', 'completed'];

export const KanbanScreen: React.FC<KanbanScreenProps> = ({
  currentUser,
  tasks,
  users,
  projects,
  searchQuery,
  onCreateTask,
  onOpenTaskDetail,
  onChangeStatus,
}) => {
  const [viewMode, setViewMode] = useState<'board' | 'table'>('board');
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);

  const userMap = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);
  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const canFilterAssignee = currentUser.role !== 'employee';
  const filterableUsers = useMemo(() => {
    if (currentUser.role === 'manager') {
      return users.filter((u) => u.department === currentUser.department && u.status === 'active');
    }
    return users.filter((u) => u.status === 'active');
  }, [currentUser, users]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (projectFilter !== 'all' && t.projectId !== projectFilter) return false;
      if (canFilterAssignee && assigneeFilter !== 'all' && t.assigneeId !== assigneeFilter) {
        return false;
      }
      if (priorityFilter !== 'all' && t.priority !== (priorityFilter as Priority)) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const proj = projectMap.get(t.projectId)?.name.toLowerCase() ?? '';
        const assignee = userMap.get(t.assigneeId)?.name.toLowerCase() ?? '';
        return (
          t.title.toLowerCase().includes(q) ||
          proj.includes(q) ||
          assignee.includes(q)
        );
      }
      return true;
    });
  }, [
    tasks,
    projectFilter,
    canFilterAssignee,
    assigneeFilter,
    priorityFilter,
    searchQuery,
    projectMap,
    userMap,
  ]);

  const handleDropOnColumn = (columnStatus: TaskStatus) => {
    if (draggedTaskId) {
      const task = tasks.find((t) => t.id === draggedTaskId);
      if (task && task.status !== columnStatus) {
        onChangeStatus(draggedTaskId, columnStatus);
      }
    }
    setDraggedTaskId(null);
    setDragOverColumn(null);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-bold text-[#0F172A]">กระดานติดตามงาน</h1>
          <p className="text-[14px] text-[#334155] mt-1">
            ลากการ์ดงานข้ามคอลัมน์เพื่ออัปเดตสถานะ หรือคลิกการ์ดเพื่อเปิดรายละเอียดและงานย่อย
          </p>
        </div>

        <Button variant="primary" icon={<Plus className="w-5 h-5" />} onClick={onCreateTask}>
          สร้างงานใหม่
        </Button>
      </div>

      {/* Filter Toolbar & View Switcher */}
      <Card padding="sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            {/* Project Filter */}
            <select
              aria-label="กรองตามโครงการ"
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="min-h-[44px] px-3.5 rounded-xl bg-[#F5F6FB] border border-[#E2E8F0] text-[14px] text-[#0F172A] font-medium focus:bg-white focus:border-[#4F46E5] outline-none cursor-pointer"
            >
              <option value="all">ทุกโครงการ</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  โครงการ: {p.name}
                </option>
              ))}
            </select>

            {/* Assignee Filter */}
            {canFilterAssignee && (
              <select
                aria-label="กรองตามผู้รับผิดชอบ"
                value={assigneeFilter}
                onChange={(e) => setAssigneeFilter(e.target.value)}
                className="min-h-[44px] px-3.5 rounded-xl bg-[#F5F6FB] border border-[#E2E8F0] text-[14px] text-[#0F172A] font-medium focus:bg-white focus:border-[#4F46E5] outline-none cursor-pointer"
              >
                <option value="all">ผู้รับผิดชอบทุกคน</option>
                {filterableUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.department})
                  </option>
                ))}
              </select>
            )}

            {/* Priority Filter */}
            <select
              aria-label="กรองตามระดับความสำคัญ"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="min-h-[44px] px-3.5 rounded-xl bg-[#F5F6FB] border border-[#E2E8F0] text-[14px] text-[#0F172A] font-medium focus:bg-white focus:border-[#4F46E5] outline-none cursor-pointer"
            >
              <option value="all">ความสำคัญทุกระดับ</option>
              <option value="high">สำคัญ: สูง</option>
              <option value="medium">สำคัญ: กลาง</option>
              <option value="low">สำคัญ: ต่ำ</option>
            </select>

            {(projectFilter !== 'all' ||
              assigneeFilter !== 'all' ||
              priorityFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setProjectFilter('all');
                  setAssigneeFilter('all');
                  setPriorityFilter('all');
                }}
                className="min-h-[44px] px-3 text-[13px] font-semibold text-[#4F46E5] hover:bg-[#EEF2FF] rounded-xl cursor-pointer"
              >
                ล้างตัวกรอง
              </button>
            )}
          </div>

          {/* View Switcher: กระดาน / ตารางรายการ */}
          <div
            className="inline-flex items-center bg-[#F5F6FB] p-1 rounded-xl self-start lg:self-auto"
            role="tablist"
            aria-label="มุมมองรายการงาน"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'board'}
              onClick={() => setViewMode('board')}
              className={`min-h-[40px] px-4 rounded-lg text-[14px] font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                viewMode === 'board'
                  ? 'bg-[#4F46E5] text-white shadow-sm'
                  : 'text-[#334155] hover:text-[#0F172A]'
              }`}
            >
              <Columns3 className="w-4 h-4" />
              <span>กระดาน</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'table'}
              onClick={() => setViewMode('table')}
              className={`min-h-[40px] px-4 rounded-lg text-[14px] font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-[#4F46E5] text-white shadow-sm'
                  : 'text-[#334155] hover:text-[#0F172A]'
              }`}
            >
              <List className="w-4 h-4" />
              <span>รายการตาราง</span>
            </button>
          </div>
        </div>
      </Card>

      {/* Content: Empty / Board / Table */}
      {filteredTasks.length === 0 ? (
        <EmptyState
          title="ไม่พบรายการงานตามเงื่อนไขที่เลือก"
          description="ลองปรับเปลี่ยนตัวกรองโครงการ ผู้รับผิดชอบ หรือสร้างรายการงานใหม่ได้เลย"
          actionLabel="สร้างงานใหม่"
          onAction={onCreateTask}
        />
      ) : viewMode === 'board' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {COLUMNS.map((status) => {
            const cfg = TASK_STATUS_CONFIG[status];
            const Icon = cfg.Icon;
            const colTasks = filteredTasks.filter((t) => t.status === status);
            const isDragTarget = dragOverColumn === status;

            return (
              <section
                key={status}
                aria-label={cfg.label}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverColumn !== status) setDragOverColumn(status);
                }}
                onDragLeave={() => {
                  if (dragOverColumn === status) setDragOverColumn(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDropOnColumn(status);
                }}
                className={`rounded-2xl p-4 transition-colors min-h-[420px] ${
                  isDragTarget
                    ? 'bg-[#EEF2FF] ring-2 ring-[#4F46E5] ring-dashed'
                    : 'bg-[#EBEEF7]/75'
                }`}
              >
                {/* Column Header */}
                <div className="flex items-center justify-between gap-2 mb-4 px-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center ${cfg.bg} ${cfg.text}`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <h2 className="text-[16px] font-bold text-[#0F172A]">{cfg.label}</h2>
                  </div>
                  <span className="min-w-[28px] h-7 px-2 rounded-lg bg-white text-[#1E293B] text-[13px] font-bold flex items-center justify-center tabular-nums shadow-xs">
                    {colTasks.length}
                  </span>
                </div>

                {/* Cards Stack */}
                <div className="space-y-3.5">
                  {colTasks.length === 0 ? (
                    <div className="py-10 px-4 text-center rounded-xl border border-dashed border-[#CBD5E1] text-[13px] text-[#475569]">
                      ลากการ์ดงานมาวางในคอลัมน์นี้ได้
                    </div>
                  ) : (
                    colTasks.map((task) => {
                      const project = projectMap.get(task.projectId);
                      const assignee = userMap.get(task.assigneeId);
                      const progress = calculateTaskProgress(task);
                      const overdue = getOverdueDays(task);
                      const isDragging = draggedTaskId === task.id;

                      return (
                        <article
                          key={task.id}
                          draggable
                          onDragStart={(e) => {
                            setDraggedTaskId(task.id);
                            e.dataTransfer.effectAllowed = 'move';
                          }}
                          onDragEnd={() => {
                            setDraggedTaskId(null);
                            setDragOverColumn(null);
                          }}
                          className={`bg-white rounded-2xl p-4 shadow-[0_2px_10px_rgba(30,27,75,0.06)] hover:shadow-[0_6px_18px_rgba(30,27,75,0.1)] transition-all space-y-3 ${
                            isDragging ? 'opacity-50 scale-[0.98]' : ''
                          }`}
                        >
                          {/* Top Row: Project name & Drag grip */}
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[13px] font-medium text-[#4F46E5] truncate">
                              {project?.name ?? '-'}
                            </span>
                            <span
                              className="text-[#64748B] cursor-grab active:cursor-grabbing p-1"
                              title="ลากเพื่อย้ายสถานะ"
                              aria-hidden="true"
                            >
                              <GripVertical className="w-4 h-4" />
                            </span>
                          </div>

                          {/* Task Title (Clickable) */}
                          <div>
                            <button
                              type="button"
                              onClick={() => onOpenTaskDetail(task.id)}
                              className="text-left text-[15px] font-bold text-[#0F172A] hover:text-[#4F46E5] transition-colors leading-snug cursor-pointer"
                            >
                              {task.title}
                            </button>
                          </div>

                          {/* Badges: Priority, Approval, Overdue */}
                          <div className="flex flex-wrap items-center gap-1.5">
                            <PriorityBadge priority={task.priority} />
                            <ApprovalBadge status={task.approvalStatus} />
                            <OverdueBadge days={overdue} />
                          </div>

                          {/* Progress Bar */}
                          <div className="pt-1">
                            <div className="flex items-center justify-between text-[13px] text-[#334155] mb-1.5">
                              <span>
                                {task.subtasks.length > 0
                                  ? `งานย่อย ${task.subtasks.filter((s) => s.completed).length}/${task.subtasks.length}`
                                  : 'ความคืบหน้า'}
                              </span>
                              <span className="font-semibold text-[#0F172A] tabular-nums">
                                {progress}%
                              </span>
                            </div>
                            <ProgressBar value={progress} status={task.status} />
                          </div>

                          {/* Footer: Assignee & Due Date + Keyboard status move */}
                          <div className="pt-2.5 border-t border-[#F1F5F9] flex items-center justify-between gap-2">
                            {assignee && (
                              <div className="flex items-center gap-2 min-w-0">
                                <Avatar
                                  initials={assignee.initials}
                                  name={assignee.name}
                                  color={assignee.avatarColor}
                                  size="sm"
                                />
                                <span className="text-[13px] font-medium text-[#1E293B] truncate">
                                  {assignee.shortName}
                                </span>
                              </div>
                            )}

                            <div className="flex items-center gap-1.5 text-[13px] text-[#334155] tabular-nums shrink-0">
                              <Calendar className="w-3.5 h-3.5 text-[#475569]" aria-hidden="true" />
                              <span>{formatThaiDate(task.dueDate, true)}</span>
                            </div>
                          </div>

                          {/* Keyboard-accessible quick status change */}
                          <div className="pt-1">
                            <label className="sr-only" htmlFor={`move-${task.id}`}>
                              เปลี่ยนสถานะงาน {task.title}
                            </label>
                            <select
                              id={`move-${task.id}`}
                              value={task.status}
                              onChange={(e) =>
                                onChangeStatus(task.id, e.target.value as TaskStatus)
                              }
                              className="w-full min-h-[38px] px-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[13px] text-[#334155] font-medium focus:border-[#4F46E5] outline-none cursor-pointer"
                            >
                              <option value="not_started">ย้ายไป: ยังไม่เริ่มดำเนินการ</option>
                              <option value="in_progress">ย้ายไป: กำลังดำเนินการ</option>
                              <option value="completed">ย้ายไป: เสร็จสิ้น</option>
                            </select>
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        /* Table View Mode */
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[900px]">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[13px] font-semibold text-[#334155]">
                  <th className="py-3.5 px-5">ชื่องาน / โครงการ</th>
                  <th className="py-3.5 px-4">ผู้รับผิดชอบ</th>
                  <th className="py-3.5 px-4">ความสำคัญ</th>
                  <th className="py-3.5 px-4">สถานะงาน</th>
                  <th className="py-3.5 px-4">ความคืบหน้า</th>
                  <th className="py-3.5 px-4">วันกำหนดส่ง</th>
                  <th className="py-3.5 px-5 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-[14px]">
                {filteredTasks.map((task) => {
                  const project = projectMap.get(task.projectId);
                  const assignee = userMap.get(task.assigneeId);
                  const progress = calculateTaskProgress(task);
                  const overdue = getOverdueDays(task);
                  return (
                    <tr key={task.id} className="hover:bg-[#F8FAFC] transition-colors">
                      <td className="py-4 px-5">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenTaskDetail(task.id)}
                            className="font-semibold text-[#0F172A] hover:text-[#4F46E5] text-left cursor-pointer"
                          >
                            {task.title}
                          </button>
                          <ApprovalBadge status={task.approvalStatus} />
                          <OverdueBadge days={overdue} />
                        </div>
                        <div className="text-[13px] text-[#334155] mt-0.5">
                          โครงการ: {project?.name ?? '-'}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        {assignee && (
                          <div className="flex items-center gap-2.5">
                            <Avatar
                              initials={assignee.initials}
                              name={assignee.name}
                              color={assignee.avatarColor}
                              size="sm"
                            />
                            <div>
                              <div className="font-medium text-[#0F172A]">{assignee.shortName}</div>
                              <div className="text-[12px] text-[#334155]">{assignee.department}</div>
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <PriorityBadge priority={task.priority} />
                      </td>
                      <td className="py-4 px-4">
                        <StatusBadge status={task.status} />
                      </td>
                      <td className="py-4 px-4 w-44">
                        <ProgressBar value={progress} status={task.status} showLabel />
                      </td>
                      <td className="py-4 px-4 tabular-nums text-[#1E293B]">
                        {formatThaiDate(task.dueDate)}
                      </td>
                      <td className="py-4 px-5 text-right">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => onOpenTaskDetail(task.id)}
                        >
                          ดูรายละเอียด
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
};
