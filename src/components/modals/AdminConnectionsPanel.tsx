import React, { useMemo, useState } from 'react';
import {
  Phone,
  MessageSquare,
  Send,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  ShieldAlert,
  Coins,
  ArrowRight,
  Handshake,
  Users,
  Trash2,
  CheckCheck
} from 'lucide-react';
import { CraftsmanUser, RequestDialogueMessage, RequestItem } from '../../types';
import { formatRelativeTime, getCraftIcon } from '../../data/constants';
import {
  ConnectionAgreementState,
  getConnectionAgreementState,
  isConnectedCustomerCraftsmanRequest,
  parseDialogueMessages
} from '../../utils/dialogueHelper';

interface AdminConnectionsPanelProps {
  requests: RequestItem[];
  craftsmen: CraftsmanUser[];
  revealedSet?: Set<string>;
  onUpdateRequest: (updatedReq: RequestItem) => void;
  onSendDialogueMessage: (
    req: RequestItem,
    sender: 'customer' | 'craftsman' | 'admin' | 'bot',
    senderName: string,
    text: string
  ) => void;
  onAdminCreditCraftsmanByPhone?: (
    phone: string,
    delta: number,
    reason: string,
    targetCraftsmanId?: string
  ) => void;
  onDeleteRequest?: (id: string) => void;
  showNotice: (msg: string) => void;
  isDark: boolean;
}

type FilterMode = 'all' | ConnectionAgreementState;

function findMatchedCraftsman(
  req: RequestItem,
  craftsmen: CraftsmanUser[]
): CraftsmanUser | null {
  const targetName = String(
    req.agreedByCraftsmanName || req.revealedByCraftsmanName || ''
  )
    .trim()
    .toLowerCase();
  if (!targetName) return null;

  const exact = craftsmen.find(
    (c) => String(c.name || '').trim().toLowerCase() === targetName
  );
  if (exact) return exact;

  const partial = craftsmen.find((c) => {
    const cName = String(c.name || '').trim().toLowerCase();
    return cName.length > 2 && (cName.includes(targetName) || targetName.includes(cName));
  });
  return partial || null;
}

const ADMIN_QUICK_TEMPLATES = [
  'مرحباً بكم، معكم إدارة خدّام DZ للمساعدة والتوفيق بينكما.',
  'يرجى تأكيد السعر النهائي وموعد القدوم هنا في الحوار لتثبيت الاتفاق.',
  'يرجى احترام الموعد المتفق عليه وإبلاغ الطرف الآخر في حال وجود أي تأخير.',
  'نعتذر عن عدم إتمام الاتفاق، يمكن للإدارة تعويض النقاط أو إعادة فتح الطلب.'
];

const DISAGREEMENT_PRESETS = [
  'اختلفا في السعر',
  'الزبون أجّل الموعد',
  'الزبون لم يرد على الهاتف',
  'الحرفي اعتذر عن الحضور'
];

export const AdminConnectionsPanel: React.FC<AdminConnectionsPanelProps> = ({
  requests,
  craftsmen,
  revealedSet,
  onUpdateRequest,
  onSendDialogueMessage,
  onAdminCreditCraftsmanByPhone,
  onDeleteRequest,
  showNotice,
  isDark
}) => {
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedReqId, setSelectedReqId] = useState<string | null>(null);

  const [adminMsgText, setAdminMsgText] = useState('');
  const [agreeTimeDraft, setAgreeTimeDraft] = useState('');
  const [showCancelBox, setShowCancelBox] = useState(false);
  const [cancelReasonDraft, setCancelReasonDraft] = useState('');

  const connectedItems = useMemo(() => {
    return requests
      .filter((req) => isConnectedCustomerCraftsmanRequest(req, revealedSet))
      .map((req) => {
        const state = getConnectionAgreementState(req);
        const craftsmanLabel = String(
          req.agreedByCraftsmanName || req.revealedByCraftsmanName || ''
        ).trim();
        const matchedCraftsman = findMatchedCraftsman(req, craftsmen);
        const messages = parseDialogueMessages(req.dialogueMessages);
        const lastMsgTs =
          messages.length > 0
            ? messages[messages.length - 1].ts
            : Number(req.createdAt || 0);
        return {
          req,
          state,
          craftsmanLabel: craftsmanLabel || matchedCraftsman?.name || `حرفي ${req.craft}`,
          matchedCraftsman,
          messages,
          lastMsgTs
        };
      })
      .sort((a, b) => b.lastMsgTs - a.lastMsgTs);
  }, [requests, craftsmen, revealedSet]);

  const counts = useMemo(() => {
    let agreed = 0;
    let disagreed = 0;
    let negotiating = 0;
    for (const item of connectedItems) {
      if (item.state === 'agreed') agreed++;
      else if (item.state === 'disagreed') disagreed++;
      else negotiating++;
    }
    return {
      all: connectedItems.length,
      agreed,
      disagreed,
      negotiating
    };
  }, [connectedItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return connectedItems.filter((item) => {
      if (filterMode !== 'all' && item.state !== filterMode) return false;
      if (!q) return true;
      const haystack = [
        item.req.title,
        item.req.desc,
        item.req.phone,
        item.req.craft,
        item.req.wilaya,
        item.craftsmanLabel,
        item.matchedCraftsman?.phone || '',
        item.req.cancellationReason || '',
        item.req.agreementTimeNote || '',
        ...item.messages.map((m) => m.text)
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [connectedItems, filterMode, searchQuery]);

  const activeItem = useMemo(() => {
    if (selectedReqId) {
      const found = filteredItems.find((i) => i.req.id === selectedReqId);
      if (found) return found;
      const fallback = connectedItems.find((i) => i.req.id === selectedReqId);
      if (fallback) return fallback;
    }
    return filteredItems[0] || null;
  }, [selectedReqId, filteredItems, connectedItems]);

  const isMobileDetailOpen = Boolean(selectedReqId && activeItem);

  const handleSendAdminMessage = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activeItem) return;
    const clean = adminMsgText.trim();
    if (!clean) return;
    onSendDialogueMessage(activeItem.req, 'admin', 'إدارة خدّام DZ', clean);
    setAdminMsgText('');
    showNotice('🛡️ تم إرسال رسالة تدخل الإدارة في الحوار بين الزبون والحرفي!');
  };

  const handleConfirmAgreedByAdmin = () => {
    if (!activeItem) return;
    const req = activeItem.req;
    const timeNote =
      agreeTimeDraft.trim() || req.agreementTimeNote || 'تم تثبيت الاتفاق بإشراف الإدارة';
    const updatedReq: RequestItem = {
      ...req,
      isAgreed: true,
      revealedByCraftsmanName: req.revealedByCraftsmanName || activeItem.craftsmanLabel,
      agreedByCraftsmanName: req.agreedByCraftsmanName || activeItem.craftsmanLabel,
      agreementTimeNote: timeNote,
      cancellationReason: '',
      status: req.status === 'completed' ? 'completed' : 'in_progress'
    };
    onUpdateRequest(updatedReq);
    onSendDialogueMessage(
      updatedReq,
      'admin',
      'إدارة خدّام DZ',
      `🤝 ثبتت الإدارة الاتفاق بين الطرفين (${activeItem.craftsmanLabel}) — الموعد: ${timeNote}`
    );
    setAgreeTimeDraft('');
    setShowCancelBox(false);
    showNotice(`✅ تم تثبيت حالة (متفاهمين) للطلب "${req.title}"`);
  };

  const handleConfirmDisagreedByAdmin = () => {
    if (!activeItem) return;
    const req = activeItem.req;
    const reason = cancelReasonDraft.trim() || 'لم يتم الاتفاق بين الطرفين (بتأكيد الإدارة)';
    const updatedReq: RequestItem = {
      ...req,
      isAgreed: false,
      agreedByCraftsmanName: '',
      agreementTimeNote: '',
      agreementScheduledAt: 0,
      cancellationReason: reason,
      status: 'open'
    };
    onUpdateRequest(updatedReq);
    onSendDialogueMessage(
      updatedReq,
      'admin',
      'إدارة خدّام DZ',
      `⚠️ سجلت الإدارة عدم التفاهم وأعادت فتح الطلب — السبب: ${reason}`
    );
    setCancelReasonDraft('');
    setShowCancelBox(false);
    showNotice('✓ تم تسجيل عدم التفاهم وإعادة فتح الطلب');
  };

  const handleMarkCompletedByAdmin = () => {
    if (!activeItem) return;
    const req = activeItem.req;
    const updatedReq: RequestItem = {
      ...req,
      isAgreed: true,
      agreedByCraftsmanName: req.agreedByCraftsmanName || activeItem.craftsmanLabel,
      revealedByCraftsmanName: req.revealedByCraftsmanName || activeItem.craftsmanLabel,
      status: 'completed'
    };
    onUpdateRequest(updatedReq);
    onSendDialogueMessage(
      updatedReq,
      'admin',
      'إدارة خدّام DZ',
      '🏁 أكدت الإدارة إتمام العمل بنجاح بين الزبون والحرفي.'
    );
    showNotice('🏁 تم تحديد العمل كمكتمل ✓');
  };

  const handleCompensateCraftsman = () => {
    if (!activeItem) return;
    const phone = activeItem.matchedCraftsman?.phone || '';
    if (!onAdminCreditCraftsmanByPhone) {
      showNotice('⚠️ خدمة تعويض النقاط غير مفعلة حالياً');
      return;
    }
    if (!phone && !activeItem.matchedCraftsman?.id) {
      showNotice('⚠️ تعذر العثور على رقم هاتف الحرفي في قاعدة الحرفيين لتعويضه تلقائياً.');
      return;
    }
    onAdminCreditCraftsmanByPhone(
      phone || '0550000000',
      25,
      `تعويض إداري (+25ن) عن تواصل طلب: ${activeItem.req.title}`,
      activeItem.matchedCraftsman?.id
    );
    onSendDialogueMessage(
      activeItem.req,
      'admin',
      'إدارة خدّام DZ',
      `🪙 تدخلت الإدارة ومنحت الحرفي (${activeItem.craftsmanLabel}) تعويضاً بـ +25 نقطة.`
    );
  };

  const renderStatusBadge = (state: ConnectionAgreementState, req: RequestItem) => {
    if (req.status === 'completed') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-black">
          <CheckCheck className="w-3 h-3" />
          <span>منجز ومتفاهمين</span>
        </span>
      );
    }
    if (state === 'agreed') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40 text-[10px] font-black">
          <CheckCircle2 className="w-3 h-3" />
          <span>متفاهمين</span>
        </span>
      );
    }
    if (state === 'disagreed') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-500/15 text-red-700 dark:text-red-300 border border-red-500/40 text-[10px] font-black">
          <XCircle className="w-3 h-3" />
          <span>غير متفاهمين</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/40 text-[10px] font-black">
        <Clock className="w-3 h-3" />
        <span>متصلين قيد الحوار</span>
      </span>
    );
  };

  const formatMsgTime = (ts: number) => {
    try {
      return new Date(ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  return (
    <div className="space-y-3 animate-in fade-in duration-150">
      {/* Top Overview & Filter Strip */}
      <div
        className={`p-3 rounded-2xl border space-y-2.5 ${
          isDark
            ? 'bg-gradient-to-br from-emerald-950/60 via-[#151a2a] to-sky-950/50 border-emerald-700/50 text-white'
            : 'bg-gradient-to-br from-emerald-50 via-white to-sky-50 border-emerald-300 text-black'
        }`}
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Handshake className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-xs sm:text-sm">
                متابعة الزبائن والحرفيين المتصلين والحوار والتدخل
              </h3>
              <p className={`text-[11px] font-bold ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                مراقبة حالة التفاهم، قراءة الحوار الكامل، والتدخل الإداري المباشر عند الحاجة
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] font-black">
            <span className="px-2 py-1 rounded-lg bg-emerald-600 text-white">
              متفاهمين: {counts.agreed}
            </span>
            <span className="px-2 py-1 rounded-lg bg-red-600 text-white">
              غير متفاهمين: {counts.disagreed}
            </span>
            <span className="px-2 py-1 rounded-lg bg-amber-500 text-black">
              قيد الحوار: {counts.negotiating}
            </span>
          </div>
        </div>

        {/* Filter Chips + Search */}
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {[
              { id: 'all' as FilterMode, label: `الكل (${counts.all})` },
              { id: 'agreed' as FilterMode, label: `متفاهمين (${counts.agreed})` },
              { id: 'disagreed' as FilterMode, label: `غير متفاهمين (${counts.disagreed})` },
              { id: 'negotiating' as FilterMode, label: `قيد التفاوض (${counts.negotiating})` }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setFilterMode(tab.id);
                  setSelectedReqId(null);
                }}
                className={`shrink-0 px-2.5 py-1.5 rounded-xl text-[11px] font-black border cursor-pointer transition ${
                  filterMode === tab.id
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : isDark
                    ? 'bg-gray-900 border-gray-700 text-gray-300 hover:bg-gray-800'
                    : 'bg-white border-gray-300 text-gray-800 hover:bg-gray-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative flex-1 min-w-0">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث بالرقم، اسم الحرفي، الطلب أو الولاية..."
              className={`w-full h-9 pr-8 pl-3 rounded-xl border text-xs font-bold outline-none ${
                isDark
                  ? 'bg-gray-900 border-gray-700 text-white placeholder-gray-400'
                  : 'bg-white border-gray-300 text-black placeholder-gray-500'
              }`}
            />
            <Search className="w-3.5 h-3.5 absolute right-2.5 top-2.5 text-gray-400 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filteredItems.length === 0 ? (
        <div
          className={`p-8 rounded-2xl border text-center space-y-2 ${
            isDark ? 'bg-gray-900 border-gray-800 text-gray-300' : 'bg-gray-50 border-gray-200 text-gray-700'
          }`}
        >
          <Users className="w-8 h-8 mx-auto opacity-50" />
          <div className="font-black text-sm">لا توجد عمليات تواصل مطابقة حالياً</div>
          <p className="text-xs font-bold opacity-80">
            بمجرد كشف حرفي لرقم زبون أو بدء حوار أو تسجيل اتفاق/عدم تفاهم سيظهر هنا مع كامل التفاصيل.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* LEFT PANE: Connected Customer–Craftsman List */}
          <div
            className={`md:col-span-5 space-y-2 max-h-[60vh] overflow-y-auto pr-0.5 ${
              isMobileDetailOpen ? 'hidden md:block' : 'block'
            }`}
          >
            {filteredItems.map((item) => {
              const isSelected = activeItem?.req.id === item.req.id;
              const lastMsg = item.messages[item.messages.length - 1];
              const hasAdminIntervention = item.messages.some((m) => m.sender === 'admin');
              return (
                <button
                  key={item.req.id}
                  type="button"
                  onClick={() => {
                    setSelectedReqId(item.req.id);
                    setShowCancelBox(false);
                  }}
                  className={`w-full text-right p-3 rounded-2xl border transition cursor-pointer space-y-1.5 ${
                    isSelected
                      ? isDark
                        ? 'bg-emerald-950/60 border-emerald-500 ring-1 ring-emerald-500/40'
                        : 'bg-emerald-50 border-emerald-600 ring-1 ring-emerald-500/30 shadow-xs'
                      : isDark
                      ? 'bg-gray-900/90 border-gray-800 hover:bg-gray-800/80'
                      : 'bg-white border-gray-200 hover:bg-gray-50 shadow-2xs'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 flex-wrap">
                    {renderStatusBadge(item.state, item.req)}
                    <span className="text-[10px] font-bold opacity-70">
                      {formatRelativeTime(item.lastMsgTs)}
                    </span>
                  </div>

                  <div className="font-black text-xs leading-snug line-clamp-1">
                    {getCraftIcon(item.req.craft)} {item.req.title}
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 text-[10px] font-bold">
                    <div
                      className={`px-2 py-1 rounded-lg truncate ${
                        isDark ? 'bg-gray-800 text-gray-200' : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      👤 <span dir="ltr">{item.req.phone}</span>
                    </div>
                    <div
                      className={`px-2 py-1 rounded-lg truncate ${
                        isDark ? 'bg-gray-800 text-sky-300' : 'bg-sky-50 text-sky-900'
                      }`}
                    >
                      👷 {item.craftsmanLabel}
                    </div>
                  </div>

                  {item.state === 'agreed' && item.req.agreementTimeNote && (
                    <div className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 truncate">
                      ⏰ {item.req.agreementTimeNote}
                    </div>
                  )}
                  {item.state === 'disagreed' && item.req.cancellationReason && (
                    <div className="text-[10px] font-bold text-red-600 dark:text-red-400 truncate">
                      ⚠️ السبب: {item.req.cancellationReason}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-1 text-[10px] pt-0.5">
                    <span className="font-bold opacity-75 truncate">
                      {lastMsg ? `💬 ${lastMsg.senderName}: ${lastMsg.text}` : '💬 اضغط لفتح الحوار والتدخل'}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      {hasAdminIntervention && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500 text-black font-black text-[9px]">
                          تدخل الإدارة
                        </span>
                      )}
                      <span className="font-black opacity-75">({item.messages.length})</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* RIGHT PANE: Conversation & Admin Mediation Room */}
          {activeItem && (
            <div
              className={`md:col-span-7 flex flex-col rounded-2xl border overflow-hidden ${
                isMobileDetailOpen ? 'block' : 'hidden md:flex'
              } ${
                isDark
                  ? 'bg-[#101524] border-gray-800 text-white'
                  : 'bg-white border-gray-300 text-black shadow-xs'
              }`}
            >
              {/* Mobile Back Bar */}
              <div
                className={`md:hidden px-3 py-2 border-b flex items-center justify-between ${
                  isDark ? 'bg-gray-900 border-gray-800' : 'bg-gray-50 border-gray-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedReqId(null)}
                  className="h-9 px-3 rounded-xl bg-emerald-600 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" />
                  <span>كل المتصلين ({filteredItems.length})</span>
                </button>
                {renderStatusBadge(activeItem.state, activeItem.req)}
              </div>

              {/* Participants Info Header (Customer + Craftsman Phones for Admin) */}
              <div
                className={`p-3 border-b space-y-2.5 ${
                  isDark ? 'bg-[#141a2d] border-gray-800' : 'bg-slate-50 border-gray-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {renderStatusBadge(activeItem.state, activeItem.req)}
                      <span className="text-[10px] font-bold opacity-75">
                        {activeItem.req.craft} • {activeItem.req.wilaya}
                      </span>
                    </div>
                    <h4 className="font-black text-xs sm:text-sm mt-1">
                      {activeItem.req.title}
                    </h4>
                  </div>

                  {onDeleteRequest && (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteRequest(activeItem.req.id);
                        setSelectedReqId(null);
                      }}
                      className="p-2 rounded-xl border border-red-500/40 text-red-500 hover:bg-red-500/10 cursor-pointer shrink-0"
                      title="حذف الطلب نهائياً"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Two-Party Contact Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {/* Customer Box */}
                  <div
                    className={`p-2 rounded-xl border space-y-1.5 ${
                      isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-black">
                      <span>👤 الزبون</span>
                      <span className="font-mono text-emerald-600 dark:text-emerald-400" dir="ltr">
                        {activeItem.req.phone}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <a
                        href={`tel:${activeItem.req.phone.replace(/\s+/g, '')}`}
                        className="flex-1 h-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black inline-flex items-center justify-center gap-1 no-underline"
                      >
                        <Phone className="w-3 h-3" />
                        <span>اتصال بالزبون</span>
                      </a>
                      <a
                        href={`https://wa.me/213${activeItem.req.phone.replace(/\D/g, '').replace(/^0/, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 h-8 rounded-lg bg-[#25D366] hover:bg-[#20ba59] text-white text-[10px] font-black inline-flex items-center justify-center gap-1 no-underline"
                      >
                        <MessageSquare className="w-3 h-3" />
                        <span>واتساب</span>
                      </a>
                    </div>
                  </div>

                  {/* Craftsman Box */}
                  <div
                    className={`p-2 rounded-xl border space-y-1.5 ${
                      isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[11px] font-black">
                      <span className="truncate">👷 {activeItem.craftsmanLabel}</span>
                      {activeItem.matchedCraftsman?.phone && (
                        <span className="font-mono text-sky-600 dark:text-sky-400 shrink-0" dir="ltr">
                          {activeItem.matchedCraftsman.phone}
                        </span>
                      )}
                    </div>
                    {activeItem.matchedCraftsman?.phone ? (
                      <div className="flex items-center gap-1.5">
                        <a
                          href={`tel:${activeItem.matchedCraftsman.phone.replace(/\s+/g, '')}`}
                          className="flex-1 h-8 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[10px] font-black inline-flex items-center justify-center gap-1 no-underline"
                        >
                          <Phone className="w-3 h-3" />
                          <span>اتصال بالحرفي</span>
                        </a>
                        <a
                          href={`https://wa.me/213${activeItem.matchedCraftsman.phone.replace(/\D/g, '').replace(/^0/, '')}`}
                          target="_blank"
                          rel="noreferrer"
                          className="flex-1 h-8 rounded-lg bg-[#25D366] hover:bg-[#20ba59] text-white text-[10px] font-black inline-flex items-center justify-center gap-1 no-underline"
                        >
                          <MessageSquare className="w-3 h-3" />
                          <span>واتساب</span>
                        </a>
                      </div>
                    ) : (
                      <div className="text-[10px] font-bold opacity-70 py-1">
                        حرفي متصل عبر التطبيق (رقم الهاتف غير مسجل في الدليل)
                      </div>
                    )}
                  </div>
                </div>

                {/* Agreement or Disagreement Note */}
                {activeItem.state === 'agreed' && (
                  <div
                    className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-black ${
                      isDark
                        ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-300'
                        : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    }`}
                  >
                    🤝 متفاهمين على العمل — الموعد:{' '}
                    {activeItem.req.agreementTimeNote || 'تم التأكيد'}
                  </div>
                )}
                {activeItem.state === 'disagreed' && (
                  <div
                    className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-black ${
                      isDark
                        ? 'bg-red-950/60 border-red-700/60 text-red-300'
                        : 'bg-red-50 border-red-300 text-red-900'
                    }`}
                  >
                    ⚠️ غير متفاهمين — السبب المكتوب: {activeItem.req.cancellationReason}
                  </div>
                )}
              </div>

              {/* Conversation Thread */}
              <div className="p-3 space-y-2 max-h-60 overflow-y-auto flex-1">
                <div className="text-[11px] font-black opacity-75">
                  💬 الحوار بين الزبون والحرفي ({activeItem.messages.length} رسالة):
                </div>

                {activeItem.messages.length === 0 ? (
                  <div
                    className={`p-4 rounded-xl border text-center text-xs font-bold ${
                      isDark
                        ? 'bg-gray-900/70 border-gray-800 text-gray-400'
                        : 'bg-gray-50 border-gray-200 text-gray-600'
                    }`}
                  >
                    تم ربط الزبون بالحرفي ولم تبدأ رسائل حوار مكتوبة بعد — يمكنك إرسال رسالة تدخل إداري الآن وسيرى الطرفان رسالتك مباشرة.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {activeItem.messages.map((m: RequestDialogueMessage) => {
                      if (m.sender === 'admin') {
                        return (
                          <div
                            key={m.id}
                            className={`p-2.5 rounded-xl border-2 text-xs space-y-1 ${
                              isDark
                                ? 'bg-amber-950/60 border-amber-500 text-amber-100'
                                : 'bg-amber-50 border-amber-500 text-amber-950'
                            }`}
                          >
                            <div className="flex items-center justify-between text-[10px] font-black">
                              <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                                <ShieldAlert className="w-3.5 h-3.5" />
                                <span>تدخل الإدارة ({m.senderName})</span>
                              </span>
                              <span className="opacity-70">{formatMsgTime(m.ts)}</span>
                            </div>
                            <div className="font-bold leading-relaxed">{m.text}</div>
                          </div>
                        );
                      }
                      if (m.sender === 'bot') {
                        return (
                          <div
                            key={m.id}
                            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold text-center border ${
                              isDark
                                ? 'bg-gray-900 border-gray-800 text-gray-300'
                                : 'bg-slate-100 border-slate-200 text-slate-700'
                            }`}
                          >
                            🤖 {m.text} • <span className="opacity-70">{formatMsgTime(m.ts)}</span>
                          </div>
                        );
                      }
                      const isCust = m.sender === 'customer';
                      return (
                        <div
                          key={m.id}
                          className={`p-2.5 rounded-xl border text-xs space-y-1 ${
                            isCust
                              ? isDark
                                ? 'bg-emerald-950/40 border-emerald-800/60 text-white'
                                : 'bg-emerald-50 border-emerald-200 text-black'
                              : isDark
                              ? 'bg-sky-950/40 border-sky-800/60 text-white'
                              : 'bg-sky-50 border-sky-200 text-black'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[10px] font-black">
                            <span>
                              {isCust ? '👤 الزبون' : `👷 الحرفي (${m.senderName})`}
                            </span>
                            <span className="opacity-70">{formatMsgTime(m.ts)}</span>
                          </div>
                          <div className="font-bold leading-relaxed">{m.text}</div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Admin Intervention Controls */}
              <div
                className={`p-3 border-t space-y-2.5 ${
                  isDark ? 'bg-[#141a2d] border-gray-800' : 'bg-amber-50/40 border-gray-200'
                }`}
              >
                <div className="text-[11px] font-black flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                  <ShieldAlert className="w-4 h-4" />
                  <span>التدخل الإداري المباشر بين الزبون والحرفي:</span>
                </div>

                {/* Quick Admin Templates */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {ADMIN_QUICK_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl}
                      type="button"
                      onClick={() => setAdminMsgText(tpl)}
                      className={`shrink-0 px-2.5 py-1 rounded-lg border text-[10px] font-bold cursor-pointer ${
                        isDark
                          ? 'bg-gray-900 border-gray-700 text-gray-200 hover:bg-gray-800'
                          : 'bg-white border-amber-300 text-black hover:bg-amber-100'
                      }`}
                    >
                      {tpl.slice(0, 34)}...
                    </button>
                  ))}
                </div>

                {/* Admin Message Input */}
                <form onSubmit={handleSendAdminMessage} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={adminMsgText}
                    onChange={(e) => setAdminMsgText(e.target.value)}
                    placeholder="اكتب رسالة تدخل الإدارة ليراها الزبون والحرفي فوراً..."
                    className={`flex-1 h-10 px-3 rounded-xl border text-xs font-bold outline-none ${
                      isDark
                        ? 'bg-gray-900 border-amber-500/50 text-white placeholder-gray-400'
                        : 'bg-white border-amber-400 text-black placeholder-gray-500'
                    }`}
                  />
                  <button
                    type="submit"
                    className="h-10 px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs inline-flex items-center gap-1.5 cursor-pointer shrink-0 shadow-xs"
                  >
                    <Send className="w-3.5 h-3.5 rtl:rotate-180" />
                    <span>تدخل الآن</span>
                  </button>
                </form>

                {/* Arbitration Action Buttons */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <input
                    type="text"
                    value={agreeTimeDraft}
                    onChange={(e) => setAgreeTimeDraft(e.target.value)}
                    placeholder="موعد اختياري (مثال: اليوم 16:00)"
                    className={`h-9 px-2.5 rounded-xl border text-[11px] font-bold outline-none flex-1 min-w-[140px] ${
                      isDark
                        ? 'bg-gray-900 border-gray-700 text-white'
                        : 'bg-white border-gray-300 text-black'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={handleConfirmAgreedByAdmin}
                    className="h-9 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>تثبيت متفاهمين</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCancelBox((prev) => !prev)}
                    className="h-9 px-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>غير متفاهمين</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleMarkCompletedByAdmin}
                    className="h-9 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>منجز</span>
                  </button>
                  {onAdminCreditCraftsmanByPhone && (
                    <button
                      type="button"
                      onClick={handleCompensateCraftsman}
                      className="h-9 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-black text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Coins className="w-3.5 h-3.5" />
                      <span>+25ن تعويض للحرفي</span>
                    </button>
                  )}
                </div>

                {showCancelBox && (
                  <div
                    className={`p-2.5 rounded-xl border space-y-2 ${
                      isDark
                        ? 'bg-red-950/40 border-red-800'
                        : 'bg-red-50 border-red-300'
                    }`}
                  >
                    <div className="flex items-center gap-1 flex-wrap">
                      {DISAGREEMENT_PRESETS.map((reason) => (
                        <button
                          key={reason}
                          type="button"
                          onClick={() => setCancelReasonDraft(reason)}
                          className={`px-2 py-1 rounded-lg text-[10px] font-black border cursor-pointer ${
                            cancelReasonDraft === reason
                              ? 'bg-red-600 text-white border-red-600'
                              : isDark
                              ? 'bg-gray-900 border-gray-700 text-gray-200'
                              : 'bg-white border-red-200 text-black'
                          }`}
                        >
                          {reason}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={cancelReasonDraft}
                        onChange={(e) => setCancelReasonDraft(e.target.value)}
                        placeholder="اكتب سبب عدم التفاهم لإعادة فتح الطلب..."
                        className={`flex-1 h-9 px-2.5 rounded-xl border text-xs font-bold outline-none ${
                          isDark
                            ? 'bg-gray-900 border-gray-700 text-white'
                            : 'bg-white border-gray-300 text-black'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={handleConfirmDisagreedByAdmin}
                        className="h-9 px-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black cursor-pointer shrink-0"
                      >
                        تأكيد وإعادة فتح
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
