import React, { useState, useEffect } from 'react';
import { Lock, User, ArrowLeft, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { api, syncRemoteServerConfig } from '../services/api';
import { Logo } from './Logo';
import { InstallAppButton } from './InstallAppButton';
import {
  loadRememberedCredentials,
  saveRememberedCredentials,
  clearRememberedCredentials,
  loadNativeCredentials,
  saveNativeCredentials,
  clearNativeCredentials,
} from '../utils/authStorage';

interface LoginModalProps {
  onLoginSuccess: (
    branchData: any,
    token: string,
    options?: { rememberMe: boolean; username: string; password: string }
  ) => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ onLoginSuccess }) => {
  const [savedInit] = useState(() => loadRememberedCredentials());
  const [username, setUsername] = useState(() => (savedInit.rememberMe ? savedInit.username : ''));
  const [password, setPassword] = useState(() => (savedInit.rememberMe ? savedInit.password : ''));
  const [rememberMe, setRememberMe] = useState(() => savedInit.rememberMe);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // التأكد من المزامنة التلقائية مع GitHub وحذف أي رابط يدوي قديم واستعادة البيانات من الديسكتوب عند الحاجة
  useEffect(() => {
    try {
      localStorage.removeItem('unifood_pos_api_url');
      syncRemoteServerConfig();
    } catch {}

    if (savedInit.rememberMe && (!savedInit.username || !savedInit.password)) {
      loadNativeCredentials().then((nativeCreds) => {
        if (!nativeCreds) return;
        setUsername((prev) => prev || nativeCreds.username);
        setPassword((prev) => prev || nativeCreds.password);
        if (nativeCreds.username && nativeCreds.password) {
          saveRememberedCredentials(nativeCreds.username, nativeCreds.password);
        }
      });
    }
  }, [savedInit]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const cleanUsername = username.trim();
      const res = await api.login(cleanUsername, password);

      if (rememberMe) {
        saveRememberedCredentials(cleanUsername, password);
        await saveNativeCredentials({ username: cleanUsername, password });
      } else {
        clearRememberedCredentials();
        await clearNativeCredentials();
      }

      onLoginSuccess(res.branch, res.token, {
        rememberMe,
        username: cleanUsername,
        password,
      });
    } catch (err: any) {
      setError(err.message || 'فشل تسجيل الدخول، تأكد من صحة بيانات الفرع');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl p-8 shadow-2xl border border-slate-800">
        <div className="text-center mb-6">
          <div className="flex justify-center mb-3">
            <Logo size="lg" />
          </div>
          <p className="text-xs text-slate-500 mt-2 font-bold">منظومة إدارة وتوصيل طلبات المطاعم (Branch POS)</p>
        </div>

        {error && (
          <div className="mb-6 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">اسم مستخدم الفرع</label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
              <input
                type="text"
                name="username"
                autoComplete="username"
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="مثال: pizza_pos"
                className="w-full pr-10 pl-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:bg-white transition-all font-mono"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">كلمة المرور</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                autoComplete="current-password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••"
                className="w-full pr-10 pl-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:bg-white transition-all font-mono"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute left-3 top-2.5 p-0.5 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                title={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs py-1">
            <label className="flex items-center gap-2 cursor-pointer text-slate-600 font-bold select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={e => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300"
              />
              <span>تذكر بيانات تسجيل الدخول على هذا الجهاز</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-black transition-all shadow-lg shadow-indigo-600/30 active:scale-95 flex items-center justify-center gap-2"
          >
            <span>{loading ? 'جاري التحقق...' : 'دخول لوحة تحكم الفرع'}</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </form>

        <InstallAppButton variant="login" />

        <div className="mt-6 pt-5 border-t border-slate-100 text-center">
          <p className="text-xs text-slate-400">يتم إنشاء وتعيين حسابات الفروع من لوحة الإدارة المركزية</p>
        </div>
      </div>
    </div>
  );
};
