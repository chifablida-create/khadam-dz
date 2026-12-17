import React, { useState } from 'react';
import {
  Coins,
  Copy,
  Check,
  UploadCloud,
  ShieldAlert,
  Sparkles,
  CheckCircle2,
  Clock,
  AlertCircle,
  Send,
  Smartphone,
  ExternalLink,
  Lock,
  Download,
  Bot
} from 'lucide-react';
import { RECHARGE_PACKAGES, PAYMENT_METHODS } from '../data/constants';
import { PendingRecharge, PointLog } from '../types';
import { useLanguage } from '../utils/i18n';

const BARIDIMOB_PLAY_STORE_URL =
  'https://play.google.com/store/apps/details?id=ru.bpc.mobilebank.bpc&hl=ar&gl=DZ';
const BARIDIMOB_IOS_URL =
  'https://apps.apple.com/dz/app/baridimob/id1481839638';
const BARIDIMOB_ANDROID_MARKET_INTENT =
  'intent://details?id=ru.bpc.mobilebank.bpc#Intent;scheme=market;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;package=com.android.vending;S.browser_fallback_url=https%3A%2F%2Fplay.google.com%2Fstore%2Fapps%2Fdetails%3Fid%3Dru.bpc.mobilebank.bpc%26hl%3Dar%26gl%3DDZ;end';

function getDirectBaridiMobStoreHref(): string {
  if (typeof navigator !== 'undefined') {
    if (/Android/i.test(navigator.userAgent)) return BARIDIMOB_ANDROID_MARKET_INTENT;
    if (/iPhone|iPad|iPod/i.test(navigator.userAgent)) return BARIDIMOB_IOS_URL;
  }
  return BARIDIMOB_PLAY_STORE_URL;
}

function copyTextSynchronously(text: string): boolean {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.setAttribute('readonly', '');
    textArea.style.position = 'fixed';
    textArea.style.top = '-9999px';
    textArea.style.left = '-9999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    textArea.setSelectionRange(0, text.length);
    const copied = document.execCommand('copy');
    document.body.removeChild(textArea);
    return copied;
  } catch {
    return false;
  }
}

function buildBaridiMobHref(rip: string, holder: string): string {
  const cleanRip = rip.replace(/\s+/g, '');
  return `./baridimob-open.html?rip=${encodeURIComponent(cleanRip)}&holder=${encodeURIComponent(
    holder
  )}`;
}

interface PointsViewProps {
  points: number;
  pendingRecharges: PendingRecharge[];
  pointLogs: PointLog[];
  onOpenUploadReceipt: (selectedPkg?: { amount: number; pts: number }) => void;
  onOpenAdminChat?: () => void;
  onOpenGithubVercel?: () => void;
  officialRip?: string;
  officialHolder?: string;
  officialCcp?: string;
  officialCle?: string;
  isDark: boolean;
}

export const PointsView: React.FC<PointsViewProps> = ({
  points,
  pendingRecharges,
  pointLogs,
  onOpenUploadReceipt,
  onOpenAdminChat,
  onOpenGithubVercel,
  officialRip,
  officialHolder,
  officialCcp,
  officialCle,
  isDark
}) => {
  const { tr } = useLanguage();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [baridiLaunched, setBaridiLaunched] = useState<boolean>(false);
  const [showPointsRequest, setShowPointsRequest] = useState<boolean>(false);

  const activeRip = officialRip || PAYMENT_METHODS.baridimob.rip || '00799999000122089353';
  const activeHolder =
    officialHolder || PAYMENT_METHODS.baridimob.accountHolder || 'KHADAM DZ PLATFORM';
  const activeCcp =
    officialCcp === '0012208935'
      ? '1220893'
      : officialCcp || PAYMENT_METHODS.ccp.ccpNumber || '1220893';
  const activeCle = officialCle || PAYMENT_METHODS.ccp.cle || '53';

  const handleCopy = (text: string, key: string) => {
    copyTextSynchronously(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  return (
    <div className={`w-full max-w-full overflow-x-hidden p-3 space-y-4 pb-12 ${isDark ? 'text-white' : 'text-black'}`}>
      {/* Balance Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-gray-950 via-gray-900 to-black p-4 sm:p-5 text-white shadow-xl border border-gray-800">
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-lime-400/20 rounded-full blur-3xl pointer-events-none"></div>

        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-2xl bg-amber-400/20 border border-amber-400/30 flex items-center justify-center text-amber-300">
              <Coins className="w-6 h-6 fill-amber-400 text-amber-400" />
            </div>
            <div>
              <div className="text-xs text-gray-200 font-bold">{tr('رصيد النقاط الحالي للحرفي', 'Solde de points actuel')}</div>
              <div className="text-2xl font-black tracking-tight text-white flex items-baseline gap-1.5">
                <span>{points}</span>
                <span className="text-sm font-black text-amber-400">{tr('نقطة', 'points')}</span>
              </div>
            </div>
          </div>

          <div className="text-left">
            <span className="inline-flex items-center gap-1 text-[11px] font-black px-2.5 py-1 rounded-full bg-emerald-500/30 text-white border border-emerald-500/50">
              <Sparkles className="w-3 h-3 text-lime-300" />
              <span>{tr('50ن هدية تسجيل', '50 pts offerts')}</span>
            </span>
            <div className="text-[10px] text-gray-300 mt-1 font-mono font-bold">
              {tr(`يكفي لكشف ${Math.floor(points / 25)} زبائن`, `Permet de voir ${Math.floor(points / 25)} client(s)`)}
            </div>
          </div>
        </div>

        {/* Explain Rule */}
        <div className="rounded-2xl bg-white/10 backdrop-blur-md p-3 text-xs leading-relaxed border border-white/15 flex items-start gap-2.5 mb-3">
          <ShieldAlert className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <div className="font-black text-emerald-300 mb-0.5">{tr('نظام كشف أرقام الزبائن (25 نقطة):', 'Déblocage des numéros (25 pts) :')}</div>
            <div className="text-white text-[11px] font-medium">
              {tr(
                'لا توجد عمولة على عملك! تكلفة كشف رقم هاتف أي زبون هي 25 نقطة فقط، لتتصل به مباشرة وتتفق على السعر والعمل بكامل الحرية.',
                'Aucune commission ! Débloquez le numéro du client pour 25 pts et convenez librement du tarif.'
              )}
            </div>
          </div>
        </div>

        {/* Toggle Button */}
        <button
          type="button"
          onClick={() => setShowPointsRequest((prev) => !prev)}
          className={`w-full h-12 px-4 rounded-2xl border-2 font-black text-xs sm:text-sm flex items-center justify-between gap-2 shadow-md transition active:scale-[0.99] cursor-pointer ${
            showPointsRequest
              ? 'bg-emerald-700 border-emerald-400 text-white'
              : 'bg-gradient-to-r from-emerald-600 to-teal-600 border-emerald-400/60 text-white hover:from-emerald-500 hover:to-teal-500'
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-black/25 text-white flex items-center justify-center text-sm">
              🪙
            </span>
            <span>{tr('طلب النقاط للحرفي', 'Recharger mes points')}</span>
          </div>
          <span className="text-[11px] font-black bg-black/25 px-3 py-1 rounded-xl">
            {showPointsRequest ? tr('إخفاء ▲', 'Masquer ▲') : tr('فتح ▼', 'Ouvrir ▼')}
          </span>
        </button>

        {showPointsRequest && (
          <div className="mt-3 pt-3 border-t border-white/15 space-y-3 animate-in fade-in duration-150">
            {/* Official CCP & RIP Box Inside Hero Card */}
            <div className="rounded-2xl bg-emerald-950/60 border-2 border-emerald-500/60 p-3 space-y-2">
              <div className="flex items-center justify-between text-[11px] gap-1">
                <span className="font-black text-amber-300" dir="ltr">
                  CCP: {activeCcp} / Clé: {activeCle}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(`${activeCcp} Clé ${activeCle}`, 'hero_ccp')}
                  className="text-[10px] font-black bg-amber-400 text-black px-2 py-0.5 rounded-full cursor-pointer"
                >
                  {copiedKey === 'hero_ccp' ? tr('تم نسخ CCP ✓', 'CCP copié ✓') : tr('نسخ CCP', 'Copier CCP')}
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 bg-black/70 border border-emerald-500/40 rounded-xl p-2">
                <span className="font-mono font-black text-xs text-emerald-300 tracking-wider select-all dir-ltr truncate">
                  {activeRip}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(activeRip, 'hero_rip')}
                  className="h-7 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[11px] flex items-center gap-1 shrink-0 cursor-pointer active:scale-95 transition"
                >
                  {copiedKey === 'hero_rip' ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>{tr('تم النسخ ✓', 'Copié ✓')}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>{tr('نسخ الـ RIP', 'Copier RIP')}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Direct Craftsman Action Buttons: Upload Receipt, BaridiMob, Bot */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onOpenUploadReceipt()}
                className="h-11 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-black font-black text-xs flex items-center justify-center gap-1.5 shadow-md cursor-pointer active:scale-95 transition"
              >
                <UploadCloud className="w-4 h-4 shrink-0" />
                <span>{tr('تحميل الوصل 📤', 'Envoyer reçu 📤')}</span>
              </button>

              <a
                href={buildBaridiMobHref(activeRip, activeHolder)}
                onClick={() => {
                  handleCopy(activeRip, 'rip');
                  setBaridiLaunched(true);
                }}
                className="h-11 rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-md cursor-pointer active:scale-95 transition no-underline"
              >
                <Smartphone className="w-4 h-4 shrink-0" />
                <span>BaridiMob 📲</span>
              </a>

              <button
                type="button"
                onClick={() => {
                  if (onOpenAdminChat) {
                    onOpenAdminChat();
                  } else {
                    onOpenUploadReceipt();
                  }
                }}
                className="col-span-2 h-11 rounded-xl bg-white/15 hover:bg-white/25 border border-emerald-400/50 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-md cursor-pointer active:scale-95 transition"
              >
                <Bot className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{tr('البوت الذكي 🤖', 'Assistant intelligent 🤖')}</span>
              </button>
            </div>
          </div>
        )}

        {/* Low balance alert when points < 25 */}
        {points < 25 && (
          <div className="mt-3 rounded-2xl bg-gradient-to-r from-red-600/30 via-amber-600/20 to-red-600/30 border border-red-500/60 p-2.5 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-lg">⚠️</span>
              <div>
                <div className="font-black text-red-300 text-[11px]">
                  {tr(`رصيدك منخفض (${points} نقطة - أقل من 25ن)!`, `Solde faible (${points} pts < 25 pts)`)}
                </div>
                <div className="text-[10px] text-gray-200 font-bold">
                  {tr('اضغط على طلب النقاط للحرفي بالأسفل لطلب رصيد إضافي.', 'Appuyez sur Recharger pour ajouter des points.')}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowPointsRequest(true)}
              className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-500 hover:to-orange-500 text-black text-[11px] font-black shrink-0 shadow-xs active:scale-95 transition"
            >
              {tr('طلب النقاط ⚡', 'Recharger ⚡')}
            </button>
          </div>
        )}
      </div>

      {/* Hidden Packages & Payment Methods Section (Only shown when showPointsRequest is true) */}
      {showPointsRequest && (
        <>
          {/* Packages Section */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className={`text-sm font-black ${isDark ? 'text-white' : 'text-black'}`}>
                {tr('باقات طلب النقاط للحرفي', 'Packs de recharge')}
              </h3>
              <span className={`text-xs font-bold ${isDark ? 'text-gray-300' : 'text-gray-900'}`}>
                {tr('تفعيل فوري بعد إرسال الوصل', 'Activation rapide après reçu')}
              </span>
            </div>

        <div className="grid grid-cols-2 gap-2.5">
          {RECHARGE_PACKAGES.map((pkg) => (
            <div
              key={pkg.amount}
              className={`relative rounded-2xl border p-3.5 space-y-2.5 transition-all shadow-xs hover:shadow-md ${
                pkg.popular
                  ? 'border-emerald-600 ring-2 ring-emerald-600/30'
                  : isDark
                  ? 'bg-[#151928] border-gray-800'
                  : 'bg-white border-gray-300 shadow-xs'
              } ${isDark && pkg.popular ? 'bg-emerald-950/20' : ''}`}
            >
              {pkg.popular && (
                <div className="absolute -top-2.5 right-3 bg-gradient-to-r from-emerald-600 to-lime-500 text-black text-[9px] font-black px-2 py-0.5 rounded-full shadow-xs">
                  الأكثر طلباً ⭐
                </div>
              )}

              <div>
                <div className={`text-xs font-black ${isDark ? 'text-gray-300' : 'text-gray-800'}`}>
                  {pkg.reveals} أرقام زبائن
                </div>
                <div className={`text-lg font-black leading-tight ${isDark ? 'text-white' : 'text-black'}`}>
                  {pkg.pts} <span className="text-xs font-black text-emerald-600 dark:text-emerald-400">نقطة</span>
                </div>
                <div className={`text-xs font-black mt-0.5 ${isDark ? 'text-white' : 'text-black'}`}>
                  {pkg.amount.toLocaleString('fr-FR')} دج
                </div>
              </div>

              <div className="text-[10px] text-emerald-800 dark:text-emerald-200 font-black bg-emerald-100 dark:bg-emerald-950/50 px-2 py-0.5 rounded-md border border-emerald-500/30 inline-block">
                {pkg.bonus}
              </div>

              <button
                type="button"
                onClick={() => onOpenUploadReceipt(pkg)}
                className={`w-full py-2 rounded-xl font-black text-[11px] transition active:scale-95 cursor-pointer ${
                  isDark
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : 'bg-black hover:bg-gray-900 text-white'
                }`}
              >
                تحميل الوصل 📤
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Payment Information */}
      <div
        className={`rounded-2xl border p-4 space-y-3.5 ${
          isDark ? 'bg-[#151928] border-gray-800 text-white' : 'bg-white border-gray-300 text-black shadow-xs'
        }`}
      >
        <div className="flex items-center justify-between">
          <h4 className={`font-black text-xs ${isDark ? 'text-white' : 'text-black'}`}>
            معلومات الدفع (BaridiMob & CCP)
          </h4>
          <span className={`text-[10px] font-bold ${isDark ? 'text-gray-300' : 'text-gray-800'}`}>
            تحويل رسمي للمنصة
          </span>
        </div>

        {/* BaridiMob Connection Card */}
        <div
          className={`p-3.5 rounded-2xl border space-y-2.5 ${
            isDark
              ? 'bg-gradient-to-r from-emerald-950/40 via-teal-950/20 to-gray-800 border-emerald-500/40'
              : 'bg-emerald-50/80 border-emerald-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black shadow-xs shrink-0">
                <Smartphone className="w-4 h-4" />
              </div>
              <div>
                <div className={`text-xs font-black ${isDark ? 'text-white' : 'text-black'}`}>
                  {PAYMENT_METHODS.baridimob.title}
                </div>
                <div className={`text-[10px] font-bold ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>
                  تحويل مباشر عبر تطبيق بريدي موب 🇩🇿 ({activeHolder})
                </div>
              </div>
            </div>
            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-600 text-white flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
              متصل ⚡
            </span>
          </div>

          <div
            className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 font-mono ${
              isDark ? 'bg-black/60 border-gray-700' : 'bg-white border-emerald-200'
            }`}
          >
            <div>
              <span className="text-[9px] font-sans block text-gray-500 font-bold">
                رقم الحساب البريدي (RIP):
              </span>
              <span className="font-mono font-black text-xs tracking-wider dir-ltr text-emerald-600 dark:text-emerald-400 select-all">
                {activeRip}
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(activeRip, 'rip')}
              className={`h-8 px-3 rounded-lg border text-xs font-black flex items-center gap-1 transition active:scale-95 cursor-pointer ${
                isDark
                  ? 'bg-gray-800 border-gray-700 text-white hover:bg-gray-700'
                  : 'bg-emerald-600 text-white hover:bg-emerald-700'
              }`}
            >
              {copiedKey === 'rip' ? (
                <Check className="w-3.5 h-3.5 text-white" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedKey === 'rip' ? 'تم النسخ' : 'نسخ RIP'}</span>
            </button>
          </div>

          {/* Action buttons for BaridiMob */}
          <div className="space-y-2 pt-1">
            <a
              href={buildBaridiMobHref(activeRip, activeHolder)}
              onClick={() => {
                handleCopy(activeRip, 'rip');
                setBaridiLaunched(true);
              }}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition active:scale-95 cursor-pointer text-center no-underline"
            >
              <Smartphone className="w-4 h-4 shrink-0" />
              <span>فتح تطبيق BaridiMob الحقيقي 📲 (نسخ RIP تلقائي)</span>
            </a>

            <div className="grid grid-cols-2 gap-2">
              <a
                href={getDirectBaridiMobStoreHref()}
                onClick={() => {
                  handleCopy(activeRip, 'rip');
                  setBaridiLaunched(true);
                }}
                className={`py-2.5 px-2.5 rounded-xl border font-black text-[11px] flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer text-center no-underline ${
                  isDark
                    ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300 hover:bg-emerald-900/60'
                    : 'bg-white border-emerald-400 text-emerald-900 hover:bg-emerald-50'
                }`}
              >
                <ExternalLink className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>فتح BaridiMob مباشرة 🚀</span>
              </a>

              <button
                type="button"
                onClick={() => onOpenUploadReceipt()}
                className={`py-2.5 px-2.5 rounded-xl border font-black text-[11px] flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer text-center ${
                  isDark
                    ? 'bg-gray-800 border-gray-700 text-emerald-400 hover:bg-gray-700'
                    : 'bg-white border-gray-300 text-emerald-800 hover:bg-gray-100'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>تحميل وفحص الوصل 🤖</span>
              </button>
            </div>
          </div>

          <div
            className={`p-2.5 rounded-xl border space-y-2 ${
              isDark ? 'bg-black/40 border-emerald-500/30' : 'bg-white/90 border-emerald-200'
            }`}
          >
            {baridiLaunched && (
              <div className="text-[11px] font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>
                  تم نسخ الـ RIP ({activeRip}) تلقائياً! الصقه الآن داخل تطبيق BaridiMob.
                </span>
              </div>
            )}
            <div className="grid grid-cols-2 gap-1.5">
              <a
                href={BARIDIMOB_PLAY_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleCopy(activeRip, 'rip')}
                className={`py-2 px-2.5 rounded-lg border text-[11px] font-black flex items-center justify-center gap-1 transition active:scale-95 no-underline ${
                  isDark
                    ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300 hover:bg-emerald-900/60'
                    : 'bg-emerald-50 border-emerald-300 text-emerald-900 hover:bg-emerald-100'
                }`}
              >
                <ExternalLink className="w-3 h-3 shrink-0" />
                <span className="truncate">تطبيق BaridiMob الرسمي</span>
              </a>

              <a
                href={buildBaridiMobHref(activeRip, activeHolder)}
                onClick={() => handleCopy(activeRip, 'rip')}
                className={`py-2 px-2.5 rounded-lg border text-[11px] font-black flex items-center justify-center gap-1 transition active:scale-95 no-underline ${
                  isDark
                    ? 'bg-gray-800 border-gray-700 text-gray-200 hover:bg-gray-700'
                    : 'bg-gray-50 border-gray-300 text-gray-800 hover:bg-gray-100'
                }`}
              >
                <ExternalLink className="w-3 h-3 shrink-0" />
                <span className="truncate">بوابة التحويل السريع ⚡</span>
              </a>
            </div>
          </div>
        </div>

        {/* CCP */}
        <div
          className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
            isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-300'
          }`}
        >
          <div>
            <div className={`text-[11px] font-black ${isDark ? 'text-gray-300' : 'text-gray-800'}`}>
              {PAYMENT_METHODS.ccp.title}
            </div>
            <div
              className={`font-mono font-black text-xs tracking-wider dir-ltr mt-0.5 ${
                isDark ? 'text-emerald-400' : 'text-black font-extrabold'
              }`}
            >
              CCP: {activeCcp} / Clé: {activeCle}
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleCopy(`${activeCcp} clé ${activeCle}`, 'ccp')}
            className={`h-8 px-2.5 rounded-lg border text-xs font-black flex items-center gap-1 transition ${
              isDark
                ? 'bg-gray-700 border-gray-600 text-white'
                : 'bg-white border-gray-300 text-black shadow-xs'
            }`}
          >
            {copiedKey === 'ccp' ? (
              <Check className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>نسخ</span>
          </button>
        </div>

        {/* Flexy Numbers */}
        <div
          className={`p-3 rounded-xl border space-y-1.5 ${
            isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-300'
          }`}
        >
          <div className={`text-[11px] font-black ${isDark ? 'text-gray-300' : 'text-gray-800'}`}>
            {PAYMENT_METHODS.flexy.title}:
          </div>
          <div className="grid grid-cols-3 gap-1.5 text-center font-mono font-black text-[11px]">
            <div
              className={`p-1.5 rounded-lg border ${
                isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-black'
              }`}
            >
              <span className={`text-[9px] block font-sans ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                Mobilis
              </span>
              {PAYMENT_METHODS.flexy.mobilis}
            </div>
            <div
              className={`p-1.5 rounded-lg border ${
                isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-black'
              }`}
            >
              <span className={`text-[9px] block font-sans ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                Djezzy
              </span>
              {PAYMENT_METHODS.flexy.djezzy}
            </div>
            <div
              className={`p-1.5 rounded-lg border ${
                isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300 text-black'
              }`}
            >
              <span className={`text-[9px] block font-sans ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                Ooredoo
              </span>
              {PAYMENT_METHODS.flexy.ooredoo}
            </div>
          </div>
        </div>

        {/* AI Bot Notice */}
        <div
          className={`p-3 rounded-xl border flex items-center gap-2.5 text-xs font-bold leading-relaxed ${
            isDark
              ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-200'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <Sparkles className="w-5 h-5 text-emerald-500 shrink-0" />
          <span>
            <strong>بوت الفحص التلقائي الذكي مفعّل:</strong> ارفع وصل بريدي موب أو CCP (صورة أو PDF)، وسيقرأ البوت رقم المعاملة والمبلغ ويضيف النقاط لحسابك فوراً.
          </span>
        </div>

        {/* Action Buttons for Upload / Send to Admin */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => onOpenUploadReceipt()}
            className="w-full h-11 rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 text-white font-black text-xs shadow-md flex items-center justify-center gap-2 hover:from-emerald-700 hover:to-green-700 transition active:scale-98 cursor-pointer"
          >
            <UploadCloud className="w-4 h-4 text-white" />
            <span>تحميل وصل الدفع وفحص البوت الذكي 📤🤖</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenUploadReceipt()}
            className={`w-full h-10 rounded-xl border text-xs font-black flex items-center justify-center gap-2 transition active:scale-98 cursor-pointer ${
              isDark
                ? 'border-gray-700 bg-gray-800/80 text-gray-200 hover:bg-gray-700'
                : 'border-gray-300 bg-gray-50 text-gray-900 hover:bg-gray-100 shadow-xs'
            }`}
          >
            <Send className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>إرسال وصل للإدارة للمراجعة اليدوية المباشرة</span>
          </button>
        </div>
      </div>
        </>
      )}

      {/* Pending Recharges Section */}
      {pendingRecharges.length > 0 && (
        <div
          className={`rounded-2xl border p-4 space-y-2.5 ${
            isDark ? 'bg-[#151928] border-gray-800 text-white' : 'bg-white border-gray-300 text-black shadow-xs'
          }`}
        >
          <div className="flex items-center justify-between">
            <h4 className={`font-black text-xs ${isDark ? 'text-white' : 'text-black'}`}>
              طلبات الشحن الخاصة بك
            </h4>
            <span className={`text-[10px] font-bold ${isDark ? 'text-gray-300' : 'text-gray-800'}`}>
              {pendingRecharges.length} عمليات
            </span>
          </div>

          <div className="space-y-2">
            {pendingRecharges.map((pr) => (
              <div
                key={pr.id}
                className={`p-2.5 rounded-xl border flex items-center justify-between text-xs ${
                  isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200 text-black'
                }`}
              >
                <div>
                  <div className={`font-black ${isDark ? 'text-white' : 'text-black'}`}>
                    {pr.amount.toLocaleString('fr-FR')} دج ({pr.pts} نقطة)
                  </div>
                  <div className={`text-[10px] mt-0.5 font-mono font-bold ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    {pr.receiptName}
                  </div>
                </div>

                <div>
                  {pr.status === 'pending' && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-500 text-black shadow-xs">
                      <Clock className="w-3 h-3" />
                      <span>قيد المراجعة</span>
                    </span>
                  )}
                  {pr.status === 'approved' && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-600 text-white shadow-xs">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>تم الشحن ✓</span>
                    </span>
                  )}
                  {pr.status === 'rejected' && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full bg-red-600 text-white shadow-xs">
                      <AlertCircle className="w-3 h-3" />
                      <span>مرفوض</span>
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Point Activity History */}
      <div
        className={`rounded-2xl border p-4 space-y-2.5 ${
          isDark ? 'bg-[#151928] border-gray-800 text-white' : 'bg-white border-gray-300 text-black shadow-xs'
        }`}
      >
        <div className="flex items-center justify-between">
          <h4 className={`font-black text-xs ${isDark ? 'text-white' : 'text-black'}`}>
            سجل حركة النقاط
          </h4>
          <span className={`text-[10px] font-bold ${isDark ? 'text-gray-300' : 'text-gray-800'}`}>
            آخر العمليات
          </span>
        </div>

        {pointLogs.length === 0 ? (
          <div className={`text-center py-4 text-xs font-bold ${isDark ? 'text-gray-300' : 'text-gray-800'}`}>
            لم تسجل أي حركة نقاط بعد. كشف أول رقم زبون سيظهر هنا.
          </div>
        ) : (
          <div className="space-y-1.5">
            {pointLogs.map((log) => (
              <div
                key={log.id}
                className={`flex items-center justify-between text-xs py-1.5 border-b last:border-b-0 ${
                  isDark ? 'border-gray-800' : 'border-gray-200'
                }`}
              >
                <div>
                  <div className={`font-black ${isDark ? 'text-white' : 'text-black'}`}>
                    {log.description}
                  </div>
                  <div className={`text-[10px] font-bold ${isDark ? 'text-gray-400' : 'text-gray-700'}`}>
                    {new Date(log.createdAt).toLocaleTimeString('ar-DZ', {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </div>
                </div>
                <span
                  className={`font-mono font-black ${
                    log.pts > 0
                      ? isDark
                        ? 'text-emerald-400'
                        : 'text-emerald-700 font-extrabold'
                      : 'text-red-600'
                  }`}
                >
                  {log.pts > 0 ? `+${log.pts}` : log.pts} ن
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
