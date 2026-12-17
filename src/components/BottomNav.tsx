import React from 'react';
import { Home, ClipboardList, Coins, User } from 'lucide-react';
import { useLanguage } from '../utils/i18n';

interface BottomNavProps {
  currentTab: 'home' | 'orders' | 'points' | 'account';
  setCurrentTab: (tab: 'home' | 'orders' | 'points' | 'account') => void;
  isDark: boolean;
  ordersBadgeCount?: number;
  points: number;
  isRegisteredCraftsman?: boolean;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  currentTab,
  setCurrentTab,
  isDark,
  ordersBadgeCount = 0,
  points,
  isRegisteredCraftsman = false
}) => {
  const { tr } = useLanguage();
  const tabs = [
    { id: 'home', label: tr('الرئيسية', 'Accueil'), icon: Home },
    { id: 'orders', label: tr('الطلبات', 'Demandes'), icon: ClipboardList, badge: ordersBadgeCount },
    { id: 'points', label: tr('النقاط', 'Points'), icon: Coins, pillText: `${points}${tr('ن', 'p')}` },
    {
      id: 'account',
      label: isRegisteredCraftsman ? tr('حسابي', 'Compte') : tr('التسجيل', 'Inscrire'),
      icon: User,
      dot: !isRegisteredCraftsman
    }
  ] as const;

  return (
    <nav
      className={`fixed bottom-0 inset-x-0 w-full max-w-full z-40 border-t backdrop-blur-md transition-colors ${
        isDark ? 'bg-[#0f121d]/95 border-gray-800 text-white' : 'bg-white/95 border-gray-300 shadow-xl text-black'
      }`}
    >
      <div className="max-w-md mx-auto w-full h-16 px-1.5 grid grid-cols-4 items-center gap-0.5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = currentTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCurrentTab(tab.id)}
              className={`relative w-full py-1 flex flex-col items-center justify-center gap-0.5 rounded-xl transition-all duration-150 cursor-pointer ${
                isActive
                  ? 'text-emerald-600 dark:text-emerald-400 font-black'
                  : isDark
                  ? 'text-gray-300 hover:text-white font-bold'
                  : 'text-black hover:text-emerald-700 font-bold'
              }`}
            >
              <div className="relative">
                <div
                  className={`w-8 h-7 rounded-full flex items-center justify-center transition-all ${
                    isActive
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                      : 'bg-transparent'
                  }`}
                >
                  <Icon className="w-5 h-5" strokeWidth={isActive ? 2.5 : 2} />
                </div>

                {/* Indicator dot when unregistered */}
                {'dot' in tab && tab.dot ? (
                  <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#0f121d]" />
                ) : null}

                {/* Badge for orders */}
                {'badge' in tab && tab.badge && tab.badge > 0 ? (
                  <span className="absolute -top-1 -right-1.5 w-4 h-4 rounded-full bg-emerald-600 text-white text-[9px] font-black flex items-center justify-center shadow-xs">
                    {tab.badge}
                  </span>
                ) : null}

                {/* Badge for points pill */}
                {'pillText' in tab && (
                  <span
                    className={`absolute -bottom-1 -right-2 text-[8px] font-black px-1 rounded-full border ${
                      isDark
                        ? 'bg-amber-950/90 border-amber-500 text-white'
                        : 'bg-amber-100 border-amber-400 text-black'
                    }`}
                  >
                    {tab.pillText}
                  </span>
                )}
              </div>

              <span
                className={`text-[11px] leading-none truncate max-w-full ${
                  isActive
                    ? 'font-black'
                    : isDark
                    ? 'text-white'
                    : 'text-black font-extrabold'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
