import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  BarChart3,
  Download,
  Filter,
} from 'lucide-react';
import { Department, Project, Task, User } from '../types';
import {
  calculateTaskProgress,
  formatThaiDate,
  getOverdueDays,
} from '../utils/dateUtils';
import {
  Avatar,
  Button,
  Card,
  EmptyState,
  OverdueBadge,
  ProgressBar,
  SkeletonLoader,
  StatusBadge,
} from '../components/ui/DesignSystem';

interface ReportsScreenProps {
  currentUser: User;
  tasks: Task[];
  users: User[];
  projects: Project[];
  departments: Department[];
  onOpenTaskDetail: (taskId: string) => void;
  onExportSuccess: (message: string) => void;
}

type SortKey = 'assignee' | 'project' | 'title' | 'subtasks' | 'status' | 'progress';

export const ReportsScreen: React.FC<ReportsScreenProps> = ({
  currentUser,
  tasks,
  users,
  projects,
  departments,
  onOpenTaskDetail,
  onExportSuccess,
}) => {
  const [period, setPeriod] = useState<'month' | 'quarter' | 'custom'>('month');
  const [customStart, setCustomStart] = useState('2026-11-01');
  const [customEnd, setCustomEnd] = useState('2026-12-31');
  const [deptFilter, setDeptFilter] = useState<string>(
    currentUser.role === 'manager' ? currentUser.department : 'all'
  );
  const [assigneeFilter, setAssigneeFilter] = useState<string>(
    currentUser.role === 'employee' ? currentUser.id : 'all'
  );

  // Applied filter snapshot updated when pressing "แสดงรายงาน"
  const [applied, setApplied] = useState({
    period: 'month' as 'month' | 'quarter' | 'custom',
    customStart: '2026-11-01',
    customEnd: '2026-12-31',
    deptFilter: currentUser.role === 'manager' ? currentUser.department : 'all',
    assigneeFilter: currentUser.role === 'employee' ? currentUser.id : 'all',
  });

  const [isLoadingReport, setIsLoadingReport] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('progress');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const userMap = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);
  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const handleApplyReport = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoadingReport(true);
    window.setTimeout(() => {
      setApplied({
        period,
        customStart,
        customEnd,
        deptFilter,
        assigneeFilter,
      });
      setIsLoadingReport(false);
    }, 350);
  };

  const reportTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (applied.deptFilter !== 'all' && t.department !== applied.deptFilter) return false;
      if (applied.assigneeFilter !== 'all' && t.assigneeId !== applied.assigneeFilter) return false;

      if (applied.period === 'month') {
        // November 2569 overlap
        if (t.dueDate < '2026-11-01' || t.startDate > '2026-11-30') return false;
      } else if (applied.period === 'quarter') {
        // Q4 2569 (Oct - Dec 2026)
        if (t.dueDate < '2026-10-01' || t.startDate > '2026-12-31') return false;
      } else if (applied.period === 'custom') {
        if (applied.customStart && t.dueDate < applied.customStart) return false;
        if (applied.customEnd && t.startDate > applied.customEnd) return false;
      }

      return true;
    });
  }, [tasks, applied]);

  const sortedTasks = useMemo(() => {
    const statusOrder = { not_started: 0, in_progress: 1, completed: 2 };
    const list = [...reportTasks];
    list.sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case 'assignee':
          cmp = (userMap.get(a.assigneeId)?.name ?? '').localeCompare(
            userMap.get(b.assigneeId)?.name ?? '',
            'th'
          );
          break;
        case 'project':
          cmp = (projectMap.get(a.projectId)?.name ?? '').localeCompare(
            projectMap.get(b.projectId)?.name ?? '',
            'th'
          );
          break;
        case 'title':
          cmp = a.title.localeCompare(b.title, 'th');
          break;
        case 'subtasks':
          cmp = a.subtasks.length - b.subtasks.length;
          break;
        case 'status':
          cmp = statusOrder[a.status] - statusOrder[b.status];
          break;
        case 'progress':
          cmp = calculateTaskProgress(a) - calculateTaskProgress(b);
          break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return list;
  }, [reportTasks, sortKey, sortDir, userMap, projectMap]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const summary = useMemo(() => {
    const total = reportTasks.length;
    const notStarted = reportTasks.filter((t) => t.status === 'not_started').length;
    const inProgress = reportTasks.filter((t) => t.status === 'in_progress').length;
    const completed = reportTasks.filter((t) => t.status === 'completed').length;
    const overdue = reportTasks.filter((t) => getOverdueDays(t) > 0).length;
    const overallProgress =
      total === 0
        ? 0
        : Math.round(
            reportTasks.reduce((sum, t) => sum + calculateTaskProgress(t), 0) / total
          );
    return { total, notStarted, inProgress, completed, overdue, overallProgress };
  }, [reportTasks]);

  const projectSummaries = useMemo(() => {
    return projects
      .map((proj) => {
        const projTasks = reportTasks.filter((t) => t.projectId === proj.id);
        if (projTasks.length === 0) return null;
        const avg = Math.round(
          projTasks.reduce((sum, t) => sum + calculateTaskProgress(t), 0) / projTasks.length
        );
        const done = projTasks.filter((t) => t.status === 'completed').length;
        return { project: proj, count: projTasks.length, done, avg };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [projects, reportTasks]);

  const handleExportCSV = () => {
    const headers = [
      'ผู้รับผิดชอบ',
      'แผนก',
      'โครงการ',
      'ชื่องาน',
      'งานย่อย',
      'สถานะงาน',
      'ความสำเร็จ (%)',
      'วันกำหนดส่ง',
    ];
    const statusText = {
      not_started: 'ยังไม่เริ่มดำเนินการ',
      in_progress: 'กำลังดำเนินการ',
      completed: 'เสร็จสิ้น',
    };
    const rows = sortedTasks.map((t) => {
      const u = userMap.get(t.assigneeId);
      const p = projectMap.get(t.projectId);
      const stLabel =
        t.subtasks.length > 0
          ? `${t.subtasks.filter((s) => s.completed).length}/${t.subtasks.length}`
          : 'ไม่มีงานย่อย';
      return [
        u?.name ?? '-',
        t.department,
        p?.name ?? '-',
        t.title,
        stLabel,
        statusText[t.status],
        `${calculateTaskProgress(t)}%`,
        formatThaiDate(t.dueDate),
      ];
    });

    const csvContent =
      '\uFEFF' +
      [headers, ...rows]
        .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `รายงานสรุปผลงาน_27พย2569.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    onExportSuccess('ส่งออกไฟล์รายงาน (CSV) เรียบร้อยแล้ว');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <BarChart3 className="w-6 h-6 text-[#4F46E5]" />
            <h1 className="text-[24px] font-bold text-[#0F172A]">รายงานสรุปผล</h1>
          </div>
          <p className="text-[14px] text-[#334155] mt-1">
            ตรวจสอบสรุปความคืบหน้าโครงการ รายการงาน และส่งออกไฟล์สำหรับนำเสนอผู้บริหาร
          </p>
        </div>

        <Button
          variant="secondary"
          icon={<Download className="w-4 h-4" />}
          disabled={sortedTasks.length === 0}
          onClick={handleExportCSV}
        >
          ส่งออกรายงาน (CSV)
        </Button>
      </div>

      {/* Filter Bar */}
      <Card padding="md">
        <form onSubmit={handleApplyReport} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Period */}
            <div>
              <label
                htmlFor="report-period"
                className="block text-[13px] font-semibold text-[#334155] mb-1.5"
              >
                ช่วงเวลา
              </label>
              <select
                id="report-period"
                value={period}
                onChange={(e) => setPeriod(e.target.value as 'month' | 'quarter' | 'custom')}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBD5E1] bg-white text-[14px] text-[#0F172A] focus:border-[#4F46E5] outline-none cursor-pointer"
              >
                <option value="month">เดือนนี้ (พฤศจิกายน 2569)</option>
                <option value="quarter">ไตรมาส 4 (ต.ค. – ธ.ค. 2569)</option>
                <option value="custom">กำหนดช่วงวันที่เอง</option>
              </select>
            </div>

            {/* Department */}
            <div>
              <label
                htmlFor="report-dept"
                className="block text-[13px] font-semibold text-[#334155] mb-1.5"
              >
                แผนก
              </label>
              <select
                id="report-dept"
                disabled={currentUser.role === 'employee' || currentUser.role === 'manager'}
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBD5E1] bg-white text-[14px] text-[#0F172A] disabled:bg-[#F5F6FB] disabled:text-[#475569] focus:border-[#4F46E5] outline-none cursor-pointer"
              >
                <option value="all">ทุกแผนก</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.name}>
                    แผนก{d.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Assignee */}
            <div>
              <label
                htmlFor="report-assignee"
                className="block text-[13px] font-semibold text-[#334155] mb-1.5"
              >
                ผู้รับผิดชอบ
              </label>
              <select
                id="report-assignee"
                disabled={currentUser.role === 'employee'}
                value={assigneeFilter}
                onChange={(e) => setAssigneeFilter(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBD5E1] bg-white text-[14px] text-[#0F172A] disabled:bg-[#F5F6FB] disabled:text-[#475569] focus:border-[#4F46E5] outline-none cursor-pointer"
              >
                <option value="all">ผู้รับผิดชอบทุกคน</option>
                {users
                  .filter(
                    (u) =>
                      u.status === 'active' &&
                      u.role !== 'executive' &&
                      (deptFilter === 'all' || u.department === deptFilter)
                  )
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.department})
                    </option>
                  ))}
              </select>
            </div>

            {/* Apply Button */}
            <div className="flex items-end">
              <Button
                type="submit"
                variant="primary"
                className="w-full"
                icon={<Filter className="w-4 h-4" />}
              >
                แสดงรายงาน
              </Button>
            </div>
          </div>

          {period === 'custom' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#EDEFF7]">
              <div>
                <label
                  htmlFor="custom-start"
                  className="block text-[13px] font-semibold text-[#334155] mb-1"
                >
                  ตั้งแต่วันที่
                </label>
                <input
                  id="custom-start"
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBD5E1] text-[14px] tabular-nums"
                />
              </div>
              <div>
                <label
                  htmlFor="custom-end"
                  className="block text-[13px] font-semibold text-[#334155] mb-1"
                >
                  ถึงวันที่
                </label>
                <input
                  id="custom-end"
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBD5E1] text-[14px] tabular-nums"
                />
              </div>
            </div>
          )}
        </form>
      </Card>

      {/* Loading Skeleton State */}
      {isLoadingReport ? (
        <SkeletonLoader rows={5} />
      ) : (
        <>
          {/* Summary Counts by Status */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card padding="sm">
              <div className="text-[13px] text-[#334155]">งานทั้งหมดในรายงาน</div>
              <div className="text-[26px] font-bold text-[#0F172A] tabular-nums mt-1">
                {summary.total} งาน
              </div>
            </Card>
            <Card padding="sm">
              <div className="text-[13px] text-[#334155]">ยังไม่เริ่มดำเนินการ</div>
              <div className="text-[26px] font-bold text-[#475569] tabular-nums mt-1">
                {summary.notStarted} งาน
              </div>
            </Card>
            <Card padding="sm">
              <div className="text-[13px] text-[#334155]">กำลังดำเนินการ</div>
              <div className="text-[26px] font-bold text-[#B45309] tabular-nums mt-1">
                {summary.inProgress} งาน
              </div>
            </Card>
            <Card padding="sm">
              <div className="text-[13px] text-[#334155]">เสร็จสิ้น</div>
              <div className="text-[26px] font-bold text-[#15803D] tabular-nums mt-1">
                {summary.completed} งาน
              </div>
            </Card>
          </div>

          {sortedTasks.length === 0 ? (
            <EmptyState
              title="ไม่พบข้อมูลรายงานตามเงื่อนไขที่เลือก"
              description="ลองขยายช่วงเวลาหรือเปลี่ยนแผนก/ผู้รับผิดชอบ แล้วกดปุ่มแสดงรายงานอีกครั้ง"
            />
          ) : (
            <>
              {/* Sortable Data Table */}
              <Card padding="none" className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[860px]">
                    <thead>
                      <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[13px] font-semibold text-[#334155]">
                        {(
                          [
                            { key: 'assignee' as SortKey, label: 'ผู้รับผิดชอบ' },
                            { key: 'project' as SortKey, label: 'โครงการ' },
                            { key: 'title' as SortKey, label: 'ชื่องาน' },
                            { key: 'subtasks' as SortKey, label: 'งานย่อย' },
                            { key: 'status' as SortKey, label: 'สถานะ' },
                            { key: 'progress' as SortKey, label: 'ความสำเร็จ' },
                          ]
                        ).map((col) => (
                          <th key={col.key} className="py-3.5 px-4 first:pl-6 last:pr-6">
                            <button
                              type="button"
                              onClick={() => toggleSort(col.key)}
                              className="inline-flex items-center gap-1.5 font-semibold text-[#334155] hover:text-[#4F46E5] cursor-pointer"
                            >
                              <span>{col.label}</span>
                              <ArrowUpDown
                                className={`w-3.5 h-3.5 ${
                                  sortKey === col.key ? 'text-[#4F46E5]' : 'text-[#94A3B8]'
                                }`}
                              />
                            </button>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9] text-[14px]">
                      {sortedTasks.map((task) => {
                        const assignee = userMap.get(task.assigneeId);
                        const project = projectMap.get(task.projectId);
                        const progress = calculateTaskProgress(task);
                        const overdue = getOverdueDays(task);
                        return (
                          <tr
                            key={task.id}
                            onClick={() => onOpenTaskDetail(task.id)}
                            className="hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                          >
                            <td className="py-4 pl-6 pr-4">
                              {assignee && (
                                <div className="flex items-center gap-2.5">
                                  <Avatar
                                    initials={assignee.initials}
                                    name={assignee.name}
                                    color={assignee.avatarColor}
                                    size="sm"
                                  />
                                  <div>
                                    <div className="font-semibold text-[#0F172A]">
                                      {assignee.name}
                                    </div>
                                    <div className="text-[12px] text-[#334155]">
                                      แผนก{task.department}
                                    </div>
                                  </div>
                                </div>
                              )}
                            </td>
                            <td className="py-4 px-4 text-[#1E293B] font-medium">
                              {project?.name ?? '-'}
                            </td>
                            <td className="py-4 px-4">
                              <div className="font-semibold text-[#0F172A] hover:text-[#4F46E5]">
                                {task.title}
                              </div>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="text-[12px] text-[#475569] tabular-nums">
                                  กำหนดส่ง {formatThaiDate(task.dueDate)}
                                </span>
                                <OverdueBadge days={overdue} className="text-[11px] py-0.5 px-2" />
                              </div>
                            </td>
                            <td className="py-4 px-4 tabular-nums font-medium text-[#1E293B]">
                              {task.subtasks.length > 0
                                ? `${task.subtasks.filter((s) => s.completed).length}/${task.subtasks.length}`
                                : 'ไม่มีงานย่อย'}
                            </td>
                            <td className="py-4 px-4">
                              <StatusBadge status={task.status} />
                            </td>
                            <td className="py-4 pl-4 pr-6 w-52">
                              <ProgressBar value={progress} status={task.status} showLabel />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>

              {/* Footer Summary: Project Performance & Overall Progress */}
              <Card padding="md" className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#EDEFF7]">
                  <div>
                    <h2 className="text-[17px] font-bold text-[#0F172A]">
                      สรุปผลการดำเนินงานของโครงการและความคืบหน้ารวม
                    </h2>
                    <p className="text-[13px] text-[#334155]">
                      ภาพรวมความสำเร็จของทุกโครงการที่ปรากฏในตารางรายงานนี้
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <div className="text-[13px] text-[#334155]">ความคืบหน้ารวมเฉลี่ย</div>
                    <div className="text-[26px] font-bold text-[#4F46E5] tabular-nums leading-tight">
                      {summary.overallProgress}%
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {projectSummaries.map((item) => (
                    <div key={item.project.id} className="p-4 rounded-xl bg-[#F5F6FB] space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-[15px] font-bold text-[#0F172A]">
                          {item.project.name}
                        </h3>
                        <span className="text-[16px] font-bold text-[#4F46E5] tabular-nums shrink-0">
                          {item.avg}%
                        </span>
                      </div>
                      <ProgressBar value={item.avg} />
                      <div className="text-[13px] text-[#334155] tabular-nums">
                        งานเสร็จสิ้น {item.done} จาก {item.count} งาน · แผนก{' '}
                        {item.project.departments.join(', ')}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </>
          )}
        </>
      )}
    </div>
  );
};
