import React, { useMemo, useRef, useState } from 'react';
import {
  Phone,
  MessageSquare,
  MessageCircle,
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
  CheckCheck,
  Copy,
  Check,
  UserPlus,
  Bot,
  Image as ImageIcon,
  Lock
} from 'lucide-react';
import {
  CraftsmanUser,
  DialogueChannel,
  RequestDialogueMessage,
  RequestItem
} from '../../types';
import { formatRelativeTime, getCraftIcon } from '../../data/constants';
import {
  ConnectionAgreementState,
  getConnectionAgreementState,
  getMessageChannel,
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
    text: string,
    channel?: DialogueChannel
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

type FilterMode = 'all' | ConnectionAgreementState | 'unassigned';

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

const ADMIN_TEMPLATES_BY_CHANNEL: Record<DialogueChannel, string[]> = {
  admin_customer: [
    'مرحباً بك، معك إدارة خدّام DZ في محادثة خاصة بك. هل تم الاتفاق مع الحرفي أم تحتاج حرفياً آخر؟',
    'هل تواصل معك الحرفي في الموعد؟ يمكنك الرد علينا هنا بسرية تامة.',
    'سنتابع طلبك فوراً ويمكننا ربطك بحرفي موثوق آخر من ولايتك.'
  ],
  admin_craftsman: [
    'مرحباً بك، معك إدارة خدّام DZ في محادثة خاصة بك. كيف جرى تواصلك مع هذا الزبون؟',
    'إذا لم يرد الزبون على الهاتف أو تم إلغاء الموعد أخبرنا هنا لتعويض نقاطك.',
    'يرجى تأكيد السعر والموعد مع الزبون وإبلاغنا إذا احتجت مساعدة.'
  ],
  shared: [
    'مرحباً بكم، معكم إدارة خدّام DZ للمساعدة والتوفيق بينكما.',
    'يرجى تأكيد السعر النهائي وموعد القدوم هنا في الحوار لتثبيت الاتفاق.',
    'يرجى احترام الموعد المتفق عليه وإبلاغ الطرف الآخر في حال وجود أي تأخير.'
  ]
};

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
  const [chatChannel, setChatChannel] = useState<DialogueChannel>('shared');

  const [adminMsgText, setAdminMsgText] = useState('');
  const [senderRoleMode, setSenderRoleMode] = useState<'admin' | 'bot'>('admin');
  const [agreeTimeDraft, setAgreeTimeDraft] = useState('');
  const [showCancelBox, setShowCancelBox] = useState(false);
  const [cancelReasonDraft, setCancelReasonDraft] = useState('');
  const [assignCraftsmanId, setAssignCraftsmanId] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [expandedPhoto, setExpandedPhoto] = useState(false);

  const composerSectionRef = useRef<HTMLDivElement>(null);
  const msgInputRef = useRef<HTMLInputElement>(null);

  const mappedItems = useMemo(() => {
    return requests.map((req) => {
      const isConnected = isConnectedCustomerCraftsmanRequest(req, revealedSet);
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
        isConnected,
        state,
        craftsmanLabel:
          craftsmanLabel || matchedCraftsman?.name || (isConnected ? `حرفي ${req.craft}` : ''),
        matchedCraftsman,
        messages,
        lastMsgTs
      };
    });
  }, [requests, craftsmen, revealedSet]);

  const counts = useMemo(() => {
    let allConnected = 0;
    let agreed = 0;
    let disagreed = 0;
    let negotiating = 0;
    let unassigned = 0;
    for (const item of mappedItems) {
      if (!item.isConnected) {
        if (item.req.status !== 'completed') unassigned++;
        continue;
      }
      allConnected++;
      if (item.state === 'agreed') agreed++;
      else if (item.state === 'disagreed') disagreed++;
      else negotiating++;
    }
    return {
      all: allConnected,
      agreed,
      disagreed,
      negotiating,
      unassigned
    };
  }, [mappedItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mappedItems
      .filter((item) => {
        if (filterMode === 'unassigned') {
          if (item.isConnected || item.req.status === 'completed') return false;
        } else {
          if (!item.isConnected) return false;
          if (filterMode !== 'all' && item.state !== filterMode) return false;
        }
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
      })
      .sort((a, b) => b.lastMsgTs - a.lastMsgTs);
  }, [mappedItems, filterMode, searchQuery]);

  const activeItem = useMemo(() => {
    if (selectedReqId) {
      const found = filteredItems.find((i) => i.req.id === selectedReqId);
      if (found) return found;
      const fallback = mappedItems.find((i) => i.req.id === selectedReqId);
      if (fallback) return fallback;
    }
    return filteredItems[0] || null;
  }, [selectedReqId, filteredItems, mappedItems]);

  const sortedCandidateCraftsmen = useMemo(() => {
    if (!activeItem) return craftsmen;
    const reqCraft = String(activeItem.req.craft || '').trim();
    const reqWilaya = String(activeItem.req.wilaya || '').trim();
    return [...craftsmen].sort((a, b) => {
      const scoreA =
        (a.craft === reqCraft ? 2 : 0) + (a.wilaya === reqWilaya ? 1 : 0);
      const scoreB =
        (b.craft === reqCraft ? 2 : 0) + (b.wilaya === reqWilaya ? 1 : 0);
      return scoreB - scoreA;
    });
  }, [craftsmen, activeItem]);

  const activeChannelCounts = useMemo(() => {
    if (!activeItem) {
      return { shared: 0, admin_customer: 0, admin_craftsman: 0 };
    }
    let shared = 0;
    let admin_customer = 0;
    let admin_craftsman = 0;
    for (const m of activeItem.messages) {
      const ch = getMessageChannel(m);
      if (ch === 'admin_customer') admin_customer++;
      else if (ch === 'admin_craftsman') admin_craftsman++;
      else shared++;
    }
    return { shared, admin_customer, admin_craftsman };
  }, [activeItem]);

  const visibleMessages = useMemo(() => {
    if (!activeItem) return [];
    return activeItem.messages.filter((m) => getMessageChannel(m) === chatChannel);
  }, [activeItem, chatChannel]);

  const isMobileDetailOpen = Boolean(selectedReqId && activeItem);

  const openPrivateChatChannel = (channel: DialogueChannel) => {
    setChatChannel(channel);
    setTimeout(() => {
      composerSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      msgInputRef.current?.focus();
    }, 60);
  };

  const handleCopyPhone = async (labelKey: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(labelKey);
      setTimeout(() => setCopiedKey(null), 1500);
      showNotice(`تم نسخ الرقم ${value} ✓`);
    } catch {
      showNotice(value);
    }
  };

  const handleAssignCraftsman = (craftsmanId: string) => {
    if (!activeItem || !craftsmanId) return;
    const chosen = craftsmen.find((c) => c.id === craftsmanId);
    if (!chosen) return;
    const req = activeItem.req;
    const updatedReq: RequestItem = {
      ...req,
      revealedByCraftsmanName: chosen.name,
      status: req.status === 'completed' ? 'completed' : 'in_progress'
    };
    onUpdateRequest(updatedReq);
    onSendDialogueMessage(
      updatedReq,
      'admin',
      'إدارة خدّام DZ',
      `🔗 ربطت الإدارة الحرفي (${chosen.name} — ${chosen.craft}) بهذا الطلب لبدء التواصل مع الزبون.`,
      'shared'
    );
    setAssignCraftsmanId('');
    if (filterMode === 'unassigned') {
      setFilterMode('all');
    }
    setSelectedReqId(updatedReq.id);
    showNotice(`✅ تم ربط الحرفي (${chosen.name}) بطلب الزبون بنجاح`);
  };

  const handleSendAdminMessage = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activeItem) return;
    const clean = adminMsgText.trim();
    if (!clean) return;
    if (chatChannel === 'admin_craftsman' && !activeItem.craftsmanLabel) {
      showNotice('⚠️ يرجى ربط حرفي بالطلب أولاً لمراسلته بشكل فردي.');
      return;
    }
    onSendDialogueMessage(
      activeItem.req,
      senderRoleMode,
      senderRoleMode === 'bot' ? 'البوت المساعد' : 'إدارة خدّام DZ',
      clean,
      chatChannel
    );
    setAdminMsgText('');
    if (chatChannel === 'admin_customer') {
      showNotice('💬 تم إرسال رسالتك الفردية للزبون وحده!');
    } else if (chatChannel === 'admin_craftsman') {
      showNotice(`💬 تم إرسال رسالتك الفردية للحرفي (${activeItem.craftsmanLabel}) وحده!`);
    } else {
      showNotice('🛡️ تم إرسال رسالة الإدارة في الحوار المشترك!');
    }
  };

  const handleConfirmAgreedByAdmin = () => {
    if (!activeItem) return;
    const req = activeItem.req;
    const craftsmanName = activeItem.craftsmanLabel || `حرفي ${req.craft}`;
    const timeNote =
      agreeTimeDraft.trim() || req.agreementTimeNote || 'تم تثبيت الاتفاق بإشراف الإدارة';
    const updatedReq: RequestItem = {
      ...req,
      isAgreed: true,
      revealedByCraftsmanName: req.revealedByCraftsmanName || craftsmanName,
      agreedByCraftsmanName: req.agreedByCraftsmanName || craftsmanName,
      agreementTimeNote: timeNote,
      cancellationReason: '',
      status: req.status === 'completed' ? 'completed' : 'in_progress'
    };
    onUpdateRequest(updatedReq);
    onSendDialogueMessage(
      updatedReq,
      'admin',
      'إدارة خدّام DZ',
      `🤝 ثبتت الإدارة الاتفاق بين الطرفين (${craftsmanName}) — الموعد: ${timeNote}`,
      'shared'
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
      `⚠️ سجلت الإدارة عدم التفاهم وأعادت فتح الطلب — السبب: ${reason}`,
      'shared'
    );
    setCancelReasonDraft('');
    setShowCancelBox(false);
    showNotice('✓ تم تسجيل عدم التفاهم وإعادة فتح الطلب');
  };

  const handleMarkCompletedByAdmin = () => {
    if (!activeItem) return;
    const req = activeItem.req;
    const craftsmanName = activeItem.craftsmanLabel || `حرفي ${req.craft}`;
    const updatedReq: RequestItem = {
      ...req,
      isAgreed: true,
      agreedByCraftsmanName: req.agreedByCraftsmanName || craftsmanName,
      revealedByCraftsmanName: req.revealedByCraftsmanName || craftsmanName,
      status: 'completed'
    };
    onUpdateRequest(updatedReq);
    onSendDialogueMessage(
      updatedReq,
      'admin',
      'إدارة خدّام DZ',
      '🏁 أكدت الإدارة إتمام العمل بنجاح بين الزبون والحرفي.',
      'shared'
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
      showNotice('⚠️ يرجى ربط الحرفي من القائمة أولاً لتعويض نقاطه.');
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
      `🪙 تدخلت الإدارة ومنحت الحرفي (${activeItem.craftsmanLabel}) تعويضاً بـ +25 نقطة.`,
      'admin_craftsman'
    );
  };

  const renderStatusLabel = (
    isConnected: boolean,
    state: ConnectionAgreementState,
    req: RequestItem
  ) => {
    if (!isConnected) {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 dark:text-slate-300">
          <UserPlus className="w-3.5 h-3.5 text-amber-500" />
          <span>بانتظار ربط حرفي</span>
        </span>
      );
    }
    if (req.status === 'completed') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
          <CheckCheck className="w-3.5 h-3.5" />
          <span>منجز ومتفاهمين</span>
        </span>
      );
    }
    if (state === 'agreed') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>متفاهمين</span>
        </span>
      );
    }
    if (state === 'disagreed') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-red-600 dark:text-red-400">
          <XCircle className="w-3.5 h-3.5" />
          <span>غير متفاهمين</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-400">
        <Clock className="w-3.5 h-3.5" />
        <span>قيد الحوار</span>
      </span>
    );
  };

  const formatMsgDateTime = (ts: number) => {
    try {
      const d = new Date(ts);
      const time = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
      const date = d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
      return `${date} · ${time}`;
    } catch {
      return '';
    }
  };

  const customerPhoto = activeItem?.req.photoMediaUrl || activeItem?.req.photoUrl || '';

  return (
    <div className="space-y-3 flex flex-col">
      {/* Compact Workspace Toolbar: Segmented Filter Tabs + Search */}
      <div
        className={`p-2.5 rounded-xl border flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 shrink-0 ${
          isDark ? 'bg-slate-900/70 border-slate-800' : 'bg-slate-50 border-slate-200'
        }`}
      >
        <div
          className={`flex items-center gap-1 p-1 rounded-lg overflow-x-auto no-scrollbar ${
            isDark ? 'bg-slate-950 border border-slate-800' : 'bg-slate-200/70'
          }`}
        >
          {[
            { id: 'all' as FilterMode, label: 'الكل', count: counts.all },
            { id: 'negotiating' as FilterMode, label: 'قيد الحوار', count: counts.negotiating },
            { id: 'agreed' as FilterMode, label: 'متفاهمين', count: counts.agreed },
            { id: 'disagreed' as FilterMode, label: 'غير متفاهمين', count: counts.disagreed },
            { id: 'unassigned' as FilterMode, label: 'بانتظار حرفي', count: counts.unassigned }
          ].map((tab) => {
            const active = filterMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setFilterMode(tab.id);
                  setSelectedReqId(null);
                  setExpandedPhoto(false);
                }}
                className={`whitespace-nowrap shrink-0 px-3 py-1.5 rounded-md text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                  active
                    ? isDark
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'bg-white text-slate-950 shadow-2xs'
                    : isDark
                    ? 'text-slate-300 hover:text-white'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                <span>{tab.label}</span>
                <span className="font-mono tabular-nums text-[11px] opacity-75">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72 shrink-0">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث بالهاتف، الحرفي، الطلب أو الولاية..."
            className={`w-full h-9 pr-8 pl-3 rounded-lg border text-xs font-bold outline-none transition ${
              isDark
                ? 'bg-slate-950 border-slate-800 text-white placeholder-slate-500 focus:border-emerald-500'
                : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-emerald-600'
            }`}
          />
          <Search className="w-3.5 h-3.5 absolute right-2.5 top-2.5 text-slate-400 pointer-events-none" />
        </div>
      </div>

      {/* Empty State */}
      {filteredItems.length === 0 ? (
        <div
          className={`flex-1 p-10 rounded-xl border text-center flex flex-col items-center justify-center gap-2 ${
            isDark ? 'bg-slate-900/50 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700'
          }`}
        >
          <Users className="w-8 h-8 opacity-40" />
          <div className="font-bold text-sm">لا توجد عمليات تواصل مطابقة</div>
          <p className="text-xs opacity-75 max-w-md">
            اختر «بانتظار حرفي» لربط طلبات الزبائن المفتوحة بحرفيين، أو ستظهر هنا الحوارات تلقائياً فور كشف أي حرفي لرقم زبون.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 flex-1 min-h-0">
          {/* LEFT LIST: Threads & Customer-Craftsman Connections */}
          <div
            className={`lg:col-span-5 rounded-xl border overflow-y-auto divide-y min-h-[260px] lg:max-h-[70vh] ${
              isMobileDetailOpen ? 'hidden lg:block' : 'block'
            } ${
              isDark
                ? 'bg-slate-900/50 border-slate-800 divide-slate-800'
                : 'bg-white border-slate-200 divide-slate-100'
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
                    setExpandedPhoto(false);
                    setAssignCraftsmanId('');
                  }}
                  className={`w-full text-right p-3 transition cursor-pointer space-y-1.5 block ${
                    isSelected
                      ? isDark
                        ? 'bg-emerald-950/50'
                        : 'bg-emerald-50/90'
                      : isDark
                      ? 'hover:bg-slate-800/50'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    {renderStatusLabel(item.isConnected, item.state, item.req)}
                    <span className="text-[11px] font-mono tabular-nums opacity-65 shrink-0">
                      {formatRelativeTime(item.lastMsgTs)}
                    </span>
                  </div>

                  <div className="font-bold text-xs leading-snug line-clamp-1">
                    {getCraftIcon(item.req.craft)} {item.req.title}
                  </div>

                  <div className="flex items-center gap-2 text-[11px] opacity-85 truncate">
                    <span className="font-mono tabular-nums shrink-0" dir="ltr">
                      {item.req.phone}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate font-bold text-sky-600 dark:text-sky-400">
                      {item.craftsmanLabel || 'بدون حرفي بعد'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate opacity-75">{item.req.wilaya}</span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px] pt-0.5">
                    <span className="opacity-70 truncate">
                      {lastMsg
                        ? `${lastMsg.senderName}: ${lastMsg.text}`
                        : item.req.agreementTimeNote
                        ? `الموعد: ${item.req.agreementTimeNote}`
                        : item.req.cancellationReason
                        ? `السبب: ${item.req.cancellationReason}`
                        : 'اضغط لفتح غرفة التواصل'}
                    </span>
                    <span className="shrink-0 font-mono tabular-nums text-[10px] opacity-75">
                      {hasAdminIntervention ? 'تدخل · ' : ''}
                      {item.messages.length}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* RIGHT ROOM: Mediation, Two-Party Contact & Individual/Shared Chat */}
          {activeItem && (
            <div
              className={`lg:col-span-7 flex flex-col rounded-xl border overflow-hidden lg:max-h-[70vh] ${
                isMobileDetailOpen ? 'flex' : 'hidden lg:flex'
              } ${
                isDark
                  ? 'bg-slate-900/70 border-slate-800 text-white'
                  : 'bg-white border-slate-200 text-slate-950'
              }`}
            >
              {/* Mobile Back Header */}
              <div
                className={`lg:hidden px-3 py-2 border-b flex items-center justify-between shrink-0 ${
                  isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedReqId(null)}
                  className="h-9 px-3 rounded-lg bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <ArrowRight className="w-4 h-4" />
                  <span>القائمة ({filteredItems.length})</span>
                </button>
                {renderStatusLabel(activeItem.isConnected, activeItem.state, activeItem.req)}
              </div>

              {/* Request Details & Two-Party Contact Strip */}
              <div
                className={`p-3 border-b space-y-2.5 shrink-0 ${
                  isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50/70 border-slate-200'
                }`}
              >
                {/* Title + Description + Optional Photo */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 text-[11px] opacity-75 flex-wrap">
                      {renderStatusLabel(activeItem.isConnected, activeItem.state, activeItem.req)}
                      <span aria-hidden="true">·</span>
                      <span>{activeItem.req.craft}</span>
                      <span aria-hidden="true">·</span>
                      <span>{activeItem.req.wilaya}</span>
                    </div>
                    <h4 className="font-bold text-sm leading-snug">{activeItem.req.title}</h4>
                    {activeItem.req.desc && (
                      <p className="text-xs opacity-80 leading-relaxed line-clamp-2">
                        {activeItem.req.desc}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {customerPhoto && (
                      <button
                        type="button"
                        onClick={() => setExpandedPhoto((p) => !p)}
                        className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                          isDark
                            ? 'bg-slate-800 border-slate-700 text-sky-300'
                            : 'bg-white border-slate-300 text-slate-700'
                        }`}
                        title="معاينة صورة الزبون"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>صورة</span>
                      </button>
                    )}
                    {onDeleteRequest && (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteRequest(activeItem.req.id);
                          setSelectedReqId(null);
                        }}
                        className="h-8 w-8 rounded-lg border border-red-500/30 text-red-500 hover:bg-red-500/10 flex items-center justify-center cursor-pointer"
                        title="حذف الطلب"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {expandedPhoto && customerPhoto && (
                  <div className="rounded-lg overflow-hidden border border-slate-300 dark:border-slate-700 max-h-44 bg-black/5 flex items-center justify-center">
                    <img
                      src={customerPhoto}
                      alt="صورة طلب الزبون"
                      referrerPolicy="no-referrer"
                      className="max-h-44 object-contain"
                    />
                  </div>
                )}

                {/* Customer <-> Craftsman Direct Contact Strip (With Individual Chat Buttons Under WhatsApp) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {/* Customer Box */}
                  <div
                    className={`p-2.5 rounded-lg border space-y-1.5 ${
                      isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold">الزبون</span>
                      <button
                        type="button"
                        onClick={() => handleCopyPhone('cust', activeItem.req.phone)}
                        className="font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1 cursor-pointer"
                        dir="ltr"
                      >
                        <span>{activeItem.req.phone}</span>
                        {copiedKey === 'cust' ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <Copy className="w-3 h-3 opacity-60" />
                        )}
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <a
                        href={`tel:${activeItem.req.phone.replace(/\s+/g, '')}`}
                        className="flex-1 h-9 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 no-underline whitespace-nowrap"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>اتصال بالزبون</span>
                      </a>
                      <a
                        href={`https://wa.me/213${activeItem.req.phone.replace(/\D/g, '').replace(/^0/, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 h-9 rounded-md bg-[#25D366] hover:bg-[#20ba59] text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 no-underline whitespace-nowrap"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>واتساب</span>
                      </a>
                    </div>
                    {/* Dedicated Private Chat Button Directly Under Customer WhatsApp */}
                    <button
                      type="button"
                      onClick={() => openPrivateChatChannel('admin_customer')}
                      className={`w-full h-9 rounded-md border text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition whitespace-nowrap ${
                        chatChannel === 'admin_customer'
                          ? 'bg-emerald-700 text-white border-emerald-700 ring-2 ring-emerald-400/40'
                          : isDark
                          ? 'bg-emerald-950/50 border-emerald-700/60 text-emerald-300 hover:bg-emerald-900/60'
                          : 'bg-emerald-50 border-emerald-300 text-emerald-900 hover:bg-emerald-100'
                      }`}
                    >
                      <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>محادثة فردية: الزبون وحده</span>
                      {activeChannelCounts.admin_customer > 0 && (
                        <span className="font-mono tabular-nums text-[10px] opacity-85">
                          ({activeChannelCounts.admin_customer})
                        </span>
                      )}
                    </button>
                  </div>

                  {/* Craftsman Box */}
                  <div
                    className={`p-2.5 rounded-lg border space-y-1.5 ${
                      isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold truncate">
                        {activeItem.craftsmanLabel || 'حرفي غير محدد'}
                      </span>
                      {activeItem.matchedCraftsman?.phone && (
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyPhone('craft', activeItem.matchedCraftsman!.phone)
                          }
                          className="font-mono tabular-nums font-bold text-sky-600 dark:text-sky-400 inline-flex items-center gap-1 cursor-pointer shrink-0"
                          dir="ltr"
                        >
                          <span>{activeItem.matchedCraftsman.phone}</span>
                          {copiedKey === 'craft' ? (
                            <Check className="w-3 h-3" />
                          ) : (
                            <Copy className="w-3 h-3 opacity-60" />
                          )}
                        </button>
                      )}
                    </div>

                    {activeItem.matchedCraftsman?.phone ? (
                      <div className="flex items-center gap-1.5">
                        <a
                          href={`tel:${activeItem.matchedCraftsman.phone.replace(/\s+/g, '')}`}
                          className="flex-1 h-9 rounded-md bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 no-underline whitespace-nowrap"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>اتصال بالحرفي</span>
                        </a>
                        <a
                          href={`https://wa.me/213${activeItem.matchedCraftsman.phone
                            .replace(/\D/g, '')
                            .replace(/^0/, '')}`}
                          target="_blank"
                          rel="noreferrer"
                          className="flex-1 h-9 rounded-md bg-[#25D366] hover:bg-[#20ba59] text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 no-underline whitespace-nowrap"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>واتساب</span>
                        </a>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <select
                          value={assignCraftsmanId}
                          onChange={(e) => {
                            setAssignCraftsmanId(e.target.value);
                            if (e.target.value) handleAssignCraftsman(e.target.value);
                          }}
                          className={`w-full h-9 px-2 rounded-md border text-[11px] font-bold outline-none cursor-pointer ${
                            isDark
                              ? 'bg-slate-900 border-slate-700 text-white'
                              : 'bg-slate-50 border-slate-300 text-slate-900'
                          }`}
                        >
                          <option value="">+ ربط حرفي بالزبون...</option>
                          {sortedCandidateCraftsmen.slice(0, 40).map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name} ({c.craft} · {c.wilaya || 'الجزائر'})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* Dedicated Private Chat Button Directly Under Craftsman WhatsApp */}
                    <button
                      type="button"
                      onClick={() => openPrivateChatChannel('admin_craftsman')}
                      className={`w-full h-9 rounded-md border text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition whitespace-nowrap ${
                        chatChannel === 'admin_craftsman'
                          ? 'bg-sky-700 text-white border-sky-700 ring-2 ring-sky-400/40'
                          : isDark
                          ? 'bg-sky-950/50 border-sky-700/60 text-sky-300 hover:bg-sky-900/60'
                          : 'bg-sky-50 border-sky-300 text-sky-900 hover:bg-sky-100'
                      }`}
                    >
                      <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>محادثة فردية: الحرفي وحده</span>
                      {activeChannelCounts.admin_craftsman > 0 && (
                        <span className="font-mono tabular-nums text-[10px] opacity-85">
                          ({activeChannelCounts.admin_craftsman})
                        </span>
                      )}
                    </button>
                  </div>
                </div>

                {/* Agreement / Disagreement Note */}
                {activeItem.state === 'agreed' && (
                  <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                    <Handshake className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      متفاهمين — الموعد: {activeItem.req.agreementTimeNote || 'تم التأكيد'}
                    </span>
                  </div>
                )}
                {activeItem.state === 'disagreed' && (
                  <div className="text-xs font-bold text-red-600 dark:text-red-400 flex items-center gap-1.5">
                    <XCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>غير متفاهمين — السبب: {activeItem.req.cancellationReason}</span>
                  </div>
                )}
              </div>

              {/* Conversation Channel Switcher (Private Customer / Private Craftsman / Shared) */}
              <div
                className={`px-3 py-2 border-b flex items-center justify-between gap-2 flex-wrap shrink-0 ${
                  isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-100/70 border-slate-200'
                }`}
              >
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                  {[
                    {
                      id: 'admin_customer' as DialogueChannel,
                      label: 'الزبون وحده',
                      count: activeChannelCounts.admin_customer,
                      activeClass: 'bg-emerald-600 text-white border-emerald-600'
                    },
                    {
                      id: 'admin_craftsman' as DialogueChannel,
                      label: 'الحرفي وحده',
                      count: activeChannelCounts.admin_craftsman,
                      activeClass: 'bg-sky-600 text-white border-sky-600'
                    },
                    {
                      id: 'shared' as DialogueChannel,
                      label: 'الحوار المشترك',
                      count: activeChannelCounts.shared,
                      activeClass: 'bg-amber-500 text-black border-amber-500'
                    }
                  ].map((ch) => {
                    const isChActive = chatChannel === ch.id;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => setChatChannel(ch.id)}
                        className={`px-2.5 py-1 rounded-md border text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition ${
                          isChActive
                            ? ch.activeClass
                            : isDark
                            ? 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                            : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {ch.id !== 'shared' && <Lock className="w-3 h-3 opacity-80" />}
                        <span>{ch.label}</span>
                        <span className="font-mono tabular-nums text-[10px] opacity-80">
                          {ch.count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <span className="text-[11px] font-bold opacity-75">
                  {chatChannel === 'admin_customer'
                    ? 'خاصة بالإدارة والزبون فقط (لا يراها الحرفي)'
                    : chatChannel === 'admin_craftsman'
                    ? 'خاصة بالإدارة والحرفي فقط (لا يراها الزبون)'
                    : 'يراها الزبون والحرفي والإدارة معاً'}
                </span>
              </div>

              {/* Conversation Thread */}
              <div className="flex-1 overflow-y-auto p-3 space-y-2.5 min-h-[200px]">
                {visibleMessages.length === 0 ? (
                  <div
                    className={`h-full min-h-[150px] flex flex-col items-center justify-center text-center p-4 rounded-lg border border-dashed ${
                      isDark
                        ? 'border-slate-800 text-slate-400'
                        : 'border-slate-300 text-slate-500'
                    }`}
                  >
                    <p className="text-xs font-bold">
                      {chatChannel === 'admin_customer'
                        ? 'لا توجد رسائل فردية مع الزبون بعد.'
                        : chatChannel === 'admin_craftsman'
                        ? 'لا توجد رسائل فردية مع الحرفي بعد.'
                        : 'لا توجد رسائل في الحوار المشترك بعد.'}
                    </p>
                    <p className="text-[11px] mt-1 opacity-80">
                      {chatChannel === 'admin_customer'
                        ? 'اكتب رسالتك في الأسفل ليراها الزبون وحده ويتمكن من الرد عليك.'
                        : chatChannel === 'admin_craftsman'
                        ? 'اكتب رسالتك في الأسفل ليراها الحرفي وحده ويتمكن من الرد عليك.'
                        : 'أرسل رسالة أدناه ليراها الزبون والحرفي معاً في شاشة الطلب.'}
                    </p>
                  </div>
                ) : (
                  visibleMessages.map((m: RequestDialogueMessage) => {
                    if (m.sender === 'admin') {
                      return (
                        <div
                          key={m.id}
                          className={`p-2.5 rounded-lg border text-xs space-y-1 ${
                            isDark
                              ? 'bg-amber-950/40 border-amber-500/40 text-amber-100'
                              : 'bg-amber-50 border-amber-300 text-amber-950'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[11px] font-bold">
                            <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                              <ShieldAlert className="w-3.5 h-3.5" />
                              <span>{m.senderName}</span>
                            </span>
                            <span className="font-mono tabular-nums opacity-70">
                              {formatMsgDateTime(m.ts)}
                            </span>
                          </div>
                          <p className="leading-relaxed">{m.text}</p>
                        </div>
                      );
                    }
                    if (m.sender === 'bot') {
                      return (
                        <div
                          key={m.id}
                          className={`px-3 py-1.5 rounded-lg text-[11px] text-center border ${
                            isDark
                              ? 'bg-slate-900 border-slate-800 text-slate-300'
                              : 'bg-slate-50 border-slate-200 text-slate-700'
                          }`}
                        >
                          <span>{m.text}</span>
                          <span className="mx-1.5 opacity-50">·</span>
                          <span className="font-mono tabular-nums opacity-70">
                            {formatMsgDateTime(m.ts)}
                          </span>
                        </div>
                      );
                    }
                    const isCust = m.sender === 'customer';
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${isCust ? 'items-start' : 'items-end'}`}
                      >
                        <div
                          className={`max-w-[85%] p-2.5 rounded-lg border text-xs space-y-1 ${
                            isCust
                              ? isDark
                                ? 'bg-emerald-950/40 border-emerald-800/70 text-white'
                                : 'bg-emerald-50 border-emerald-200 text-slate-950'
                              : isDark
                              ? 'bg-sky-950/40 border-sky-800/70 text-white'
                              : 'bg-sky-50 border-sky-200 text-slate-950'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3 text-[11px] font-bold">
                            <span>{isCust ? 'الزبون' : m.senderName}</span>
                            <span className="font-mono tabular-nums opacity-65">
                              {formatMsgDateTime(m.ts)}
                            </span>
                          </div>
                          <p className="leading-relaxed">{m.text}</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Admin Mediation Composer & Arbitration Controls */}
              <div
                ref={composerSectionRef}
                className={`p-3 border-t space-y-2 shrink-0 ${
                  isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}
              >
                {/* Quick Templates for Current Channel */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {ADMIN_TEMPLATES_BY_CHANNEL[chatChannel].map((tpl) => (
                    <button
                      key={tpl}
                      type="button"
                      onClick={() => setAdminMsgText(tpl)}
                      className={`shrink-0 px-2.5 py-1 rounded-md border text-[11px] font-medium cursor-pointer transition ${
                        isDark
                          ? 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white'
                          : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {tpl.slice(0, 36)}...
                    </button>
                  ))}
                </div>

                {/* Message Form */}
                <form onSubmit={handleSendAdminMessage} className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSenderRoleMode((m) => (m === 'admin' ? 'bot' : 'admin'))}
                    className={`h-9 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap ${
                      senderRoleMode === 'bot'
                        ? 'bg-teal-600 text-white border-teal-600'
                        : isDark
                        ? 'bg-slate-950 border-slate-700 text-amber-400'
                        : 'bg-white border-slate-300 text-amber-700'
                    }`}
                    title="تبديل صفة المرسل: الإدارة أو البوت"
                  >
                    {senderRoleMode === 'bot' ? (
                      <Bot className="w-3.5 h-3.5" />
                    ) : (
                      <ShieldAlert className="w-3.5 h-3.5" />
                    )}
                    <span>{senderRoleMode === 'bot' ? 'البوت' : 'الإدارة'}</span>
                  </button>

                  <input
                    ref={msgInputRef}
                    type="text"
                    value={adminMsgText}
                    onChange={(e) => setAdminMsgText(e.target.value)}
                    placeholder={
                      chatChannel === 'admin_customer'
                        ? 'اكتب محادثة فردية للزبون وحده...'
                        : chatChannel === 'admin_craftsman'
                        ? 'اكتب محادثة فردية للحرفي وحده...'
                        : 'اكتب رسالة في الحوار المشترك...'
                    }
                    className={`flex-1 h-9 px-3 rounded-lg border text-xs font-bold outline-none ${
                      isDark
                        ? 'bg-slate-950 border-slate-700 text-white placeholder-slate-500'
                        : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'
                    }`}
                  />

                  <button
                    type="submit"
                    className={`h-9 px-3.5 rounded-lg text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap ${
                      chatChannel === 'admin_craftsman'
                        ? 'bg-sky-600 hover:bg-sky-700'
                        : 'bg-emerald-600 hover:bg-emerald-700'
                    }`}
                  >
                    <Send className="w-3.5 h-3.5 rtl:rotate-180" />
                    <span>
                      {chatChannel === 'admin_customer'
                        ? 'إرسال للزبون'
                        : chatChannel === 'admin_craftsman'
                        ? 'إرسال للحرفي'
                        : 'إرسال للجميع'}
                    </span>
                  </button>
                </form>

                {/* Compact Arbitration Row */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <input
                    type="text"
                    value={agreeTimeDraft}
                    onChange={(e) => setAgreeTimeDraft(e.target.value)}
                    placeholder="موعد الاتفاق (اختياري)..."
                    className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold outline-none flex-1 min-w-[130px] ${
                      isDark
                        ? 'bg-slate-950 border-slate-800 text-white'
                        : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={handleConfirmAgreedByAdmin}
                    className="h-8 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>متفاهمين</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCancelBox((prev) => !prev)}
                    className="h-8 px-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>غير متفاهمين</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleMarkCompletedByAdmin}
                    className="h-8 px-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>منجز</span>
                  </button>
                  {onAdminCreditCraftsmanByPhone && (
                    <button
                      type="button"
                      onClick={handleCompensateCraftsman}
                      className="h-8 px-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <Coins className="w-3.5 h-3.5" />
                      <span>+25ن تعويض</span>
                    </button>
                  )}
                </div>

                {showCancelBox && (
                  <div
                    className={`p-2.5 rounded-lg border space-y-2 ${
                      isDark
                        ? 'bg-red-950/30 border-red-800/70'
                        : 'bg-red-50 border-red-200'
                    }`}
                  >
                    <div className="flex items-center gap-1 flex-wrap">
                      {DISAGREEMENT_PRESETS.map((reason) => (
                        <button
                          key={reason}
                          type="button"
                          onClick={() => setCancelReasonDraft(reason)}
                          className={`px-2 py-1 rounded-md text-[11px] font-bold border cursor-pointer ${
                            cancelReasonDraft === reason
                              ? 'bg-red-600 text-white border-red-600'
                              : isDark
                              ? 'bg-slate-900 border-slate-700 text-slate-200'
                              : 'bg-white border-red-200 text-slate-900'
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
                        placeholder="سبب عدم التفاهم لإعادة فتح الطلب..."
                        className={`flex-1 h-8 px-2.5 rounded-lg border text-xs font-bold outline-none ${
                          isDark
                            ? 'bg-slate-900 border-slate-700 text-white'
                            : 'bg-white border-slate-300 text-slate-900'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={handleConfirmDisagreedByAdmin}
                        className="h-8 px-3 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        تأكيد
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
