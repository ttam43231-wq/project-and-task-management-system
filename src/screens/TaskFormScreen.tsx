import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Info,
  Paperclip,
  Plus,
  Save,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import { Attachment, Priority, Project, SubTask, Task, User } from '../types';
import { getNowThaiTimestamp } from '../utils/dateUtils';
import { Avatar, Button, Card } from '../components/ui/DesignSystem';

interface TaskFormScreenProps {
  currentUser: User;
  editingTask?: Task | null;
  projects: Project[];
  users: User[];
  onSaveTask: (taskData: {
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
  }) => void;
  onCancel: () => void;
}

export const TaskFormScreen: React.FC<TaskFormScreenProps> = ({
  currentUser,
  editingTask,
  projects,
  users,
  onSaveTask,
  onCancel,
}) => {
  const activeUsers = useMemo(
    () => users.filter((u) => u.status === 'active' && u.role !== 'executive'),
    [users]
  );

  const [title, setTitle] = useState(editingTask?.title ?? '');
  const [description, setDescription] = useState(editingTask?.description ?? '');
  const [projectId, setProjectId] = useState(editingTask?.projectId ?? projects[0]?.id ?? '');
  const [assigneeId, setAssigneeId] = useState(editingTask?.assigneeId ?? currentUser.id);
  const [assigneeSearch, setAssigneeSearch] = useState('');
  const [showAssigneeDropdown, setShowAssigneeDropdown] = useState(false);
  const [priority, setPriority] = useState<Priority>(editingTask?.priority ?? 'medium');
  const [startDate, setStartDate] = useState(editingTask?.startDate ?? '2026-11-27');
  const [dueDate, setDueDate] = useState(editingTask?.dueDate ?? '2026-12-05');
  const [subtasks, setSubtasks] = useState<SubTask[]>(editingTask?.subtasks ?? []);
  const [newSubtaskText, setNewSubtaskText] = useState('');
  const [manualProgress, setManualProgress] = useState<number>(editingTask?.manualProgress ?? 0);
  const [attachments, setAttachments] = useState<Attachment[]>(editingTask?.attachments ?? []);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedAssignee = useMemo(
    () => users.find((u) => u.id === assigneeId),
    [users, assigneeId]
  );

  const filteredAssignees = useMemo(() => {
    const q = assigneeSearch.trim().toLowerCase();
    if (!q) return activeUsers;
    return activeUsers.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q) ||
        u.employeeCode.toLowerCase().includes(q)
    );
  }, [activeUsers, assigneeSearch]);

  // Auto-filled department from assignee
  const autoDepartment = selectedAssignee?.department ?? currentUser.department;
  const isCrossDepartment = autoDepartment !== currentUser.department;

  const autoSubtaskProgress = useMemo(() => {
    if (subtasks.length === 0) return manualProgress;
    const done = subtasks.filter((s) => s.completed).length;
    return Math.round((done / subtasks.length) * 100);
  }, [subtasks, manualProgress]);

  const addSubtask = () => {
    if (!newSubtaskText.trim()) return;
    setSubtasks((prev) => [
      ...prev,
      { id: `st-${Date.now()}`, title: newSubtaskText.trim(), completed: false },
    ]);
    setNewSubtaskText('');
  };

  const removeSubtask = (id: string) => {
    setSubtasks((prev) => prev.filter((s) => s.id !== id));
  };

  const moveSubtask = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= subtasks.length) return;
    const copy = [...subtasks];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    setSubtasks(copy);
  };

  const toggleSubtaskCompleted = (id: string) => {
    setSubtasks((prev) =>
      prev.map((s) => (s.id === id ? { ...s, completed: !s.completed } : s))
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const added: Attachment[] = Array.from(files).map((file, idx) => ({
      id: `att-${Date.now()}-${idx}`,
      name: file.name,
      size:
        file.size > 1024 * 1024
          ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
          : `${Math.max(1, Math.round(file.size / 1024))} KB`,
      uploadedBy: currentUser.name,
      uploadedAt: getNowThaiTimestamp(),
    }));
    setAttachments((prev) => [...prev, ...added]);
    e.target.value = '';
  };

  const validate = (submitForApproval: boolean): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!title.trim()) nextErrors.title = 'กรุณากรอกชื่องาน';
    if (!description.trim()) nextErrors.description = 'กรุณากรอกรายละเอียดงาน';
    if (!projectId) nextErrors.projectId = 'กรุณาเลือกโครงการ';
    if (!assigneeId) nextErrors.assigneeId = 'กรุณาเลือกผู้รับผิดชอบ';
    if (!startDate) nextErrors.startDate = 'กรุณาระบุวันที่เริ่มต้น';
    if (!dueDate) nextErrors.dueDate = 'กรุณาระบุวันกำหนดส่ง';
    if (startDate && dueDate && dueDate < startDate) {
      nextErrors.dueDate = 'วันกำหนดส่งต้องไม่ก่อนวันที่เริ่มต้น';
    }
    if (submitForApproval && autoSubtaskProgress < 100) {
      nextErrors.approval =
        subtasks.length > 0
          ? 'ต้องติ๊กงานย่อยครบทุกรายการ (100%) ก่อนส่งขออนุมัติ หรือเลือก "บันทึกร่าง" เพื่อทำต่อภายหลัง'
          : 'ความคืบหน้าต้องครบ 100% ก่อนส่งขออนุมัติ หรือเลือก "บันทึกร่าง"';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (submitForApproval: boolean) => {
    if (!validate(submitForApproval)) return;
    onSaveTask({
      id: editingTask?.id,
      title: title.trim(),
      description: description.trim(),
      projectId,
      assigneeId,
      department: autoDepartment,
      priority,
      startDate,
      dueDate,
      subtasks,
      manualProgress,
      attachments,
      submitForApproval,
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[40px] inline-flex items-center gap-1.5 text-[14px] font-medium text-[#4F46E5] hover:underline mb-1 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>ย้อนกลับ</span>
          </button>
          <h1 className="text-[24px] font-bold text-[#0F172A]">
            {editingTask ? 'แก้ไขรายการงาน' : 'สร้างงานใหม่'}
          </h1>
          <p className="text-[14px] text-[#334155] mt-0.5">
            กรอกข้อมูลงาน โครงการ ผู้รับผิดชอบ และรายการงานย่อยให้ครบถ้วน
          </p>
        </div>
      </div>

      {/* Cross-department notice */}
      {isCrossDepartment && (
        <div
          role="status"
          className="p-4 rounded-2xl bg-[#EEF2FF] border border-[#C7D2FE] flex items-start gap-3 text-[#1E1B4B]"
        >
          <Info className="w-5 h-5 text-[#4F46E5] shrink-0 mt-0.5" />
          <div className="text-[14px]">
            <p className="font-bold">
              งานข้ามแผนก จะส่งอนุมัติต่อไปยังหัวหน้าแผนกปลายทาง
            </p>
            <p className="text-[13px] text-[#334155] mt-0.5">
              ผู้สร้างอยู่แผนก{currentUser.department} แต่ผู้รับผิดชอบอยู่แผนก{autoDepartment} ระบบจะเพิ่มขั้นตอนการตรวจสอบของหัวหน้าแผนก{autoDepartment}โดยอัตโนมัติ
            </p>
          </div>
        </div>
      )}

      {/* Approval eligibility inline error if user clicked submit */}
      {errors.approval && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] flex items-start gap-3 text-[#B91C1C]"
        >
          <AlertCircle className="w-5 h-5 text-[#E5484D] shrink-0 mt-0.5" />
          <p className="text-[14px] font-medium">{errors.approval}</p>
        </div>
      )}

      <Card padding="lg" className="space-y-6">
        {/* Basic Info */}
        <div className="space-y-4">
          <h2 className="text-[17px] font-bold text-[#0F172A] pb-2 border-b border-[#EDEFF7]">
            ข้อมูลหลักของงาน
          </h2>

          {/* Task Name */}
          <div>
            <label htmlFor="task-title" className="block text-[14px] font-semibold text-[#0F172A] mb-1.5">
              ชื่องาน <span className="text-[#E5484D]">*</span>
            </label>
            <input
              id="task-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setErrors((prev) => ({ ...prev, title: '' }));
              }}
              placeholder="เช่น ตรวจเช็กสต็อกวัตถุดิบประจำเดือน"
              className={`w-full min-h-[46px] px-4 rounded-xl border text-[15px] text-[#0F172A] outline-none ${
                errors.title
                  ? 'border-[#E5484D] bg-[#FEF2F2]/40'
                  : 'border-[#CBD5E1] focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/20'
              }`}
            />
            {errors.title && (
              <p className="text-[13px] font-medium text-[#C81E1E] mt-1.5">{errors.title}</p>
            )}
          </div>

          {/* Description */}
          <div>
            <label htmlFor="task-desc" className="block text-[14px] font-semibold text-[#0F172A] mb-1.5">
              รายละเอียดงาน <span className="text-[#E5484D]">*</span>
            </label>
            <textarea
              id="task-desc"
              rows={4}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                setErrors((prev) => ({ ...prev, description: '' }));
              }}
              placeholder="ระบุขอบเขตงาน ผลลัพธ์ที่คาดหวัง หรือรายละเอียดที่ผู้รับผิดชอบควรทราบ..."
              className={`w-full p-4 rounded-xl border text-[14px] text-[#0F172A] outline-none resize-y ${
                errors.description
                  ? 'border-[#E5484D] bg-[#FEF2F2]/40'
                  : 'border-[#CBD5E1] focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/20'
              }`}
            />
            {errors.description && (
              <p className="text-[13px] font-medium text-[#C81E1E] mt-1.5">{errors.description}</p>
            )}
          </div>

          {/* Project & Priority */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="task-project" className="block text-[14px] font-semibold text-[#0F172A] mb-1.5">
                โครงการ <span className="text-[#E5484D]">*</span>
              </label>
              <select
                id="task-project"
                value={projectId}
                onChange={(e) => {
                  setProjectId(e.target.value);
                  setErrors((prev) => ({ ...prev, projectId: '' }));
                }}
                className="w-full min-h-[46px] px-4 rounded-xl border border-[#CBD5E1] bg-white text-[14px] text-[#0F172A] focus:border-[#4F46E5] outline-none cursor-pointer"
              >
                <option value="">-- เลือกโครงการ --</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              {errors.projectId && (
                <p className="text-[13px] font-medium text-[#C81E1E] mt-1.5">{errors.projectId}</p>
              )}
            </div>

            <div>
              <span className="block text-[14px] font-semibold text-[#0F172A] mb-1.5">
                ระดับความสำคัญ (Priority)
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { value: 'high' as Priority, label: 'สูง' },
                    { value: 'medium' as Priority, label: 'กลาง' },
                    { value: 'low' as Priority, label: 'ต่ำ' },
                  ]
                ).map((item) => {
                  const active = priority === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setPriority(item.value)}
                      className={`min-h-[46px] rounded-xl border text-[14px] font-semibold transition-all cursor-pointer ${
                        active
                          ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#3730A3]'
                          : 'border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Assignee (Searchable Selector) & Auto-filled Department */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="relative">
              <label
                htmlFor="assignee-search"
                className="block text-[14px] font-semibold text-[#0F172A] mb-1.5"
              >
                ผู้รับผิดชอบ <span className="text-[#E5484D]">*</span>
              </label>
              <button
                type="button"
                id="assignee-search"
                onClick={() => setShowAssigneeDropdown((v) => !v)}
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#CBD5E1] bg-white flex items-center justify-between gap-2 text-left hover:border-[#94A3B8] cursor-pointer"
              >
                {selectedAssignee ? (
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Avatar
                      initials={selectedAssignee.initials}
                      name={selectedAssignee.name}
                      color={selectedAssignee.avatarColor}
                      size="sm"
                    />
                    <span className="truncate text-[14px] font-medium text-[#0F172A]">
                      {selectedAssignee.name} ({selectedAssignee.department})
                    </span>
                  </span>
                ) : (
                  <span className="text-[#64748B]">เลือกผู้รับผิดชอบ...</span>
                )}
                <Search className="w-4 h-4 text-[#475569] shrink-0" />
              </button>

              {showAssigneeDropdown && (
                <div className="absolute left-0 right-0 mt-1.5 bg-white rounded-2xl shadow-xl border border-[#E2E8F0] z-30 overflow-hidden">
                  <div className="p-2.5 border-b border-[#F1F5F9]">
                    <input
                      type="text"
                      autoFocus
                      value={assigneeSearch}
                      onChange={(e) => setAssigneeSearch(e.target.value)}
                      placeholder="ค้นหาชื่อ หรือแผนก..."
                      className="w-full min-h-[40px] px-3 rounded-lg bg-[#F5F6FB] text-[14px] text-[#0F172A] outline-none focus:ring-2 focus:ring-[#4F46E5]/30"
                    />
                  </div>
                  <div className="max-h-56 overflow-y-auto py-1">
                    {filteredAssignees.length === 0 ? (
                      <div className="py-4 text-center text-[13px] text-[#475569]">
                        ไม่พบรายชื่อพนักงาน
                      </div>
                    ) : (
                      filteredAssignees.map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => {
                            setAssigneeId(u.id);
                            setShowAssigneeDropdown(false);
                            setAssigneeSearch('');
                            setErrors((prev) => ({ ...prev, assigneeId: '' }));
                          }}
                          className={`w-full min-h-[46px] px-3.5 py-2 flex items-center justify-between gap-2 text-left hover:bg-[#F5F6FB] cursor-pointer ${
                            u.id === assigneeId ? 'bg-[#EEF2FF]' : ''
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <Avatar
                              initials={u.initials}
                              name={u.name}
                              color={u.avatarColor}
                              size="sm"
                            />
                            <span className="min-w-0">
                              <span className="block text-[14px] font-medium text-[#0F172A] truncate">
                                {u.name}
                              </span>
                              <span className="block text-[12px] text-[#334155]">
                                {u.position} · แผนก{u.department}
                              </span>
                            </span>
                          </span>
                          <span className="text-[12px] text-[#475569] tabular-nums shrink-0">
                            {u.employeeCode}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
              {errors.assigneeId && (
                <p className="text-[13px] font-medium text-[#C81E1E] mt-1.5">{errors.assigneeId}</p>
              )}
            </div>

            <div>
              <label htmlFor="auto-dept" className="block text-[14px] font-semibold text-[#0F172A] mb-1.5">
                แผนก (กรอกอัตโนมัติจากผู้รับผิดชอบ)
              </label>
              <input
                id="auto-dept"
                type="text"
                readOnly
                value={`แผนก${autoDepartment}`}
                className="w-full min-h-[46px] px-4 rounded-xl border border-[#E2E8F0] bg-[#F5F6FB] text-[14px] font-semibold text-[#334155] cursor-not-allowed"
              />
            </div>
          </div>

          {/* Start Date & Due Date */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="start-date" className="block text-[14px] font-semibold text-[#0F172A] mb-1.5">
                วันที่เริ่มต้น <span className="text-[#E5484D]">*</span>
              </label>
              <input
                id="start-date"
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setErrors((prev) => ({ ...prev, startDate: '', dueDate: '' }));
                }}
                className="w-full min-h-[46px] px-4 rounded-xl border border-[#CBD5E1] text-[14px] text-[#0F172A] tabular-nums focus:border-[#4F46E5] outline-none"
              />
              {errors.startDate && (
                <p className="text-[13px] font-medium text-[#C81E1E] mt-1.5">{errors.startDate}</p>
              )}
            </div>

            <div>
              <label htmlFor="due-date" className="block text-[14px] font-semibold text-[#0F172A] mb-1.5">
                วันกำหนดส่ง <span className="text-[#E5484D]">*</span>
              </label>
              <input
                id="due-date"
                type="date"
                min={startDate}
                value={dueDate}
                onChange={(e) => {
                  setDueDate(e.target.value);
                  setErrors((prev) => ({ ...prev, dueDate: '' }));
                }}
                className={`w-full min-h-[46px] px-4 rounded-xl border text-[14px] text-[#0F172A] tabular-nums outline-none ${
                  errors.dueDate
                    ? 'border-[#E5484D] bg-[#FEF2F2]/40'
                    : 'border-[#CBD5E1] focus:border-[#4F46E5]'
                }`}
              />
              {errors.dueDate && (
                <p className="text-[13px] font-medium text-[#C81E1E] mt-1.5">{errors.dueDate}</p>
              )}
            </div>
          </div>
        </div>

        {/* Subtasks & Automatic / Manual Progress Section */}
        <div className="space-y-4 pt-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#EDEFF7]">
            <div>
              <h2 className="text-[17px] font-bold text-[#0F172A]">งานย่อย (Sub-task)</h2>
              <p className="text-[13px] text-[#334155]">
                {subtasks.length > 0
                  ? 'เปอร์เซ็นต์จะคำนวณอัตโนมัติจากงานย่อย (ไม่ต้องกรอกเอง)'
                  : 'หากไม่มีงานย่อย สามารถเลื่อนกำหนดเปอร์เซ็นต์ความคืบหน้าได้ด้านล่าง'}
              </p>
            </div>
            <span className="text-[15px] font-bold text-[#4F46E5] tabular-nums">
              ความคืบหน้า: {autoSubtaskProgress}%
            </span>
          </div>

          {/* Add Subtask Row */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={newSubtaskText}
              onChange={(e) => setNewSubtaskText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSubtask();
                }
              }}
              placeholder="พิมพ์ชื่องานย่อยแล้วกดเพิ่ม..."
              aria-label="เพิ่มรายการงานย่อย"
              className="flex-1 min-h-[44px] px-4 rounded-xl border border-[#CBD5E1] text-[14px] text-[#0F172A] focus:border-[#4F46E5] outline-none"
            />
            <Button
              type="button"
              variant="secondary"
              icon={<Plus className="w-4 h-4" />}
              onClick={addSubtask}
            >
              เพิ่มงานย่อย
            </Button>
          </div>

          {subtasks.length > 0 ? (
            <div className="space-y-2">
              {subtasks.map((st, idx) => (
                <div
                  key={st.id}
                  className="flex items-center gap-3 p-3 rounded-xl bg-[#F8FAFC] border border-[#EDEFF7]"
                >
                  <input
                    type="checkbox"
                    checked={st.completed}
                    onChange={() => toggleSubtaskCompleted(st.id)}
                    aria-label={`งานย่อย ${st.title}`}
                    className="w-5 h-5 accent-[#16A34A] rounded cursor-pointer shrink-0"
                  />
                  <span className="text-[13px] font-semibold text-[#475569] tabular-nums w-6">
                    {idx + 1}.
                  </span>
                  <span
                    className={`flex-1 text-[14px] ${
                      st.completed ? 'line-through text-[#475569]' : 'text-[#0F172A] font-medium'
                    }`}
                  >
                    {st.title}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveSubtask(idx, -1)}
                      aria-label="เลื่อนขึ้น"
                      className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-[#334155] hover:bg-white disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === subtasks.length - 1}
                      onClick={() => moveSubtask(idx, 1)}
                      aria-label="เลื่อนลง"
                      className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-[#334155] hover:bg-white disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSubtask(st.id)}
                      aria-label="ลบงานย่อย"
                      className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-[#C81E1E] hover:bg-[#FEF2F2] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* Manual progress slider when NO subtasks */
            <div className="p-4 rounded-xl bg-[#F5F6FB] space-y-2.5">
              <div className="flex items-center justify-between text-[14px]">
                <label htmlFor="manual-progress-slider" className="font-semibold text-[#0F172A]">
                  กำหนดเปอร์เซ็นต์ความคืบหน้าเอง
                </label>
                <span className="font-bold text-[#4F46E5] tabular-nums">{manualProgress}%</span>
              </div>
              <input
                id="manual-progress-slider"
                type="range"
                min={0}
                max={100}
                step={5}
                value={manualProgress}
                onChange={(e) => setManualProgress(Number(e.target.value))}
                className="w-full accent-[#4F46E5] h-2 cursor-pointer"
              />
              <div className="flex justify-between text-[12px] text-[#475569] tabular-nums">
                <span>0%</span>
                <span>25%</span>
                <span>50%</span>
                <span>75%</span>
                <span>100%</span>
              </div>
            </div>
          )}
        </div>

        {/* Attachments Section */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between pb-2 border-b border-[#EDEFF7]">
            <h2 className="text-[17px] font-bold text-[#0F172A]">เอกสารแนบ</h2>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              icon={<Paperclip className="w-4 h-4" />}
              onClick={() => fileInputRef.current?.click()}
            >
              แนบไฟล์
            </Button>
          </div>

          {attachments.length === 0 ? (
            <p className="text-[13px] text-[#475569]">ยังไม่มีไฟล์แนบ (รองรับ PDF, Excel, Word, รูปภาพ)</p>
          ) : (
            <div className="space-y-2">
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-[#F8FAFC]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Paperclip className="w-4 h-4 text-[#4F46E5] shrink-0" />
                    <span className="text-[14px] font-medium text-[#0F172A] truncate">
                      {att.name}
                    </span>
                    <span className="text-[12px] text-[#475569] shrink-0 tabular-nums">
                      ({att.size})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAttachments((prev) => prev.filter((a) => a.id !== att.id))}
                    aria-label={`ลบไฟล์ ${att.name}`}
                    className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-[#C81E1E] hover:bg-[#FEF2F2] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Form Actions */}
        <div className="pt-5 border-t border-[#EDEFF7] flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3">
          <Button variant="ghost" onClick={onCancel}>
            ยกเลิก
          </Button>
          <Button
            variant="secondary"
            icon={<Save className="w-4 h-4" />}
            onClick={() => handleSubmit(false)}
          >
            บันทึกร่าง
          </Button>
          <Button
            variant="primary"
            icon={<Send className="w-4 h-4" />}
            onClick={() => handleSubmit(true)}
          >
            บันทึกและส่งขออนุมัติ
          </Button>
        </div>
      </Card>
    </div>
  );
};
