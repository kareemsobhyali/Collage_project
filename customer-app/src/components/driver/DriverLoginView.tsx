import React, { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { 
  Truck, 
  Phone, 
  MapPin, 
  CheckCircle, 
  XCircle, 
  LogOut, 
  RotateCw, 
  BellRing, 
  Volume2, 
  VolumeX, 
  KeyRound, 
  AlertCircle, 
  ShoppingBag, 
  User, 
  ArrowRight,
  ShieldCheck,
  Building2,
  Clock,
  Smartphone,
  X,
  ChevronDown,
  Eye,
  MessageSquare,
  Store,
  Check,
  CheckCheck,
  CheckCircle2,
  Wallet,
  Sparkles,
  Radio,
  Navigation,
  RotateCcw,
  ChevronLeft
} from 'lucide-react';
import { api, API_BASE_URL } from '../../services/api';
import { registerServiceWorker, requestPushPermission, sendWebNotification, isRunningInNativeApk, openExternalLink, registerNativeBackgroundSession, clearNativeBackgroundSession } from '../../services/notifications';
import { cleanAddressText, getDisplayAddress, getNearestLocationName, extractCoordinatesFromAddress, getStoredRestaurantCoords, setStoredRestaurantCoords } from '../../services/campusLocations';
import { DriverRouteMap } from '../DriverRouteMap';


export const DriverLoginView: React.FC<any> = ({
  onClose,
  username,
  setUsername,
  password,
  setPassword,
  loginLoading,
  loginError,
  handleLogin,
}) => {
  return (
    <>
      <div className="min-h-screen bg-slate-900 flex flex-col justify-center items-center p-4 text-right" dir="rtl">
        <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <div className="w-16 h-16 bg-indigo-600 text-white rounded-3xl flex items-center justify-center mx-auto shadow-lg shadow-indigo-600/30">
              <Truck className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-black text-slate-800">بوابة كباتن التوصيل (الطيارين)</h2>
            <p className="text-xs text-slate-500">سجل دخولك لمتابعة واستلام وتوصيل طلبات المطاعم</p>
          </div>

          {loginError && (
            <div className="p-3 bg-rose-50 text-rose-700 border border-rose-200 rounded-2xl text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-700 font-bold mb-1.5">اسم المستخدم (Username)</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="مثال: ahmed_driver"
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs font-bold focus:ring-2 focus:ring-indigo-600"
                required
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1.5">كلمة المرور</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-600"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-xl text-sm shadow-lg shadow-indigo-600/20 transition-all flex items-center justify-center gap-2"
            >
              {loginLoading ? <RotateCw className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
              <span>{loginLoading ? 'جاري التحقق...' : 'تسجيل الدخول للكابتن'}</span>
            </button>
          </form>

          {onClose && !isRunningInNativeApk() && (
            <button
              onClick={onClose}
              className="w-full py-2.5 text-slate-400 hover:text-slate-600 text-xs font-bold text-center block"
            >
              العودة لتطبيق العملاء
            </button>
          )}
        </div>
      </div>
    </>
  );
};
