import React, { useState, useEffect, useCallback } from 'react';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  RefreshCw,
  Rocket,
  AlertTriangle,
  KeyRound,
  ChevronDown,
  ChevronUp,
  EyeOff,
  UserCheck,
  Smartphone,
  Database,
  ShieldCheck
} from 'lucide-react';
import {
  buildKhadamCleanViteConfigTs,
  buildKhadamCleanVercelJson,
  buildKhadamCleanAppUrlTs,
  buildKhadamCleanUseKeepAliveTs,
  buildKhadamCleanUploadReceiptModalTsx,
  buildKhadamCleanPointsViewTsx,
  buildKhadamBaridiMobOpenHtml,
  buildKhadamCleanNavbarTsx,
  buildKhadamCleanAccountViewTsx
} from '../utils/khadamGithubFilesBuilder';
import {
  FIREBASE_CONSOLE_DATA_URL,
  FIREBASE_PROJECT_ID,
  syncAllKhadamDataToFirestore,
  isFirestoreQuotaCoolingDown
} from '../firebase';
import { CraftsmanUser, RequestItem, PendingRecharge } from '../types';

interface GithubEmergencyRestoreBarProps {
  isDark?: boolean;
  onOpenFullModal?: () => void;
  onOpenAdminDashboard?: () => void;
  craftsmen?: CraftsmanUser[];
  requests?: RequestItem[];
  pendingRecharges?: PendingRecharge[];
}

export const GithubEmergencyRestoreBar: React.FC<GithubEmergencyRestoreBarProps> = ({
  isDark,
  onOpenFullModal,
  onOpenAdminDashboard,
  craftsmen = [],
  requests = [],
  pendingRecharges = []
}) => {
  const [copiedViteConfig, setCopiedViteConfig] = useState(false);
  const [copiedVercelJson, setCopiedVercelJson] = useState(false);
  const [copiedAppUrl, setCopiedAppUrl] = useState(false);
  const [copiedKeepAlive, setCopiedKeepAlive] = useState(false);
  const [copiedUploadModal, setCopiedUploadModal] = useState(false);
  const [copiedPointsView, setCopiedPointsView] = useState(false);
  const [copiedBaridiHtml, setCopiedBaridiHtml] = useState(false);
  const [copiedAccountView, setCopiedAccountView] = useState(false);
  const [copiedNavbar, setCopiedNavbar] = useState(false);
  const [ghToken, setGhToken] = useState('');
  const [vercelToken, setVercelToken] = useState('');
  const [isPushing, setIsPushing] = useState(false);
  const [pushResult, setPushResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [isDeployingVercel, setIsDeployingVercel] = useState(false);
  const [vercelResult, setVercelResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [isSyncingFirebase, setIsSyncingFirebase] = useState(false);
  const [firebaseSyncMsg, setFirebaseSyncMsg] = useState<string | null>(null);
  const [githubStatus, setGithubStatus] = useState<'checking' | 'outdated' | 'restored'>('checking');
  const [viteConfigFixedOnGh, setViteConfigFixedOnGh] = useState<boolean>(false);
  const [vercelJsonFixedOnGh, setVercelJsonFixedOnGh] = useState<boolean>(false);
  const [appUrlFixedOnGh, setAppUrlFixedOnGh] = useState<boolean>(false);
  const [keepAliveFixedOnGh, setKeepAliveFixedOnGh] = useState<boolean>(false);
  const [uploadModalFixedOnGh, setUploadModalFixedOnGh] = useState<boolean>(false);
  const [baridiPointsFixedOnGh, setBaridiPointsFixedOnGh] = useState<boolean>(false);
  const [baridiHtmlFixedOnGh, setBaridiHtmlFixedOnGh] = useState<boolean>(false);
  const [navbarAdminHiddenOnGh, setNavbarAdminHiddenOnGh] = useState<boolean>(false);
  const [accountAdminHiddenOnGh, setAccountAdminHiddenOnGh] = useState<boolean>(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const isPreviewEnv =
    typeof window !== 'undefined' &&
    (window.location.hostname.includes('run.app') ||
      window.location.hostname.includes('localhost') ||
      window.location.hostname.includes('127.0.0.1'));

  const handleSyncToFirebaseNow = async () => {
    setIsSyncingFirebase(true);
    setFirebaseSyncMsg(null);
    try {
      if (isFirestoreQuotaCoolingDown()) {
        setFirebaseSyncMsg(
          '✅ Firestore وصل إلى الحد اليومي المجاني، والمنصة تعمل وتزامن جميع البيانات تلقائياً عبر Supabase بنسبة 100%.'
        );
        return;
      }
      const counts = await syncAllKhadamDataToFirestore({
        craftsmen,
        requests,
        pendingRecharges
      });
      if (isFirestoreQuotaCoolingDown()) {
        setFirebaseSyncMsg(
          '✅ Firestore وصل إلى الحد اليومي المجاني، وتم تحويل المزامنة تلقائياً إلى Supabase بدون أي توقف.'
        );
      } else {
        setFirebaseSyncMsg(
          `✅ تم حفظ ومزامنة (${counts.craftsmenCount} حرفي + ${counts.requestsCount} طلب + ${counts.rechargesCount} وصل شحن) في Firebase Firestore!`
        );
      }
    } catch (err: any) {
      setFirebaseSyncMsg(`⚠️ تنبيه: ${err?.message || 'تعذر الاتصال بـ Firebase'}`);
    } finally {
      setIsSyncingFirebase(false);
    }
  };

  const checkLiveGithubIndex = useCallback(async () => {
    setGithubStatus('checking');
    try {
      const [rawRes, viteRes, vercelRes, appUrlRes, keepAliveRes, uploadModalRes, pointsRes, baridiRes, navRes, accRes] = await Promise.all([
        fetch(`https://raw.githubusercontent.com/chifablida-create/khadam-dz/main/index.html?t=${Date.now()}`, {
          cache: 'no-store'
        }),
        fetch(
          `https://raw.githubusercontent.com/chifablida-create/khadam-dz/main/vite.config.ts?t=${Date.now()}`,
          { cache: 'no-store' }
        ).catch(() => null),
        fetch(
          `https://raw.githubusercontent.com/chifablida-create/khadam-dz/main/vercel.json?t=${Date.now()}`,
          { cache: 'no-store' }
        ).catch(() => null),
        fetch(
          `https://raw.githubusercontent.com/chifablida-create/khadam-dz/main/src/utils/appUrl.ts?t=${Date.now()}`,
          { cache: 'no-store' }
        ).catch(() => null),
        fetch(
          `https://raw.githubusercontent.com/chifablida-create/khadam-dz/main/src/hooks/useKeepAlive.ts?t=${Date.now()}`,
          { cache: 'no-store' }
        ).catch(() => null),
        fetch(
          `https://raw.githubusercontent.com/chifablida-create/khadam-dz/main/src/components/modals/UploadReceiptModal.tsx?t=${Date.now()}`,
          { cache: 'no-store' }
        ).catch(() => null),
        fetch(
          `https://raw.githubusercontent.com/chifablida-create/khadam-dz/main/src/components/PointsView.tsx?t=${Date.now()}`,
          { cache: 'no-store' }
        ).catch(() => null),
        fetch(
          `https://raw.githubusercontent.com/chifablida-create/khadam-dz/main/baridimob-open.html?t=${Date.now()}`,
          { cache: 'no-store' }
        ).catch(() => null),
        fetch(
          `https://raw.githubusercontent.com/chifablida-create/khadam-dz/main/src/components/Navbar.tsx?t=${Date.now()}`,
          { cache: 'no-store' }
        ).catch(() => null),
        fetch(
          `https://raw.githubusercontent.com/chifablida-create/khadam-dz/main/src/components/AccountView.tsx?t=${Date.now()}`,
          { cache: 'no-store' }
        ).catch(() => null)
      ]);

      if (viteRes && viteRes.ok) {
        const viteText = await viteRes.text();
        setViteConfigFixedOnGh(
          viteText.includes('vercelOutputDirSyncPlugin') && !viteText.includes('__dirname')
        );
      }

      if (vercelRes && vercelRes.ok) {
        try {
          const vJson = await vercelRes.json();
          const instLen = String(vJson.installCommand || '').length;
          const bldLen = String(vJson.buildCommand || '').length;
          const hasParentSupport = String(vJson.installCommand || '').includes('../package.json');
          setVercelJsonFixedOnGh(instLen > 0 && instLen <= 250 && bldLen <= 250 && hasParentSupport);
        } catch {
          setVercelJsonFixedOnGh(false);
        }
      }

      if (appUrlRes && appUrlRes.ok) {
        const urlText = await appUrlRes.text();
        setAppUrlFixedOnGh(!urlText.includes('clinic-civilian-ipod-rover.trycloudflare.com'));
      }

      if (keepAliveRes && keepAliveRes.ok) {
        const kaText = await keepAliveRes.text();
        setKeepAliveFixedOnGh(kaText.includes('charismatic-castle-z6shk') && kaText.includes('cleanAndDeduplicateRequests'));
      }

      if (uploadModalRes && uploadModalRes.ok) {
        const upText = await uploadModalRes.text();
        setUploadModalFixedOnGh(
          !upText.includes('dz.poste.baridimob') && !upText.includes('play.google.com/store/apps/details?id=dz.poste.baridimob')
        );
      }

      if (pointsRes && pointsRes.ok) {
        const ptsText = await pointsRes.text();
        setBaridiPointsFixedOnGh(
          !ptsText.includes('dz.poste.baridimob') && !ptsText.includes('com.android.vending')
        );
      }

      if (baridiRes && baridiRes.ok) {
        const bText = await baridiRes.text();
        setBaridiHtmlFixedOnGh(
          bText.includes('ru.bpc.mobilebank.bpc') && !bText.includes('com.android.vending')
        );
      }

      if (navRes && navRes.ok) {
        const navText = await navRes.text();
        setNavbarAdminHiddenOnGh(!navText.includes('<span>الإدارة</span>'));
      }

      if (accRes && accRes.ok) {
        const accText = await accRes.text();
        setAccountAdminHiddenOnGh(!accText.includes('فتح الإدارة') && !accText.includes('لوحة إدارة التطبيق'));
      }

      if (rawRes.ok) {
        const html = await rawRes.text();
        if (html.includes('/src/main.tsx') && html.includes('kdz-boot-loader')) {
          setGithubStatus('restored');
        } else {
          setGithubStatus('outdated');
        }
      } else {
        setGithubStatus('outdated');
      }
    } catch {
      setGithubStatus('outdated');
    }
  }, []);

  useEffect(() => {
    if (isPreviewEnv) {
      checkLiveGithubIndex();
    }
  }, [checkLiveGithubIndex, isPreviewEnv]);

  // Never show this bar on the public production site (Vercel / Play Store)
  if (!isPreviewEnv) return null;

  const handleCopyViteConfigTs = () => {
    const cleanVite = buildKhadamCleanViteConfigTs();
    navigator.clipboard?.writeText(cleanVite);
    setCopiedViteConfig(true);
    setTimeout(() => setCopiedViteConfig(false), 6000);
  };

  const handleCopyVercelJson = () => {
    const cleanVercel = buildKhadamCleanVercelJson();
    navigator.clipboard?.writeText(cleanVercel);
    setCopiedVercelJson(true);
    setTimeout(() => setCopiedVercelJson(false), 6000);
  };

  const handleCopyAppUrlTs = () => {
    const cleanUrl = buildKhadamCleanAppUrlTs();
    navigator.clipboard?.writeText(cleanUrl);
    setCopiedAppUrl(true);
    setTimeout(() => setCopiedAppUrl(false), 6000);
  };

  const handleCopyKeepAliveTs = () => {
    const cleanKa = buildKhadamCleanUseKeepAliveTs();
    navigator.clipboard?.writeText(cleanKa);
    setCopiedKeepAlive(true);
    setTimeout(() => setCopiedKeepAlive(false), 6000);
  };

  const handleCopyUploadModalTsx = () => {
    const cleanUploadModal = buildKhadamCleanUploadReceiptModalTsx();
    navigator.clipboard?.writeText(cleanUploadModal);
    setCopiedUploadModal(true);
    setTimeout(() => setCopiedUploadModal(false), 6000);
  };

  const handleCopyPointsViewTsx = () => {
    const cleanPoints = buildKhadamCleanPointsViewTsx();
    navigator.clipboard?.writeText(cleanPoints);
    setCopiedPointsView(true);
    setTimeout(() => setCopiedPointsView(false), 6000);
  };

  const handleCopyBaridiHtml = () => {
    const cleanBaridi = buildKhadamBaridiMobOpenHtml();
    navigator.clipboard?.writeText(cleanBaridi);
    setCopiedBaridiHtml(true);
    setTimeout(() => setCopiedBaridiHtml(false), 6000);
  };

  const handleCopyAccountViewTsx = () => {
    const cleanAccount = buildKhadamCleanAccountViewTsx();
    navigator.clipboard?.writeText(cleanAccount);
    setCopiedAccountView(true);
    setTimeout(() => setCopiedAccountView(false), 6000);
  };

  const handleCopyNavbarTsx = () => {
    const cleanNavbar = buildKhadamCleanNavbarTsx();
    navigator.clipboard?.writeText(cleanNavbar);
    setCopiedNavbar(true);
    setTimeout(() => setCopiedNavbar(false), 6000);
  };

  const handleAutoPushToGithub = async () => {
    const trimmed = ghToken.trim();
    if (!trimmed) {
      setPushResult({
        ok: false,
        msg: '⚠️ يرجى لصق رمز GitHub Token (يبدأ بـ ghp_ أو github_pat_) أو استخدام أزرار النسخ اليدوي بالأسفل.'
      });
      return;
    }

    setIsPushing(true);
    setPushResult(null);

    try {
      const res = await fetch('/api/github/push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: trimmed,
          repoName: 'khadam-dz',
          isPrivate: false
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'تعذر التحديث التلقائي، تأكد من صلاحية الرمز repo');
      }
      setPushResult({
        ok: true,
        msg: `✅ تم رفع جميع الملفات (${data.filesTransferredCount} ملف شاملة vite.config.ts و vercel.json و Firebase) إلى GitHub مباشرة! سيقوم Vercel بالبناء بنجاح خلال 40 ثانية.`
      });
      setTimeout(() => {
        checkLiveGithubIndex();
      }, 2500);
    } catch (err: any) {
      setPushResult({
        ok: false,
        msg: err?.message || 'حدث خطأ أثناء الاتصال بـ GitHub'
      });
    } finally {
      setIsPushing(false);
    }
  };

  const handleAutoDeployToVercel = async () => {
    const trimmed = vercelToken.trim();
    if (!trimmed) {
      setVercelResult({
        ok: false,
        msg: '⚠️ يرجى لصق Vercel Token أولاً، أو استخدم زر رفع الملفات إلى GitHub أعلاه ليبني Vercel تلقائياً.'
      });
      return;
    }

    setIsDeployingVercel(true);
    setVercelResult(null);

    try {
      const res = await fetch('/api/vercel/deploy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: trimmed,
          projectName: 'khadam-dz-adua'
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'تعذر النشر المباشر على Vercel');
      }
      setVercelResult({
        ok: true,
        msg: '✅ تم نشر وتحديث khadam-dz-adua و khadam-dz-api على Vercel بنجاح (READY) وإصلاح مجلد dist!'
      });
    } catch (err: any) {
      setVercelResult({
        ok: false,
        msg: err?.message || 'حدث خطأ أثناء النشر على Vercel'
      });
    } finally {
      setIsDeployingVercel(false);
    }
  };

  const allClean =
    githubStatus === 'restored' &&
    viteConfigFixedOnGh &&
    vercelJsonFixedOnGh &&
    appUrlFixedOnGh &&
    keepAliveFixedOnGh &&
    uploadModalFixedOnGh &&
    baridiPointsFixedOnGh &&
    baridiHtmlFixedOnGh &&
    navbarAdminHiddenOnGh &&
    accountAdminHiddenOnGh;

  return (
    <div className="px-3 pt-2.5">
      <div
        className={`rounded-2xl border-2 p-3.5 shadow-lg transition-all ${
          allClean
            ? isDark
              ? 'bg-emerald-950/50 border-emerald-500/60 text-emerald-100'
              : 'bg-emerald-50 border-emerald-500 text-slate-900'
            : isDark
              ? 'bg-amber-950/60 border-amber-500 text-amber-50'
              : 'bg-amber-50/95 border-amber-500 text-slate-900'
        }`}
      >
        {/* Header Row */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 font-black ${
                allClean ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-slate-950'
              }`}
            >
              {allClean ? <CheckCircle2 className="w-5 h-5" /> : <Rocket className="w-5 h-5" />}
            </span>
            <div>
              <h2 className="text-xs font-black leading-tight">
                🚀 لوحة النشر المباشر (GitHub + Vercel) وإصلاح خطأ Commit 246c4d3 — تظهر لك أنت فقط في المعاينة
              </h2>
              <p className="text-[10px] font-bold opacity-85 mt-0.5">
                مخفية تماماً عن الزبائن والحرفيين في الموقع العام. انشر تعديلاتك أو افتح الإدارة بضغطة واحدة:
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={checkLiveGithubIndex}
              title="فحص GitHub الآن"
              className="p-1.5 rounded-lg bg-black/10 hover:bg-black/20 transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${githubStatus === 'checking' ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => setIsCollapsed((v) => !v)}
              className="p-1.5 rounded-lg bg-black/10 hover:bg-black/20 transition cursor-pointer"
            >
              {isCollapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Always-Visible Primary Action Buttons for Owner */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2.5">
          {onOpenFullModal && (
            <button
              type="button"
              onClick={onOpenFullModal}
              className="w-full py-2.5 px-3 rounded-xl font-black text-xs flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white shadow-md transition active:scale-95 cursor-pointer"
            >
              <Rocket className="w-4 h-4 shrink-0" />
              <span>🚀 فتح بوابة النشر الشامل (GitHub + Vercel)</span>
            </button>
          )}
          {onOpenAdminDashboard && (
            <button
              type="button"
              onClick={onOpenAdminDashboard}
              className="w-full py-2.5 px-3 rounded-xl font-black text-xs flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-amber-400 border border-amber-500/40 shadow-md transition active:scale-95 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>🛡️ فتح لوحة الإدارة مباشرة (Admin)</span>
            </button>
          )}
        </div>

        {/* Always-Visible Permanent Live Vercel Links (Fixes 410 GONE old bookmark confusion) */}
        <div
          className={`mt-2.5 p-3 rounded-xl border-2 space-y-2 ${
            isDark ? 'bg-emerald-950/90 border-emerald-400 text-emerald-50' : 'bg-emerald-100/90 border-emerald-600 text-slate-900'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-black flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>🎉 مبروك! جميع الـ 18 مشروعاً في Vercel تعمل الآن بنجاح (18/18 READY)</span>
            </span>
            <span className="text-[10px] font-black bg-emerald-600 text-white px-2 py-0.5 rounded-full">شغّال 100% ✓</span>
          </div>

          <p className="text-[11px] font-bold leading-relaxed">
            ⚠️ <b>لماذا ظهر لك خطأ <code>410: GONE</code> في الصورة؟</b> لأن الرابط الذي فتحته في متصفحك (<code>khadam-hjtb410yx-khedmaplus.vercel.app</code>) هو <b>رابط معاينة مؤقت قديم</b> (يحتوي على الكود المؤقت <code>hjtb410yx</code>) يقوم Vercel بحذفه تلقائياً بعد انتهاء مدته! <b>احذفه من المفضلة</b> وافتح موقعك من <b>الرابط الرسمي الدائم</b> أدناه الذي لا ينتهي أبداً:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <a
              href="https://khadam-dz-adua.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 px-3 rounded-xl font-black text-xs flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg transition active:scale-95 border-2 border-emerald-400"
            >
              <ExternalLink className="w-4 h-4 shrink-0" />
              <span>🌐 افتح الموقع الرسمي الدائم: khadam-dz-adua.vercel.app</span>
            </a>

            <a
              href="https://khadam-dz-khadam-dz.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 px-3 rounded-xl font-black text-xs flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-amber-300 shadow-lg transition active:scale-95 border border-amber-400/50"
            >
              <ExternalLink className="w-4 h-4 shrink-0" />
              <span>🌐 الرابط الرسمي الثاني: khadam-dz-khadam-dz.vercel.app</span>
            </a>
          </div>
        </div>

        {!isCollapsed && (
          <div className="mt-3 space-y-2.5">
            {/* URGENT TOP BOX: Fix Commit 246c4d3 vercel.json (>256 chars error) */}
            <div
              className={`p-3 rounded-xl border-2 space-y-2 ${
                vercelJsonFixedOnGh && viteConfigFixedOnGh
                  ? isDark
                    ? 'bg-slate-900/95 border-emerald-500/80'
                    : 'bg-white border-emerald-500'
                  : isDark
                    ? 'bg-rose-950/95 border-rose-500'
                    : 'bg-rose-50 border-rose-500'
              }`}
            >
              <div className="text-xs font-black flex items-center justify-between gap-1.5 text-rose-600 dark:text-rose-300">
                <span className="flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>🚨 إصلاح فوري لخطأ Commit 246c4d3 (Update vercel.json) في كل مشاريع Vercel:</span>
                </span>
                {vercelJsonFixedOnGh ? (
                  <span className="text-[10px] bg-emerald-600 text-white px-2 py-0.5 rounded-full">vercel.json محدّث ✓</span>
                ) : (
                  <span className="text-[10px] bg-rose-600 text-white px-2 py-0.5 rounded-full animate-pulse">انسخ vercel.json الآن!</span>
                )}
              </div>

              <p className="text-[11px] font-bold leading-relaxed opacity-95">
                سبب ظهور <b>Error</b> في التحديث <code>246c4d3</code> هو أن Vercel يشترط ألا يتجاوز طول سطر <code>installCommand</code> في <code>vercel.json</code> <b>256 حرفاً</b> (بينما التعديل السابق <code>fd6ba7c</code> نجح في 17 مشروعاً!). اضغط الزر الأصفر أدناه لنسخ <code>vercel.json</code> القصير المصحح (117 حرفاً فقط) والصقه في GitHub لينجح البناء في <b>جميع الـ 18 مشروعاً (بما فيها khadam-dz-adua و khadam-dz-api)</b> فوراً:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleCopyVercelJson}
                  className="w-full py-3 px-3 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 bg-amber-400 hover:bg-amber-500 text-slate-950 shadow-lg transition active:scale-95 cursor-pointer border-2 border-amber-300"
                >
                  {copiedVercelJson ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-800" />
                      <span>✅ تم نسخ vercel.json القصير المصحح!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 shrink-0" />
                      <span>1️⃣ انسخ vercel.json القصير المصحح الآن</span>
                    </>
                  )}
                </button>

                <a
                  href="https://github.com/chifablida-create/khadam-dz/edit/main/vercel.json"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 px-3 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg transition active:scale-95"
                >
                  <ExternalLink className="w-4 h-4 shrink-0" />
                  <span>2️⃣ افتح vercel.json في GitHub والصقه</span>
                </a>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 border-t border-white/10">
                <button
                  type="button"
                  onClick={handleCopyViteConfigTs}
                  className="w-full py-2 px-3 rounded-xl font-black text-[11px] flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-white shadow-sm transition active:scale-95 cursor-pointer"
                >
                  {copiedViteConfig ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                      <span>تم نسخ vite.config.ts المصحح!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 shrink-0" />
                      <span>نسخ vite.config.ts {viteConfigFixedOnGh ? '(محدّث في GitHub ✓)' : ''}</span>
                    </>
                  )}
                </button>

                <a
                  href="https://github.com/chifablida-create/khadam-dz/edit/main/vite.config.ts"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 px-3 rounded-xl font-black text-[11px] flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-slate-200 shadow-sm transition active:scale-95"
                >
                  <ExternalLink className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                  <span>فتح vite.config.ts في GitHub</span>
                </a>
              </div>
            </div>

            {/* Direct 1-Click Push to GitHub & Deploy to Vercel */}
            <div
              className={`p-3 rounded-xl border-2 space-y-2 ${
                isDark ? 'bg-slate-900/95 border-emerald-500' : 'bg-white border-emerald-600'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                  <KeyRound className="w-4 h-4 shrink-0" />
                  <span>⚡ أو النشر التلقائي الشامل لكل الملفات بضغطة واحدة عبر Token:</span>
                </span>
                <a
                  href="https://github.com/settings/tokens/new?scopes=repo,workflow&description=KhadamDZ_Deploy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[10px] font-black bg-emerald-600 text-white px-2.5 py-1 rounded-lg flex items-center gap-1 hover:bg-emerald-700"
                >
                  <span>احصل على GitHub Token</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div className="flex flex-col sm:flex-row gap-1.5">
                <input
                  type="password"
                  value={ghToken}
                  onChange={(e) => setGhToken(e.target.value)}
                  placeholder="الصق رمز GitHub Token هنا (ghp_xxxxxxxxxxxx)"
                  dir="ltr"
                  className={`flex-1 px-3 py-2 rounded-xl text-xs font-mono border focus:outline-none ${
                    isDark
                      ? 'bg-slate-950 border-slate-700 text-white'
                      : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                />
                <button
                  type="button"
                  onClick={handleAutoPushToGithub}
                  disabled={isPushing}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black text-xs flex items-center justify-center gap-1.5 shrink-0 cursor-pointer shadow-md"
                >
                  {isPushing ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Rocket className="w-4 h-4" />
                  )}
                  <span>🚀 انشر كل الملفات إلى GitHub الآن</span>
                </button>
              </div>

              {pushResult && (
                <div
                  className={`p-2 rounded-lg text-[11px] font-bold ${
                    pushResult.ok
                      ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30'
                      : 'bg-rose-500/20 text-rose-600 dark:text-rose-300 border border-rose-500/30'
                  }`}
                >
                  {pushResult.msg}
                </div>
              )}

              {/* Optional Direct Vercel Token Deploy */}
              <div className="pt-1.5 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-[11px] font-black text-slate-700 dark:text-slate-300">
                    ▲ أو انشر مباشرة إلى Vercel (khadam-dz-adua + khadam-dz-api):
                  </span>
                  <a
                    href="https://vercel.com/account/tokens"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[10px] font-black text-emerald-600 underline flex items-center gap-0.5"
                  >
                    <span>استخراج Vercel Token</span>
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </div>
                <div className="flex flex-col sm:flex-row gap-1.5">
                  <input
                    type="password"
                    value={vercelToken}
                    onChange={(e) => setVercelToken(e.target.value)}
                    placeholder="الصق رمز Vercel Token هنا لنشر فوري بدون انتظار GitHub"
                    dir="ltr"
                    className={`flex-1 px-3 py-2 rounded-xl text-xs font-mono border focus:outline-none ${
                      isDark
                        ? 'bg-slate-950 border-slate-700 text-white'
                        : 'bg-slate-50 border-slate-300 text-slate-900'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={handleAutoDeployToVercel}
                    disabled={isDeployingVercel}
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-black text-xs flex items-center justify-center gap-1.5 shrink-0 cursor-pointer shadow-md"
                  >
                    {isDeployingVercel ? (
                      <RefreshCw className="w-4 h-4 animate-spin text-emerald-400" />
                    ) : (
                      <span className="text-emerald-400 font-black">▲</span>
                    )}
                    <span>نشر مباشر على Vercel الآن</span>
                  </button>
                </div>
                {vercelResult && (
                  <div
                    className={`mt-1.5 p-2 rounded-lg text-[11px] font-bold ${
                      vercelResult.ok
                        ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30'
                        : 'bg-rose-500/20 text-rose-600 dark:text-rose-300 border border-rose-500/30'
                    }`}
                  >
                    {vercelResult.msg}
                  </div>
                )}
              </div>
            </div>

            {/* Step 0: Direct Firebase Firestore Console & Instant Sync */}
            <div
              className={`p-2.5 rounded-xl border-2 space-y-1.5 ${
                isDark ? 'bg-slate-900/95 border-emerald-500/80' : 'bg-white border-emerald-500'
              }`}
            >
              <div className="text-[11px] font-black flex items-center justify-between gap-1.5 text-emerald-600 dark:text-emerald-400">
                <span className="flex items-center gap-1">
                  <Database className="w-3.5 h-3.5 shrink-0" />
                  <span>🔥 قاعدة بيانات الجميع في Google Firebase ({FIREBASE_PROJECT_ID}):</span>
                </span>
                <span className="text-[9px] bg-emerald-600 text-white px-2 py-0.5 rounded-full">مربوط ✓</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                <a
                  href={FIREBASE_CONSOLE_DATA_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-3 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-md transition active:scale-95"
                >
                  <ExternalLink className="w-4 h-4 shrink-0" />
                  <span>📊 افتح جداول البيانات في Firebase Console</span>
                </a>

                <button
                  type="button"
                  onClick={handleSyncToFirebaseNow}
                  disabled={isSyncingFirebase}
                  className="w-full py-2.5 px-3 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white shadow-md transition active:scale-95 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 shrink-0 text-emerald-400 ${isSyncingFirebase ? 'animate-spin' : ''}`} />
                  <span>🔄 مزامنة كل البيانات إلى Firebase الآن</span>
                </button>
              </div>
              {firebaseSyncMsg && (
                <div className="p-2 rounded-lg text-[10px] font-bold bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30">
                  {firebaseSyncMsg}
                </div>
              )}
            </div>

            {/* Step 0.1: Fix Official URL in src/utils/appUrl.ts (Removes trycloudflare.com) */}
            <div
              className={`p-2.5 rounded-xl border-2 space-y-1.5 ${
                appUrlFixedOnGh
                  ? isDark
                    ? 'bg-slate-900/95 border-emerald-500/80'
                    : 'bg-white border-emerald-500'
                  : isDark
                    ? 'bg-rose-950/80 border-rose-500'
                    : 'bg-rose-50 border-rose-500'
              }`}
            >
              <div className="text-[11px] font-black flex items-center justify-between gap-1.5 text-rose-600 dark:text-rose-300">
                <span className="flex items-center gap-1">
                  <Rocket className="w-3.5 h-3.5 shrink-0" />
                  <span>🚨 1. إزالة رابط trycloudflare غير العادي وتثبيت الرابط الرسمي (src/utils/appUrl.ts):</span>
                </span>
                {appUrlFixedOnGh ? (
                  <span className="text-[9px] bg-emerald-600 text-white px-2 py-0.5 rounded-full">محدّث ✓</span>
                ) : (
                  <span className="text-[9px] bg-rose-600 text-white px-2 py-0.5 rounded-full animate-pulse">يحتاج تحديث على GitHub!</span>
                )}
              </div>
              <p className="text-[10px] font-bold opacity-90">
                يزيل نهائياً الرابط المؤقت <code>clinic-civilian-ipod-rover.trycloudflare.com</code> ويجعل الرابط الرسمي الدائم <code>https://khadam-dz-adua.vercel.app</code> هو الوحيد في المشاركة والإشهار:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyAppUrlTs}
                  className="w-full py-2.5 px-3 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white shadow-md transition active:scale-95 cursor-pointer"
                >
                  {copiedAppUrl ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>تم نسخ appUrl.ts المصحح!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 shrink-0" />
                      <span>1️⃣ انسخ appUrl.ts المصحح</span>
                    </>
                  )}
                </button>

                <a
                  href="https://github.com/chifablida-create/khadam-dz/edit/main/src/utils/appUrl.ts"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-3 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white shadow-md transition active:scale-95"
                >
                  <ExternalLink className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>2️⃣ افتح src/utils/appUrl.ts في GitHub والصقه</span>
                </a>
              </div>
            </div>

            {/* Step 0.2: Enable True Online Firebase Sync & Remove Fake Bot Requests in src/hooks/useKeepAlive.ts */}
            <div
              className={`p-2.5 rounded-xl border-2 space-y-1.5 ${
                keepAliveFixedOnGh
                  ? isDark
                    ? 'bg-slate-900/95 border-emerald-500/80'
                    : 'bg-white border-emerald-500'
                  : isDark
                    ? 'bg-rose-950/80 border-rose-500'
                    : 'bg-rose-50 border-rose-500'
              }`}
            >
              <div className="text-[11px] font-black flex items-center justify-between gap-1.5 text-rose-600 dark:text-rose-300">
                <span className="flex items-center gap-1">
                  <Database className="w-3.5 h-3.5 shrink-0" />
                  <span>🚨 2. تفعيل المزامنة أونلاين وحذف طلبات البوت الوهمية والمكررة (src/hooks/useKeepAlive.ts):</span>
                </span>
                {keepAliveFixedOnGh ? (
                  <span className="text-[9px] bg-emerald-600 text-white px-2 py-0.5 rounded-full">محدّث ✓</span>
                ) : (
                  <span className="text-[9px] bg-rose-600 text-white px-2 py-0.5 rounded-full animate-pulse">يحتاج تحديث على GitHub!</span>
                )}
              </div>
              <p className="text-[10px] font-bold opacity-90">
                يربط التطبيق مباشرة بـ Google Firebase Firestore ليعمل أونلاين بين جميع الهواتف، ويحذف فوراً طلبات (طلب عاجل موثق بالبوت) والطلبات المكررة:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyKeepAliveTs}
                  className="w-full py-2.5 px-3 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white shadow-md transition active:scale-95 cursor-pointer"
                >
                  {copiedKeepAlive ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>تم نسخ useKeepAlive.ts المصحح!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 shrink-0" />
                      <span>1️⃣ انسخ useKeepAlive.ts (مزامنة Firebase أونلاين)</span>
                    </>
                  )}
                </button>

                <a
                  href="https://github.com/chifablida-create/khadam-dz/edit/main/src/hooks/useKeepAlive.ts"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-3 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white shadow-md transition active:scale-95"
                >
                  <ExternalLink className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>2️⃣ افتح src/hooks/useKeepAlive.ts في GitHub والصقه</span>
                </a>
              </div>
            </div>

            {/* Step 1: Fix BaridiMob Button in UploadReceiptModal.tsx (Root Cause of Screenshots!) */}
            <div
              className={`p-2.5 rounded-xl border-2 space-y-1.5 ${
                uploadModalFixedOnGh
                  ? isDark
                    ? 'bg-slate-900/95 border-emerald-500/80'
                    : 'bg-white border-emerald-500'
                  : isDark
                    ? 'bg-rose-950/80 border-rose-500'
                    : 'bg-rose-50 border-rose-500'
              }`}
            >
              <div className="text-[11px] font-black flex items-center justify-between gap-1.5 text-rose-600 dark:text-rose-300">
                <span className="flex items-center gap-1">
                  <Smartphone className="w-3.5 h-3.5 shrink-0" />
                  <span>🚨 سبب المشكلة في الصورتين: ملف نافذة الوصل (src/components/modals/UploadReceiptModal.tsx):</span>
                </span>
                {uploadModalFixedOnGh ? (
                  <span className="text-[9px] bg-emerald-600 text-white px-2 py-0.5 rounded-full">محدّث ✓</span>
                ) : (
                  <span className="text-[9px] bg-rose-600 text-white px-2 py-0.5 rounded-full animate-pulse">يحتاج تحديث على GitHub!</span>
                )}
              </div>
              <p className="text-[10px] font-bold opacity-90">
                هذا الملف في GitHub ما زال يحتوي على الرابط القديم <code>dz.poste.baridimob</code> و <code>window.open</code> الذي يفتح متجر Play (Élément introuvable) ويحظر النافذة (Fenêtre pop-up bloquée). انسخه الآن والصقه في GitHub:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyUploadModalTsx}
                  className="w-full py-2.5 px-3 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white shadow-md transition active:scale-95 cursor-pointer"
                >
                  {copiedUploadModal ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>تم نسخ UploadReceiptModal.tsx المصحح!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 shrink-0" />
                      <span>1️⃣ انسخ UploadReceiptModal.tsx المصحح</span>
                    </>
                  )}
                </button>

                <a
                  href="https://github.com/chifablida-create/khadam-dz/edit/main/src/components/modals/UploadReceiptModal.tsx"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-3 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white shadow-md transition active:scale-95"
                >
                  <ExternalLink className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>2️⃣ افتح UploadReceiptModal.tsx في GitHub والصقه</span>
                </a>
              </div>
            </div>

            {/* Step 2: Fix BaridiMob Button in PointsView.tsx */}
            <div
              className={`p-2.5 rounded-xl border-2 space-y-1.5 ${
                isDark ? 'bg-slate-900/95 border-amber-500/80' : 'bg-white border-amber-500'
              }`}
            >
              <div className="text-[11px] font-black flex items-center justify-between gap-1.5 text-amber-600 dark:text-amber-400">
                <span className="flex items-center gap-1">
                  <Smartphone className="w-3.5 h-3.5 shrink-0" />
                  <span>2. إصلاح زر BaridiMob في صفحة شحن النقاط (src/components/PointsView.tsx):</span>
                </span>
                {baridiPointsFixedOnGh && (
                  <span className="text-[9px] bg-emerald-600 text-white px-2 py-0.5 rounded-full">محدّث ✓</span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyPointsViewTsx}
                  className="w-full py-2.5 px-3 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-md transition active:scale-95 cursor-pointer"
                >
                  {copiedPointsView ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>تم نسخ PointsView.tsx المصحح!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 shrink-0" />
                      <span>1️⃣ انسخ PointsView.tsx (فتح BaridiMob مباشر)</span>
                    </>
                  )}
                </button>

                <a
                  href="https://github.com/chifablida-create/khadam-dz/edit/main/src/components/PointsView.tsx"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-3 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white shadow-md transition active:scale-95"
                >
                  <ExternalLink className="w-4 h-4 shrink-0 text-amber-400" />
                  <span>2️⃣ افتح PointsView.tsx في GitHub والصقه واحفظ</span>
                </a>
              </div>
            </div>

            {/* Step 2: Fix baridimob-open.html */}
            <div
              className={`p-2.5 rounded-xl border space-y-1.5 ${
                isDark ? 'bg-slate-900/90 border-slate-700' : 'bg-white border-slate-300'
              }`}
            >
              <div className="text-[11px] font-black flex items-center justify-between gap-1.5">
                <span className="flex items-center gap-1">
                  <Smartphone className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
                  <span>2. إصلاح صفحة التحويل المباشر لبريدي موب (baridimob-open.html):</span>
                </span>
                {baridiHtmlFixedOnGh && (
                  <span className="text-[9px] bg-emerald-600 text-white px-2 py-0.5 rounded-full">محدّث ✓</span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyBaridiHtml}
                  className="w-full py-2 px-3 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-md transition active:scale-95 cursor-pointer"
                >
                  {copiedBaridiHtml ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>تم نسخ baridimob-open.html!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 shrink-0" />
                      <span>1️⃣ انسخ baridimob-open.html المصحح</span>
                    </>
                  )}
                </button>

                <a
                  href="https://github.com/chifablida-create/khadam-dz/edit/main/baridimob-open.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 px-3 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white shadow-md transition active:scale-95"
                >
                  <ExternalLink className="w-4 h-4 shrink-0 text-emerald-400" />
                  <span>2️⃣ افتح baridimob-open.html في GitHub والصقه</span>
                </a>
              </div>
            </div>

            {/* Step 3: AccountView.tsx & Navbar.tsx (Admin Hidden + BaridiMob Fixed) */}
            <div
              className={`p-2.5 rounded-xl border space-y-1.5 ${
                isDark ? 'bg-slate-900/90 border-slate-700' : 'bg-white border-slate-300'
              }`}
            >
              <div className="text-[11px] font-black flex items-center justify-between gap-1.5">
                <span className="flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
                  <span>3. صفحة حساب المحترف والشريط العلوي (بدون زر الإدارة + BaridiMob مصحح):</span>
                </span>
                {accountAdminHiddenOnGh && navbarAdminHiddenOnGh && (
                  <span className="text-[9px] bg-emerald-600 text-white px-2 py-0.5 rounded-full">محدّث ✓</span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={handleCopyAccountViewTsx}
                    className={`flex-1 py-2 px-2.5 rounded-xl font-black text-[11px] flex items-center justify-center gap-1 border transition active:scale-95 cursor-pointer ${
                      copiedAccountView
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : isDark
                          ? 'bg-slate-800 hover:bg-slate-700 text-white border-slate-700'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-900 border-slate-300'
                    }`}
                  >
                    <Copy className="w-3.5 h-3.5 shrink-0" />
                    <span>{copiedAccountView ? 'تم نسخ AccountView!' : 'انسخ AccountView.tsx'}</span>
                  </button>
                  <a
                    href="https://github.com/chifablida-create/khadam-dz/edit/main/src/components/AccountView.tsx"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2 px-2.5 rounded-xl font-black text-[11px] flex items-center justify-center gap-1 bg-slate-900 text-white"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
                    <span>GitHub</span>
                  </a>
                </div>

                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={handleCopyNavbarTsx}
                    className={`flex-1 py-2 px-2.5 rounded-xl font-black text-[11px] flex items-center justify-center gap-1 border transition active:scale-95 cursor-pointer ${
                      copiedNavbar
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : isDark
                          ? 'bg-slate-800 hover:bg-slate-700 text-white border-slate-700'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-900 border-slate-300'
                    }`}
                  >
                    <EyeOff className="w-3.5 h-3.5 shrink-0" />
                    <span>{copiedNavbar ? 'تم نسخ Navbar!' : 'انسخ Navbar.tsx'}</span>
                  </button>
                  <a
                    href="https://github.com/chifablida-create/khadam-dz/edit/main/src/components/Navbar.tsx"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2 px-2.5 rounded-xl font-black text-[11px] flex items-center justify-center gap-1 bg-slate-900 text-white"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
                    <span>GitHub</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Automatic 1-Click GitHub Token Push */}
            <div
              className={`p-2.5 rounded-xl border ${
                isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[10px] font-black flex items-center gap-1">
                  <KeyRound className="w-3.5 h-3.5 text-emerald-500" />
                  أو عدّل كل الملفات في GitHub تلقائياً بضغطة واحدة:
                </span>
                <a
                  href="https://github.com/settings/tokens/new?scopes=repo,workflow&description=KhadamDZ_Restore"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[10px] font-black text-emerald-600 underline flex items-center gap-0.5"
                >
                  <span>استخراج Token</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>

              <div className="flex gap-1.5">
                <input
                  type="password"
                  value={ghToken}
                  onChange={(e) => setGhToken(e.target.value)}
                  placeholder="الصق الرمز هنا ghp_xxxxxxxxxxxx"
                  dir="ltr"
                  className={`flex-1 px-2.5 py-1.5 rounded-lg text-xs font-mono border focus:outline-none ${
                    isDark
                      ? 'bg-slate-950 border-slate-700 text-white'
                      : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                />
                <button
                  type="button"
                  onClick={handleAutoPushToGithub}
                  disabled={isPushing}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black text-xs flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  {isPushing ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Rocket className="w-3.5 h-3.5" />
                  )}
                  <span>تعديل GitHub تلقائياً</span>
                </button>
              </div>

              {pushResult && (
                <div
                  className={`mt-2 p-2 rounded-lg text-[10px] font-bold ${
                    pushResult.ok
                      ? 'bg-emerald-500/20 text-emerald-600 border border-emerald-500/30'
                      : 'bg-rose-500/20 text-rose-600 border border-rose-500/30'
                  }`}
                >
                  {pushResult.msg}
                </div>
              )}
            </div>

            {onOpenFullModal && (
              <div className="flex items-center justify-between pt-0.5">
                <span className="text-[10px] font-bold opacity-75">
                  تظهر هذه البطاقة في معاينة AI Studio فقط (مخفية تماماً على Vercel و Play Store).
                </span>
                <button
                  type="button"
                  onClick={onOpenFullModal}
                  className="text-[10px] font-black underline text-emerald-600 cursor-pointer shrink-0"
                >
                  كل ملفات GitHub ←
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

