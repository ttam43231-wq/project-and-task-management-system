import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  CheckCheck,
  Clock,
  ExternalLink,
  FileCheck,
  Mail,
  MessageSquare,
  X,
} from 'lucide-react';
import { NotificationItem, Task, User } from '../types';
import { formatThaiDate } from '../utils/dateUtils';
import { Button } from './ui/DesignSystem';

interface NotificationsDropdownProps {
  notifications: NotificationItem[];
  currentUser: User;
  tasks: Task[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onOpenTask: (taskId: string) => void;
}

export const NotificationsDropdown: React.FC<NotificationsDropdownProps> = ({
  notifications,
  currentUser,
  tasks,
  onMarkRead,
  onMarkAllRead,
  onOpenTask,
}) => {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'unread' | 'read'>('unread');
  const [showEmailModal, setShowEmailModal] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const visibleNotis = notifications.filter((n) => n.targetRoles.includes(currentUser.role));
  const unreadNotis = visibleNotis.filter((n) => !n.read);
  const readNotis = visibleNotis.filter((n) => n.read);
  const displayedNotis = tab === 'unread' ? unreadNotis : readNotis;

  // Sample task for Email Notification preview
  const sampleApprovalTask =
    tasks.find((t) => t.approvalStatus === 'pending') ?? tasks[0];

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const getTypeIcon = (type: NotificationItem['type']) => {
    switch (type) {
      case 'approval_request':
      case 'approval_result':
        return <FileCheck className="w-4 h-4 text-[#4F46E5]" />;
      case 'cross_dept_comment':
        return <MessageSquare className="w-4 h-4 text-[#0369A1]" />;
      case 'due_soon':
        return <Clock className="w-4 h-4 text-[#D97706]" />;
    }
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`การแจ้งเตือน (${unreadNotis.length} รายการที่ยังไม่อ่าน)`}
        aria-expanded={open}
        className="relative min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#1E293B] hover:bg-[#EDEFF7] transition-colors cursor-pointer"
      >
        <Bell className="w-5 h-5" />
        {unreadNotis.length > 0 && (
          <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E5484D] text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
            {unreadNotis.length}
          </span>
        )}
      </button>

      {open && (
        <div
          className="absolute right-0 mt-2 w-[360px] sm:w-[410px] max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-2xl border border-[#EDEFF7] z-50 overflow-hidden"
          role="region"
          aria-label="รายการแจ้งเตือน"
        >
          {/* Dropdown Header */}
          <div className="px-5 py-4 border-b border-[#EDEFF7] flex items-center justify-between gap-2">
            <div>
              <h3 className="text-[16px] font-bold text-[#0F172A]">การแจ้งเตือน</h3>
              <p className="text-[13px] text-[#334155] tabular-nums">
                ยังไม่อ่าน {unreadNotis.length} รายการ
              </p>
            </div>
            {unreadNotis.length > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="min-h-[40px] px-3 rounded-lg text-[13px] font-medium text-[#4F46E5] hover:bg-[#EEF2FF] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCheck className="w-4 h-4" />
                <span>อ่านทั้งหมด</span>
              </button>
            )}
          </div>

          {/* Tabs: ยังไม่อ่าน / อ่านแล้ว */}
          <div className="grid grid-cols-2 p-2 gap-1 bg-[#F5F6FB] border-b border-[#EDEFF7]">
            <button
              type="button"
              onClick={() => setTab('unread')}
              className={`min-h-[40px] rounded-xl text-[13px] font-semibold transition-colors cursor-pointer ${
                tab === 'unread'
                  ? 'bg-white text-[#0F172A] shadow-sm'
                  : 'text-[#334155] hover:text-[#0F172A]'
              }`}
            >
              ยังไม่อ่าน ({unreadNotis.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('read')}
              className={`min-h-[40px] rounded-xl text-[13px] font-semibold transition-colors cursor-pointer ${
                tab === 'read'
                  ? 'bg-white text-[#0F172A] shadow-sm'
                  : 'text-[#334155] hover:text-[#0F172A]'
              }`}
            >
              อ่านแล้ว ({readNotis.length})
            </button>
          </div>

          {/* Notification Items */}
          <div className="max-h-[340px] overflow-y-auto divide-y divide-[#F1F5F9]">
            {displayedNotis.length === 0 ? (
              <div className="py-10 px-6 text-center text-[14px] text-[#334155]">
                {tab === 'unread'
                  ? 'ไม่มีการแจ้งเตือนใหม่ที่ยังไม่ได้อ่าน'
                  : 'ยังไม่มีประวัติการแจ้งเตือนที่อ่านแล้ว'}
              </div>
            ) : (
              displayedNotis.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onMarkRead(item.id);
                    setOpen(false);
                    onOpenTask(item.taskId);
                  }}
                  className={`w-full text-left px-5 py-3.5 hover:bg-[#F8FAFC] transition-colors flex items-start gap-3 cursor-pointer ${
                    !item.read ? 'bg-[#EEF2FF]/35' : ''
                  }`}
                >
                  <div className="w-9 h-9 rounded-xl bg-white shadow-sm flex items-center justify-center shrink-0 mt-0.5">
                    {getTypeIcon(item.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[14px] font-semibold text-[#0F172A] truncate">
                        {item.title}
                      </span>
                      {!item.read && (
                        <span className="text-[12px] font-semibold text-[#4F46E5] shrink-0">
                          ใหม่
                        </span>
                      )}
                    </div>
                    <p className="text-[13px] text-[#334155] mt-0.5 leading-snug">
                      {item.message}
                    </p>
                    <p className="text-[12px] text-[#475569] mt-1.5 tabular-nums">
                      {item.senderName} ({item.senderDepartment}) · {item.createdAt}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Footer: Email Notification Template Preview trigger */}
          <div className="px-4 py-3 bg-[#F8FAFC] border-t border-[#EDEFF7]">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setShowEmailModal(true);
              }}
              className="w-full min-h-[44px] px-3 rounded-xl text-[13px] font-semibold text-[#4F46E5] hover:bg-[#EEF2FF] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Mail className="w-4 h-4" />
              <span>ดูตัวอย่างอีเมลแจ้งเตือนขออนุมัติงาน</span>
            </button>
          </div>
        </div>
      )}

      {/* Email Notification Template Preview Modal (Screen 10 requirement) */}
      {showEmailModal && sampleApprovalTask && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="email-preview-title"
          onClick={() => setShowEmailModal(false)}
        >
          <div
            className="bg-[#F5F6FB] rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Bar */}
            <div className="bg-[#1E1B4B] text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Mail className="w-5 h-5 text-[#A5B4FC]" />
                <h3 id="email-preview-title" className="text-[16px] font-bold">
                  ตัวอย่างอีเมลแจ้งเตือนขออนุมัติงาน
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowEmailModal(false)}
                aria-label="ปิดตัวอย่างอีเมล"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-white/80 hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Email Metadata Header */}
            <div className="px-6 py-4 bg-white border-b border-[#E2E8F0] space-y-1.5 text-[13px]">
              <div className="flex gap-2">
                <span className="font-semibold text-[#334155] w-20 shrink-0">หัวเรื่อง:</span>
                <span className="font-bold text-[#0F172A]">
                  [ขออนุมัติงาน] {sampleApprovalTask.title} — จากแผนก{sampleApprovalTask.creatorDepartment}
                </span>
              </div>
              <div className="flex gap-2">
                <span className="font-semibold text-[#334155] w-20 shrink-0">จาก:</span>
                <span className="text-[#1E293B]">
                  ระบบบริหารจัดการงานองค์กร &lt;noreply@siamindustry.co.th&gt;
                </span>
              </div>
              <div className="flex gap-2">
                <span className="font-semibold text-[#334155] w-20 shrink-0">ถึง:</span>
                <span className="text-[#1E293B]">คุณสมชาย ใจดี (หัวหน้าแผนกไอที)</span>
              </div>
            </div>

            {/* Email Body Card */}
            <div className="p-6">
              <div className="bg-white rounded-2xl p-6 shadow-sm space-y-4">
                <div className="flex items-center gap-3 pb-4 border-b border-[#EDEFF7]">
                  <div className="w-10 h-10 rounded-xl bg-[#4F46E5] text-white font-bold flex items-center justify-center text-[15px]">
                    SI
                  </div>
                  <div>
                    <div className="text-[15px] font-bold text-[#0F172A]">
                      ระบบบริหารจัดการงานและโครงการ
                    </div>
                    <div className="text-[13px] text-[#334155]">
                      บริษัท สยามอุตสาหกรรม โซลูชันส์ จำกัด
                    </div>
                  </div>
                </div>

                <p className="text-[14px] text-[#0F172A]">เรียน คุณสมชาย ใจดี,</p>
                <p className="text-[14px] text-[#334155]">
                  มีรายการงานที่ดำเนินการเสร็จสมบูรณ์และส่งคำขออนุมัติเข้าสู่ระบบ กรุณาตรวจสอบรายละเอียดดังต่อไปนี้
                </p>

                <div className="bg-[#F5F6FB] rounded-xl p-4 space-y-2 text-[14px]">
                  <div className="flex justify-between gap-4">
                    <span className="text-[#334155]">ชื่องาน:</span>
                    <span className="font-bold text-[#0F172A] text-right">
                      {sampleApprovalTask.title}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-[#334155]">ผู้ส่งคำขอ:</span>
                    <span className="font-medium text-[#0F172A]">
                      {sampleApprovalTask.createdBy} (แผนก{sampleApprovalTask.creatorDepartment})
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-[#334155]">วันกำหนดส่ง:</span>
                    <span className="font-medium text-[#0F172A] tabular-nums">
                      {formatThaiDate(sampleApprovalTask.dueDate)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-[#334155]">สถานะการอนุมัติ:</span>
                    <span className="font-semibold text-[#4F46E5]">รออนุมัติ</span>
                  </div>
                </div>

                <div className="pt-2">
                  <Button
                    variant="primary"
                    className="w-full"
                    icon={<ExternalLink className="w-4 h-4" />}
                    onClick={() => {
                      setShowEmailModal(false);
                      onOpenTask(sampleApprovalTask.id);
                    }}
                  >
                    เปิดงานในระบบ
                  </Button>
                </div>

                <p className="text-[13px] text-[#475569] text-center pt-2 border-t border-[#F1F5F9]">
                  อีเมลฉบับนี้ส่งโดยอัตโนมัติจากระบบบริหารจัดการงานภายในองค์กร
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
