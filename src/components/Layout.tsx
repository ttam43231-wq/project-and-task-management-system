import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Briefcase,
  CheckSquare,
  ChevronDown,
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { NavRoute, NotificationItem, Task, User } from '../types';
import { ROLE_LABELS } from '../data/mockData';
import { NotificationsDropdown } from './NotificationsDropdown';
import { Avatar } from './ui/DesignSystem';

interface LayoutProps {
  currentUser: User;
  users: User[];
  activeRoute: NavRoute;
  searchQuery: string;
  pendingApprovalCount: number;
  notifications: NotificationItem[];
  tasks: Task[];
  onNavigate: (route: NavRoute) => void;
  onSearchChange: (q: string) => void;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  onOpenTask: (taskId: string) => void;
  onSwitchUser: (user: User) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

interface NavItemConfig {
  id: NavRoute;
  label: string;
  Icon: React.FC<{ className?: string }>;
  badge?: number;
}

export const Layout: React.FC<LayoutProps> = ({
  currentUser,
  users,
  activeRoute,
  searchQuery,
  pendingApprovalCount,
  notifications,
  tasks,
  onNavigate,
  onSearchChange,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onOpenTask,
  onSwitchUser,
  onLogout,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    if (profileMenuOpen) document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [profileMenuOpen]);

  // Role-based sidebar menu items (strictly differs per role)
  const navItems: NavItemConfig[] = (() => {
    const base: NavItemConfig[] = [
      {
        id: 'dashboard',
        label: currentUser.role === 'executive' ? 'แดชบอร์ดผู้บริหาร' : 'แดชบอร์ด',
        Icon: LayoutDashboard,
      },
    ];

    if (currentUser.role === 'employee') {
      base.push({ id: 'tasks', label: 'งานของฉัน', Icon: CheckSquare });
    } else if (currentUser.role === 'manager') {
      base.push({ id: 'tasks', label: 'งานของฉัน / แผนก', Icon: CheckSquare });
      base.push({
        id: 'approvals',
        label: 'รายการรออนุมัติ',
        Icon: ClipboardCheck,
        badge: pendingApprovalCount,
      });
    } else if (currentUser.role === 'admin') {
      base.push({ id: 'tasks', label: 'งานทั้งหมด', Icon: CheckSquare });
      base.push({
        id: 'approvals',
        label: 'รายการรออนุมัติ',
        Icon: ClipboardCheck,
        badge: pendingApprovalCount,
      });
    }

    base.push({ id: 'projects', label: 'โครงการ', Icon: Briefcase });
    base.push({ id: 'reports', label: 'รายงาน', Icon: BarChart3 });

    // Admin menu ONLY for Admin role
    if (currentUser.role === 'admin') {
      base.push({ id: 'admin', label: 'ผู้ดูแลระบบ', Icon: Settings });
    }

    return base;
  })();

  const demoSwitchAccounts = users.filter((u) =>
    ['user-wipa', 'user-somchai', 'user-prasit', 'user-kanda'].includes(u.id)
  );

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#1E1B4B] text-white">
      {/* Organization Brand */}
      <div className="px-5 py-6 flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#4F46E5] flex items-center justify-center font-bold text-[16px] text-white shrink-0 shadow-sm">
            SI
          </div>
          <div className="min-w-0">
            <div className="text-[15px] font-bold tracking-tight text-white truncate">
              สยามอุตสาหกรรม
            </div>
            <div className="text-[12px] text-[#C7D2FE] truncate">ระบบบริหารจัดการงาน</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="ปิดเมนูด้านข้าง"
          className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-white/80 hover:bg-white/10"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto" aria-label="เมนูหลัก">
        {navItems.map((item) => {
          const Icon = item.Icon;
          const isActive =
            activeRoute === item.id ||
            ((activeRoute === 'task_detail' || activeRoute === 'task_form') &&
              item.id === 'tasks');

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id);
                setMobileMenuOpen(false);
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full min-h-[46px] px-4 rounded-xl flex items-center justify-between gap-3 text-[14px] font-medium transition-all cursor-pointer ${
                isActive
                  ? 'bg-[#4F46E5] text-white shadow-sm'
                  : 'text-[#E0E7FF] hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="min-w-[24px] h-6 px-2 rounded-full bg-[#E5484D] text-white text-[12px] font-bold flex items-center justify-center tabular-nums">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Current Role Info */}
      <div className="p-4 border-t border-white/10">
        <div className="rounded-xl bg-white/8 p-3.5">
          <div className="text-[12px] text-[#C7D2FE]">สิทธิ์การใช้งานปัจจุบัน</div>
          <div className="text-[14px] font-semibold text-white mt-0.5">
            {ROLE_LABELS[currentUser.role]}
          </div>
          <div className="text-[13px] text-[#E0E7FF] mt-0.5">
            แผนก{currentUser.department} · 27 พ.ย. 2569
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F6FB] flex">
      {/* Desktop Fixed Sidebar (236px) */}
      <aside className="hidden lg:block w-[236px] shrink-0 fixed inset-y-0 left-0 z-30">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-[#0F172A]/50"
          role="dialog"
          aria-modal="true"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="w-[260px] max-w-[82vw] h-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-[236px]">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-[72px] bg-white/95 backdrop-blur-sm border-b border-[#E8ECF4] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          {/* Left: Mobile Hamburger + Search Input */}
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="เปิดเมนูนำทาง"
              className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#0F172A] hover:bg-[#F5F6FB] cursor-pointer"
            >
              <Menu className="w-6 h-6" />
            </button>

            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-[#475569] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="ค้นหาชื่องาน โครงการ หรือผู้รับผิดชอบ..."
                aria-label="ค้นหาชื่องาน โครงการ หรือผู้รับผิดชอบ"
                className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-[#F5F6FB] text-[14px] text-[#0F172A] placeholder:text-[#475569] border border-transparent focus:bg-white focus:border-[#4F46E5] transition-colors outline-none"
              />
            </div>
          </div>

          {/* Right: Notification Bell + User Profile */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <NotificationsDropdown
              notifications={notifications}
              currentUser={currentUser}
              tasks={tasks}
              onMarkRead={onMarkNotificationRead}
              onMarkAllRead={onMarkAllNotificationsRead}
              onOpenTask={onOpenTask}
            />

            {/* User Profile Dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                aria-expanded={profileMenuOpen}
                className="min-h-[44px] pl-2 pr-3 py-1 rounded-xl hover:bg-[#F5F6FB] flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <Avatar
                  initials={currentUser.initials}
                  name={currentUser.name}
                  color={currentUser.avatarColor}
                  size="sm"
                />
                <div className="hidden sm:block text-left leading-tight">
                  <div className="text-[14px] font-semibold text-[#0F172A] whitespace-nowrap">
                    {currentUser.name}
                  </div>
                  <div className="text-[12px] text-[#334155] whitespace-nowrap">
                    {ROLE_LABELS[currentUser.role]} · {currentUser.department}
                  </div>
                </div>
                <ChevronDown className="w-4 h-4 text-[#475569] hidden sm:block" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-2xl border border-[#EDEFF7] py-2 z-50">
                  <div className="px-4 py-3 border-b border-[#F1F5F9]">
                    <div className="text-[14px] font-bold text-[#0F172A]">{currentUser.name}</div>
                    <div className="text-[13px] text-[#334155]">
                      {currentUser.position} · รหัส {currentUser.employeeCode}
                    </div>
                  </div>

                  {/* Quick role switcher for testing all 4 roles seamlessly */}
                  <div className="px-3 py-2 border-b border-[#F1F5F9]">
                    <div className="px-2 py-1 text-[12px] font-semibold text-[#475569] flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5" />
                      <span>สลับบัญชีทดสอบสิทธิ์</span>
                    </div>
                    <div className="space-y-1 mt-1">
                      {demoSwitchAccounts.map((acc) => {
                        const isCurrent = acc.id === currentUser.id;
                        return (
                          <button
                            key={acc.id}
                            type="button"
                            onClick={() => {
                              setProfileMenuOpen(false);
                              onSwitchUser(acc);
                            }}
                            className={`w-full min-h-[42px] px-2.5 py-1.5 rounded-xl flex items-center justify-between gap-2 text-left text-[13px] transition-colors cursor-pointer ${
                              isCurrent
                                ? 'bg-[#EEF2FF] text-[#3730A3] font-semibold'
                                : 'text-[#1E293B] hover:bg-[#F5F6FB]'
                            }`}
                          >
                            <span className="truncate">{acc.name}</span>
                            <span className="text-[12px] text-[#475569] shrink-0">
                              {ROLE_LABELS[acc.role].split(' ')[0]}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="px-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onLogout();
                      }}
                      className="w-full min-h-[44px] px-3 rounded-xl flex items-center gap-2.5 text-[14px] font-medium text-[#C81E1E] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>ออกจากระบบ</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Container */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
