import { Task } from '../types';

// Fixed reference date per specification: 27 พฤศจิกายน 2569 (2026-11-27)
export const TODAY_ISO = '2026-11-27';
export const CURRENT_YEAR_CE = 2026;
export const CURRENT_YEAR_BE = 2569;
export const CURRENT_MONTH_INDEX = 10; // November (0-indexed)

const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

const THAI_MONTHS_FULL = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatThaiDate(iso: string, shortYear = false): string {
  if (!iso) return '-';
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const beYear = y + 543;
  const yearStr = shortYear ? String(beYear).slice(-2) : String(beYear);
  return `${d} ${THAI_MONTHS_SHORT[m - 1]} ${yearStr}`;
}

export function formatThaiDateRange(startIso: string, endIso: string): string {
  return `${formatThaiDate(startIso)} – ${formatThaiDate(endIso)}`;
}

export function formatThaiMonthYear(monthIndex: number, ceYear: number): string {
  return `${THAI_MONTHS_FULL[monthIndex]} ${ceYear + 543}`;
}

export function getShortMonthLabel(monthIndex: number): string {
  return THAI_MONTHS_SHORT[monthIndex];
}

export function getNowThaiTimestamp(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `27 พ.ย. 2569 ${hh}:${mm} น.`;
}

export function diffDays(fromIso: string, toIso: string): number {
  const a = parseISODate(fromIso);
  const b = parseISODate(toIso);
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((b.getTime() - a.getTime()) / msPerDay);
}

/**
 * Returns number of overdue days if dueDate < TODAY_ISO and status !== 'completed'.
 * Returns 0 if not overdue.
 */
export function getOverdueDays(task: Pick<Task, 'dueDate' | 'status'>): number {
  if (task.status === 'completed') return 0;
  const overdue = diffDays(task.dueDate, TODAY_ISO);
  return overdue > 0 ? overdue : 0;
}

/**
 * Returns remaining days (>= 0) until dueDate from TODAY_ISO.
 * Returns null if completed or already overdue.
 */
export function getRemainingDays(task: Pick<Task, 'dueDate' | 'status'>): number | null {
  if (task.status === 'completed') return null;
  const remaining = diffDays(TODAY_ISO, task.dueDate);
  if (remaining < 0) return null;
  return remaining;
}

/**
 * Calculates task progress:
 * - If subtasks exist, strictly auto-calculated from completed subtasks.
 * - If no subtasks, uses manualProgress.
 */
export function calculateTaskProgress(task: Pick<Task, 'subtasks' | 'manualProgress'>): number {
  if (task.subtasks.length > 0) {
    const done = task.subtasks.filter((s) => s.completed).length;
    return Math.round((done / task.subtasks.length) * 100);
  }
  return Math.max(0, Math.min(100, Math.round(task.manualProgress)));
}

export function canSubmitForApproval(task: Task): { allowed: boolean; reason?: string } {
  if (task.approvalStatus === 'pending') {
    return { allowed: false, reason: 'งานนี้อยู่ระหว่างรออนุมัติจากหัวหน้าแผนกแล้ว' };
  }
  if (task.approvalStatus === 'approved') {
    return { allowed: false, reason: 'งานนี้ได้รับการอนุมัติเรียบร้อยแล้ว' };
  }
  if (task.subtasks.length > 0) {
    const remaining = task.subtasks.filter((s) => !s.completed).length;
    if (remaining > 0) {
      return {
        allowed: false,
        reason: `กรุณาทำเครื่องหมายเสร็จสิ้นในงานย่อยให้ครบก่อนส่งขออนุมัติ (เหลืออีก ${remaining} รายการ)`,
      };
    }
  } else {
    const pct = calculateTaskProgress(task);
    if (pct < 100) {
      return {
        allowed: false,
        reason: `ความคืบหน้าต้องครบ 100% ก่อนส่งขออนุมัติ (ปัจจุบัน ${pct}%)`,
      };
    }
  }
  return { allowed: true };
}
