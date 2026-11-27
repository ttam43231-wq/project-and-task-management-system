import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  Building2,
  Check,
  Edit3,
  Lock,
  Plus,
  Settings,
  ShieldCheck,
  Trash2,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import { Department, Project, Role, Task, User } from '../types';
import { ROLE_LABELS } from '../data/mockData';
import {
  calculateTaskProgress,
  formatThaiDateRange,
  getNowThaiTimestamp,
} from '../utils/dateUtils';
import {
  Avatar,
  Button,
  Card,
  ConfirmModal,
  ProgressBar,
} from '../components/ui/DesignSystem';

interface AdminScreenProps {
  currentUser: User;
  projects: Project[];
  tasks: Task[];
  users: User[];
  departments: Department[];
  onSaveProject: (project: Project, isNew: boolean) => void;
  onDeleteProject: (projectId: string) => void;
  onUpdateUserRole: (userId: string, role: Role) => void;
  onToggleUserStatus: (userId: string) => void;
  onAddUser: (user: User) => void;
  onSaveDepartment: (dept: Department, isNew: boolean) => void;
}

type AdminTab = 'projects' | 'users' | 'departments' | 'permissions';

export const AdminScreen: React.FC<AdminScreenProps> = ({
  currentUser,
  projects,
  tasks,
  users,
  departments,
  onSaveProject,
  onDeleteProject,
  onUpdateUserRole,
  onToggleUserStatus,
  onAddUser,
  onSaveDepartment,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('projects');

  // Project Modal State
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [projName, setProjName] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projDepts, setProjDepts] = useState<string[]>([]);
  const [projStart, setProjStart] = useState('2026-11-27');
  const [projEnd, setProjEnd] = useState('2026-12-31');
  const [projMembers, setProjMembers] = useState<string[]>([]);
  const [projError, setProjError] = useState('');

  // Confirm Delete Project Modal
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);

  // Add User Modal State
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserCode, setNewUserCode] = useState('');
  const [newUserDept, setNewUserDept] = useState(departments[0]?.name ?? 'ไอที');
  const [newUserPosition, setNewUserPosition] = useState('');
  const [newUserRole, setNewUserRole] = useState<Role>('employee');
  const [userError, setUserError] = useState('');

  // Department Modal State
  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [deptName, setDeptName] = useState('');
  const [deptCode, setDeptCode] = useState('');
  const [deptDesc, setDeptDesc] = useState('');
  const [deptError, setDeptError] = useState('');

  const openCreateProject = () => {
    setEditingProject(null);
    setProjName('');
    setProjDesc('');
    setProjDepts(['ไอที']);
    setProjStart('2026-11-27');
    setProjEnd('2026-12-31');
    setProjMembers([currentUser.id]);
    setProjError('');
    setProjectModalOpen(true);
  };

  const openEditProject = (p: Project) => {
    setEditingProject(p);
    setProjName(p.name);
    setProjDesc(p.description);
    setProjDepts(p.departments);
    setProjStart(p.startDate);
    setProjEnd(p.endDate);
    setProjMembers(p.memberIds);
    setProjError('');
    setProjectModalOpen(true);
  };

  const handleProjectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projName.trim()) {
      setProjError('กรุณากรอกชื่อโครงการ');
      return;
    }
    if (projDepts.length === 0) {
      setProjError('กรุณาเลือกแผนกที่เกี่ยวข้องอย่างน้อย 1 แผนก');
      return;
    }
    if (projEnd < projStart) {
      setProjError('วันที่สิ้นสุดโครงการต้องไม่ก่อนวันที่เริ่มต้น');
      return;
    }
    const projectObj: Project = {
      id: editingProject?.id ?? `proj-${Date.now()}`,
      name: projName.trim(),
      description: projDesc.trim() || 'โครงการดำเนินงานภายในองค์กร',
      departments: projDepts,
      startDate: projStart,
      endDate: projEnd,
      memberIds: projMembers,
      createdBy: editingProject?.createdBy ?? currentUser.name,
      createdAt: editingProject?.createdAt ?? getNowThaiTimestamp(),
    };
    onSaveProject(projectObj, !editingProject);
    setProjectModalOpen(false);
  };

  const handleCreateUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim() || !newUserCode.trim() || !newUserPosition.trim()) {
      setUserError('กรุณากรอกชื่อ รหัสพนักงาน และตำแหน่งให้ครบถ้วน');
      return;
    }
    if (users.some((u) => u.employeeCode.toUpperCase() === newUserCode.trim().toUpperCase())) {
      setUserError('รหัสพนักงานนี้มีอยู่ในระบบแล้ว');
      return;
    }
    const trimmed = newUserName.trim();
    const cleaned = trimmed.replace(/^คุณ/, '').trim();
    const shortName = cleaned.split(' ')[0] || trimmed;
    const initials = shortName.slice(0, 2);

    onAddUser({
      id: `user-${Date.now()}`,
      employeeCode: newUserCode.trim().toUpperCase(),
      password: '1234',
      name: trimmed.startsWith('คุณ') ? trimmed : `คุณ${trimmed}`,
      shortName,
      initials,
      department: newUserDept,
      position: newUserPosition.trim(),
      role: newUserRole,
      status: 'active',
      email: `${newUserCode.trim().toLowerCase()}@siamindustry.co.th`,
      avatarColor: '#4F46E5',
    });
    setUserModalOpen(false);
    setNewUserName('');
    setNewUserCode('');
    setNewUserPosition('');
    setUserError('');
  };

  const handleDeptSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptName.trim() || !deptCode.trim()) {
      setDeptError('กรุณากรอกชื่อแผนกและรหัสแผนก');
      return;
    }
    onSaveDepartment(
      {
        id: editingDept?.id ?? `dept-${Date.now()}`,
        name: deptName.trim(),
        code: deptCode.trim().toUpperCase(),
        description: deptDesc.trim() || 'หน่วยงานปฏิบัติการภายในองค์กร',
        managerId: editingDept?.managerId,
      },
      !editingDept
    );
    setDeptModalOpen(false);
  };

  const projectProgressMap = useMemo(() => {
    const map = new Map<string, { avg: number; count: number }>();
    projects.forEach((p) => {
      const pTasks = tasks.filter((t) => t.projectId === p.id);
      const avg =
        pTasks.length === 0
          ? 0
          : Math.round(
              pTasks.reduce((sum, t) => sum + calculateTaskProgress(t), 0) / pTasks.length
            );
      map.set(p.id, { avg, count: pTasks.length });
    });
    return map;
  }, [projects, tasks]);

  const permissionMatrix = [
    {
      capability: 'ดู Dashboard และตารางเวลางาน',
      employee: 'เฉพาะงานของตนเอง',
      manager: 'งานทั้งหมดในแผนก',
      executive: 'ทุกแผนก (อ่านอย่างเดียว)',
      admin: 'ภาพรวมทั้งระบบ',
    },
    {
      capability: 'สร้างและแก้ไขรายการงาน / อัปเดตความคืบหน้า',
      employee: 'ได้ (งานของตนเอง)',
      manager: 'ได้ (งานในแผนก)',
      executive: 'ไม่ได้ (อ่านอย่างเดียว)',
      admin: 'ได้ทั้งหมด',
    },
    {
      capability: 'ตรวจสอบและอนุมัติ / ไม่อนุมัติงาน',
      employee: 'ไม่ได้',
      manager: 'ได้ (แผนกตนเองและงานข้ามแผนก)',
      executive: 'ไม่ได้ (อ่านอย่างเดียว)',
      admin: 'ได้ทั้งหมด',
    },
    {
      capability: 'ดูรายงานสรุปผลและส่งออกไฟล์',
      employee: 'เฉพาะงานของตนเอง',
      manager: 'รายงานทั้งแผนก',
      executive: 'รายงานทุกแผนก',
      admin: 'รายงานทุกแผนก',
    },
    {
      capability: 'สร้าง / แก้ไข / ลบโครงการ',
      employee: 'ไม่ได้',
      manager: 'ไม่ได้',
      executive: 'ไม่ได้',
      admin: 'ได้ (เฉพาะ Admin)',
    },
    {
      capability: 'จัดการผู้ใช้ แผนก และกำหนดสิทธิ์',
      employee: 'ไม่ได้',
      manager: 'ไม่ได้',
      executive: 'ไม่ได้',
      admin: 'ได้ (เฉพาะ Admin)',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <div className="flex items-center gap-2.5">
          <Settings className="w-6 h-6 text-[#4F46E5]" />
          <h1 className="text-[24px] font-bold text-[#0F172A]">ผู้ดูแลระบบ (Admin)</h1>
        </div>
        <p className="text-[14px] text-[#334155] mt-1">
          จัดการโครงการหลัก บัญชีผู้ใช้งาน โครงสร้างแผนก และตรวจสอบขอบเขตสิทธิ์ของแต่ละตำแหน่ง
        </p>
      </div>

      {/* 4 Tabs: โครงการ | ผู้ใช้ | แผนก | สิทธิ์ */}
      <div
        className="inline-flex flex-wrap items-center gap-2 bg-white p-1.5 rounded-2xl shadow-xs"
        role="tablist"
        aria-label="หมวดหมู่ผู้ดูแลระบบ"
      >
        {(
          [
            { id: 'projects' as AdminTab, label: 'โครงการ', Icon: Briefcase, count: projects.length },
            { id: 'users' as AdminTab, label: 'ผู้ใช้', Icon: Users, count: users.length },
            { id: 'departments' as AdminTab, label: 'แผนก', Icon: Building2, count: departments.length },
            { id: 'permissions' as AdminTab, label: 'สิทธิ์', Icon: ShieldCheck },
          ]
        ).map((tab) => {
          const Icon = tab.Icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[44px] px-4 rounded-xl text-[14px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#4F46E5] text-white shadow-sm'
                  : 'text-[#334155] hover:bg-[#F5F6FB]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`px-2 py-0.5 rounded-md text-[12px] font-bold tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-[#EDEFF7] text-[#1E293B]'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: โครงการ */}
      {activeTab === 'projects' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-[18px] font-bold text-[#0F172A]">
              รายการโครงการทั้งหมด ({projects.length})
            </h2>
            <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={openCreateProject}>
              เพิ่มโครงการ
            </Button>
          </div>

          <Card padding="none" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[820px]">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[13px] font-semibold text-[#334155]">
                    <th className="py-3.5 px-6">ชื่อโครงการ</th>
                    <th className="py-3.5 px-4">แผนกที่เกี่ยวข้อง</th>
                    <th className="py-3.5 px-4">วันที่เริ่มต้น – สิ้นสุด</th>
                    <th className="py-3.5 px-4">ความคืบหน้า</th>
                    <th className="py-3.5 px-6 text-right">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] text-[14px]">
                  {projects.map((p) => {
                    const stats = projectProgressMap.get(p.id) ?? { avg: 0, count: 0 };
                    return (
                      <tr key={p.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-4 px-6">
                          <div className="font-bold text-[#0F172A]">{p.name}</div>
                          <div className="text-[13px] text-[#334155] mt-0.5 line-clamp-1">
                            {p.description}
                          </div>
                        </td>
                        <td className="py-4 px-4 text-[#1E293B] font-medium">
                          {p.departments.join(', ')}
                        </td>
                        <td className="py-4 px-4 text-[#1E293B] tabular-nums whitespace-nowrap">
                          {formatThaiDateRange(p.startDate, p.endDate)}
                        </td>
                        <td className="py-4 px-4 w-52">
                          <ProgressBar value={stats.avg} showLabel />
                          <div className="text-[12px] text-[#475569] mt-1 tabular-nums">
                            {stats.count} งาน · สมาชิก {p.memberIds.length} คน
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="secondary"
                              size="sm"
                              icon={<Edit3 className="w-4 h-4" />}
                              onClick={() => openEditProject(p)}
                            >
                              แก้ไข
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              icon={<Trash2 className="w-4 h-4" />}
                              onClick={() => setDeleteTarget(p)}
                            >
                              ลบ
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 2: ผู้ใช้ */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-[18px] font-bold text-[#0F172A]">
              บัญชีผู้ใช้งานในระบบ ({users.length})
            </h2>
            <Button
              variant="primary"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => {
                setUserError('');
                setUserModalOpen(true);
              }}
            >
              เพิ่มผู้ใช้ใหม่
            </Button>
          </div>

          <Card padding="none" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[840px]">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[13px] font-semibold text-[#334155]">
                    <th className="py-3.5 px-6">ชื่อผู้ใช้งาน</th>
                    <th className="py-3.5 px-4">แผนก</th>
                    <th className="py-3.5 px-4">ตำแหน่ง / บทบาท (4 แบบ)</th>
                    <th className="py-3.5 px-4">สถานะบัญชี</th>
                    <th className="py-3.5 px-6 text-right">การจัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] text-[14px]">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <Avatar
                            initials={u.initials}
                            name={u.name}
                            color={u.avatarColor}
                            size="sm"
                          />
                          <div>
                            <div className="font-bold text-[#0F172A]">{u.name}</div>
                            <div className="text-[12px] text-[#334155] tabular-nums">
                              รหัส {u.employeeCode} · {u.position}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4 font-medium text-[#1E293B]">{u.department}</td>
                      <td className="py-4 px-4">
                        <label className="sr-only" htmlFor={`role-select-${u.id}`}>
                          เลือกบทบาทของ {u.name}
                        </label>
                        <select
                          id={`role-select-${u.id}`}
                          value={u.role}
                          disabled={u.id === currentUser.id}
                          onChange={(e) => onUpdateUserRole(u.id, e.target.value as Role)}
                          className="min-h-[42px] px-3 rounded-xl border border-[#CBD5E1] bg-white text-[14px] font-medium text-[#0F172A] disabled:bg-[#F5F6FB] focus:border-[#4F46E5] outline-none cursor-pointer"
                        >
                          <option value="employee">พนักงาน</option>
                          <option value="manager">หัวหน้าแผนก</option>
                          <option value="executive">ผู้บริหาร</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td className="py-4 px-4">
                        {u.status === 'active' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#DCFCE7] text-[#166534] text-[13px] font-semibold">
                            <Check className="w-3.5 h-3.5" />
                            <span>ใช้งานปกติ</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FEF2F2] text-[#C81E1E] text-[13px] font-semibold">
                            <Lock className="w-3.5 h-3.5" />
                            <span>บัญชีถูกล็อก</span>
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-6 text-right">
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={u.id === currentUser.id}
                          icon={
                            u.status === 'active' ? (
                              <Lock className="w-4 h-4" />
                            ) : (
                              <Unlock className="w-4 h-4" />
                            )
                          }
                          onClick={() => onToggleUserStatus(u.id)}
                        >
                          {u.status === 'active' ? 'ล็อกบัญชี' : 'ปลดล็อก'}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 3: แผนก */}
      {activeTab === 'departments' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-[18px] font-bold text-[#0F172A]">
              โครงสร้างแผนกภายในองค์กร ({departments.length})
            </h2>
            <Button
              variant="primary"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => {
                setEditingDept(null);
                setDeptName('');
                setDeptCode('');
                setDeptDesc('');
                setDeptError('');
                setDeptModalOpen(true);
              }}
            >
              เพิ่มแผนกใหม่
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {departments.map((dept) => {
              const memberCount = users.filter((u) => u.department === dept.name).length;
              const taskCount = tasks.filter((t) => t.department === dept.name).length;
              const manager = users.find(
                (u) => u.department === dept.name && u.role === 'manager'
              );
              return (
                <Card key={dept.id} padding="md" className="flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[18px] font-bold text-[#0F172A]">แผนก{dept.name}</h3>
                      <span className="px-2.5 py-1 rounded-lg bg-[#EEF2FF] text-[#3730A3] text-[13px] font-bold tabular-nums">
                        {dept.code}
                      </span>
                    </div>
                    <p className="text-[14px] text-[#334155] leading-relaxed">{dept.description}</p>
                  </div>

                  <div className="pt-3 border-t border-[#EDEFF7] space-y-2">
                    <div className="text-[13px] text-[#334155]">
                      หัวหน้าแผนก:{' '}
                      <strong className="text-[#0F172A]">{manager?.name ?? 'ยังไม่ระบุ'}</strong>
                    </div>
                    <div className="flex items-center justify-between text-[13px] text-[#334155] tabular-nums">
                      <span>บุคลากร {memberCount} คน · งานทั้งหมด {taskCount} งาน</span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingDept(dept);
                          setDeptName(dept.name);
                          setDeptCode(dept.code);
                          setDeptDesc(dept.description);
                          setDeptError('');
                          setDeptModalOpen(true);
                        }}
                        className="text-[#4F46E5] font-semibold hover:underline cursor-pointer"
                      >
                        แก้ไข
                      </button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: สิทธิ์ (Permission Matrix) */}
      {activeTab === 'permissions' && (
        <Card padding="md" className="space-y-5">
          <div>
            <h2 className="text-[18px] font-bold text-[#0F172A]">
              คำอธิบายสิทธิ์การใช้งานตามตำแหน่ง (ใครเห็นอะไรได้บ้าง)
            </h2>
            <p className="text-[14px] text-[#334155] mt-1">
              ระบบกำหนดขอบเขตการมองเห็นเมนู ข้อมูล และปุ่มคำสั่งแตกต่างกันตามตำแหน่งงานโดยอัตโนมัติ
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="bg-[#F5F6FB] border-b border-[#E2E8F0] text-[14px] font-bold text-[#0F172A]">
                  <th className="py-4 px-5">ความสามารถ / เมนูในระบบ</th>
                  <th className="py-4 px-4">{ROLE_LABELS.employee}</th>
                  <th className="py-4 px-4">{ROLE_LABELS.manager}</th>
                  <th className="py-4 px-4">{ROLE_LABELS.executive}</th>
                  <th className="py-4 px-5">{ROLE_LABELS.admin}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-[14px]">
                {permissionMatrix.map((row, idx) => (
                  <tr key={idx} className="hover:bg-[#F8FAFC]">
                    <td className="py-4 px-5 font-semibold text-[#0F172A]">{row.capability}</td>
                    <td className="py-4 px-4 text-[#334155]">{row.employee}</td>
                    <td className="py-4 px-4 text-[#334155]">{row.manager}</td>
                    <td className="py-4 px-4 text-[#334155]">{row.executive}</td>
                    <td className="py-4 px-5 font-medium text-[#4F46E5]">{row.admin}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Create / Edit Project Modal */}
      {projectModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
          onClick={() => setProjectModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#EDEFF7] mb-5">
              <h3 id="project-modal-title" className="text-[19px] font-bold text-[#0F172A]">
                {editingProject ? 'แก้ไขโครงการ' : 'เพิ่มโครงการใหม่'}
              </h3>
              <button
                type="button"
                onClick={() => setProjectModalOpen(false)}
                aria-label="ปิดหน้าต่าง"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#334155] hover:bg-[#F1F5F9] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {projError && (
              <div className="mb-4 p-3.5 rounded-xl bg-[#FEF2F2] text-[#C81E1E] text-[14px] font-medium">
                {projError}
              </div>
            )}

            <form onSubmit={handleProjectSubmit} className="space-y-4">
              <div>
                <label htmlFor="proj-name" className="block text-[14px] font-semibold text-[#0F172A] mb-1">
                  ชื่อโครงการ <span className="text-[#E5484D]">*</span>
                </label>
                <input
                  id="proj-name"
                  type="text"
                  value={projName}
                  onChange={(e) => setProjName(e.target.value)}
                  placeholder="เช่น ปรับปรุงระบบคลังสินค้าอัตโนมัติ"
                  className="w-full min-h-[44px] px-4 rounded-xl border border-[#CBD5E1] text-[14px]"
                />
              </div>

              <div>
                <label htmlFor="proj-desc" className="block text-[14px] font-semibold text-[#0F172A] mb-1">
                  รายละเอียดโครงการ
                </label>
                <textarea
                  id="proj-desc"
                  rows={3}
                  value={projDesc}
                  onChange={(e) => setProjDesc(e.target.value)}
                  placeholder="ระบุเป้าหมายและขอบเขตของโครงการ..."
                  className="w-full p-3.5 rounded-xl border border-[#CBD5E1] text-[14px] resize-none"
                />
              </div>

              {/* Multi-select Departments */}
              <div>
                <span className="block text-[14px] font-semibold text-[#0F172A] mb-2">
                  แผนกที่เกี่ยวข้อง (เลือกได้หลายแผนก) <span className="text-[#E5484D]">*</span>
                </span>
                <div className="flex flex-wrap gap-2">
                  {departments.map((d) => {
                    const checked = projDepts.includes(d.name);
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() =>
                          setProjDepts((prev) =>
                            checked ? prev.filter((x) => x !== d.name) : [...prev, d.name]
                          )
                        }
                        className={`min-h-[42px] px-3.5 rounded-xl text-[14px] font-medium border transition-colors cursor-pointer ${
                          checked
                            ? 'bg-[#EEF2FF] border-[#4F46E5] text-[#3730A3] font-semibold'
                            : 'bg-white border-[#CBD5E1] text-[#334155] hover:bg-[#F8FAFC]'
                        }`}
                      >
                        {checked ? '✓ ' : ''}
                        แผนก{d.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="proj-start" className="block text-[14px] font-semibold text-[#0F172A] mb-1">
                    วันที่เริ่มต้น
                  </label>
                  <input
                    id="proj-start"
                    type="date"
                    value={projStart}
                    onChange={(e) => setProjStart(e.target.value)}
                    className="w-full min-h-[44px] px-4 rounded-xl border border-[#CBD5E1] text-[14px] tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="proj-end" className="block text-[14px] font-semibold text-[#0F172A] mb-1">
                    วันที่สิ้นสุด
                  </label>
                  <input
                    id="proj-end"
                    type="date"
                    value={projEnd}
                    onChange={(e) => setProjEnd(e.target.value)}
                    className="w-full min-h-[44px] px-4 rounded-xl border border-[#CBD5E1] text-[14px] tabular-nums"
                  />
                </div>
              </div>

              {/* Project Members */}
              <div>
                <span className="block text-[14px] font-semibold text-[#0F172A] mb-2">
                  สมาชิกในโครงการ ({projMembers.length} คน)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto p-3 rounded-xl bg-[#F5F6FB]">
                  {users
                    .filter((u) => u.status === 'active')
                    .map((u) => {
                      const checked = projMembers.includes(u.id);
                      return (
                        <label
                          key={u.id}
                          className="flex items-center gap-2.5 p-2 rounded-lg bg-white cursor-pointer hover:bg-[#EEF2FF]/50"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setProjMembers((prev) =>
                                checked ? prev.filter((id) => id !== u.id) : [...prev, u.id]
                              )
                            }
                            className="w-4 h-4 accent-[#4F46E5]"
                          />
                          <span className="text-[13px] font-medium text-[#0F172A] truncate">
                            {u.name} ({u.department})
                          </span>
                        </label>
                      );
                    })}
                </div>
              </div>

              <div className="pt-4 border-t border-[#EDEFF7] flex justify-end gap-3">
                <Button variant="secondary" onClick={() => setProjectModalOpen(false)}>
                  ยกเลิก
                </Button>
                <Button type="submit" variant="primary">
                  {editingProject ? 'บันทึกการแก้ไข' : 'สร้างโครงการ'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add User Modal */}
      {userModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setUserModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#EDEFF7] mb-4">
              <h3 className="text-[18px] font-bold text-[#0F172A]">เพิ่มบัญชีผู้ใช้ใหม่</h3>
              <button
                type="button"
                onClick={() => setUserModalOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#334155] hover:bg-[#F1F5F9]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {userError && (
              <div className="mb-3 p-3 rounded-xl bg-[#FEF2F2] text-[#C81E1E] text-[13px] font-medium">
                {userError}
              </div>
            )}
            <form onSubmit={handleCreateUserSubmit} className="space-y-3.5">
              <div>
                <label className="block text-[14px] font-semibold text-[#0F172A] mb-1">
                  ชื่อ-นามสกุล
                </label>
                <input
                  type="text"
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  placeholder="เช่น คุณสมหญิง รักงาน"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBD5E1] text-[14px]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[14px] font-semibold text-[#0F172A] mb-1">
                    รหัสพนักงาน
                  </label>
                  <input
                    type="text"
                    value={newUserCode}
                    onChange={(e) => setNewUserCode(e.target.value)}
                    placeholder="เช่น EMP010"
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBD5E1] text-[14px]"
                  />
                </div>
                <div>
                  <label className="block text-[14px] font-semibold text-[#0F172A] mb-1">
                    แผนก
                  </label>
                  <select
                    value={newUserDept}
                    onChange={(e) => setNewUserDept(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#CBD5E1] bg-white text-[14px]"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[14px] font-semibold text-[#0F172A] mb-1">
                  ตำแหน่งงาน
                </label>
                <input
                  type="text"
                  value={newUserPosition}
                  onChange={(e) => setNewUserPosition(e.target.value)}
                  placeholder="เช่น เจ้าหน้าที่วางแผนการผลิต"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBD5E1] text-[14px]"
                />
              </div>
              <div>
                <label className="block text-[14px] font-semibold text-[#0F172A] mb-1">
                  บทบาทสิทธิ์ในระบบ
                </label>
                <select
                  value={newUserRole}
                  onChange={(e) => setNewUserRole(e.target.value as Role)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBD5E1] bg-white text-[14px]"
                >
                  <option value="employee">พนักงาน</option>
                  <option value="manager">หัวหน้าแผนก</option>
                  <option value="executive">ผู้บริหาร</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="pt-3 flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setUserModalOpen(false)}>
                  ยกเลิก
                </Button>
                <Button type="submit" variant="primary">
                  บันทึกผู้ใช้
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Department Modal */}
      {deptModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setDeptModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#EDEFF7] mb-4">
              <h3 className="text-[18px] font-bold text-[#0F172A]">
                {editingDept ? 'แก้ไขข้อมูลแผนก' : 'เพิ่มแผนกใหม่'}
              </h3>
              <button
                type="button"
                onClick={() => setDeptModalOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#334155] hover:bg-[#F1F5F9]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {deptError && (
              <div className="mb-3 p-3 rounded-xl bg-[#FEF2F2] text-[#C81E1E] text-[13px] font-medium">
                {deptError}
              </div>
            )}
            <form onSubmit={handleDeptSubmit} className="space-y-3.5">
              <div>
                <label className="block text-[14px] font-semibold text-[#0F172A] mb-1">
                  ชื่อแผนก
                </label>
                <input
                  type="text"
                  value={deptName}
                  onChange={(e) => setDeptName(e.target.value)}
                  placeholder="เช่น จัดซื้อ"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBD5E1] text-[14px]"
                />
              </div>
              <div>
                <label className="block text-[14px] font-semibold text-[#0F172A] mb-1">
                  รหัสแผนก
                </label>
                <input
                  type="text"
                  value={deptCode}
                  onChange={(e) => setDeptCode(e.target.value)}
                  placeholder="เช่น PRC"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBD5E1] text-[14px]"
                />
              </div>
              <div>
                <label className="block text-[14px] font-semibold text-[#0F172A] mb-1">
                  หน้าที่ความรับผิดชอบ
                </label>
                <textarea
                  rows={3}
                  value={deptDesc}
                  onChange={(e) => setDeptDesc(e.target.value)}
                  className="w-full p-3 rounded-xl border border-[#CBD5E1] text-[14px] resize-none"
                />
              </div>
              <div className="pt-3 flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setDeptModalOpen(false)}>
                  ยกเลิก
                </Button>
                <Button type="submit" variant="primary">
                  บันทึกแผนก
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Project Confirmation Modal */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="ยืนยันการลบโครงการ"
        description={
          deleteTarget
            ? `คุณต้องการลบโครงการ "${deleteTarget.name}" ใช่หรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้`
            : ''
        }
        confirmLabel="ยืนยันลบโครงการ"
        cancelLabel="ยกเลิก"
        variant="danger"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteProject(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
};
