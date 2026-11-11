import React from 'react';
import { ShieldCheck, AlertCircle, User, Lock, ArrowLeft, ArrowRight } from 'lucide-react';
import { Logo } from '../Logo';

interface AdminLoginViewProps {
  loginError: string | null;
  handleLogin: (e: React.FormEvent) => void;
  phone: string;
  setPhone: (val: string) => void;
  password: string;
  setPassword: (val: string) => void;
  loginLoading: boolean;
  handleReturnToStudentStore: () => void;
}

export const AdminLoginView: React.FC<AdminLoginViewProps> = ({
  loginError,
  handleLogin,
  phone,
  setPhone,
  password,
  setPassword,
  loginLoading,
  handleReturnToStudentStore,
}) => {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 selection:bg-purple-600 selection:text-white">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-8 shadow-2xl">
        <div className="text-center mb-6">
          <div className="flex justify-center mb-3">
            <Logo size="lg" />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-purple-50 border border-purple-200 rounded-full text-purple-700 text-xs font-bold mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>لوحة الإدارة المركزية (Super Admin)</span>
          </div>
          <p className="text-xs text-slate-500">
            تسجيل دخول مدير المنظومة لإدارة الفروع، الطلبات، وطرق الدفع
          </p>
        </div>

        {loginError && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{loginError}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">اسم المستخدم</label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-500 absolute right-3.5 top-3" />
              <input
                type="text"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="admin"
                className="w-full pr-10 pl-3 py-2.5 bg-slate-100 border border-slate-200 text-slate-900 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-purple-500"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">كلمة المرور</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute right-3.5 top-3" />
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••"
                className="w-full pr-10 pl-3 py-2.5 bg-slate-100 border border-slate-200 text-slate-900 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-purple-500"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loginLoading}
            className="w-full mt-2 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-black shadow-lg shadow-purple-600/30 transition-all active:scale-95 flex items-center justify-center gap-2"
          >
            <span>{loginLoading ? 'جاري التحقق...' : 'دخول لوحة الإدارة'}</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-4 p-3 bg-indigo-50/70 border border-indigo-100 rounded-2xl flex items-center justify-between text-xs">
          <div className="text-[11px] text-indigo-900 font-medium">
            🏪 هل أنت صاحب أو مدير مطعم شريك؟
          </div>
          <a
            href="/manager"
            className="px-2.5 py-1 bg-white hover:bg-indigo-600 hover:text-white border border-indigo-200 text-indigo-700 font-bold rounded-lg text-[11px] transition-all shadow-2xs shrink-0"
          >
            لوحة تحكم المطعم
          </a>
        </div>

        <div className="mt-6 pt-5 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <button
            onClick={handleReturnToStudentStore}
            className="flex items-center gap-1.5 text-slate-500 hover:text-slate-900 transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة لتطبيق العملاء</span>
          </button>
          <span className="text-[11px] text-slate-600 font-mono">UniFood v1.0</span>
        </div>
      </div>
    </div>
  );
};
