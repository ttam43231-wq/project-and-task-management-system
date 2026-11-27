export type Role = 'employee' | 'manager' | 'executive' | 'admin';

export type TaskStatus = 'not_started' | 'in_progress' | 'completed';

export type ApprovalStatus = 'none' | 'pending' | 'approved' | 'rejected';

export type Priority = 'high' | 'medium' | 'low';

export type UserAccountStatus = 'active' | 'locked';

export interface Department {
  id: string;
  name: string;
  code: string;
  managerId?: string;
  description: string;
}

export interface User {
  id: string;
  employeeCode: string;
  password: string;
  name: string;
  shortName: string;
  initials: string;
  department: string;
  position: string;
  role: Role;
  status: UserAccountStatus;
  email: string;
  avatarColor: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  departments: string[];
  startDate: string; // YYYY-MM-DD (Gregorian 2026 = BE 2569)
  endDate: string;
  memberIds: string[];
  createdBy: string;
  createdAt: string;
}

export interface SubTask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Attachment {
  id: string;
  name: string;
  size: string;
  uploadedBy: string;
  uploadedAt: string;
}

export interface TaskComment {
  id: string;
  authorId: string;
  authorName: string;
  authorDepartment: string;
  content: string;
  createdAt: string;
  isCrossDepartment?: boolean;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  projectId: string;
  assigneeId: string;
  department: string; // auto-filled from assignee
  creatorId: string;
  creatorDepartment: string;
  priority: Priority;
  status: TaskStatus;
  approvalStatus: ApprovalStatus;
  approvalSubmittedAt?: string;
  approvalReviewedBy?: string;
  approvalReviewedAt?: string;
  rejectionReason?: string;
  isCrossDepartment: boolean;
  startDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  subtasks: SubTask[];
  manualProgress: number; // 0-100 used only when subtasks.length === 0
  attachments: Attachment[];
  comments: TaskComment[];
  createdBy: string;
  createdAt: string;
  updatedBy: string;
  updatedAt: string;
}

export type NotificationType = 'approval_request' | 'cross_dept_comment' | 'due_soon' | 'approval_result';

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  taskId: string;
  createdAt: string;
  read: boolean;
  targetRoles: Role[];
  targetUserId?: string;
  senderName: string;
  senderDepartment: string;
}

export type NavRoute =
  | 'dashboard'
  | 'tasks'
  | 'approvals'
  | 'projects'
  | 'reports'
  | 'admin'
  | 'task_form'
  | 'task_detail';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}
