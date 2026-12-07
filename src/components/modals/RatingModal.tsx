import React, { useState, useEffect } from 'react';
import { X, Star, CheckCircle2, Sparkles, UserCheck } from 'lucide-react';
import { RequestItem, RatingItem, CraftsmanUser } from '../../types';
import { getCraftIcon } from '../../data/constants';

interface RatingModalProps {
  isOpen: boolean;
  onClose: () => void;
  request: RequestItem | null;
  targetCraftsman?: CraftsmanUser | null;
  craftsmen?: CraftsmanUser[];
  existingRating?: RatingItem | null;
  onSubmitRating: (rating: RatingItem) => void;
  isDark: boolean;
}

const QUICK_REVIEW_CHIPS = [
  'عمل متقن والتزام تام بالموعد 🌟',
  'حرفي محترف وسعر معقول جداً 👍',
  'خدمة سريعة ونظيفة أنصح بالتعامل معه',
  'أخلاق عالية وإتقان في العمل بارك الله فيه',
  'إصلاح ممتاز واحترافية في التشخيص'
];

export const RatingModal: React.FC<RatingModalProps> = ({
  isOpen,
  onClose,
  request,
  targetCraftsman,
  craftsmen = [],
  existingRating,
  onSubmitRating,
  isDark
}) => {
  const [stars, setStars] = useState<number>(5);
  const [comment, setComment] = useState<string>('');
  const [craftsmanName, setCraftsmanName] = useState<string>('');
  const [selectedCraftsmanId, setSelectedCraftsmanId] = useState<string>('');
  const [customerName, setCustomerName] = useState<string>('زبون خدّام DZ');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeCraft = request?.craft || targetCraftsman?.craft || 'بلومبي';
  const activeWilaya = request?.wilaya || targetCraftsman?.wilaya || '16 الجزائر';

  const matchingCraftsmen = craftsmen.filter((c) => c.craft === activeCraft);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);

    if (existingRating) {
      setStars(existingRating.stars || 5);
      setComment(existingRating.comment || '');
      setCraftsmanName(existingRating.craftsmanName || '');
      setSelectedCraftsmanId(existingRating.craftsmanId || '');
      setCustomerName(existingRating.customerName || 'زبون خدّام DZ');
      return;
    }

    if (request?.customerRatingStars) {
      setStars(request.customerRatingStars);
    } else {
      setStars(5);
    }
    setComment(request?.customerRatingComment || '');

    if (targetCraftsman) {
      setCraftsmanName(targetCraftsman.name);
      setSelectedCraftsmanId(targetCraftsman.id);
      return;
    }

    const inferredName = (
      request?.agreedByCraftsmanName ||
      request?.revealedByCraftsmanName ||
      ''
    ).trim();

    if (inferredName) {
      setCraftsmanName(inferredName);
      const found = craftsmen.find(
        (c) => c.name.trim() === inferredName || c.name.includes(inferredName)
      );
      setSelectedCraftsmanId(found?.id || '');
    } else if (matchingCraftsmen.length > 0) {
      setCraftsmanName(matchingCraftsmen[0].name);
      setSelectedCraftsmanId(matchingCraftsmen[0].id);
    } else {
      setCraftsmanName(`حرفي ${activeCraft}`);
      setSelectedCraftsmanId('');
    }
  }, [isOpen, request, targetCraftsman, existingRating, activeCraft]);

  if (!isOpen || (!request && !targetCraftsman)) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const trimmedComment = comment.trim();
    if (!trimmedComment) {
      setErrorMsg('يرجى كتابة تعليق قصير عن جودة عمل الحرفي أو اختيار أحد التعليقات السريعة.');
      return;
    }

    const finalCraftsmanName = craftsmanName.trim() || targetCraftsman?.name || `حرفي ${activeCraft}`;
    const matchedCr =
      craftsmen.find((c) => c.id === selectedCraftsmanId) ||
      craftsmen.find(
        (c) =>
          c.name.trim() === finalCraftsmanName ||
          (c.craft === activeCraft && c.name.includes(finalCraftsmanName))
      );

    const newRating: RatingItem = {
      id: existingRating?.id || `rt_${Date.now()}`,
      requestId: request?.id || `req_direct_${Date.now()}`,
      craftsmanId: matchedCr?.id || targetCraftsman?.id || selectedCraftsmanId || undefined,
      craft: activeCraft,
      wilaya: activeWilaya,
      stars,
      comment: trimmedComment.slice(0, 300),
      createdAt: Date.now(),
      customerPhone: request?.phone || '0550000000',
      customerName: customerName.trim() || 'زبون خدّام DZ',
      craftsmanName: finalCraftsmanName,
      requestTitle: request?.title || `خدمة ${activeCraft} (${activeWilaya})`
    };

    onSubmitRating(newRating);
    setComment('');
    setErrorMsg(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        className={`w-full max-w-md rounded-3xl border shadow-2xl overflow-hidden p-5 space-y-4 animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto ${
          isDark ? 'bg-[#151928] border-gray-800 text-white' : 'bg-white border-gray-300 text-black'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-amber-500 text-black font-bold flex items-center justify-center shadow-xs">
              <Star className="w-5 h-5 fill-black" />
            </div>
            <div>
              <h3 className={`font-black text-sm ${isDark ? 'text-white' : 'text-black'}`}>
                تقييم الحرفي بالنجوم بعد إتمام العمل
              </h3>
              <p className={`text-[11px] font-bold ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>
                يظهر تقييمك وتعليقك مباشرة في الملف المهني للحرفي ⭐
              </p>
            </div>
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

        {/* Completed Work Summary Banner */}
        {request && (
          <div
            className={`p-3 rounded-2xl border flex items-center justify-between gap-2 ${
              isDark
                ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                : 'bg-emerald-50 border-emerald-300 text-emerald-950'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-black truncate">{request.title}</div>
                <div className="text-[10px] font-bold opacity-85">
                  {getCraftIcon(request.craft)} {request.craft} • {request.wilaya}
                </div>
              </div>
            </div>
            <span className="text-[10px] font-black px-2 py-0.5 rounded-lg bg-emerald-600 text-white shrink-0">
              تم إتمام العمل ✓
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {/* Interactive 1-5 Star Selector */}
          <div
            className={`flex flex-col items-center justify-center py-3 px-4 rounded-2xl border ${
              isDark ? 'bg-gray-800/70 border-gray-700' : 'bg-amber-50/70 border-amber-300'
            }`}
          >
            <div className="text-[11px] font-black mb-1.5 opacity-90">
              اختر عدد النجوم لتقييم جودة عمل الحرفي:
            </div>
            <div className="flex items-center gap-2 mb-1.5" dir="ltr">
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStars(s)}
                  className="p-1.5 rounded-xl transition transform hover:scale-110 active:scale-125 cursor-pointer"
                >
                  <Star
                    className={`w-8 h-8 transition-colors ${
                      s <= stars
                        ? 'fill-amber-400 text-amber-400 drop-shadow-xs'
                        : isDark
                        ? 'text-gray-600'
                        : 'text-gray-300'
                    }`}
                  />
                </button>
              ))}
            </div>
            <span className="text-xs font-black px-3 py-0.5 rounded-full bg-amber-500 text-black">
              {stars === 5
                ? '5 نجوم — ممتاز واحترافي جداً 🌟'
                : stars === 4
                ? '4 نجوم — جيد جداً وموثوق 👍'
                : stars === 3
                ? '3 نجوم — عمل مقبول 👌'
                : stars === 2
                ? 'نجمتان — دون المتوسط ⚠️'
                : 'نجمة واحدة — ضعيف 👎'}
            </span>
          </div>

          {/* Craftsman Name / Selector */}
          <div className="space-y-1.5">
            <label
              className={`block text-xs font-black flex items-center gap-1 ${
                isDark ? 'text-white' : 'text-black'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>الحرفي الذي أنجز العمل (يُعرض التقييم في ملفه):</span>
            </label>

            {matchingCraftsmen.length > 0 && !targetCraftsman && (
              <div className="flex items-center gap-1.5 flex-wrap pb-1">
                {matchingCraftsmen.slice(0, 5).map((cr) => {
                  const isSelected =
                    selectedCraftsmanId === cr.id || craftsmanName.trim() === cr.name.trim();
                  return (
                    <button
                      key={cr.id}
                      type="button"
                      onClick={() => {
                        setCraftsmanName(cr.name);
                        setSelectedCraftsmanId(cr.id);
                      }}
                      className={`px-2.5 py-1 rounded-xl text-[10px] font-black border transition cursor-pointer flex items-center gap-1 ${
                        isSelected
                          ? 'bg-emerald-600 text-white border-emerald-500 shadow-2xs'
                          : isDark
                          ? 'bg-gray-800 border-gray-700 text-gray-200 hover:bg-gray-700'
                          : 'bg-gray-100 border-gray-300 text-gray-800 hover:bg-gray-200'
                      }`}
                    >
                      <span>👷 {cr.name}</span>
                      <span className="text-[9px] opacity-85">({cr.baseAvg.toFixed(1)}★)</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={craftsmanName}
                onChange={(e) => setCraftsmanName(e.target.value)}
                placeholder="اسم الحرفي المنفذ..."
                className={`w-full h-10 px-3 rounded-xl border text-xs font-bold outline-none ${
                  isDark
                    ? 'bg-gray-800 border-gray-700 text-white'
                    : 'bg-white border-gray-300 text-black shadow-2xs'
                }`}
              />
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="اسمك كزبون (اختياري)..."
                className={`w-full h-10 px-3 rounded-xl border text-xs font-bold outline-none ${
                  isDark
                    ? 'bg-gray-800 border-gray-700 text-white'
                    : 'bg-white border-gray-300 text-black shadow-2xs'
                }`}
              />
            </div>
          </div>

          {/* Short Comment + Quick Review Chips */}
          <div className="space-y-1.5">
            <label className={`block text-xs font-black ${isDark ? 'text-white' : 'text-black'}`}>
              كتابة تعليق قصير عن عمل الحرفي *
            </label>

            {/* Quick 1-Tap Short Comments */}
            <div className="flex items-center gap-1 flex-wrap">
              {QUICK_REVIEW_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setComment(chip)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                    comment === chip
                      ? 'bg-amber-500 text-black border-amber-500 font-black'
                      : isDark
                      ? 'bg-gray-800/90 border-gray-700 text-gray-200 hover:bg-gray-700'
                      : 'bg-gray-100 border-gray-300 text-gray-800 hover:bg-gray-200'
                  }`}
                >
                  {chip}
                </button>
              ))}
            </div>

            <textarea
              required
              rows={3}
              maxLength={300}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="اكتب تعليقاً قصيراً: هل التزم بالموعد؟ هل كان العمل متقناً؟..."
              className={`w-full p-3 rounded-xl border text-xs font-bold outline-none ${
                isDark
                  ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-400'
                  : 'bg-white border-gray-300 text-black placeholder-gray-500 shadow-2xs'
              }`}
            />
          </div>

          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-red-500/15 border border-red-500/40 text-red-600 dark:text-red-400 text-xs font-black">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            className="w-full h-11 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-400 text-black font-black text-xs shadow-md hover:brightness-105 transition flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 fill-black" />
            <span>نشر التقييم بالنجوم وإظهاره في ملف الحرفي ✓</span>
          </button>
        </form>
      </div>
    </div>
  );
};
