import { resolveSafeImageSrc } from './imageCompressor';

export const REAL_AVATAR_PATHS = {
  plumberHvac: '/images/avatars/craft_plumber_hvac.jpg',
  electricianTech: '/images/avatars/craft_electrician_tech.jpg',
  builderPainter: '/images/avatars/craft_builder_painter.jpg',
  mechanicAuto: '/images/avatars/craft_mechanic_auto.jpg',
  generalArtisan: '/images/avatars/craft_general_artisan.jpg',
  customerPortrait: '/images/avatars/customer_client_portrait.jpg'
} as const;

const PLUMBER_HVAC_CRAFTS = new Set([
  'بلومبي',
  'سباك',
  'تبريد',
  'تكييف مركزي',
  'صيانة غسالات',
  'صيانة ثلاجات',
  'عزل مائي',
  'تنظيف خزانات'
]);

const ELECTRICIAN_TECH_CRAFTS = new Set([
  'كهربائي',
  'كهرباء صناعية',
  'تركيب كاميرات',
  'طاقة شمسية',
  'تركيب صحون هوائية',
  'إصلاح هواتف',
  'إصلاح حواسيب',
  'صيانة مصاعد',
  'صيانة مولدات',
  'إصلاح أفران',
  'مبرمج',
  'مصمم جرافيك',
  'مساعدة افتراضية',
  'سكرتارية / إدخال البيانات',
  'تسيير صفحات فيسبوك وإنستغرام',
  'خدمة الزبائن / الرد على الرسائل',
  'ترجمة',
  'مترجم',
  'تصميم / Canva',
  'مونتاج فيديو',
  'محاسبة بسيطة'
]);

const BUILDER_PAINTER_CRAFTS = new Set([
  'دهان',
  'جبس',
  'بناء',
  'بلاط',
  'رخام',
  'زجاج',
  'نجار',
  'نجارة عامة',
  'حداد',
  'حدادة أبواب',
  'لحام',
  'ألمنيوم',
  'تركيب أبواب',
  'تركيب مطابخ',
  'تنجيد',
  'نقش خشب',
  'واجهات',
  'تغليف',
  'عزل حراري',
  'ديكور داخلي',
  'منظف',
  'منظف سجاد',
  'مكافحة حشرات'
]);

const MECHANIC_AUTO_CRAFTS = new Set([
  'ميكانيكي',
  'ميكانيكي سيارات',
  'كهربائي سيارات',
  'غسيل سيارات',
  'سائق',
  'ناقل',
  'نقل أثاث',
  'إصلاح دراجات',
  'سمكري',
  'تركيب زجاج سيارات',
  'دهان سيارات'
]);

export function getRealCraftsmanAvatar(
  craft?: string | null,
  customAvatarUrl?: string,
  customAvatarMediaUrl?: string
): string {
  const safeCustom = resolveSafeImageSrc(customAvatarUrl, customAvatarMediaUrl);
  if (safeCustom) {
    return safeCustom;
  }

  const normalized = String(craft || '').trim();
  if (PLUMBER_HVAC_CRAFTS.has(normalized)) {
    return REAL_AVATAR_PATHS.plumberHvac;
  }
  if (ELECTRICIAN_TECH_CRAFTS.has(normalized)) {
    return REAL_AVATAR_PATHS.electricianTech;
  }
  if (BUILDER_PAINTER_CRAFTS.has(normalized)) {
    return REAL_AVATAR_PATHS.builderPainter;
  }
  if (MECHANIC_AUTO_CRAFTS.has(normalized)) {
    return REAL_AVATAR_PATHS.mechanicAuto;
  }

  return REAL_AVATAR_PATHS.generalArtisan;
}

export function getRealCustomerAvatar(
  customAvatarUrl?: string,
  customAvatarMediaUrl?: string
): string {
  const safeCustom = resolveSafeImageSrc(customAvatarUrl, customAvatarMediaUrl);
  if (safeCustom) {
    return safeCustom;
  }
  return REAL_AVATAR_PATHS.customerPortrait;
}
