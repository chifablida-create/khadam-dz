import React, { useState } from 'react';
import { Phone, MessageSquare, CheckCircle2, Clock, Star, AlertTriangle, MapPin, Plus, Calendar, Download, Award, Send, ShieldAlert, Camera, ZoomIn, X, Lock, ClipboardList, Trash2, RefreshCw } from 'lucide-react';
import { DialogueChannel, RequestItem, RatingItem } from '../types';
import { formatRelativeTime } from '../data/constants';
import { getMessageChannel, parseDialogueMessages } from '../utils/dialogueHelper';
import { resolveSafeImageSrc, uploadKhadamImage } from '../utils/imageCompressor';
import { RealAvatar } from './RealAvatar';
import { getRealCraftsmanAvatar, getRealCustomerAvatar } from '../utils/avatarResolver';
import { useLanguage, translateCraft, translateWilaya } from '../utils/i18n';
import {
  resolveAgreementScheduledTimestamp,
  formatScheduledAppointmentAr,
  getAppointmentCountdownInfo,
  buildGoogleCalendarUrl,
  downloadAppointmentIcsFile
} from '../utils/appointmentScheduler';

interface OrdersViewProps {
  userMode: 'craftsman' | 'customer';
  craftsmanName?: string;
  requests: RequestItem[];
  revealedSet: Set<string>;
  myCustomerRequestIds?: string[];
  ratings: RatingItem[];
  onOpenCreateModal: () => void;
  onSwitchToCustomerMode?: () => void;
  onUpdateRequestPhoto?: (
    requestId: string,
    action: 'save' | 'delete',
    payload?: { photoUrl?: string; photoMediaUrl?: string }
  ) => Promise<boolean> | boolean;
  onOpenRatingModal: (req: RequestItem) => void;
  onOpenComplaintModal: (req: RequestItem) => void;
  onToggleCompleteOrder: (reqId: string) => void;
  onToggleAgreeOrder?: (req: RequestItem) => void;
  onOpenCraftsmanProfileByName?: (name: string, craft: string) => void;
  onSendDialogueMessage?: (
    req: RequestItem,
    sender: 'customer' | 'craftsman' | 'admin' | 'bot',
    senderName: string,
    text: string,
    channel?: DialogueChannel
  ) => void;
  onSelectRequest?: (req: RequestItem) => void;
  isDark: boolean;
}

export const OrdersView: React.FC<OrdersViewProps> = ({
  userMode,
  craftsmanName = '',
  requests,
  revealedSet,
  myCustomerRequestIds = [],
  ratings,
  onOpenCreateModal,
  onSwitchToCustomerMode,
  onUpdateRequestPhoto,
  onOpenRatingModal,
  onOpenComplaintModal,
  onToggleCompleteOrder,
  onToggleAgreeOrder,
  onOpenCraftsmanProfileByName,
  onSendDialogueMessage,
  onSelectRequest,
  isDark
}) => {
  const { lang, tr } = useLanguage();
  const [filterStatus, setFilterStatus] = useState<'all' | 'open' | 'completed'>('all');
  const [openDialogueOrderId, setOpenDialogueOrderId] = useState<string | null>(null);
  const [openPrivateOrderId, setOpenPrivateOrderId] = useState<string | null>(null);
  const [orderReplyDrafts, setOrderReplyDrafts] = useState<Record<string, string>>({});
  const [privateReplyDrafts, setPrivateReplyDrafts] = useState<Record<string, string>>({});
  const [photoBusyOrderId, setPhotoBusyOrderId] = useState<string | null>(null);
  const [photoErrorMsg, setPhotoErrorMsg] = useState<string | null>(null);
  const [lightboxItem, setLightboxItem] = useState<{ src: string; caption?: string } | null>(null);

  const userOrders = userMode === 'craftsman'
    ? requests.filter((r) => revealedSet.has(r.id))
    : myCustomerRequestIds.length > 0
    ? requests.filter((r) => myCustomerRequestIds.includes(r.id))
    : requests.filter((r) => Boolean(r.isCustomerOwn));

  const filteredOrders = userOrders
    .filter((order) => {
      if (filterStatus === 'open') return order.status !== 'completed';
      if (filterStatus === 'completed') return order.status === 'completed';
      return true;
    })
    .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));

  return (
    <div className={`p-3.5 space-y-4 pb-12 ${isDark ? 'text-white' : 'text-black'}`}>
      {/* Header bar */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className={`text-base font-black ${isDark ? 'text-white' : 'text-black'}`}>
            {userMode === 'craftsman'
              ? tr('الطلبات المكشوفة - وضع الحرفي', 'Demandes débloquées - Mode Artisan')
              : tr('طلباتي ومتابعة العمل', 'Mes demandes & suivi')}
          </h2>
          <p className={`text-xs font-bold mt-0.5 ${isDark ? 'text-gray-300' : 'text-gray-900'}`}>
            {userMode === 'craftsman'
              ? tr('جميع أرقام الزبائن التي قمت بكشفها للتواصل والإنجاز', 'Tous les numéros clients débloqués')
              : tr('متابعة الحرفيين، التقييم النهائي بعد إتمام العمل أو الشكاوى', 'Suivi des artisans, avis et réclamations')}
          </p>
        </div>
        <span className={`text-xs font-black px-2.5 py-1 rounded-xl border ${
          isDark 
            ? 'bg-emerald-950/80 text-white border-emerald-500/40' 
            : 'bg-emerald-100 text-black border-emerald-400 font-extrabold'
        }`}>
          {userOrders.length} {tr('طلب', 'demande(s)')}
        </span>
      </div>

      {/* Filter Tabs */}
      <div className={`p-1 rounded-xl border flex gap-1 ${
        isDark ? 'bg-gray-800/80 border-gray-700' : 'bg-gray-100 border-gray-300'
      }`}>
        <button
          type="button"
          onClick={() => setFilterStatus('all')}
          className={`flex-1 py-1.5 rounded-lg text-xs font-black transition ${
            filterStatus === 'all'
              ? 'bg-emerald-600 text-white shadow-xs'
              : isDark
              ? 'text-gray-300 hover:text-white'
              : 'text-black hover:text-emerald-700'
          }`}
        >
          {tr('الكل', 'Toutes')} ({userOrders.length})
        </button>
        <button
          type="button"
          onClick={() => setFilterStatus('open')}
          className={`flex-1 py-1.5 rounded-lg text-xs font-black transition ${
            filterStatus === 'open'
              ? 'bg-emerald-600 text-white shadow-xs'
              : isDark
              ? 'text-gray-300 hover:text-white'
              : 'text-black hover:text-emerald-700'
          }`}
        >
          {tr('قيد التنفيذ', 'En cours')} ({userOrders.filter((r) => r.status !== 'completed').length})
        </button>
        <button
          type="button"
          onClick={() => setFilterStatus('completed')}
          className={`flex-1 py-1.5 rounded-lg text-xs font-black transition ${
            filterStatus === 'completed'
              ? 'bg-emerald-600 text-white shadow-xs'
              : isDark
              ? 'text-gray-300 hover:text-white'
              : 'text-black hover:text-emerald-700'
          }`}
        >
          {tr('تم الإنجاز', 'Terminées')} ({userOrders.filter((r) => r.status === 'completed').length})
        </button>
      </div>

      {/* List of Orders */}
      {filteredOrders.length === 0 ? (
        <div className={`p-8 rounded-2xl border text-center space-y-3 ${
          isDark ? 'bg-gray-900 border-gray-800 text-white' : 'bg-white border-gray-300 text-black shadow-xs'
        }`}>
          <div className="w-12 h-12 mx-auto rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <ClipboardList className="w-6 h-6" />
          </div>
          <div className="font-black text-sm">
            {userMode === 'craftsman'
              ? tr('لم تقم بكشف أي رقم زبون بعد', 'Aucun numéro client débloqué')
              : tr('ليس لديك أي طلب منشور حالياً', 'Vous n’avez aucune demande publiée')}
          </div>
          <p className={`text-xs font-bold max-w-xs mx-auto ${isDark ? 'text-gray-300' : 'text-gray-900'}`}>
            {userMode === 'craftsman'
              ? tr(
                  'تصفح الرئيسية واكشف أرقام الزبائن (25 نقطة للطلب) للبدء في الاتصال بهم مباشرة.',
                  'Parcourez l’accueil et débloquez les numéros (25 pts) pour contacter les clients.'
                )
              : tr(
                  'انشر طلبك وسيتم إشعار أفضل الحرفيين المعتمدين في ولايتك فوراً.',
                  'Publiez votre demande pour alerter les artisans de votre wilaya.'
                )}
          </p>
          {userMode === 'customer' ? (
            <button
              type="button"
              onClick={onOpenCreateModal}
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-black text-xs inline-flex items-center gap-1 shadow-xs hover:bg-emerald-700 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{tr('نشر طلب جديد الآن', 'Publier une demande')}</span>
            </button>
          ) : (
            onSwitchToCustomerMode && (
              <button
                type="button"
                onClick={onSwitchToCustomerMode}
                className="px-4 py-2 rounded-xl bg-sky-600 text-white font-black text-xs inline-flex items-center gap-1 shadow-xs hover:bg-sky-700 cursor-pointer"
              >
                <span>{tr('التبديل إلى وضع الزبون لعرض طلباتي', 'Passer en mode client (mes demandes)')}</span>
              </button>
            )
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            const isCompleted = order.status === 'completed';
            const isAgreed = Boolean(order.isAgreed || order.agreedByCraftsmanName || order.status === 'in_progress');
            const activeCraftsmanName = (order.agreedByCraftsmanName || order.revealedByCraftsmanName || '').trim();
            const cleanPhone = order.phone.replace(/\s+/g, '');
            const existingRating = ratings.find((rt) => rt.requestId === order.id);

            return (
              <div
                key={order.id}
                className={`rounded-2xl border p-4 space-y-3 transition-all ${
                  isDark ? 'bg-[#151928] border-gray-800 text-white' : 'bg-white border-gray-300 text-black shadow-xs'
                } ${isCompleted ? 'opacity-90' : ''}`}
              >
                {/* Header row */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <RealAvatar
                      src={userMode === 'customer' ? getRealCraftsmanAvatar(order.craft) : getRealCustomerAvatar(order.customerAvatarUrl, order.customerAvatarMediaUrl)}
                      alt={order.title}
                      fallbackType={userMode === 'customer' ? 'craftsman' : 'customer'}
                      className="w-10 h-10 rounded-full object-cover ring-2 ring-emerald-500/30 shrink-0"
                    />
                    <div>
                      <div className={`font-black text-sm ${isDark ? 'text-white' : 'text-black'}`}>
                        {order.title}
                      </div>
                      <div className={`flex items-center gap-2 text-xs font-bold mt-0.5 ${
                        isDark ? 'text-gray-300' : 'text-gray-900'
                      }`}>
                        <span className="flex items-center gap-0.5">
                          <MapPin className="w-3 h-3 text-red-600" />
                          {translateWilaya(order.wilaya, lang)}
                        </span>
                        <span>•</span>
                        <span>{translateCraft(order.craft, lang)}</span>
                        <span className="flex items-center gap-0.5">
                          <Clock className="w-3 h-3" />
                          {formatRelativeTime(order.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <span className={`text-[11px] font-black px-2 py-0.5 rounded-full border ${
                    isCompleted
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-amber-500 text-black border-amber-500 font-black shadow-xs'
                  }`}>
                    {isCompleted ? 'مكتمل ✓' : 'قيد الإنجاز'}
                  </span>
                </div>

                {/* Small Agreement Notice, Countdown & Add to Calendar */}
                {(isAgreed || activeCraftsmanName || order.agreementTimeNote || order.cancellationReason) && (() => {
                  const countdown = isAgreed
                    ? getAppointmentCountdownInfo(
                        order.agreementScheduledAt || resolveAgreementScheduledTimestamp(order.agreementTimeNote || ''),
                        order.agreementReminderMinutes || 30
                      )
                    : null;
                  const gCalUrl = buildGoogleCalendarUrl(order, { canShowPhone: revealedSet.has(order.id) });

                  return (
                    <div
                      className={`px-2.5 py-2 rounded-xl border text-[10px] font-black space-y-1.5 ${
                        isDark
                          ? 'bg-amber-950/60 border-amber-500/50 text-amber-300'
                          : 'bg-amber-50 border-amber-300 text-amber-950'
                      }`}
                    >
                      {(isAgreed || activeCraftsmanName) && (
                        <div className="flex items-center justify-between gap-2">
                          <span>
                            {isAgreed
                              ? `🤝 تم الإتفاق مع هذا الزبون${activeCraftsmanName ? ` (${activeCraftsmanName})` : ''}`
                              : `(25ن) • الحرفي: ${activeCraftsmanName}`}
                          </span>
                          {isAgreed && <span className="text-[9px] opacity-85">متفق معه ✓</span>}
                        </div>
                      )}
                      {(order.agreementTimeNote || order.agreementScheduledAt) && (
                        <div className="flex items-center justify-between gap-1.5 flex-wrap text-[10px]">
                          <span className="text-emerald-500 font-black">
                            ⏰ وقت الإتفاق: {order.agreementTimeNote || formatScheduledAppointmentAr(order.agreementScheduledAt)}
                          </span>
                          {countdown && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500 text-black text-[9px] font-black">
                              {countdown.badgeText}
                            </span>
                          )}
                        </div>
                      )}
                      {isAgreed && (
                        <div className="pt-1 border-t border-amber-500/30 flex items-center gap-1.5 flex-wrap">
                          <a
                            href={gCalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="h-6 px-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-black text-[9px] inline-flex items-center gap-1 no-underline"
                          >
                            <Calendar className="w-3 h-3" />
                            <span>إضافة إلى التقويم</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => downloadAppointmentIcsFile(order, { canShowPhone: revealedSet.has(order.id) })}
                            className={`h-6 px-2 rounded-lg border font-black text-[9px] inline-flex items-center gap-1 cursor-pointer ${
                              isDark
                                ? 'bg-gray-900 border-amber-400/50 text-amber-300'
                                : 'bg-white border-amber-400 text-amber-950'
                            }`}
                          >
                            <Download className="w-2.5 h-2.5" />
                            <span>تقويم الهاتف (.ics)</span>
                          </button>
                        </div>
                      )}
                      {order.cancellationReason && (
                        <div className="text-[10px] text-red-500 font-black">
                          ⚠️ سبب إلغاء الإتفاق: {order.cancellationReason}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Description */}
                <p className={`text-xs font-bold leading-relaxed p-2.5 rounded-xl border ${
                  isDark 
                    ? 'bg-gray-800/60 border-gray-700 text-gray-100' 
                    : 'bg-gray-50 border-gray-200 text-black'
                }`}>
                  {order.desc}
                </p>

                {/* Optional Customer Problem Photo */}
                {(() => {
                  const orderPhotoSrc = resolveSafeImageSrc(order.photoUrl, order.photoMediaUrl);
                  const canEditOwnPhoto = Boolean(
                    userMode === 'customer' &&
                      onUpdateRequestPhoto &&
                      (myCustomerRequestIds.includes(order.id) || myCustomerRequestIds.length === 0)
                  );
                  if (!orderPhotoSrc && !canEditOwnPhoto) return null;
                  const isPhotoBusy = photoBusyOrderId === order.id;
                  return (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-[10px] font-black text-sky-600 dark:text-sky-400 flex items-center gap-1">
                          <Camera className="w-3 h-3" />
                          <span>{tr('صورة المشكل المرفقة (إختيارية)', 'Photo du problème (optionnelle)')}</span>
                        </div>
                        {canEditOwnPhoto && (
                          <div className="flex items-center gap-1.5">
                            <label className="px-2 py-0.5 rounded-lg bg-sky-500/15 text-sky-700 dark:text-sky-300 text-[10px] font-black inline-flex items-center gap-1 cursor-pointer">
                              <RefreshCw className={`w-3 h-3 ${isPhotoBusy ? 'animate-spin' : ''}`} />
                              <span>{orderPhotoSrc ? tr('تغيير', 'Changer') : tr('إضافة صورة', 'Ajouter')}</span>
                              <input
                                type="file"
                                accept="image/*"
                                disabled={isPhotoBusy}
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  e.target.value = '';
                                  if (!file || !onUpdateRequestPhoto) return;
                                  setPhotoErrorMsg(null);
                                  setPhotoBusyOrderId(order.id);
                                  try {
                                    const up = await uploadKhadamImage(file);
                                    await onUpdateRequestPhoto(order.id, 'save', {
                                      photoUrl: up.dataUrl,
                                      photoMediaUrl: up.mediaUrl
                                    });
                                  } catch (err: any) {
                                    setPhotoErrorMsg(err?.message || tr('تعذر رفع الصورة', 'Erreur image'));
                                  } finally {
                                    setPhotoBusyOrderId(null);
                                  }
                                }}
                                className="hidden"
                              />
                            </label>
                            {orderPhotoSrc && (
                              <button
                                type="button"
                                disabled={isPhotoBusy}
                                onClick={() => onUpdateRequestPhoto?.(order.id, 'delete')}
                                className="px-2 py-0.5 rounded-lg bg-rose-500/15 text-rose-600 dark:text-rose-300 text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>{tr('حذف', 'Supprimer')}</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                      {photoErrorMsg && photoBusyOrderId === order.id && (
                        <div className="p-2 rounded-lg bg-rose-500/15 text-rose-600 dark:text-rose-300 text-[10px] font-black">
                          {photoErrorMsg}
                        </div>
                      )}
                      {orderPhotoSrc && (
                        <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-gray-700">
                          <img
                            src={orderPhotoSrc}
                            alt={order.title}
                            onClick={() =>
                              setLightboxItem({ src: orderPhotoSrc, caption: order.title })
                            }
                            className="w-full h-44 object-cover cursor-pointer"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setLightboxItem({ src: orderPhotoSrc, caption: order.title })
                            }
                            className="absolute bottom-2 left-2 px-2 py-1 rounded-lg bg-black/65 text-white text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <ZoomIn className="w-3 h-3" />
                            <span>{tr('تكبير', 'Agrandir')}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Contact Controls — strictly require revealedSet.has(order.id) */}
                {revealedSet.has(order.id) ? (
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-2">
                      <span className={`font-mono font-black text-xs dir-ltr px-2.5 py-1 rounded-lg border ${
                        isDark 
                          ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300' 
                          : 'bg-emerald-50 border-emerald-300 text-black'
                      }`}>
                        {order.phone}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <a
                        href={`tel:${cleanPhone}`}
                        className="h-8 px-2.5 rounded-xl bg-emerald-600 text-white font-black text-xs flex items-center gap-1 hover:bg-emerald-700 transition shadow-xs"
                        title="اتصال هاتفي"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>اتصال</span>
                      </a>

                      <a
                        href={`https://wa.me/213${cleanPhone.replace(/^0/, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="h-8 px-2.5 rounded-xl bg-[#25D366] text-white font-black text-xs flex items-center gap-1 hover:bg-[#20ba59] transition shadow-xs"
                        title="واتساب"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>واتساب</span>
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="font-mono font-black text-xs dir-ltr px-2.5 py-1 rounded-lg border bg-gray-100 text-gray-600 border-gray-300">
                      🔒 {cleanPhone.slice(0, 2) || '05'}•• ••• •••
                    </span>
                    <span className="text-[10px] font-black text-red-600">
                      مقفل (يتطلب كشف الرقم بـ 25ن)
                    </span>
                  </div>
                )}

                {/* Submitted Customer Star Rating & Short Comment Display */}
                {(existingRating || (order.customerRatingStars && order.customerRatingComment)) && (
                  <div
                    className={`p-3 rounded-xl border space-y-1.5 ${
                      isDark
                        ? 'bg-amber-950/35 border-amber-500/40 text-amber-200'
                        : 'bg-amber-50 border-amber-300 text-amber-950'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1">
                        {Array.from({ length: 5 }).map((_, i) => {
                          const st = existingRating?.stars || order.customerRatingStars || 5;
                          return (
                            <Star
                              key={i}
                              className={`w-3.5 h-3.5 ${
                                i < st ? 'fill-amber-400 text-amber-400' : 'text-gray-400 opacity-35'
                              }`}
                            />
                          );
                        })}
                        <span className="text-xs font-black mr-1">
                          {(existingRating?.stars || order.customerRatingStars || 5).toFixed(1)} ★ — تقييم الزبون للحرفي ({existingRating?.craftsmanName || activeCraftsmanName || `حرفي ${order.craft}`})
                        </span>
                      </div>
                      {onOpenCraftsmanProfileByName && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenCraftsmanProfileByName(
                              existingRating?.craftsmanName || activeCraftsmanName || `حرفي ${order.craft}`,
                              order.craft
                            )
                          }
                          className="px-2 py-0.5 rounded-lg bg-amber-500 text-black text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Award className="w-3 h-3" />
                          <span>عرض في ملف الحرفي</span>
                        </button>
                      )}
                    </div>
                    <p className="text-xs font-bold leading-relaxed">
                      &ldquo;{existingRating?.comment || order.customerRatingComment}&rdquo;
                    </p>
                  </div>
                )}

                {/* Private 1-on-1 Admin Chat & Shared Customer–Craftsman Dialogue */}
                {(() => {
                  const allMsgs = parseDialogueMessages(order.dialogueMessages);
                  const privateChannel: DialogueChannel =
                    userMode === 'customer' ? 'admin_customer' : 'admin_craftsman';
                  const privateMsgs = allMsgs.filter(
                    (m) => getMessageChannel(m) === privateChannel
                  );
                  const msgs = allMsgs.filter((m) => getMessageChannel(m) === 'shared');
                  const hasAdminSharedMsg = msgs.some((m) => m.sender === 'admin');
                  const isDlgOpen = openDialogueOrderId === order.id || hasAdminSharedMsg;
                  const isPrivateOpen =
                    openPrivateOrderId === order.id || privateMsgs.length > 0;

                  return (
                    <div className="space-y-2">
                      {/* Isolated Private 1-on-1 Chat with Admin Only */}
                      {(privateMsgs.length > 0 || Boolean(onSendDialogueMessage)) && (
                        <div
                          className={`p-2.5 rounded-xl border space-y-2 ${
                            userMode === 'customer'
                              ? isDark
                                ? 'bg-emerald-950/30 border-emerald-500/45'
                                : 'bg-emerald-50/75 border-emerald-300'
                              : isDark
                              ? 'bg-sky-950/30 border-sky-500/45'
                              : 'bg-sky-50/75 border-sky-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setOpenPrivateOrderId((prev) =>
                                  prev === order.id ? null : order.id
                                )
                              }
                              className="text-[11px] font-black flex items-center gap-1.5 cursor-pointer"
                            >
                              <Lock
                                className={`w-3.5 h-3.5 ${
                                  userMode === 'customer'
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-sky-600 dark:text-sky-400'
                                }`}
                              />
                              <span>
                                محادثة فردية مع الإدارة ({privateMsgs.length})
                              </span>
                            </button>
                            <span className="text-[10px] font-bold opacity-75">
                              {userMode === 'customer'
                                ? 'لك وحدك · لا يراها الحرفي'
                                : 'لك وحدك · لا يراها الزبون'}
                            </span>
                          </div>

                          {isPrivateOpen && (
                            <div className="space-y-2">
                              {privateMsgs.length > 0 && (
                                <div className="space-y-1 max-h-36 overflow-y-auto">
                                  {privateMsgs.map((m) => {
                                    const isAdminSide =
                                      m.sender === 'admin' || m.sender === 'bot';
                                    return (
                                      <div
                                        key={m.id}
                                        className={`px-2.5 py-1.5 rounded-lg text-[11px] border ${
                                          isAdminSide
                                            ? isDark
                                              ? 'bg-amber-950/65 border-amber-500/70 text-amber-100 font-bold'
                                              : 'bg-amber-100 border-amber-400 text-amber-950 font-bold'
                                            : isDark
                                            ? 'bg-slate-900 border-slate-700 text-white'
                                            : 'bg-white border-slate-300 text-black'
                                        }`}
                                      >
                                        <span className="font-black">
                                          {isAdminSide
                                            ? `${m.senderName}: `
                                            : userMode === 'customer'
                                            ? 'أنت: '
                                            : `أنت (${m.senderName}): `}
                                        </span>
                                        <span>{m.text}</span>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}

                              {onSendDialogueMessage && (
                                <form
                                  onSubmit={(e) => {
                                    e.preventDefault();
                                    const draft = (
                                      privateReplyDrafts[order.id] || ''
                                    ).trim();
                                    if (!draft) return;
                                    const role =
                                      userMode === 'customer' ? 'customer' : 'craftsman';
                                    const senderLabel =
                                      role === 'customer'
                                        ? 'الزبون'
                                        : craftsmanName ||
                                          activeCraftsmanName ||
                                          `حرفي ${order.craft}`;
                                    onSendDialogueMessage(
                                      order,
                                      role,
                                      senderLabel,
                                      draft,
                                      privateChannel
                                    );
                                    setPrivateReplyDrafts((prev) => ({
                                      ...prev,
                                      [order.id]: ''
                                    }));
                                  }}
                                  className="flex items-center gap-1.5"
                                >
                                  <input
                                    type="text"
                                    value={privateReplyDrafts[order.id] || ''}
                                    onChange={(e) =>
                                      setPrivateReplyDrafts((prev) => ({
                                        ...prev,
                                        [order.id]: e.target.value
                                      }))
                                    }
                                    placeholder="رد خاص للإدارة وحدها..."
                                    className={`flex-1 h-8 px-2.5 rounded-lg border text-xs font-bold outline-none ${
                                      isDark
                                        ? 'bg-gray-800 border-gray-700 text-white'
                                        : 'bg-white border-gray-300 text-black'
                                    }`}
                                  />
                                  <button
                                    type="submit"
                                    className={`h-8 px-2.5 rounded-lg text-white text-xs font-black inline-flex items-center gap-1 cursor-pointer shrink-0 ${
                                      userMode === 'customer'
                                        ? 'bg-emerald-600 hover:bg-emerald-700'
                                        : 'bg-sky-600 hover:bg-sky-700'
                                    }`}
                                  >
                                    <Send className="w-3 h-3 rtl:rotate-180" />
                                    <span>إرسال</span>
                                  </button>
                                </form>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Shared Customer–Craftsman Dialogue */}
                      <div
                        className={`p-2.5 rounded-xl border space-y-2 ${
                          hasAdminSharedMsg
                            ? isDark
                              ? 'bg-amber-950/30 border-amber-500/60'
                              : 'bg-amber-50/70 border-amber-400'
                            : isDark
                            ? 'bg-gray-900/70 border-gray-800'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenDialogueOrderId((prev) =>
                                prev === order.id ? null : order.id
                              )
                            }
                            className="text-[11px] font-black flex items-center gap-1.5 cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-sky-500" />
                            <span>
                              الحوار المشترك ({msgs.length})
                              {hasAdminSharedMsg ? ' • تدخل من الإدارة' : ''}
                            </span>
                          </button>
                          {onSelectRequest && (
                            <button
                              type="button"
                              onClick={() => onSelectRequest(order)}
                              className="text-[10px] font-black text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                            >
                              عرض التفاصيل
                            </button>
                          )}
                        </div>

                        {isDlgOpen && (
                          <div className="space-y-2">
                            {msgs.length > 0 && (
                              <div className="space-y-1 max-h-36 overflow-y-auto">
                                {msgs.map((m) => (
                                  <div
                                    key={m.id}
                                    className={`px-2.5 py-1.5 rounded-lg text-[11px] border ${
                                      m.sender === 'admin'
                                        ? isDark
                                          ? 'bg-amber-950/70 border-amber-500 text-amber-100 font-bold'
                                          : 'bg-amber-100 border-amber-500 text-amber-950 font-bold'
                                        : m.sender === 'bot'
                                        ? isDark
                                          ? 'bg-gray-800 border-gray-700 text-gray-300'
                                          : 'bg-white border-gray-200 text-gray-700'
                                        : m.sender === 'customer'
                                        ? isDark
                                          ? 'bg-emerald-950/50 border-emerald-700/60 text-white'
                                          : 'bg-emerald-50 border-emerald-200 text-black'
                                        : isDark
                                        ? 'bg-sky-950/50 border-sky-700/60 text-white'
                                        : 'bg-white border-sky-200 text-black'
                                    }`}
                                  >
                                    <span className="font-black">
                                      {m.sender === 'admin' ? (
                                        <span className="inline-flex items-center gap-1">
                                          <ShieldAlert className="w-3 h-3 inline text-amber-500" />
                                          تدخل الإدارة:
                                        </span>
                                      ) : m.sender === 'customer' ? (
                                        'الزبون: '
                                      ) : m.sender === 'bot' ? (
                                        'تنبيه: '
                                      ) : (
                                        `${m.senderName}: `
                                      )}
                                    </span>{' '}
                                    <span>{m.text}</span>
                                  </div>
                                ))}
                              </div>
                            )}

                            {onSendDialogueMessage && (
                              <form
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  const draft = (orderReplyDrafts[order.id] || '').trim();
                                  if (!draft) return;
                                  const role =
                                    userMode === 'customer' ? 'customer' : 'craftsman';
                                  const senderLabel =
                                    role === 'customer'
                                      ? 'الزبون'
                                      : craftsmanName ||
                                        activeCraftsmanName ||
                                        `حرفي ${order.craft}`;
                                  onSendDialogueMessage(
                                    order,
                                    role,
                                    senderLabel,
                                    draft,
                                    'shared'
                                  );
                                  setOrderReplyDrafts((prev) => ({
                                    ...prev,
                                    [order.id]: ''
                                  }));
                                }}
                                className="flex items-center gap-1.5"
                              >
                                <input
                                  type="text"
                                  value={orderReplyDrafts[order.id] || ''}
                                  onChange={(e) =>
                                    setOrderReplyDrafts((prev) => ({
                                      ...prev,
                                      [order.id]: e.target.value
                                    }))
                                  }
                                  placeholder={
                                    userMode === 'customer'
                                      ? 'اكتب رسالة للحرفي أو للإدارة...'
                                      : 'اكتب رسالتك للزبون...'
                                  }
                                  className={`flex-1 h-8 px-2.5 rounded-lg border text-xs font-bold outline-none ${
                                    isDark
                                      ? 'bg-gray-800 border-gray-700 text-white'
                                      : 'bg-white border-gray-300 text-black'
                                  }`}
                                />
                                <button
                                  type="submit"
                                  className="h-8 px-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-black inline-flex items-center gap-1 cursor-pointer shrink-0"
                                >
                                  <Send className="w-3 h-3 rtl:rotate-180" />
                                  <span>إرسال</span>
                                </button>
                              </form>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* Action buttons (Agree / Complete / Rate / Complain) */}
                <div className={`pt-2 border-t flex items-center justify-between gap-2 flex-wrap ${
                  isDark ? 'border-gray-800' : 'border-gray-200'
                }`}>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {onToggleAgreeOrder && (
                      <button
                        type="button"
                        onClick={() => onToggleAgreeOrder(order)}
                        className={`h-8 px-2.5 rounded-xl border text-xs font-black flex items-center gap-1 transition cursor-pointer ${
                          isAgreed
                            ? 'bg-amber-500 text-black border-amber-500 shadow-xs'
                            : isDark
                            ? 'bg-gray-800 border-gray-700 text-amber-300'
                            : 'bg-amber-50 border-amber-300 text-amber-950'
                        }`}
                      >
                        <span>{isAgreed ? '🤝 تم الإتفاق معه ✓' : '🤝 تم الإتفاق معه'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onToggleCompleteOrder(order.id)}
                      className={`h-8 px-3 rounded-xl border text-xs font-black flex items-center gap-1 transition cursor-pointer ${
                        isCompleted
                          ? isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-100 border-gray-300 text-black'
                          : 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isCompleted ? 'إعادة الفتح' : 'إتمام العمل وتقييم الحرفي ⭐'}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {/* Rate Craftsman */}
                    <button
                      type="button"
                      onClick={() => onOpenRatingModal(order)}
                      className={`h-8 px-2.5 rounded-xl border font-black text-xs flex items-center gap-1 transition cursor-pointer ${
                        isDark 
                          ? 'border-amber-500/50 bg-amber-950/40 text-amber-300' 
                          : 'border-amber-300 bg-amber-100 text-black'
                      }`}
                    >
                      <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                      <span>
                        {existingRating || order.customerRatingStars
                          ? `تقييمك (${existingRating?.stars || order.customerRatingStars}★)`
                          : 'تقييم الحرفي ⭐'}
                      </span>
                    </button>

                    {/* Complaint button */}
                    <button
                      type="button"
                      onClick={() => onOpenComplaintModal(order)}
                      className={`h-8 px-2.5 rounded-xl border font-black text-xs flex items-center gap-1 transition cursor-pointer ${
                        isDark 
                          ? 'border-red-500/50 bg-red-950/40 text-red-300' 
                          : 'border-red-300 bg-red-100 text-red-900'
                      }`}
                      title="تقديم شكوى لإدارة المنصة"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>شكوى</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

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
              alt={lightboxItem.caption || 'صورة المشكل'}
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
