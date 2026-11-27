import React from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Circle,
  Clock,
  FileCheck2,
  FileClock,
  FileX2,
  FolderOpen,
  Loader2,
  Minus,
  RefreshCw,
  X,
} from 'lucide-react';
import { ApprovalStatus, Priority, TaskStatus, ToastMessage } from '../../types';

// 1. Unified Button Component (min height 44px, rounded-xl, clear hover/focus/disabled)
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'success' | 'danger' | 'ghost';
  size?: 'md' | 'sm';
  loading?: boolean;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  children,
  className = '',
  disabled,
  type = 'button',
  ...rest
}) => {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-xl transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';

  const sizeClass = size === 'sm' ? 'min-h-[44px] px-3.5 text-[14px]' : 'min-h-[44px] px-5 text-[14px]';

  const variantClasses: Record<string, string> = {
    primary: 'bg-[#4F46E5] text-white hover:bg-[#4338CA] active:scale-[0.99] shadow-sm',
    secondary:
      'bg-white text-[#1E293B] border border-[#CBD5E1] hover:bg-[#F8FAFC] hover:border-[#94A3B8] active:scale-[0.99]',
    success: 'bg-[#15803D] text-white hover:bg-[#166534] active:scale-[0.99] shadow-sm',
    danger: 'bg-[#E5484D] text-white hover:bg-[#DC2626] active:scale-[0.99] shadow-sm',
    ghost: 'bg-transparent text-[#334155] hover:bg-[#EDEFF7] hover:text-[#0F172A]',
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`${base} ${sizeClass} ${variantClasses[variant]} ${className}`}
      {...rest}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : icon}
      <span>{children}</span>
    </button>
  );
};

// 2. Unified Card Component (Large rounded corners, NO border, subtle shadow)
interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const Card: React.FC<CardProps> = ({
  padding = 'md',
  className = '',
  children,
  ...rest
}) => {
  const padMap = {
    none: '',
    sm: 'p-4',
    md: 'p-6',
    lg: 'p-7',
  };
  return (
    <div className={`card-surface ${padMap[padding]} ${className}`} {...rest}>
      {children}
    </div>
  );
};

// 3. Task Status Badge (STRICTLY 3 statuses with unified color + icon + text across all screens)
export const TASK_STATUS_CONFIG: Record<
  TaskStatus,
  {
    label: string;
    bg: string;
    text: string;
    barBg: string;
    barFill: string;
    solidColor: string;
    Icon: React.FC<{ className?: string }>;
  }
> = {
  not_started: {
    label: 'ยังไม่เริ่มดำเนินการ',
    bg: 'bg-[#F1F5F9]',
    text: 'text-[#334155]',
    barBg: '#E2E8F0',
    barFill: '#64748B',
    solidColor: '#64748B',
    Icon: Circle,
  },
  in_progress: {
    label: 'กำลังดำเนินการ',
    bg: 'bg-[#FEF3C7]',
    text: 'text-[#92400E]',
    barBg: '#FDE68A',
    barFill: '#D97706',
    solidColor: '#D97706',
    Icon: Clock,
  },
  completed: {
    label: 'เสร็จสิ้น',
    bg: 'bg-[#DCFCE7]',
    text: 'text-[#166534]',
    barBg: '#BBF7D0',
    barFill: '#16A34A',
    solidColor: '#16A34A',
    Icon: CheckCircle2,
  },
};

export const StatusBadge: React.FC<{ status: TaskStatus; className?: string }> = ({
  status,
  className = '',
}) => {
  const cfg = TASK_STATUS_CONFIG[status];
  const Icon = cfg.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[13px] font-medium whitespace-nowrap ${cfg.bg} ${cfg.text} ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
};

// 4. Approval Status Badge (Separate from Task Status)
export const ApprovalBadge: React.FC<{ status: ApprovalStatus; className?: string }> = ({
  status,
  className = '',
}) => {
  if (status === 'none') return null;

  const map: Record<
    Exclude<ApprovalStatus, 'none'>,
    { label: string; bg: string; text: string; Icon: React.FC<{ className?: string }> }
  > = {
    pending: {
      label: 'รออนุมัติ',
      bg: 'bg-[#EEF2FF]',
      text: 'text-[#3730A3]',
      Icon: FileClock,
    },
    approved: {
      label: 'อนุมัติ',
      bg: 'bg-[#ECFDF5]',
      text: 'text-[#065F46]',
      Icon: FileCheck2,
    },
    rejected: {
      label: 'ไม่อนุมัติ',
      bg: 'bg-[#FEF2F2]',
      text: 'text-[#B91C1C]',
      Icon: FileX2,
    },
  };

  const cfg = map[status];
  const Icon = cfg.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[13px] font-medium whitespace-nowrap ${cfg.bg} ${cfg.text} ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
};

// 5. Overdue Warning Badge (NEVER a task status — separate red alert #E5484D)
export const OverdueBadge: React.FC<{ days: number; className?: string }> = ({
  days,
  className = '',
}) => {
  if (days <= 0) return null;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[13px] font-semibold whitespace-nowrap bg-[#FEF2F2] text-[#C81E1E] border border-[#FECACA] ${className}`}
      role="status"
    >
      <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-[#E5484D]" aria-hidden="true" />
      <span className="tabular-nums">เกินกำหนด {days} วัน</span>
    </span>
  );
};

// 6. Priority Badge (Always icon + text, never color alone)
export const PriorityBadge: React.FC<{ priority: Priority; className?: string }> = ({
  priority,
  className = '',
}) => {
  const map: Record<
    Priority,
    { label: string; bg: string; text: string; Icon: React.FC<{ className?: string }> }
  > = {
    high: {
      label: 'สูง',
      bg: 'bg-[#FFF1F2]',
      text: 'text-[#BE123C]',
      Icon: ArrowUp,
    },
    medium: {
      label: 'กลาง',
      bg: 'bg-[#FFFBEB]',
      text: 'text-[#B45309]',
      Icon: Minus,
    },
    low: {
      label: 'ต่ำ',
      bg: 'bg-[#F1F5F9]',
      text: 'text-[#334155]',
      Icon: ArrowDown,
    },
  };
  const cfg = map[priority];
  const Icon = cfg.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[13px] font-medium whitespace-nowrap ${cfg.bg} ${cfg.text} ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>สำคัญ: {cfg.label}</span>
    </span>
  );
};

// 7. Progress Bar (8px height, rounded)
export const ProgressBar: React.FC<{
  value: number;
  status?: TaskStatus;
  showLabel?: boolean;
  className?: string;
}> = ({ value, status, showLabel = false, className = '' }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const fillColor =
    status === 'completed'
      ? '#16A34A'
      : status === 'in_progress'
        ? '#D97706'
        : status === 'not_started'
          ? '#64748B'
          : clamped === 100
            ? '#16A34A'
            : '#4F46E5';

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div
        className="flex-1 h-2 bg-[#E2E8F0] rounded-full overflow-hidden"
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${clamped}%`, backgroundColor: fillColor }}
        />
      </div>
      {showLabel && (
        <span className="text-[13px] font-semibold text-[#1E293B] tabular-nums w-10 text-right shrink-0">
          {clamped}%
        </span>
      )}
    </div>
  );
};

// 8. Circular Initials Avatar
export const Avatar: React.FC<{
  initials: string;
  name: string;
  color?: string;
  size?: 'sm' | 'md' | 'lg';
}> = ({ initials, name, color = '#4F46E5', size = 'md' }) => {
  const sizeMap = {
    sm: 'w-8 h-8 text-[13px]',
    md: 'w-10 h-10 text-[14px]',
    lg: 'w-12 h-12 text-[16px]',
  };
  return (
    <span
      title={name}
      aria-label={name}
      className={`inline-flex items-center justify-center rounded-full font-semibold text-white shrink-0 select-none ${sizeMap[size]}`}
      style={{ backgroundColor: color }}
    >
      {initials}
    </span>
  );
};

// 9. Empty State
export const EmptyState: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ title, description, actionLabel, onAction }) => (
  <Card className="text-center py-14 px-6">
    <div className="w-14 h-14 mx-auto rounded-2xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center mb-4">
      <FolderOpen className="w-7 h-7" aria-hidden="true" />
    </div>
    <h3 className="text-[18px] font-semibold text-[#0F172A] mb-2">{title}</h3>
    <p className="text-[14px] text-[#334155] max-w-md mx-auto mb-6">{description}</p>
    {actionLabel && onAction && (
      <Button variant="primary" onClick={onAction}>
        {actionLabel}
      </Button>
    )}
  </Card>
);

// 10. Loading Skeleton State
export const SkeletonLoader: React.FC<{ rows?: number }> = ({ rows = 4 }) => (
  <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="กำลังโหลดข้อมูล">
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="bg-white rounded-2xl p-6 shadow-sm">
          <div className="h-4 bg-[#E2E8F0] rounded w-1/2 mb-4" />
          <div className="h-8 bg-[#E2E8F0] rounded w-1/3" />
        </div>
      ))}
    </div>
    <div className="bg-white rounded-2xl p-6 shadow-sm space-y-3">
      <div className="h-5 bg-[#E2E8F0] rounded w-1/4 mb-4" />
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="h-12 bg-[#F1F5F9] rounded-xl w-full" />
      ))}
    </div>
  </div>
);

// 11. Error State with Retry
export const ErrorState: React.FC<{
  title?: string;
  description?: string;
  onRetry: () => void;
}> = ({
  title = 'ไม่สามารถโหลดข้อมูลได้ในขณะนี้',
  description = 'ระบบเกิดข้อผิดพลาดชั่วคราวในการเชื่อมต่อข้อมูล กรุณาลองใหม่อีกครั้ง',
  onRetry,
}) => (
  <Card className="text-center py-12 px-6">
    <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FEF2F2] text-[#E5484D] flex items-center justify-center mb-4">
      <AlertTriangle className="w-7 h-7" aria-hidden="true" />
    </div>
    <h3 className="text-[18px] font-semibold text-[#0F172A] mb-2">{title}</h3>
    <p className="text-[14px] text-[#334155] max-w-md mx-auto mb-6">{description}</p>
    <Button variant="primary" icon={<RefreshCw className="w-4 h-4" />} onClick={onRetry}>
      ลองโหลดใหม่
    </Button>
  </Card>
);

// 12. Confirmation Modal (Used for Delete Project, etc.)
export const ConfirmModal: React.FC<{
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
  onConfirm: () => void;
  onCancel: () => void;
}> = ({
  open,
  title,
  description,
  confirmLabel = 'ยืนยัน',
  cancelLabel = 'ยกเลิก',
  variant = 'danger',
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 mb-3">
          <h3 id="confirm-modal-title" className="text-[18px] font-bold text-[#0F172A]">
            {title}
          </h3>
          <button
            type="button"
            onClick={onCancel}
            aria-label="ปิดหน้าต่าง"
            className="min-w-[44px] min-h-[44px] -mt-2 -mr-2 flex items-center justify-center rounded-xl text-[#334155] hover:bg-[#F1F5F9]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-[14px] text-[#334155] mb-6 leading-relaxed">{description}</p>
        <div className="flex items-center justify-end gap-3">
          <Button variant="secondary" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button variant={variant} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
};

// 13. Toast Container
export const ToastContainer: React.FC<{
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;
  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-3 max-w-sm w-[calc(100vw-2.5rem)]"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const isError = toast.type === 'error';
        const isInfo = toast.type === 'info';
        return (
          <div
            key={toast.id}
            className={`flex items-start gap-3 p-4 rounded-2xl shadow-lg bg-white border ${
              isError
                ? 'border-[#FECACA]'
                : isInfo
                  ? 'border-[#C7D2FE]'
                  : 'border-[#BBF7D0]'
            }`}
          >
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                isError
                  ? 'bg-[#FEF2F2] text-[#E5484D]'
                  : isInfo
                    ? 'bg-[#EEF2FF] text-[#4F46E5]'
                    : 'bg-[#DCFCE7] text-[#16A34A]'
              }`}
            >
              {isError ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <CheckCircle2 className="w-5 h-5" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[14px] font-semibold text-[#0F172A]">{toast.title}</p>
              {toast.description && (
                <p className="text-[13px] text-[#334155] mt-0.5">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="ปิดการแจ้งเตือน"
              className="w-8 h-8 flex items-center justify-center rounded-lg text-[#475569] hover:bg-[#F1F5F9]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
