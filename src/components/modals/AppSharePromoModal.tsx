import React, { useState } from 'react';
import {
  X,
  Share2,
  Copy,
  Check,
  ExternalLink,
  QrCode,
  Sparkles,
  MessageCircle,
  Send,
  Smartphone,
  Megaphone,
  Globe,
  CheckCircle2,
  FileText,
  ShieldCheck,
  Video
} from 'lucide-react';
import { OFFICIAL_VERCEL_APP_URL } from '../../utils/appUrl';
import { PromoVideo15sStudio } from './PromoVideo15sStudio';

interface AppSharePromoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenPlayStore?: () => void;
  isDark: boolean;
}

export const AppSharePromoModal: React.FC<AppSharePromoModalProps> = ({
  isOpen,
  onClose,
  onOpenPlayStore,
  isDark
}) => {
  const [activeTab, setActiveTab] = useState<'video_15s' | 'free_dz_ads' | 'ads' | 'link' | 'qr'>('video_15s');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const appUrl = OFFICIAL_VERCEL_APP_URL;

  if (!isOpen) return null;

  const copyText = (text: string, key: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey(null);
    }, 2500);
  };

  // Free Advertising Channels in Algeria
  const freeAlgeriaChannels = [
    {
      id: 'ouedkniss',
      name: '1. موقع واد كنيس (Ouedkniss - قسم الخدمات المجاني)',
      badge: 'أكبر موقع في الجزائر 🔥',
      badgeClass: 'bg-orange-500 text-white',
      desc: 'افتح حساب مجاني في واد كنيس وضع إعلاناً في قسم "Services / خدمات" بعنوان: (تطبيق خدّام ديزاد لربط الحرفيين مع الزبائن في 58 ولاية). يزوره ملايين الجزائريين يومياً مجاناً.',
      actionLabel: 'فتح قسم الخدمات في Ouedkniss',
      actionUrl: 'https://www.ouedkniss.com/services',
      adText: `🇩🇿 تطبيق خدّام ديزاد (Khadam DZ) — خدمات منزلية وحرفيين في 58 ولاية 🇩🇿
محتاج سباك (Plombier)، كهربائي، دهان، بناء، مصلح مكيفات وثلاجات، أو نجار قريب منك؟
أو أنت حرفي وتبحث عن زبائن يومياً في ولايتك بدون عمولة؟
✅ نشر الطلبات للزبائن مجاني 100%
✅ 50 نقطة هدية مجانية لكل حرفي يسجل اليوم
📲 ادخل مباشرة عبر الرابط الرسمي:
${appUrl}`
    },
    {
      id: 'fb_groups_dz',
      name: '2. مجموعات الفيسبوك الجزائرية الكبرى (Facebook Groups DZ)',
      badge: 'أسرع انتشار مجاني 🚀',
      badgeClass: 'bg-blue-600 text-white',
      desc: 'انشر في مجموعات: (سكنات عدل AADL 3)، (بناء وديكور وترميم المنازل في الجزائر)، (حرفيين الجزائر 58 ولاية)، ومجموعات البيع والشراء لكل ولاية. نصيحة: انشر الإعلان مع صورة من التطبيق في التعليقات أيضاً.',
      actionLabel: 'بحث مجموعات الحرفيين والبناء في فيسبوك',
      actionUrl: 'https://www.facebook.com/search/groups/?q=%D8%AD%D8%B1%D9%81%D9%8A%D9%8A%D9%86%20%D8%A7%D9%84%D8%AC%D8%B2%D8%A7%D8%A6%D8%B1%20%D8%A8%D9%86%D8%A7%D8%A1%20%D9%88%D8%AF%D9%8A%D9%83%D9%88%D8%B1',
      adText: `السلام عليكم خاوتي 🇩🇿
لأصحاب سكنات عدل والترميم وأصحاب المهن الحرة في 58 ولاية:
راهو متوفر تطبيق جزائري جديد اسمه "خدّام ديزاد - Khadam DZ" يربط الزبون مباشرة بالحرفي (ترصيص، كهرباء، صبيغة، جبس، تبريد، نجارة، بناء...) بلا سمسار وبلا عمولة!
🎁 الحرفي كي يسجل عندو 50 نقطة هدية مجانية
🏠 والزبون يحط الطلب تاعو باطل ويتصلوا بيه الحرفيين تاع ولايتو
🔗 الرابط الرسمي المباشر:
${appUrl}`
    },
    {
      id: 'tiktok_reels_dz',
      name: '3. تيك توك وريلز فيسبوك/إنستغرام (TikTok & Facebook Reels DZ)',
      badge: 'آلاف المشاهدات مجاناً 🎥',
      badgeClass: 'bg-pink-600 text-white',
      desc: 'صوّر شاشة الهاتف لمدة 15 ثانية وأنت تتصفح طلبات الزبائن في تطبيق "خدّام ديزاد"، وضع هذا الوصف مع الهاشتاغات الجزائرية ليصل الفيديو لآلاف الحرفيين والمواطنين مجاناً.',
      actionLabel: 'فتح TikTok للنشر',
      actionUrl: 'https://www.tiktok.com/upload',
      adText: `أول منصة جزائرية لربط الحرفيين مع الزبائن في 58 ولاية 🇩🇿🛠️
سجل كحرفي واستفد من 50 نقطة هدية مجانية، أو انشر طلبك كزبون مجاناً!
الرابط الرسمي: ${appUrl}
#حرفيين_الجزائر #خدام_ديزاد #KhadamDZ #بريكولاج_الجزائر #سكنات_عدل3 #ترميم_منازل_الجزائر #الجزائر_58_ولاية #سباك_الجزائر #كهربائي_الجزائر`
    },
    {
      id: 'fb_marketplace',
      name: '4. متجر فيسبوك المجاني (Facebook Marketplace Algeria)',
      badge: 'مجاني 100% محلياً 📍',
      badgeClass: 'bg-indigo-600 text-white',
      desc: 'ضع إعلاناً مجانياً في Facebook Marketplace بسعر 0 دج أو 100 دج بعنوان "خدمات حرفيين في جميع الولايات - تطبيق خدّام ديزاد" وحدد المدن الكبرى (الجزائر، وهران، قسنطينة، سطيف، البليدة...).',
      actionLabel: 'فتح Facebook Marketplace',
      actionUrl: 'https://www.facebook.com/marketplace/create/item',
      adText: `خدمات صيانة وترميم منازل وحرفيين عبر 58 ولاية (تطبيق خدّام ديزاد Khadam DZ) 🇩🇿
اطلب حرفي في ولايتك مجاناً أو سجل كحرفي محترف:
${appUrl}`
    },
    {
      id: 'google_maps_free',
      name: '5. خرائط وبحث جوجل المجاني (Google Business Profile)',
      badge: 'ظهور دائم في Google 🔍',
      badgeClass: 'bg-emerald-600 text-white',
      desc: 'سجل اسم منصتك "خدّام ديزاد - Khadam DZ" مجاناً في Google Business مع الرابط الرسمي، ليظهر التطبيق مجاناً لأي جزائري يبحث في جوجل عن سباك أو كهربائي أو حرفي.',
      actionLabel: 'فتح Google Business مجاناً',
      actionUrl: 'https://www.google.com/business/',
      adText: `خدّام ديزاد - Khadam DZ | المنصة الجزائرية لربط الحرفيين وأصحاب المهن مع الزبائن عبر 58 ولاية: ${appUrl}`
    }
  ];

  // Ready-to-publish Algerian advertising copies
  const promoAds = [
    {
      id: 'craftsmen_ad',
      title: '🔨 إشهار مخصص للحرفيين وأصحاب المهن',
      badge: 'الأكثر فاعلية للحرفيين',
      badgeColor: 'bg-emerald-500 text-black',
      target: 'مجموعات الفيس بوك للحرفيين، السباكين، الكهربائيين، البنائين',
      content: `🇩🇿 إلى كل الحرفيين وأصحاب المهن الحرة في الجزائر! 🇩🇿
راك تبحث على خدمة وزبائن في ولايتك؟
تطبيق "خدّام ديزاد - Khadam DZ" يوصلك مباشرة بطلبات الزبائن في ولايتك بدون وسيط وبدون أي عمولة!

✨ مميزات التطبيق:
✅ طلبات حقيقية يومية (سباكة، كهرباء، دهانة، بناء، تبريد، نجارة...)
✅ كشف أرقام هواتف الزبائن والتواصل المباشر معهم فوراً
✅ شحن فوري للنقاط عبر بريدي موب (BaridiMob) والحساب البريدي CCP
✅ هدية ترحيبية: 50 نقطة مجانية فور التسجيل!

📲 افتح الرابط الرسمي وابدأ العمل اليوم:
${appUrl}`
    },
    {
      id: 'customers_ad',
      title: '🏠 إشهار للزبائن وأصحاب المنازل والورشات',
      badge: 'للعائلات والمواطنين',
      badgeColor: 'bg-blue-500 text-white',
      target: 'مجموعات الولايات، كراء وبيع، بيع وشراء، سكنات عدل',
      content: `🏠 عندك عطب في الدار ومحتاج حرفي ثقة وقريب منك؟
مع تطبيق "خدّام ديزاد - Khadam DZ"، انشر طلبك مجاناً وفي دقائق يتصلوا بيك أمهر الحرفيين في ولايتك وبلديتك!

🔧 الخدمات المتوفرة:
• ترصيص صحي وسباكة (Plomberie)
• كهرباء معمارية وصناعية (Électricité)
• دهانة وديكور وجبس (Peinture & Plâtre)
• نجارة، حدادة، ألومنيوم وزجاج
• تصليح ثلاجات ومكيفات وغسالات

🇩🇿 متوفر في جميع ولايات الجزائر الـ 58 مجاناً 100%!
🔗 ادخل الآن وانشر طلبك في ثوانٍ:
${appUrl}`
    },
    {
      id: 'viral_short_ad',
      title: '⚡ إشهار سريع ومختصر (للواتساب وتيليغرام والستوري)',
      badge: 'سريع ومنتشر',
      badgeColor: 'bg-amber-500 text-black',
      target: 'حالات واتساب، ستوري فيسبوك، قنوات تيليغرام',
      content: `🇩🇿 تطبيق "خدّام ديزاد - Khadam DZ" 🇩🇿
المنصة الجزائرية رقم 1 لربط الحرفيين مع الزبائن في 58 ولاية!
إذا راك حرفي وسجلت اليوم، عندك 50 نقطة هدية مجانية 🎁
وإذا راك زبون، حط طلبك مجاناً والحرفي يجيك لباب دارك!

🔗 الرابط الرسمي للتطبيق:
${appUrl}`
    }
  ];

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'خدّام ديزاد - Khadam DZ',
          text: 'تطبيق خدّام ديزاد لربط الحرفيين وأصحاب المهن مع الزبائن في 58 ولاية جزائرية 🇩🇿',
          url: appUrl
        });
      } catch {
        copyText(appUrl, 'url');
      }
    } else {
      copyText(appUrl, 'url');
    }
  };

  const whatsappShareHref = `https://wa.me/?text=${encodeURIComponent(
    `🇩🇿 تطبيق خدّام ديزاد - المنصة الجزائرية لربط الحرفيين مع الزبائن في 58 ولاية!\nسجل الآن كحرفي أو انشر طلبك مجاناً:\n${appUrl}`
  )}`;

  const facebookShareHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(appUrl)}`;

  const telegramShareHref = `https://t.me/share/url?url=${encodeURIComponent(appUrl)}&text=${encodeURIComponent(
    '🇩🇿 تطبيق خدّام ديزاد لربط الحرفيين مع الزبائن في 58 ولاية:'
  )}`;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200">
      <div
        className={`w-full max-w-lg rounded-t-3xl sm:rounded-3xl border shadow-2xl flex flex-col max-h-[92vh] overflow-hidden ${
          isDark ? 'bg-[#0f121d] border-gray-800 text-white' : 'bg-white border-gray-300 text-black'
        }`}
      >
        {/* Header */}
        <div
          className={`p-4 border-b flex items-center justify-between shrink-0 ${
            isDark
              ? 'border-gray-800 bg-[#161b2c]'
              : 'border-gray-200 bg-gradient-to-r from-emerald-50 via-teal-50 to-green-50'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-600 via-teal-500 to-green-500 text-white flex items-center justify-center font-black shadow-md">
              <Megaphone className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className={`font-black text-sm ${isDark ? 'text-white' : 'text-black'}`}>
                  دليل الإشهار المجاني بالجزائر والرابط الرسمي
                </h3>
                <span className="text-[10px] font-black bg-emerald-500 text-black px-2 py-0.5 rounded-full flex items-center gap-1 shadow-xs">
                  <Sparkles className="w-2.5 h-2.5" />
                  <span>أونلاين 100%</span>
                </span>
              </div>
              <p className={`text-[11px] font-bold ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                الرابط الرسمي الموحّد: {appUrl}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`w-8 h-8 rounded-full border flex items-center justify-center transition active:scale-95 ${
              isDark
                ? 'border-gray-700 text-white hover:bg-gray-800'
                : 'border-gray-300 text-black hover:bg-gray-200'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div
          className={`grid grid-cols-5 border-b text-[10px] sm:text-[11px] font-black p-1.5 gap-1 shrink-0 ${
            isDark ? 'border-gray-800 bg-[#121624]' : 'border-gray-200 bg-gray-100'
          }`}
        >
          <button
            type="button"
            onClick={() => setActiveTab('video_15s')}
            className={`py-2 px-1 rounded-xl text-center transition flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
              activeTab === 'video_15s'
                ? 'bg-emerald-600 text-white shadow-xs'
                : isDark
                  ? 'text-gray-300 hover:text-white'
                  : 'text-gray-700 hover:text-black'
            }`}
          >
            <Video className="w-3.5 h-3.5 shrink-0" />
            <span>فيديو إعلاني</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('free_dz_ads')}
            className={`py-2 px-1 rounded-xl text-center transition flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
              activeTab === 'free_dz_ads'
                ? 'bg-emerald-600 text-white shadow-xs'
                : isDark
                  ? 'text-gray-300 hover:text-white'
                  : 'text-gray-700 hover:text-black'
            }`}
          >
            <Megaphone className="w-3.5 h-3.5 shrink-0" />
            <span>إشهار مجاني</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('ads')}
            className={`py-2 px-1 rounded-xl text-center transition flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
              activeTab === 'ads'
                ? 'bg-emerald-600 text-white shadow-xs'
                : isDark
                  ? 'text-gray-300 hover:text-white'
                  : 'text-gray-700 hover:text-black'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>نصوص جاهزة</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('link')}
            className={`py-2 px-1 rounded-xl text-center transition flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
              activeTab === 'link'
                ? 'bg-emerald-600 text-white shadow-xs'
                : isDark
                  ? 'text-gray-300 hover:text-white'
                  : 'text-gray-700 hover:text-black'
            }`}
          >
            <Globe className="w-3.5 h-3.5 shrink-0" />
            <span>الرابط</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('qr')}
            className={`py-2 px-1 rounded-xl text-center transition flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
              activeTab === 'qr'
                ? 'bg-emerald-600 text-white shadow-xs'
                : isDark
                  ? 'text-gray-300 hover:text-white'
                  : 'text-gray-700 hover:text-black'
            }`}
          >
            <QrCode className="w-3.5 h-3.5 shrink-0" />
            <span>رمز QR</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 space-y-4 overflow-y-auto flex-1">
          {activeTab === 'video_15s' && (
            <PromoVideo15sStudio appUrl={appUrl} isDark={isDark} />
          )}

          {/* TAB 1: Free Advertising Channels in Algeria */}
          {activeTab === 'free_dz_ads' && (
            <div className="space-y-3.5">
              <div
                className={`p-3 rounded-2xl border text-xs font-bold leading-relaxed ${
                  isDark
                    ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-100'
                    : 'bg-emerald-50 border-emerald-300 text-emerald-950'
                }`}
              >
                🇩🇿 <strong>أفضل 5 قنوات إشهار مجاني 100% للتطبيق في الجزائر:</strong> كل قناة مرفقة بنص إشهاري جزائري جاهز بالرابط الرسمي (<code>{appUrl}</code>) وزر فتح مباشر.
              </div>

              {freeAlgeriaChannels.map((ch) => (
                <div
                  key={ch.id}
                  className={`p-3.5 rounded-2xl border space-y-2.5 ${
                    isDark ? 'bg-gray-900/90 border-gray-700' : 'bg-white border-gray-300 shadow-xs'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h4 className={`text-xs font-black ${isDark ? 'text-white' : 'text-black'}`}>
                      {ch.name}
                    </h4>
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${ch.badgeClass}`}>
                      {ch.badge}
                    </span>
                  </div>

                  <p className={`text-[11px] font-bold leading-relaxed ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    {ch.desc}
                  </p>

                  <div
                    className={`p-2.5 rounded-xl border text-[11px] font-mono leading-relaxed whitespace-pre-line select-all ${
                      isDark ? 'bg-black/50 border-gray-800 text-gray-200' : 'bg-gray-50 border-gray-200 text-gray-900'
                    }`}
                  >
                    {ch.adText}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => copyText(ch.adText, ch.id)}
                      className="py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer"
                    >
                      {copiedKey === ch.id ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>تم نسخ الإعلان مع الرابط ✓</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>1️⃣ نسخ نص الإعلان</span>
                        </>
                      )}
                    </button>

                    <a
                      href={ch.actionUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs flex items-center justify-center gap-1.5 transition active:scale-95 no-underline"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
                      <span>2️⃣ {ch.actionLabel}</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 2: Ready-to-copy Promo Ads */}
          {activeTab === 'ads' && (
            <div className="space-y-4">
              <div
                className={`text-xs font-bold leading-relaxed p-3 rounded-2xl border ${
                  isDark
                    ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-200'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                }`}
              >
                💡 <strong>نصوص إعلانية جاهزة بالرابط الرسمي ({appUrl}):</strong> انسخ البوست والصقه مباشرة في مجموعات الفيسبوك أو الواتساب!
              </div>

              {promoAds.map((ad) => (
                <div
                  key={ad.id}
                  className={`p-3.5 rounded-2xl border space-y-2.5 transition ${
                    isDark ? 'bg-gray-900/80 border-gray-700' : 'bg-white border-gray-300 shadow-xs'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${ad.badgeColor}`}>
                      {ad.badge}
                    </span>
                    <span className={`text-[10px] font-bold ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      {ad.target}
                    </span>
                  </div>

                  <h4 className={`text-xs font-black ${isDark ? 'text-white' : 'text-black'}`}>
                    {ad.title}
                  </h4>

                  <div
                    className={`p-2.5 rounded-xl border text-[11px] font-mono leading-relaxed whitespace-pre-line select-all ${
                      isDark ? 'bg-black/40 border-gray-800 text-gray-300' : 'bg-gray-50 border-gray-200 text-gray-800'
                    }`}
                  >
                    {ad.content}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => copyText(ad.content, ad.id)}
                      className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center justify-center gap-1.5 transition active:scale-95 shadow-xs cursor-pointer"
                    >
                      {copiedKey === ad.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-white" />
                          <span>تم نسخ نص الإشهار مع الرابط ✓</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-white" />
                          <span>نسخ نص الإشهار مع الرابط كامل</span>
                        </>
                      )}
                    </button>

                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(ad.content)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-xl border border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 transition active:scale-95 cursor-pointer"
                      title="مشاركة هذا الإعلان في واتساب مباشرة"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 3: Official Link */}
          {activeTab === 'link' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className={`block text-xs font-black ${isDark ? 'text-white' : 'text-black'}`}>
                    🔗 الرابط الرسمي الدائم للمنصة (مربوط أونلاين بـ Firebase Firestore):
                  </label>
                  <span className="text-[10px] font-black text-emerald-500 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>ثابت ودائم ✓</span>
                  </span>
                </div>

                <div
                  className={`p-3 rounded-2xl border-2 border-emerald-500 flex items-center justify-between gap-2 ${
                    isDark ? 'bg-gray-900' : 'bg-emerald-50/60'
                  }`}
                >
                  <div className="flex-1 font-mono text-xs font-black truncate text-emerald-600 dark:text-emerald-400 dir-ltr select-all">
                    {appUrl}
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(appUrl, 'main_url')}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center gap-1.5 transition active:scale-95 shrink-0 shadow-xs cursor-pointer"
                  >
                    {copiedKey === 'main_url' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-white" />
                        <span>تم النسخ ✓</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-white" />
                        <span>نسخ الرابط الرسمي</span>
                      </>
                    )}
                  </button>
                </div>

                <div
                  className={`p-3 rounded-2xl border text-[11px] font-bold space-y-1.5 leading-relaxed ${
                    isDark
                      ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
                      : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  }`}
                >
                  <div className="font-black text-xs flex items-center gap-1.5 text-emerald-500">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>تم إلغاء رابط trycloudflare المؤقت نهائياً:</span>
                  </div>
                  <p>
                    الرابط الرسمي المعتمد للنشر والإشهار هو <strong>{appUrl}</strong> فقط، وهو مربوط مباشرة بقاعدة بيانات <strong>Google Firebase Firestore</strong> لمزامنة الطلبات والحرفيين أونلاين بين جميع الهواتف في الوقت الفعلي.
                  </p>
                </div>
              </div>

              {/* Quick Share Buttons */}
              <div className="space-y-2">
                <div className={`text-xs font-black ${isDark ? 'text-white' : 'text-black'}`}>
                  مشاركة سريعة عبر وسائل التواصل:
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <a
                    href={whatsappShareHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2.5 rounded-xl bg-emerald-600/15 hover:bg-emerald-600/25 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 text-xs font-black flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4 text-emerald-500" />
                    <span>واتساب</span>
                  </a>

                  <a
                    href={facebookShareHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2.5 rounded-xl bg-blue-600/15 hover:bg-blue-600/25 border border-blue-500/40 text-blue-700 dark:text-blue-300 text-xs font-black flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer"
                  >
                    <Share2 className="w-4 h-4 text-blue-500" />
                    <span>فيسبوك</span>
                  </a>

                  <a
                    href={telegramShareHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2.5 rounded-xl bg-sky-600/15 hover:bg-sky-600/25 border border-sky-500/40 text-sky-700 dark:text-sky-300 text-xs font-black flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer"
                  >
                    <Send className="w-4 h-4 text-sky-500" />
                    <span>تيليغرام</span>
                  </a>

                  <button
                    type="button"
                    onClick={handleNativeShare}
                    className="p-2.5 rounded-xl bg-purple-600/15 hover:bg-purple-600/25 border border-purple-500/40 text-purple-700 dark:text-purple-300 text-xs font-black flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer"
                  >
                    <Share2 className="w-4 h-4 text-purple-500" />
                    <span>مشاركة الكل</span>
                  </button>
                </div>
              </div>

              {onOpenPlayStore && (
                <div
                  className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                    isDark ? 'bg-gray-800/60 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-black'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-sky-500 text-white flex items-center justify-center shrink-0">
                      <Smartphone className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-black text-xs">تثبيت التطبيق وحزمة Google Play</div>
                      <div className={`text-[10px] font-bold ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                        تطبيق PWA + ملف AAB جاهز للنشر
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenPlayStore();
                    }}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-black text-xs hover:bg-emerald-500 transition active:scale-95 cursor-pointer"
                  >
                    تثبيت وتحميل
                  </button>
                </div>
              )}

              <div
                className={`p-3 rounded-2xl border flex items-center justify-between gap-2.5 ${
                  isDark ? 'bg-gray-900/60 border-gray-800' : 'bg-gray-50 border-gray-200'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="truncate">
                    <div className="font-black text-xs">سياسة الخصوصية الرسمية للمتجر</div>
                    <div className={`text-[10px] font-bold truncate ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      {appUrl}/privacy
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => copyText(`${appUrl}/privacy`, 'privacy_url')}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center gap-1 transition active:scale-95 cursor-pointer"
                  >
                    {copiedKey === 'privacy_url' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'privacy_url' ? 'تم النسخ' : 'نسخ الرابط'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: QR Code */}
          {activeTab === 'qr' && (
            <div className="space-y-4 text-center py-2">
              <div className="space-y-1">
                <h4 className={`text-sm font-black ${isDark ? 'text-white' : 'text-black'}`}>
                  امسح الرمز لفتح الرابط الرسمي للمنصة
                </h4>
                <p className={`text-xs font-bold ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  الرابط الرسمي: <span className="font-mono text-emerald-500">{appUrl}</span>
                </p>
              </div>

              <div className="p-4 rounded-3xl bg-white max-w-[220px] mx-auto shadow-xl border-4 border-emerald-500">
                <svg
                  className="w-full h-auto aspect-square"
                  viewBox="0 0 200 200"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <rect width="200" height="200" fill="#ffffff" />
                  <rect x="15" y="15" width="50" height="50" fill="#047857" rx="8" />
                  <rect x="23" y="23" width="34" height="34" fill="#ffffff" rx="4" />
                  <rect x="30" y="30" width="20" height="20" fill="#047857" rx="3" />

                  <rect x="135" y="15" width="50" height="50" fill="#047857" rx="8" />
                  <rect x="143" y="23" width="34" height="34" fill="#ffffff" rx="4" />
                  <rect x="150" y="30" width="20" height="20" fill="#047857" rx="3" />

                  <rect x="15" y="135" width="50" height="50" fill="#047857" rx="8" />
                  <rect x="23" y="143" width="34" height="34" fill="#ffffff" rx="4" />
                  <rect x="30" y="150" width="20" height="20" fill="#047857" rx="3" />

                  <rect x="75" y="20" width="12" height="12" fill="#111827" rx="2" />
                  <rect x="95" y="20" width="12" height="12" fill="#111827" rx="2" />
                  <rect x="115" y="20" width="12" height="12" fill="#111827" rx="2" />
                  <rect x="75" y="40" width="12" height="12" fill="#111827" rx="2" />
                  <rect x="115" y="40" width="12" height="12" fill="#111827" rx="2" />
                  <rect x="75" y="60" width="12" height="12" fill="#111827" rx="2" />
                  <rect x="95" y="60" width="12" height="12" fill="#111827" rx="2" />

                  <rect x="20" y="75" width="12" height="12" fill="#111827" rx="2" />
                  <rect x="40" y="75" width="12" height="12" fill="#111827" rx="2" />
                  <rect x="60" y="75" width="12" height="12" fill="#111827" rx="2" />
                  <rect x="80" y="80" width="12" height="12" fill="#047857" rx="2" />
                  <rect x="100" y="80" width="12" height="12" fill="#111827" rx="2" />
                  <rect x="120" y="75" width="12" height="12" fill="#111827" rx="2" />
                  <rect x="140" y="75" width="12" height="12" fill="#111827" rx="2" />
                  <rect x="165" y="75" width="12" height="12" fill="#111827" rx="2" />

                  <circle cx="100" cy="100" r="18" fill="#10b981" />
                  <text
                    x="100"
                    y="105"
                    fontFamily="sans-serif"
                    fontSize="12"
                    fontWeight="900"
                    fill="#ffffff"
                    textAnchor="middle"
                  >
                    DZ
                  </text>

                  <rect x="75" y="120" width="12" height="12" fill="#111827" rx="2" />
                  <rect x="95" y="120" width="12" height="12" fill="#111827" rx="2" />
                  <rect x="115" y="120" width="12" height="12" fill="#111827" rx="2" />
                  <rect x="135" y="120" width="12" height="12" fill="#111827" rx="2" />
                  <rect x="75" y="140" width="12" height="12" fill="#111827" rx="2" />
                  <rect x="115" y="140" width="12" height="12" fill="#111827" rx="2" />
                  <rect x="145" y="140" width="12" height="12" fill="#111827" rx="2" />
                  <rect x="165" y="140" width="12" height="12" fill="#111827" rx="2" />
                  <rect x="75" y="160" width="12" height="12" fill="#111827" rx="2" />
                  <rect x="95" y="160" width="12" height="12" fill="#111827" rx="2" />
                  <rect x="135" y="160" width="12" height="12" fill="#111827" rx="2" />
                  <rect x="165" y="160" width="12" height="12" fill="#111827" rx="2" />
                </svg>
              </div>

              <div className="max-w-xs mx-auto space-y-2">
                <button
                  type="button"
                  onClick={() => copyText(appUrl, 'qr_url')}
                  className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center justify-center gap-1.5 transition active:scale-95 shadow-xs cursor-pointer"
                >
                  {copiedKey === 'qr_url' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-white" />
                      <span>تم نسخ الرابط الرسمي ✓</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-white" />
                      <span>نسخ الرابط الرسمي ({appUrl})</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className={`p-3.5 border-t flex items-center justify-between text-xs font-bold shrink-0 ${
            isDark ? 'border-gray-800 bg-[#121624] text-gray-400' : 'border-gray-200 bg-gray-50 text-gray-700'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>مربوط أونلاين بـ Google Firebase في 58 ولاية</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 rounded-lg border border-gray-300 dark:border-gray-700 font-black text-xs hover:bg-gray-100 dark:hover:bg-gray-800 transition cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
