import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Circle,
  Clock,
  Eye,
  Layers,
} from 'lucide-react';
import { Department, Project, Task, User } from '../types';
import { calculateTaskProgress, getOverdueDays } from '../utils/dateUtils';
import { TimelineCalendar } from '../components/TimelineCalendar';
import { TaskDrawer } from '../components/TaskDrawer';
import { Card, OverdueBadge, ProgressBar } from '../components/ui/DesignSystem';

interface ExecutiveDashboardScreenProps {
  currentUser: User;
  tasks: Task[];
  users: User[];
  projects: Project[];
  departments: Department[];
  searchQuery: string;
  onOpenTaskDetail: (taskId: string) => void;
}

export const ExecutiveDashboardScreen: React.FC<ExecutiveDashboardScreenProps> = ({
  currentUser,
  tasks,
  users,
  projects,
  departments,
  searchQuery,
  onOpenTaskDetail,
}) => {
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  const userMap = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);
  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (selectedDepartment !== 'all' && t.department !== selectedDepartment) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const proj = projectMap.get(t.projectId)?.name.toLowerCase() ?? '';
        const assignee = userMap.get(t.assigneeId)?.name.toLowerCase() ?? '';
        return (
          t.title.toLowerCase().includes(q) ||
          proj.includes(q) ||
          assignee.includes(q) ||
          t.department.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [tasks, selectedDepartment, searchQuery, projectMap, userMap]);

  const stats = useMemo(() => {
    const total = filteredTasks.length;
    const notStarted = filteredTasks.filter((t) => t.status === 'not_started').length;
    const inProgress = filteredTasks.filter((t) => t.status === 'in_progress').length;
    const completed = filteredTasks.filter((t) => t.status === 'completed').length;
    const overdueCount = filteredTasks.filter((t) => getOverdueDays(t) > 0).length;
    return { total, notStarted, inProgress, completed, overdueCount };
  }, [filteredTasks]);

  // Department Progress Comparison
  const departmentComparison = useMemo(() => {
    return departments.map((dept) => {
      const deptTasks = tasks.filter((t) => t.department === dept.name);
      const avg =
        deptTasks.length === 0
          ? 0
          : Math.round(
              deptTasks.reduce((acc, t) => acc + calculateTaskProgress(t), 0) / deptTasks.length
            );
      const completed = deptTasks.filter((t) => t.status === 'completed').length;
      const overdue = deptTasks.filter((t) => getOverdueDays(t) > 0).length;
      return {
        department: dept.name,
        total: deptTasks.length,
        completed,
        overdue,
        avgProgress: avg,
      };
    });
  }, [departments, tasks]);

  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) ?? null,
    [tasks, selectedTaskId]
  );

  return (
    <div className="space-y-6">
      {/* Header Row (Read-Only Executive View — NO create/edit buttons) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] sm:text-[26px] font-bold text-[#0F172A]">
            แดชบอร์ดภาพรวมผู้บริหาร
          </h1>
          <p className="text-[14px] text-[#334155] mt-1">
            สวัสดี {currentUser.name} · ติดตามความคืบหน้าโครงการและผลการดำเนินงานทุกแผนก · 27 พฤศจิกายน 2569
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white text-[13px] font-semibold text-[#334155] shadow-xs">
            <Eye className="w-4 h-4 text-[#4F46E5]" />
            <span>สิทธิ์ผู้บริหาร (อ่านอย่างเดียว)</span>
          </span>
          {stats.overdueCount > 0 && (
            <span
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[13px] font-bold text-[#C81E1E] tabular-nums"
              role="status"
            >
              <AlertTriangle className="w-4 h-4 text-[#E5484D]" />
              <span>งานเกินกำหนด {stats.overdueCount} รายการ</span>
            </span>
          )}
        </div>
      </div>

      {/* Department Filter Tabs */}
      <div
        className="flex flex-wrap items-center gap-2 bg-white p-1.5 rounded-2xl shadow-xs"
        role="tablist"
        aria-label="กรองข้อมูลตามฝ่าย"
      >
        <button
          type="button"
          role="tab"
          aria-selected={selectedDepartment === 'all'}
          onClick={() => setSelectedDepartment('all')}
          className={`min-h-[44px] px-4 rounded-xl text-[14px] font-semibold transition-colors cursor-pointer ${
            selectedDepartment === 'all'
              ? 'bg-[#4F46E5] text-white shadow-sm'
              : 'text-[#334155] hover:bg-[#F5F6FB]'
          }`}
        >
          ทุกฝ่าย ({tasks.length})
        </button>
        {departments.map((dept) => {
          const count = tasks.filter((t) => t.department === dept.name).length;
          const active = selectedDepartment === dept.name;
          return (
            <button
              key={dept.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedDepartment(dept.name)}
              className={`min-h-[44px] px-4 rounded-xl text-[14px] font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#4F46E5] text-white shadow-sm'
                  : 'text-[#334155] hover:bg-[#F5F6FB]'
              }`}
            >
              {dept.name} ({count})
            </button>
          );
        })}
      </div>

      {/* 4 Summary Cards (Unified Status Colors + Separate Overdue Warning) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Card padding="md" className="flex items-center justify-between">
          <div>
            <p className="text-[14px] font-medium text-[#334155]">งานทั้งหมด</p>
            <p className="text-[32px] font-bold text-[#0F172A] tabular-nums mt-1">
              {stats.total}
            </p>
            {stats.overdueCount > 0 ? (
              <div className="mt-1.5">
                <OverdueBadge days={stats.overdueCount} className="hidden" />
                <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#C81E1E] tabular-nums">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#E5484D]" />
                  <span>เกินกำหนด {stats.overdueCount} งาน</span>
                </span>
              </div>
            ) : (
              <p className="text-[13px] text-[#334155] mt-1">ทุกงานอยู่ในกำหนดเวลา</p>
            )}
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center shrink-0">
            <Layers className="w-6 h-6" />
          </div>
        </Card>

        <Card padding="md" className="flex items-center justify-between">
          <div>
            <p className="text-[14px] font-medium text-[#334155]">ยังไม่เริ่มดำเนินการ</p>
            <p className="text-[32px] font-bold text-[#334155] tabular-nums mt-1">
              {stats.notStarted}
            </p>
            <p className="text-[13px] text-[#475569] mt-1 tabular-nums">
              {stats.total ? Math.round((stats.notStarted / stats.total) * 100) : 0}% ของทั้งหมด
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#F1F5F9] text-[#475569] flex items-center justify-center shrink-0">
            <Circle className="w-6 h-6" />
          </div>
        </Card>

        <Card padding="md" className="flex items-center justify-between">
          <div>
            <p className="text-[14px] font-medium text-[#334155]">กำลังดำเนินการ</p>
            <p className="text-[32px] font-bold text-[#B45309] tabular-nums mt-1">
              {stats.inProgress}
            </p>
            <p className="text-[13px] text-[#475569] mt-1 tabular-nums">
              {stats.total ? Math.round((stats.inProgress / stats.total) * 100) : 0}% ของทั้งหมด
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#FEF3C7] text-[#D97706] flex items-center justify-center shrink-0">
            <Clock className="w-6 h-6" />
          </div>
        </Card>

        <Card padding="md" className="flex items-center justify-between">
          <div>
            <p className="text-[14px] font-medium text-[#334155]">เสร็จสิ้น</p>
            <p className="text-[32px] font-bold text-[#15803D] tabular-nums mt-1">
              {stats.completed}
            </p>
            <p className="text-[13px] text-[#475569] mt-1 tabular-nums">
              {stats.total ? Math.round((stats.completed / stats.total) * 100) : 0}% ของทั้งหมด
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </Card>
      </div>

      {/* Department Progress Comparison Card */}
      <Card padding="md">
        <div className="flex items-center gap-2.5 mb-5">
          <Building2 className="w-5 h-5 text-[#4F46E5]" />
          <div>
            <h2 className="text-[18px] font-bold text-[#0F172A]">
              เปรียบเทียบความคืบหน้ารายฝ่าย
            </h2>
            <p className="text-[13px] text-[#334155]">
              แสดงเปอร์เซ็นต์ความคืบหน้าเฉลี่ย จำนวนงานที่เสร็จสิ้น และงานที่เกินกำหนดของแต่ละแผนก
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {departmentComparison.map((row) => {
            const isSelected = selectedDepartment === row.department;
            return (
              <button
                key={row.department}
                type="button"
                onClick={() =>
                  setSelectedDepartment(isSelected ? 'all' : row.department)
                }
                className={`text-left p-4 rounded-2xl transition-all cursor-pointer border ${
                  isSelected
                    ? 'bg-[#EEF2FF] border-[#4F46E5]'
                    : 'bg-[#F5F6FB] border-transparent hover:bg-[#EDEFF7]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[15px] font-bold text-[#0F172A]">
                    ฝ่าย{row.department}
                  </span>
                  <span className="text-[18px] font-bold text-[#4F46E5] tabular-nums">
                    {row.avgProgress}%
                  </span>
                </div>
                <ProgressBar value={row.avgProgress} />
                <div className="mt-3 flex items-center justify-between text-[13px] text-[#334155] tabular-nums">
                  <span>
                    เสร็จ {row.completed}/{row.total} งาน
                  </span>
                  {row.overdue > 0 && (
                    <span className="font-semibold text-[#C81E1E]">
                      เกินกำหนด {row.overdue}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Read-Only Project & Task Timeline */}
      <TimelineCalendar
        title="ตารางเวลาโครงการและงานทุกฝ่าย"
        subtitle="โหมดอ่านอย่างเดียวสำหรับผู้บริหาร — คลิกแถบงานเพื่อดูความคืบหน้าและรายละเอียดเพิ่มเติม"
        tasks={filteredTasks}
        users={users}
        projects={projects}
        showProjectGrouping
        onSelectTask={(task) => setSelectedTaskId(task.id)}
      />

      {/* Read-Only Slide-Over Drawer */}
      <TaskDrawer
        task={selectedTask}
        project={selectedTask ? projectMap.get(selectedTask.projectId) : undefined}
        assignee={selectedTask ? userMap.get(selectedTask.assigneeId) : undefined}
        readOnly
        onClose={() => setSelectedTaskId(null)}
        onToggleSubtask={() => {}}
        onUpdateManualProgress={() => {}}
        onChangeStatus={() => {}}
        onAddQuickNote={() => {}}
        onOpenFullDetail={onOpenTaskDetail}
      />
    </div>
  );
};
