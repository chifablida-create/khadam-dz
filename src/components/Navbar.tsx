import React, { useRef } from 'react';
import { Moon, Sun, Coins, Bell, Smartphone, Languages } from 'lucide-react';
import { useLanguage } from '../utils/i18n';

interface NavbarProps {
  userMode: 'craftsman' | 'customer';
  setUserMode: (mode: 'craftsman' | 'customer') => void;
  points: number;
  isRegisteredCraftsman?: boolean;
  isDark: boolean;
  toggleTheme: () => void;
  onOpenAdminLogin: () => void;
  onNavigatePoints: () => void;
  unreadCount?: number;
  onOpenNotifications?: () => void;
  onOpenPromo?: () => void;
  onOpenFacebookBot?: () => void;
  pendingAdminCount?: number;
  onOpenGithubVercel?: () => void;
  onOpenPlayStore?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  points,
  isRegisteredCraftsman = true,
  isDark,
  toggleTheme,
  onOpenAdminLogin,
  onNavigatePoints,
  unreadCount = 0,
  onOpenNotifications,
  onOpenPlayStore
}) => {
  const { isFr, toggleLang, tr } = useLanguage();
  const displayPoints = isRegisteredCraftsman ? points : 0;
  const isLowPoints = isRegisteredCraftsman && displayPoints < 25;
  const tapCountRef = useRef<number>(0);
  const tapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastOpenTsRef = useRef<number>(0);

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as any).__KDZ_OPEN_ADMIN_LOGIN__ = () => {
        const now = Date.now();
        if (now - lastOpenTsRef.current < 600) return;
        lastOpenTsRef.current = now;
        onOpenAdminLogin();
      };
    }
  }, [onOpenAdminLogin]);

  const handleLogoTap = (e: React.MouseEvent) => {
    e.stopPropagation();
    tapCountRef.current += 1;
    if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
    if (tapCountRef.current >= 5) {
      tapCountRef.current = 0;
      const now = Date.now();
      if (now - lastOpenTsRef.current >= 600) {
        lastOpenTsRef.current = now;
        onOpenAdminLogin();
      }
    } else {
      tapTimerRef.current = setTimeout(() => {
        tapCountRef.current = 0;
      }, 3500);
    }
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full max-w-full overflow-hidden border-b backdrop-blur-md transition-colors ${
        isDark ? 'bg-[#0f121d]/95 border-gray-800 text-white' : 'bg-white/95 border-gray-300 text-black shadow-xs'
      }`}
    >
      <div className="max-w-md mx-auto w-full px-2.5 h-14 flex items-center justify-between gap-1">
        {/* Brand Logo (Tap 5 times to open password-protected Admin Login) */}
        <div
          onClick={handleLogoTap}
          className="flex items-center gap-1.5 min-w-0 select-none cursor-pointer"
        >
          <img
            src="/icon-512x512.png?v=20261207"
            alt="خدّام ديزاد"
            onError={(e) => {
              const img = e.currentTarget as HTMLImageElement;
              if (!img.dataset.fallbackApplied) {
                img.dataset.fallbackApplied = '1';
                img.src = '/assets/aistudio/icon-512x512_95ee7b58.png';
              }
            }}
            className="w-9 h-9 rounded-xl object-contain shrink-0 shadow-sm"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1 leading-none">
              <span className={`font-black text-[15px] tracking-tight truncate ${isDark ? 'text-white' : 'text-black'}`}>
                {tr('خدّام', 'Khadam')}
              </span>
              <span className="text-[10px] font-black px-1 py-0.5 rounded-md bg-emerald-600 text-white shadow-xs shrink-0">
                {tr('ديزاد', 'DZ')}
              </span>
            </div>
            <span
              className={`text-[9px] font-extrabold flex items-center gap-0.5 mt-0.5 truncate ${
                isDark ? 'text-gray-300' : 'text-gray-800'
              }`}
            >
              <span>{tr('58 ولاية 🇩🇿', '58 Wilayas 🇩🇿')}</span>
            </span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5 shrink-0">

          {/* Points Pill / Register Prompt */}
          <button
            type="button"
            onClick={onNavigatePoints}
            className={`relative flex items-center gap-0.5 px-1.5 py-1 rounded-xl border text-[11px] font-black transition active:scale-95 cursor-pointer shrink-0 ${
              !isRegisteredCraftsman
                ? isDark
                  ? 'bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-700'
                  : 'bg-gray-100 border-gray-300 text-gray-800 hover:bg-gray-200'
                : isLowPoints
                ? isDark
                  ? 'bg-red-950/60 border-red-500/70 text-red-300 shadow-xs shadow-red-900/40 animate-pulse'
                  : 'bg-red-50 border-red-400 text-red-700 shadow-xs animate-pulse'
                : isDark
                ? 'bg-amber-950/40 border-amber-500/40 text-amber-300 hover:bg-amber-950/60'
                : 'bg-amber-100 border-amber-300 text-black hover:bg-amber-200'
            }`}
            title={
              isRegisteredCraftsman
                ? tr(`رصيد النقاط (${displayPoints} نقطة)`, `Solde (${displayPoints} pts)`)
                : tr(
                    'غير مسجل (0 نقطة) — اضغط للتسجيل كحرفي والحصول على 50 نقطة',
                    'Non inscrit (0 pt) — Appuyez pour vous inscrire (+50 pts)'
                  )
            }
          >
            <Coins
              className={`w-3 h-3 ${
                !isRegisteredCraftsman
                  ? 'text-gray-400'
                  : isLowPoints
                  ? 'text-red-500 fill-red-500'
                  : 'text-amber-500 fill-amber-500'
              }`}
            />
            <span
              className={
                isLowPoints
                  ? 'text-red-600 dark:text-red-300 font-extrabold'
                  : isDark
                  ? 'text-white'
                  : 'text-black'
              }
            >
              {displayPoints}
            </span>
            <span className="text-[8px] font-bold">{tr('ن', 'pts')}</span>

            {isLowPoints && (
              <span className="absolute -top-1 -left-1 w-3 h-3 rounded-full bg-red-600 text-white text-[8px] font-black flex items-center justify-center border border-white dark:border-black">
                !
              </span>
            )}
          </button>

          {/* Notification Bell Button */}
          {onOpenNotifications && (
            <button
              type="button"
              onClick={onOpenNotifications}
              className={`relative w-7 h-7 rounded-xl border flex items-center justify-center text-xs transition cursor-pointer shrink-0 ${
                unreadCount > 0
                  ? isDark
                    ? 'bg-emerald-950/50 border-emerald-500/60 text-emerald-400'
                    : 'bg-emerald-50 border-emerald-400 text-emerald-700'
                  : isDark
                  ? 'bg-gray-800 border-gray-700 text-gray-300 hover:text-white'
                  : 'bg-gray-100 border-gray-300 text-black hover:bg-gray-200'
              }`}
              title={tr(
                `التنبيهات والإشعارات (${unreadCount} غير مقروء)`,
                `Notifications (${unreadCount} non lues)`
              )}
            >
              <Bell className="w-3.5 h-3.5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-red-600 text-white text-[8px] font-black flex items-center justify-center border border-white dark:border-black shadow-xs">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
          )}

          {/* Language Toggle Button (AR <-> FR) */}
          <button
            type="button"
            onClick={toggleLang}
            className={`px-1.5 h-7 rounded-xl border flex items-center justify-center gap-1 text-[10px] font-black transition cursor-pointer shrink-0 ${
              isFr
                ? isDark
                  ? 'bg-sky-950/70 border-sky-500/60 text-sky-300 hover:bg-sky-900/70'
                  : 'bg-sky-50 border-sky-400 text-sky-800 hover:bg-sky-100'
                : isDark
                ? 'bg-gray-800 border-gray-700 text-sky-300 hover:bg-gray-700'
                : 'bg-gray-100 border-gray-300 text-sky-800 hover:bg-gray-200'
            }`}
            title={tr('التبديل إلى اللغة الفرنسية', 'Passer en langue arabe')}
          >
            <Languages className="w-3 h-3 shrink-0" />
            <span>{isFr ? 'عربي' : 'FR'}</span>
          </button>

          {/* Android / Play Store AAB Modal Button */}
          {onOpenPlayStore && (
            <button
              type="button"
              onClick={onOpenPlayStore}
              className={`px-2 h-7 rounded-xl border flex items-center justify-center gap-1 text-[10px] font-black transition cursor-pointer shrink-0 ${
                isDark
                  ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-300 hover:bg-emerald-900/60'
                  : 'bg-emerald-50 border-emerald-400 text-emerald-800 hover:bg-emerald-100'
              }`}
              title={tr('تحميل ملف Google Play AAB الممضي (الإصدار 11)', 'Télécharger Google Play AAB signé (v11)')}
            >
              <Smartphone className="w-3.5 h-3.5 shrink-0" />
              <span>AAB 11</span>
            </button>
          )}

          {/* Dark Mode Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className={`w-7 h-7 rounded-xl border flex items-center justify-center text-xs transition cursor-pointer shrink-0 ${
              isDark
                ? 'bg-gray-800 border-gray-700 text-yellow-400'
                : 'bg-gray-100 border-gray-300 text-black hover:bg-gray-200'
            }`}
            title={
              isDark
                ? tr('تفعيل الوضع النهاري', 'Passer au mode clair')
                : tr('تفعيل الوضع الليلي', 'Passer au mode sombre')
            }
          >
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5 text-black" />}
          </button>
        </div>
      </div>
    </header>
  );
};

