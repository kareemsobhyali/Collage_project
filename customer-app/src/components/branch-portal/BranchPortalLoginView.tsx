import React from 'react';
import { Store, AlertCircle, RotateCw, ShieldCheck } from 'lucide-react';

interface BranchPortalLoginViewProps {
  loginError: string | null;
  loginUsername: string;
  setLoginUsername: (val: string) => void;
  loginPassword: string;
  setLoginPassword: (val: string) => void;
  loginLoading: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export const BranchPortalLoginView: React.FC<BranchPortalLoginViewProps> = ({
  loginError,
  loginUsername,
  setLoginUsername,
  loginPassword,
  setLoginPassword,
  loginLoading,
  onSubmit,
}) => {
  return (
    <div
      className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 relative overflow-hidden"
      dir="rtl"
    >
      <div className="absolute -top-40 -right-40 w-96 h-96 bg-purple-600/20 blur-3xl rounded-full pointer-events-none" />
      <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-indigo-600/20 blur-3xl rounded-full pointer-events-none" />

      <div className="w-full max-w-md bg-slate-900/90 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative z-10 space-y-6">
        <div className="text-center space-y-3">
          <div className="inline-flex p-3.5 bg-gradient-to-tr from-purple-600 to-indigo-600 rounded-2xl shadow-lg shadow-purple-600/30 text-white">
            <Store className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-white">لوحة تحكم مدير المطعم</h2>
            <p className="text-xs text-slate-400 mt-1">
              خاصة بالمطاعم المشتركة لإدارة الطلبات والمنيو والتوصيل
            </p>
          </div>
        </div>

        {loginError && (
          <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{loginError}</span>
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              اسم مستخدم المطعم (Username)
            </label>
            <div className="relative">
              <input
                type="text"
                required
                placeholder="مثلاً: divado_waffle"
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                className="w-full bg-slate-800/80 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              كلمة مرور مدير المطعم
            </label>
            <div className="relative">
              <input
                type="password"
                required
                placeholder="••••••••"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full bg-slate-800/80 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loginLoading}
            className="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 active:scale-98 text-white rounded-xl text-sm font-black transition-all shadow-lg shadow-purple-600/30 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            {loginLoading ? (
              <>
                <RotateCw className="w-4 h-4 animate-spin" />
                <span>جاري تسجيل الدخول...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>دخول لوحة تحكم المطعم</span>
              </>
            )}
          </button>
        </form>

        <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
          <a href="/" className="hover:text-purple-400 transition-colors">
            ← العودة للرئيسية
          </a>
          <a href="/admin" className="hover:text-purple-400 transition-colors">
            لوحة الإدارة المركزية (Admin)
          </a>
        </div>

        <div className="text-center text-[11px] text-slate-500">
          🔒 منصة UniFood • الصلاحيات محددة فقط بمطعمك لحماية الخصوصية
        </div>
      </div>
    </div>
  );
};
