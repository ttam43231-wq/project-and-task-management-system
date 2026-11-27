import React, { useMemo } from 'react';
import { Briefcase, Calendar, Plus, Settings, Users } from 'lucide-react';
import { Project, Task, User } from '../types';
import {
  calculateTaskProgress,
  formatThaiDateRange,
  getOverdueDays,
} from '../utils/dateUtils';
import {
  Avatar,
  Button,
  Card,
  EmptyState,
  OverdueBadge,
  ProgressBar,
  StatusBadge,
} from '../components/ui/DesignSystem';

interface ProjectsScreenProps {
  currentUser: User;
  projects: Project[];
  tasks: Task[];
  users: User[];
  searchQuery: string;
  onOpenTaskDetail: (taskId: string) => void;
  onCreateTask: () => void;
  onOpenAdminProjects: () => void;
}

export const ProjectsScreen: React.FC<ProjectsScreenProps> = ({
  currentUser,
  projects,
  tasks,
  users,
  searchQuery,
  onOpenTaskDetail,
  onCreateTask,
  onOpenAdminProjects,
}) => {
  const userMap = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.departments.some((d) => d.toLowerCase().includes(q))
      );
    });
  }, [projects, searchQuery]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <Briefcase className="w-6 h-6 text-[#4F46E5]" />
            <h1 className="text-[24px] font-bold text-[#0F172A]">โครงการทั้งหมด</h1>
          </div>
          <p className="text-[14px] text-[#334155] mt-1">
            โครงสร้างลำดับชั้น: โครงการ → งาน → งานย่อย ติดตามความคืบหน้าของแต่ละโครงการได้ครบถ้วน
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {currentUser.role === 'admin' && (
            <Button
              variant="secondary"
              icon={<Settings className="w-4 h-4" />}
              onClick={onOpenAdminProjects}
            >
              จัดการโครงการ (Admin)
            </Button>
          )}
          {currentUser.role !== 'executive' && (
            <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={onCreateTask}>
              สร้างงานใหม่
            </Button>
          )}
        </div>
      </div>

      {filteredProjects.length === 0 ? (
        <EmptyState
          title="ไม่พบโครงการที่ค้นหา"
          description="ลองล้างคำค้นหาด้านบนเพื่อดูโครงการทั้งหมดในระบบ"
        />
      ) : (
        <div className="space-y-6">
          {filteredProjects.map((project) => {
            const projTasks = tasks.filter((t) => t.projectId === project.id);
            const avgProgress =
              projTasks.length === 0
                ? 0
                : Math.round(
                    projTasks.reduce((sum, t) => sum + calculateTaskProgress(t), 0) /
                      projTasks.length
                  );
            const members = project.memberIds
              .map((id) => userMap.get(id))
              .filter((u): u is User => Boolean(u));

            return (
              <Card key={project.id} padding="md" className="space-y-5">
                {/* Project Header */}
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-4 border-b border-[#EDEFF7]">
                  <div className="space-y-2 max-w-2xl">
                    <h2 className="text-[20px] font-bold text-[#0F172A]">{project.name}</h2>
                    <p className="text-[14px] text-[#334155] leading-relaxed">
                      {project.description}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-[#334155] pt-1">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#1E293B]">
                        <Calendar className="w-4 h-4 text-[#4F46E5]" />
                        <span className="tabular-nums">
                          {formatThaiDateRange(project.startDate, project.endDate)}
                        </span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        แผนกที่เกี่ยวข้อง:{' '}
                        <strong className="text-[#0F172A]">{project.departments.join(', ')}</strong>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-[#4F46E5]" />
                        <span>สมาชิก {members.length} คน</span>
                      </span>
                    </div>
                  </div>

                  <div className="lg:w-64 shrink-0 space-y-2">
                    <div className="flex items-center justify-between text-[14px]">
                      <span className="font-semibold text-[#334155]">ความคืบหน้าโครงการ</span>
                      <span className="text-[20px] font-bold text-[#4F46E5] tabular-nums">
                        {avgProgress}%
                      </span>
                    </div>
                    <ProgressBar value={avgProgress} />
                    <div className="flex items-center -space-x-2 pt-1">
                      {members.slice(0, 6).map((m) => (
                        <div key={m.id} className="ring-2 ring-white rounded-full">
                          <Avatar
                            initials={m.initials}
                            name={m.name}
                            color={m.avatarColor}
                            size="sm"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Tasks inside this Project */}
                <div>
                  <h3 className="text-[15px] font-bold text-[#0F172A] mb-3">
                    รายการงานในโครงการ ({projTasks.length} งาน)
                  </h3>
                  {projTasks.length === 0 ? (
                    <p className="text-[14px] text-[#475569]">
                      ยังไม่มีรายการงานภายใต้สิทธิ์ที่คุณมองเห็นในโครงการนี้
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {projTasks.map((task) => {
                        const assignee = userMap.get(task.assigneeId);
                        const progress = calculateTaskProgress(task);
                        const overdue = getOverdueDays(task);
                        return (
                          <button
                            key={task.id}
                            type="button"
                            onClick={() => onOpenTaskDetail(task.id)}
                            className="text-left p-4 rounded-xl bg-[#F5F6FB] hover:bg-[#EEF2FF] transition-colors cursor-pointer space-y-2.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-[15px] font-bold text-[#0F172A]">
                                {task.title}
                              </span>
                              <StatusBadge status={task.status} />
                            </div>
                            {overdue > 0 && <OverdueBadge days={overdue} />}
                            <ProgressBar value={progress} status={task.status} showLabel />
                            <div className="flex items-center justify-between text-[13px] text-[#334155]">
                              <span>
                                ผู้รับผิดชอบ: {assignee?.name ?? '-'} ({task.department})
                              </span>
                              <span className="tabular-nums">
                                {task.subtasks.length > 0
                                  ? `งานย่อย ${task.subtasks.filter((s) => s.completed).length}/${task.subtasks.length}`
                                  : 'ไม่มีงานย่อย'}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
