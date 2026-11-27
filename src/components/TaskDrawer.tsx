import React, { useState } from 'react';
import {
  CheckSquare,
  ExternalLink,
  MessageSquarePlus,
  Square,
  X,
} from 'lucide-react';
import { Project, Task, TaskStatus, User } from '../types';
import {
  calculateTaskProgress,
  formatThaiDateRange,
  getOverdueDays,
} from '../utils/dateUtils';
import {
  ApprovalBadge,
  Avatar,
  Button,
  OverdueBadge,
  PriorityBadge,
  StatusBadge,
  TASK_STATUS_CONFIG,
} from './ui/DesignSystem';

interface TaskDrawerProps {
  task: Task | null;
  project?: Project;
  assignee?: User;
  readOnly?: boolean;
  onClose: () => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onUpdateManualProgress: (taskId: string, progress: number) => void;
  onChangeStatus: (taskId: string, status: TaskStatus) => void;
  onAddQuickNote: (taskId: string, content: string) => void;
  onOpenFullDetail: (taskId: string) => void;
}

export const TaskDrawer: React.FC<TaskDrawerProps> = ({
  task,
  project,
  assignee,
  readOnly = false,
  onClose,
  onToggleSubtask,
  onUpdateManualProgress,
  onChangeStatus,
  onAddQuickNote,
  onOpenFullDetail,
}) => {
  const [note, setNote] = useState('');

  if (!task) return null;

  const progress = calculateTaskProgress(task);
  const overdueDays = getOverdueDays(task);
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (progress / 100) * circumference;

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    onAddQuickNote(task.id, note.trim());
    setNote('');
  };

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-[#0F172A]/35"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-task-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[460px] bg-white h-full shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#EDEFF7] flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[13px] font-medium text-[#4F46E5] mb-1 truncate">
              โครงการ: {project?.name ?? '-'}
            </p>
            <h2
              id="drawer-task-title"
              className="text-[19px] font-bold text-[#0F172A] leading-snug"
            >
              {task.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดแผงรายละเอียดงาน"
            className="min-w-[44px] min-h-[44px] -mt-1 -mr-2 flex items-center justify-center rounded-xl text-[#334155] hover:bg-[#F5F6FB] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Badges row */}
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={task.status} />
            <ApprovalBadge status={task.approvalStatus} />
            <PriorityBadge priority={task.priority} />
            <OverdueBadge days={overdueDays} />
          </div>

          {/* Circular Progress + Meta */}
          <div className="flex items-center gap-5 p-4 rounded-2xl bg-[#F5F6FB]">
            <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 92 92">
                <circle
                  cx="46"
                  cy="46"
                  r={radius}
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="8"
                />
                <circle
                  cx="46"
                  cy="46"
                  r={radius}
                  fill="none"
                  stroke={TASK_STATUS_CONFIG[task.status].solidColor}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeOffset}
                  className="transition-all duration-300"
                />
              </svg>
              <span className="absolute text-[18px] font-bold text-[#0F172A] tabular-nums">
                {progress}%
              </span>
            </div>

            <div className="space-y-2 min-w-0">
              {assignee && (
                <div className="flex items-center gap-2.5">
                  <Avatar
                    initials={assignee.initials}
                    name={assignee.name}
                    color={assignee.avatarColor}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="text-[14px] font-semibold text-[#0F172A] truncate">
                      {assignee.name}
                    </div>
                    <div className="text-[13px] text-[#334155]">แผนก{assignee.department}</div>
                  </div>
                </div>
              )}
              <div className="text-[13px] text-[#334155] tabular-nums">
                กำหนดเวลา: {formatThaiDateRange(task.startDate, task.dueDate)}
              </div>
            </div>
          </div>

          {/* Subtasks or Manual Progress Slider */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[15px] font-bold text-[#0F172A]">
                งานย่อย ({task.subtasks.filter((s) => s.completed).length}/{task.subtasks.length})
              </h3>
              {task.subtasks.length > 0 && (
                <span className="text-[13px] text-[#334155]">คำนวณ % อัตโนมัติ</span>
              )}
            </div>

            {task.subtasks.length > 0 ? (
              <div className="space-y-2">
                {task.subtasks.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    disabled={readOnly}
                    onClick={() => onToggleSubtask(task.id, st.id)}
                    className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left transition-colors ${
                      readOnly
                        ? 'bg-[#F8FAFC] cursor-default'
                        : 'bg-[#F8FAFC] hover:bg-[#EEF2FF] cursor-pointer'
                    }`}
                  >
                    {st.completed ? (
                      <CheckSquare className="w-5 h-5 text-[#16A34A] shrink-0" />
                    ) : (
                      <Square className="w-5 h-5 text-[#64748B] shrink-0" />
                    )}
                    <span
                      className={`text-[14px] ${
                        st.completed ? 'line-through text-[#475569]' : 'text-[#0F172A] font-medium'
                      }`}
                    >
                      {st.title}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-[#F8FAFC] space-y-3">
                <p className="text-[13px] text-[#334155]">
                  งานนี้ไม่มีรายการงานย่อย{' '}
                  {readOnly ? 'ผู้รับผิดชอบอัปเดตเปอร์เซ็นต์ด้วยตนเอง' : 'สามารถเลื่อนปรับความคืบหน้าได้โดยตรง'}
                </p>
                <div className="flex items-center gap-4">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    disabled={readOnly}
                    value={progress}
                    onChange={(e) => onUpdateManualProgress(task.id, Number(e.target.value))}
                    aria-label="ปรับเปอร์เซ็นต์ความคืบหน้า"
                    className="flex-1 accent-[#4F46E5] h-2 cursor-pointer disabled:cursor-not-allowed"
                  />
                  <span className="text-[15px] font-bold text-[#0F172A] tabular-nums w-12 text-right">
                    {progress}%
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Change Status Buttons (Hidden for Executive read-only) */}
          {!readOnly && (
            <div>
              <h3 className="text-[15px] font-bold text-[#0F172A] mb-3">เปลี่ยนสถานะงาน</h3>
              <div className="grid grid-cols-3 gap-2">
                {(['not_started', 'in_progress', 'completed'] as TaskStatus[]).map((st) => {
                  const cfg = TASK_STATUS_CONFIG[st];
                  const active = task.status === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onChangeStatus(task.id, st)}
                      className={`min-h-[44px] px-2.5 py-2 rounded-xl text-[13px] font-semibold transition-all cursor-pointer border ${
                        active
                          ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#3730A3] shadow-sm'
                          : 'border-[#E2E8F0] bg-white text-[#334155] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      {cfg.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quick Update Note (Hidden for read-only) */}
          {!readOnly && (
            <form onSubmit={handleSaveNote} className="space-y-2.5">
              <label
                htmlFor="drawer-quick-note"
                className="block text-[15px] font-bold text-[#0F172A]"
              >
                บันทึกความคืบหน้าด่วน
              </label>
              <textarea
                id="drawer-quick-note"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="พิมพ์ข้อความอัปเดตความคืบหน้าหรือปัญหาที่พบ..."
                className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-[14px] text-[#0F172A] placeholder:text-[#64748B] focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/20 outline-none resize-none"
              />
              <Button
                type="submit"
                variant="secondary"
                disabled={!note.trim()}
                icon={<MessageSquarePlus className="w-4 h-4" />}
                className="w-full"
              >
                บันทึกอัปเดต
              </Button>
            </form>
          )}
        </div>

        {/* Footer Action */}
        <div className="px-6 py-4 border-t border-[#EDEFF7] bg-[#F8FAFC]">
          <Button
            variant="primary"
            className="w-full"
            icon={<ExternalLink className="w-4 h-4" />}
            onClick={() => {
              onClose();
              onOpenFullDetail(task.id);
            }}
          >
            ไปหน้ารายละเอียดงานเต็ม
          </Button>
        </div>
      </div>
    </div>
  );
};
