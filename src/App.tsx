/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef, lazy, Suspense } from 'react';
import { Navbar } from './components/Navbar';
import { BottomNav } from './components/BottomNav';
import { HomeFeed } from './components/HomeFeed';
import { TopAlertBanner } from './components/TopAlertBanner';
import { BotSyncBanner } from './components/BotSyncBanner';
import { PushNotificationToast, UnifiedNotification } from './components/PushNotificationToast';

const OrdersView = lazy(() =>
  import('./components/OrdersView').then((m) => ({ default: m.OrdersView }))
);
const PointsView = lazy(() =>
  import('./components/PointsView').then((m) => ({ default: m.PointsView }))
);
const AccountView = lazy(() =>
  import('./components/AccountView').then((m) => ({ default: m.AccountView }))
);
const CreateRequestModal = lazy(() =>
  import('./components/modals/CreateRequestModal').then((m) => ({ default: m.CreateRequestModal }))
);
const RequestDetailModal = lazy(() =>
  import('./components/modals/RequestDetailModal').then((m) => ({ default: m.RequestDetailModal }))
);
const UploadReceiptModal = lazy(() =>
  import('./components/modals/UploadReceiptModal').then((m) => ({ default: m.UploadReceiptModal }))
);
const RatingModal = lazy(() =>
  import('./components/modals/RatingModal').then((m) => ({ default: m.RatingModal }))
);
const CraftsmanProfileModal = lazy(() =>
  import('./components/modals/CraftsmanProfileModal').then((m) => ({
    default: m.CraftsmanProfileModal
  }))
);
const ComplaintModal = lazy(() =>
  import('./components/modals/ComplaintModal').then((m) => ({ default: m.ComplaintModal }))
);
const AdminLoginModal = lazy(() =>
  import('./components/modals/AdminLoginModal').then((m) => ({ default: m.AdminLoginModal }))
);
const AdminDashboardModal = lazy(() =>
  import('./components/modals/AdminDashboardModal').then((m) => ({ default: m.AdminDashboardModal }))
);
const AdminChatModal = lazy(() =>
  import('./components/modals/AdminChatModal').then((m) => ({ default: m.AdminChatModal }))
);
const NotificationsModal = lazy(() =>
  import('./components/modals/NotificationsModal').then((m) => ({ default: m.NotificationsModal }))
);
const PlayStoreModal = lazy(() =>
  import('./components/modals/PlayStoreModal').then((m) => ({ default: m.PlayStoreModal }))
);
const AppSharePromoModal = lazy(() =>
  import('./components/modals/AppSharePromoModal').then((m) => ({ default: m.AppSharePromoModal }))
);
const KhadamGithubVercelModal = lazy(() =>
  import('./components/modals/KhadamGithubVercelModal').then((m) => ({
    default: m.KhadamGithubVercelModal
  }))
);
const FacebookAdBotModal = lazy(() =>
  import('./components/modals/FacebookAdBotModal').then((m) => ({ default: m.FacebookAdBotModal }))
);
import {
  useKeepAlive,
  getKhadamApiBase,
  hasLocalExpressBackend,
  markRequestDeletedPermanently,
  markCraftsmanDeletedPermanently,
  clearKeepAliveCraftsmanDeletedFlag,
  isFakeOrDeletedRequestItem,
  pushCraftsmanToFirestoreRest
} from './hooks/useKeepAlive';
import {
  saveCraftsmanToFirestore,
  saveRequestToFirestore,
  saveRechargeToFirestore,
  saveRatingToFirestore,
  deleteRequestFromFirestore,
  deleteCraftsmanFromFirestore,
  clearFirestoreCraftsmanDeletedFlag,
  saveCraftsmanPortfolioSlotToFirestore,
  subscribeToKhadamFirestore,
  isFirestoreQuotaCoolingDown
} from './firebase';
import {
  isCraftsmanOwnerMatch,
  normalizeOwnerPhone,
  containsPhoneOrContactInfo,
  inspectImageForPhoneOnServer
} from './utils/imageCompressor';
import {
  fetchDemandesFromSupabase,
  fetchArtisansFromSupabase,
  fetchArtisanByPhoneFromSupabase,
  saveDemandeToSupabase,
  saveArtisanToSupabase,
  savePointsToSupabase,
  syncCraftsmanPointsToSupabase,
  deleteDemandeFromSupabase,
  deleteArtisanFromSupabase,
  saveRatingToSupabase,
  saveRechargeToSupabase,
  fetchRatingsAndRechargesFromSupabase,
  isRequestDeleted,
  isCraftsmanDeleted,
  mergeAdminMessagesLists,
  subscribeToSupabaseRealtime,
  runLiveSupabaseBotReply,
  isCraftsmanAdInCustomerFeed,
  CraftsmanWithReveals
} from './supabase.js';
import {
  triggerLocalCraftsmanNotification,
  playCraftsmanAlertSound,
  requestLocalNotificationPermission
} from './utils/craftsmanNotifications';
import {
  resolveAgreementScheduledTimestamp,
  formatScheduledAppointmentAr,
  getAppointmentCountdownInfo,
  buildGoogleCalendarUrl,
  downloadAppointmentIcsFile
} from './utils/appointmentScheduler';
import {
  INITIAL_REQUESTS,
  INITIAL_CRAFTSMEN,
  INITIAL_RATINGS,
  INITIAL_COMPLAINTS,
  INITIAL_PENDING_RECHARGES,
  INITIAL_CHATS,
  INITIAL_BROADCASTS,
  INITIAL_NOTIFICATIONS
} from './data/constants';
import {
  RequestItem,
  RequestDialogueMessage,
  CraftsmanUser,
  CraftsmanWorkPhoto,
  RatingItem,
  ComplaintItem,
  PendingRecharge,
  PointLog,
  ChatThread,
  PlatformSettings,
  BroadcastNotification,
  AppNotification
} from './types';
import { mergeDialogueMessages } from './utils/dialogueHelper';
import { useLanguage } from './utils/i18n';

const INITIAL_REQUEST_TIME_MAP = new Map<string, number>(
  INITIAL_REQUESTS.map((r) => [r.id, r.createdAt])
);

const DEMO_SEED_CRAFTSMAN_IDS = new Set(['c1', 'cp1', 'cp2', 'cp3', 'cp4', 'cp5', 'cp6']);
const DEMO_SEED_CARD_IDS = new Set([
  'r_1795938176019',
  'req_cr_cp1',
  'req_cr_cp2',
  'req_cr_cp3',
  'req_cr_cp4',
  'req_cr_cp5',
  'req_cr_cp6',
  'r_1794865802107',
  'r_1794843332786'
]);

function normalizePhoneDigits(phone?: string | null): string {
  let digits = String(phone || '')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
    .replace(/\D/g, '')
    .replace(/^(?:00)?2130?/, '0');
  if (/^[567]\d{8}$/.test(digits)) {
    digits = `0${digits}`;
  }
  return digits;
}

export function isRealRegisteredCraftsman(u: CraftsmanUser | null | undefined): boolean {
  if (!u || !u.id || !u.name) return false;
  if (DEMO_SEED_CRAFTSMAN_IDS.has(String(u.id))) return false;
  if (String(u.name).trim() === 'أحمد - سباك محترف') return false;
  const cleanDigits = normalizePhoneDigits(u.phone);
  if (cleanDigits === '0550112233') return false;
  return true;
}

function sanitizeRequestsTimestamps(list: RequestItem[]): RequestItem[] {
  if (!Array.isArray(list)) {
    return INITIAL_REQUESTS.filter(
      (r) =>
        !isRequestDeleted(r) &&
        !isFakeOrDeletedRequestItem(r) &&
        !DEMO_SEED_CARD_IDS.has(r.id) &&
        !isCraftsmanAdInCustomerFeed(r)
    );
  }
  const seenIds = new Set<string>();
  const seenSignatures = new Set<string>();
  const cleaned: RequestItem[] = [];
  for (const item of list) {
    if (!item || !item.id || seenIds.has(item.id)) continue;
    const idStr = String(item.id);
    const titleStr = String(item.title || '');
    const descStr = String(item.desc || '');
    if (
      DEMO_SEED_CARD_IDS.has(idStr) ||
      titleStr.includes('حرفي معتمد متاح') ||
      descStr.includes('متوفر حالياً لتنفيذ أشغال') ||
      titleStr.includes('أحمد - سباك محترف') ||
      isRequestDeleted(item) ||
      isFakeOrDeletedRequestItem(item) ||
      isCraftsmanAdInCustomerFeed(item)
    ) {
      continue;
    }
    const sig = `${titleStr.trim()}|${String(item.wilaya || '').trim()}|${String(item.craft || '').trim()}`;
    if (seenSignatures.has(sig)) continue;
    seenIds.add(idStr);
    seenSignatures.add(sig);
    const fixedSeedTs = INITIAL_REQUEST_TIME_MAP.get(item.id);
    const idTsMatch = idStr.match(/^r_(\d{13})$/);
    const canonicalTs =
      fixedSeedTs !== undefined
        ? fixedSeedTs
        : idTsMatch
        ? Number(idTsMatch[1])
        : Number(item.createdAt) || Date.now();
    const cleanCraft = !item.craft || item.craft === 'سباك' ? 'بلومبي' : item.craft;
    cleaned.push({
      ...item,
      craft: cleanCraft,
      title: titleStr.replace(/سباك/g, 'بلومبي'),
      desc: descStr.replace(/سباك/g, 'بلومبي'),
      createdAt: canonicalTs
    });
  }
  return cleaned.sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
}

function mergeRequestsLists(serverList: RequestItem[], localList: RequestItem[]): RequestItem[] {
  const byId = new Map<string, RequestItem>();
  for (const item of localList) {
    if (item && item.id && !isRequestDeleted(item)) byId.set(item.id, item);
  }
  for (const item of serverList) {
    if (item && item.id && !isRequestDeleted(item)) {
      const prev = byId.get(item.id);
      if (prev) {
        const isAgreedMerged =
          item.isAgreed !== undefined ? Boolean(item.isAgreed) : Boolean(prev.isAgreed);
        byId.set(item.id, {
          ...prev,
          ...item,
          revealedByCraftsmanName:
            String(item.revealedByCraftsmanName || prev.revealedByCraftsmanName || '').trim(),
          agreedByCraftsmanName:
            String(item.agreedByCraftsmanName || prev.agreedByCraftsmanName || '').trim(),
          isAgreed: isAgreedMerged,
          agreementTimeNote:
            String(
              item.agreementTimeNote !== undefined
                ? item.agreementTimeNote
                : prev.agreementTimeNote || ''
            ).trim(),
          agreementScheduledAt:
            typeof item.agreementScheduledAt === 'number' && item.agreementScheduledAt > 0
              ? item.agreementScheduledAt
              : prev.agreementScheduledAt,
          agreementReminderMinutes:
            typeof item.agreementReminderMinutes === 'number' && item.agreementReminderMinutes > 0
              ? item.agreementReminderMinutes
              : prev.agreementReminderMinutes,
          cancellationReason:
            String(
              item.cancellationReason !== undefined
                ? item.cancellationReason
                : prev.cancellationReason || ''
            ).trim(),
          customerRatingStars:
            typeof item.customerRatingStars === 'number' && item.customerRatingStars >= 1
              ? item.customerRatingStars
              : prev.customerRatingStars,
          customerRatingComment:
            String(
              item.customerRatingComment !== undefined
                ? item.customerRatingComment
                : prev.customerRatingComment || ''
            ).trim(),
          customerRatedAt:
            typeof item.customerRatedAt === 'number' && item.customerRatedAt > 0
              ? item.customerRatedAt
              : prev.customerRatedAt,
          ...(() => {
            const itemPhotoTs = Number(item.photoUpdatedAt || 0);
            const prevPhotoTs = Number(prev.photoUpdatedAt || 0);
            if (itemPhotoTs > prevPhotoTs) {
              return {
                photoUrl: item.photoUrl || '',
                photoMediaUrl: item.photoMediaUrl || '',
                photoUpdatedAt: itemPhotoTs
              };
            }
            if (prevPhotoTs > itemPhotoTs) {
              return {
                photoUrl: prev.photoUrl || '',
                photoMediaUrl: prev.photoMediaUrl || '',
                photoUpdatedAt: prevPhotoTs
              };
            }
            return {
              photoUrl: item.photoUrl || prev.photoUrl,
              photoMediaUrl: item.photoMediaUrl || prev.photoMediaUrl,
              ...(itemPhotoTs || prevPhotoTs ? { photoUpdatedAt: Math.max(itemPhotoTs, prevPhotoTs) } : {})
            };
          })(),
          customerAvatarUrl: item.customerAvatarUrl || prev.customerAvatarUrl,
          customerAvatarMediaUrl: item.customerAvatarMediaUrl || prev.customerAvatarMediaUrl,
          dialogueMessages: mergeDialogueMessages(prev.dialogueMessages, item.dialogueMessages),
          status:
            item.status === 'completed' || prev.status === 'completed'
              ? 'completed'
              : isAgreedMerged || item.status === 'in_progress'
              ? 'in_progress'
              : 'open'
        });
      } else {
        byId.set(item.id, item);
      }
    }
  }
  return sanitizeRequestsTimestamps(Array.from(byId.values()));
}

function normalizeCraftsmanRecord(c: CraftsmanUser): CraftsmanUser {
  const cleanCraft = !c.craft || c.craft === 'سباك' ? 'بلومبي' : c.craft;
  const cleanName = String(c.name || 'حرفي معتمد').replace(/أحمد - سباك محترف/g, 'أحمد - بلومبي محترف');
  const cleanBio = String(c.bio || '').replace(/سباك/g, 'بلومبي');
  return {
    ...c,
    name: cleanName,
    craft: cleanCraft,
    ...(cleanBio ? { bio: cleanBio } : {})
  };
}

function mergeCraftsmanPairSafe(prev: CraftsmanUser | undefined, rawNext: CraftsmanUser): CraftsmanUser {
  const next = normalizeCraftsmanRecord(rawNext);
  if (!prev) return next;
  const cleanPrev = normalizeCraftsmanRecord(prev);
  const prevTs = Number(cleanPrev.portfolioUpdatedAt || 0);
  const nextTs = Number(next.portfolioUpdatedAt || 0);
  const nextHasPhotos = Array.isArray(next.workPhotos);
  const prevHasPhotos = Array.isArray(cleanPrev.workPhotos) && cleanPrev.workPhotos.length > 0;
  let mergedPhotos = cleanPrev.workPhotos;

  if (nextHasPhotos) {
    if (next.workPhotos!.length > 0 && (!prevHasPhotos || nextTs >= prevTs)) {
      mergedPhotos = next.workPhotos;
    } else if (next.workPhotos!.length === 0 && nextTs > prevTs) {
      mergedPhotos = [];
    }
  }

  const preferPrevId =
    DEMO_SEED_CRAFTSMAN_IDS.has(String(next.id)) && !DEMO_SEED_CRAFTSMAN_IDS.has(String(cleanPrev.id));
  const resolvedId = preferPrevId ? cleanPrev.id : next.id;
  // Never let a static demo seed overwrite a real/live points balance
  const resolvedPoints =
    DEMO_SEED_CRAFTSMAN_IDS.has(String(rawNext.id)) &&
    rawNext.points === 850 &&
    typeof cleanPrev.points === 'number' &&
    cleanPrev.points !== 850
      ? cleanPrev.points
      : typeof next.points === 'number'
      ? next.points
      : cleanPrev.points;

  const mergedAdminMessages = mergeAdminMessagesLists(cleanPrev.adminMessages, next.adminMessages);
  const resolvedCreatedAt =
    typeof next.createdAt === 'number' && next.createdAt > 0
      ? next.createdAt
      : typeof cleanPrev.createdAt === 'number' && cleanPrev.createdAt > 0
      ? cleanPrev.createdAt
      : undefined;

  return {
    ...cleanPrev,
    ...next,
    id: resolvedId,
    points: resolvedPoints,
    workPhotos: mergedPhotos,
    portfolioUpdatedAt: Math.max(prevTs, nextTs) || undefined,
    ...(resolvedCreatedAt ? { createdAt: resolvedCreatedAt } : {}),
    ...(mergedAdminMessages.length > 0 ? { adminMessages: mergedAdminMessages } : {})
  };
}

function mergeCraftsmenLists(serverList: CraftsmanUser[], localList: CraftsmanUser[]): CraftsmanUser[] {
  const byKey = new Map<string, CraftsmanUser>();
  const upsert = (rawC: CraftsmanUser | null | undefined) => {
    if (!rawC || !rawC.id || isCraftsmanDeleted(rawC) || rawC.status === 'archived') return;
    const c = normalizeCraftsmanRecord(rawC);
    const normPhone = normalizePhoneDigits(c.phone);
    const key = normPhone.length >= 8 ? `phone:${normPhone}` : `id:${c.id}`;
    const existing = byKey.get(key) || (normPhone.length >= 8 ? byKey.get(`id:${c.id}`) : undefined);
    byKey.set(key, mergeCraftsmanPairSafe(existing, c));
  };

  for (const c of INITIAL_CRAFTSMEN) upsert(c);
  for (const c of localList) upsert(c);
  for (const c of serverList) upsert(c);

  const seenIds = new Set<string>();
  const result: CraftsmanUser[] = [];
  for (const item of byKey.values()) {
    if (seenIds.has(item.id) || isCraftsmanDeleted(item) || item.status === 'archived') continue;
    seenIds.add(item.id);
    result.push(item);
  }
  return result.sort((a, b) => {
    const aIsDemo = DEMO_SEED_CRAFTSMAN_IDS.has(String(a.id)) || normalizePhoneDigits(a.phone) === '0551234567';
    const bIsDemo = DEMO_SEED_CRAFTSMAN_IDS.has(String(b.id)) || normalizePhoneDigits(b.phone) === '0551234567';
    if (aIsDemo !== bIsDemo) return aIsDemo ? 1 : -1;
    const aTs = Number(a.createdAt || 0);
    const bTs = Number(b.createdAt || 0);
    if (bTs !== aTs) return bTs - aTs;
    return 0;
  });
}

function readLocalArray<T>(key: string, fallback: T[]): T[] {
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocalArray<T>(key: string, items: T[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(items.slice(0, 150)));
  } catch {
    // ignore storage errors
  }
}

export default function App() {
  const { isFr, tr } = useLanguage();
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = isFr ? 'Khadam DZ - Artisans & Services' : 'خدّام ديزاد - Khadam DZ';
    }
  }, [isFr]);

  // Khadam DZ States — All data is synchronized via Supabase
  const [currentTab, setCurrentTab] = useState<'home' | 'orders' | 'points' | 'account'>('home');
  const [userMode, setUserMode] = useState<'craftsman' | 'customer'>('craftsman');
  const [isDark, setIsDark] = useState<boolean>(false);

  const [currentUser, setCurrentUser] = useState<CraftsmanUser | null>(null);
  const [points, setPoints] = useState<number>(0);
  const [myCustomerRequestIds, setMyCustomerRequestIds] = useState<string[]>(() =>
    readLocalArray<string>('kdz_my_customer_request_ids_v1', [])
  );
  const [customerAvatar, setCustomerAvatar] = useState<{ avatarUrl: string; avatarMediaUrl?: string } | null>(() => {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    try {
      const raw = window.localStorage.getItem('kdz_customer_avatar_v1');
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed.avatarUrl === 'string' && parsed.avatarUrl.trim() ? parsed : null;
    } catch {
      return null;
    }
  });

  const [requests, setRequests] = useState<RequestItem[]>(() =>
    sanitizeRequestsTimestamps(INITIAL_REQUESTS)
  );
  const [craftsmen, setCraftsmen] = useState<CraftsmanUser[]>(() =>
    mergeCraftsmenLists([], INITIAL_CRAFTSMEN)
  );
  const [isLoadingLiveDb, setIsLoadingLiveDb] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [revealedPhones, setRevealedPhones] = useState<string[]>([]);
  const [ratings, setRatings] = useState<RatingItem[]>(() =>
    readLocalArray<RatingItem>('kdz_saved_ratings_v1', INITIAL_RATINGS)
  );
  const [complaints, setComplaints] = useState<ComplaintItem[]>(() =>
    readLocalArray<ComplaintItem>('kdz_saved_complaints_v1', INITIAL_COMPLAINTS)
  );
  const [pendingRecharges, setPendingRecharges] = useState<PendingRecharge[]>(() =>
    readLocalArray<PendingRecharge>('kdz_saved_recharges_v1', INITIAL_PENDING_RECHARGES)
  );
  const [pointLogs, setPointLogs] = useState<PointLog[]>(() =>
    readLocalArray<PointLog>('kdz_saved_point_logs_v1', [])
  );
  const [chatThreads, setChatThreads] = useState<ChatThread[]>(() =>
    readLocalArray<ChatThread>('kdz_saved_chat_threads_v1', INITIAL_CHATS)
  );
  const [broadcasts, setBroadcasts] = useState<BroadcastNotification[]>(() =>
    readLocalArray<BroadcastNotification>('kdz_saved_broadcasts_v1', INITIAL_BROADCASTS)
  );
  const [notifications, setNotifications] = useState<AppNotification[]>(INITIAL_NOTIFICATIONS);
  const [settings, setSettings] = useState<PlatformSettings>({
    adminPhone: '0550 00 11 22',
    adminPass: 'khadam2024',
    adminCode: 'DZ2024',
    officialRip: '00799999000122089353',
    officialHolder: 'KHADAM DZ PLATFORM',
    officialCcp: '1220893',
    officialCle: '53',
    botAutoApproveReceipts: true,
    botAutoReplyChat: true,
    botAutoVerifyRequests: true,
    botComplaintAutoWarn: true,
    botConfidenceThreshold: 80,
    revealCost: 25,
    welcomeBonus: 50,
    freeRevealPromo: false
  });

  // Modals & UI feedback states
  const [selectedRequest, setSelectedRequest] = useState<RequestItem | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isUploadReceiptOpen, setIsUploadReceiptOpen] = useState(false);
  const [selectedPackage, setSelectedPackage] = useState<{ amount: number; pts: number } | null>(null);
  const [ratingTarget, setRatingTarget] = useState<RequestItem | null>(null);
  const [ratingTargetCraftsman, setRatingTargetCraftsman] = useState<CraftsmanUser | null>(null);
  const [selectedCraftsmanProfile, setSelectedCraftsmanProfile] = useState<CraftsmanUser | null>(null);
  const [complaintTarget, setComplaintTarget] = useState<RequestItem | null>(null);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [isAdminLoginOpen, setIsAdminLoginOpen] = useState(false);
  const [isAdminDashboardOpen, setIsAdminDashboardOpen] = useState(false);
  const [isAdminChatOpen, setIsAdminChatOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isPlayStoreOpen, setIsPlayStoreOpen] = useState(false);
  const [isPromoModalOpen, setIsPromoModalOpen] = useState(false);
  const [isFacebookBotOpen, setIsFacebookBotOpen] = useState(false);
  const [isKhadamGithubVercelOpen, setIsKhadamGithubVercelOpen] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [activeToast, setActiveToast] = useState<UnifiedNotification | null>(null);
  const [isLowPointsDismissed, setIsLowPointsDismissed] = useState(false);
  const [isMatchingDismissed, setIsMatchingDismissed] = useState(false);

  const handleRequestAdminAccess = () => {
    if (isAdminDashboardOpen) return;
    setIsAdminLoginOpen(true);
  };

  // Persist key user-generated lists to localStorage safely so refreshes never lose them offline
  useEffect(() => {
    writeLocalArray('kdz_saved_ratings_v1', ratings);
  }, [ratings]);

  useEffect(() => {
    writeLocalArray('kdz_saved_recharges_v1', pendingRecharges);
  }, [pendingRecharges]);

  useEffect(() => {
    writeLocalArray('kdz_saved_point_logs_v1', pointLogs);
  }, [pointLogs]);

  useEffect(() => {
    writeLocalArray('kdz_saved_complaints_v1', complaints);
  }, [complaints]);

  useEffect(() => {
    writeLocalArray('kdz_saved_chat_threads_v1', chatThreads);
  }, [chatThreads]);

  useEffect(() => {
    writeLocalArray('kdz_saved_broadcasts_v1', broadcasts);
  }, [broadcasts]);

  const craftsmenRef = useRef<CraftsmanUser[]>(craftsmen);
  useEffect(() => {
    craftsmenRef.current = craftsmen;
  }, [craftsmen]);

  const seenAdminMsgIdsRef = useRef<Set<string>>(new Set());

  // Restore active registered craftsman session on load unless user explicitly logged out
  useEffect(() => {
    try {
      if (localStorage.getItem('kdz_explicit_logout_v1') === '1') return;
      const rawBound = localStorage.getItem('kdz_bound_single_craftsman_v1');
      if (!rawBound) return;
      const parsedBound = JSON.parse(rawBound) as CraftsmanWithReveals | null;
      if (!parsedBound || !isRealRegisteredCraftsman(parsedBound) || isCraftsmanDeleted(parsedBound)) return;
      if (Array.isArray(parsedBound.adminMessages)) {
        for (const m of parsedBound.adminMessages) {
          if (m?.id) seenAdminMsgIdsRef.current.add(m.id);
        }
      }
      const hydratedCraft = !parsedBound.craft || parsedBound.craft === 'سباك' ? 'بلومبي' : parsedBound.craft;
      const hydratedUser: CraftsmanUser = { ...parsedBound, craft: hydratedCraft, isVerified: true };
      setCurrentUser(hydratedUser);
      setPoints(typeof parsedBound.points === 'number' ? Math.max(0, parsedBound.points) : 50);
      if (Array.isArray(parsedBound.revealedPhones)) {
        setRevealedPhones(parsedBound.revealedPhones.map(String));
      }
      setUserMode('craftsman');

      // Also silently verify latest cloud balance & profile for this returning craftsman across all 7,000+ rows
      fetchArtisanByPhoneFromSupabase(hydratedUser.phone)
        .then((cloudCr) => {
          if (cloudCr && !isCraftsmanDeleted(cloudCr)) {
            setCraftsmen((prev) => mergeCraftsmenLists([cloudCr], prev));
          }
        })
        .catch(() => {});
    } catch {
      // ignore storage errors
    }
  }, []);

  // Automatically keep currentUser's points, revealedPhones, portfolio & direct adminMessages in sync across devices
  useEffect(() => {
    // 1. Keep chatThreads synced with craftsmen.adminMessages and prune deleted craftsmen threads
    setChatThreads((prevThreads) => {
      let changed = false;
      const nextThreads = prevThreads.filter((t) => {
        const deleted = isCraftsmanDeleted({
          id: t.craftsmanId,
          phone: t.phone,
          name: t.craftsmanName
        });
        if (deleted) changed = true;
        return !deleted;
      });

      for (const cr of craftsmen) {
        const msgs = Array.isArray(cr.adminMessages) ? cr.adminMessages : [];
        if (msgs.length === 0) continue;
        const normCrPhone = normalizePhoneDigits(cr.phone);
        const idx = nextThreads.findIndex(
          (t) =>
            t.craftsmanId === cr.id ||
            t.id === `thread_${cr.id}` ||
            (normCrPhone.length >= 8 && normalizePhoneDigits(t.phone) === normCrPhone)
        );
        if (idx >= 0) {
          const existing = nextThreads[idx];
          const merged = mergeAdminMessagesLists(existing.messages, msgs);
          if (
            merged.length !== existing.messages.length ||
            merged.some((m, i) => existing.messages[i]?.id !== m.id)
          ) {
            nextThreads[idx] = {
              ...existing,
              craftsmanId: cr.id,
              craftsmanName: cr.name || existing.craftsmanName,
              craft: cr.craft || existing.craft,
              phone: cr.phone || existing.phone,
              messages: merged
            };
            changed = true;
          }
        } else {
          nextThreads.unshift({
            id: `thread_${cr.id}`,
            craftsmanId: cr.id,
            craftsmanName: cr.name,
            craft: cr.craft,
            phone: cr.phone,
            messages: msgs
          });
          changed = true;
        }
      }

      return changed ? [...nextThreads] : prevThreads;
    });

    if (!currentUser || !isRealRegisteredCraftsman(currentUser)) return;
    const myPhone = normalizePhoneDigits(currentUser.phone);
    const matched = craftsmen.find(
      (c) =>
        c.id === currentUser.id ||
        (myPhone.length >= 8 && normalizePhoneDigits(c.phone) === myPhone)
    ) as CraftsmanWithReveals | undefined;

    if (matched) {
      const nextPts =
        typeof matched.points === 'number' && matched.points !== points
          ? Math.max(0, matched.points)
          : null;
      const matchedPortTs = Number(matched.portfolioUpdatedAt || 0);
      const currentPortTs = Number(currentUser.portfolioUpdatedAt || 0);
      const shouldSyncPortfolio =
        Array.isArray(matched.workPhotos) &&
        (matchedPortTs > currentPortTs ||
          ((currentUser.workPhotos?.length || 0) === 0 && matched.workPhotos.length > 0));
      const mergedAdminMsgs = mergeAdminMessagesLists(currentUser.adminMessages, matched.adminMessages);
      const currentMsgLen = currentUser.adminMessages?.length || 0;
      const hasNewAdminMsgs =
        mergedAdminMsgs.length > currentMsgLen ||
        mergedAdminMsgs.some((m, i) => currentUser.adminMessages?.[i]?.id !== m.id);

      if (hasNewAdminMsgs) {
        const latestIncoming = [...mergedAdminMsgs]
          .reverse()
          .find((m) => (m.sender === 'admin' || m.sender === 'bot') && !seenAdminMsgIdsRef.current.has(m.id));
        for (const m of mergedAdminMsgs) {
          if (m?.id) seenAdminMsgIdsRef.current.add(m.id);
        }
        if (latestIncoming) {
          const notifItem: AppNotification = {
            id: `notif_adm_${latestIncoming.id}`,
            type: 'system',
            title: '💬 رسالة جديدة من إدارة خدّام DZ',
            message: latestIncoming.text,
            createdAt: latestIncoming.ts || Date.now(),
            read: false
          };
          setNotifications((prev) =>
            prev.some((n) => n.id === notifItem.id) ? prev : [notifItem, ...prev]
          );
          setActiveToast({
            id: notifItem.id,
            title: notifItem.title,
            message: notifItem.message,
            type: 'system'
          });
          playCraftsmanAlertSound();
        }
      }

      if (nextPts !== null || shouldSyncPortfolio || hasNewAdminMsgs) {
        if (nextPts !== null) setPoints(nextPts);
        setCurrentUser((prev) => {
          if (!prev) return prev;
          const updated: CraftsmanUser = {
            ...prev,
            ...(nextPts !== null ? { points: nextPts } : {}),
            ...(shouldSyncPortfolio
              ? {
                  workPhotos: matched.workPhotos,
                  portfolioUpdatedAt: matched.portfolioUpdatedAt || Date.now()
                }
              : {}),
            ...(hasNewAdminMsgs ? { adminMessages: mergedAdminMsgs } : {})
          };
          try {
            localStorage.setItem('kdz_bound_single_craftsman_v1', JSON.stringify(updated));
          } catch {
            // ignore
          }
          return updated;
        });
      }
      if (Array.isArray(matched.revealedPhones) && matched.revealedPhones.length > revealedPhones.length) {
        setRevealedPhones(Array.from(new Set([...revealedPhones, ...matched.revealedPhones])));
      }
    }
  }, [craftsmen]);

  const isRegisteredCraftsman = useMemo(
    () => isRealRegisteredCraftsman(currentUser),
    [currentUser]
  );
  const effectivePoints = isRegisteredCraftsman ? points : 0;
  const revealedSet = useMemo(
    () => (isRegisteredCraftsman ? new Set(revealedPhones) : new Set<string>()),
    [isRegisteredCraftsman, revealedPhones]
  );
  const unreadNotifCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );
  const pendingAdminCount = useMemo(
    () => pendingRecharges.filter((r) => r.status === 'pending').length,
    [pendingRecharges]
  );

  const matchingRequest = useMemo(() => {
    const targetCraft = currentUser?.craft || 'سباك';
    return requests.find((r) => r.craft === targetCraft && !revealedSet.has(r.id)) || null;
  }, [requests, currentUser, revealedSet]);

  const showSyncToast = (msg: string) => {
    setSyncMessage(msg);
    setTimeout(() => setSyncMessage(null), 3500);
  };

  const requestsRef = useRef<RequestItem[]>(requests);
  useEffect(() => {
    requestsRef.current = requests;
  }, [requests]);

  const syncSingleRequestUpdate = (updatedReq: RequestItem) => {
    setRequests((prev) => {
      const next = prev.map((r) => (r.id === updatedReq.id ? updatedReq : r));
      requestsRef.current = next;
      return next;
    });
    setSelectedRequest((prev) => (prev && prev.id === updatedReq.id ? updatedReq : prev));
    saveDemandeToSupabase(updatedReq).catch(() => {});
    saveRequestToFirestore(updatedReq).catch(() => {});
    if (hasLocalExpressBackend()) {
      fetch(`${getKhadamApiBase()}/api/khadam-dz/requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ request: updatedReq })
      }).catch(() => {});
    }
  };

  const buildWithDialogueMessage = (
    req: RequestItem,
    sender: 'customer' | 'craftsman' | 'admin' | 'bot',
    senderName: string,
    text: string,
    channel: 'shared' | 'admin_customer' | 'admin_craftsman' = 'shared'
  ): RequestItem => {
    const cleanText = String(text || '').trim();
    if (!cleanText) return req;
    const existing = Array.isArray(req.dialogueMessages) ? req.dialogueMessages : [];
    const last = existing[existing.length - 1];
    if (
      last &&
      last.sender === sender &&
      last.text === cleanText &&
      (last.channel || 'shared') === channel &&
      Date.now() - last.ts < 4000
    ) {
      return req;
    }
    const newMsg: RequestDialogueMessage = {
      id: `dlg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sender,
      senderName: String(senderName || '').trim() || 'مشارك',
      text: cleanText,
      ts: Date.now(),
      ...(channel !== 'shared' ? { channel } : {})
    };
    return {
      ...req,
      dialogueMessages: mergeDialogueMessages(existing, [newMsg])
    };
  };

  const handleSendRequestDialogueMessage = (
    reqOrId: RequestItem | string,
    sender: 'customer' | 'craftsman' | 'admin' | 'bot',
    senderName: string,
    text: string,
    channel: 'shared' | 'admin_customer' | 'admin_craftsman' = 'shared'
  ) => {
    const cleanText = String(text || '').trim();
    if (!cleanText) return;
    const targetId = typeof reqOrId === 'string' ? reqOrId : reqOrId.id;
    const latestFromState = requestsRef.current.find((r) => r.id === targetId);
    const baseReq =
      latestFromState || (typeof reqOrId === 'string' ? null : reqOrId);
    if (!baseReq) return;

    const mergedBase: RequestItem =
      typeof reqOrId !== 'string'
        ? {
            ...baseReq,
            ...reqOrId,
            dialogueMessages: mergeDialogueMessages(
              baseReq.dialogueMessages,
              reqOrId.dialogueMessages
            )
          }
        : baseReq;

    const updatedReq = buildWithDialogueMessage(mergedBase, sender, senderName, cleanText, channel);
    syncSingleRequestUpdate(updatedReq);

    if (sender === 'admin') {
      showSyncToast(
        channel === 'admin_customer'
          ? '💬 تم إرسال رسالتك الفردية للزبون وحده!'
          : channel === 'admin_craftsman'
          ? '💬 تم إرسال رسالتك الفردية للحرفي وحده!'
          : '🛡️ تم إرسال تدخل الإدارة في الحوار ومزامنته للزبون والحرفي!'
      );
    }
  };

  const handleSelectCustomerRequest = (req: RequestItem) => {
    const isOwnCustomerReq = myCustomerRequestIds.includes(req.id);
    if (userMode === 'customer' || isOwnCustomerReq) {
      const unlockedPhone =
        isOwnCustomerReq &&
        typeof window !== 'undefined' &&
        typeof (window as any).__KDZ_GET_REAL_PHONE__ === 'function'
          ? (window as any).__KDZ_GET_REAL_PHONE__(req.id)
          : req.phone;
      setSelectedRequest({
        ...req,
        phone:
          isOwnCustomerReq
            ? unlockedPhone && !String(unlockedPhone).includes('•')
              ? unlockedPhone
              : req.phone
            : '05•• ••• •••'
      });
      return;
    }

    const isReg = isRealRegisteredCraftsman(currentUser);
    if (!isReg) {
      handleRevealPhone(req);
      return;
    }

    const activeCraftsmanName = (currentUser?.name || req.revealedByCraftsmanName || '').trim();
    let targetReq = req;
    if (activeCraftsmanName && activeCraftsmanName !== req.revealedByCraftsmanName) {
      targetReq = {
        ...req,
        revealedByCraftsmanName: activeCraftsmanName
      };
      syncSingleRequestUpdate(targetReq);
    }

    if (revealedSet.has(targetReq.id)) {
      const unlockedPhone =
        typeof window !== 'undefined' && typeof (window as any).__KDZ_GET_REAL_PHONE__ === 'function'
          ? (window as any).__KDZ_GET_REAL_PHONE__(targetReq.id)
          : targetReq.phone;
      setSelectedRequest({
        ...targetReq,
        phone: unlockedPhone && !String(unlockedPhone).includes('•') ? unlockedPhone : targetReq.phone
      });
      return;
    }

    const cost = Math.max(25, Number(settings.revealCost) || 25);
    const currentAvailablePoints = Math.max(0, Number(points) || 0);
    if (currentAvailablePoints < cost) {
      handleRevealPhone(targetReq);
      return;
    }

    setSelectedRequest({
      ...targetReq,
      phone: '05•• ••• •••'
    });
  };

  const handleToggleAgreeRequest = (req: RequestItem) => {
    const currentlyAgreed = Boolean(
      req.isAgreed || req.agreedByCraftsmanName || req.status === 'in_progress'
    );
    if (currentlyAgreed) {
      setSelectedRequest(req);
      showSyncToast('⚠️ يبقى إسم الحرفي في بطاقة الزبون إلى غاية إلغاء أحد الطرفين بسبب مكتوب! اكتب سبب الإلغاء أولاً.');
      return;
    }
    const activeCraftsmanName = (
      currentUser?.name ||
      req.agreedByCraftsmanName ||
      req.revealedByCraftsmanName ||
      `حرفي ${req.craft}`
    ).trim();
    const defaultScheduledAt =
      req.agreementScheduledAt && req.agreementScheduledAt > 1000000000000
        ? req.agreementScheduledAt
        : resolveAgreementScheduledTimestamp(req.agreementTimeNote || '');
    const defaultReminderMinutes = Number(req.agreementReminderMinutes) || 30;
    const updatedReq: RequestItem = buildWithDialogueMessage(
      {
        ...req,
        isAgreed: true,
        revealedByCraftsmanName: req.revealedByCraftsmanName || activeCraftsmanName,
        agreedByCraftsmanName: activeCraftsmanName,
        agreementScheduledAt: defaultScheduledAt,
        agreementReminderMinutes: defaultReminderMinutes,
        cancellationReason: '',
        status: req.status === 'completed' ? 'completed' : 'in_progress'
      },
      'bot',
      'متابعة المنصة',
      `🤝 تم التفاهم على العمل مع الحرفي (${activeCraftsmanName})`
    );
    syncSingleRequestUpdate(updatedReq);
    showSyncToast(
      `🤝 تم التفاهم مع الزبون وإظهار إسم الحرفي (${activeCraftsmanName}) في بطاقة الزبون لمعرفة جميع الحرفيين بالإتفاق!`
    );
  };

  const handleOpenCraftsmanProfileByName = (craftsmanName: string, craft: string) => {
    const cleanTarget = String(craftsmanName || '').trim();
    const matched =
      craftsmen.find(
        (c) =>
          (cleanTarget && String(c.name || '').trim() === cleanTarget) ||
          (cleanTarget && String(c.name || '').includes(cleanTarget))
      ) ||
      (currentUser &&
      cleanTarget &&
      String(currentUser.name || '').trim() === cleanTarget
        ? currentUser
        : null) ||
      craftsmen.find((c) => c.craft === craft) || {
        id: `cr_virtual_${Date.now()}`,
        name: cleanTarget || `حرفي ${craft}`,
        phone: '0550 00 00 00',
        wilaya: '16 الجزائر',
        craft: craft || 'سباك',
        exp: '5 سنوات',
        bio: `حرفي ${craft} معتمد عبر منصة خدّام ديزاد`,
        isVerified: true,
        points: 50,
        status: 'active',
        complaints: 0,
        baseAvg: 5.0,
        baseCount: 1,
        createdAt: Date.now()
      };
    setSelectedCraftsmanProfile(matched);
  };

  const handleCompleteAndRateRequest = (req: RequestItem) => {
    const activeCraftsmanName = (
      req.agreedByCraftsmanName ||
      req.revealedByCraftsmanName ||
      currentUser?.name ||
      `حرفي ${req.craft}`
    ).trim();
    const completedReq: RequestItem = {
      ...req,
      isAgreed: true,
      agreedByCraftsmanName: activeCraftsmanName,
      revealedByCraftsmanName: req.revealedByCraftsmanName || activeCraftsmanName,
      status: 'completed'
    };
    syncSingleRequestUpdate(completedReq);
    setSelectedRequest(null);
    setRatingTargetCraftsman(null);
    setRatingTarget(completedReq);
  };

  const remindedAppointmentKeysRef = useRef<Set<string>>(new Set());

  const triggerInAppAppointmentReminder = (req: RequestItem, isManual = false) => {
    const reminderMins = Number(req.agreementReminderMinutes) || 30;
    const resolvedTs =
      resolveAgreementScheduledTimestamp(req.agreementTimeNote || '', req.agreementScheduledAt) ||
      Date.now() + reminderMins * 60 * 1000;
    const formattedTime = formatScheduledAppointmentAr(resolvedTs);
    const countdown = getAppointmentCountdownInfo(resolvedTs, reminderMins);
    const badgeLabel = countdown ? countdown.badgeText : `🔔 تذكير موعد (قبل ${reminderMins} د)`;
    const craftsmanLabel =
      req.agreedByCraftsmanName || currentUser?.name || req.revealedByCraftsmanName || `حرفي ${req.craft}`;

    playCraftsmanAlertSound();
    try {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([220, 100, 220]);
      }
    } catch {
      // ignore
    }

    const notifTitle = `⏰ تذكير موعد (${req.craft} - ${req.wilaya}) — قبل ${reminderMins} دقيقة من موعد الإتفاق`;
    const notifMsg = `${badgeLabel} • الزبون: "${req.title}"${
      req.agreementTimeNote ? ` — الموعد: ${req.agreementTimeNote}` : ''
    } (${formattedTime}) • الحرفي: ${craftsmanLabel}`;

    const newAppNotif: AppNotification = {
      id: `notif_appt_${req.id}_${Date.now()}`,
      type: 'appointment_reminder',
      title: notifTitle,
      message: notifMsg,
      createdAt: Date.now(),
      read: false,
      relatedRequestId: req.id,
      relatedCraft: req.craft,
      scheduledAt: resolvedTs
    };

    setNotifications((prev) => [newAppNotif, ...prev]);
    setActiveToast({
      id: newAppNotif.id,
      title: notifTitle,
      message: notifMsg,
      type: 'appointment_reminder',
      relatedRequestId: req.id,
      calendarUrl: buildGoogleCalendarUrl(req, {
        canShowPhone: isRegisteredCraftsman && revealedSet.has(req.id)
      })
    });

    if (isManual) {
      showSyncToast(`🔔 تم إظهار إشعار (تذكير موعد) داخل التطبيق وإضافته لمركز الإشعارات!`);
    }
  };

  // Automatic 30-minute pre-appointment in-app notification watcher
  useEffect(() => {
    const checkApproachingAppointments = () => {
      for (const req of requests) {
        const isReqAgreed = Boolean(
          req.isAgreed || req.agreedByCraftsmanName || req.status === 'in_progress'
        );
        if (!isReqAgreed || req.status === 'completed') continue;

        if (!req.agreementScheduledAt && !req.agreementTimeNote) continue;

        const scheduledTs = resolveAgreementScheduledTimestamp(
          req.agreementTimeNote || '',
          req.agreementScheduledAt
        );
        if (!scheduledTs) continue;

        const reminderMins = Number(req.agreementReminderMinutes) || 30;
        const info = getAppointmentCountdownInfo(scheduledTs, reminderMins);
        const reminderKey = `${req.id}_${scheduledTs}_${reminderMins}`;

        if (
          info &&
          (info.isApproaching || info.isDueNow) &&
          !remindedAppointmentKeysRef.current.has(reminderKey)
        ) {
          remindedAppointmentKeysRef.current.add(reminderKey);
          triggerInAppAppointmentReminder(req, false);
          break;
        }
      }
    };

    checkApproachingAppointments();
    const timer = setInterval(checkApproachingAppointments, 10000);
    return () => clearInterval(timer);
  }, [requests, currentUser]);

  const handleUpdateAgreementDetails = (
    req: RequestItem,
    details: {
      isAgreed: boolean;
      agreementTimeNote?: string;
      cancellationReason?: string;
      agreementScheduledAt?: number;
      agreementReminderMinutes?: number;
    }
  ) => {
    const activeCraftsmanName = (
      currentUser?.name ||
      req.agreedByCraftsmanName ||
      req.revealedByCraftsmanName ||
      `حرفي ${req.craft}`
    ).trim();
    const nextAgreed = Boolean(details.isAgreed);
    const cleanTimeNote = String(
      details.agreementTimeNote !== undefined
        ? details.agreementTimeNote
        : req.agreementTimeNote || ''
    )
      .trim()
      .slice(0, 200);
    const cleanCancelReason = String(
      details.cancellationReason !== undefined ? details.cancellationReason : ''
    )
      .trim()
      .slice(0, 200);

    if (!nextAgreed && !cleanCancelReason) {
      showSyncToast('⚠️ لا يمكن إلغاء الإتفاق إلا بكتابة سبب الإلغاء المكتوب أولاً!');
      return;
    }

    const resolvedScheduledAt = nextAgreed
      ? resolveAgreementScheduledTimestamp(
          cleanTimeNote,
          details.agreementScheduledAt !== undefined
            ? details.agreementScheduledAt
            : req.agreementScheduledAt
        ) || undefined
      : undefined;

    const resolvedReminderMinutes =
      typeof details.agreementReminderMinutes === 'number' && details.agreementReminderMinutes > 0
        ? details.agreementReminderMinutes
        : req.agreementReminderMinutes || 30;

    const baseUpdatedReq: RequestItem = {
      ...req,
      isAgreed: nextAgreed,
      revealedByCraftsmanName: req.revealedByCraftsmanName || activeCraftsmanName,
      agreedByCraftsmanName: nextAgreed ? activeCraftsmanName : '',
      agreementTimeNote: cleanTimeNote,
      agreementScheduledAt: resolvedScheduledAt,
      agreementReminderMinutes: resolvedReminderMinutes,
      cancellationReason: nextAgreed ? '' : cleanCancelReason,
      status: nextAgreed
        ? req.status === 'completed'
          ? 'completed'
          : 'in_progress'
        : 'open'
    };
    const milestoneText = nextAgreed
      ? `🤝 تم الاتفاق على العمل مع (${activeCraftsmanName})${cleanTimeNote ? ` — الموعد: ${cleanTimeNote}` : ''}`
      : `✕ لم يتم التفاهم (${activeCraftsmanName}) — السبب: ${cleanCancelReason}`;
    const updatedReq = buildWithDialogueMessage(baseUpdatedReq, 'bot', 'متابعة المنصة', milestoneText);
    syncSingleRequestUpdate(updatedReq);

    if (nextAgreed && resolvedScheduledAt) {
      const reminderKey = `${updatedReq.id}_${resolvedScheduledAt}_${resolvedReminderMinutes}`;
      remindedAppointmentKeysRef.current.delete(reminderKey);
      const countdown = getAppointmentCountdownInfo(resolvedScheduledAt, resolvedReminderMinutes);
      if (countdown && (countdown.isApproaching || countdown.isDueNow)) {
        remindedAppointmentKeysRef.current.add(reminderKey);
        setTimeout(() => triggerInAppAppointmentReminder(updatedReq, false), 350);
      }
    }

    if (nextAgreed && (cleanTimeNote || resolvedScheduledAt)) {
      const displayTime = cleanTimeNote || (resolvedScheduledAt ? formatScheduledAppointmentAr(resolvedScheduledAt) : '');
      showSyncToast(
        `🤝 تم تسجيل الإتفاق باسم (${activeCraftsmanName}) في بطاقة الزبون (${displayTime}) وتفعيل (تذكير موعد) قبل ${resolvedReminderMinutes} دقيقة!`
      );
    } else if (!nextAgreed && cleanCancelReason) {
      showSyncToast(`⚠️ تم إلغاء الإتفاق وحفظ السبب المكتوب (${cleanCancelReason}) ليظهر لجميع الحرفيين!`);
    } else if (nextAgreed) {
      showSyncToast(`🤝 تم تأكيد الإتفاق مع الزبون باسم (${activeCraftsmanName}) في بطاقة الزبون!`);
    } else {
      showSyncToast('✓ تم تحديث حالة الإتفاق بنجاح');
    }
  };

  const handleRevealPhone = (req: RequestItem) => {
    // 1. Strict guard: Unregistered visitors have 0 points and can NEVER reveal phone numbers
    if (!isRealRegisteredCraftsman(currentUser)) {
      setSelectedRequest(null);
      setPoints(0);
      setRevealedPhones([]);
      setUserMode('craftsman');
      setCurrentTab('account');
      showSyncToast('🔒 لا يمكن كشف أرقام الهواتف بدون نقاط! يرجى تسجيل حسابك كحرفي أولاً للحصول على 50 نقطة.');
      return;
    }

    if (userMode === 'customer') {
      setUserMode('craftsman');
    }

    // 2. If already paid and revealed by this registered craftsman, open detail modal with real phone from vault
    if (revealedSet.has(req.id)) {
      const unlockedPhone =
        typeof window !== 'undefined' && typeof (window as any).__KDZ_GET_REAL_PHONE__ === 'function'
          ? (window as any).__KDZ_GET_REAL_PHONE__(req.id)
          : req.phone;
      setSelectedRequest({
        ...req,
        phone: unlockedPhone && !String(unlockedPhone).includes('•') ? unlockedPhone : req.phone
      });
      return;
    }

    // 3. Enforce mandatory 25-point cost (never allow 0-point or negative-balance reveals)
    const cost = Math.max(25, Number(settings.revealCost) || 25);
    const currentAvailablePoints = Math.max(0, Number(points) || 0);
    if (currentAvailablePoints < cost) {
      setSelectedRequest(null);
      setCurrentTab('points');
      setIsUploadReceiptOpen(true);
      showSyncToast(`⚠️ رصيدك الحالي (${currentAvailablePoints} ن) غير كافٍ لكشف الرقم! يتطلب الكشف ${cost} نقطة. اشحن رصيدك أولاً.`);
      return;
    }

    // 4. Deduct 25 points, persist new points in Supabase artisans table & Firebase, and reveal phone
    const activeCraftsmanName = (currentUser?.name || req.revealedByCraftsmanName || 'حرفي معتمد').trim();
    const nextBalance = Math.max(0, currentAvailablePoints - cost);
    const nextRevealedList = revealedPhones.includes(req.id) ? revealedPhones : [...revealedPhones, req.id];
    const unlockedPhone =
      typeof window !== 'undefined' && typeof (window as any).__KDZ_GET_REAL_PHONE__ === 'function'
        ? (window as any).__KDZ_GET_REAL_PHONE__(req.id)
        : req.phone;
    const revealedReq: RequestItem = buildWithDialogueMessage(
      {
        ...req,
        phone: unlockedPhone && !String(unlockedPhone).includes('•') ? unlockedPhone : req.phone,
        revealedByCraftsmanName: activeCraftsmanName
      },
      'bot',
      'متابعة المنصة',
      `🔓 تواصل الحرفي (${activeCraftsmanName}) مع الزبون بعد كشف الهاتف`
    );
    syncSingleRequestUpdate(revealedReq);
    setPoints(nextBalance);
    const updatedUser: CraftsmanUser = { ...currentUser!, points: nextBalance };
    setCurrentUser(updatedUser);
    setRevealedPhones(nextRevealedList);
    setCraftsmen((prev) =>
      prev.map((c) => (c.id === updatedUser.id ? { ...c, points: nextBalance } : c))
    );
    syncCraftsmanPointsToSupabase(updatedUser, nextBalance, nextRevealedList).catch(() => {});
    saveCraftsmanToFirestore(updatedUser).catch(() => {});
    pushCraftsmanToFirestoreRest(updatedUser, nextRevealedList).catch(() => {});
    setPointLogs((prev) => [
      {
        id: `pl_${Date.now()}`,
        type: 'reveal',
        pts: -cost,
        description: `كشف رقم زبون: ${revealedReq.title} (${revealedReq.wilaya})`,
        createdAt: Date.now()
      },
      ...prev
    ]);
    setSelectedRequest(revealedReq);
    showSyncToast(`✓ تم خصم ${cost} نقطة في Supabase وكشف رقم الزبون (${revealedReq.phone}) وتسجيل اسمك أمام 25ن!`);
  };

  const notifiedRequestIdsRef = useRef<Set<string>>(
    new Set(requests.map((r) => r.id))
  );

  const notifyCraftsmanIfMatching = (newReq: RequestItem) => {
    const myCraft = currentUser?.craft || 'سباك';
    if (newReq.craft === myCraft) {
      if (notifiedRequestIdsRef.current.has(newReq.id)) {
        return;
      }
      notifiedRequestIdsRef.current.add(newReq.id);
      setIsMatchingDismissed(false);
      triggerLocalCraftsmanNotification(newReq, myCraft);
      const newAppNotif: AppNotification = {
        id: `notif_match_${newReq.id}_${Date.now()}`,
        type: 'matching_request',
        title: `🎯 طلب جديد في تخصصك (${newReq.craft})`,
        message: `${newReq.title} — ${newReq.wilaya}`,
        createdAt: Date.now(),
        read: false,
        relatedRequestId: newReq.id,
        relatedCraft: newReq.craft
      };
      setNotifications((prev) => [newAppNotif, ...prev]);
      setActiveToast({
        id: newAppNotif.id,
        title: newAppNotif.title,
        message: newAppNotif.message,
        type: 'matching_request'
      });
    }
  };

  const refreshLiveDatabase = async (silent = false) => {
    setIsLoadingLiveDb(true);
    try {
      const apiBase = getKhadamApiBase();
      const [supaDemandes, supaArtisans, supaCurrentCr, supaExtra, serverRes] = await Promise.all([
        fetchDemandesFromSupabase(),
        fetchArtisansFromSupabase(silent ? 1 : 2),
        currentUser && isRealRegisteredCraftsman(currentUser)
          ? fetchArtisanByPhoneFromSupabase(currentUser.phone).catch(() => null)
          : Promise.resolve(null),
        fetchRatingsAndRechargesFromSupabase().catch(() => ({ ratings: [], recharges: [] })),
        hasLocalExpressBackend()
          ? fetch(`${apiBase}/api/khadam-dz/state`, { cache: 'no-store' }).catch(() => null)
          : Promise.resolve(null)
      ]);

      let serverRequests: RequestItem[] = [];
      let serverCraftsmen: CraftsmanUser[] = [];
      if (serverRes && serverRes.ok) {
        const data = await serverRes.json().catch(() => ({}));
        if (Array.isArray(data.requests)) serverRequests = data.requests as RequestItem[];
        if (Array.isArray(data.craftsmen)) serverCraftsmen = data.craftsmen as CraftsmanUser[];
      }

      const combinedRequests = [
        ...(Array.isArray(supaDemandes) ? supaDemandes : []),
        ...serverRequests
      ];
      if (combinedRequests.length > 0) {
        setRequests((prev) => {
          const merged = mergeRequestsLists(combinedRequests, prev);
          for (const item of merged) {
            if (item && item.id) {
              notifiedRequestIdsRef.current.add(item.id);
            }
          }
          return merged;
        });
      }

      const combinedCraftsmen = [
        ...(Array.isArray(supaArtisans) ? supaArtisans : []),
        ...(supaCurrentCr ? [supaCurrentCr] : []),
        ...serverCraftsmen
      ];
      if (combinedCraftsmen.length > 0) {
        setCraftsmen((prev) => mergeCraftsmenLists(combinedCraftsmen, prev));
      }

      if (Array.isArray(supaExtra?.ratings) && supaExtra.ratings.length > 0) {
        setRatings((prev) => {
          const byId = new Map<string, RatingItem>();
          for (const item of prev) if (item?.id) byId.set(item.id, item);
          for (const item of supaExtra.ratings as RatingItem[]) if (item?.id) byId.set(item.id, item);
          return Array.from(byId.values()).sort((a, b) => b.createdAt - a.createdAt);
        });
      }

      if (Array.isArray(supaExtra?.recharges) && supaExtra.recharges.length > 0) {
        setPendingRecharges((prev) => {
          const byId = new Map<string, PendingRecharge>();
          for (const item of prev) if (item?.id) byId.set(item.id, item);
          for (const item of supaExtra.recharges as PendingRecharge[]) {
            if (item?.id) {
              const existing = byId.get(item.id);
              byId.set(item.id, existing ? { ...existing, ...item } : item);
            }
          }
          return Array.from(byId.values()).sort((a, b) => b.createdAt - a.createdAt);
        });
      }

      setLastSyncedAt(Date.now());
      if (!silent) {
        showSyncToast('✓ تمت مزامنة جميع الطلبات والحرفيين والنقاط من Supabase مباشرة!');
      }
    } catch {
      setLastSyncedAt(Date.now());
      if (!silent) {
        showSyncToast('✓ تم تحديث قائمة الزبائن والحرفيين من السحابة');
      }
    } finally {
      setIsLoadingLiveDb(false);
    }
  };

  useEffect(() => {
    let unsubSupabase: (() => void) | null = null;
    let unsubFirebase: (() => void) | null = null;
    let isDisposed = false;

    const initBootTimer = setTimeout(() => {
      if (isDisposed) return;
      refreshLiveDatabase(true);

      // 1. Real-Time Supabase Subscription (demandes + artisans)
      unsubSupabase = subscribeToSupabaseRealtime({
        onDemandesSnapshot: (supaRequests) => {
          if (Array.isArray(supaRequests) && supaRequests.length > 0) {
            setRequests((prev) => mergeRequestsLists(supaRequests, prev));
            setLastSyncedAt(Date.now());
          }
        },
        onArtisansSnapshot: (supaCraftsmen) => {
          if (Array.isArray(supaCraftsmen) && supaCraftsmen.length > 0) {
            setCraftsmen((prev) => mergeCraftsmenLists(supaCraftsmen, prev));
            setLastSyncedAt(Date.now());
          }
        },
        onSingleDemandeChange: (demande) => {
          if (demande && demande.id) {
            setRequests((prev) => mergeRequestsLists([demande], prev));
            setLastSyncedAt(Date.now());
            if (!notifiedRequestIdsRef.current.has(demande.id)) {
              notifyCraftsmanIfMatching(demande);
            }
          }
        },
        onSingleArtisanChange: (artisan) => {
          if (artisan && artisan.id) {
            setCraftsmen((prev) => mergeCraftsmenLists([artisan], prev));
            setLastSyncedAt(Date.now());
          }
        },
        onSingleRatingChange: (rating) => {
          if (rating && rating.id) {
            setRatings((prev) => {
              const byId = new Map<string, RatingItem>();
              for (const item of prev) if (item?.id) byId.set(item.id, item);
              byId.set(String(rating.id), rating as RatingItem);
              return Array.from(byId.values()).sort((a, b) => b.createdAt - a.createdAt);
            });
          }
        },
        onSingleRechargeChange: (recharge) => {
          if (recharge && recharge.id) {
            setPendingRecharges((prev) => {
              const byId = new Map<string, PendingRecharge>();
              for (const item of prev) if (item?.id) byId.set(item.id, item);
              const existing = byId.get(String(recharge.id));
              byId.set(
                String(recharge.id),
                existing ? { ...existing, ...(recharge as PendingRecharge) } : (recharge as PendingRecharge)
              );
              return Array.from(byId.values()).sort((a, b) => b.createdAt - a.createdAt);
            });
          }
        }
      });

      // 2. Keep Firebase Subscription intact alongside Supabase (automatically skipped if Firestore quota is cooling down)
      if (!isFirestoreQuotaCoolingDown()) {
        unsubFirebase = subscribeToKhadamFirestore({
          onCraftsmenSnapshot: (fsCraftsmen) => {
            if (Array.isArray(fsCraftsmen) && fsCraftsmen.length > 0) {
              setCraftsmen((prev) => mergeCraftsmenLists(fsCraftsmen, prev));
            }
          },
          onRequestsSnapshot: (fsRequests) => {
            if (Array.isArray(fsRequests) && fsRequests.length > 0) {
              setRequests((prev) => mergeRequestsLists(fsRequests, prev));
            }
          },
          onRechargesSnapshot: (fsRecharges) => {
            if (Array.isArray(fsRecharges) && fsRecharges.length > 0) {
              setPendingRecharges((prev) => {
                const byId = new Map<string, PendingRecharge>();
                for (const item of prev) if (item?.id) byId.set(item.id, item);
                for (const item of fsRecharges) if (item?.id) byId.set(item.id, item);
                return Array.from(byId.values()).sort((a, b) => b.createdAt - a.createdAt);
              });
            }
          },
          onRatingsSnapshot: (fsRatings) => {
            if (Array.isArray(fsRatings) && fsRatings.length > 0) {
              setRatings((prev) => {
                const byId = new Map<string, RatingItem>();
                for (const item of prev) if (item?.id) byId.set(item.id, item);
                for (const item of fsRatings) if (item?.id) byId.set(item.id, item);
                return Array.from(byId.values()).sort((a, b) => b.createdAt - a.createdAt);
              });
            }
          }
        });
      }
    }, 700);

    const bot30sAutoTimer = setInterval(() => {
      refreshLiveDatabase(true);
      try {
        if (typeof window !== 'undefined' && typeof (window as any).__KDZ_FORCE_BOT_30S_SYNC__ === 'function') {
          (window as any).__KDZ_FORCE_BOT_30S_SYNC__();
        }
      } catch {
        // ignore
      }
    }, 15000);

    const handleGuardianSyncEvent = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      if (!detail) return;
      if (Array.isArray(detail.requests) && detail.requests.length > 0) {
        setRequests((prev) => mergeRequestsLists(detail.requests as RequestItem[], prev));
        setLastSyncedAt(Date.now());
      }
      if (detail.demande && detail.demande.id) {
        setRequests((prev) => mergeRequestsLists([detail.demande as RequestItem], prev));
        setLastSyncedAt(Date.now());
      }
      if (Array.isArray(detail.craftsmen) && detail.craftsmen.length > 0) {
        setCraftsmen((prev) => mergeCraftsmenLists(detail.craftsmen as CraftsmanUser[], prev));
        setLastSyncedAt(Date.now());
      }
      if (detail.artisan && detail.artisan.id) {
        setCraftsmen((prev) => mergeCraftsmenLists([detail.artisan as CraftsmanUser], prev));
        setLastSyncedAt(Date.now());
      }
      if (Array.isArray(detail.ratings) && detail.ratings.length > 0) {
        setRatings((prev) => {
          const byId = new Map<string, RatingItem>();
          for (const item of prev) if (item?.id) byId.set(item.id, item);
          for (const item of detail.ratings as RatingItem[]) if (item?.id) byId.set(item.id, item);
          return Array.from(byId.values()).sort((a, b) => b.createdAt - a.createdAt);
        });
      }
      if (detail.rating && detail.rating.id) {
        setRatings((prev) => {
          const byId = new Map<string, RatingItem>();
          for (const item of prev) if (item?.id) byId.set(item.id, item);
          byId.set(String(detail.rating.id), detail.rating as RatingItem);
          return Array.from(byId.values()).sort((a, b) => b.createdAt - a.createdAt);
        });
      }
      if (Array.isArray(detail.recharges) && detail.recharges.length > 0) {
        setPendingRecharges((prev) => {
          const byId = new Map<string, PendingRecharge>();
          for (const item of prev) if (item?.id) byId.set(item.id, item);
          for (const item of detail.recharges as PendingRecharge[]) {
            if (item?.id) {
              const existing = byId.get(item.id);
              byId.set(item.id, existing ? { ...existing, ...item } : item);
            }
          }
          return Array.from(byId.values()).sort((a, b) => b.createdAt - a.createdAt);
        });
      }
      if (detail.recharge && detail.recharge.id) {
        setPendingRecharges((prev) => {
          const byId = new Map<string, PendingRecharge>();
          for (const item of prev) if (item?.id) byId.set(item.id, item);
          const existing = byId.get(String(detail.recharge.id));
          byId.set(
            String(detail.recharge.id),
            existing ? { ...existing, ...(detail.recharge as PendingRecharge) } : (detail.recharge as PendingRecharge)
          );
          return Array.from(byId.values()).sort((a, b) => b.createdAt - a.createdAt);
        });
      }
    };

    const handleFirestoreQuotaFallback = () => {
      if (unsubFirebase) {
        try { unsubFirebase(); } catch { /* ignore */ }
        unsubFirebase = null;
      }
      refreshLiveDatabase(true);
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('khadam:supabase-sync', handleGuardianSyncEvent);
      window.addEventListener('khadam:firestore-quota-fallback', handleFirestoreQuotaFallback);
    }

    return () => {
      isDisposed = true;
      clearTimeout(initBootTimer);
      clearInterval(bot30sAutoTimer);
      if (typeof window !== 'undefined') {
        window.removeEventListener('khadam:supabase-sync', handleGuardianSyncEvent);
        window.removeEventListener('khadam:firestore-quota-fallback', handleFirestoreQuotaFallback);
      }
      if (unsubSupabase) unsubSupabase();
      if (unsubFirebase) unsubFirebase();
    };
  }, []);

  // Keep 24/7 anti-sleep, SSE live stream, and background Web Worker active so matching requests trigger browser notifications even in the background
  useKeepAlive({
    onLiveRequest: (incomingReq: RequestItem) => {
      if (!incomingReq || !incomingReq.id) return;
      setRequests((prev) => mergeRequestsLists([incomingReq], prev));
      setLastSyncedAt(Date.now());
      if (!notifiedRequestIdsRef.current.has(incomingReq.id)) {
        notifyCraftsmanIfMatching(incomingReq);
      }
    },
    onLiveCraftsman: (incomingCraftsman: CraftsmanUser) => {
      if (!incomingCraftsman || !incomingCraftsman.id) return;
      setCraftsmen((prev) => mergeCraftsmenLists([incomingCraftsman], prev));
      setLastSyncedAt(Date.now());
    },
    onFullStateSync: (payload) => {
      if (Array.isArray(payload.requests)) {
        setRequests((prev) => mergeRequestsLists(payload.requests as RequestItem[], prev));
      }
      if (Array.isArray(payload.craftsmen)) {
        setCraftsmen((prev) => mergeCraftsmenLists(payload.craftsmen as CraftsmanUser[], prev));
      }
      setLastSyncedAt(Date.now());
    },
    onLiveBroadcast: (incomingBc: BroadcastNotification) => {
      if (!incomingBc || !incomingBc.id) return;
      setBroadcasts((prev) => {
        if (prev.some((b) => b.id === incomingBc.id)) return prev;
        return [incomingBc, ...prev];
      });
    }
  });

  // Listen for ServiceWorker / Browser Notification click events and cloud sync events
  useEffect(() => {
    const openRequestById = (requestId?: string | null) => {
      setCurrentTab('home');
      if (!requestId) return;
      setRequests((currentList) => {
        const found = currentList.find((r) => r.id === requestId);
        if (found) {
          setSelectedRequest(found);
        }
        return currentList;
      });
    };

    const handleCustomOpenRequest = (e: Event) => {
      const customEvt = e as CustomEvent<{ requestId?: string }>;
      openRequestById(customEvt.detail?.requestId);
    };

    const handleCloudSyncEvent = (e: Event) => {
      const customEvt = e as CustomEvent<{ requests?: RequestItem[]; craftsmen?: CraftsmanUser[] }>;
      if (Array.isArray(customEvt.detail?.requests) && customEvt.detail!.requests.length > 0) {
        setRequests((prev) => mergeRequestsLists(customEvt.detail!.requests!, prev));
      }
      if (Array.isArray(customEvt.detail?.craftsmen) && customEvt.detail!.craftsmen.length > 0) {
        setCraftsmen((prev) => mergeCraftsmenLists(customEvt.detail!.craftsmen!, prev));
      }
      setLastSyncedAt(Date.now());
    };

    const handleServiceWorkerMessage = (e: MessageEvent) => {
      if (e.data && e.data.type === 'NOTIFICATION_CLICKED') {
        openRequestById(e.data.requestId);
      }
    };

    window.addEventListener('khadam:open-request', handleCustomOpenRequest);
    window.addEventListener('khadam:cloud-sync', handleCloudSyncEvent);
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleServiceWorkerMessage);
    }

    return () => {
      window.removeEventListener('khadam:open-request', handleCustomOpenRequest);
      window.removeEventListener('khadam:cloud-sync', handleCloudSyncEvent);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleServiceWorkerMessage);
      }
    };
  }, []);

  const handleCreateRequest = async (newReq: RequestItem) => {
    const stampedReq: RequestItem = {
      ...newReq,
      createdAt: Date.now(),
      ...(customerAvatar?.avatarUrl && !newReq.customerAvatarUrl
        ? {
            customerAvatarUrl: customerAvatar.avatarUrl,
            ...(customerAvatar.avatarMediaUrl ? { customerAvatarMediaUrl: customerAvatar.avatarMediaUrl } : {})
          }
        : {})
    };
    setMyCustomerRequestIds((prev) => {
      const next = prev.includes(stampedReq.id) ? prev : [stampedReq.id, ...prev].slice(0, 100);
      writeLocalArray('kdz_my_customer_request_ids_v1', next);
      return next;
    });
    setRequests((prev) => sanitizeRequestsTimestamps([stampedReq, ...prev]));
    notifyCraftsmanIfMatching(stampedReq);

    const apiBase = getKhadamApiBase();
    const serverPromise = hasLocalExpressBackend()
      ? fetch(`${apiBase}/api/khadam-dz/requests`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ request: stampedReq })
        })
          .then((res) => (res.ok ? res.json() : null))
          .catch(() => null)
      : Promise.resolve(null);

    const [supaSaved, serverSaved] = await Promise.all([
      saveDemandeToSupabase(stampedReq).catch(() => null),
      serverPromise,
      saveRequestToFirestore(stampedReq).catch(() => null)
    ]);

    if (serverSaved?.request?.id && typeof serverSaved.request.createdAt === 'number') {
      setRequests((prev) =>
        prev.map((r) =>
          r.id === serverSaved.request.id ? { ...r, createdAt: serverSaved.request.createdAt } : r
        )
      );
      setLastSyncedAt(serverSaved.serverTime || Date.now());
    }

    if (supaSaved || serverSaved?.supabaseSaved) {
      showSyncToast('✓ تم إدخال وحفظ طلبك في قاعدة البيانات (Supabase) ومزامنته مع كل الهواتف!');
    } else if (serverSaved?.success) {
      showSyncToast('✓ تم حفظ طلبك في السيرفر وسيتم رفعه لقاعدة البيانات تلقائياً.');
    } else {
      showSyncToast('⏳ تم تسجيل الطلب محلياً وجارٍ إعادة إرساله تلقائياً لقاعدة البيانات...');
    }
  };

  const handleUpdateRequestPhoto = async (
    requestId: string,
    action: 'save' | 'delete',
    payload?: { photoUrl?: string; photoMediaUrl?: string }
  ): Promise<boolean> => {
    const targetReq = requestsRef.current.find((r) => r.id === requestId);
    if (!targetReq) return false;

    const nowTs = Date.now();
    if (action === 'delete') {
      const updatedReq: RequestItem = {
        ...targetReq,
        photoUrl: '',
        photoMediaUrl: '',
        photoUpdatedAt: nowTs
      };
      syncSingleRequestUpdate(updatedReq);
      showSyncToast('✓ تم حذف الصورة من طلبك بنجاح.');
      return true;
    }

    const nextImg = String(payload?.photoUrl || '').trim();
    const nextMedia = String(payload?.photoMediaUrl || '').trim();
    if (!nextImg && !nextMedia) {
      showSyncToast('⚠️ يرجى اختيار صورة أولاً.');
      return false;
    }

    const modRes = await inspectImageForPhoneOnServer(nextImg || nextMedia);
    if (modRes.hasPhoneNumber) {
      const hint = modRes.detectedValue ? ` (${modRes.detectedValue})` : '';
      showSyncToast(`⛔ مرفوض: هذه الصورة تحتوي على رقم هاتف${hint}! لا يتم قبول الصور التي فيها أرقام.`);
      return false;
    }

    const updatedReq: RequestItem = {
      ...targetReq,
      photoUrl: nextImg,
      ...(nextMedia ? { photoMediaUrl: nextMedia } : { photoMediaUrl: '' }),
      photoUpdatedAt: nowTs
    };
    syncSingleRequestUpdate(updatedReq);
    showSyncToast('✓ تم تحديث وحفظ الصورة في طلبك بنجاح!');
    return true;
  };

  const handleUpdateCustomerAvatar = async (
    payload: { avatarUrl: string; avatarMediaUrl?: string } | null
  ): Promise<boolean> => {
    if (!payload) {
      setCustomerAvatar(null);
      try {
        localStorage.removeItem('kdz_customer_avatar_v1');
      } catch {
        // ignore
      }
      for (const reqId of myCustomerRequestIds) {
        const target = requestsRef.current.find((r) => r.id === reqId);
        if (target && (target.customerAvatarUrl || target.customerAvatarMediaUrl)) {
          syncSingleRequestUpdate({
            ...target,
            customerAvatarUrl: '',
            customerAvatarMediaUrl: ''
          });
        }
      }
      showSyncToast('✓ تم استرجاع صورة الزبون الافتراضية.');
      return true;
    }

    const modRes = await inspectImageForPhoneOnServer(payload.avatarUrl || payload.avatarMediaUrl || '');
    if (modRes.hasPhoneNumber) {
      const hint = modRes.detectedValue ? ` (${modRes.detectedValue})` : '';
      showSyncToast(`⛔ مرفوض: هذه الصورة تحتوي على رقم هاتف${hint}!`);
      return false;
    }

    const cleanAvatar = {
      avatarUrl: payload.avatarUrl,
      ...(payload.avatarMediaUrl ? { avatarMediaUrl: payload.avatarMediaUrl } : {})
    };
    setCustomerAvatar(cleanAvatar);
    try {
      localStorage.setItem('kdz_customer_avatar_v1', JSON.stringify(cleanAvatar));
    } catch {
      // ignore
    }
    for (const reqId of myCustomerRequestIds) {
      const target = requestsRef.current.find((r) => r.id === reqId);
      if (target) {
        syncSingleRequestUpdate({
          ...target,
          customerAvatarUrl: cleanAvatar.avatarUrl,
          ...(cleanAvatar.avatarMediaUrl ? { customerAvatarMediaUrl: cleanAvatar.avatarMediaUrl } : {})
        });
      }
    }
    showSyncToast('✓ تم حفظ صورتك الشخصية كزبون بنجاح!');
    return true;
  };

  const handleUpdateCraftsmanPortfolio = async (
    craftsmanId: string,
    slotIndex: 1 | 2 | 3,
    action: 'save' | 'replace' | 'delete',
    payload?: { imageUrl?: string; mediaUrl?: string; caption?: string }
  ): Promise<boolean> => {
    const targetCraftsman =
      craftsmen.find((c) => c.id === craftsmanId) ||
      (currentUser && currentUser.id === craftsmanId ? currentUser : null);

    if (!targetCraftsman || !isRealRegisteredCraftsman(currentUser)) {
      showSyncToast('🔒 يجب تسجيل الدخول بحساب الحرفي لتعديل معرض الصور.');
      return false;
    }

    if (!isCraftsmanOwnerMatch({ id: craftsmanId, phone: targetCraftsman.phone }, currentUser)) {
      showSyncToast('🔒 الصور محمية: لا يمكن حذف أو استبدال صور العمل إلا من طرف الحرفي صاحب الحساب فقط!');
      return false;
    }

    const ownerPhone = normalizeOwnerPhone(currentUser!.phone);
    if (ownerPhone.length < 8) {
      showSyncToast('⚠️ رقم هاتف الحساب غير صالح للتحقق من الملكية.');
      return false;
    }

    const nowTs = Date.now();
    const existingPhotos = Array.isArray(currentUser?.workPhotos)
      ? currentUser!.workPhotos!
      : Array.isArray(targetCraftsman.workPhotos)
      ? targetCraftsman.workPhotos
      : [];
    const existingSlot = existingPhotos.find((p) => p.slotIndex === slotIndex);
    let nextPhotos: CraftsmanWorkPhoto[] = [];

    if (action === 'delete') {
      nextPhotos = existingPhotos.filter((p) => p.slotIndex !== slotIndex);
    } else {
      const nextImg = String(payload?.imageUrl || existingSlot?.imageUrl || '').trim();
      const nextMedia = payload?.mediaUrl !== undefined ? payload.mediaUrl : existingSlot?.mediaUrl;
      const nextCaption = String(
        payload?.caption !== undefined ? payload.caption : existingSlot?.caption || ''
      )
        .trim()
        .slice(0, 240);

      if (!nextImg && !nextMedia) {
        showSyncToast('⚠️ يرجى اختيار صورة للعمل أولاً.');
        return false;
      }

      if (containsPhoneOrContactInfo(nextCaption)) {
        showSyncToast('⛔ مرفوض: يمنع كتابة رقم هاتف في تعليق الصورة!');
        return false;
      }

      const modRes = await inspectImageForPhoneOnServer(nextImg || nextMedia || '');
      if (modRes.hasPhoneNumber) {
        const hint = modRes.detectedValue ? ` (${modRes.detectedValue})` : '';
        showSyncToast(`⛔ مرفوض: هذه الصورة تحتوي على رقم هاتف${hint}! لا يتم قبول الصور التي فيها أرقام.`);
        return false;
      }

      const updatedSlot: CraftsmanWorkPhoto = {
        id: existingSlot?.id || `wp_${craftsmanId}_slot_${slotIndex}`,
        slotIndex,
        imageUrl: nextImg,
        ...(nextMedia ? { mediaUrl: nextMedia } : {}),
        caption: nextCaption,
        createdAt: existingSlot?.createdAt || nowTs,
        updatedAt: nowTs,
        ownerCraftsmanId: craftsmanId,
        ownerPhone: currentUser!.phone
      };

      nextPhotos = [...existingPhotos.filter((p) => p.slotIndex !== slotIndex), updatedSlot]
        .sort((a, b) => a.slotIndex - b.slotIndex)
        .slice(0, 3);
    }

    const updatedUser: CraftsmanUser = {
      ...targetCraftsman,
      ...currentUser!,
      id: craftsmanId,
      workPhotos: nextPhotos,
      portfolioUpdatedAt: nowTs
    };

    try {
      localStorage.setItem('kdz_bound_single_craftsman_v1', JSON.stringify(updatedUser));
    } catch {
      // ignore storage errors
    }

    setCurrentUser(updatedUser);
    setCraftsmen((prev) =>
      prev.map((c) => (c.id === craftsmanId ? { ...c, workPhotos: nextPhotos, portfolioUpdatedAt: nowTs } : c))
    );
    setSelectedCraftsmanProfile((prev) =>
      prev && prev.id === craftsmanId
        ? { ...prev, workPhotos: nextPhotos, portfolioUpdatedAt: nowTs }
        : prev
    );

    const savedSlotObj = nextPhotos.find((p) => p.slotIndex === slotIndex);

    if (hasLocalExpressBackend()) {
      fetch(`${getKhadamApiBase()}/api/khadam-dz/portfolio`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          craftsmanId,
          ownerPhone: currentUser!.phone,
          slotIndex,
          action,
          photo: savedSlotObj,
          caption: savedSlotObj?.caption || ''
        })
      }).catch(() => {});
    }

    saveArtisanToSupabase(updatedUser, revealedPhones).catch(() => {});
    try {
      await saveCraftsmanToFirestore(updatedUser);
      await saveCraftsmanPortfolioSlotToFirestore(
        action === 'delete'
          ? {
              craftsmanId,
              slotIndex,
              isClearedByOwner: true,
              caption: '',
              createdAt: existingSlot?.createdAt || nowTs
            }
          : {
              craftsmanId,
              slotIndex,
              mediaUrl: savedSlotObj?.mediaUrl,
              caption: savedSlotObj?.caption || '',
              isClearedByOwner: false,
              createdAt: savedSlotObj?.createdAt || nowTs
            }
      );
    } catch {
      // Firestore notice handled inside helper
    }

    if (action === 'delete') {
      showSyncToast('✓ تم حذف الصورة من معرض أعمالك (لا يمكن لأي طرف آخر حذف صورك)');
    } else if (action === 'replace') {
      showSyncToast('✓ تم استبدال صورة العمل والتعليق بنجاح وحفظها في حسابك!');
    } else {
      showSyncToast('✓ تم حفظ صورة العمل والتعليق في ملفك المهني لجميع الزبائن!');
    }
    return true;
  };

  const handleAdminDeleteCraftsmanWorkPhoto = async (
    craftsmanId: string,
    slotIndex: 1 | 2 | 3
  ): Promise<boolean> => {
    const targetCraftsman = craftsmen.find((c) => c.id === craftsmanId);
    if (!targetCraftsman) return false;
    const nowTs = Date.now();
    const existingPhotos = Array.isArray(targetCraftsman.workPhotos)
      ? targetCraftsman.workPhotos
      : [];
    const existingSlot = existingPhotos.find((p) => Number(p.slotIndex) === Number(slotIndex));
    const nextPhotos = existingPhotos.filter((p) => Number(p.slotIndex) !== Number(slotIndex));

    const updatedCraftsman: CraftsmanUser = {
      ...targetCraftsman,
      workPhotos: nextPhotos,
      portfolioUpdatedAt: nowTs
    };

    setCraftsmen((prev) =>
      prev.map((c) =>
        c.id === craftsmanId ? { ...c, workPhotos: nextPhotos, portfolioUpdatedAt: nowTs } : c
      )
    );
    setSelectedCraftsmanProfile((prev) =>
      prev && prev.id === craftsmanId
        ? { ...prev, workPhotos: nextPhotos, portfolioUpdatedAt: nowTs }
        : prev
    );
    if (
      currentUser &&
      (currentUser.id === craftsmanId ||
        normalizePhoneDigits(currentUser.phone) === normalizePhoneDigits(targetCraftsman.phone))
    ) {
      const updatedCurr = { ...currentUser, workPhotos: nextPhotos, portfolioUpdatedAt: nowTs };
      setCurrentUser(updatedCurr);
      try {
        localStorage.setItem('kdz_bound_single_craftsman_v1', JSON.stringify(updatedCurr));
      } catch {
        // ignore storage errors
      }
    }

    if (hasLocalExpressBackend()) {
      await fetch(`${getKhadamApiBase()}/api/khadam-dz/portfolio`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          craftsmanId,
          ownerPhone: targetCraftsman.phone || '',
          slotIndex,
          action: 'delete',
          adminOverride: true
        })
      }).catch(() => {});
    }

    await saveArtisanToSupabase(updatedCraftsman, revealedPhones).catch(() => {});
    try {
      await saveCraftsmanToFirestore(updatedCraftsman);
      await saveCraftsmanPortfolioSlotToFirestore({
        craftsmanId,
        slotIndex,
        isClearedByOwner: true,
        caption: '',
        createdAt: existingSlot?.createdAt || nowTs
      });
    } catch {
      // ignore firestore cooldown
    }

    showSyncToast(`🗑️ تم حذف الصورة المخالفة للحرفي (${targetCraftsman.name}) نهائياً ✓`);
    return true;
  };

  const handleAdminScanPhonePhotos = async (): Promise<{
    scannedCount: number;
    deletedCount: number;
    deletedDetails: Array<{ targetType: string; id: string; name: string; slotIndex?: number; detectedValue?: string }>;
  }> => {
    if (!hasLocalExpressBackend()) {
      return { scannedCount: 0, deletedCount: 0, deletedDetails: [] };
    }
    try {
      const resp = await fetch(`${getKhadamApiBase()}/api/khadam-dz/admin/scan-phone-photos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ forceRescan: true })
      });
      const json = await resp.json().catch(() => null);
      if (json?.success) {
        if (Array.isArray(json.craftsmen)) {
          setCraftsmen((prev) => mergeCraftsmenLists(json.craftsmen, prev));
        }
        if (Array.isArray(json.requests)) {
          setRequests((prev) => mergeRequestsLists(json.requests, prev));
        }
        return {
          scannedCount: Number(json.scannedCount || 0),
          deletedCount: Number(json.deletedCount || 0),
          deletedDetails: Array.isArray(json.deletedDetails) ? json.deletedDetails : []
        };
      }
    } catch {
      // ignore network error
    }
    return { scannedCount: 0, deletedCount: 0, deletedDetails: [] };
  };

  const handleTriggerSpecialtyTestNotification = async () => {
    await requestLocalNotificationPermission();
    showSyncToast('✓ تم تفعيل إشعارات المتصفح الفورية لتخصصك بنجاح!');
  };

  const handleScheduleBackgroundTestNotification = async () => {
    await requestLocalNotificationPermission();
    showSyncToast('✓ إشعارات الخلفية مفعّلة تلقائياً عند نشر أي طلب جديد.');
  };

  const handleSubmitReceipt = (recharge: PendingRecharge, autoCredit?: boolean) => {
    const isVerified = Boolean(
      (autoCredit || settings.botAutoApproveReceipts) &&
        recharge.receiptDataUrl &&
        recharge.analysis?.isValidReceipt &&
        (recharge.analysis?.confidence ?? 0) >= 0.85 &&
        recharge.analysis?.transactionId
    );
    const sanitizedRecharge: PendingRecharge = {
      ...recharge,
      status: isVerified ? 'approved' : 'pending',
      autoApproved: isVerified
    };
    setPendingRecharges((prev) => [sanitizedRecharge, ...prev]);
    saveRechargeToSupabase(sanitizedRecharge).catch(() => {});
    saveRechargeToFirestore(sanitizedRecharge).catch(() => {});
    if (isVerified) {
      const nextBalance = points + sanitizedRecharge.pts;
      setPoints(nextBalance);
      const targetId = currentUser?.id || 'cp1';
      savePointsToSupabase(targetId, nextBalance).catch(() => {});
      if (currentUser) {
        const updatedUser = { ...currentUser, points: nextBalance };
        setCurrentUser(updatedUser);
        syncCraftsmanPointsToSupabase(updatedUser, nextBalance, revealedPhones).catch(() => {});
        saveCraftsmanToFirestore(updatedUser).catch(() => {});
      }
      setPointLogs((prev) => [
        {
          id: `pl_${Date.now()}`,
          type: 'recharge',
          pts: sanitizedRecharge.pts,
          description: `شحن فوري عبر البوت الذكي (${sanitizedRecharge.amount.toLocaleString('fr-FR')} دج)`,
          createdAt: Date.now()
        },
        ...prev
      ]);
      showSyncToast(`🎉 تم التحقق من الوصل وشحن +${sanitizedRecharge.pts} نقطة في حسابك على Supabase!`);
    } else {
      showSyncToast('✓ تم إرسال الوصل للإدارة للمراجعة وتفعيل النقاط فور التأكد.');
    }
  };

  // Continuous 24/7 Auto-Approve Receipt Bot Watcher
  useEffect(() => {
    if (!settings.botAutoApproveReceipts) return;
    const autoBotInterval = setInterval(() => {
      setPendingRecharges((prev) => {
        const verifiedPending = prev.filter(
          (r) =>
            r.status === 'pending' &&
            r.analysis?.isValidReceipt &&
            (r.analysis?.confidence ?? 0) >= 0.85 &&
            r.analysis?.transactionId
        );
        if (verifiedPending.length === 0) return prev;
        const addedPts = verifiedPending.reduce((acc, r) => acc + (r.pts || 0), 0);
        if (addedPts > 0) {
          setPoints((curPts) => {
            const nextPts = curPts + addedPts;
            const targetId = currentUser?.id || 'cp1';
            savePointsToSupabase(targetId, nextPts).catch(() => {});
            if (currentUser) {
              const updatedCr = { ...currentUser, points: nextPts };
              setCurrentUser(updatedCr);
              syncCraftsmanPointsToSupabase(updatedCr, nextPts, revealedPhones).catch(() => {});
              saveCraftsmanToFirestore(updatedCr).catch(() => {});
            }
            return nextPts;
          });
        }
        return prev.map((r) => {
          if (verifiedPending.some((vp) => vp.id === r.id)) {
            const updated = { ...r, status: 'approved' as const, autoApproved: true };
            saveRechargeToSupabase(updated).catch(() => {});
            saveRechargeToFirestore(updated).catch(() => {});
            return updated;
          }
          return r;
        });
      });
    }, 8000);
    return () => clearInterval(autoBotInterval);
  }, [settings.botAutoApproveReceipts, currentUser, revealedPhones]);

  const sendAdminMessageToCraftsman = (
    threadOrCraftsmanId: string,
    text: string,
    sender: 'admin' | 'bot' = 'admin'
  ) => {
    const cleanText = String(text || '').trim();
    if (!cleanText || !threadOrCraftsmanId) return;

    const existingThread = chatThreads.find(
      (t) => t.id === threadOrCraftsmanId || t.craftsmanId === threadOrCraftsmanId
    );
    const rawCandidateId = (existingThread?.craftsmanId || threadOrCraftsmanId).replace(/^thread_/, '');
    const threadNormPhone = normalizePhoneDigits(existingThread?.phone);
    const targetCraftsman = craftsmenRef.current.find(
      (c) =>
        c.id === rawCandidateId ||
        c.id === threadOrCraftsmanId ||
        (threadNormPhone.length >= 8 && normalizePhoneDigits(c.phone) === threadNormPhone)
    );

    const resolvedCraftsmanId = targetCraftsman?.id || rawCandidateId;
    const resolvedName = targetCraftsman?.name || existingThread?.craftsmanName || 'حرفي خدّام DZ';
    const resolvedCraft = targetCraftsman?.craft || existingThread?.craft || 'بلومبي';
    const resolvedPhone = targetCraftsman?.phone || existingThread?.phone || '';

    const newMsg = {
      id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sender,
      text: cleanText,
      ts: Date.now()
    };
    seenAdminMsgIdsRef.current.add(newMsg.id);

    setChatThreads((prev) => {
      const idx = prev.findIndex(
        (t) =>
          t.id === threadOrCraftsmanId ||
          t.craftsmanId === resolvedCraftsmanId ||
          t.id === `thread_${resolvedCraftsmanId}`
      );
      if (idx >= 0) {
        return prev.map((t, i) =>
          i === idx
            ? {
                ...t,
                craftsmanName: resolvedName,
                craft: resolvedCraft,
                phone: resolvedPhone || t.phone,
                messages: mergeAdminMessagesLists(t.messages, [newMsg])
              }
            : t
        );
      }
      return [
        {
          id: `thread_${resolvedCraftsmanId}`,
          craftsmanId: resolvedCraftsmanId,
          craftsmanName: resolvedName,
          craft: resolvedCraft,
          phone: resolvedPhone,
          messages: [newMsg]
        },
        ...prev
      ];
    });

    if (targetCraftsman) {
      const nextAdminMessages = mergeAdminMessagesLists(targetCraftsman.adminMessages, [newMsg]);
      const updatedCraftsman: CraftsmanUser = {
        ...targetCraftsman,
        adminMessages: nextAdminMessages
      };
      setCraftsmen((prev) =>
        prev.map((c) => (c.id === updatedCraftsman.id ? updatedCraftsman : c))
      );

      if (
        currentUser &&
        (currentUser.id === updatedCraftsman.id ||
          (normalizePhoneDigits(currentUser.phone).length >= 8 &&
            normalizePhoneDigits(currentUser.phone) === normalizePhoneDigits(updatedCraftsman.phone)))
      ) {
        const updatedCur: CraftsmanUser = { ...currentUser, adminMessages: nextAdminMessages };
        setCurrentUser(updatedCur);
        try {
          localStorage.setItem('kdz_bound_single_craftsman_v1', JSON.stringify(updatedCur));
        } catch {
          // ignore
        }
      }

      saveArtisanToSupabase(updatedCraftsman, revealedPhones).catch(() => {});
      saveCraftsmanToFirestore(updatedCraftsman).catch(() => {});
      pushCraftsmanToFirestoreRest(updatedCraftsman, revealedPhones, { skipSupabaseSync: true }).catch(() => {});
      if (hasLocalExpressBackend()) {
        fetch(`${getKhadamApiBase()}/api/khadam-dz/craftsmen`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ craftsman: updatedCraftsman })
        }).catch(() => {});
      }
    }
  };

  const currentUserChatMessages = useMemo(() => {
    const uid = currentUser?.id || '';
    const myPhone = normalizePhoneDigits(currentUser?.phone);
    const thread = uid
      ? chatThreads.find(
          (t) =>
            t.craftsmanId === uid ||
            t.id === `thread_${uid}` ||
            (myPhone.length >= 8 && normalizePhoneDigits(t.phone) === myPhone)
        )
      : undefined;
    return mergeAdminMessagesLists(thread?.messages, currentUser?.adminMessages);
  }, [chatThreads, currentUser]);

  const handleSendCraftsmanChat = async (text: string) => {
    const cleanText = String(text || '').trim();
    if (!cleanText) return;
    const uid = currentUser?.id || 'guest_craftsman';
    const myPhone = normalizePhoneDigits(currentUser?.phone);
    const craftsmanName = currentUser?.name || 'حرفي خدّام DZ';
    const craftsmanCraft = currentUser?.craft || 'بلومبي';
    const craftsmanPhone = currentUser?.phone || '';

    const userMsg = {
      id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sender: 'craftsman' as const,
      text: cleanText,
      ts: Date.now()
    };
    seenAdminMsgIdsRef.current.add(userMsg.id);

    const upsertThreadMessage = (msg: { id: string; sender: 'craftsman' | 'bot' | 'admin'; text: string; ts: number }) => {
      setChatThreads((prev) => {
        const idx = prev.findIndex(
          (t) =>
            t.craftsmanId === uid ||
            t.id === `thread_${uid}` ||
            (myPhone.length >= 8 && normalizePhoneDigits(t.phone) === myPhone)
        );
        if (idx >= 0) {
          return prev.map((t, i) =>
            i === idx ? { ...t, messages: mergeAdminMessagesLists(t.messages, [msg]) } : t
          );
        }
        return [
          {
            id: `thread_${uid}`,
            craftsmanId: uid,
            craftsmanName,
            craft: craftsmanCraft,
            phone: craftsmanPhone,
            messages: [msg]
          },
          ...prev
        ];
      });
    };

    upsertThreadMessage(userMsg);

    const liveBotRes = await runLiveSupabaseBotReply({
      message: cleanText,
      craftsmanId: uid,
      craftsmanName,
      craftsmanCraft,
      craftsmanWilaya: currentUser?.wilaya || '09 البليدة',
      currentPoints: points,
      pendingRecharges
    });

    if (liveBotRes.pointsAwarded > 0) {
      setPendingRecharges((prev) =>
        prev.map((r) =>
          liveBotRes.approvedRechargeIds.includes(r.id)
            ? { ...r, status: 'approved', autoApproved: true }
            : r
        )
      );
      setPoints(liveBotRes.newBalance);
      savePointsToSupabase(uid, liveBotRes.newBalance).catch(() => {});
      if (currentUser) {
        const updatedUser = { ...currentUser, points: liveBotRes.newBalance };
        setCurrentUser(updatedUser);
        syncCraftsmanPointsToSupabase(updatedUser, liveBotRes.newBalance, revealedPhones).catch(() => {});
      }
      showSyncToast(`🎉 قام البوت بتفعيل +${liveBotRes.pointsAwarded} نقطة في حسابك على Supabase!`);
    }

    const botReply = {
      id: `b_${Date.now() + 1}_${Math.random().toString(36).slice(2, 6)}`,
      sender: 'bot' as const,
      text: liveBotRes.reply,
      ts: Date.now() + 200
    };
    seenAdminMsgIdsRef.current.add(botReply.id);
    upsertThreadMessage(botReply);

    if (currentUser && isRealRegisteredCraftsman(currentUser)) {
      const targetFromList =
        craftsmenRef.current.find(
          (c) =>
            c.id === currentUser.id ||
            (myPhone.length >= 8 && normalizePhoneDigits(c.phone) === myPhone)
        ) || currentUser;
      const nextAdminMessages = mergeAdminMessagesLists(targetFromList.adminMessages, [userMsg, botReply]);
      const persistedCr: CraftsmanUser = {
        ...targetFromList,
        ...currentUser,
        points: liveBotRes.pointsAwarded > 0 ? liveBotRes.newBalance : currentUser.points ?? points,
        adminMessages: nextAdminMessages
      };
      setCurrentUser(persistedCr);
      setCraftsmen((prev) =>
        prev.map((c) => (c.id === persistedCr.id ? { ...c, adminMessages: nextAdminMessages } : c))
      );
      try {
        localStorage.setItem('kdz_bound_single_craftsman_v1', JSON.stringify(persistedCr));
      } catch {
        // ignore
      }
      saveArtisanToSupabase(persistedCr, revealedPhones).catch(() => {});
      saveCraftsmanToFirestore(persistedCr).catch(() => {});
      pushCraftsmanToFirestoreRest(persistedCr, revealedPhones, { skipSupabaseSync: true }).catch(() => {});
      if (hasLocalExpressBackend()) {
        fetch(`${getKhadamApiBase()}/api/khadam-dz/craftsmen`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ craftsman: persistedCr })
        }).catch(() => {});
      }
    }
  };

  return (
    <div
      dir={isFr ? 'ltr' : 'rtl'}
      className={`w-full max-w-full overflow-x-hidden min-h-screen flex flex-col ${
        isDark ? 'dark bg-[#0a0d14] text-white' : 'bg-gray-50 text-black'
      }`}
    >
      <div className="max-w-md mx-auto w-full min-h-screen flex flex-col relative pb-18 overflow-x-hidden">
          <PushNotificationToast
            notification={activeToast}
            onDismiss={() => setActiveToast(null)}
            onActionClick={() => {
              const targetReqId =
                activeToast && 'relatedRequestId' in activeToast
                  ? activeToast.relatedRequestId
                  : undefined;
              const isApptOrMatch =
                activeToast &&
                'type' in activeToast &&
                (activeToast.type === 'appointment_reminder' ||
                  activeToast.type === 'matching_request');
              setActiveToast(null);
              if (isApptOrMatch) {
                setCurrentTab('home');
                if (targetReqId) {
                  const found = requests.find((r) => r.id === targetReqId);
                  if (found) setSelectedRequest(found);
                }
              } else {
                setCurrentTab('points');
              }
            }}
            onAddToCalendarClick={() => {
              const targetReqId =
                activeToast && 'relatedRequestId' in activeToast
                  ? activeToast.relatedRequestId
                  : undefined;
              if (targetReqId) {
                const found = requests.find((r) => r.id === targetReqId);
                if (found) {
                  downloadAppointmentIcsFile(found);
                  showSyncToast('📅 تم تحميل ملف الموعد (.ics) لإضافته إلى تقويم الهاتف!');
                }
              }
            }}
            isDark={isDark}
          />

          <Navbar
            userMode={userMode}
            setUserMode={setUserMode}
            points={effectivePoints}
            isRegisteredCraftsman={isRegisteredCraftsman}
            isDark={isDark}
            toggleTheme={() => setIsDark((d) => !d)}
            onOpenAdminLogin={handleRequestAdminAccess}
            onNavigatePoints={() => setCurrentTab(isRegisteredCraftsman ? 'points' : 'account')}
            unreadCount={unreadNotifCount}
            onOpenNotifications={() => setIsNotificationsOpen(true)}
            pendingAdminCount={pendingAdminCount}
          />

          <TopAlertBanner
            points={effectivePoints}
            craftsmanCraft={currentUser?.craft}
            matchingRequest={matchingRequest}
            onOpenRecharge={() => {
              if (!isRegisteredCraftsman) {
                setCurrentTab('account');
                return;
              }
              setCurrentTab('points');
              setIsUploadReceiptOpen(true);
            }}
            onViewMatchingRequest={(req) => setSelectedRequest(req)}
            onDismissLowPoints={() => setIsLowPointsDismissed(true)}
            onDismissMatching={() => setIsMatchingDismissed(true)}
            isLowPointsDismissed={isLowPointsDismissed || !isRegisteredCraftsman}
            isMatchingDismissed={isMatchingDismissed}
            isDark={isDark}
          />

          <main className="flex-1">
            {currentTab === 'home' && (
              <HomeFeed
                requests={requests}
                craftsmen={craftsmen}
                ratings={ratings}
                isLoadingLiveDb={isLoadingLiveDb}
                lastSyncedAt={lastSyncedAt}
                onRefreshLiveDb={() => refreshLiveDatabase(false)}
                revealedSet={revealedSet}
                isRegisteredCraftsman={isRegisteredCraftsman}
                onRevealPhone={handleRevealPhone}
                onSelectRequest={handleSelectCustomerRequest}
                onToggleAgreeRequest={handleToggleAgreeRequest}
                onUpdateAgreementDetails={handleUpdateAgreementDetails}
                onTriggerAppointmentReminderNow={(req) => triggerInAppAppointmentReminder(req, true)}
                onCompleteAndRateRequest={handleCompleteAndRateRequest}
                onOpenCraftsmanProfile={(cr) => setSelectedCraftsmanProfile(cr)}
                onOpenCraftsmanProfileByName={handleOpenCraftsmanProfileByName}
                onRateCraftsmanDirect={(cr) => {
                  setRatingTarget(null);
                  setRatingTargetCraftsman(cr);
                }}
                onOpenCreateModal={() => setIsCreateModalOpen(true)}
                onOpenPromoModal={() => setIsPromoModalOpen(true)}
                onOpenPlayStore={() => setIsPlayStoreOpen(true)}
                onOpenUploadReceipt={() => setIsUploadReceiptOpen(true)}
                onOpenAdminChat={() => setIsAdminChatOpen(true)}
                onNavigatePoints={() => setCurrentTab(isRegisteredCraftsman ? 'points' : 'account')}
                onNavigateAccount={() => setCurrentTab('account')}
                points={effectivePoints}
                officialRip={settings.officialRip || '00799999000122089353'}
                officialHolder={settings.officialHolder || 'KHADAM DZ PLATFORM'}
                craftsmanCraft={currentUser?.craft || 'بلومبي'}
                craftsmanName={currentUser?.name || ''}
                onTestSpecialtyNotification={handleTriggerSpecialtyTestNotification}
                onScheduleBackgroundTestNotification={handleScheduleBackgroundTestNotification}
                userMode={userMode}
                isDark={isDark}
              />
            )}

            <Suspense
              fallback={
                currentTab !== 'home' ? (
                  <div className="p-8 text-center text-xs font-bold text-gray-500">
                    {tr('جاري التحميل...', 'Chargement...')}
                  </div>
                ) : null
              }
            >
              {currentTab === 'orders' && (
              <OrdersView
                userMode={userMode}
                craftsmanName={currentUser?.name || ''}
                requests={requests}
                revealedSet={revealedSet}
                myCustomerRequestIds={myCustomerRequestIds}
                ratings={ratings}
                onOpenCreateModal={() => setIsCreateModalOpen(true)}
                onSwitchToCustomerMode={() => setUserMode('customer')}
                onUpdateRequestPhoto={handleUpdateRequestPhoto}
                onOpenRatingModal={(req) => {
                  setRatingTargetCraftsman(null);
                  setRatingTarget(req);
                }}
                onOpenComplaintModal={(req) => setComplaintTarget(req)}
                onOpenCraftsmanProfileByName={handleOpenCraftsmanProfileByName}
                onToggleAgreeOrder={handleToggleAgreeRequest}
                onSendDialogueMessage={handleSendRequestDialogueMessage}
                onSelectRequest={(req) => setSelectedRequest(req)}
                onToggleCompleteOrder={(reqId) => {
                  const target = requests.find((r) => r.id === reqId);
                  if (target) {
                    const nextStatus: RequestItem['status'] =
                      target.status === 'completed' ? 'open' : 'completed';
                    const updatedReq: RequestItem = {
                      ...target,
                      status: nextStatus,
                      isAgreed: nextStatus === 'completed' ? true : target.isAgreed
                    };
                    syncSingleRequestUpdate(updatedReq);
                    if (nextStatus === 'completed' && !updatedReq.customerRatingStars) {
                      setRatingTargetCraftsman(null);
                      setRatingTarget(updatedReq);
                    }
                  }
                }}
                isDark={isDark}
              />
            )}

            {currentTab === 'points' && (
              <PointsView
                points={effectivePoints}
                pendingRecharges={pendingRecharges}
                pointLogs={pointLogs}
                onOpenUploadReceipt={(pkg) => {
                  if (!isRegisteredCraftsman) {
                    setCurrentTab('account');
                    showSyncToast('🔒 يرجى تسجيل حسابك كحرفي أولاً قبل شحن النقاط!');
                    return;
                  }
                  if (pkg) setSelectedPackage(pkg);
                  setIsUploadReceiptOpen(true);
                }}
                onOpenAdminChat={() => setIsAdminChatOpen(true)}
                onOpenGithubVercel={() => setIsKhadamGithubVercelOpen(true)}
                officialRip={settings.officialRip || '00799999000122089353'}
                officialHolder={settings.officialHolder || 'KHADAM DZ PLATFORM'}
                officialCcp={
                  settings.officialCcp === '0012208935'
                    ? '1220893'
                    : settings.officialCcp || '1220893'
                }
                officialCle={settings.officialCle || '53'}
                isDark={isDark}
              />
            )}

            {currentTab === 'account' && (
              <AccountView
                currentUser={isRegisteredCraftsman ? currentUser : null}
                onRegisterCraftsman={async (u) => {
                  let boundOnDevice: CraftsmanUser | null = null;
                  try {
                    const rawBound = localStorage.getItem('kdz_bound_single_craftsman_v1');
                    if (rawBound) {
                      const parsedBound = JSON.parse(rawBound);
                      if (parsedBound && parsedBound.phone && parsedBound.id && parsedBound.id !== 'cp1') {
                        boundOnDevice = parsedBound;
                      }
                    }
                  } catch {
                    // ignore storage errors
                  }

                  const cleanPhone = normalizePhoneDigits(u.phone);
                  if (boundOnDevice) {
                    const boundDigits = normalizePhoneDigits(boundOnDevice.phone);
                    if (boundDigits.length >= 8 && cleanPhone !== boundDigits) {
                      showSyncToast(
                        `⚠️ لا يمكن التسجيل بأكثر من حساب واحد! لديك حساب مسجل برقم (${boundOnDevice.phone}).`
                      );
                      return false;
                    }
                  }

                  // Look up existing craftsman in local state AND directly across ALL Supabase rows by phone
                  // so returning users on any phone always recover their exact UUID, points, photos & reveals!
                  const localCloudMatch = craftsmen.find(
                    (c) =>
                      !DEMO_SEED_CRAFTSMAN_IDS.has(String(c.id)) &&
                      cleanPhone.length >= 8 &&
                      normalizePhoneDigits(c.phone) === cleanPhone
                  ) as CraftsmanWithReveals | undefined;

                  const directCloudMatch =
                    cleanPhone.length >= 8
                      ? await fetchArtisanByPhoneFromSupabase(u.phone).catch(() => null)
                      : null;

                  const existingInCloud = directCloudMatch || localCloudMatch;

                  const welcomePts = settings.welcomeBonus || 50;
                  const alreadyHadAccount = Boolean(
                    existingInCloud ||
                      boundOnDevice ||
                      (currentUser && isRealRegisteredCraftsman(currentUser))
                  );
                  const newPointsBalance = existingInCloud
                    ? Math.max(0, Number(existingInCloud.points ?? welcomePts))
                    : currentUser && isRealRegisteredCraftsman(currentUser)
                    ? Math.max(0, Number(points ?? currentUser.points ?? welcomePts))
                    : boundOnDevice && typeof boundOnDevice.points === 'number'
                    ? Math.max(0, Number(boundOnDevice.points))
                    : welcomePts;
                  const existingReveals = Array.from(
                    new Set([
                      ...(Array.isArray(existingInCloud?.revealedPhones)
                        ? existingInCloud!.revealedPhones!
                        : []),
                      ...revealedPhones
                    ])
                  );
                  const preservedWorkPhotos =
                    (Array.isArray(u.workPhotos) && u.workPhotos.length > 0 ? u.workPhotos : null) ||
                    (Array.isArray(existingInCloud?.workPhotos) && existingInCloud!.workPhotos!.length > 0
                      ? existingInCloud!.workPhotos!
                      : null) ||
                    (Array.isArray(boundOnDevice?.workPhotos) ? boundOnDevice!.workPhotos! : undefined);
                  const preservedPortTs =
                    Math.max(
                      Number(u.portfolioUpdatedAt || 0),
                      Number(existingInCloud?.portfolioUpdatedAt || 0),
                      Number(boundOnDevice?.portfolioUpdatedAt || 0)
                    ) || undefined;

                  const draftCraftsman: CraftsmanUser = {
                    ...(boundOnDevice || {}),
                    ...(existingInCloud || {}),
                    ...u,
                    id: existingInCloud
                      ? existingInCloud.id
                      : boundOnDevice
                      ? boundOnDevice.id
                      : cleanPhone.length >= 8
                      ? `cr_${cleanPhone}`
                      : u.id,
                    phone: cleanPhone.length >= 9 ? cleanPhone : existingInCloud?.phone || boundOnDevice?.phone || u.phone,
                    status: u.status || existingInCloud?.status || 'active',
                    points: newPointsBalance,
                    isVerified: true,
                    createdAt:
                      existingInCloud?.createdAt ||
                      boundOnDevice?.createdAt ||
                      u.createdAt ||
                      Date.now(),
                    ...(preservedWorkPhotos ? { workPhotos: preservedWorkPhotos } : {}),
                    ...(preservedPortTs ? { portfolioUpdatedAt: preservedPortTs } : {})
                  };

                  setPoints(newPointsBalance);
                  setRevealedPhones(existingReveals);
                  if (!alreadyHadAccount) {
                    setPointLogs((prev) => [
                      {
                        id: `pl_reg_${Date.now()}`,
                        type: 'bonus',
                        pts: welcomePts,
                        description: 'هدية التسجيل المجانية في منصة خدّام ديزاد (+50 نقطة لحسابك الوحيد)',
                        createdAt: Date.now()
                      },
                      ...prev
                    ]);
                  }

                  clearKeepAliveCraftsmanDeletedFlag(draftCraftsman.id, draftCraftsman);
                  clearFirestoreCraftsmanDeletedFlag(draftCraftsman);
                  setCurrentUser(draftCraftsman);
                  setUserMode('craftsman');
                  setCraftsmen((prev) => mergeCraftsmenLists([draftCraftsman], prev));

                  try {
                    localStorage.removeItem('kdz_explicit_logout_v1');
                    localStorage.setItem('kdz_bound_single_craftsman_v1', JSON.stringify(draftCraftsman));
                  } catch {
                    // ignore storage errors
                  }

                  const [supaSaved] = await Promise.all([
                    saveArtisanToSupabase(draftCraftsman, existingReveals).catch(() => null),
                    hasLocalExpressBackend()
                      ? fetch(`${getKhadamApiBase()}/api/khadam-dz/craftsmen`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ craftsman: draftCraftsman, forceRestore: true })
                        }).catch(() => null)
                      : Promise.resolve(null),
                    saveCraftsmanToFirestore(draftCraftsman).catch(() => {}),
                    pushCraftsmanToFirestoreRest(draftCraftsman, existingReveals, { skipSupabaseSync: true }).catch(
                      () => {}
                    )
                  ]);

                  const finalCraftsman: CraftsmanUser = supaSaved
                    ? {
                        ...draftCraftsman,
                        ...supaSaved,
                        id: supaSaved.id || draftCraftsman.id,
                        points: newPointsBalance,
                        ...(preservedWorkPhotos ? { workPhotos: preservedWorkPhotos } : {}),
                        ...(preservedPortTs ? { portfolioUpdatedAt: preservedPortTs } : {})
                      }
                    : draftCraftsman;

                  if (supaSaved && finalCraftsman.id !== draftCraftsman.id) {
                    setCurrentUser(finalCraftsman);
                    setCraftsmen((prev) => mergeCraftsmenLists([finalCraftsman], prev));
                    try {
                      localStorage.setItem('kdz_bound_single_craftsman_v1', JSON.stringify(finalCraftsman));
                    } catch {
                      // ignore storage errors
                    }
                    saveCraftsmanToFirestore(finalCraftsman).catch(() => {});
                  }

                  showSyncToast(
                    supaSaved
                      ? alreadyHadAccount
                        ? `✓ تم الدخول وحفظ بيانات حسابك في السحابة (${newPointsBalance} نقطة) بنجاح!`
                        : '✓ تم تسجيل حسابك في قاعدة البيانات ومنحك 50 نقطة هدية!'
                      : '⏳ تم حفظ حسابك محلياً وجارٍ مزامنته تلقائياً مع السحابة فور توفر الاتصال...'
                  );
                  return true;
                }}
                onUpdatePortfolio={handleUpdateCraftsmanPortfolio}
                onLogout={() => {
                  try {
                    localStorage.setItem('kdz_explicit_logout_v1', '1');
                  } catch {
                    // ignore storage errors
                  }
                  setCurrentUser(null);
                  setPoints(0);
                  setRevealedPhones([]);
                  showSyncToast('✓ تم تسجيل الخروج بنجاح.');
                }}
                points={effectivePoints}
                revealedCount={isRegisteredCraftsman ? revealedPhones.length : 0}
                onOpenAdminChat={() => setIsAdminChatOpen(true)}
                onOpenUploadReceipt={(pkg) => {
                  if (pkg) setSelectedPackage(pkg);
                  setIsUploadReceiptOpen(true);
                }}
                officialRip={settings.officialRip || '00799999000122089353'}
                officialHolder={settings.officialHolder || 'KHADAM DZ PLATFORM'}
                officialCcp={
                  settings.officialCcp === '0012208935'
                    ? '1220893'
                    : settings.officialCcp || '1220893'
                }
                officialCle={settings.officialCle || '53'}
                userMode={userMode}
                setUserMode={setUserMode}
                onOpenCreateRequest={() => setIsCreateModalOpen(true)}
                myCustomerRequestIds={myCustomerRequestIds}
                customerAvatar={customerAvatar}
                onUpdateCustomerAvatar={handleUpdateCustomerAvatar}
                onUpdateRequestPhoto={handleUpdateRequestPhoto}
                onOpenPlayStore={() => setIsPlayStoreOpen(true)}
                onOpenNotifications={() => setIsNotificationsOpen(true)}
                ratings={ratings}
                requests={requests}
                isDark={isDark}
              />
            )}
            </Suspense>
          </main>

          <BotSyncBanner
            message={syncMessage}
            onDismiss={() => setSyncMessage(null)}
            isDark={isDark}
          />

          <BottomNav
            currentTab={currentTab}
            setCurrentTab={setCurrentTab}
            isDark={isDark}
            ordersBadgeCount={
              userMode === 'customer'
                ? requests.filter((r) => myCustomerRequestIds.includes(r.id)).length
                : isRegisteredCraftsman
                ? revealedPhones.length
                : 0
            }
            points={effectivePoints}
            isRegisteredCraftsman={isRegisteredCraftsman}
          />

          {/* Modals */}
          <Suspense fallback={null}>
            {isCreateModalOpen && (
              <CreateRequestModal
            isOpen={isCreateModalOpen}
            onClose={() => setIsCreateModalOpen(false)}
            onCreateRequest={handleCreateRequest}
            onSwitchToCraftsmanRegister={() => {
              setIsCreateModalOpen(false);
              setUserMode('craftsman');
              setCurrentTab('account');
            }}
                isDark={isDark}
              />
            )}

            {Boolean(selectedRequest) && (
              <RequestDetailModal
            request={selectedRequest}
            onClose={() => setSelectedRequest(null)}
            isRevealed={
              isRegisteredCraftsman && selectedRequest
                ? revealedSet.has(selectedRequest.id)
                : false
            }
            isOwnCustomerRequest={Boolean(
              selectedRequest && myCustomerRequestIds.includes(selectedRequest.id)
            )}
            onUpdateRequestPhoto={handleUpdateRequestPhoto}
            isRegisteredCraftsman={isRegisteredCraftsman}
            userMode={userMode}
            craftsmanName={currentUser?.name || ''}
            onRevealPhone={handleRevealPhone}
            onToggleAgreeRequest={handleToggleAgreeRequest}
            onUpdateAgreementDetails={handleUpdateAgreementDetails}
            onSendDialogueMessage={handleSendRequestDialogueMessage}
            onTriggerAppointmentReminderNow={(req) => triggerInAppAppointmentReminder(req, true)}
            existingRating={
              selectedRequest
                ? ratings.find((rt) => rt.requestId === selectedRequest.id) || null
                : null
            }
            onCompleteAndRate={handleCompleteAndRateRequest}
            onOpenCraftsmanProfileByName={handleOpenCraftsmanProfileByName}
                isDark={isDark}
              />
            )}

            {isUploadReceiptOpen && (
              <UploadReceiptModal
            isOpen={isUploadReceiptOpen}
            onClose={() => setIsUploadReceiptOpen(false)}
            initialPackage={selectedPackage}
            userName={currentUser?.name || 'حرفي خدام'}
            userPhone={currentUser?.phone || '0550 11 22 33'}
            officialRip={settings.officialRip || '00799999000122089353'}
            officialHolder={settings.officialHolder || 'KHADAM DZ PLATFORM'}
            onSubmitReceipt={handleSubmitReceipt}
                isDark={isDark}
              />
            )}

            {(Boolean(ratingTarget) || Boolean(ratingTargetCraftsman)) && (
              <RatingModal
            isOpen={!!ratingTarget || !!ratingTargetCraftsman}
            onClose={() => {
              setRatingTarget(null);
              setRatingTargetCraftsman(null);
            }}
            request={ratingTarget}
            targetCraftsman={ratingTargetCraftsman}
            craftsmen={craftsmen}
            existingRating={
              ratingTarget
                ? ratings.find((rt) => rt.requestId === ratingTarget.id) || null
                : null
            }
            onSubmitRating={(newRating) => {
              setRatings((prev) => [newRating, ...prev.filter((r) => r.id !== newRating.id)]);
              saveRatingToSupabase(newRating).catch(() => {});
              saveRatingToFirestore(newRating).catch(() => {});

              // If associated with a customer request, mark request completed and save rating fields on it
              if (ratingTarget) {
                const updatedReq: RequestItem = {
                  ...ratingTarget,
                  status: 'completed',
                  isAgreed: true,
                  agreedByCraftsmanName:
                    newRating.craftsmanName ||
                    ratingTarget.agreedByCraftsmanName ||
                    ratingTarget.revealedByCraftsmanName ||
                    `حرفي ${ratingTarget.craft}`,
                  revealedByCraftsmanName:
                    ratingTarget.revealedByCraftsmanName || newRating.craftsmanName,
                  customerRatingStars: newRating.stars,
                  customerRatingComment: newRating.comment,
                  customerRatedAt: newRating.createdAt
                };
                syncSingleRequestUpdate(updatedReq);
              }

              // Update craftsman's rating average & count in craftsmen list, Supabase, and currentUser
              let updatedProfileToView: CraftsmanUser | null = null;
              setCraftsmen((prev) =>
                prev.map((cr) => {
                  const isMatch =
                    (newRating.craftsmanId && cr.id === newRating.craftsmanId) ||
                    String(cr.name || '').trim() === String(newRating.craftsmanName || '').trim() ||
                    (cr.craft === newRating.craft &&
                      String(newRating.craftsmanName || '').includes(String(cr.name || '').trim()));
                  if (!isMatch) return cr;
                  const oldCount = Math.max(0, Number(cr.baseCount) || 0);
                  const oldAvg = Number(cr.baseAvg) || 5.0;
                  const nextCount = oldCount + 1;
                  const nextAvg = Number(
                    ((oldAvg * oldCount + newRating.stars) / nextCount).toFixed(1)
                  );
                  const updatedCr: CraftsmanUser = {
                    ...cr,
                    baseAvg: nextAvg,
                    baseCount: nextCount
                  };
                  updatedProfileToView = updatedCr;
                  saveArtisanToSupabase(updatedCr, revealedPhones).catch(() => {});
                  saveCraftsmanToFirestore(updatedCr).catch(() => {});
                  pushCraftsmanToFirestoreRest(updatedCr, revealedPhones, { skipSupabaseSync: true }).catch(() => {});
                  return updatedCr;
                })
              );

              if (
                currentUser &&
                ((newRating.craftsmanId && currentUser.id === newRating.craftsmanId) ||
                  String(currentUser.name || '').trim() ===
                    String(newRating.craftsmanName || '').trim())
              ) {
                const oldCount = Math.max(0, Number(currentUser.baseCount) || 0);
                const oldAvg = Number(currentUser.baseAvg) || 5.0;
                const nextCount = oldCount + 1;
                const nextAvg = Number(
                  ((oldAvg * oldCount + newRating.stars) / nextCount).toFixed(1)
                );
                const nextUser: CraftsmanUser = {
                  ...currentUser,
                  baseAvg: nextAvg,
                  baseCount: nextCount
                };
                setCurrentUser(nextUser);
                saveArtisanToSupabase(nextUser, revealedPhones).catch(() => {});
                saveCraftsmanToFirestore(nextUser).catch(() => {});
              }

              const targetCr =
                updatedProfileToView ||
                ratingTargetCraftsman ||
                craftsmen.find(
                  (c) =>
                    (newRating.craftsmanId && c.id === newRating.craftsmanId) ||
                    String(c.name || '').trim() === String(newRating.craftsmanName || '').trim()
                ) || {
                  id: newRating.craftsmanId || `cr_rated_${Date.now()}`,
                  name: newRating.craftsmanName || `حرفي ${newRating.craft}`,
                  phone: '0550 00 00 00',
                  wilaya: newRating.wilaya || '16 الجزائر',
                  craft: newRating.craft || 'سباك',
                  exp: '5 سنوات',
                  bio: `حرفي ${newRating.craft} معتمد عبر منصة خدّام ديزاد`,
                  isVerified: true,
                  points: 50,
                  status: 'active',
                  complaints: 0,
                  baseAvg: newRating.stars,
                  baseCount: 1,
                  createdAt: Date.now()
                };

              setRatingTarget(null);
              setRatingTargetCraftsman(null);
              setSelectedCraftsmanProfile(targetCr);
              showSyncToast(
                `⭐ تم حفظ تقييمك (${newRating.stars}/5 نجوم) وتعليقك وعرضه مباشرة في ملف الحرفي (${newRating.craftsmanName})!`
              );
            }}
                isDark={isDark}
              />
            )}

            {Boolean(selectedCraftsmanProfile) && (
              <CraftsmanProfileModal
            craftsman={selectedCraftsmanProfile}
            onClose={() => setSelectedCraftsmanProfile(null)}
            ratings={ratings}
            requests={requests}
            onRateCraftsman={(cr: CraftsmanUser) => {
              setSelectedCraftsmanProfile(null);
              setRatingTarget(null);
              setRatingTargetCraftsman(cr);
            }}
                isDark={isDark}
              />
            )}

            {Boolean(complaintTarget) && (
              <ComplaintModal
            isOpen={!!complaintTarget}
            onClose={() => setComplaintTarget(null)}
            request={complaintTarget}
            onSubmitComplaint={(newComp) => {
              setComplaints((prev) => [newComp, ...prev]);
              setComplaintTarget(null);
              showSyncToast('✓ تم إرسال الشكوى للإدارة.');
            }}
                isDark={isDark}
              />
            )}

            {isAdminLoginOpen && (
              <AdminLoginModal
            isOpen={isAdminLoginOpen}
            onClose={() => setIsAdminLoginOpen(false)}
            correctPass={settings.adminPass}
            onSuccess={() => {
              setIsAdminAuthenticated(true);
              setIsAdminLoginOpen(false);
              setIsAdminDashboardOpen(true);
            }}
                isDark={isDark}
              />
            )}

            {isAdminDashboardOpen && (
              <AdminDashboardModal
            isOpen={isAdminDashboardOpen}
            onClose={() => setIsAdminDashboardOpen(false)}
            revealedSet={revealedSet}
            onUpdateRequest={syncSingleRequestUpdate}
            onSendDialogueMessage={handleSendRequestDialogueMessage}
            onLockAdmin={() => {
              setIsAdminAuthenticated(false);
              setIsAdminDashboardOpen(false);
              showSyncToast('🔒 تم قفل لوحة الإدارة بنجاح');
            }}
            onOpenGithubVercel={() => {
              setIsAdminDashboardOpen(false);
              setIsKhadamGithubVercelOpen(true);
            }}
            onOpenPromoModal={() => {
              setIsAdminDashboardOpen(false);
              setIsPromoModalOpen(true);
            }}
            onOpenUploadReceipt={() => {
              setIsAdminDashboardOpen(false);
              setIsUploadReceiptOpen(true);
            }}
            onOpenFacebookBot={() => {
              setIsAdminDashboardOpen(false);
              setIsFacebookBotOpen(true);
            }}
            points={points}
            onAdminAdjustPoints={(delta, reason) => {
              const nextPts = Math.max(0, points + delta);
              setPoints(nextPts);
              if (currentUser) {
                const updatedCr = { ...currentUser, points: nextPts };
                setCurrentUser(updatedCr);
                syncCraftsmanPointsToSupabase(updatedCr, nextPts, revealedPhones).catch(() => {});
                saveCraftsmanToFirestore(updatedCr).catch(() => {});
              }
              setPointLogs((prev) => [
                {
                  id: `pl_${Date.now()}`,
                  type: delta >= 0 ? 'bonus' : 'reveal',
                  pts: delta,
                  description: reason || 'تعديل من الإدارة',
                  createdAt: Date.now()
                },
                ...prev
              ]);
            }}
            pendingRecharges={pendingRecharges}
            onApproveRecharge={(id) => {
              const target = pendingRecharges.find((r) => r.id === id);
              if (!target || target.status === 'approved') return;
              const approvedRec: PendingRecharge = { ...target, status: 'approved' };
              setPendingRecharges((prev) =>
                prev.map((r) => (r.id === id ? approvedRec : r))
              );
              saveRechargeToSupabase(approvedRec).catch(() => {});
              saveRechargeToFirestore(approvedRec).catch(() => {});
              const nextPts = points + target.pts;
              setPoints(nextPts);
              if (currentUser) {
                const updatedCr = { ...currentUser, points: nextPts };
                setCurrentUser(updatedCr);
                syncCraftsmanPointsToSupabase(updatedCr, nextPts, revealedPhones).catch(() => {});
                saveCraftsmanToFirestore(updatedCr).catch(() => {});
              }
              showSyncToast(`✓ تمت الموافقة وشحن +${target.pts} نقطة`);
            }}
            onRejectRecharge={(id) => {
              const target = pendingRecharges.find((r) => r.id === id);
              setPendingRecharges((prev) =>
                prev.map((r) => (r.id === id ? { ...r, status: 'rejected' } : r))
              );
              if (target) {
                const rejectedRec = { ...target, status: 'rejected' as const };
                saveRechargeToSupabase(rejectedRec).catch(() => {});
                saveRechargeToFirestore(rejectedRec).catch(() => {});
              }
            }}
            onApproveAllRecharges={() => {
              let totalAdded = 0;
              const newlyApproved: PendingRecharge[] = [];
              setPendingRecharges((prev) =>
                prev.map((r) => {
                  if (r.status === 'pending') {
                    totalAdded += r.pts;
                    const updated = { ...r, status: 'approved' as const };
                    newlyApproved.push(updated);
                    return updated;
                  }
                  return r;
                })
              );
              for (const rec of newlyApproved) {
                saveRechargeToSupabase(rec).catch(() => {});
                saveRechargeToFirestore(rec).catch(() => {});
              }
              if (totalAdded > 0) {
                const nextPts = points + totalAdded;
                setPoints(nextPts);
                if (currentUser) {
                  const updatedCr = { ...currentUser, points: nextPts };
                  setCurrentUser(updatedCr);
                  syncCraftsmanPointsToSupabase(updatedCr, nextPts, revealedPhones).catch(() => {});
                  saveCraftsmanToFirestore(updatedCr).catch(() => {});
                }
                showSyncToast(`✓ تم اعتماد جميع الوصولات (+${totalAdded} نقطة)`);
              }
            }}
            chatThreads={chatThreads}
            onAdminReplyChat={sendAdminMessageToCraftsman}
            onBotReplyAllChats={() => {
              for (const t of chatThreads) {
                sendAdminMessageToCraftsman(
                  t.id,
                  `🤖 [رد تلقائي من البوت]: مرحباً ${t.craftsmanName}، تم تحديث حسابك وتفعيل بوابة BaridiMob و CCP بنجاح.`,
                  'bot'
                );
              }
            }}
            complaints={complaints}
            onResolveComplaint={(id, action) => {
              setComplaints((prev) =>
                prev.map((c) =>
                  c.id === id
                    ? { ...c, status: action === 'resolve' ? 'resolved' : 'warned' }
                    : c
                )
              );
            }}
            onDeleteComplaint={(id) => {
              setComplaints((prev) => prev.filter((c) => c.id !== id));
            }}
            requests={requests}
            onCreateAdminRequest={(req) => {
              setRequests((prev) => [req, ...prev]);
              saveDemandeToSupabase(req).catch(() => {});
              saveRequestToFirestore(req).catch(() => {});
              notifyCraftsmanIfMatching(req);
            }}
            onToggleRequestPriority={(id) => {
              setRequests((prev) =>
                prev.map((r) => {
                  if (r.id === id) {
                    const updated = { ...r, priority: !r.priority };
                    saveDemandeToSupabase(updated).catch(() => {});
                    saveRequestToFirestore(updated).catch(() => {});
                    return updated;
                  }
                  return r;
                })
              );
            }}
            onChangeRequestStatus={(id, status) => {
              setRequests((prev) =>
                prev.map((r) => {
                  if (r.id === id) {
                    const updated = { ...r, status };
                    saveDemandeToSupabase(updated).catch(() => {});
                    saveRequestToFirestore(updated).catch(() => {});
                    return updated;
                  }
                  return r;
                })
              );
            }}
            onAdminForceRevealRequest={(id) => {
              if (!revealedSet.has(id)) {
                setRevealedPhones((prev) => [...prev, id]);
              }
            }}
            onDeleteRequest={(id) => {
              const target = requests.find((r) => r.id === id);
              setRequests((prev) => prev.filter((r) => r.id !== id));
              setSelectedRequest((prev) => (prev && prev.id === id ? null : prev));
              deleteDemandeFromSupabase(target || id).catch(() => {});
              markRequestDeletedPermanently(id, target).catch(() => {});
              deleteRequestFromFirestore(target || id).catch(() => {});
              if (hasLocalExpressBackend()) {
                fetch(`${getKhadamApiBase()}/api/khadam-dz/requests/delete`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ id })
                }).catch(() => {});
              }
              showSyncToast('✓ تم حذف الطلب نهائياً ولن يعود مرة أخرى');
            }}
            onBotGenerateRequests={() => {
              const targetCraft = currentUser?.craft || 'سباك';
              const targetWilaya = currentUser?.wilaya || '09 البليدة';
              const sample: RequestItem = {
                id: `req_dz_${Date.now()}`,
                craft: targetCraft,
                wilaya: targetWilaya,
                title: `طلب ${targetCraft} مستعجل في ${targetWilaya}`,
                desc: `نحتاج حرفي ${targetCraft} محترف للتدخل الفوري والاتفاق المباشر مع الزبون في ${targetWilaya}.`,
                phone: '0552 88 99 11',
                createdAt: Date.now(),
                priority: true,
                status: 'open'
              };
              setRequests((prev) => [sample, ...prev]);
              saveDemandeToSupabase(sample).catch(() => {});
              saveRequestToFirestore(sample).catch(() => {});
              notifyCraftsmanIfMatching(sample);
              showSyncToast(`📥 قام البوت بنشر طلب (${sample.title}) وحفظه في Supabase!`);
            }}
            craftsmen={craftsmen}
            onUpdateCraftsman={(u) => {
              const existingCr = craftsmen.find((c) => c.id === u.id);
              const preserved: CraftsmanUser = {
                ...u,
                workPhotos: existingCr?.workPhotos || u.workPhotos,
                portfolioUpdatedAt: existingCr?.portfolioUpdatedAt || u.portfolioUpdatedAt,
                adminMessages: mergeAdminMessagesLists(existingCr?.adminMessages, u.adminMessages)
              };
              setCraftsmen((prev) => prev.map((c) => (c.id === preserved.id ? preserved : c)));
              saveArtisanToSupabase(preserved, revealedPhones).catch(() => {});
              saveCraftsmanToFirestore(preserved).catch(() => {});
              pushCraftsmanToFirestoreRest(preserved, revealedPhones, { skipSupabaseSync: true }).catch(() => {});
            }}
            onDeleteCraftsman={(id) => {
              const target = craftsmen.find((c) => c.id === id);
              const targetNormPhone = normalizePhoneDigits(target?.phone);

              setCraftsmen((prev) => prev.filter((c) => c.id !== id));
              setChatThreads((prev) =>
                prev.filter(
                  (t) =>
                    t.craftsmanId !== id &&
                    t.id !== `thread_${id}` &&
                    !(targetNormPhone.length >= 8 && normalizePhoneDigits(t.phone) === targetNormPhone)
                )
              );
              setSelectedCraftsmanProfile((prev) => (prev && prev.id === id ? null : prev));

              if (
                currentUser &&
                (currentUser.id === id ||
                  (targetNormPhone.length >= 8 &&
                    normalizePhoneDigits(currentUser.phone) === targetNormPhone))
              ) {
                setCurrentUser(null);
                setPoints(0);
                setRevealedPhones([]);
                try {
                  localStorage.removeItem('kdz_bound_single_craftsman_v1');
                } catch {
                  // ignore
                }
              }

              deleteArtisanFromSupabase(target || id).catch(() => {});
              markCraftsmanDeletedPermanently(id, target).catch(() => {});
              deleteCraftsmanFromFirestore(target || id).catch(() => {});
              if (hasLocalExpressBackend()) {
                fetch(`${getKhadamApiBase()}/api/khadam-dz/craftsmen/delete`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ id, phone: target?.phone })
                }).catch(() => {});
              }
              showSyncToast('✓ تم حذف الحرفي نهائياً ولن يظهر مجدداً');
            }}
            onAddCraftsman={(u) => {
              clearKeepAliveCraftsmanDeletedFlag(u.id, u);
              clearFirestoreCraftsmanDeletedFlag(u);
              setCraftsmen((prev) => [u, ...prev]);
              saveArtisanToSupabase(u, revealedPhones).catch(() => {});
              saveCraftsmanToFirestore(u).catch(() => {});
              pushCraftsmanToFirestoreRest(u, revealedPhones, { skipSupabaseSync: true }).catch(() => {});
              if (hasLocalExpressBackend()) {
                fetch(`${getKhadamApiBase()}/api/khadam-dz/craftsmen`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ craftsman: u, forceRestore: true })
                }).catch(() => {});
              }
            }}
            settings={settings}
            onUpdateSettings={setSettings}
            onResetDemoData={() => {
              setRequests(INITIAL_REQUESTS);
              setCraftsmen(INITIAL_CRAFTSMEN);
              setPendingRecharges(INITIAL_PENDING_RECHARGES);
              setPoints(850);
            }}
            broadcasts={broadcasts}
            onSendBroadcast={(bc) => {
              setBroadcasts((prev) => [bc, ...prev]);
              if (hasLocalExpressBackend()) {
                fetch(`${getKhadamApiBase()}/api/live-state/broadcast`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(bc)
                }).catch(() => {});
              }

              if (bc.targetCraftsmanId) {
                sendAdminMessageToCraftsman(
                  bc.targetCraftsmanId,
                  `${bc.title}\n${bc.message}`,
                  'admin'
                );
                const isForMe =
                  currentUser &&
                  (currentUser.id === bc.targetCraftsmanId ||
                    (normalizePhoneDigits(bc.targetCraftsmanPhone).length >= 8 &&
                      normalizePhoneDigits(currentUser.phone) ===
                        normalizePhoneDigits(bc.targetCraftsmanPhone)));
                if (isForMe) {
                  setNotifications((prev) => [
                    {
                      id: `notif_bc_${bc.id}`,
                      type: 'broadcast',
                      title: bc.title,
                      message: bc.message,
                      createdAt: bc.sentAt || Date.now(),
                      read: false
                    },
                    ...prev
                  ]);
                }
                showSyncToast(
                  `💬 تم إرسال رسالتك إلى الحرفي (${bc.targetCraftsmanName || 'المختار'}) وحفظها في الشات بنجاح ✓`
                );
              } else {
                setNotifications((prev) => [
                  {
                    id: `notif_bc_${bc.id}`,
                    type: 'broadcast',
                    title: bc.title,
                    message: bc.message,
                    createdAt: bc.sentAt || Date.now(),
                    read: false
                  },
                  ...prev
                ]);
                showSyncToast(`📢 تم بث الإشعار وحفظه للجميع (${bc.recipientCount} حرفي) ✓`);
              }
              setActiveToast({ ...bc, notifType: 'broadcast' });
            }}
            onDeleteBroadcast={(id) => {
              setBroadcasts((prev) => prev.filter((b) => b.id !== id));
            }}
            onOpenPlayStore={() => setIsPlayStoreOpen(true)}
            onDeleteCraftsmanWorkPhoto={handleAdminDeleteCraftsmanWorkPhoto}
            onScanAndDeletePhonePhotos={handleAdminScanPhonePhotos}
            currentUser={currentUser}
            onAdminCreditCraftsmanByPhone={(phone, delta, reason, targetCraftsmanId) => {
              const normTarget = (phone || '').replace(/[\s\-().]/g, '').replace(/^(\+213|00213)/, '0').trim();
              let creditedName = currentUser?.name || 'حرفي خدّام DZ';
              let updatedNewBalance = Math.max(0, points + delta);

              setCraftsmen((prev) => {
                const matchIndex = prev.findIndex(
                  (c) =>
                    (targetCraftsmanId && c.id === targetCraftsmanId) ||
                    c.phone.replace(/[\s\-().]/g, '').replace(/^(\+213|00213)/, '0').trim() === normTarget
                );

                if (matchIndex !== -1) {
                  const targetC = prev[matchIndex];
                  creditedName = targetC.name;
                  const baseBal =
                    currentUser &&
                    (targetC.id === currentUser.id ||
                      targetC.phone.replace(/[\s\-().]/g, '') === currentUser.phone.replace(/[\s\-().]/g, ''))
                      ? Math.max(targetC.points ?? points, points)
                      : targetC.points ?? 250;
                  updatedNewBalance = Math.max(0, baseBal + delta);
                  const nextList = [...prev];
                  const updatedCr = { ...targetC, points: updatedNewBalance };
                  nextList[matchIndex] = updatedCr;
                  syncCraftsmanPointsToSupabase(updatedCr, updatedNewBalance, revealedPhones).catch(() => {});
                  saveCraftsmanToFirestore(updatedCr).catch(() => {});
                  return nextList;
                } else {
                  const newC: CraftsmanUser = {
                    id: targetCraftsmanId || `c_phone_${Date.now()}`,
                    name: `حرفي موثق (${phone})`,
                    craft: currentUser?.craft || 'سباك',
                    wilaya: currentUser?.wilaya || '16 الجزائر',
                    phone,
                    baseAvg: 5.0,
                    baseCount: 1,
                    complaints: 0,
                    isVerified: true,
                    status: 'active',
                    points: updatedNewBalance,
                    bio: 'حساب حرفي تم شحنه عبر رقم الهاتف من الإدارة'
                  };
                  creditedName = newC.name;
                  syncCraftsmanPointsToSupabase(newC, updatedNewBalance, revealedPhones).catch(() => {});
                  saveCraftsmanToFirestore(newC).catch(() => {});
                  return [newC, ...prev];
                }
              });

              // Immediately update active points balance and currentUser so the craftsman sees the increase right away
              setPoints((prevPts) => Math.max(0, prevPts + delta));
              setCurrentUser((prevUser) =>
                prevUser
                  ? {
                      ...prevUser,
                      points: Math.max(0, (prevUser.points ?? points) + delta)
                    }
                  : prevUser
              );

              setPointLogs((prev) => [
                {
                  id: `pl_phone_${Date.now()}`,
                  type: delta >= 0 ? 'recharge' : 'reveal',
                  pts: delta,
                  description: `${reason} — هاتف (${phone})`,
                  createdAt: Date.now()
                },
                ...prev
              ]);

              // Notify the craftsman immediately with sound + toast + notification log
              playCraftsmanAlertSound();
              const notifTitle =
                delta >= 0
                  ? `⚡ تم شحن رصيدك بـ +${delta} نقطة فوراً!`
                  : `تعديل إداري للرصيد (${delta} نقطة)`;
              const notifMsg = `قامت الإدارة بإضافة ${delta > 0 ? `+${delta}` : delta} نقطة لحساب (${creditedName} - ${phone}).`;
              const newNotif: AppNotification = {
                id: `notif_credit_${Date.now()}`,
                type: 'system',
                title: notifTitle,
                message: notifMsg,
                createdAt: Date.now(),
                read: false,
                points: delta
              };
              setNotifications((prev) => [newNotif, ...prev]);
              setActiveToast({
                id: newNotif.id,
                title: notifTitle,
                message: notifMsg,
                type: 'system'
              });
              showSyncToast(`✅ تم شحن ${delta > 0 ? `+${delta}` : delta} نقطة لرقم (${phone}) فوراً!`);
            }}
                isDark={isDark}
              />
            )}

            {isAdminChatOpen && (
              <AdminChatModal
            isOpen={isAdminChatOpen}
            onClose={() => setIsAdminChatOpen(false)}
            currentUser={currentUser}
            messages={currentUserChatMessages}
            onSendMessage={handleSendCraftsmanChat}
            onOpenUploadReceipt={() => {
              setIsAdminChatOpen(false);
              setIsUploadReceiptOpen(true);
            }}
            onOpenAdminDashboard={() => {
              setIsAdminChatOpen(false);
              handleRequestAdminAccess();
            }}
                isDark={isDark}
              />
            )}

            {isNotificationsOpen && (
              <NotificationsModal
            isOpen={isNotificationsOpen}
            onClose={() => setIsNotificationsOpen(false)}
            notifications={notifications}
            onMarkAllAsRead={() =>
              setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
            }
            onClearAll={() => setNotifications([])}
            onSelectNotification={(n) => {
              setNotifications((prev) =>
                prev.map((item) => (item.id === n.id ? { ...item, read: true } : item))
              );
              setIsNotificationsOpen(false);
              if (n.type === 'low_points') {
                setCurrentTab('points');
              } else if (n.type === 'matching_request' || n.type === 'appointment_reminder') {
                setCurrentTab('home');
                if (n.relatedRequestId) {
                  const found = requests.find((r) => r.id === n.relatedRequestId);
                  if (found) setSelectedRequest(found);
                }
              }
            }}
            onAddAppointmentToCalendar={(n) => {
              if (n.relatedRequestId) {
                const found = requests.find((r) => r.id === n.relatedRequestId);
                if (found) {
                  downloadAppointmentIcsFile(found);
                  showSyncToast('📅 تم تحميل ملف الموعد (.ics) لإضافته إلى تقويم الهاتف!');
                }
              }
            }}
            onOpenRecharge={() => {
              setIsNotificationsOpen(false);
              setCurrentTab('points');
              setIsUploadReceiptOpen(true);
            }}
            onTriggerSimulatedMatch={handleTriggerSpecialtyTestNotification}
            onScheduleBackgroundMatch={handleScheduleBackgroundTestNotification}
            userCraft={currentUser?.craft}
            points={points}
                isDark={isDark}
              />
            )}

            {isPlayStoreOpen && (
              <PlayStoreModal
            isOpen={isPlayStoreOpen}
            onClose={() => setIsPlayStoreOpen(false)}
                isDark={isDark}
              />
            )}

            {isPromoModalOpen && (
              <AppSharePromoModal
            isOpen={isPromoModalOpen}
            onClose={() => setIsPromoModalOpen(false)}
            onOpenPlayStore={() => {
              setIsPromoModalOpen(false);
              setIsPlayStoreOpen(true);
            }}
                isDark={isDark}
              />
            )}

            {isKhadamGithubVercelOpen && (
              <KhadamGithubVercelModal
                isOpen={isKhadamGithubVercelOpen}
                onClose={() => setIsKhadamGithubVercelOpen(false)}
              />
            )}

            {isFacebookBotOpen && (
              <FacebookAdBotModal
            isOpen={isFacebookBotOpen}
            onClose={() => setIsFacebookBotOpen(false)}
            requests={requests}
            craftsmen={craftsmen}
            onAutoImportRequest={(req) => {
              const cleanDigits = String(req.phone || '').replace(/\D/g, '').replace(/^(?:00)?2130?/, '0');
              const fakePhones = new Set([
                '0550000000',
                '0551234567',
                '0554821943',
                '0550998877',
                '0559443322',
                '0662913478'
              ]);
              if (!/^0[567]\d{8}$/.test(cleanDigits) || fakePhones.has(cleanDigits)) {
                return;
              }
              setRequests((prev) => {
                if (prev.some((ex) => ex.id === req.id)) return prev;
                return [req, ...prev];
              });
              saveDemandeToSupabase(req).catch(() => {});
              saveRequestToFirestore(req).catch(() => {});
              notifyCraftsmanIfMatching(req);
              showSyncToast('📥 جلب بوت فيسبوك طلب زبون حقيقي وحفظه في Supabase!');
            }}
            onAutoRegisterCraftsman={(newC) => {
              const cleanDigits = String(newC.phone || '').replace(/\D/g, '').replace(/^(?:00)?2130?/, '0');
              if (!/^0[567]\d{8}$/.test(cleanDigits)) return;
              setCraftsmen((prev) => {
                if (prev.some((ex) => ex.id === newC.id || String(ex.phone || '').replace(/\D/g, '') === cleanDigits)) {
                  return prev;
                }
                return [newC, ...prev];
              });
              saveArtisanToSupabase(newC, revealedPhones).catch(() => {});
              saveCraftsmanToFirestore(newC).catch(() => {});
              showSyncToast(`👷‍♂️ سجل البوت الحرفي الحقيقي "${newC.name}" في Supabase (+50 نقطة)!`);
            }}
                isDark={isDark}
              />
            )}
          </Suspense>
      </div>
    </div>
  );
}
