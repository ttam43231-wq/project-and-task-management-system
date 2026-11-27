import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CheckSquare,
  Clock,
  Edit3,
  History,
  MessageSquare,
  Paperclip,
  Send,
  Square,
  XCircle,
} from 'lucide-react';
import { Attachment, Project, Task, TaskStatus, User } from '../types';
import {
  calculateTaskProgress,
  canSubmitForApproval,
  formatThaiDate,
  getNowThaiTimestamp,
  getOverdueDays,
} from '../utils/dateUtils';
import {
  ApprovalBadge,
  Avatar,
  Button,
  Card,
  OverdueBadge,
  PriorityBadge,
  ProgressBar,
  StatusBadge,
  TASK_STATUS_CONFIG,
} from '../components/ui/DesignSystem';

interface TaskDetailScreenProps {
  task: Task;
  project?: Project;
  assignee?: User;
  creator?: User;
  currentUser: User;
  onBack: () => void;
  onEditTask: (task: Task) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onUpdateManualProgress: (taskId: string, progress: number) => void;
  onChangeStatus: (taskId: string, status: TaskStatus) => void;
  onSubmitApproval: (taskId: string) => void;
  onAddComment: (taskId: string, content: string) => void;
  onAddAttachment: (taskId: string, attachment: Attachment) => void;
}

export const TaskDetailScreen: React.FC<TaskDetailScreenProps> = ({
  task,
  project,
  assignee,
  creator,
  currentUser,
  onBack,
  onEditTask,
  onToggleSubtask,
  onUpdateManualProgress,
  onChangeStatus,
  onSubmitApproval,
  onAddComment,
  onAddAttachment,
}) => {
  const [commentText, setCommentText] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isReadOnly = currentUser.role === 'executive';
  const progress = calculateTaskProgress(task);
  const overdueDays = getOverdueDays(task);
  const approvalCheck = canSubmitForApproval(task);

  const handleSendComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    onAddComment(task.id, commentText.trim());
    setCommentText('');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onAddAttachment(task.id, {
      id: `att-${Date.now()}`,
      name: file.name,
      size:
        file.size > 1024 * 1024
          ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
          : `${Math.max(1, Math.round(file.size / 1024))} KB`,
      uploadedBy: currentUser.name,
      uploadedAt: getNowThaiTimestamp(),
    });
    e.target.value = '';
  };

  // Approval stepper steps
  const approvalSteps = [
    {
      label: 'ผู้สร้างส่งคำขอ',
      actor: creator?.name ?? task.createdBy,
      dept: `แผนก${task.creatorDepartment}`,
      state:
        task.approvalStatus === 'none'
          ? 'waiting'
          : 'done',
    },
    {
      label: 'หัวหน้าสายงานตรวจสอบ',
      actor: `หัวหน้าแผนก${task.creatorDepartment}`,
      dept: 'ตรวจสอบความครบถ้วนและอนุมัติ',
      state:
        task.approvalStatus === 'approved'
          ? 'done'
          : task.approvalStatus === 'rejected'
            ? 'rejected'
            : task.approvalStatus === 'pending'
              ? 'current'
              : 'waiting',
    },
    ...(task.isCrossDepartment
      ? [
          {
            label: 'หัวหน้าแผนกปลายทางอนุมัติ (งานข้ามแผนก)',
            actor: `หัวหน้าแผนก${task.department}`,
            dept: 'ยืนยันการรับมอบงานข้ามแผนก',
            state:
              task.approvalStatus === 'approved'
                ? 'done'
                : task.approvalStatus === 'pending'
                  ? 'waiting'
                  : 'waiting',
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Header */}
      <div>
        <nav
          aria-label="เส้นทางหน้าปัจจุบัน"
          className="flex items-center gap-2 text-[13px] text-[#334155] mb-3 flex-wrap"
        >
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-[#4F46E5] font-medium hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>รายการงาน</span>
          </button>
          <span aria-hidden="true">/</span>
          <span>โครงการ: {project?.name ?? '-'}</span>
          <span aria-hidden="true">/</span>
          <span className="font-semibold text-[#0F172A]">{task.title}</span>
        </nav>

        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2.5">
            <h1 className="text-[24px] sm:text-[26px] font-bold text-[#0F172A] leading-snug">
              {task.title}
            </h1>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={task.status} />
              <ApprovalBadge status={task.approvalStatus} />
              <PriorityBadge priority={task.priority} />
              <OverdueBadge days={overdueDays} />
              {task.isCrossDepartment && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[13px] font-medium bg-[#EEF2FF] text-[#3730A3]">
                  <span>งานข้ามแผนก</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                  <span>{task.department}</span>
                </span>
              )}
            </div>
          </div>

          {!isReadOnly && (
            <div className="flex flex-col items-stretch sm:items-end gap-2 shrink-0">
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  variant="secondary"
                  icon={<Edit3 className="w-4 h-4" />}
                  onClick={() => onEditTask(task)}
                >
                  แก้ไขงาน
                </Button>
                <Button
                  variant="primary"
                  disabled={!approvalCheck.allowed}
                  icon={<Send className="w-4 h-4" />}
                  onClick={() => onSubmitApproval(task.id)}
                >
                  ส่งขออนุมัติ
                </Button>
              </div>
              {!approvalCheck.allowed && approvalCheck.reason && (
                <p className="text-[13px] text-[#B45309] font-medium text-left sm:text-right max-w-md">
                  {approvalCheck.reason}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Main 2-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Progress Card */}
          <Card padding="md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="text-[17px] font-bold text-[#0F172A]">ความคืบหน้าของงาน</h2>
                <p className="text-[13px] text-[#334155]">
                  {task.subtasks.length > 0
                    ? `คำนวณอัตโนมัติจากงานย่อยที่เสร็จสิ้น (${task.subtasks.filter((s) => s.completed).length} จาก ${task.subtasks.length} รายการ)`
                    : 'งานนี้ไม่มีงานย่อย สามารถปรับเปอร์เซ็นต์ความคืบหน้าได้โดยตรง'}
                </p>
              </div>
              <span className="text-[28px] font-bold text-[#4F46E5] tabular-nums">
                {progress}%
              </span>
            </div>

            <ProgressBar value={progress} status={task.status} />

            {/* Manual progress slider ONLY when no subtasks and not readOnly */}
            {task.subtasks.length === 0 && !isReadOnly && (
              <div className="mt-4 pt-4 border-t border-[#EDEFF7] flex items-center gap-4">
                <label
                  htmlFor="detail-manual-progress"
                  className="text-[13px] font-semibold text-[#1E293B] whitespace-nowrap"
                >
                  อัปเดตเปอร์เซ็นต์:
                </label>
                <input
                  id="detail-manual-progress"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={progress}
                  onChange={(e) => onUpdateManualProgress(task.id, Number(e.target.value))}
                  className="flex-1 accent-[#4F46E5] h-2 cursor-pointer"
                />
              </div>
            )}

            {/* Quick Status Switcher (Non-Executive) */}
            {!isReadOnly && (
              <div className="mt-4 pt-4 border-t border-[#EDEFF7] flex flex-wrap items-center gap-2">
                <span className="text-[13px] font-semibold text-[#334155] mr-1">
                  เปลี่ยนสถานะงาน:
                </span>
                {(['not_started', 'in_progress', 'completed'] as TaskStatus[]).map((st) => {
                  const cfg = TASK_STATUS_CONFIG[st];
                  const active = task.status === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onChangeStatus(task.id, st)}
                      className={`min-h-[40px] px-3.5 rounded-xl text-[13px] font-semibold transition-all cursor-pointer border ${
                        active
                          ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#3730A3]'
                          : 'border-[#E2E8F0] bg-white text-[#334155] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      {cfg.label}
                    </button>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Task Info Card: Who / What / When */}
          <Card padding="md" className="space-y-5">
            <h2 className="text-[17px] font-bold text-[#0F172A] pb-2 border-b border-[#EDEFF7]">
              รายละเอียดงาน
            </h2>

            <p className="text-[15px] text-[#1E293B] leading-relaxed whitespace-pre-line">
              {task.description}
            </p>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="p-3.5 rounded-xl bg-[#F5F6FB]">
                <dt className="text-[13px] text-[#475569]">โครงการ</dt>
                <dd className="text-[15px] font-semibold text-[#0F172A] mt-0.5">
                  {project?.name ?? '-'}
                </dd>
              </div>

              <div className="p-3.5 rounded-xl bg-[#F5F6FB]">
                <dt className="text-[13px] text-[#475569]">ผู้รับผิดชอบและแผนก</dt>
                <dd className="mt-1 flex items-center gap-2.5">
                  {assignee && (
                    <>
                      <Avatar
                        initials={assignee.initials}
                        name={assignee.name}
                        color={assignee.avatarColor}
                        size="sm"
                      />
                      <div>
                        <div className="text-[14px] font-semibold text-[#0F172A]">
                          {assignee.name}
                        </div>
                        <div className="text-[13px] text-[#334155]">แผนก{task.department}</div>
                      </div>
                    </>
                  )}
                </dd>
              </div>

              <div className="p-3.5 rounded-xl bg-[#F5F6FB]">
                <dt className="text-[13px] text-[#475569]">วันที่เริ่มต้น</dt>
                <dd className="text-[15px] font-semibold text-[#0F172A] mt-0.5 tabular-nums">
                  {formatThaiDate(task.startDate)}
                </dd>
              </div>

              <div className="p-3.5 rounded-xl bg-[#F5F6FB]">
                <dt className="text-[13px] text-[#475569]">วันกำหนดส่ง</dt>
                <dd className="text-[15px] font-semibold text-[#0F172A] mt-0.5 tabular-nums flex items-center gap-2 flex-wrap">
                  <span>{formatThaiDate(task.dueDate)}</span>
                  <OverdueBadge days={overdueDays} />
                </dd>
              </div>
            </dl>
          </Card>

          {/* Subtask Checklist Card */}
          <Card padding="md" className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#EDEFF7]">
              <h2 className="text-[17px] font-bold text-[#0F172A]">
                รายการงานย่อย ({task.subtasks.filter((s) => s.completed).length}/{task.subtasks.length})
              </h2>
              {task.subtasks.length > 0 && (
                <span className="text-[13px] font-medium text-[#334155]">
                  ติ๊กเสร็จเพื่ออัปเดตเปอร์เซ็นต์ทันที
                </span>
              )}
            </div>

            {task.subtasks.length === 0 ? (
              <p className="text-[14px] text-[#475569] py-2">
                งานนี้ไม่มีรายการงานย่อย ใช้การปรับเปอร์เซ็นต์ความคืบหน้าโดยตรงด้านบน
              </p>
            ) : (
              <div className="space-y-2">
                {task.subtasks.map((st, idx) => (
                  <button
                    key={st.id}
                    type="button"
                    disabled={isReadOnly}
                    onClick={() => onToggleSubtask(task.id, st.id)}
                    className={`w-full min-h-[48px] px-4 py-3 rounded-xl flex items-center gap-3 text-left transition-colors ${
                      isReadOnly
                        ? 'bg-[#F8FAFC] cursor-default'
                        : 'bg-[#F8FAFC] hover:bg-[#EEF2FF] cursor-pointer'
                    }`}
                  >
                    {st.completed ? (
                      <CheckSquare className="w-5 h-5 text-[#16A34A] shrink-0" />
                    ) : (
                      <Square className="w-5 h-5 text-[#64748B] shrink-0" />
                    )}
                    <span className="text-[13px] font-semibold text-[#475569] tabular-nums w-6">
                      {idx + 1}.
                    </span>
                    <span
                      className={`text-[14px] flex-1 ${
                        st.completed
                          ? 'line-through text-[#475569]'
                          : 'text-[#0F172A] font-medium'
                      }`}
                    >
                      {st.title}
                    </span>
                    <span
                      className={`text-[12px] font-semibold ${
                        st.completed ? 'text-[#15803D]' : 'text-[#475569]'
                      }`}
                    >
                      {st.completed ? 'เสร็จแล้ว' : 'รอดำเนินการ'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </Card>

          {/* Attachments Card */}
          <Card padding="md" className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#EDEFF7]">
              <h2 className="text-[17px] font-bold text-[#0F172A]">
                ไฟล์แนบ ({task.attachments.length})
              </h2>
              {!isReadOnly && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<Paperclip className="w-4 h-4" />}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    เพิ่มไฟล์แนบ
                  </Button>
                </>
              )}
            </div>

            {task.attachments.length === 0 ? (
              <p className="text-[14px] text-[#475569]">ยังไม่มีเอกสารแนบในงานนี้</p>
            ) : (
              <div className="space-y-2.5">
                {task.attachments.map((att) => (
                  <div
                    key={att.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-xl bg-[#F5F6FB]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-white text-[#4F46E5] flex items-center justify-center shrink-0 shadow-xs">
                        <Paperclip className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[14px] font-semibold text-[#0F172A] truncate">
                          {att.name}
                        </div>
                        <div className="text-[12px] text-[#334155] tabular-nums">
                          {att.size} · อัปโหลดโดย {att.uploadedBy} ({att.uploadedAt})
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Comments Card (Supports Cross-Department Q&A) */}
          <Card padding="md" className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-[#EDEFF7]">
              <MessageSquare className="w-5 h-5 text-[#4F46E5]" />
              <h2 className="text-[17px] font-bold text-[#0F172A]">
                ความคิดเห็นและสอบถามข้ามฝ่าย ({task.comments.length})
              </h2>
            </div>

            <div className="space-y-3">
              {task.comments.length === 0 ? (
                <p className="text-[14px] text-[#475569]">
                  ยังไม่มีความคิดเห็น สามารถพิมพ์ข้อความสอบถามหรือแจ้งอัปเดตได้ด้านล่าง
                </p>
              ) : (
                task.comments.map((cmt) => {
                  const isCross = cmt.authorDepartment !== task.department;
                  return (
                    <div key={cmt.id} className="p-4 rounded-xl bg-[#F5F6FB] space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-[14px] font-bold text-[#0F172A]">
                            {cmt.authorName}
                          </span>
                          <span className="text-[13px] font-medium text-[#4F46E5]">
                            แผนก{cmt.authorDepartment}
                          </span>
                          {isCross && (
                            <span className="text-[12px] font-semibold px-2 py-0.5 rounded bg-[#EEF2FF] text-[#3730A3]">
                              สอบถามข้ามฝ่าย
                            </span>
                          )}
                        </div>
                        <span className="text-[12px] text-[#475569] tabular-nums">
                          {cmt.createdAt}
                        </span>
                      </div>
                      <p className="text-[14px] text-[#1E293B] leading-relaxed">{cmt.content}</p>
                    </div>
                  );
                })
              )}
            </div>

            {!isReadOnly && (
              <form onSubmit={handleSendComment} className="pt-2 space-y-3">
                <label htmlFor="task-comment-input" className="sr-only">
                  พิมพ์ข้อความแสดงความคิดเห็น
                </label>
                <textarea
                  id="task-comment-input"
                  rows={3}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="พิมพ์ความคิดเห็น อัปเดตงาน หรือสอบถามข้อมูลข้ามแผนก..."
                  className="w-full p-3.5 rounded-xl border border-[#CBD5E1] text-[14px] text-[#0F172A] focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/20 outline-none resize-none"
                />
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13px] text-[#334155]">
                    ส่งในนาม: <strong>{currentUser.name}</strong> (แผนก{currentUser.department})
                  </span>
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={!commentText.trim()}
                    icon={<Send className="w-4 h-4" />}
                  >
                    ส่งความคิดเห็น
                  </Button>
                </div>
              </form>
            )}
          </Card>
        </div>

        {/* Right Column (4 cols): Approval Workflow + Rejection Notice + Audit History */}
        <div className="lg:col-span-4 space-y-6">
          {/* Rejection Alert Banner if rejected */}
          {task.approvalStatus === 'rejected' && (
            <Card padding="md" className="bg-[#FEF2F2] border border-[#FECACA]">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-[#E5484D] shrink-0 mt-0.5" />
                <div className="space-y-1.5">
                  <h2 className="text-[16px] font-bold text-[#B91C1C]">
                    งานไม่ได้รับอนุมัติ — ส่งกลับให้แก้ไข
                  </h2>
                  <p className="text-[14px] text-[#7F1D1D] leading-relaxed">
                    <strong>เหตุผล:</strong> {task.rejectionReason || 'กรุณาตรวจสอบรายละเอียดและแก้ไขเพิ่มเติม'}
                  </p>
                  {task.approvalReviewedBy && (
                    <p className="text-[13px] text-[#991B1B] tabular-nums">
                      ผู้ตรวจสอบ: {task.approvalReviewedBy} · {task.approvalReviewedAt}
                    </p>
                  )}
                </div>
              </div>
            </Card>
          )}

          {/* Approval Stepper Card */}
          <Card padding="md" className="space-y-4">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#EDEFF7]">
              <h2 className="text-[17px] font-bold text-[#0F172A]">ขั้นตอนการอนุมัติ</h2>
              <ApprovalBadge status={task.approvalStatus} />
            </div>

            <ol className="space-y-4">
              {approvalSteps.map((step, index) => {
                const isDone = step.state === 'done';
                const isCurrent = step.state === 'current';
                const isRejected = step.state === 'rejected';

                return (
                  <li key={index} className="flex items-start gap-3">
                    <div className="flex flex-col items-center">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                          isDone
                            ? 'bg-[#DCFCE7] text-[#16A34A]'
                            : isRejected
                              ? 'bg-[#FEF2F2] text-[#E5484D]'
                              : isCurrent
                                ? 'bg-[#EEF2FF] text-[#4F46E5]'
                                : 'bg-[#F1F5F9] text-[#64748B]'
                        }`}
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-5 h-5" />
                        ) : isRejected ? (
                          <XCircle className="w-5 h-5" />
                        ) : (
                          <Clock className="w-4 h-4" />
                        )}
                      </div>
                      {index < approvalSteps.length - 1 && (
                        <div className="w-0.5 h-8 bg-[#E2E8F0] my-1" />
                      )}
                    </div>

                    <div className="pt-0.5 min-w-0">
                      <div className="text-[14px] font-bold text-[#0F172A]">{step.label}</div>
                      <div className="text-[13px] text-[#334155] mt-0.5">{step.actor}</div>
                      <div className="text-[12px] text-[#475569]">{step.dept}</div>
                    </div>
                  </li>
                );
              })}
            </ol>

            {task.approvalStatus === 'none' && (
              <div className="p-3.5 rounded-xl bg-[#F5F6FB] text-[13px] text-[#334155]">
                งานนี้ยังไม่ได้ส่งขออนุมัติ เมื่อดำเนินการครบ 100% สามารถกดปุ่ม "ส่งขออนุมัติ" ด้านบนได้ทันที
              </div>
            )}
          </Card>

          {/* Audit History Card */}
          <Card padding="md" className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-[#EDEFF7]">
              <History className="w-5 h-5 text-[#4F46E5]" />
              <h2 className="text-[17px] font-bold text-[#0F172A]">ประวัติการบันทึก</h2>
            </div>

            <dl className="space-y-3 text-[14px]">
              <div>
                <dt className="text-[13px] text-[#475569]">สร้างงานโดย</dt>
                <dd className="font-semibold text-[#0F172A] mt-0.5">{task.createdBy}</dd>
                <dd className="text-[13px] text-[#334155] tabular-nums">{task.createdAt}</dd>
              </div>
              <div className="pt-3 border-t border-[#F1F5F9]">
                <dt className="text-[13px] text-[#475569]">แก้ไขล่าสุดโดย</dt>
                <dd className="font-semibold text-[#0F172A] mt-0.5">{task.updatedBy}</dd>
                <dd className="text-[13px] text-[#334155] tabular-nums">{task.updatedAt}</dd>
              </div>
              {task.approvalReviewedBy && (
                <div className="pt-3 border-t border-[#F1F5F9]">
                  <dt className="text-[13px] text-[#475569]">ตรวจสอบอนุมัติล่าสุด</dt>
                  <dd className="font-semibold text-[#0F172A] mt-0.5">
                    {task.approvalReviewedBy}
                  </dd>
                  <dd className="text-[13px] text-[#334155] tabular-nums">
                    {task.approvalReviewedAt}
                  </dd>
                </div>
              )}
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
};
