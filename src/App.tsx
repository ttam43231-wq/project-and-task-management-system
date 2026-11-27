import React, { useCallback, useMemo, useState } from 'react';
import {
  Attachment,
  Department,
  NavRoute,
  NotificationItem,
  Priority,
  Project,
  Role,
  SubTask,
  Task,
  TaskStatus,
  ToastMessage,
  User,
} from './types';
import {
  INITIAL_DEPARTMENTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PROJECTS,
  INITIAL_TASKS,
  INITIAL_USERS,
  ROLE_LABELS,
} from './data/mockData';
import { calculateTaskProgress, getNowThaiTimestamp } from './utils/dateUtils';
import { Layout } from './components/Layout';
import { ErrorState, ToastContainer } from './components/ui/DesignSystem';
import { LoginScreen } from './screens/LoginScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { KanbanScreen } from './screens/KanbanScreen';
import { TaskFormScreen } from './screens/TaskFormScreen';
import { TaskDetailScreen } from './screens/TaskDetailScreen';
import { ApprovalScreen } from './screens/ApprovalScreen';
import { ExecutiveDashboardScreen } from './screens/ExecutiveDashboardScreen';
import { ReportsScreen } from './screens/ReportsScreen';
import { ProjectsScreen } from './screens/ProjectsScreen';
import { AdminScreen } from './screens/AdminScreen';

export default function App() {
  const [users, setUsers] = useState<User[]>(INITIAL_USERS);
  const [departments, setDepartments] = useState<Department[]>(INITIAL_DEPARTMENTS);
  const [projects, setProjects] = useState<Project[]>(INITIAL_PROJECTS);
  const [tasks, setTasks] = useState<Task[]>(INITIAL_TASKS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);

  // Start at LoginScreen (Screen 1) so user immediately sees Screen 1 and can log in as any role
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeRoute, setActiveRoute] = useState<NavRoute>('dashboard');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [previousRoute, setPreviousRoute] = useState<NavRoute>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback(
    (title: string, type: ToastMessage['type'] = 'success', description?: string) => {
      const id = `toast-${Date.now()}-${Math.random()}`;
      setToasts((prev) => [...prev, { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Role-based visible tasks:
  // - employee: strictly own tasks (assigned to self or created by self)
  // - manager: all tasks in own department (or cross-dept created by own department)
  // - executive & admin: all tasks across all departments
  const visibleTasks = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'employee') {
      return tasks.filter(
        (t) => t.assigneeId === currentUser.id || t.creatorId === currentUser.id
      );
    }
    if (currentUser.role === 'manager') {
      return tasks.filter(
        (t) =>
          t.department === currentUser.department ||
          t.creatorDepartment === currentUser.department
      );
    }
    return tasks;
  }, [tasks, currentUser]);

  const pendingApprovalCount = useMemo(() => {
    if (!currentUser) return 0;
    if (currentUser.role === 'admin') {
      return tasks.filter((t) => t.approvalStatus === 'pending').length;
    }
    if (currentUser.role === 'manager') {
      return tasks.filter(
        (t) =>
          t.approvalStatus === 'pending' &&
          (t.department === currentUser.department ||
            t.creatorDepartment === currentUser.department)
      ).length;
    }
    return 0;
  }, [tasks, currentUser]);

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    setActiveRoute('dashboard');
    setSearchQuery('');
    addToast(`ยินดีต้อนรับ ${user.name}`, 'success', `เข้าสู่ระบบในสิทธิ์ ${ROLE_LABELS[user.role]}`);
  };

  const handleSwitchUser = (user: User) => {
    setCurrentUser(user);
    setActiveRoute('dashboard');
    setSelectedTaskId(null);
    setEditingTaskId(null);
    setSearchQuery('');
    addToast(`สลับเป็น ${user.name}`, 'info', `สิทธิ์การใช้งาน: ${ROLE_LABELS[user.role]}`);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setActiveRoute('dashboard');
    setSelectedTaskId(null);
    setEditingTaskId(null);
    setSearchQuery('');
  };

  const handleOpenTaskDetail = (taskId: string) => {
    if (activeRoute !== 'task_detail') {
      setPreviousRoute(activeRoute);
    }
    setSelectedTaskId(taskId);
    setActiveRoute('task_detail');
  };

  const handleStartCreateTask = () => {
    setPreviousRoute(activeRoute);
    setEditingTaskId(null);
    setActiveRoute('task_form');
  };

  const handleStartEditTask = (task: Task) => {
    setPreviousRoute('task_detail');
    setEditingTaskId(task.id);
    setActiveRoute('task_form');
  };

  // Toggle subtask and auto-recalculate progress & audit history
  const handleToggleSubtask = (taskId: string, subtaskId: string) => {
    if (!currentUser || currentUser.role === 'executive') return;
    const now = getNowThaiTimestamp();
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== taskId) return task;
        const nextSubtasks = task.subtasks.map((st) =>
          st.id === subtaskId ? { ...st, completed: !st.completed } : st
        );
        const pct = calculateTaskProgress({
          subtasks: nextSubtasks,
          manualProgress: task.manualProgress,
        });
        const nextStatus: TaskStatus =
          pct === 100 ? 'completed' : pct === 0 ? 'not_started' : 'in_progress';
        return {
          ...task,
          subtasks: nextSubtasks,
          status: nextStatus,
          updatedBy: currentUser.name,
          updatedAt: now,
        };
      })
    );
    addToast('บันทึกความคืบหน้าแล้ว');
  };

  const handleUpdateManualProgress = (taskId: string, progress: number) => {
    if (!currentUser || currentUser.role === 'executive') return;
    const now = getNowThaiTimestamp();
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== taskId) return task;
        const nextStatus: TaskStatus =
          progress === 100 ? 'completed' : progress === 0 ? 'not_started' : 'in_progress';
        return {
          ...task,
          manualProgress: progress,
          status: nextStatus,
          updatedBy: currentUser.name,
          updatedAt: now,
        };
      })
    );
  };

  const handleChangeStatus = (taskId: string, status: TaskStatus) => {
    if (!currentUser || currentUser.role === 'executive') return;
    const now = getNowThaiTimestamp();
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== taskId) return task;
        // If no subtasks and moved to completed, set manualProgress to 100; if not_started, 0
        let manualProgress = task.manualProgress;
        if (task.subtasks.length === 0) {
          if (status === 'completed') manualProgress = 100;
          if (status === 'not_started') manualProgress = 0;
        }
        return {
          ...task,
          status,
          manualProgress,
          updatedBy: currentUser.name,
          updatedAt: now,
        };
      })
    );
    addToast('อัปเดตสถานะงานแล้ว');
  };

  const handleAddComment = (taskId: string, content: string) => {
    if (!currentUser || currentUser.role === 'executive') return;
    const now = getNowThaiTimestamp();
    const targetTask = tasks.find((t) => t.id === taskId);
    const isCross = targetTask ? targetTask.department !== currentUser.department : false;

    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId
          ? {
              ...task,
              comments: [
                ...task.comments,
                {
                  id: `cmt-${Date.now()}`,
                  authorId: currentUser.id,
                  authorName: currentUser.name,
                  authorDepartment: currentUser.department,
                  content,
                  createdAt: now,
                  isCrossDepartment: isCross,
                },
              ],
              updatedBy: currentUser.name,
              updatedAt: now,
            }
          : task
      )
    );

    if (targetTask && isCross) {
      setNotifications((prev) => [
        {
          id: `noti-${Date.now()}`,
          type: 'cross_dept_comment',
          title: 'มีคอมเมนต์ตอบกลับข้ามแผนก',
          message: `${currentUser.name} (${currentUser.department}) แสดงความคิดเห็นในงาน "${targetTask.title}"`,
          taskId,
          createdAt: now,
          read: false,
          targetRoles: ['employee', 'manager', 'admin'],
          senderName: currentUser.name,
          senderDepartment: currentUser.department,
        },
        ...prev,
      ]);
    }

    addToast('บันทึกข้อความอัปเดตแล้ว');
  };

  const handleAddAttachment = (taskId: string, attachment: Attachment) => {
    if (!currentUser || currentUser.role === 'executive') return;
    const now = getNowThaiTimestamp();
    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId
          ? {
              ...task,
              attachments: [...task.attachments, attachment],
              updatedBy: currentUser.name,
              updatedAt: now,
            }
          : task
      )
    );
    addToast('แนบไฟล์เอกสารเรียบร้อยแล้ว');
  };

  const handleSubmitApproval = (taskId: string) => {
    if (!currentUser || currentUser.role === 'executive') return;
    const now = getNowThaiTimestamp();
    const targetTask = tasks.find((t) => t.id === taskId);
    if (!targetTask) return;

    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId
          ? {
              ...task,
              status: 'completed',
              approvalStatus: 'pending',
              approvalSubmittedAt: now,
              rejectionReason: undefined,
              updatedBy: currentUser.name,
              updatedAt: now,
            }
          : task
      )
    );

    setNotifications((prev) => [
      {
        id: `noti-${Date.now()}`,
        type: 'approval_request',
        title: targetTask.isCrossDepartment ? 'คำขออนุมัติงานข้ามแผนก' : 'มีคำขออนุมัติงานใหม่',
        message: `${currentUser.name} ส่งงาน "${targetTask.title}" เพื่อขออนุมัติ`,
        taskId,
        createdAt: now,
        read: false,
        targetRoles: ['manager', 'admin'],
        senderName: currentUser.name,
        senderDepartment: currentUser.department,
      },
      ...prev,
    ]);

    addToast('ส่งคำขออนุมัติเรียบร้อยแล้ว', 'success', 'หัวหน้าแผนกจะได้รับการแจ้งเตือนทันที');
  };

  const handleApproveTask = (taskId: string) => {
    if (!currentUser) return;
    const now = getNowThaiTimestamp();
    const target = tasks.find((t) => t.id === taskId);
    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId
          ? {
              ...task,
              approvalStatus: 'approved',
              approvalReviewedBy: currentUser.name,
              approvalReviewedAt: now,
              rejectionReason: undefined,
              updatedBy: currentUser.name,
              updatedAt: now,
            }
          : task
      )
    );
    if (target) {
      setNotifications((prev) => [
        {
          id: `noti-${Date.now()}`,
          type: 'approval_result',
          title: 'งานได้รับการอนุมัติแล้ว',
          message: `${currentUser.name} อนุมัติงาน "${target.title}" เรียบร้อยแล้ว`,
          taskId,
          createdAt: now,
          read: false,
          targetRoles: ['employee', 'manager'],
          senderName: currentUser.name,
          senderDepartment: currentUser.department,
        },
        ...prev,
      ]);
    }
    addToast('อนุมัติงานเรียบร้อยแล้ว');
  };

  const handleRejectTask = (taskId: string, reason: string) => {
    if (!currentUser) return;
    const now = getNowThaiTimestamp();
    const target = tasks.find((t) => t.id === taskId);
    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId
          ? {
              ...task,
              approvalStatus: 'rejected',
              approvalReviewedBy: currentUser.name,
              approvalReviewedAt: now,
              rejectionReason: reason,
              updatedBy: currentUser.name,
              updatedAt: now,
            }
          : task
      )
    );
    if (target) {
      setNotifications((prev) => [
        {
          id: `noti-${Date.now()}`,
          type: 'approval_result',
          title: 'งานถูกส่งกลับเพื่อแก้ไข',
          message: `${currentUser.name} ไม่อนุมัติงาน "${target.title}" เหตุผล: ${reason}`,
          taskId,
          createdAt: now,
          read: false,
          targetRoles: ['employee', 'manager'],
          senderName: currentUser.name,
          senderDepartment: currentUser.department,
        },
        ...prev,
      ]);
    }
    addToast('ส่งกลับงานให้ผู้สร้างแก้ไขแล้ว', 'info');
  };

  const handleSaveTaskForm = (data: {
    id?: string;
    title: string;
    description: string;
    projectId: string;
    assigneeId: string;
    department: string;
    priority: Priority;
    startDate: string;
    dueDate: string;
    subtasks: SubTask[];
    manualProgress: number;
    attachments: Attachment[];
    submitForApproval: boolean;
  }) => {
    if (!currentUser) return;
    const now = getNowThaiTimestamp();
    const pct = calculateTaskProgress({
      subtasks: data.subtasks,
      manualProgress: data.manualProgress,
    });
    const derivedStatus: TaskStatus =
      pct === 100 ? 'completed' : pct === 0 ? 'not_started' : 'in_progress';
    const isCross = data.department !== currentUser.department;

    if (data.id) {
      // Update existing task
      setTasks((prev) =>
        prev.map((t) =>
          t.id === data.id
            ? {
                ...t,
                title: data.title,
                description: data.description,
                projectId: data.projectId,
                assigneeId: data.assigneeId,
                department: data.department,
                priority: data.priority,
                startDate: data.startDate,
                dueDate: data.dueDate,
                subtasks: data.subtasks,
                manualProgress: data.manualProgress,
                attachments: data.attachments,
                isCrossDepartment: data.department !== t.creatorDepartment,
                status: derivedStatus,
                approvalStatus: data.submitForApproval ? 'pending' : t.approvalStatus,
                approvalSubmittedAt: data.submitForApproval ? now : t.approvalSubmittedAt,
                updatedBy: currentUser.name,
                updatedAt: now,
              }
            : t
        )
      );
      setSelectedTaskId(data.id);
      setActiveRoute('task_detail');
      addToast(data.submitForApproval ? 'บันทึกและส่งขออนุมัติแล้ว' : 'บันทึกการแก้ไขงานแล้ว');
    } else {
      // Create new task
      const newId = `task-${Date.now()}`;
      const newTask: Task = {
        id: newId,
        title: data.title,
        description: data.description,
        projectId: data.projectId,
        assigneeId: data.assigneeId,
        department: data.department,
        creatorId: currentUser.id,
        creatorDepartment: currentUser.department,
        priority: data.priority,
        status: derivedStatus,
        approvalStatus: data.submitForApproval ? 'pending' : 'none',
        approvalSubmittedAt: data.submitForApproval ? now : undefined,
        isCrossDepartment: isCross,
        startDate: data.startDate,
        dueDate: data.dueDate,
        subtasks: data.subtasks,
        manualProgress: data.manualProgress,
        attachments: data.attachments,
        comments: [],
        createdBy: currentUser.name,
        createdAt: now,
        updatedBy: currentUser.name,
        updatedAt: now,
      };
      setTasks((prev) => [newTask, ...prev]);

      if (data.submitForApproval) {
        setNotifications((prev) => [
          {
            id: `noti-${Date.now()}`,
            type: 'approval_request',
            title: isCross ? 'คำขออนุมัติงานข้ามแผนก' : 'มีคำขออนุมัติงานใหม่',
            message: `${currentUser.name} สร้างและส่งงาน "${data.title}" เพื่อขออนุมัติ`,
            taskId: newId,
            createdAt: now,
            read: false,
            targetRoles: ['manager', 'admin'],
            senderName: currentUser.name,
            senderDepartment: currentUser.department,
          },
          ...prev,
        ]);
      }

      setSelectedTaskId(newId);
      setActiveRoute('task_detail');
      addToast(data.submitForApproval ? 'สร้างงานและส่งขออนุมัติแล้ว' : 'บันทึกร่างงานใหม่แล้ว');
    }
  };

  // Admin Handlers
  const handleSaveProject = (project: Project, isNew: boolean) => {
    setProjects((prev) =>
      isNew ? [project, ...prev] : prev.map((p) => (p.id === project.id ? project : p))
    );
    addToast(isNew ? 'เพิ่มโครงการใหม่แล้ว' : 'บันทึกข้อมูลโครงการแล้ว');
  };

  const handleDeleteProject = (projectId: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
    addToast('ลบโครงการเรียบร้อยแล้ว', 'info');
  };

  const handleUpdateUserRole = (userId: string, role: Role) => {
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role } : u)));
    addToast('อัปเดตสิทธิ์ผู้ใช้งานแล้ว');
  };

  const handleToggleUserStatus = (userId: string) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId ? { ...u, status: u.status === 'active' ? 'locked' : 'active' } : u
      )
    );
    addToast('อัปเดตสถานะบัญชีผู้ใช้แล้ว');
  };

  const handleAddUser = (user: User) => {
    setUsers((prev) => [...prev, user]);
    addToast('เพิ่มบัญชีผู้ใช้ใหม่แล้ว');
  };

  const handleSaveDepartment = (dept: Department, isNew: boolean) => {
    setDepartments((prev) =>
      isNew ? [...prev, dept] : prev.map((d) => (d.id === dept.id ? dept : d))
    );
    addToast(isNew ? 'เพิ่มแผนกใหม่แล้ว' : 'บันทึกข้อมูลแผนกแล้ว');
  };

  // Render Screen 1: Login if unauthenticated
  if (!currentUser) {
    return (
      <>
        <LoginScreen users={users} onLoginSuccess={handleLoginSuccess} />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const selectedTask = tasks.find((t) => t.id === selectedTaskId);
  const editingTask = editingTaskId ? tasks.find((t) => t.id === editingTaskId) : null;

  return (
    <>
      <Layout
        currentUser={currentUser}
        users={users}
        activeRoute={activeRoute}
        searchQuery={searchQuery}
        pendingApprovalCount={pendingApprovalCount}
        notifications={notifications}
        tasks={tasks}
        onNavigate={(route) => {
          setActiveRoute(route);
          if (route !== 'task_detail') setSelectedTaskId(null);
        }}
        onSearchChange={setSearchQuery}
        onMarkNotificationRead={(id) =>
          setNotifications((prev) =>
            prev.map((n) => (n.id === id ? { ...n, read: true } : n))
          )
        }
        onMarkAllNotificationsRead={() =>
          setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
        }
        onOpenTask={handleOpenTaskDetail}
        onSwitchUser={handleSwitchUser}
        onLogout={handleLogout}
      >
        {/* Screen 2 (Employee/Manager/Admin) OR Screen 7 (Executive Read-Only) */}
        {activeRoute === 'dashboard' &&
          (currentUser.role === 'executive' ? (
            <ExecutiveDashboardScreen
              currentUser={currentUser}
              tasks={tasks}
              users={users}
              projects={projects}
              departments={departments}
              searchQuery={searchQuery}
              onOpenTaskDetail={handleOpenTaskDetail}
            />
          ) : (
            <DashboardScreen
              currentUser={currentUser}
              tasks={visibleTasks}
              users={users}
              projects={projects}
              searchQuery={searchQuery}
              onCreateTask={handleStartCreateTask}
              onOpenTaskDetail={handleOpenTaskDetail}
              onToggleSubtask={handleToggleSubtask}
              onUpdateManualProgress={handleUpdateManualProgress}
              onChangeStatus={handleChangeStatus}
              onAddQuickNote={handleAddComment}
            />
          ))}

        {/* Screen 3: Kanban Board */}
        {activeRoute === 'tasks' && (
          <KanbanScreen
            currentUser={currentUser}
            tasks={visibleTasks}
            users={users}
            projects={projects}
            searchQuery={searchQuery}
            onCreateTask={handleStartCreateTask}
            onOpenTaskDetail={handleOpenTaskDetail}
            onChangeStatus={handleChangeStatus}
          />
        )}

        {/* Screen 4: Create / Edit Task Form */}
        {activeRoute === 'task_form' && currentUser.role !== 'executive' && (
          <TaskFormScreen
            currentUser={currentUser}
            editingTask={editingTask}
            projects={projects}
            users={users}
            onSaveTask={handleSaveTaskForm}
            onCancel={() => setActiveRoute(previousRoute)}
          />
        )}

        {/* Screen 5: Task Detail */}
        {activeRoute === 'task_detail' &&
          (selectedTask ? (
            <TaskDetailScreen
              task={selectedTask}
              project={projects.find((p) => p.id === selectedTask.projectId)}
              assignee={users.find((u) => u.id === selectedTask.assigneeId)}
              creator={users.find((u) => u.id === selectedTask.creatorId)}
              currentUser={currentUser}
              onBack={() => setActiveRoute(previousRoute)}
              onEditTask={handleStartEditTask}
              onToggleSubtask={handleToggleSubtask}
              onUpdateManualProgress={handleUpdateManualProgress}
              onChangeStatus={handleChangeStatus}
              onSubmitApproval={handleSubmitApproval}
              onAddComment={handleAddComment}
              onAddAttachment={handleAddAttachment}
            />
          ) : (
            <ErrorState
              title="ไม่พบข้อมูลรายการงานที่ต้องการ"
              description="รายการงานนี้อาจถูกลบหรืออยู่นอกเหนือสิทธิ์การเข้าถึงของคุณ"
              onRetry={() => setActiveRoute('dashboard')}
            />
          ))}

        {/* Screen 6: Manager Approval List */}
        {activeRoute === 'approvals' &&
          (currentUser.role === 'manager' || currentUser.role === 'admin') && (
            <ApprovalScreen
              currentUser={currentUser}
              tasks={tasks}
              users={users}
              projects={projects}
              onApproveTask={handleApproveTask}
              onRejectTask={handleRejectTask}
              onOpenTaskDetail={handleOpenTaskDetail}
            />
          )}

        {/* Projects Overview */}
        {activeRoute === 'projects' && (
          <ProjectsScreen
            currentUser={currentUser}
            projects={projects}
            tasks={visibleTasks}
            users={users}
            searchQuery={searchQuery}
            onOpenTaskDetail={handleOpenTaskDetail}
            onCreateTask={handleStartCreateTask}
            onOpenAdminProjects={() => setActiveRoute('admin')}
          />
        )}

        {/* Screen 8: Summary Reports */}
        {activeRoute === 'reports' && (
          <ReportsScreen
            currentUser={currentUser}
            tasks={visibleTasks}
            users={users}
            projects={projects}
            departments={departments}
            onOpenTaskDetail={handleOpenTaskDetail}
            onExportSuccess={(msg) => addToast(msg)}
          />
        )}

        {/* Screen 9: Admin Console (Admin only) */}
        {activeRoute === 'admin' && currentUser.role === 'admin' && (
          <AdminScreen
            currentUser={currentUser}
            projects={projects}
            tasks={tasks}
            users={users}
            departments={departments}
            onSaveProject={handleSaveProject}
            onDeleteProject={handleDeleteProject}
            onUpdateUserRole={handleUpdateUserRole}
            onToggleUserStatus={handleToggleUserStatus}
            onAddUser={handleAddUser}
            onSaveDepartment={handleSaveDepartment}
          />
        )}
      </Layout>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
