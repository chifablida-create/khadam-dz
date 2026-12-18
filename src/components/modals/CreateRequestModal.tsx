import React, { useState, useRef } from 'react';
import { X, Flame, Check, Camera, Image as ImageIcon, Trash2, Wrench } from 'lucide-react';
import { RequestItem } from '../../types';
import { CRAFTS_LIST, WILAYAS_DZ } from '../../data/constants';
import { isCraftsmanAdInCustomerFeed } from '../../supabase.js';
import { uploadKhadamImage } from '../../utils/imageCompressor';
import { RealAvatar } from '../RealAvatar';
import { getRealCustomerAvatar } from '../../utils/avatarResolver';
import { useLanguage, translateCraft, translateWilaya } from '../../utils/i18n';

interface CreateRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateRequest: (req: RequestItem) => void;
  onSwitchToCraftsmanRegister?: () => void;
  isDark: boolean;
}

export const CreateRequestModal: React.FC<CreateRequestModalProps> = ({
  isOpen,
  onClose,
  onCreateRequest,
  onSwitchToCraftsmanRegister,
  isDark
}) => {
  const { lang, tr } = useLanguage();
  const [craft, setCraft] = useState<string>('بلومبي');
  const [wilaya, setWilaya] = useState<string>('16 الجزائر');
  const [title, setTitle] = useState<string>('');
  const [desc, setDesc] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [priority, setPriority] = useState<boolean>(false);
  const [photoUrl, setPhotoUrl] = useState<string>('');
  const [photoMediaUrl, setPhotoMediaUrl] = useState<string>('');
  const [isUploadingPhoto, setIsUploadingPhoto] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setIsUploadingPhoto(true);
    try {
      const res = await uploadKhadamImage(file);
      setPhotoUrl(res.dataUrl);
      setPhotoMediaUrl(res.mediaUrl || '');
    } catch (err: any) {
      setErrorMsg(err?.message || 'تعذر تجهيز الصورة، يرجى اختيار صورة أخرى.');
    } finally {
      setIsUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const normalizedInput = phone
      .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
      .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
      .trim();
    let cleanDigits = normalizedInput.replace(/\D/g, '').replace(/^(?:00)?2130?/, '0');
    if (/^[567]\d{8}$/.test(cleanDigits)) {
      cleanDigits = `0${cleanDigits}`;
    }
    if (!title.trim() || !desc.trim() || !normalizedInput) {
      setErrorMsg(tr('يرجى ملء جميع الحقول المطلوبة ورقم الهاتف.', 'Veuillez remplir tous les champs requis et le numéro.'));
      return;
    }
    if (!/^0[2-7]\d{7,8}$/.test(cleanDigits) && cleanDigits.length < 9) {
      setErrorMsg(tr('يرجى إدخال رقم هاتف جزائري صحيح (مثال: 0550123456).', 'Veuillez saisir un numéro algérien valide (ex: 0550123456).'));
      return;
    }
    if (isCraftsmanAdInCustomerFeed({ title: title.trim(), desc: desc.trim() })) {
      setErrorMsg(
        tr(
          '⚠️ هذه الصفحة خاصة بطلبات الزبائن فقط! الحرفي لا يجب أن يُنشر هنا ولا يُكشف بالنقاط. إذا كنت حرفياً يرجى التسجيل في قسم (حسابي).',
          '⚠️ Cet espace est réservé aux demandes clients uniquement. Les artisans doivent s’inscrire dans (Compte).'
        )
      );
      return;
    }

    const newReq: RequestItem = {
      id: `r_${Date.now()}`,
      craft,
      wilaya,
      title: title.trim(),
      desc: desc.trim(),
      phone: cleanDigits,
      createdAt: Date.now(),
      priority,
      status: 'open',
      isCustomerOwn: true,
      ...(photoUrl ? { photoUrl } : {}),
      ...(photoMediaUrl ? { photoMediaUrl } : {})
    };

    onCreateRequest(newReq);
    setTitle('');
    setDesc('');
    setPhone('');
    setPriority(false);
    setPhotoUrl('');
    setPhotoMediaUrl('');
    setErrorMsg(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className={`w-full max-w-md rounded-t-3xl sm:rounded-3xl border shadow-2xl overflow-hidden max-h-[90vh] flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-200 ${
          isDark ? 'bg-[#151928] border-gray-800 text-white' : 'bg-white border-gray-300 text-black'
        }`}
      >
        {/* Header */}
        <div className={`p-4 border-b flex items-center justify-between ${
          isDark ? 'border-gray-800 bg-[#121624]' : 'border-gray-200 bg-gray-50'
        }`}>
          <div className="flex items-center gap-2.5">
            <RealAvatar
              src={getRealCustomerAvatar()}
              alt={tr('زبون', 'Client')}
              fallbackType="customer"
              className="w-10 h-10 rounded-full object-cover ring-2 ring-emerald-500/40 shrink-0"
            />
            <div>
              <h3 className={`font-black text-sm leading-tight ${isDark ? 'text-white' : 'text-black'}`}>
                {tr('إضافة طلب زبون جديد (خاص بالزبائن فقط)', 'Nouvelle demande client')}
              </h3>
              <p className={`text-[11px] font-bold ${isDark ? 'text-gray-300' : 'text-gray-900'}`}>
                {tr('مجاناً للزبون فقط لطلب حرفي • يمنع نشر إعلانات الحرفيين هنا', 'Gratuit pour trouver un artisan • Annonces artisans interdites ici')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`w-8 h-8 rounded-full border flex items-center justify-center ${
              isDark ? 'border-gray-700 text-white hover:bg-gray-800' : 'border-gray-300 text-black hover:bg-gray-100'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 overflow-y-auto space-y-3.5 flex-1">
          <div
            className={`p-3 rounded-2xl border space-y-2 ${
              isDark
                ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                : 'bg-emerald-50 border-emerald-300 text-emerald-950'
            }`}
          >
            <div className="text-[11px] font-black leading-relaxed">
              {tr(
                'هذه الاستمارة خاصة بالزبائن فقط لطلب خدمة أو تصليح، ويُمنع تماماً نشر إعلانات الحرفيين هنا.',
                'Ce formulaire est réservé aux clients pour demander un service ou dépannage.'
              )}
            </div>
            {onSwitchToCraftsmanRegister && (
              <button
                type="button"
                onClick={onSwitchToCraftsmanRegister}
                className="w-full py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-[11px] font-black transition cursor-pointer shadow-xs flex items-center justify-center gap-1.5"
              >
                <Wrench className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {tr('هل أنت حرفي؟ اضغط هنا للتسجيل كحرفي (+50ن مجاناً)', 'Vous êtes artisan ? Inscrivez-vous ici (+50 pts offerts)')}
                </span>
              </button>
            )}
          </div>
          {/* Craft & Wilaya */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className={`block text-xs font-black mb-1 ${isDark ? 'text-white' : 'text-black'}`}>
                {tr('الحرفة المطلوبة *', 'Métier demandé *')}
              </label>
              <select
                value={craft}
                onChange={(e) => setCraft(e.target.value)}
                className={`w-full h-10 px-3 rounded-xl border text-xs font-black appearance-none outline-none ${
                  isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-black shadow-xs'
                }`}
              >
                {CRAFTS_LIST.map((c) => (
                  <option key={c} value={c} className={isDark ? 'bg-gray-800 text-white' : 'bg-white text-black'}>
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
                className={`w-full h-10 px-3 rounded-xl border text-xs font-black appearance-none outline-none ${
                  isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-black shadow-xs'
                }`}
              >
                {WILAYAS_DZ.map((w) => (
                  <option key={w} value={w} className={isDark ? 'bg-gray-800 text-white' : 'bg-white text-black'}>
                    {translateWilaya(w, lang)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Title */}
          <div>
            <label className={`block text-xs font-black mb-1 ${isDark ? 'text-white' : 'text-black'}`}>
              {tr('عنوان الطلب باختصار *', 'Titre de la demande *')}
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={tr('مثال: تصليح تسريب ماء في المطبخ، صيانة مكيف كوندور...', 'Ex: Fuite d’eau cuisine, entretien climatiseur...')}
              className={`w-full h-10 px-3.5 rounded-xl border text-xs font-bold outline-none ${
                isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-black shadow-xs'
              }`}
            />
          </div>

          {/* Description */}
          <div>
            <label className={`block text-xs font-black mb-1 ${isDark ? 'text-white' : 'text-black'}`}>
              {tr('شرح المشكل أو العمل المطلوب *', 'Description du besoin *')}
            </label>
            <textarea
              required
              rows={3}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder={tr('صف المشكل بالتفصيل، العنوان بالتحديد (الحي/البلدية)، والوقت المناسب لك...', 'Décrivez le problème, le quartier/commune et vos disponibilités...')}
              className={`w-full p-3 rounded-xl border text-xs font-bold outline-none ${
                isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-black shadow-xs'
              }`}
            />
          </div>

          {/* Phone */}
          <div>
            <label className={`block text-xs font-black mb-1 ${isDark ? 'text-white' : 'text-black'}`}>
              {tr('رقم الهاتف للتواصل *', 'Numéro de téléphone *')}
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0550 12 34 56 / 0661..."
              className={`w-full h-10 px-3.5 rounded-xl border text-xs font-mono font-black outline-none dir-ltr ${
                isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-black shadow-xs'
              }`}
            />
            <span className={`text-[10px] font-bold mt-1 block ${isDark ? 'text-gray-300' : 'text-gray-800'}`}>
              {tr('سيظهر رقمك فقط للحرفيين المعتمدين الراغبين في أداء الخدمة.', 'Votre numéro sera visible uniquement par les artisans vérifiés.')}
            </span>
          </div>

          {/* Optional Problem Photo Upload */}
          <div
            className={`p-3 rounded-2xl border space-y-2 ${
              isDark ? 'bg-gray-900/60 border-gray-700' : 'bg-slate-50 border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <label className={`text-xs font-black flex items-center gap-1.5 ${isDark ? 'text-white' : 'text-black'}`}>
                <Camera className="w-4 h-4 text-sky-500" />
                <span>{tr('صورة للمشكل (إختيارية للزبون)', 'Photo du problème (optionnelle pour le client)')}</span>
              </label>
              {photoUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setPhotoUrl('');
                    setPhotoMediaUrl('');
                  }}
                  className="text-[11px] font-black text-rose-600 dark:text-rose-400 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{tr('إزالة', 'Supprimer')}</span>
                </button>
              )}
            </div>
            <p className={`text-[10px] font-bold ${isDark ? 'text-amber-300/90' : 'text-amber-800'}`}>
              {tr('اختيارية للزبون — ويمنع وضع رقم هاتف داخل الصورة (تُرفض وتُحذف تلقائياً).', 'Optionnelle pour le client — Aucun numéro de téléphone autorisé sur la photo.')}
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoSelect}
              className="hidden"
            />

            {photoUrl ? (
              <div className="space-y-2">
                <div className="relative rounded-xl overflow-hidden border border-slate-300 dark:border-gray-700 bg-black/5">
                  <img
                    src={photoUrl}
                    alt="Photo"
                    className="w-full max-h-48 object-cover"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploadingPhoto}
                  className={`w-full py-2 rounded-xl border text-[11px] font-black transition cursor-pointer ${
                    isDark
                      ? 'bg-gray-800 border-gray-700 text-sky-300 hover:bg-gray-700'
                      : 'bg-white border-slate-300 text-sky-700 hover:bg-slate-100'
                  }`}
                >
                  {tr('تغيير الصورة المختارة', 'Changer la photo')}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploadingPhoto}
                className={`w-full py-3 px-3 rounded-xl border-2 border-dashed flex items-center justify-center gap-2 text-xs font-black transition cursor-pointer ${
                  isDark
                    ? 'border-gray-700 bg-gray-800/60 text-gray-200 hover:border-sky-500'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-sky-500'
                }`}
              >
                <ImageIcon className="w-4 h-4 text-sky-500" />
                <span>
                  {isUploadingPhoto
                    ? tr('جارٍ ضغط وتجهيز الصورة...', 'Traitement de la photo...')
                    : tr('إرفاق صورة توضيحية (إختياري للزبون)', 'Ajouter une photo (optionnel)')}
                </span>
              </button>
            )}
          </div>

          {/* Priority Checkbox */}
          <div
            onClick={() => setPriority(!priority)}
            className={`p-3 rounded-xl border cursor-pointer flex items-center justify-between transition ${
              priority
                ? 'bg-amber-500 text-black border-amber-500 font-black'
                : isDark
                ? 'bg-gray-800/80 border-gray-700 text-white'
                : 'bg-gray-50 border-gray-300 text-black'
            }`}
          >
            <div className="flex items-center gap-2">
              <Flame className={`w-4 h-4 ${priority ? 'fill-black text-black' : 'text-amber-500'}`} />
              <div>
                <div className="font-black text-xs">{tr('طلب عاجل ومستعجل', 'Demande urgente')}</div>
                <div className={`text-[10px] font-bold ${priority ? 'text-black' : isDark ? 'text-gray-300' : 'text-gray-800'}`}>
                  {tr('تمييز الطلب بلون برتقالي لجذب الحرفيين في أسرع وقت', 'Mettre en avant votre demande')}
                </div>
              </div>
            </div>
            <div className={`w-5 h-5 rounded-md border flex items-center justify-center ${
              priority ? 'bg-black border-black text-white' : 'border-gray-500'
            }`}>
              {priority && <Check className="w-3.5 h-3.5 stroke-[3]" />}
            </div>
          </div>

          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/40 text-red-600 dark:text-red-400 text-xs font-black">
              {errorMsg}
            </div>
          )}

          {/* Submit button */}
          <div className="pt-2">
            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 text-white font-black text-xs shadow-md hover:from-emerald-700 hover:to-green-700 transition cursor-pointer"
            >
              {tr('نشر الطلب الآن مجاناً ✓', 'Publier gratuitement ✓')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
