import React, { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { Project, Task, User } from '../types';
import {
  calculateTaskProgress,
  CURRENT_MONTH_INDEX,
  CURRENT_YEAR_CE,
  formatThaiDate,
  formatThaiDateRange,
  formatThaiMonthYear,
  getOverdueDays,
  getShortMonthLabel,
  parseISODate,
  TODAY_ISO,
} from '../utils/dateUtils';
import { Avatar, Card, OverdueBadge, TASK_STATUS_CONFIG } from './ui/DesignSystem';

interface TimelineCalendarProps {
  title?: string;
  subtitle?: string;
  tasks: Task[];
  users: User[];
  projects: Project[];
  onSelectTask: (task: Task) => void;
  showProjectGrouping?: boolean;
}

export const TimelineCalendar: React.FC<TimelineCalendarProps> = ({
  title = 'ตารางเวลางาน',
  subtitle = 'คลิกที่แถบงานเพื่อดูรายละเอียดหรืออัปเดตความคืบหน้าได้ทันที',
  tasks,
  users,
  projects,
  onSelectTask,
  showProjectGrouping = false,
}) => {
  const [viewMode, setViewMode] = useState<'monthly' | 'yearly'>('monthly');
  const [monthOffset, setMonthOffset] = useState(0); // 0 = Nov 2569
  const [hoveredTask, setHoveredTask] = useState<{
    task: Task;
    x: number;
    y: number;
  } | null>(null);

  const userMap = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);
  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const activeDate = useMemo(() => {
    const d = new Date(CURRENT_YEAR_CE, CURRENT_MONTH_INDEX + monthOffset, 1);
    return d;
  }, [monthOffset]);

  const activeYear = activeDate.getFullYear();
  const activeMonth = activeDate.getMonth();
  const daysInMonth = new Date(activeYear, activeMonth + 1, 0).getDate();

  const rangeStart = useMemo(() => {
    if (viewMode === 'monthly') {
      return new Date(activeYear, activeMonth, 1);
    }
    return new Date(activeYear, 0, 1);
  }, [viewMode, activeYear, activeMonth]);

  const rangeEnd = useMemo(() => {
    if (viewMode === 'monthly') {
      return new Date(activeYear, activeMonth, daysInMonth);
    }
    return new Date(activeYear, 11, 31);
  }, [viewMode, activeYear, activeMonth, daysInMonth]);

  const totalRangeMs = rangeEnd.getTime() - rangeStart.getTime() + 86400000;

  // Calculate red "Today" line position (27 พ.ย. 2569)
  const todayPercent = useMemo(() => {
    const today = parseISODate(TODAY_ISO);
    if (today < rangeStart || today > rangeEnd) return null;
    const offset = today.getTime() - rangeStart.getTime() + 43200000; // mid-day
    return (offset / totalRangeMs) * 100;
  }, [rangeStart, rangeEnd, totalRangeMs]);

  const getBarGeometry = (startIso: string, endIso: string) => {
    const start = parseISODate(startIso);
    const end = parseISODate(endIso);
    if (end < rangeStart || start > rangeEnd) return null;

    const clampedStart = start < rangeStart ? rangeStart : start;
    const clampedEnd = end > rangeEnd ? rangeEnd : end;

    const leftPct = ((clampedStart.getTime() - rangeStart.getTime()) / totalRangeMs) * 100;
    const widthPct =
      ((clampedEnd.getTime() - clampedStart.getTime() + 86400000) / totalRangeMs) * 100;

    return {
      left: Math.max(0, leftPct),
      width: Math.max(viewMode === 'monthly' ? 5 : 4, Math.min(100 - leftPct, widthPct)),
    };
  };

  const dayColumns = useMemo(() => {
    return Array.from({ length: daysInMonth }, (_, i) => i + 1);
  }, [daysInMonth]);

  const monthColumns = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => i);
  }, []);

  return (
    <Card padding="md" className="relative overflow-hidden">
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <CalendarDays className="w-5 h-5 text-[#4F46E5]" aria-hidden="true" />
            <h2 className="text-[18px] font-bold text-[#0F172A]">{title}</h2>
          </div>
          <p className="text-[13px] text-[#334155] mt-1">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Period navigation */}
          <div className="inline-flex items-center bg-[#F5F6FB] rounded-xl p-1">
            <button
              type="button"
              onClick={() => setMonthOffset((v) => v - (viewMode === 'monthly' ? 1 : 12))}
              aria-label="ช่วงเวลาก่อนหน้า"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#334155] hover:bg-white hover:text-[#0F172A] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 text-[14px] font-semibold text-[#0F172A] tabular-nums whitespace-nowrap">
              {viewMode === 'monthly'
                ? formatThaiMonthYear(activeMonth, activeYear)
                : `ปี พ.ศ. ${activeYear + 543}`}
            </span>
            <button
              type="button"
              onClick={() => setMonthOffset((v) => v + (viewMode === 'monthly' ? 1 : 12))}
              aria-label="ช่วงเวลาถัดไป"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#334155] hover:bg-white hover:text-[#0F172A] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {monthOffset !== 0 && (
            <button
              type="button"
              onClick={() => setMonthOffset(0)}
              className="min-h-[44px] px-3 text-[13px] font-medium text-[#4F46E5] hover:bg-[#EEF2FF] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              กลับไปวันนี้
            </button>
          )}

          {/* View mode toggle: รายเดือน / รายปี */}
          <div
            className="inline-flex items-center bg-[#F5F6FB] p-1 rounded-xl"
            role="tablist"
            aria-label="มุมมองตารางเวลางาน"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'monthly'}
              onClick={() => setViewMode('monthly')}
              className={`min-h-[40px] px-4 rounded-lg text-[14px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'monthly'
                  ? 'bg-[#4F46E5] text-white shadow-sm'
                  : 'text-[#334155] hover:text-[#0F172A]'
              }`}
            >
              รายเดือน
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'yearly'}
              onClick={() => setViewMode('yearly')}
              className={`min-h-[40px] px-4 rounded-lg text-[14px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'yearly'
                  ? 'bg-[#4F46E5] text-white shadow-sm'
                  : 'text-[#334155] hover:text-[#0F172A]'
              }`}
            >
              รายปี
            </button>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-[#334155] mb-4 pb-3 border-b border-[#EDEFF7]">
        <div className="flex items-center gap-2">
          <span className="w-4 h-2.5 rounded-full bg-[#64748B]" aria-hidden="true" />
          <span>ยังไม่เริ่มดำเนินการ</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-4 h-2.5 rounded-full bg-[#D97706]" aria-hidden="true" />
          <span>กำลังดำเนินการ</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-4 h-2.5 rounded-full bg-[#16A34A]" aria-hidden="true" />
          <span>เสร็จสิ้น</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-0.5 h-4 bg-[#E5484D]" aria-hidden="true" />
          <span className="font-medium text-[#C81E1E]">วันนี้ (27 พ.ย. 2569)</span>
        </div>
      </div>

      {/* Scrollable Timeline Area */}
      <div className="overflow-x-auto pb-2">
        <div className="min-w-[820px]">
          {/* Timeline Header Grid */}
          <div className="flex items-end border-b border-[#E2E8F0] pb-2 mb-1">
            <div className="w-[240px] shrink-0 pr-4 text-[13px] font-semibold text-[#334155]">
              {showProjectGrouping ? 'โครงการ / ชื่องาน' : 'รายการงาน'}
            </div>
            <div className="flex-1 relative">
              {viewMode === 'monthly' ? (
                <div
                  className="grid"
                  style={{ gridTemplateColumns: `repeat(${daysInMonth}, minmax(0, 1fr))` }}
                >
                  {dayColumns.map((day) => {
                    const isToday =
                      activeYear === CURRENT_YEAR_CE &&
                      activeMonth === CURRENT_MONTH_INDEX &&
                      day === 27;
                    return (
                      <div
                        key={day}
                        className={`text-center text-[12px] tabular-nums py-1 rounded-md ${
                          isToday
                            ? 'bg-[#FEF2F2] text-[#C81E1E] font-bold'
                            : day % 5 === 0 || day === 1
                              ? 'text-[#1E293B] font-semibold'
                              : 'text-[#475569]'
                        }`}
                      >
                        {day}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-12">
                  {monthColumns.map((mIdx) => {
                    const isCurrentMonth =
                      activeYear === CURRENT_YEAR_CE && mIdx === CURRENT_MONTH_INDEX;
                    return (
                      <div
                        key={mIdx}
                        className={`text-center text-[13px] py-1 rounded-md ${
                          isCurrentMonth
                            ? 'bg-[#FEF2F2] text-[#C81E1E] font-bold'
                            : 'text-[#334155] font-medium'
                        }`}
                      >
                        {getShortMonthLabel(mIdx)}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Task Rows */}
          {tasks.length === 0 ? (
            <div className="py-10 text-center text-[14px] text-[#334155]">
              ไม่มีรายการงานในช่วงเวลาหรือเงื่อนไขที่เลือก
            </div>
          ) : (
            <div className="relative divide-y divide-[#F1F5F9]">
              {/* Vertical Today Indicator Line */}
              {todayPercent !== null && (
                <div
                  className="pointer-events-none absolute top-0 bottom-0 z-20"
                  style={{ left: `calc(240px + (100% - 240px) * ${todayPercent / 100})` }}
                >
                  <div className="w-[2px] h-full bg-[#E5484D]" />
                  <div className="absolute -top-0.5 -translate-x-1/2 px-1.5 py-0.5 rounded bg-[#E5484D] text-white text-[11px] font-semibold whitespace-nowrap shadow-sm">
                    วันนี้
                  </div>
                </div>
              )}

              {tasks.map((task) => {
                const assignee = userMap.get(task.assigneeId);
                const project = projectMap.get(task.projectId);
                const progress = calculateTaskProgress(task);
                const overdue = getOverdueDays(task);
                const geom = getBarGeometry(task.startDate, task.dueDate);
                const statusCfg = TASK_STATUS_CONFIG[task.status];

                return (
                  <div
                    key={task.id}
                    className="flex items-center min-h-[58px] py-2 hover:bg-[#F8FAFC] transition-colors group"
                  >
                    {/* Left Task Meta */}
                    <div className="w-[240px] shrink-0 pr-4">
                      <button
                        type="button"
                        onClick={() => onSelectTask(task)}
                        className="text-left w-full group-hover:text-[#4F46E5] transition-colors cursor-pointer"
                      >
                        <div className="text-[14px] font-semibold text-[#0F172A] group-hover:text-[#4F46E5] truncate">
                          {task.title}
                        </div>
                        <div className="flex items-center gap-1.5 text-[13px] text-[#334155] mt-0.5 truncate">
                          <span className="truncate">{project?.name ?? '-'}</span>
                          <span aria-hidden="true">·</span>
                          <span className="shrink-0 tabular-nums">
                            {formatThaiDate(task.dueDate, true)}
                          </span>
                        </div>
                      </button>
                      {overdue > 0 && (
                        <div className="mt-1">
                          <OverdueBadge days={overdue} className="text-[12px] py-0.5 px-2" />
                        </div>
                      )}
                    </div>

                    {/* Right Bar Track */}
                    <div className="flex-1 relative h-11 flex items-center">
                      {/* Subtle grid lines */}
                      <div
                        className="absolute inset-0 grid pointer-events-none"
                        style={{
                          gridTemplateColumns:
                            viewMode === 'monthly'
                              ? `repeat(${daysInMonth}, minmax(0, 1fr))`
                              : 'repeat(12, minmax(0, 1fr))',
                        }}
                      >
                        {(viewMode === 'monthly' ? dayColumns : monthColumns).map((col) => (
                          <div key={col} className="border-r border-[#F1F5F9] last:border-r-0" />
                        ))}
                      </div>

                      {geom ? (
                        <button
                          type="button"
                          onClick={() => onSelectTask(task)}
                          onMouseEnter={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            setHoveredTask({
                              task,
                              x: rect.left + rect.width / 2,
                              y: rect.top,
                            });
                          }}
                          onMouseLeave={() => setHoveredTask(null)}
                          onFocus={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            setHoveredTask({
                              task,
                              x: rect.left + rect.width / 2,
                              y: rect.top,
                            });
                          }}
                          onBlur={() => setHoveredTask(null)}
                          aria-label={`${task.title} ผู้รับผิดชอบ ${assignee?.shortName ?? ''} ความคืบหน้า ${progress}%`}
                          className="absolute h-9 rounded-full overflow-hidden flex items-center shadow-sm hover:shadow-md hover:brightness-95 transition-all cursor-pointer z-10 text-left"
                          style={{
                            left: `${geom.left}%`,
                            width: `${geom.width}%`,
                            backgroundColor: statusCfg.barBg,
                            minWidth: '88px',
                          }}
                        >
                          {/* Darker inner progress fill */}
                          <div
                            className="absolute inset-y-0 left-0 rounded-full transition-all duration-300"
                            style={{
                              width: `${progress}%`,
                              backgroundColor: statusCfg.barFill,
                            }}
                          />
                          {/* Label inside capsule */}
                          <div className="relative z-10 flex items-center justify-between gap-2 w-full px-3 text-[13px] font-semibold">
                            <span
                              className={`truncate ${
                                progress >= 45 ? 'text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.25)]' : 'text-[#0F172A]'
                              }`}
                            >
                              {assignee?.shortName ?? 'ไม่ระบุ'}
                            </span>
                            <span
                              className={`tabular-nums shrink-0 ${
                                progress >= 85 ? 'text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.25)]' : 'text-[#0F172A]'
                              }`}
                            >
                              {progress}%
                            </span>
                          </div>
                        </button>
                      ) : (
                        <span className="text-[13px] text-[#475569] pl-2">
                          อยู่นอกช่วงเวลาที่แสดง ({formatThaiDateRange(task.startDate, task.dueDate)})
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Hover Tooltip */}
      {hoveredTask && (
        <div
          className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-full pb-2"
          style={{ left: hoveredTask.x, top: hoveredTask.y }}
        >
          <div className="bg-[#1E1B4B] text-white rounded-xl px-4 py-3 shadow-xl max-w-xs">
            <div className="text-[14px] font-semibold leading-snug mb-1.5">
              {hoveredTask.task.title}
            </div>
            <div className="flex items-center gap-2 text-[13px] text-white/90 mb-1">
              {(() => {
                const u = userMap.get(hoveredTask.task.assigneeId);
                return u ? (
                  <>
                    <Avatar initials={u.initials} name={u.name} color={u.avatarColor} size="sm" />
                    <span>
                      {u.name} ({u.department})
                    </span>
                  </>
                ) : null;
              })()}
            </div>
            <div className="text-[13px] text-white/85 tabular-nums">
              ช่วงเวลา: {formatThaiDateRange(hoveredTask.task.startDate, hoveredTask.task.dueDate)}
            </div>
            <div className="text-[13px] font-semibold text-[#C7D2FE] tabular-nums mt-1">
              ความคืบหน้า: {calculateTaskProgress(hoveredTask.task)}% ·{' '}
              {TASK_STATUS_CONFIG[hoveredTask.task.status].label}
            </div>
          </div>
        </div>
      )}
    </Card>
  );
};
