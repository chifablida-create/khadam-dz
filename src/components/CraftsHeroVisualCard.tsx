import React from 'react';
import { ShieldCheck, Sparkles, CheckCircle2 } from 'lucide-react';
import promoCraftsmenImg from '../assets/images/khadam_promo_craftsmen_1794475633889.jpg';
import promoAadlImg from '../assets/images/khadam_promo_aadl_1794475635823.jpg';
import promoAppImg from '../assets/images/khadam_promo_app_1794475637843.jpg';

interface CraftsHeroVisualCardProps {
  selectedCraft: string;
  onSelectCraft: (craft: string) => void;
  isDark: boolean;
}

const PROMO_SHOWCASE_CARDS = [
  {
    id: 'craftsmen_team',
    img: promoCraftsmenImg,
    badge: 'حرفيون موثقون في 58 ولاية',
    title: 'نخبة الحرفيين الجزائريين في خدمتك',
    subtitle: 'ترصيص • كهرباء • تبريد • دهان • بناء',
    craftFilter: 'الكل'
  },
  {
    id: 'aadl_renovation',
    img: promoAadlImg,
    badge: 'تجهيز سكنات عدل والترقوي',
    title: 'تشطيب عصري وديكور بلاكو بلاتر',
    subtitle: 'اتفاق مباشر مع الحرفي بدون عمولة',
    craftFilter: 'دهان'
  },
  {
    id: 'customer_trust',
    img: promoAppImg,
    badge: 'مجاناً 100% للزبائن + 50 نقطة للحرفي',
    title: 'خدمة منزلية سريعة ومضمونة',
    subtitle: 'يتصل بك الحرفي القريب من بلديتك فوراً',
    craftFilter: 'بلومبي'
  }
];

const FEATURED_CRAFTS = [
  { craft: 'بلومبي', icon: '🚿', title: 'بلومبي وترصيص', subtitle: 'إصلاح التسربات وشبكات المياه', color: '#0ea5e9' },
  { craft: 'كهربائي', icon: '⚡', title: 'كهرباء عامة', subtitle: 'تجهيز المنازل وكشف الأعطال', color: '#f59e0b' },
  { craft: 'نجار', icon: '🪚', title: 'نجارة وديكور', subtitle: 'أبواب خشبية ومطابخ عصرية', color: '#d97706' },
  { craft: 'تبريد', icon: '❄️', title: 'تبريد وتكييف', subtitle: 'صيانة المكيفات وشحن الغاز', color: '#38bdf8' },
  { craft: 'بناء', icon: '🧱', title: 'بناء وبلاط', subtitle: 'مقاولات، جبس، رخام وسيراميك', color: '#f97316' },
  { craft: 'دهان', icon: '🎨', title: 'دهان وواجهات', subtitle: 'طلاء عصري ومعالجة التشققات', color: '#ec4899' },
  { craft: 'حداد', icon: '🔨', title: 'حدادة وألمنيوم', subtitle: 'أبواب حديدية ونوافذ وتلحيم', color: '#a78bfa' },
  { craft: 'ميكانيكي', icon: '🔧', title: 'ميكانيك وصيانة', subtitle: 'سيارات، غسالات وثلاجات', color: '#10b981' }
];

export const CraftsHeroVisualCard: React.FC<CraftsHeroVisualCardProps> = ({
  selectedCraft,
  onSelectCraft,
  isDark
}) => {
  return (
    <div className="px-3 space-y-2.5">
      <div
        className={`rounded-3xl border overflow-hidden shadow-md transition ${
          isDark
            ? 'bg-gradient-to-br from-[#062c21] via-[#0c1524] to-[#081c17] border-emerald-500/40 text-white'
            : 'bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-950 border-emerald-500 text-white'
        }`}
      >
        {/* Clean Consumer Header */}
        <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 border-b border-emerald-500/25 bg-black/25">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-xs font-black text-white">
              أقسام الحرف والخدمات المنزلية المعتمدة (58 ولاية)
            </span>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-black flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-amber-300" />
            <span>جودة وموثوقية</span>
          </span>
        </div>

        {/* High-Impact Visual Showcase Cards to Attract Customers & Craftsmen */}
        <div className="p-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2 bg-black/30 border-b border-emerald-500/20">
          {PROMO_SHOWCASE_CARDS.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => onSelectCraft(card.craftFilter)}
              className="group relative h-32 sm:h-36 rounded-2xl overflow-hidden border border-emerald-400/30 text-right shadow-md cursor-pointer focus:outline-none"
            >
              <img
                src={card.img}
                alt={card.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent p-2.5 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-1">
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-black font-black text-[9px] shadow-xs flex items-center gap-1">
                    <CheckCircle2 className="w-2.5 h-2.5" />
                    <span>{card.badge}</span>
                  </span>
                </div>
                <div>
                  <div className="text-xs font-black text-white leading-snug drop-shadow-xs">
                    {card.title}
                  </div>
                  <div className="text-[10px] font-bold text-amber-300 truncate">
                    {card.subtitle}
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Interactive 8 Core Crafts Visual Grid */}
        <div className="p-2.5 bg-black/25">
          <div className="grid grid-cols-4 gap-1.5">
            {FEATURED_CRAFTS.map((item) => {
              const isSelected = selectedCraft === item.craft;
              return (
                <button
                  key={item.craft}
                  type="button"
                  onClick={() =>
                    onSelectCraft(selectedCraft === item.craft ? 'الكل' : item.craft)
                  }
                  className={`p-2 rounded-xl border text-center transition active:scale-95 cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                    isSelected
                      ? 'bg-emerald-500 text-black border-amber-300 shadow-sm'
                      : 'bg-white/5 hover:bg-white/10 text-white border-white/10'
                  }`}
                >
                  <span className="text-lg leading-none">{item.icon}</span>
                  <span className="text-[10px] font-black leading-tight mt-0.5 truncate w-full">
                    {item.title}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
