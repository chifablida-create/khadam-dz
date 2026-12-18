import React, { useState, useEffect } from 'react';
import {
  MessageCircle,
  Star,
  Phone,
  MapPin,
  Sparkles,
  LogOut,
  Edit3,
  ShieldCheck,
  Bell,
  Target,
  AlertTriangle,
  Bot,
  UploadCloud,
  Smartphone,
  Copy,
  Check,
  Trash2,
  Award,
  Trophy,
  Medal,
  CheckCircle2,
  Lock,
  Clock,
  Camera,
  Image as ImageIcon,
  RefreshCw,
  ZoomIn,
  X,
  Wrench,
  User,
  Plus
} from 'lucide-react';
import { CraftsmanUser, CraftsmanWorkPhoto, RatingItem, RequestItem } from '../types';
import { CRAFTS_LIST, WILAYAS_DZ, RECHARGE_PACKAGES, formatRelativeTime } from '../data/constants';
import { getCraftsmanReviewsList } from './modals/CraftsmanProfileModal';
import { uploadKhadamImage, resolveSafeImageSrc, containsPhoneOrContactInfo } from '../utils/imageCompressor';
import { RealAvatar } from './RealAvatar';
import { getRealCraftsmanAvatar, getRealCustomerAvatar } from '../utils/avatarResolver';
import { useLanguage, translateCraft, translateWilaya } from '../utils/i18n';

function copyRipSynchronously(ripText: string): boolean {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(ripText).catch(() => {});
    }
    const textArea = document.createElement('textarea');
    textArea.value = ripText;
    textArea.setAttribute('readonly', '');
    textArea.style.position = 'fixed';
    textArea.style.top = '-9999px';
    textArea.style.left = '-9999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    textArea.setSelectionRange(0, ripText.length);
    const copied = document.execCommand('copy');
    document.body.removeChild(textArea);
    return copied;
  } catch {
    return false;
  }
}

function getBaridiMobDirectHref(rip = '00799999000122089353'): string {
  const cleanRip = rip.replace(/\s+/g, '');
  return `./baridimob-open.html?rip=${encodeURIComponent(cleanRip)}`;
}

interface CraftsmanBadgeTier {
  id: 'gold' | 'silver' | 'bronze' | 'starter';
  label: string;
  shortLabel: string;
  emoji: string;
  description: string;
  perk: string;
  pillClass: string;
  cardBorderClass: string;
  progressPercent: number;
  nextGoalText: string;
}

function getCraftsmanRatingTier(rating: number): CraftsmanBadgeTier {
  const safeRating = typeof rating === 'number' && !Number.isNaN(rating) ? rating : 4.8;
  const progressPercent = Math.min(100, Math.max(20, Math.round((safeRating / 5) * 100)));

  if (safeRating > 4.8) {
    return {
      id: 'gold',
      label: 'وسام الحرفي الذهبي',
      shortLabel: 'حرفي ذهبي',
      emoji: '🥇',
      description: 'أعلى رتبة جودة في المنصة (التقييم أكبر من 4.8 ★)',
      perk: 'أولوية قصوى في الظهور للزبائن وعلامة ثقة ذهبية في ملفك المهني',
      pillClass:
        'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-black border border-amber-200 shadow-sm',
      cardBorderClass: 'border-amber-400/70',
      progressPercent: 100,
      nextGoalText: 'أنت في القمة! حافظ على تقييم أكبر من 4.8 ★ للاحتفاظ بالوسام الذهبي'
    };
  }

  if (safeRating >= 4.5) {
    const needed = Math.max(0.1, Number((4.85 - safeRating).toFixed(2)));
    return {
      id: 'silver',
      label: 'وسام الحرفي الفضي',
      shortLabel: 'حرفي فضي',
      emoji: '🥈',
      description: 'حرفي متميز ذو تقييم عالٍ (بين 4.5 و 4.8 ★)',
      perk: 'موثوقية عالية لدى الزبائن وترشيح مستمر للطلبات في ولايتك',
      pillClass:
        'bg-gradient-to-r from-slate-200 via-gray-100 to-slate-300 text-slate-900 border border-slate-300 shadow-xs',
      cardBorderClass: 'border-slate-400/60',
      progressPercent,
      nextGoalText: `باقي +${needed} نقطة تقييم للوصول إلى وسام «حرفي ذهبي» (> 4.8 ★)`
    };
  }

  if (safeRating >= 4.0) {
    const needed = Math.max(0.1, Number((4.5 - safeRating).toFixed(2)));
    return {
      id: 'bronze',
      label: 'وسام الحرفي البرونزي',
      shortLabel: 'حرفي برونزي',
      emoji: '🥉',
      description: 'حرفي معتمد بتقييم جيد (4.0 ★ فما فوق)',
      perk: 'شارة اعتماد رسمية تزيد من فرص اختيارك من طرف الزبائن',
      pillClass:
        'bg-gradient-to-r from-amber-700 to-orange-600 text-white border border-amber-500/50 shadow-xs',
      cardBorderClass: 'border-orange-500/50',
      progressPercent,
      nextGoalText: `باقي +${needed} نقطة تقييم للترقية إلى «حرفي فضي» (4.5 ★)`
    };
  }

  return {
    id: 'starter',
    label: 'حرفي صاعد',
    shortLabel: 'حرفي صاعد',
    emoji: '🛠️',
    description: 'حساب حرفي نشط في مرحلة بناء التقييمات',
    perk: 'أنجز الطلبات بدقة وفي الموعد لرفع تقييمك والحصول على الأوسمة',
    pillClass: 'bg-emerald-700 text-white border border-emerald-500/40',
    cardBorderClass: 'border-emerald-500/40',
    progressPercent,
    nextGoalText: 'ارفع تقييمك إلى 4.0 ★ لفتح أول وسام جودة برونزي'
  };
}

interface AccountViewProps {
  currentUser: CraftsmanUser | null;
  onRegisterCraftsman: (user: CraftsmanUser) => Promise<boolean> | boolean | void;
  onLogout: () => void;
  points: number;
  revealedCount: number;
  onOpenAdminChat: () => void;
  onOpenAdminDashboard?: () => void;
  onOpenUploadReceipt?: (pkg?: { amount: number; pts: number }) => void;
  officialRip?: string;
  officialHolder?: string;
  officialCcp?: string;
  officialCle?: string;
  userMode: 'craftsman' | 'customer';
  setUserMode: (mode: 'craftsman' | 'customer') => void;
  onOpenPlayStore?: () => void;
  onOpenNotifications?: () => void;
  onOpenPromoModal?: () => void;
  onTriggerSimulatedMatch?: () => void;
  ratings?: RatingItem[];
  requests?: RequestItem[];
  onRateCraftsman?: (craftsman: CraftsmanUser) => void;
  onUpdatePortfolio?: (
    craftsmanId: string,
    slotIndex: 1 | 2 | 3,
    action: 'save' | 'replace' | 'delete',
    payload?: { imageUrl?: string; mediaUrl?: string; caption?: string }
  ) => Promise<boolean> | boolean;
  onOpenCreateRequest?: () => void;
  myCustomerRequestIds?: string[];
  customerAvatar?: { avatarUrl: string; avatarMediaUrl?: string } | null;
  onUpdateCustomerAvatar?: (
    payload: { avatarUrl: string; avatarMediaUrl?: string } | null
  ) => Promise<boolean> | boolean;
  onUpdateRequestPhoto?: (
    requestId: string,
    action: 'save' | 'delete',
    payload?: { photoUrl?: string; photoMediaUrl?: string }
  ) => Promise<boolean> | boolean;
  isDark: boolean;
}

export const AccountView: React.FC<AccountViewProps> = ({
  currentUser,
  onRegisterCraftsman,
  onLogout,
  points,
  revealedCount,
  onOpenAdminChat,
  onOpenUploadReceipt,
  officialRip = '00799999000122089353',
  officialHolder = 'KHADAM DZ PLATFORM',
  officialCcp = '1220893',
  officialCle = '53',
  userMode,
  setUserMode,
  onOpenNotifications,
  ratings = [],
  requests = [],
  onRateCraftsman,
  onUpdatePortfolio,
  onOpenCreateRequest,
  myCustomerRequestIds = [],
  customerAvatar = null,
  onUpdateCustomerAvatar,
  onUpdateRequestPhoto,
  isDark
}) => {
  const { lang, tr } = useLanguage();
  const SINGLE_CRAFTSMAN_STORAGE_KEY = 'kdz_bound_single_craftsman_v1';
  const [boundRevision, setBoundRevision] = useState(0);

  const normalizeDzPhone = (raw: string): string => {
    let digits = (raw || '')
      .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
      .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
      .replace(/\D/g, '')
      .replace(/^(?:00)?2130?/, '0');
    if (/^[567]\d{8}$/.test(digits)) {
      digits = `0${digits}`;
    }
    return digits.trim();
  };

  const getBoundSingleCraftsman = (): CraftsmanUser | null => {
    try {
      const raw = localStorage.getItem(SINGLE_CRAFTSMAN_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.phone && parsed.id && parsed.id !== 'cp1') {
          return parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
    if (
      currentUser &&
      currentUser.id !== 'cp1' &&
      currentUser.name !== 'أحمد - سباك محترف' &&
      currentUser.name !== 'أحمد - بلومبي محترف'
    ) {
      return currentUser;
    }
    return null;
  };

  const boundSingleAccount = getBoundSingleCraftsman();

  const [name, setName] = useState(() => boundSingleAccount?.name || '');
  const [craft, setCraft] = useState(() =>
    !boundSingleAccount?.craft || boundSingleAccount.craft === 'سباك'
      ? 'بلومبي'
      : boundSingleAccount.craft
  );
  const [wilaya, setWilaya] = useState(() => boundSingleAccount?.wilaya || '16 الجزائر');
  const [phone, setPhone] = useState(() => boundSingleAccount?.phone || '');
  const [experience, setExperience] = useState(() => boundSingleAccount?.experience || '3 سنوات');
  const [bio, setBio] = useState(() => boundSingleAccount?.bio || '');
  const [isEditing, setIsEditing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedRip, setCopiedRip] = useState(false);
  const [copiedCcp, setCopiedCcp] = useState(false);
  const [showPointsRequest, setShowPointsRequest] = useState(false);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);
  const [slotCaptions, setSlotCaptions] = useState<Record<1 | 2 | 3, string>>({
    1: '',
    2: '',
    3: ''
  });
  const [uploadingSlot, setUploadingSlot] = useState<1 | 2 | 3 | null>(null);
  const [confirmDeleteSlot, setConfirmDeleteSlot] = useState<1 | 2 | 3 | null>(null);
  const [portfolioError, setPortfolioError] = useState<string | null>(null);
  const [customerPhotoBusyId, setCustomerPhotoBusyId] = useState<string | null>(null);
  const [customerPhotoError, setCustomerPhotoError] = useState<string | null>(null);
  const [lightboxItem, setLightboxItem] = useState<{ src: string; caption?: string } | null>(null);

  useEffect(() => {
    if (currentUser && !isEditing) {
      setName(currentUser.name || '');
      setCraft(!currentUser.craft || currentUser.craft === 'سباك' ? 'بلومبي' : currentUser.craft);
      setWilaya(currentUser.wilaya || '16 الجزائر');
      setPhone(currentUser.phone || '');
      setExperience(currentUser.experience || '3 سنوات');
      setBio(currentUser.bio || '');
    }
  }, [currentUser, isEditing]);

  useEffect(() => {
    const photos = Array.isArray(currentUser?.workPhotos) ? currentUser!.workPhotos! : [];
    const s1 = photos.find((p) => p.slotIndex === 1);
    const s2 = photos.find((p) => p.slotIndex === 2);
    const s3 = photos.find((p) => p.slotIndex === 3);
    setSlotCaptions({
      1: s1?.caption || '',
      2: s2?.caption || '',
      3: s3?.caption || ''
    });
  }, [currentUser?.id, currentUser?.portfolioUpdatedAt, currentUser?.workPhotos]);

  const handlePortfolioFilePick = async (
    slotIndex: 1 | 2 | 3,
    mode: 'save' | 'replace',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !currentUser || !onUpdatePortfolio) return;
    setPortfolioError(null);
    if (containsPhoneOrContactInfo(slotCaptions[slotIndex])) {
      setPortfolioError(
        tr(
          '⛔ مرفوض: يمنع كتابة رقم هاتف في تعليق الصورة!',
          '⛔ Refusé : il est interdit d’écrire un numéro de téléphone dans la légende.'
        )
      );
      return;
    }
    setUploadingSlot(slotIndex);
    try {
      const uploaded = await uploadKhadamImage(file);
      const savedOk = await onUpdatePortfolio(currentUser.id, slotIndex, mode, {
        imageUrl: uploaded.dataUrl,
        mediaUrl: uploaded.mediaUrl,
        caption: slotCaptions[slotIndex] || ''
      });
      if (savedOk === false) {
        setPortfolioError(
          tr(
            '⛔ لم يتم قبول الصورة: تأكد من خلو الصورة والتعليق من أي رقم هاتف.',
            '⛔ Image refusée : assurez-vous qu’aucun numéro de téléphone n’apparaît sur la photo.'
          )
        );
      } else {
        setConfirmDeleteSlot(null);
      }
    } catch (err: any) {
      setPortfolioError(err?.message || tr('تعذر تجهيز الصورة، يرجى المحاولة بصورة أخرى.', 'Impossible de traiter l’image.'));
    } finally {
      setUploadingSlot(null);
    }
  };

  const clearBoundDeviceAccount = () => {
    try {
      localStorage.removeItem(SINGLE_CRAFTSMAN_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    setName('');
    setPhone('');
    setBio('');
    setCraft('بلومبي');
    setWilaya('16 الجزائر');
    setExperience('3 سنوات');
    setFormError(null);
    setBoundRevision((r) => r + 1);
  };

  const activeCcp = officialCcp === '0012208935' ? '1220893' : officialCcp || '1220893';
  const activeCle = officialCle || '53';

  const myProfileReviews = currentUser
    ? getCraftsmanReviewsList(currentUser, ratings, requests)
    : [];
  const ratingValue =
    currentUser && myProfileReviews.length > 0
      ? Number(
          (
            (currentUser.baseAvg * Math.max(1, (currentUser.baseCount || 1) - myProfileReviews.length) +
              myProfileReviews.reduce((acc, r) => acc + r.stars, 0)) /
            Math.max(1, currentUser.baseCount || 1, myProfileReviews.length)
          ).toFixed(1)
        )
      : currentUser?.baseAvg ?? 4.9;
  const ratingTier = getCraftsmanRatingTier(ratingValue);
  const hasCleanRecord = (currentUser?.complaints ?? 0) === 0;
  const isGoldUnlocked = ratingValue > 4.8;
  const isSilverUnlocked = ratingValue >= 4.5;
  const isActiveCraftsman = revealedCount >= 1 || (currentUser?.baseCount ?? 0) >= 3;

  const handleCopyRip = () => {
    copyRipSynchronously(officialRip);
    setCopiedRip(true);
    setTimeout(() => setCopiedRip(false), 2500);
  };

  const handleCopyCcp = () => {
    copyRipSynchronously(`${activeCcp} Clé ${activeCle}`);
    setCopiedCcp(true);
    setTimeout(() => setCopiedCcp(false), 2500);
  };

  const getBaridiMobHref = () => {
    return getBaridiMobDirectHref(officialRip);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const cleanDigits = normalizeDzPhone(phone);
    if (!name.trim() || !phone.trim()) {
      setFormError('يرجى كتابة الاسم ورقم الهاتف على الأقل');
      return;
    }

    if (cleanDigits.length < 9 || cleanDigits.length > 10) {
      setFormError('يرجى إدخال رقم هاتف جزائري صحيح (10 أرقام، مثل: 0550123456)');
      return;
    }

    // Enforce ONE single account per craftsman device unless user explicitly cleared/switched
    const existingBound = getBoundSingleCraftsman();
    if (existingBound) {
      const boundDigits = normalizeDzPhone(existingBound.phone);
      if (boundDigits.length >= 8 && cleanDigits !== boundDigits) {
        setFormError(
          `⚠️ لا يمكن التسجيل بأكثر من حساب واحد برقم مختلف على نفس الجلسة! يمكنك الضغط على "التسجيل بحساب أو رقم آخر" أدناه أو الدخول لحسابك (${existingBound.phone}).`
        );
        return;
      }
    }

    setFormError(null);
    setIsSubmitting(true);

    try {
      const uniqueCraftsmanId =
        existingBound && existingBound.id && existingBound.id !== 'cp1'
          ? existingBound.id
          : `cr_${cleanDigits}`;

      const newUser: CraftsmanUser = {
        id: uniqueCraftsmanId,
        name: name.trim(),
        craft: craft === 'سباك' ? 'بلومبي' : craft,
        wilaya,
        phone: existingBound?.phone ? normalizeDzPhone(existingBound.phone) || existingBound.phone : cleanDigits,
        experience,
        bio: bio.trim() || 'حرفي معتمد في منصة خدّام ديزاد',
        baseAvg: currentUser?.baseAvg || existingBound?.baseAvg || 5.0,
        baseCount: currentUser?.baseCount || existingBound?.baseCount || 1,
        complaints: currentUser?.complaints || existingBound?.complaints || 0
      };

      try {
        localStorage.setItem(SINGLE_CRAFTSMAN_STORAGE_KEY, JSON.stringify(newUser));
      } catch {
        // ignore storage errors
      }

      const savedOk = await onRegisterCraftsman(newUser);
      if (savedOk !== false) {
        setIsEditing(false);
        setBoundRevision((r) => r + 1);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const startEdit = () => {
    if (currentUser) {
      setName(currentUser.name);
      setCraft(currentUser.craft);
      setWilaya(currentUser.wilaya || '16 الجزائر');
      setPhone(currentUser.phone);
      setExperience(currentUser.experience || '3 سنوات');
      setBio(currentUser.bio || '');
      setIsEditing(true);
    }
  };

  const myCustomerRequests = requests.filter((r) => myCustomerRequestIds.includes(r.id));

  return (
    <div className={`w-full max-w-full overflow-x-hidden p-3 space-y-4 pb-12 ${isDark ? 'text-white' : 'text-black'}`}>
      {/* Accessible Mode Switcher for BOTH Customers and Craftsmen */}
      <div
        className={`p-1.5 rounded-2xl border grid grid-cols-2 gap-1.5 ${
          isDark ? 'bg-[#121624] border-gray-800' : 'bg-slate-100 border-slate-200'
        }`}
      >
        <button
          type="button"
          onClick={() => setUserMode('craftsman')}
          className={`py-2 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition cursor-pointer ${
            userMode === 'craftsman'
              ? 'bg-emerald-600 text-white shadow-xs'
              : isDark
              ? 'text-gray-300 hover:bg-gray-800'
              : 'text-slate-700 hover:bg-white'
          }`}
        >
          <Wrench className="w-3.5 h-3.5 shrink-0" />
          <span>{tr('حساب الحرفي', 'Espace Artisan')}</span>
        </button>

        <button
          type="button"
          onClick={() => setUserMode('customer')}
          className={`py-2 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition cursor-pointer ${
            userMode === 'customer'
              ? 'bg-sky-600 text-white shadow-xs'
              : isDark
              ? 'text-gray-300 hover:bg-gray-800'
              : 'text-slate-700 hover:bg-white'
          }`}
        >
          <User className="w-3.5 h-3.5 shrink-0" />
          <span>{tr('حساب الزبون', 'Espace Client')}</span>
        </button>
      </div>

      {formError && (
        <div className="p-3 rounded-xl bg-red-600 text-white text-xs font-black">
          {formError}
        </div>
      )}

      {userMode === 'customer' ? (
        <div className="space-y-4">
          {/* Customer Profile & Optional Photo Card */}
          <div
            className={`rounded-3xl border p-5 shadow-sm space-y-4 ${
              isDark ? 'bg-[#151928] border-gray-800 text-white' : 'bg-white border-gray-300 text-black'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <RealAvatar
                src={getRealCustomerAvatar(customerAvatar?.avatarUrl, customerAvatar?.avatarMediaUrl)}
                alt={tr('زبون خدّام DZ', 'Client Khadam DZ')}
                fallbackType="customer"
                className="w-16 h-16 rounded-2xl object-cover ring-2 ring-sky-500/45 shadow-sm shrink-0"
              />
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-black">
                  {tr('مساحة الزبون والصور الاختيارية', 'Espace Client & Photos optionnelles')}
                </h2>
                <p className={`text-xs font-bold mt-0.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  {tr(
                    'يمكنك كزبون إضافة أو تغيير صورتك أو صور طلباتك بحرية (إختيارية وبدون أي نقاط).',
                    'Ajoutez ou modifiez librement votre photo ou les photos de vos demandes (optionnel et gratuit).'
                  )}
                </p>
              </div>
            </div>

            {customerPhotoError && (
              <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-600 dark:text-rose-300 text-xs font-black">
                {customerPhotoError}
              </div>
            )}

            <div className="flex items-center gap-2 flex-wrap">
              {onUpdateCustomerAvatar && (
                <label
                  className={`flex-1 py-2.5 px-3 rounded-xl border text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition ${
                    isDark
                      ? 'bg-sky-950/60 border-sky-700 text-sky-300 hover:bg-sky-900/60'
                      : 'bg-sky-50 border-sky-300 text-sky-800 hover:bg-sky-100'
                  }`}
                >
                  <Camera className="w-4 h-4 shrink-0" />
                  <span>
                    {customerPhotoBusyId === 'avatar'
                      ? tr('جارٍ تجهيز الصورة...', 'Traitement...')
                      : customerAvatar?.avatarUrl
                      ? tr('تغيير صورتي (إختياري)', 'Changer ma photo (optionnel)')
                      : tr('رفع صورتي الشخصية (إختياري للزبون)', 'Ajouter ma photo (optionnel)')}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={customerPhotoBusyId === 'avatar'}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      setCustomerPhotoError(null);
                      setCustomerPhotoBusyId('avatar');
                      try {
                        const uploaded = await uploadKhadamImage(file);
                        await onUpdateCustomerAvatar({
                          avatarUrl: uploaded.dataUrl,
                          avatarMediaUrl: uploaded.mediaUrl
                        });
                      } catch (err: any) {
                        setCustomerPhotoError(
                          err?.message || tr('تعذر رفع الصورة', 'Erreur lors du chargement')
                        );
                      } finally {
                        setCustomerPhotoBusyId(null);
                      }
                    }}
                    className="hidden"
                  />
                </label>
              )}

              {customerAvatar?.avatarUrl && onUpdateCustomerAvatar && (
                <button
                  type="button"
                  onClick={() => onUpdateCustomerAvatar(null)}
                  className="py-2.5 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{tr('إزالة', 'Supprimer')}</span>
                </button>
              )}
            </div>

            {onOpenCreateRequest && (
              <button
                type="button"
                onClick={onOpenCreateRequest}
                className="w-full h-11 rounded-xl bg-gradient-to-r from-sky-600 to-emerald-600 text-white font-black text-xs shadow-md hover:opacity-95 transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>{tr('نشر طلب جديد (مع صورة إختيارية)', 'Publier une demande (photo optionnelle)')}</span>
              </button>
            )}
          </div>

          {/* Customer's Own Requests & Editable Optional Photos */}
          <div
            className={`rounded-3xl border p-4 shadow-xs space-y-3 ${
              isDark ? 'bg-[#151928] border-gray-800 text-white' : 'bg-white border-gray-300 text-black'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs sm:text-sm font-black flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-sky-500" />
                <span>{tr(`صور وطلبات حسابي (${myCustomerRequests.length})`, `Mes demandes & photos (${myCustomerRequests.length})`)}</span>
              </h3>
            </div>

            {myCustomerRequests.length === 0 ? (
              <div className={`p-4 rounded-2xl border text-center text-xs font-bold ${isDark ? 'bg-gray-900/60 border-gray-800 text-gray-300' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                {tr(
                  'لم تنشر أي طلب بعد من هذا الجهاز. يمكنك نشر طلب وإرفاق صورة إختيارية أو تعديلها في أي وقت.',
                  'Aucune demande publiée depuis cet appareil. Publiez une demande avec photo optionnelle.'
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {myCustomerRequests.map((req) => {
                  const reqPhotoSrc = resolveSafeImageSrc(req.photoUrl, req.photoMediaUrl);
                  const isBusy = customerPhotoBusyId === req.id;
                  return (
                    <div
                      key={req.id}
                      className={`p-3 rounded-2xl border space-y-2 ${
                        isDark ? 'bg-gray-900/75 border-gray-800' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-black truncate">{req.title}</div>
                          <div className={`text-[10px] font-bold ${isDark ? 'text-gray-400' : 'text-slate-600'}`}>
                            {translateCraft(req.craft, lang)} · {translateWilaya(req.wilaya, lang)}
                          </div>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-600 dark:text-sky-300 shrink-0">
                          {reqPhotoSrc ? tr('بصورة ✓', 'Avec photo ✓') : tr('بدون صورة', 'Sans photo')}
                        </span>
                      </div>

                      {reqPhotoSrc && (
                        <div className="relative rounded-xl overflow-hidden border border-slate-300 dark:border-gray-700 bg-black/10">
                          <img
                            src={reqPhotoSrc}
                            alt={req.title}
                            onClick={() => setLightboxItem({ src: reqPhotoSrc, caption: req.title })}
                            className="w-full h-40 object-cover cursor-pointer"
                          />
                        </div>
                      )}

                      {onUpdateRequestPhoto && (
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <label
                            className={`h-8 px-3 rounded-xl border text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer ${
                              isDark
                                ? 'bg-sky-950/60 border-sky-700 text-sky-300 hover:bg-sky-900/60'
                                : 'bg-white border-sky-300 text-sky-800 hover:bg-sky-50'
                            }`}
                          >
                            <Camera className="w-3.5 h-3.5" />
                            <span>
                              {isBusy
                                ? tr('جارٍ الحفظ...', 'Enregistrement...')
                                : reqPhotoSrc
                                ? tr('تغيير صورة الطلب', 'Changer la photo')
                                : tr('إضافة صورة إختيارية للطلب', 'Ajouter une photo (optionnel)')}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              disabled={isBusy}
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                e.target.value = '';
                                if (!file) return;
                                setCustomerPhotoError(null);
                                setCustomerPhotoBusyId(req.id);
                                try {
                                  const up = await uploadKhadamImage(file);
                                  await onUpdateRequestPhoto(req.id, 'save', {
                                    photoUrl: up.dataUrl,
                                    photoMediaUrl: up.mediaUrl
                                  });
                                } catch (err: any) {
                                  setCustomerPhotoError(err?.message || tr('تعذر رفع الصورة', 'Erreur image'));
                                } finally {
                                  setCustomerPhotoBusyId(null);
                                }
                              }}
                              className="hidden"
                            />
                          </label>

                          {reqPhotoSrc && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => onUpdateRequestPhoto(req.id, 'delete')}
                              className="h-8 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>{tr('حذف الصورة', 'Supprimer')}</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : !currentUser || isEditing ? (
        <div
          className={`rounded-3xl border p-5 shadow-sm space-y-4 ${
            isDark
              ? 'bg-[#151928] border-gray-800 text-white'
              : 'bg-white border-gray-300 text-black shadow-xs'
          }`}
        >
          <div className="flex items-center gap-3">
            <RealAvatar
              src={getRealCraftsmanAvatar(craft)}
              alt={tr('حرفي', 'Artisan')}
              fallbackType="craftsman"
              className="w-12 h-12 rounded-2xl object-cover shadow-xs ring-2 ring-emerald-500/35 shrink-0"
            />
            <div>
              <h2 className={`text-base font-black ${isDark ? 'text-white' : 'text-black'}`}>
                {isEditing
                  ? tr('تعديل بيانات حسابك الوحيد', 'Modifier votre compte')
                  : boundSingleAccount
                  ? tr('الدخول إلى حسابك الوحيد المسجل', 'Accéder à votre compte')
                  : tr('تسجيل حساب الحرفي (حساب واحد فقط)', 'Inscription artisan (compte unique)')}
              </h2>
              <p className={`text-xs font-bold ${isDark ? 'text-gray-300' : 'text-gray-900'}`}>
                {isEditing
                  ? tr('تحديث معلومات ملفك المهني (لا يمكن فتح أكثر من حساب)', 'Mettre à jour votre profil professionnel')
                  : boundSingleAccount
                  ? tr('يُسمح لكل حرفي بحساب واحد فقط مرتبط برقم هاتفه', 'Un seul compte par numéro de téléphone')
                  : tr('املأ بياناتك لإنشاء حسابك الوحيد والحصول على 50 نقطة هدية لمرة واحدة', 'Créez votre compte et recevez 50 points offerts')}
              </p>
            </div>
          </div>

          {!currentUser && boundSingleAccount ? (
            <div
              key={`bound_${boundRevision}`}
              className={`rounded-2xl border p-3.5 space-y-2.5 ${
                isDark
                  ? 'bg-amber-950/50 border-amber-500/40 text-amber-100'
                  : 'bg-amber-50 border-amber-400 text-amber-950'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-black">
                <Lock className="w-4 h-4 text-amber-500 shrink-0" />
                <span>تم العثور على حساب حرفي مسجل مسبقاً على هذا الهاتف:</span>
              </div>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={async () => {
                  if (isSubmitting) return;
                  setIsSubmitting(true);
                  try {
                    await onRegisterCraftsman(boundSingleAccount);
                    setIsEditing(false);
                  } finally {
                    setIsSubmitting(false);
                  }
                }}
                className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-black shadow-sm transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {isSubmitting
                    ? 'جارٍ الدخول واسترجاع بياناتك...'
                    : `الدخول الفوري إلى حسابك المسجل (${boundSingleAccount.name} — ${boundSingleAccount.phone})`}
                </span>
              </button>
              <button
                type="button"
                onClick={clearBoundDeviceAccount}
                className={`w-full py-2 px-3 rounded-xl border text-[11px] font-black transition cursor-pointer ${
                  isDark
                    ? 'bg-gray-900/80 border-gray-700 text-gray-200 hover:bg-gray-800'
                    : 'bg-white border-amber-300 text-amber-900 hover:bg-amber-100/70'
                }`}
              >
                التسجيل بحساب أو رقم هاتف جديد (إلغاء ربط الحساب السابق)
              </button>
            </div>
          ) : !currentUser ? (
            <div
              className={`rounded-2xl border p-3 flex items-center gap-2.5 ${
                isDark
                  ? 'bg-emerald-950/60 border-emerald-500/40 text-white'
                  : 'bg-emerald-50 border-emerald-300 text-black'
              }`}
            >
              <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div className="text-xs font-bold leading-relaxed">
                <strong className="font-black text-emerald-700 dark:text-emerald-300">
                  حساب واحد لكل حرفي (هدية 50 نقطة لمرة واحدة):
                </strong>{' '}
                يُسمح لكل حرفي بالتسجيل بحساب واحد فقط مرتبط برقم هاتفه، ولا يمكن إنشاء حسابات متعددة.
              </div>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className={`block text-xs font-black mb-1 ${isDark ? 'text-white' : 'text-black'}`}>
                {tr('الاسم الكامل أو اسم الورشة *', 'Nom complet ou atelier *')}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={tr('مثال: يوسف السباك، ورشة النرجس للنجارة...', 'Ex: Youssef Plombier, Atelier...')}
                className={`w-full h-11 px-3.5 rounded-xl border text-xs font-bold outline-none transition ${
                  isDark
                    ? 'bg-gray-800 border-gray-700 text-white focus:border-emerald-500'
                    : 'bg-white border-gray-300 text-black focus:border-emerald-600 shadow-xs'
                }`}
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className={`block text-xs font-black mb-1 ${isDark ? 'text-white' : 'text-black'}`}>
                  {tr('الحرفة / المهنة *', 'Métier / Spécialité *')}
                </label>
                <select
                  value={craft}
                  onChange={(e) => setCraft(e.target.value)}
                  className={`w-full h-11 px-3 rounded-xl border text-xs font-black appearance-none outline-none ${
                    isDark
                      ? 'bg-gray-800 border-gray-700 text-white focus:border-emerald-500'
                      : 'bg-white border-gray-300 text-black focus:border-emerald-600 shadow-xs'
                  }`}
                >
                  {CRAFTS_LIST.map((c) => (
                    <option
                      key={c}
                      value={c}
                      className={isDark ? 'bg-gray-800 text-white' : 'bg-white text-black'}
                    >
                      {translateCraft(c, lang)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={`block text-xs font-black mb-1 ${isDark ? 'text-white' : 'text-black'}`}>
                  {tr('الولاية *', 'Wilaya *')}
                </label>
                <select
                  value={wilaya}
                  onChange={(e) => setWilaya(e.target.value)}
                  className={`w-full h-11 px-3 rounded-xl border text-xs font-black appearance-none outline-none ${
                    isDark
                      ? 'bg-gray-800 border-gray-700 text-white focus:border-emerald-500'
                      : 'bg-white border-gray-300 text-black focus:border-emerald-600 shadow-xs'
                  }`}
                >
                  {WILAYAS_DZ.map((w) => (
                    <option
                      key={w}
                      value={w}
                      className={isDark ? 'bg-gray-800 text-white' : 'bg-white text-black'}
                    >
                      {translateWilaya(w, lang)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className={`block text-xs font-black mb-1 ${isDark ? 'text-white' : 'text-black'}`}>
                  {tr('رقم الهاتف للتواصل', 'Téléphone')} {isEditing && boundSingleAccount ? tr('🔒 (ثابت لحسابك)', '🔒 (fixe)') : '*'}
                </label>
                <input
                  type="tel"
                  required
                  readOnly={Boolean(isEditing && boundSingleAccount)}
                  value={isEditing && boundSingleAccount ? boundSingleAccount.phone : phone}
                  onChange={(e) => {
                    if (!(isEditing && boundSingleAccount)) setPhone(e.target.value);
                  }}
                  placeholder="0550 12 34 56"
                  className={`w-full h-11 px-3.5 rounded-xl border text-xs font-mono font-black outline-none dir-ltr transition ${
                    isEditing && boundSingleAccount
                      ? isDark
                        ? 'bg-gray-900 border-amber-500/40 text-amber-300 cursor-not-allowed'
                        : 'bg-gray-100 border-amber-400 text-gray-800 cursor-not-allowed'
                      : isDark
                      ? 'bg-gray-800 border-gray-700 text-white focus:border-emerald-500'
                      : 'bg-white border-gray-300 text-black focus:border-emerald-600 shadow-xs'
                  }`}
                />
              </div>

              <div>
                <label className={`block text-xs font-black mb-1 ${isDark ? 'text-white' : 'text-black'}`}>
                  {tr('سنوات الخبرة', 'Expérience')}
                </label>
                <select
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                  className={`w-full h-11 px-3 rounded-xl border text-xs font-black appearance-none outline-none ${
                    isDark
                      ? 'bg-gray-800 border-gray-700 text-white focus:border-emerald-500'
                      : 'bg-white border-gray-300 text-black focus:border-emerald-600 shadow-xs'
                  }`}
                >
                  <option value="سنة واحدة" className={isDark ? 'bg-gray-800 text-white' : 'bg-white text-black'}>
                    {tr('سنة واحدة', '1 an')}
                  </option>
                  <option value="3 سنوات" className={isDark ? 'bg-gray-800 text-white' : 'bg-white text-black'}>
                    {tr('3 سنوات', '3 ans')}
                  </option>
                  <option value="5 سنوات" className={isDark ? 'bg-gray-800 text-white' : 'bg-white text-black'}>
                    {tr('5 سنوات', '5 ans')}
                  </option>
                  <option
                    value="10 سنوات فأكثر"
                    className={isDark ? 'bg-gray-800 text-white' : 'bg-white text-black'}
                  >
                    {tr('10 سنوات فأكثر', '10+ ans')}
                  </option>
                </select>
              </div>
            </div>

            <div>
              <label className={`block text-xs font-black mb-1 ${isDark ? 'text-white' : 'text-black'}`}>
                {tr('نبذة عن خدماتك وخبرتك', 'À propos de vos services')}
              </label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder={tr('أذكر تخصصك، المعدات التي تمتلكها، أوقات العمل...', 'Décrivez votre spécialité, équipement, horaires...')}
                className={`w-full p-3 rounded-xl border text-xs font-bold outline-none transition ${
                  isDark
                    ? 'bg-gray-800 border-gray-700 text-white focus:border-emerald-500'
                    : 'bg-white border-gray-300 text-black focus:border-emerald-600 shadow-xs'
                }`}
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 h-11 rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 disabled:opacity-60 text-white font-black text-xs shadow-md hover:from-emerald-700 hover:to-green-700 transition cursor-pointer"
              >
                {isSubmitting
                  ? tr('جارٍ التسجيل وحفظ البيانات...', 'Enregistrement en cours...')
                  : isEditing
                  ? tr('حفظ التعديلات', 'Enregistrer')
                  : tr('تسجيل الحساب والحصول على 50ن', 'S’inscrire et recevoir 50 pts')}
              </button>
              {isEditing && (
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className={`px-4 h-11 rounded-xl border text-xs font-black cursor-pointer ${
                    isDark ? 'border-gray-700 text-white' : 'border-gray-300 text-black'
                  }`}
                >
                  {tr('إلغاء', 'Annuler')}
                </button>
              )}
            </div>
          </form>
        </div>
      ) : (
        /* Registered Craftsman Profile View */
        <div className="space-y-4">
          {/* Main Profile Card */}
          <div
            className={`relative overflow-hidden rounded-3xl border p-5 shadow-xs ${
              isDark ? 'bg-[#151928] border-gray-800 text-white' : 'bg-white border-gray-300 text-black'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <div className="relative shrink-0">
                  <RealAvatar
                    src={getRealCraftsmanAvatar(currentUser.craft, currentUser.avatarUrl, currentUser.avatarMediaUrl)}
                    alt={currentUser.name}
                    fallbackType="craftsman"
                    className="w-16 h-16 rounded-2xl object-cover shadow-md ring-2 ring-emerald-500/45"
                  />
                  <span
                    className="absolute -bottom-1.5 -left-1.5 w-7 h-7 rounded-xl bg-gray-950 border-2 border-amber-400 flex items-center justify-center text-amber-400 shadow-sm"
                    title={ratingTier.label}
                  >
                    <Award className="w-4 h-4" />
                  </span>
                </div>
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h2 className={`text-base font-black ${isDark ? 'text-white' : 'text-black'}`}>
                      {currentUser.name}
                    </h2>
                    {/* Primary Visual Quality Tier Badge (e.g. حرفي ذهبي if > 4.8) */}
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full ${ratingTier.pillClass}`}
                    >
                      <Award className="w-3 h-3" />
                      <span>{ratingTier.shortLabel}</span>
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-black px-1.5 py-0.5 rounded-full bg-emerald-600 text-white shadow-xs">
                      <ShieldCheck className="w-3 h-3 text-white" />
                      <span>{tr('موثق DZ', 'Vérifié DZ')}</span>
                    </span>
                  </div>

                  <div
                    className={`text-xs font-black mt-0.5 flex items-center gap-2 ${
                      isDark ? 'text-gray-200' : 'text-gray-900'
                    }`}
                  >
                    <span>{translateCraft(currentUser.craft, lang)}</span>
                    <span>•</span>
                    <span className="flex items-center gap-0.5">
                      <MapPin className="w-3 h-3 text-red-600" />
                      {translateWilaya(currentUser.wilaya || '', lang)}
                    </span>
                  </div>

                  <div
                    className={`font-mono text-xs mt-1 dir-ltr flex items-center gap-1 font-black ${
                      isDark ? 'text-emerald-400' : 'text-black font-extrabold'
                    }`}
                  >
                    <Phone className="w-3 h-3" />
                    <span>{currentUser.phone}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={startEdit}
                className={`w-8 h-8 rounded-xl border flex items-center justify-center transition cursor-pointer ${
                  isDark
                    ? 'bg-gray-800 border-gray-700 text-white'
                    : 'bg-gray-100 border-gray-300 text-black hover:bg-gray-200'
                }`}
                title={tr('تعديل الحساب', 'Modifier le compte')}
              >
                <Edit3 className="w-4 h-4" />
              </button>
            </div>

            {currentUser.bio && (
              <p
                className={`mt-3 text-xs font-bold p-3 rounded-2xl border leading-relaxed ${
                  isDark
                    ? 'bg-gray-800/60 border-gray-700 text-gray-100'
                    : 'bg-gray-50 border-gray-200 text-black'
                }`}
              >
                {currentUser.bio}
              </p>
            )}

            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div
                className={`p-2.5 rounded-2xl border ${
                  isDark ? 'bg-gray-800/60 border-gray-700' : 'bg-gray-50 border-gray-300'
                }`}
              >
                <div className={`text-[10px] font-bold ${isDark ? 'text-gray-300' : 'text-gray-800'}`}>
                  {tr('الرصيد', 'Solde')}
                </div>
                <div className="text-sm font-black text-amber-500 mt-0.5">{points} {tr('ن', 'pts')}</div>
              </div>
              <div
                className={`p-2.5 rounded-2xl border ${
                  isDark ? 'bg-gray-800/60 border-gray-700' : 'bg-gray-50 border-gray-300'
                }`}
              >
                <div className={`text-[10px] font-bold ${isDark ? 'text-gray-300' : 'text-gray-800'}`}>
                  {tr('طلبات كشفتها', 'Débloquées')}
                </div>
                <div className={`text-sm font-black mt-0.5 ${isDark ? 'text-emerald-400' : 'text-black'}`}>
                  {revealedCount}
                </div>
              </div>
              <div
                className={`p-2.5 rounded-2xl border ${
                  isDark ? 'bg-gray-800/60 border-gray-700' : 'bg-gray-50 border-gray-300'
                }`}
              >
                <div className={`text-[10px] font-bold ${isDark ? 'text-gray-300' : 'text-gray-800'}`}>
                  {tr('التقييم', 'Note')}
                </div>
                <div
                  className={`text-sm font-black mt-0.5 flex items-center justify-center gap-0.5 ${
                    isDark ? 'text-white' : 'text-black'
                  }`}
                >
                  <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                  <span>{currentUser.baseAvg}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Craftsman Owner-Only Work Showcase Portfolio (2-3 Photos + Captions) */}
          {onUpdatePortfolio && (() => {
            const myPhotos: CraftsmanWorkPhoto[] = Array.isArray(currentUser.workPhotos)
              ? currentUser.workPhotos
              : [];
            return (
              <div
                className={`rounded-3xl border-2 p-4 shadow-sm space-y-3 ${
                  isDark
                    ? 'bg-[#151928] border-emerald-500/40 text-white'
                    : 'bg-white border-emerald-300 text-black'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <Camera className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs sm:text-sm font-black">
                        معرض أعمالي للزبائن ({myPhotos.length} / 3 صور)
                      </h3>
                      <p className={`text-[10px] font-bold ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        {myPhotos.length < 2
                          ? 'أضف صورتين أو 3 صور من أعمالك مع التعليق لجذب ثقة الزبائن'
                          : 'صور أعمالك تظهر للزبائن في ملفك المهني بكل وضوح'}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-600 dark:text-emerald-300 text-[10px] font-black shrink-0">
                    <Lock className="w-3 h-3" />
                    <span>محمية لك فقط</span>
                  </span>
                </div>

                <div
                  className={`px-3 py-2 rounded-xl border text-[10px] font-bold flex items-center gap-1.5 ${
                    isDark
                      ? 'bg-emerald-950/35 border-emerald-700/50 text-emerald-200'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span>
                    {tr(
                      '⚠️ تنبيه: يُمنع رفع أي صورة تحتوي على رقم هاتف أو وسيلة تواصل (يتم رفضها وحذفها تلقائياً من المعرض).',
                      '⚠️ Interdit : toute photo contenant un numéro de téléphone est automatiquement refusée et supprimée.'
                    )}
                  </span>
                </div>

                {portfolioError && (
                  <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-600 dark:text-rose-300 text-xs font-black">
                    {portfolioError}
                  </div>
                )}

                <div className="space-y-3">
                  {([1, 2, 3] as const).map((slotNum) => {
                    const existingSlot = myPhotos.find((p) => p.slotIndex === slotNum);
                    const imgSrc = existingSlot
                      ? resolveSafeImageSrc(existingSlot.imageUrl, existingSlot.mediaUrl)
                      : '';
                    const isUploading = uploadingSlot === slotNum;
                    const captionDraft = slotCaptions[slotNum] ?? '';
                    const captionChanged =
                      Boolean(existingSlot) && captionDraft.trim() !== (existingSlot?.caption || '').trim();

                    return (
                      <div
                        key={slotNum}
                        className={`p-3 rounded-2xl border space-y-2.5 ${
                          isDark ? 'bg-gray-900/75 border-gray-800' : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-black flex items-center gap-1.5">
                            <ImageIcon className="w-3.5 h-3.5 text-emerald-500" />
                            <span>صورة العمل #{slotNum}</span>
                            {slotNum === 3 && !existingSlot && (
                              <span className="text-[10px] opacity-70 font-bold">(اختياري)</span>
                            )}
                          </span>
                          {existingSlot && (
                            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                              منشورة للزبائن ✓
                            </span>
                          )}
                        </div>

                        {imgSrc ? (
                          <div className="space-y-2">
                            <div className="relative rounded-xl overflow-hidden border border-slate-300 dark:border-gray-700 bg-black/10">
                              <img
                                src={imgSrc}
                                alt={existingSlot?.caption || `صورة عمل ${slotNum}`}
                                onClick={() =>
                                  setLightboxItem({
                                    src: imgSrc,
                                    caption: existingSlot?.caption
                                  })
                                }
                                className="w-full h-44 object-cover cursor-pointer"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setLightboxItem({
                                    src: imgSrc,
                                    caption: existingSlot?.caption
                                  })
                                }
                                className="absolute bottom-2 left-2 px-2 py-1 rounded-lg bg-black/65 text-white text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <ZoomIn className="w-3 h-3" />
                                <span>تكبير</span>
                              </button>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                maxLength={240}
                                value={captionDraft}
                                onChange={(e) =>
                                  setSlotCaptions((prev) => ({ ...prev, [slotNum]: e.target.value }))
                                }
                                placeholder="اكتب تعليقاً يصف هذا العمل للزبون..."
                                className={`flex-1 h-9 px-3 rounded-xl border text-xs font-bold outline-none ${
                                  isDark
                                    ? 'bg-gray-800 border-gray-700 text-white'
                                    : 'bg-white border-slate-300 text-black'
                                }`}
                              />
                              <button
                                type="button"
                                onClick={async () => {
                                  setPortfolioError(null);
                                  if (containsPhoneOrContactInfo(captionDraft)) {
                                    setPortfolioError(
                                      tr(
                                        '⛔ مرفوض: يمنع كتابة رقم هاتف في تعليق الصورة!',
                                        '⛔ Refusé : numéro de téléphone interdit dans la légende.'
                                      )
                                    );
                                    return;
                                  }
                                  await onUpdatePortfolio(currentUser.id, slotNum, 'save', {
                                    imageUrl: existingSlot!.imageUrl,
                                    mediaUrl: existingSlot!.mediaUrl,
                                    caption: captionDraft
                                  });
                                }}
                                className={`h-9 px-3 rounded-xl text-xs font-black transition cursor-pointer shrink-0 ${
                                  captionChanged
                                    ? 'bg-emerald-600 text-white'
                                    : isDark
                                    ? 'bg-gray-800 text-gray-200 border border-gray-700'
                                    : 'bg-white text-slate-800 border border-slate-300'
                                }`}
                              >
                                حفظ التعليق
                              </button>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-0.5 flex-wrap">
                              <label
                                className={`h-8 px-3 rounded-xl border text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer ${
                                  isDark
                                    ? 'bg-sky-950/60 border-sky-700 text-sky-300 hover:bg-sky-900/60'
                                    : 'bg-sky-50 border-sky-300 text-sky-800 hover:bg-sky-100'
                                }`}
                              >
                                <RefreshCw className={`w-3.5 h-3.5 ${isUploading ? 'animate-spin' : ''}`} />
                                <span>{isUploading ? 'جارٍ الاستبدال...' : 'استبدال الصورة'}</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  disabled={isUploading}
                                  onChange={(e) => handlePortfolioFilePick(slotNum, 'replace', e)}
                                  className="hidden"
                                />
                              </label>

                              {confirmDeleteSlot === slotNum ? (
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await onUpdatePortfolio(currentUser.id, slotNum, 'delete');
                                      setConfirmDeleteSlot(null);
                                    }}
                                    className="h-8 px-2.5 rounded-xl bg-rose-600 text-white text-[11px] font-black cursor-pointer"
                                  >
                                    تأكيد الحذف
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteSlot(null)}
                                    className={`h-8 px-2.5 rounded-xl text-[11px] font-black cursor-pointer ${
                                      isDark ? 'bg-gray-800 text-gray-200' : 'bg-slate-200 text-slate-800'
                                    }`}
                                  >
                                    إلغاء
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteSlot(slotNum)}
                                  className="h-8 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>حذف</span>
                                </button>
                              )}
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <input
                              type="text"
                              maxLength={240}
                              value={captionDraft}
                              onChange={(e) =>
                                setSlotCaptions((prev) => ({ ...prev, [slotNum]: e.target.value }))
                              }
                              placeholder={`تعليق وصفي للعمل #${slotNum} (مثال: تركيب مكيف + أنابيب نحاس)...`}
                              className={`w-full h-9 px-3 rounded-xl border text-xs font-bold outline-none ${
                                isDark
                                  ? 'bg-gray-800 border-gray-700 text-white'
                                  : 'bg-white border-slate-300 text-black'
                              }`}
                            />
                            <label
                              className={`w-full py-2.5 px-3 rounded-xl border-2 border-dashed flex items-center justify-center gap-2 text-xs font-black cursor-pointer transition ${
                                isDark
                                  ? 'border-gray-700 bg-gray-800/50 text-emerald-300 hover:border-emerald-500'
                                  : 'border-slate-300 bg-white text-emerald-700 hover:border-emerald-500'
                              }`}
                            >
                              <Camera className="w-4 h-4" />
                              <span>
                                {isUploading
                                  ? 'جارٍ ضغط وحفظ الصورة...'
                                  : `اختيار ورفع صورة العمل #${slotNum}`}
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                disabled={isUploading}
                                onChange={(e) => handlePortfolioFilePick(slotNum, 'save', e)}
                                className="hidden"
                              />
                            </label>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Craftsman Visual Badges & Service Quality Incentive Card */}
          <div
            className={`rounded-3xl border-2 p-4 shadow-sm space-y-3.5 ${ratingTier.cardBorderClass} ${
              isDark
                ? 'bg-gradient-to-br from-[#161b2c] via-[#121726] to-[#1a1625] text-white'
                : 'bg-gradient-to-br from-amber-50/70 via-white to-emerald-50/40 text-black'
            }`}
          >
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 to-yellow-300 text-black flex items-center justify-center text-xl font-black shadow-xs shrink-0">
                  {ratingTier.emoji}
                </div>
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h3 className={`text-xs sm:text-sm font-black ${isDark ? 'text-white' : 'text-black'}`}>
                      أوسمة الجودة والتميز المهني
                    </h3>
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full ${ratingTier.pillClass}`}
                    >
                      {ratingTier.label}
                    </span>
                  </div>
                  <p className={`text-[11px] font-bold mt-0.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    {ratingTier.description}
                  </p>
                </div>
              </div>

              <div className="text-left shrink-0">
                <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-500/15 border border-amber-400/50 text-amber-500 font-black text-xs">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  <span>{ratingValue.toFixed(1)} / 5.0</span>
                </div>
              </div>
            </div>

            {/* Rating Progress Bar toward Gold (> 4.8) */}
            <div
              className={`p-3 rounded-2xl border space-y-2 ${
                isDark ? 'bg-black/35 border-white/10' : 'bg-white/90 border-gray-200'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-black">
                <span className="flex items-center gap-1 text-amber-500">
                  <Trophy className="w-3.5 h-3.5" />
                  <span>مؤشر جودة الخدمة للزبائن</span>
                </span>
                <span className={isGoldUnlocked ? 'text-emerald-500' : 'text-amber-500'}>
                  {isGoldUnlocked ? 'مكتمل 100% (نخبة الحرفيين)' : `${ratingTier.progressPercent}%`}
                </span>
              </div>

              <div className="w-full h-2.5 rounded-full bg-gray-300 dark:bg-gray-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-amber-400 to-yellow-300 transition-all duration-300"
                  style={{ width: `${ratingTier.progressPercent}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[10px] font-bold">
                <span className={isDark ? 'text-gray-300' : 'text-gray-700'}>
                  {ratingTier.nextGoalText}
                </span>
                <span className="font-mono font-black text-amber-500 shrink-0">الهدف الذهبي: &gt; 4.8★</span>
              </div>
            </div>

            {/* 4 Visual Badges Grid */}
            <div className="grid grid-cols-2 gap-2">
              {/* Badge 1: Gold Craftsman (> 4.8) */}
              <div
                className={`p-2.5 rounded-2xl border transition flex items-start gap-2 ${
                  isGoldUnlocked
                    ? isDark
                      ? 'bg-amber-500/15 border-amber-400/70 text-white'
                      : 'bg-amber-50 border-amber-400 text-black'
                    : isDark
                    ? 'bg-gray-900/60 border-gray-800 text-gray-400 opacity-75'
                    : 'bg-gray-100/80 border-gray-200 text-gray-500 opacity-80'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-base ${
                    isGoldUnlocked
                      ? 'bg-gradient-to-tr from-amber-400 to-yellow-300 text-black shadow-xs'
                      : 'bg-gray-700/30 text-gray-400'
                  }`}
                >
                  🥇
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-black truncate">حرفي ذهبي</span>
                    {isGoldUnlocked ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    ) : (
                      <Lock className="w-3 h-3 opacity-60 shrink-0" />
                    )}
                  </div>
                  <div className="text-[10px] font-bold opacity-85 leading-snug mt-0.5">
                    التقييم أكبر من 4.8 ★
                  </div>
                </div>
              </div>

              {/* Badge 2: Silver Craftsman (>= 4.5) */}
              <div
                className={`p-2.5 rounded-2xl border transition flex items-start gap-2 ${
                  isSilverUnlocked
                    ? isDark
                      ? 'bg-slate-400/15 border-slate-300/60 text-white'
                      : 'bg-slate-100 border-slate-300 text-black'
                    : isDark
                    ? 'bg-gray-900/60 border-gray-800 text-gray-400 opacity-75'
                    : 'bg-gray-100/80 border-gray-200 text-gray-500 opacity-80'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-base ${
                    isSilverUnlocked
                      ? 'bg-gradient-to-tr from-slate-300 to-white text-slate-900 shadow-xs'
                      : 'bg-gray-700/30 text-gray-400'
                  }`}
                >
                  🥈
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-black truncate">حرفي فضي</span>
                    {isSilverUnlocked ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    ) : (
                      <Lock className="w-3 h-3 opacity-60 shrink-0" />
                    )}
                  </div>
                  <div className="text-[10px] font-bold opacity-85 leading-snug mt-0.5">
                    التقييم 4.5 ★ فما فوق
                  </div>
                </div>
              </div>

              {/* Badge 3: Clean Record (0 Complaints) */}
              <div
                className={`p-2.5 rounded-2xl border transition flex items-start gap-2 ${
                  hasCleanRecord
                    ? isDark
                      ? 'bg-emerald-500/15 border-emerald-400/60 text-white'
                      : 'bg-emerald-50 border-emerald-300 text-black'
                    : isDark
                    ? 'bg-gray-900/60 border-gray-800 text-gray-400 opacity-75'
                    : 'bg-gray-100/80 border-gray-200 text-gray-500 opacity-80'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-base ${
                    hasCleanRecord
                      ? 'bg-emerald-500 text-white shadow-xs'
                      : 'bg-gray-700/30 text-gray-400'
                  }`}
                >
                  🛡️
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-black truncate">سجل نظيف</span>
                    {hasCleanRecord ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    ) : (
                      <Lock className="w-3 h-3 opacity-60 shrink-0" />
                    )}
                  </div>
                  <div className="text-[10px] font-bold opacity-85 leading-snug mt-0.5">
                    0 شكاوى من الزبائن
                  </div>
                </div>
              </div>

              {/* Badge 4: Fast Responder / Active Craftsman */}
              <div
                className={`p-2.5 rounded-2xl border transition flex items-start gap-2 ${
                  isActiveCraftsman
                    ? isDark
                      ? 'bg-sky-500/15 border-sky-400/60 text-white'
                      : 'bg-sky-50 border-sky-300 text-black'
                    : isDark
                    ? 'bg-gray-900/60 border-gray-800 text-gray-400 opacity-75'
                    : 'bg-gray-100/80 border-gray-200 text-gray-500 opacity-80'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-base ${
                    isActiveCraftsman
                      ? 'bg-sky-500 text-white shadow-xs'
                      : 'bg-gray-700/30 text-gray-400'
                  }`}
                >
                  ⚡
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-black truncate">حرفي نشط</span>
                    {isActiveCraftsman ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                    ) : (
                      <Lock className="w-3 h-3 opacity-60 shrink-0" />
                    )}
                  </div>
                  <div className="text-[10px] font-bold opacity-85 leading-snug mt-0.5">
                    استجابة سريعة للطلبات
                  </div>
                </div>
              </div>
            </div>

            <div
              className={`text-[10px] font-bold flex items-center gap-1.5 pt-1 ${
                isDark ? 'text-emerald-300' : 'text-emerald-800'
              }`}
            >
              <Award className="w-3.5 h-3.5 shrink-0 text-amber-500" />
              <span>ميزة الوسام الحالي: {ratingTier.perk}</span>
            </div>
          </div>

          {/* Customer Star Ratings & Short Comments in Craftsman Profile */}
          <div
            className={`rounded-3xl border p-4 shadow-sm space-y-3 ${
              isDark
                ? 'bg-[#151928] border-amber-500/35 text-white'
                : 'bg-white border-amber-300 text-black shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-500 text-black flex items-center justify-center shadow-2xs shrink-0">
                  <Star className="w-4 h-4 fill-black" />
                </div>
                <div>
                  <h3 className={`text-xs sm:text-sm font-black ${isDark ? 'text-white' : 'text-black'}`}>
                    تقييمات وتعليقات الزبائن في ملفك المهني ({myProfileReviews.length})
                  </h3>
                  <p className={`text-[10px] font-bold ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    التقييمات بالنجوم والتعليقات القصيرة التي كتبها الزبائن بعد إتمام العمل
                  </p>
                </div>
              </div>

              {onRateCraftsman && (
                <button
                  type="button"
                  onClick={() => onRateCraftsman(currentUser)}
                  className="px-2.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-[10px] font-black shrink-0 cursor-pointer shadow-2xs"
                >
                  + تقييم جديد ⭐
                </button>
              )}
            </div>

            {myProfileReviews.length === 0 ? (
              <div
                className={`p-4 rounded-2xl border text-center space-y-1.5 ${
                  isDark ? 'bg-gray-900/60 border-gray-800 text-gray-300' : 'bg-amber-50/40 border-amber-200 text-gray-800'
                }`}
              >
                <div className="text-xl">⭐</div>
                <div className="text-xs font-black">لا توجد تقييمات مكتوبة بعد في ملفك</div>
                <p className="text-[10px] font-bold opacity-85">
                  بمجرد إتمام أي طلب عمل، يستطيع الزبون وضع تقييم بالنجوم وكتابة تعليق قصير يظهر هنا فوراً لجميع الزبائن.
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-0.5">
                {myProfileReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className={`p-3 rounded-2xl border space-y-1.5 ${
                      isDark
                        ? 'bg-gray-900/80 border-gray-800 text-white'
                        : 'bg-amber-50/50 border-amber-200 text-black'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-500 text-[10px] font-black">
                          {Array.from({ length: 5 }).map((_, idx) => (
                            <Star
                              key={idx}
                              className={`w-3 h-3 ${
                                idx < rev.stars ? 'fill-amber-400 text-amber-400' : 'text-gray-400 opacity-35'
                              }`}
                            />
                          ))}
                          <span className="mr-1">{rev.stars}.0</span>
                        </span>
                        <span className="text-[11px] font-black">
                          {rev.customerName || 'زبون خدّام DZ'}
                        </span>
                        <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                      </div>
                      <span className="text-[10px] font-bold opacity-75 flex items-center gap-0.5">
                        <Clock className="w-2.5 h-2.5" />
                        <span>{formatRelativeTime(rev.createdAt)}</span>
                      </span>
                    </div>

                    <p className="text-xs font-bold leading-relaxed">
                      &ldquo;{rev.comment}&rdquo;
                    </p>

                    {(rev.requestTitle || rev.wilaya) && (
                      <div className="text-[10px] font-bold opacity-75 flex items-center gap-2">
                        {rev.requestTitle && (
                          <span className="inline-flex items-center gap-1">
                            <Wrench className="w-3 h-3 text-emerald-500" />
                            <span>{rev.requestTitle}</span>
                          </span>
                        )}
                        {rev.wilaya && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-rose-500" />
                            <span>{rev.wilaya}</span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Real-time Alerts & Specialty Matching Feature Card */}
          <div
            className={`rounded-3xl border p-4 shadow-sm transition-all ${
              isDark
                ? 'bg-gradient-to-r from-emerald-950/40 via-[#131b26] to-[#111624] border-emerald-500/30 text-white'
                : 'bg-gradient-to-r from-emerald-50/70 via-white to-emerald-50/40 border-emerald-300 text-black shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-600 to-lime-400 text-white flex items-center justify-center text-sm shadow-xs">
                  <Bell className="w-4 h-4" />
                </div>
                <div>
                  <h3 className={`text-xs font-black ${isDark ? 'text-white' : 'text-black'}`}>
                    منظومة التنبيهات الفورية الذكية
                  </h3>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                      مفعّلة ونشطة على مدار الساعة
                    </span>
                  </div>
                </div>
              </div>

              {onOpenNotifications && (
                <button
                  type="button"
                  onClick={onOpenNotifications}
                  className="px-2.5 py-1 rounded-xl bg-emerald-600 text-white text-[11px] font-black shadow-xs hover:bg-emerald-700 transition cursor-pointer"
                >
                  مركز الإشعارات
                </button>
              )}
            </div>

            <div
              className={`p-2.5 rounded-2xl border text-[11px] font-bold space-y-1.5 ${
                isDark ? 'bg-black/30 border-white/5 text-gray-200' : 'bg-white/80 border-black/5 text-gray-900'
              }`}
            >
              <div className="flex items-center gap-2">
                <Target className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>
                  <strong>تطابق التخصص:</strong> تنبيه فوري عند نشر أي طلب جديد في{' '}
                  <span className="text-emerald-600 dark:text-emerald-400 font-black">
                    ({currentUser.craft})
                  </span>
                  .
                </span>
              </div>
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>
                  <strong>تنبيه الرصيد:</strong> إشعار فوري عند انخفاض رصيدك عن 25 نقطة لتتمكن من الشحن مباشرة.
                </span>
              </div>
            </div>
          </div>

          {/* Direct Support & Bot Chat Banner */}
          <div className="rounded-3xl bg-gradient-to-r from-gray-950 via-gray-900 to-black p-4 text-white shadow-md border border-gray-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/30">
                <MessageCircle className="w-6 h-6" />
              </div>
              <div>
                <div className="font-black text-sm leading-snug text-white">
                  {tr('الدعم الفني ومراسلة المنصة', 'Support technique et messagerie')}
                </div>
                <div className="text-[11px] text-gray-200 mt-0.5 font-bold">
                  {tr('محادثة مباشرة لمتابعة الطلبات، الشحن والدعم الفني', 'Chat direct pour suivre les demandes et la recharge')}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenAdminChat}
              className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs transition active:scale-95 shrink-0 shadow-xs cursor-pointer"
            >
              {tr('فتح المحادثة', 'Ouvrir le chat')}
            </button>
          </div>

          {/* Platform Rules & Privacy Policy & Account Deletion (Required by Google Play Store) */}
          <div
            className={`p-4 rounded-2xl border text-xs leading-relaxed space-y-2.5 ${
              isDark ? 'bg-gray-900 border-gray-800 text-white' : 'bg-gray-50 border-gray-300 text-black'
            }`}
          >
            <div className={`font-black flex items-center gap-1.5 ${isDark ? 'text-white' : 'text-black'}`}>
              <span>قوانين العمل والخصوصية في خدّام DZ:</span>
            </div>
            <ul className="list-disc list-inside space-y-1 text-[11px] font-bold">
              <li>الحرفي يتواصل مع الزبون هاتفياً أو عبر واتساب مباشرة فور كشف الرقم.</li>
              <li>الالتزام بالمواعيد والأسعار المتفق عليها لتفادي الشكاوى.</li>
              <li>كل كشف يكلف 25 نقطة بدون أي رسوم لاحقة على إنجاز العمل.</li>
            </ul>

            <div className="pt-2 border-t border-gray-200 dark:border-gray-800 flex items-center justify-between text-[11px]">
              <span className={isDark ? 'text-gray-400' : 'text-gray-600'}>الخصوصية والشروط:</span>
              <a
                href="/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-600 dark:text-emerald-400 font-bold hover:underline"
              >
                سياسة الخصوصية وحماية البيانات (Privacy Policy) ↗
              </a>
            </div>

            {/* Google Play Mandatory In-App Account Deletion */}
            <div className="pt-2 border-t border-gray-200 dark:border-gray-800">
              {!confirmDeleteAccount ? (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteAccount(true)}
                  className="text-[11px] font-black text-red-600 dark:text-red-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>طلب حذف الحساب وجميع البيانات نهائياً</span>
                </button>
              ) : (
                <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-black text-red-600 dark:text-red-300">
                    هل أنت متأكد من حذف حسابك وبياناتك نهائياً؟
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDeleteAccount(false);
                        clearBoundDeviceAccount();
                        onLogout();
                      }}
                      className="px-2.5 py-1 rounded-lg bg-red-600 text-white text-[10px] font-black cursor-pointer"
                    >
                      تأكيد الحذف
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteAccount(false)}
                      className="px-2.5 py-1 rounded-lg bg-gray-600 text-white text-[10px] font-black cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Switch Mode / Logout */}
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setUserMode(userMode === 'craftsman' ? 'customer' : 'craftsman')}
              className="text-xs font-black text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              {userMode === 'craftsman'
                ? tr('التبديل إلى وضع الزبون', 'Passer en mode client')
                : tr('التبديل إلى وضع الحرفي', 'Passer en mode artisan')}
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="text-xs font-black text-red-600 hover:text-red-800 flex items-center gap-1 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{tr('تسجيل الخروج', 'Déconnexion')}</span>
            </button>
          </div>
        </div>
      )}

      {lightboxItem && (
        <div
          onClick={() => setLightboxItem(null)}
          className="fixed inset-0 z-[70] bg-black/90 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-md w-full space-y-3 text-center"
          >
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                className="w-9 h-9 rounded-full bg-white/15 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={lightboxItem.src}
              alt={lightboxItem.caption || 'معاينة الصورة'}
              className="w-full max-h-[70vh] object-contain rounded-2xl bg-black"
            />
            {lightboxItem.caption && (
              <p className="text-sm font-bold text-white bg-white/10 px-4 py-2.5 rounded-xl">
                {lightboxItem.caption}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
