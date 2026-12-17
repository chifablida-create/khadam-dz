import React, { createContext, useContext, useEffect, useState } from 'react';
import { formatRelativeTime } from '../data/constants';

export type AppLang = 'ar' | 'fr';

const LANG_STORAGE_KEY = 'khadam_app_lang_v1';

export const CRAFT_FR_MAP: Record<string, string> = {
  'بلومبي': 'Plombier',
  'سباك': 'Plombier',
  'كهربائي': 'Électricien',
  'نجار': 'Menuisier',
  'دهان': 'Peintre',
  'بناء': 'Maçon',
  'حداد': 'Ferronnier / Forgeron',
  'زجاج': 'Vitrier',
  'تبريد': 'Froid & Climatisation',
  'خياط': 'Couturier / Tailleur',
  'ميكانيكي': 'Mécanicien',
  'منظف': 'Agent de nettoyage',
  'طباخ': 'Cuisinier / Traiteur',
  'حلاق': 'Coiffeur',
  'مصور': 'Photographe',
  'سائق': 'Chauffeur',
  'ناقل': 'Transporteur',
  'فلاح': 'Agriculteur',
  'مربي نحل': 'Apiculteur',
  'جبس': 'Plâtrier / BA13',
  'بلاط': 'Carreleur',
  'رخام': 'Marbrier',
  'ألمنيوم': 'Menuiserie Aluminium',
  'لحام': 'Soudeur',
  'ميكانيكي سيارات': 'Mécanicien auto',
  'كهربائي سيارات': 'Électricien auto',
  'غسيل سيارات': 'Lavage auto',
  'إصلاح هواتف': 'Réparation téléphones',
  'إصلاح حواسيب': 'Réparation PC / Informatique',
  'مصمم جرافيك': 'Graphiste',
  'مبرمج': 'Développeur',
  'مترجم': 'Traducteur',
  'مساعدة افتراضية': 'Assistance virtuelle',
  'سكرتارية / إدخال البيانات': 'Secrétariat / Saisie de données',
  'تسيير صفحات فيسبوك وإنستغرام': 'Gestion pages Facebook & Instagram',
  'خدمة الزبائن / الرد على الرسائل': 'Service client / Réponse aux messages',
  'ترجمة': 'Traduction',
  'تصميم / Canva': 'Design / Canva',
  'مونتاج فيديو': 'Montage vidéo',
  'محاسبة بسيطة': 'Comptabilité simplifiée',
  'مدرس': 'Enseignant / Cours particuliers',
  'مدرب رياضي': 'Coach sportif',
  'ممرض': 'Infirmier / Soins à domicile',
  'مساعد منزلي': 'Aide ménagère',
  'جليس أطفال': 'Garde d’enfants',
  'حارس': 'Gardien / Sécurité',
  'بستاني': 'Jardinier',
  'منظف سجاد': 'Nettoyage tapis & salons',
  'مكافحة حشرات': 'Désinsectisation / 3D',
  'عزل مائي': 'Étanchéité',
  'تركيب كاميرات': 'Installation caméras',
  'تركيب صحون هوائية': 'Installation paraboles',
  'تركيب أبواب': 'Pose de portes',
  'تركيب مطابخ': 'Pose de cuisines',
  'تنجيد': 'Tapissier',
  'خياطة ستائر': 'Confection rideaux',
  'صيانة مصاعد': 'Maintenance ascenseurs',
  'صيانة مولدات': 'Maintenance groupes électrogènes',
  'إصلاح دراجات': 'Réparation motos / vélos',
  'نقش خشب': 'Sculpture sur bois',
  'خزف': 'Céramique',
  'فخار': 'Poterie',
  'خطاط': 'Calligraphe',
  'رسام': 'Artiste peintre',
  'مصمم أزياء': 'Styliste / Modéliste',
  'حلويات': 'Pâtissier',
  'خباز': 'Boulanger',
  'جزار': 'Boucher',
  'سمكري': 'Tôlier',
  'تكييف مركزي': 'Climatisation centrale',
  'طاقة شمسية': 'Énergie solaire',
  'تركيب زجاج سيارات': 'Pare-brise auto',
  'إصلاح أحذية': 'Cordonnier',
  'إصلاح ساعات': 'Horloger',
  'مفاتيح وأقفال': 'Serrurier / Clés',
  'تنظيف خزانات': 'Nettoyage citernes',
  'نقل أثاث': 'Déménagement',
  'ديكور داخلي': 'Décoration intérieure',
  'صيانة غسالات': 'Réparation machines à laver',
  'صيانة ثلاجات': 'Réparation réfrigérateurs',
  'كهرباء صناعية': 'Électricité industrielle',
  'دهان سيارات': 'Peinture auto',
  'نجارة عامة': 'Menuiserie générale',
  'حدادة أبواب': 'Ferronnerie portes',
  'إصلاح أفران': 'Réparation fours',
  'واجهات': 'Façadier',
  'تغليف': 'Emballage',
  'عزل حراري': 'Isolation thermique'
};

export const WILAYA_FR_MAP: Record<string, string> = {
  '01 أدرار': '01 Adrar',
  '02 الشلف': '02 Chlef',
  '03 الأغواط': '03 Laghouat',
  '04 أم البواقي': '04 Oum El Bouaghi',
  '05 باتنة': '05 Batna',
  '06 بجاية': '06 Béjaïa',
  '07 بسكرة': '07 Biskra',
  '08 بشار': '08 Béchar',
  '09 البليدة': '09 Blida',
  '10 البويرة': '10 Bouira',
  '11 تمنراست': '11 Tamanrasset',
  '12 تبسة': '12 Tébessa',
  '13 تلمسان': '13 Tlemcen',
  '14 تيارت': '14 Tiaret',
  '15 تيزي وزو': '15 Tizi Ouzou',
  '16 الجزائر': '16 Alger',
  '17 الجلفة': '17 Djelfa',
  '18 جيجل': '18 Jijel',
  '19 سطيف': '19 Sétif',
  '20 سعيدة': '20 Saïda',
  '21 سكيكدة': '21 Skikda',
  '22 سيدي بلعباس': '22 Sidi Bel Abbès',
  '23 عنابة': '23 Annaba',
  '24 قالمة': '24 Guelma',
  '25 قسنطينة': '25 Constantine',
  '26 المدية': '26 Médéa',
  '27 مستغانم': '27 Mostaganem',
  '28 المسيلة': '28 M’Sila',
  '29 معسكر': '29 Mascara',
  '30 ورقلة': '30 Ouargla',
  '31 وهران': '31 Oran',
  '32 البيض': '32 El Bayadh',
  '33 إيليزي': '33 Illizi',
  '34 برج بوعريريج': '34 Bordj Bou Arréridj',
  '35 بومرداس': '35 Boumerdès',
  '36 الطارف': '36 El Tarf',
  '37 تندوف': '37 Tindouf',
  '38 تيسمسيلت': '38 Tissemsilt',
  '39 الوادي': '39 El Oued',
  '40 خنشلة': '40 Khenchela',
  '41 سوق أهراس': '41 Souk Ahras',
  '42 تيبازة': '42 Tipaza',
  '43 ميلة': '43 Mila',
  '44 عين الدفلى': '44 Aïn Defla',
  '45 النعامة': '45 Naâma',
  '46 عين تموشنت': '46 Aïn Témouchent',
  '47 غرداية': '47 Ghardaïa',
  '48 غليزان': '48 Relizane',
  '49 تيميمون': '49 Timimoun',
  '50 برج باجي مختار': '50 Bordj Badji Mokhtar',
  '51 أولاد جلال': '51 Ouled Djellal',
  '52 بني عباس': '52 Béni Abbès',
  '53 عين صالح': '53 In Salah',
  '54 عين قزام': '54 In Guezzam',
  '55 تقرت': '55 Touggourt',
  '56 جانت': '56 Djanet',
  '57 المغير': '57 El M’Ghair',
  '58 المنيعة': '58 El Meniaa'
};

export function translateCraft(craft: string, lang: AppLang): string {
  if (lang !== 'fr') return craft;
  return CRAFT_FR_MAP[craft] || craft;
}

export function translateWilaya(wilaya: string, lang: AppLang): string {
  if (lang !== 'fr') return wilaya;
  if (WILAYA_FR_MAP[wilaya]) return WILAYA_FR_MAP[wilaya];
  const codeMatch = String(wilaya || '').match(/^(\d{2})\s+/);
  if (codeMatch) {
    const found = Object.entries(WILAYA_FR_MAP).find(([k]) => k.startsWith(`${codeMatch[1]} `));
    if (found) return found[1];
  }
  return wilaya;
}

export function formatRelativeTimeLang(
  timestamp: number,
  lang: AppLang,
  now: number = Date.now()
): string {
  if (lang !== 'fr') return formatRelativeTime(timestamp, now);
  if (!timestamp || Number.isNaN(timestamp)) return 'Non précisé';
  const diffMs = Math.max(0, now - timestamp);
  const diffSeconds = Math.floor(diffMs / 1000);
  if (diffSeconds < 45) return "À l'instant";
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `Il y a ${diffMinutes} min`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `Il y a ${diffHours} h`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Hier';
  if (diffDays <= 10) return `Il y a ${diffDays} j`;
  try {
    return new Date(timestamp).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
  } catch {
    return `Il y a ${diffDays} j`;
  }
}

interface LanguageContextValue {
  lang: AppLang;
  isFr: boolean;
  setLang: (lang: AppLang) => void;
  toggleLang: () => void;
  tr: (ar: string, fr: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'ar',
  isFr: false,
  setLang: () => {},
  toggleLang: () => {},
  tr: (ar) => ar
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<AppLang>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved === 'fr' ? 'fr' : 'ar';
    } catch {
      return 'ar';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore storage errors
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
      document.documentElement.dir = lang === 'fr' ? 'ltr' : 'rtl';
    }
  }, [lang]);

  const setLang = (next: AppLang) => setLangState(next);
  const toggleLang = () => setLangState((prev) => (prev === 'ar' ? 'fr' : 'ar'));
  const isFr = lang === 'fr';
  const tr = (ar: string, fr: string) => (isFr ? fr : ar);

  return (
    <LanguageContext.Provider value={{ lang, isFr, setLang, toggleLang, tr }}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
