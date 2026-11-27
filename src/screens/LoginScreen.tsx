import React, { useState } from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  HelpCircle,
  Lock,
  Phone,
  ShieldAlert,
  User as UserIcon,
  X,
} from 'lucide-react';
import { User } from '../types';
import { ROLE_LABELS } from '../data/mockData';
import { Button, Card } from '../components/ui/DesignSystem';

interface LoginScreenProps {
  users: User[];
  onLoginSuccess: (user: User) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ users, onLoginSuccess }) => {
  const [employeeCode, setEmployeeCode] = useState('EMP001');
  const [password, setPassword] = useState('1234');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorState, setErrorState] = useState<'none' | 'invalid' | 'locked'>('none');
  const [showForgotModal, setShowForgotModal] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    setErrorState('none');
    setIsLoading(true);

    // Simulate realistic login verification delay so loading state is clearly demonstrated
    window.setTimeout(() => {
      const normalized = employeeCode.trim().toUpperCase();
      const matched = users.find((u) => u.employeeCode.toUpperCase() === normalized);

      if (!matched || matched.password !== password) {
        setIsLoading(false);
        setErrorState('invalid');
        return;
      }

      if (matched.status === 'locked') {
        setIsLoading(false);
        setErrorState('locked');
        return;
      }

      setIsLoading(false);
      onLoginSuccess(matched);
    }, 650);
  };

  const quickAccounts = [
    { code: 'EMP001', label: 'คุณวิภา', role: 'พนักงาน (ไอที)' },
    { code: 'MGR001', label: 'คุณสมชาย', role: 'หัวหน้าแผนก (ไอที)' },
    { code: 'EXE001', label: 'คุณประสิทธิ์', role: 'ผู้บริหาร (อ่านอย่างเดียว)' },
    { code: 'ADM001', label: 'คุณกานดา', role: 'ผู้ดูแลระบบ (Admin)' },
    { code: 'EMP099', label: 'คุณอนุชา', role: 'ตัวอย่างบัญชีถูกล็อก' },
  ];

  return (
    <div className="min-h-screen bg-[#F5F6FB] flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[460px]">
        <Card padding="lg" className="w-full">
          {/* Organization Logo & Title */}
          <div className="text-center mb-7">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#1E1B4B] text-white flex items-center justify-center font-bold text-[24px] shadow-md mb-4">
              SI
            </div>
            <h1 className="text-[22px] font-bold text-[#0F172A] leading-snug">
              ระบบบริหารจัดการงานและโครงการ
            </h1>
            <p className="text-[14px] text-[#334155] mt-1">
              บริษัท สยามอุตสาหกรรม โซลูชันส์ จำกัด
            </p>
          </div>

          {/* Plain-language guidance (No technical AD Server jargon) */}
          <div className="mb-6 px-4 py-3 rounded-xl bg-[#EEF2FF] text-[#1E1B4B] text-[13px] text-center font-medium">
            ใช้บัญชีเดียวกับที่ใช้เข้าคอมพิวเตอร์องค์กร
          </div>

          {/* Error & Locked Account Banners */}
          {errorState === 'invalid' && (
            <div
              role="alert"
              className="mb-5 p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] flex items-start gap-3 text-[#B91C1C]"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-[#E5484D]" />
              <div className="text-[14px]">
                <p className="font-semibold">รหัสพนักงานหรือรหัสผ่านไม่ถูกต้อง</p>
                <p className="text-[13px] mt-0.5 text-[#991B1B]">
                  กรุณาตรวจสอบตัวพิมพ์เล็ก-ใหญ่และลองใหม่อีกครั้ง
                </p>
              </div>
            </div>
          )}

          {errorState === 'locked' && (
            <div
              role="alert"
              className="mb-5 p-4 rounded-xl bg-[#FFF7ED] border border-[#FED7AA] flex items-start gap-3 text-[#9A3412]"
            >
              <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-[#EA580C]" />
              <div className="text-[14px]">
                <p className="font-semibold">บัญชีนี้ถูกล็อกชั่วคราว</p>
                <p className="text-[13px] mt-0.5 text-[#7C2D12]">
                  เนื่องจากมีการกรอกรหัสผ่านผิดเกินกำหนด หรือถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ (โทร. 1100)
                </p>
              </div>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="employee-code"
                className="block text-[14px] font-semibold text-[#0F172A] mb-1.5"
              >
                รหัสพนักงาน
              </label>
              <div className="relative">
                <UserIcon
                  className="w-5 h-5 text-[#475569] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="employee-code"
                  type="text"
                  autoComplete="username"
                  required
                  disabled={isLoading}
                  value={employeeCode}
                  onChange={(e) => {
                    setEmployeeCode(e.target.value);
                    if (errorState !== 'none') setErrorState('none');
                  }}
                  placeholder="เช่น EMP001"
                  className="w-full min-h-[46px] pl-11 pr-4 rounded-xl border border-[#CBD5E1] bg-white text-[15px] text-[#0F172A] placeholder:text-[#64748B] focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/20 outline-none disabled:bg-[#F8FAFC]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="employee-password"
                className="block text-[14px] font-semibold text-[#0F172A] mb-1.5"
              >
                รหัสผ่าน
              </label>
              <div className="relative">
                <Lock
                  className="w-5 h-5 text-[#475569] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="employee-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  disabled={isLoading}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorState !== 'none') setErrorState('none');
                  }}
                  placeholder="กรอกรหัสผ่านของคุณ"
                  className="w-full min-h-[46px] pl-11 pr-12 rounded-xl border border-[#CBD5E1] bg-white text-[15px] text-[#0F172A] placeholder:text-[#64748B] focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/20 outline-none disabled:bg-[#F8FAFC]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  disabled={isLoading}
                  aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#475569] hover:bg-[#F1F5F9] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                loading={isLoading}
                className="w-full min-h-[48px] text-[15px] font-semibold"
              >
                {isLoading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
              </Button>
            </div>
          </form>

          {/* Forgot Password Link */}
          <div className="mt-5 text-center">
            <button
              type="button"
              onClick={() => setShowForgotModal(true)}
              className="min-h-[44px] px-3 text-[14px] font-medium text-[#4F46E5] hover:underline inline-flex items-center gap-1.5 cursor-pointer"
            >
              <HelpCircle className="w-4 h-4" />
              <span>ลืมรหัสผ่าน? ติดต่อผู้ดูแลระบบ</span>
            </button>
          </div>
        </Card>

        {/* Quick Demo Account Selector */}
        <Card padding="sm" className="mt-4">
          <div className="text-[13px] font-semibold text-[#1E293B] mb-2.5">
            บัญชีตัวอย่างสำหรับทดสอบทุกตำแหน่ง (รหัสผ่าน: 1234)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {quickAccounts.map((item) => {
              const selected = employeeCode.toUpperCase() === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    setEmployeeCode(item.code);
                    setPassword('1234');
                    setErrorState('none');
                  }}
                  className={`min-h-[44px] px-3 py-2 rounded-xl text-left border transition-colors cursor-pointer ${
                    selected
                      ? 'border-[#4F46E5] bg-[#EEF2FF]'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] hover:bg-white'
                  }`}
                >
                  <div className="text-[13px] font-semibold text-[#0F172A] flex items-center justify-between">
                    <span>{item.label}</span>
                    <span className="text-[12px] text-[#4F46E5] tabular-nums">{item.code}</span>
                  </div>
                  <div className="text-[12px] text-[#334155]">{item.role}</div>
                </button>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Forgot Password Info Modal */}
      {showForgotModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="forgot-title"
          onClick={() => setShowForgotModal(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-3">
              <h2 id="forgot-title" className="text-[18px] font-bold text-[#0F172A]">
                ติดต่อผู้ดูแลระบบเพื่อรีเซ็ตรหัสผ่าน
              </h2>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                aria-label="ปิดหน้าต่าง"
                className="min-w-[44px] min-h-[44px] -mt-2 -mr-2 flex items-center justify-center rounded-xl text-[#334155] hover:bg-[#F1F5F9] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-[14px] text-[#334155] mb-4">
              เนื่องจากระบบใช้บัญชีเดียวกับคอมพิวเตอร์องค์กร หากลืมรหัสผ่านหรือบัญชีถูกล็อก กรุณาติดต่อฝ่ายไอทีเพื่อช่วยปลดล็อกให้ท่าน
            </p>
            <div className="p-4 rounded-xl bg-[#F5F6FB] space-y-2 text-[14px] text-[#0F172A] mb-5">
              <div className="flex items-center gap-2.5 font-semibold">
                <Phone className="w-4 h-4 text-[#4F46E5]" />
                <span>เบอร์ภายใน: 1100 หรือ 1101 (ฝ่ายไอที)</span>
              </div>
              <div className="text-[13px] text-[#334155]">
                อีเมล: it-support@siamindustry.co.th · เวลาทำการ จันทร์–เสาร์ 08:00–17:30 น.
              </div>
              <div className="text-[13px] text-[#334155]">
                ผู้ดูแลระบบ: คุณกานดา บริหารดี ({ROLE_LABELS.admin})
              </div>
            </div>
            <Button variant="primary" className="w-full" onClick={() => setShowForgotModal(false)}>
              เข้าใจแล้ว
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
