import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  XCircle,
} from 'lucide-react';
import { Project, Task, User } from '../types';
import { calculateTaskProgress, formatThaiDate } from '../utils/dateUtils';
import {
  ApprovalBadge,
  Avatar,
  Button,
  Card,
  EmptyState,
  PriorityBadge,
  ProgressBar,
  StatusBadge,
} from '../components/ui/DesignSystem';

interface ApprovalScreenProps {
  currentUser: User;
  tasks: Task[];
  users: User[];
  projects: Project[];
  onApproveTask: (taskId: string) => void;
  onRejectTask: (taskId: string, reason: string) => void;
  onOpenTaskDetail: (taskId: string) => void;
}

type ApprovalTab = 'pending' | 'approved' | 'rejected';

export const ApprovalScreen: React.FC<ApprovalScreenProps> = ({
  currentUser,
  tasks,
  users,
  projects,
  onApproveTask,
  onRejectTask,
  onOpenTaskDetail,
}) => {
  const [activeTab, setActiveTab] = useState<ApprovalTab>('pending');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');

  const userMap = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);
  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const scopedTasks = useMemo(() => {
    if (currentUser.role === 'admin') {
      return tasks.filter((t) => t.approvalStatus !== 'none');
    }
    return tasks.filter(
      (t) =>
        t.approvalStatus !== 'none' &&
        (t.department === currentUser.department ||
          t.creatorDepartment === currentUser.department)
    );
  }, [tasks, currentUser]);

  const counts = useMemo(
    () => ({
      pending: scopedTasks.filter((t) => t.approvalStatus === 'pending').length,
      approved: scopedTasks.filter((t) => t.approvalStatus === 'approved').length,
      rejected: scopedTasks.filter((t) => t.approvalStatus === 'rejected').length,
    }),
    [scopedTasks]
  );

  const tabTasks = useMemo(
    () => scopedTasks.filter((t) => t.approvalStatus === activeTab),
    [scopedTasks, activeTab]
  );

  const selectedTask = useMemo(() => {
    if (!selectedTaskId) return tabTasks[0] ?? null;
    return tabTasks.find((t) => t.id === selectedTaskId) ?? tabTasks[0] ?? null;
  }, [tabTasks, selectedTaskId]);

  const handleConfirmReject = () => {
    if (!selectedTask) return;
    if (!rejectReason.trim()) {
      setRejectError('กรุณาระบุเหตุผลในการไม่อนุมัติ เพื่อแจ้งให้ผู้สร้างนำไปแก้ไข');
      return;
    }
    onRejectTask(selectedTask.id, rejectReason.trim());
    setRejectReason('');
    setRejectError('');
    setShowRejectBox(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2.5">
          <ClipboardCheck className="w-6 h-6 text-[#4F46E5]" />
          <h1 className="text-[24px] font-bold text-[#0F172A]">รายการรออนุมัติ</h1>
        </div>
        <p className="text-[14px] text-[#334155] mt-1">
          ตรวจสอบความคืบหน้าและอนุมัติงานของแผนก{currentUser.department} รวมถึงคำขออนุมัติงานข้ามแผนก
        </p>
      </div>

      {/* Tabs: รออนุมัติ / อนุมัติแล้ว / ส่งกลับแก้ไข */}
      <div
        className="inline-flex flex-wrap items-center gap-2 bg-white p-1.5 rounded-2xl shadow-xs"
        role="tablist"
        aria-label="สถานะรายการอนุมัติ"
      >
        {(
          [
            { id: 'pending' as ApprovalTab, label: 'รออนุมัติ', count: counts.pending },
            { id: 'approved' as ApprovalTab, label: 'อนุมัติแล้ว', count: counts.approved },
            { id: 'rejected' as ApprovalTab, label: 'ส่งกลับแก้ไข', count: counts.rejected },
          ]
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setActiveTab(tab.id);
                setSelectedTaskId(null);
                setShowRejectBox(false);
                setRejectReason('');
                setRejectError('');
              }}
              className={`min-h-[44px] px-4 rounded-xl text-[14px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#4F46E5] text-white shadow-sm'
                  : 'text-[#334155] hover:bg-[#F5F6FB] hover:text-[#0F172A]'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-2 py-0.5 rounded-md text-[12px] font-bold tabular-nums ${
                  active ? 'bg-white/20 text-white' : 'bg-[#EDEFF7] text-[#1E293B]'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {tabTasks.length === 0 ? (
        <EmptyState
          title={
            activeTab === 'pending'
              ? 'ไม่มีงานรออนุมัติในขณะนี้'
              : activeTab === 'approved'
                ? 'ยังไม่มีงานที่อนุมัติแล้ว'
                : 'ไม่มีงานที่ส่งกลับแก้ไข'
          }
          description="เมื่อพนักงานดำเนินการครบและกดส่งขออนุมัติ รายการจะมาปรากฏในหน้านี้โดยอัตโนมัติ"
        />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Approval Table (7 cols) */}
          <Card padding="none" className="xl:col-span-7 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[600px]">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[13px] font-semibold text-[#334155]">
                    <th className="py-3.5 px-5">ชื่องาน</th>
                    <th className="py-3.5 px-4">ผู้ส่งคำขอ</th>
                    <th className="py-3.5 px-4">แผนกต้นทาง</th>
                    <th className="py-3.5 px-4">วันที่ส่ง</th>
                    <th className="py-3.5 px-5 text-right">ตรวจสอบ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] text-[14px]">
                  {tabTasks.map((task) => {
                    const isSelected = selectedTask?.id === task.id;
                    const assignee = userMap.get(task.assigneeId);
                    return (
                      <tr
                        key={task.id}
                        onClick={() => {
                          setSelectedTaskId(task.id);
                          setShowRejectBox(false);
                          setRejectError('');
                        }}
                        className={`transition-colors cursor-pointer ${
                          isSelected ? 'bg-[#EEF2FF]/70' : 'hover:bg-[#F8FAFC]'
                        }`}
                      >
                        <td className="py-4 px-5">
                          <div className="font-semibold text-[#0F172A]">{task.title}</div>
                          <div className="text-[13px] text-[#334155] mt-0.5">
                            {projectMap.get(task.projectId)?.name ?? '-'}
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-2">
                            {assignee && (
                              <Avatar
                                initials={assignee.initials}
                                name={assignee.name}
                                color={assignee.avatarColor}
                                size="sm"
                              />
                            )}
                            <span className="font-medium text-[#1E293B]">
                              {assignee?.shortName ?? task.createdBy}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="text-[#1E293B] font-medium">
                            {task.creatorDepartment}
                          </div>
                          {task.isCrossDepartment && (
                            <div className="text-[12px] text-[#4F46E5] font-semibold inline-flex items-center gap-1 mt-0.5">
                              <span>ข้ามแผนก</span>
                              <ArrowRight className="w-3 h-3" />
                              <span>{task.department}</span>
                            </div>
                          )}
                        </td>
                        <td className="py-4 px-4 text-[13px] text-[#334155] tabular-nums">
                          {task.approvalSubmittedAt ?? formatThaiDate(task.dueDate)}
                        </td>
                        <td className="py-4 px-5 text-right">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenTaskDetail(task.id);
                            }}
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

          {/* Right Approval Action Panel (5 cols) */}
          {selectedTask && (
            <Card padding="md" className="xl:col-span-5 space-y-5">
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#EDEFF7]">
                <div>
                  <p className="text-[13px] font-medium text-[#4F46E5]">
                    โครงการ: {projectMap.get(selectedTask.projectId)?.name ?? '-'}
                  </p>
                  <h2 className="text-[18px] font-bold text-[#0F172A] mt-0.5">
                    {selectedTask.title}
                  </h2>
                </div>
                <ApprovalBadge status={selectedTask.approvalStatus} />
              </div>

              <div className="flex flex-wrap gap-2">
                <StatusBadge status={selectedTask.status} />
                <PriorityBadge priority={selectedTask.priority} />
              </div>

              <p className="text-[14px] text-[#334155] leading-relaxed">
                {selectedTask.description}
              </p>

              {/* Progress & Subtask summary */}
              <div className="p-4 rounded-xl bg-[#F5F6FB] space-y-2">
                <div className="flex justify-between text-[13px]">
                  <span className="font-semibold text-[#1E293B]">ความคืบหน้างาน</span>
                  <span className="font-bold text-[#15803D] tabular-nums">
                    {calculateTaskProgress(selectedTask)}%
                  </span>
                </div>
                <ProgressBar
                  value={calculateTaskProgress(selectedTask)}
                  status={selectedTask.status}
                />
                {selectedTask.subtasks.length > 0 && (
                  <p className="text-[13px] text-[#334155] pt-1">
                    งานย่อยเสร็จครบ {selectedTask.subtasks.filter((s) => s.completed).length}/
                    {selectedTask.subtasks.length} รายการ
                  </p>
                )}
              </div>

              {/* Rejection reason display if already rejected */}
              {selectedTask.approvalStatus === 'rejected' && selectedTask.rejectionReason && (
                <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[14px] text-[#991B1B]">
                  <p className="font-bold text-[#B91C1C] mb-1">เหตุผลที่ส่งกลับแก้ไข:</p>
                  <p>{selectedTask.rejectionReason}</p>
                </div>
              )}

              {/* Decision Controls (Active only on Pending tab) */}
              {selectedTask.approvalStatus === 'pending' && (
                <div className="space-y-3 pt-2 border-t border-[#EDEFF7]">
                  <h3 className="text-[15px] font-bold text-[#0F172A]">แผงพิจารณาอนุมัติ</h3>

                  {showRejectBox ? (
                    <div className="space-y-3 p-4 rounded-xl bg-[#FEF2F2]/60 border border-[#FECACA]">
                      <label
                        htmlFor="reject-reason-input"
                        className="block text-[14px] font-semibold text-[#B91C1C]"
                      >
                        ระบุเหตุผลในการไม่อนุมัติ (จำเป็นต้องกรอก) <span className="text-[#E5484D]">*</span>
                      </label>
                      <textarea
                        id="reject-reason-input"
                        rows={3}
                        value={rejectReason}
                        onChange={(e) => {
                          setRejectReason(e.target.value);
                          setRejectError('');
                        }}
                        placeholder="อธิบายจุดที่ต้องปรับปรุงแก้ไขเพื่อส่งกลับไปยังผู้สร้างงาน..."
                        className="w-full p-3 rounded-xl border border-[#FCA5A5] bg-white text-[14px] text-[#0F172A] outline-none focus:border-[#E5484D]"
                      />
                      {rejectError && (
                        <p className="text-[13px] font-semibold text-[#C81E1E]">{rejectError}</p>
                      )}
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setShowRejectBox(false);
                            setRejectError('');
                          }}
                        >
                          ยกเลิก
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          icon={<XCircle className="w-4 h-4" />}
                          onClick={handleConfirmReject}
                        >
                          ยืนยันไม่อนุมัติ
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Button
                        variant="success"
                        icon={<CheckCircle2 className="w-4 h-4" />}
                        onClick={() => onApproveTask(selectedTask.id)}
                      >
                        อนุมัติงาน
                      </Button>
                      <Button
                        variant="danger"
                        icon={<XCircle className="w-4 h-4" />}
                        onClick={() => setShowRejectBox(true)}
                      >
                        ไม่อนุมัติ (ส่งกลับ)
                      </Button>
                    </div>
                  )}
                </div>
              )}

              <Button
                variant="ghost"
                className="w-full"
                icon={<ExternalLink className="w-4 h-4" />}
                onClick={() => onOpenTaskDetail(selectedTask.id)}
              >
                เปิดหน้ารายละเอียดงานเต็ม
              </Button>
            </Card>
          )}
        </div>
      )}
    </div>
  );
};
