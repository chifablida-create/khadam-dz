import React from 'react';
import {
  X,
  Star,
  MapPin,
  ShieldCheck,
  Award,
  MessageCircle,
  Clock,
  CheckCircle2,
  PlusCircle,
  Camera,
  Lock,
  ZoomIn,
  Wrench
} from 'lucide-react';
import { CraftsmanUser, RatingItem, RequestItem } from '../../types';
import { formatRelativeTime } from '../../data/constants';
import { resolveSafeImageSrc } from '../../utils/imageCompressor';
import { RealAvatar } from '../RealAvatar';
import { getRealCraftsmanAvatar, getRealCustomerAvatar } from '../../utils/avatarResolver';

interface CraftsmanProfileModalProps {
  craftsman: CraftsmanUser | null;
  onClose: () => void;
  ratings: RatingItem[];
  requests: RequestItem[];
  onRateCraftsman: (craftsman: CraftsmanUser) => void;
  isDark: boolean;
}

export function getCraftsmanReviewsList(
  craftsman: CraftsmanUser,
  ratings: RatingItem[],
  requests: RequestItem[]
): RatingItem[] {
  const normName = craftsman.name.trim();
  const seenIds = new Set<string>();
  const matched: RatingItem[] = [];

  for (const rt of ratings) {
    if (!rt) continue;
    const isIdMatch = Boolean(rt.craftsmanId && rt.craftsmanId === craftsman.id);
    const isNameMatch =
      Boolean(rt.craftsmanName) &&
      (rt.craftsmanName.trim() === normName ||
        normName.includes(rt.craftsmanName.trim()) ||
        rt.craftsmanName.trim().includes(normName));
    const isCraftFallbackMatch =
      rt.craft === craftsman.craft &&
      (rt.craftsmanName === `حرفي ${craftsman.craft}` || rt.craftsmanName === 'الحرفي المنفذ');

    if (isIdMatch || isNameMatch || isCraftFallbackMatch) {
      seenIds.add(rt.id);
      if (rt.requestId) seenIds.add(`req_${rt.requestId}`);
      matched.push(rt);
    }
  }

  // Also include ratings stored directly on completed requests for this craftsman
  for (const req of requests) {
    if (!req || !req.customerRatingStars || !req.customerRatingComment) continue;
    if (seenIds.has(`req_${req.id}`)) continue;
    const reqCrName = (req.agreedByCraftsmanName || req.revealedByCraftsmanName || '').trim();
    const isReqNameMatch =
      Boolean(reqCrName) &&
      (reqCrName === normName || normName.includes(reqCrName) || reqCrName.includes(normName));

    if (isReqNameMatch) {
      seenIds.add(`req_${req.id}`);
      matched.push({
        id: `rt_req_${req.id}`,
        requestId: req.id,
        craftsmanId: craftsman.id,
        craftsmanName: craftsman.name,
        craft: req.craft,
        wilaya: req.wilaya,
        stars: req.customerRatingStars,
        comment: req.customerRatingComment,
        customerPhone: req.phone,
        customerName: 'زبون خدّام DZ',
        requestTitle: req.title,
        createdAt: req.customerRatedAt || req.createdAt
      });
    }
  }

  return matched.sort((a, b) => b.createdAt - a.createdAt);
}

export const CraftsmanProfileModal: React.FC<CraftsmanProfileModalProps> = ({
  craftsman,
  onClose,
  ratings,
  requests,
  onRateCraftsman,
  isDark
}) => {
  const [lightboxItem, setLightboxItem] = React.useState<{ src: string; caption?: string } | null>(null);

  if (!craftsman) return null;

  const displayCraft = !craftsman.craft || craftsman.craft === 'سباك' ? 'بلومبي' : craftsman.craft;
  const displayName = String(craftsman.name || '').replace(/سباك/g, 'بلومبي');
  const displayBio = String(craftsman.bio || '').replace(/سباك/g, 'بلومبي');
  const craftsmanReviews = getCraftsmanReviewsList(craftsman, ratings, requests);

  const displayAvg =
    craftsmanReviews.length > 0
      ? Number(
          (
            (craftsman.baseAvg * Math.max(1, craftsman.baseCount - craftsmanReviews.length) +
              craftsmanReviews.reduce((acc, r) => acc + r.stars, 0)) /
            Math.max(1, craftsman.baseCount, craftsmanReviews.length)
          ).toFixed(1)
        )
      : Number((craftsman.baseAvg || 4.8).toFixed(1));

  const displayCount = Math.max(craftsman.baseCount || 1, craftsmanReviews.length);

  const badgeLabel =
    displayAvg > 4.8
      ? { text: 'وسام الحرفي الذهبي', cls: 'bg-amber-400 text-black' }
      : displayAvg >= 4.5
      ? { text: 'وسام الحرفي الفضي', cls: 'bg-slate-200 text-slate-900' }
      : { text: 'حرفي معتمد', cls: 'bg-emerald-600 text-white' };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className={`w-full max-w-md rounded-t-3xl sm:rounded-3xl border shadow-2xl overflow-hidden flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-200 max-h-[88vh] ${
          isDark ? 'bg-[#151928] border-gray-800 text-white' : 'bg-white border-gray-300 text-black'
        }`}
      >
        {/* Top Bar */}
        <div
          className={`p-4 border-b flex items-center justify-between ${
            isDark ? 'border-gray-800 bg-[#111522]' : 'border-gray-200 bg-gray-50'
          }`}
        >
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-500" />
            <h3 className="font-black text-sm">الملف المهني للحرفي وتقييمات الزبائن</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`w-8 h-8 rounded-full border flex items-center justify-center cursor-pointer ${
              isDark
                ? 'border-gray-700 text-white hover:bg-gray-800'
                : 'border-gray-300 text-black hover:bg-gray-100'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-4 overflow-y-auto">
          {/* Craftsman Identity Card */}
          <div
            className={`p-4 rounded-2xl border space-y-3 ${
              isDark ? 'bg-gray-900/80 border-gray-800' : 'bg-gray-50 border-gray-200'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <RealAvatar
                  src={getRealCraftsmanAvatar(displayCraft, craftsman.avatarUrl, craftsman.avatarMediaUrl)}
                  alt={displayName}
                  fallbackType="craftsman"
                  className="w-14 h-14 rounded-2xl object-cover shadow-sm ring-2 ring-emerald-500/40 shrink-0"
                />
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h2 className="text-base font-black">{displayName}</h2>
                    {craftsman.isVerified !== false && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-black px-1.5 py-0.5 rounded-full bg-emerald-600 text-white">
                        <ShieldCheck className="w-3 h-3" />
                        <span>موثق DZ</span>
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap mt-1">
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${badgeLabel.cls}`}>
                      <Award className="w-3 h-3" />
                      <span>{badgeLabel.text}</span>
                    </span>
                    <span className="text-xs font-bold flex items-center gap-0.5">
                      <MapPin className="w-3 h-3 text-red-600" />
                      <span>{craftsman.wilaya || '16 الجزائر'}</span>
                    </span>
                  </div>
                  <div className="text-[11px] font-bold opacity-85 mt-1">
                    التخصص: <strong className="font-black text-emerald-500">{displayCraft}</strong>
                    {craftsman.experience ? ` • خبرة ${craftsman.experience}` : ''}
                  </div>
                </div>
              </div>

              {/* Overall Star Score Pill */}
              <div className="flex flex-col items-center px-3 py-2 rounded-2xl bg-amber-500/15 border border-amber-400/50 shrink-0">
                <div className="flex items-center gap-1 text-amber-500 font-black text-base">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  <span>{displayAvg.toFixed(1)}</span>
                </div>
                <span className="text-[10px] font-bold opacity-80">{displayCount} تقييم</span>
              </div>
            </div>

            {displayBio && (
              <p
                className={`text-xs font-bold p-2.5 rounded-xl border leading-relaxed ${
                  isDark ? 'bg-gray-800/70 border-gray-700 text-gray-200' : 'bg-white border-gray-200 text-gray-800'
                }`}
              >
                {displayBio}
              </p>
            )}

            {/* Protected Craftsman Phone Notice & Rate Button */}
            <div className="flex items-center gap-2 pt-1">
              <div
                className={`flex-1 h-9 px-3 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 ${
                  isDark ? 'bg-gray-800 border-gray-700 text-gray-300' : 'bg-slate-100 border-slate-200 text-slate-700'
                }`}
              >
                <Lock className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>رقم الحرفي مخفي (أضف طلبك ليتصل بك)</span>
              </div>
              <button
                type="button"
                onClick={() => onRateCraftsman(craftsman)}
                className="h-9 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs flex items-center justify-center gap-1 shadow-2xs cursor-pointer shrink-0"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>قيّم الحرفي</span>
              </button>
            </div>
          </div>

          {/* Read-only Craftsman Work Showcase Portfolio */}
          {(() => {
            const workPhotos = (Array.isArray(craftsman.workPhotos) ? craftsman.workPhotos : [])
              .map((p) => ({
                ...p,
                resolvedSrc: resolveSafeImageSrc(p.imageUrl, p.mediaUrl)
              }))
              .filter((p) => Boolean(p.resolvedSrc))
              .sort((a, b) => a.slotIndex - b.slotIndex)
              .slice(0, 3);

            return (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-emerald-500" />
                    <h4 className="font-black text-xs sm:text-sm">
                      معرض أعمال الحرفي ({workPhotos.length})
                    </h4>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold opacity-75">
                    <Lock className="w-3 h-3 text-emerald-500" />
                    <span>موثقة من الحرفي</span>
                  </span>
                </div>

                {workPhotos.length === 0 ? (
                  <div
                    className={`p-3.5 rounded-2xl border text-center text-[11px] font-bold ${
                      isDark
                        ? 'bg-gray-900/50 border-gray-800 text-gray-400'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    لم يضف الحرفي صور أعمال بعد في ملفه الشخصي.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {workPhotos.map((wp) => (
                      <div
                        key={wp.id}
                        className={`rounded-2xl border overflow-hidden ${
                          isDark ? 'bg-gray-900/80 border-gray-800' : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="relative">
                          <img
                            src={wp.resolvedSrc}
                            alt={wp.caption || `عمل ${displayName}`}
                            onClick={() =>
                              setLightboxItem({ src: wp.resolvedSrc, caption: wp.caption })
                            }
                            className="w-full h-48 object-cover cursor-pointer"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setLightboxItem({ src: wp.resolvedSrc, caption: wp.caption })
                            }
                            className="absolute bottom-2 left-2 px-2 py-1 rounded-lg bg-black/65 text-white text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <ZoomIn className="w-3 h-3" />
                            <span>تكبير</span>
                          </button>
                        </div>
                        {wp.caption && (
                          <div className="p-2.5 text-xs font-bold leading-relaxed">
                            {wp.caption}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Customer Reviews & Short Comments Section */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <MessageCircle className="w-4 h-4 text-amber-500" />
                <h4 className="font-black text-xs sm:text-sm">
                  تقييمات وتعليقات الزبائن بعد إتمام العمل ({craftsmanReviews.length})
                </h4>
              </div>
              <button
                type="button"
                onClick={() => onRateCraftsman(craftsman)}
                className="text-[11px] font-black text-amber-500 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                <span>إضافة تقييم جديد</span>
              </button>
            </div>

            {craftsmanReviews.length === 0 ? (
              <div
                className={`p-5 rounded-2xl border text-center space-y-2 ${
                  isDark ? 'bg-gray-900/60 border-gray-800 text-gray-300' : 'bg-gray-50 border-gray-200 text-gray-700'
                }`}
              >
                <div className="w-10 h-10 mx-auto rounded-full bg-amber-500/15 text-amber-500 flex items-center justify-center">
                  <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
                </div>
                <div className="text-xs font-black">لا توجد تعليقات مكتوبة بعد لهذا الحرفي</div>
                <p className="text-[11px] font-bold opacity-80">
                  كن أول زبون يضع تقييماً بالنجوم وتعليقاً قصيراً بعد إتمام العمل مع {displayName}!
                </p>
                <button
                  type="button"
                  onClick={() => onRateCraftsman(craftsman)}
                  className="mt-1 px-4 py-2 rounded-xl bg-amber-500 text-black font-black text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Star className="w-3.5 h-3.5 fill-black" />
                  <span>إضافة تقييم بالنجوم الآن</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {craftsmanReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className={`p-3 rounded-2xl border space-y-1.5 ${
                      isDark
                        ? 'bg-gray-900/75 border-gray-800 text-white'
                        : 'bg-amber-50/40 border-amber-200 text-black'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <RealAvatar
                          src={getRealCustomerAvatar()}
                          alt={rev.customerName || 'زبون موثق'}
                          fallbackType="customer"
                          className="w-6 h-6 rounded-full object-cover ring-1 ring-sky-500/30 shrink-0"
                        />
                        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-500 text-[11px] font-black">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`w-3 h-3 ${
                                i < rev.stars ? 'fill-amber-400 text-amber-400' : 'text-gray-400 opacity-40'
                              }`}
                            />
                          ))}
                          <span className="mr-1">{rev.stars}.0</span>
                        </span>
                        <span className="text-[11px] font-black">
                          {rev.customerName || 'زبون موثق'}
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
                      <div className="text-[10px] font-bold opacity-75 flex items-center gap-2 pt-0.5">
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
        </div>
      </div>

      {lightboxItem && (
        <div
          onClick={() => setLightboxItem(null)}
          className="fixed inset-0 z-[70] bg-black/90 flex items-center justify-center p-4"
        >
          <div onClick={(e) => e.stopPropagation()} className="max-w-md w-full space-y-3 text-center">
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
              alt={lightboxItem.caption || 'صورة عمل الحرفي'}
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
