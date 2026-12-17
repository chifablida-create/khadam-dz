import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  getDocFromServer,
  collection,
  onSnapshot,
  writeBatch,
  query,
  where,
  limit,
  orderBy,
  getDocs,
  deleteDoc
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { CraftsmanUser, RequestItem, PendingRecharge, RatingItem, ChatMessage } from './types';
import { parseDialogueMessages, serializeDialogueMessages } from './utils/dialogueHelper';

// Ensure query and where are always bound in module and global scope as a safety net
if (typeof globalThis !== 'undefined') {
  (globalThis as Record<string, unknown>).query = query;
  (globalThis as Record<string, unknown>).where = where;
}

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const FIRESTORE_DATABASE_ID = firebaseConfig.firestoreDatabaseId;
export const FIREBASE_CONSOLE_DATA_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/firestore/databases/${firebaseConfig.firestoreDatabaseId}/data`;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write'
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

const FIRESTORE_QUOTA_COOLDOWN_KEY = 'kdz_firestore_quota_cooldown_v1';
let firestoreQuotaCooldownUntil = 0;
let activeFirestoreUnsubs: Array<() => void> = [];

function readPersistedQuotaCooldownUntil(): number {
  let until = firestoreQuotaCooldownUntil;
  if (typeof window !== 'undefined') {
    const winVal = Number((window as any).__KDZ_FIRESTORE_QUOTA_UNTIL__ || 0);
    if (!Number.isNaN(winVal) && winVal > until) until = winVal;
    try {
      const raw = window.localStorage?.getItem(FIRESTORE_QUOTA_COOLDOWN_KEY);
      const parsed = raw ? Number(raw) : 0;
      if (!Number.isNaN(parsed) && parsed > until) until = parsed;
    } catch {
      // ignore storage errors
    }
  }
  return until;
}

firestoreQuotaCooldownUntil = readPersistedQuotaCooldownUntil();

export function isFirestoreQuotaCoolingDown(): boolean {
  const until = readPersistedQuotaCooldownUntil();
  firestoreQuotaCooldownUntil = until;
  return Date.now() < until;
}

export function activateFirestoreQuotaFailover(reason: string = 'quota_exceeded'): void {
  const until = Date.now() + 15 * 60 * 1000;
  firestoreQuotaCooldownUntil = until;
  if (typeof window !== 'undefined') {
    (window as any).__KDZ_FIRESTORE_QUOTA_UNTIL__ = until;
    try {
      window.localStorage?.setItem(FIRESTORE_QUOTA_COOLDOWN_KEY, String(until));
    } catch {
      // ignore storage errors
    }
  }
  // Stop active Firestore SDK snapshot listeners immediately so they stop retrying exhausted quota
  if (activeFirestoreUnsubs.length > 0) {
    const toStop = activeFirestoreUnsubs;
    activeFirestoreUnsubs = [];
    for (const unsub of toStop) {
      try {
        unsub();
      } catch {
        // ignore
      }
    }
  }
  console.warn('[Firestore Quota Protector] Quota limit reached; switching seamlessly to Supabase & Server:', reason);
  if (typeof window !== 'undefined') {
    try {
      window.dispatchEvent(
        new CustomEvent('khadam:firestore-quota-fallback', {
          detail: { until, reason, activeBackend: 'supabase' }
        })
      );
      if (typeof (window as any).__KDZ_FORCE_BOT_30S_SYNC__ === 'function') {
        (window as any).__KDZ_FORCE_BOT_30S_SYNC__();
      }
    } catch {
      // ignore event dispatch errors
    }
  }
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
) {
  const msg = error instanceof Error ? error.message : String(error);
  if (
    msg.includes('resource-exhausted') ||
    msg.includes('Quota exceeded') ||
    msg.includes('429') ||
    msg.includes('permission-denied') ||
    msg.includes('Missing or insufficient permissions')
  ) {
    activateFirestoreQuotaFailover(msg);
    return;
  }
  const errInfo: FirestoreErrorInfo = {
    error: msg,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email
        })) || []
    },
    operationType,
    path
  };
  console.warn('Firestore Notice: ', JSON.stringify(errInfo));
}

async function testConnection() {
  if (isFirestoreQuotaCoolingDown()) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('resource-exhausted') || msg.includes('Quota exceeded') || msg.includes('429')) {
      activateFirestoreQuotaFailover(msg);
      return;
    }
    if (msg.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
if (typeof window !== 'undefined') {
  setTimeout(() => {
    void testConnection();
  }, 4000);
}

function sanitizeDocId(rawId: string): string {
  const cleaned = String(rawId || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 120);
  return cleaned || `id_${Date.now()}`;
}

function sanitizePhoneForFirestore(rawPhone: unknown): string {
  const cleaned = String(rawPhone || '').trim().slice(0, 40);
  return cleaned.length >= 4 ? cleaned : '0550000000';
}

function sanitizeNonEmptyString(raw: unknown, fallback: string, maxLen: number): string {
  const cleaned = String(raw || '').trim().slice(0, maxLen);
  return cleaned.length >= 1 ? cleaned : fallback;
}

const DELETED_REQUESTS_STORAGE_KEY = 'kdz_deleted_requests_v1';
const DELETED_CRAFTSMEN_STORAGE_KEY = 'kdz_deleted_craftsmen_v1';
const deletedRequestsMemorySet = new Set<string>();
const deletedCraftsmenMemorySet = new Set<string>();

function normalizePhoneForBlocklist(rawPhone: unknown): string {
  let digits = String(rawPhone || '')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/\D/g, '')
    .replace(/^(?:00)?2130?/, '0');
  if (/^[567]\d{8}$/.test(digits)) {
    digits = `0${digits}`;
  }
  return digits.trim();
}

function hydrateFirestoreDeletedSets() {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const rawReqs = window.localStorage.getItem(DELETED_REQUESTS_STORAGE_KEY);
    if (rawReqs) {
      const parsed = JSON.parse(rawReqs);
      if (Array.isArray(parsed)) {
        for (const k of parsed) if (k) deletedRequestsMemorySet.add(String(k));
      }
    }
  } catch {
    // ignore
  }
  try {
    const rawCrs = window.localStorage.getItem(DELETED_CRAFTSMEN_STORAGE_KEY);
    if (rawCrs) {
      const parsed = JSON.parse(rawCrs);
      if (Array.isArray(parsed)) {
        for (const k of parsed) if (k) deletedCraftsmenMemorySet.add(String(k));
      }
    }
  } catch {
    // ignore
  }
}
hydrateFirestoreDeletedSets();

function persistFirestoreDeletedSet(key: string, setRef: Set<string>) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(Array.from(setRef).slice(-300)));
  } catch {
    // ignore
  }
}

export function clearFirestoreCraftsmanDeletedFlag(craftsmanOrId: CraftsmanUser | string): void {
  if (!craftsmanOrId) return;
  if (typeof craftsmanOrId === 'string') {
    const raw = craftsmanOrId.trim();
    if (raw) {
      deletedCraftsmenMemorySet.delete(raw);
      deletedCraftsmenMemorySet.delete(sanitizeDocId(raw));
    }
    persistFirestoreDeletedSet(DELETED_CRAFTSMEN_STORAGE_KEY, deletedCraftsmenMemorySet);
    return;
  }
  const rawId = String(craftsmanOrId.id || '').trim();
  if (rawId) {
    deletedCraftsmenMemorySet.delete(rawId);
    deletedCraftsmenMemorySet.delete(sanitizeDocId(rawId));
  }
  const norm = normalizePhoneForBlocklist(craftsmanOrId.phone);
  if (norm.length >= 8) {
    deletedCraftsmenMemorySet.delete(`phone:${norm}`);
    deletedCraftsmenMemorySet.delete(`cr_${norm}`);
  }
  persistFirestoreDeletedSet(DELETED_CRAFTSMEN_STORAGE_KEY, deletedCraftsmenMemorySet);
}

function isDeletedCraftsmanInMemory(craftsmanOrId: Partial<CraftsmanUser> | string): boolean {
  hydrateFirestoreDeletedSets();
  if (!craftsmanOrId) return false;
  if (typeof craftsmanOrId === 'string') {
    const clean = craftsmanOrId.trim();
    return Boolean(clean && (deletedCraftsmenMemorySet.has(clean) || deletedCraftsmenMemorySet.has(sanitizeDocId(clean))));
  }
  if (craftsmanOrId.status === 'archived') return true;
  const rawId = String(craftsmanOrId.id || '').trim();
  if (rawId && (deletedCraftsmenMemorySet.has(rawId) || deletedCraftsmenMemorySet.has(sanitizeDocId(rawId)))) {
    return true;
  }
  const norm = normalizePhoneForBlocklist(craftsmanOrId.phone);
  if (norm.length >= 8) {
    if (deletedCraftsmenMemorySet.has(`phone:${norm}`) || deletedCraftsmenMemorySet.has(`cr_${norm}`)) {
      return true;
    }
  }
  return false;
}

function serializeAdminMessages(msgs?: ChatMessage[]): string {
  if (!Array.isArray(msgs) || msgs.length === 0) return '';
  const compact = msgs
    .filter((m) => m && typeof m.text === 'string' && m.text.trim())
    .slice(-30)
    .map((m) => ({
      i: String(m.id || `m_${Date.now()}`).slice(0, 40),
      s: m.sender === 'admin' ? 'a' : m.sender === 'bot' ? 'b' : 'c',
      t: String(m.text).trim().slice(0, 420),
      ts: typeof m.ts === 'number' && !Number.isNaN(m.ts) ? Math.floor(m.ts) : Date.now()
    }));
  if (compact.length === 0) return '';
  let json = JSON.stringify(compact);
  while (json.length > 14800 && compact.length > 1) {
    compact.shift();
    json = JSON.stringify(compact);
  }
  return json.length <= 15000 ? json : '';
}

function parseAdminMessages(raw: unknown): ChatMessage[] {
  if (typeof raw !== 'string' || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const res: ChatMessage[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const text = String(item.t ?? item.text ?? '').trim();
      if (!text) continue;
      const senderCode = item.s ?? item.sender;
      const sender: ChatMessage['sender'] =
        senderCode === 'a' || senderCode === 'admin'
          ? 'admin'
          : senderCode === 'b' || senderCode === 'bot'
          ? 'bot'
          : 'craftsman';
      res.push({
        id: String(item.i ?? item.id ?? `m_${item.ts || Date.now()}`),
        sender,
        text,
        ts: typeof item.ts === 'number' && !Number.isNaN(item.ts) ? item.ts : Date.now()
      });
    }
    return res.sort((a, b) => a.ts - b.ts);
  } catch {
    return [];
  }
}

export async function saveCraftsmanToFirestore(craftsman: CraftsmanUser): Promise<void> {
  if (isDeletedCraftsmanInMemory(craftsman) || isFirestoreQuotaCoolingDown()) return;
  const docId = sanitizeDocId(craftsman.id);
  const path = `craftsmen/${docId}`;
  try {
    const rawAvg = typeof craftsman.baseAvg === 'number' && !Number.isNaN(craftsman.baseAvg) ? craftsman.baseAvg : 4.8;
    const adminMessagesJson = serializeAdminMessages(craftsman.adminMessages);
    await setDoc(doc(db, 'craftsmen', docId), {
      id: docId,
      name: sanitizeNonEmptyString(craftsman.name, 'حرفي', 120),
      craft: sanitizeNonEmptyString(craftsman.craft, 'سباك', 80),
      wilaya: sanitizeNonEmptyString(craftsman.wilaya, 'الجزائر', 80),
      phone: sanitizePhoneForFirestore(craftsman.phone),
      points: typeof craftsman.points === 'number' && !Number.isNaN(craftsman.points) ? Math.max(0, craftsman.points) : 100,
      baseAvg: Math.min(5, Math.max(0, rawAvg)),
      baseCount: typeof craftsman.baseCount === 'number' && !Number.isNaN(craftsman.baseCount) ? Math.max(0, craftsman.baseCount) : 12,
      complaints: typeof craftsman.complaints === 'number' && !Number.isNaN(craftsman.complaints) ? Math.max(0, craftsman.complaints) : 0,
      isVerified: Boolean(craftsman.isVerified),
      isVip: Boolean(craftsman.isVip),
      status: craftsman.status === 'suspended' ? 'suspended' : craftsman.status === 'archived' ? 'archived' : 'active',
      bio: String(craftsman.bio || '').slice(0, 300),
      experience: String(craftsman.experience || '').slice(0, 120),
      ...(typeof craftsman.portfolioUpdatedAt === 'number'
        ? { portfolioUpdatedAt: Math.floor(craftsman.portfolioUpdatedAt) }
        : {}),
      ...(Array.isArray(craftsman.workPhotos)
        ? { workPhotosCount: Math.min(3, craftsman.workPhotos.length) }
        : {}),
      ...(adminMessagesJson ? { adminMessagesJson } : {})
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCraftsmanFromFirestore(craftsmanOrId: CraftsmanUser | string): Promise<void> {
  const rawId = typeof craftsmanOrId === 'string' ? craftsmanOrId : craftsmanOrId.id;
  const docId = sanitizeDocId(rawId);
  const path = `craftsmen/${docId}`;
  deletedCraftsmenMemorySet.add(String(rawId).trim());
  deletedCraftsmenMemorySet.add(docId);
  if (typeof craftsmanOrId !== 'string') {
    const norm = normalizePhoneForBlocklist(craftsmanOrId.phone);
    if (norm.length >= 8) {
      deletedCraftsmenMemorySet.add(`phone:${norm}`);
      deletedCraftsmenMemorySet.add(`cr_${norm}`);
    }
  }
  persistFirestoreDeletedSet(DELETED_CRAFTSMEN_STORAGE_KEY, deletedCraftsmenMemorySet);

  if (isFirestoreQuotaCoolingDown()) return;
  try {
    await deleteDoc(doc(db, 'craftsmen', docId));
    return;
  } catch {
    // Fallback to archiving tombstone when delete is restricted to signed-in Google admin
  }
  try {
    await setDoc(doc(db, 'craftsmen', docId), {
      id: docId,
      name: typeof craftsmanOrId !== 'string' ? sanitizeNonEmptyString(craftsmanOrId.name, 'حساب محذوف', 120) : 'حساب محذوف',
      craft: typeof craftsmanOrId !== 'string' ? sanitizeNonEmptyString(craftsmanOrId.craft, 'بلومبي', 80) : 'بلومبي',
      wilaya: typeof craftsmanOrId !== 'string' ? sanitizeNonEmptyString(craftsmanOrId.wilaya, '16 الجزائر', 80) : '16 الجزائر',
      phone: typeof craftsmanOrId !== 'string' ? sanitizePhoneForFirestore(craftsmanOrId.phone) : '0550000000',
      points: 0,
      baseAvg: 0,
      baseCount: 0,
      complaints: 0,
      isVerified: false,
      isVip: false,
      status: 'archived',
      bio: 'حساب محذوف ومؤرشف',
      experience: '0'
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCraftsmanPortfolioSlotToFirestore(params: {
  craftsmanId: string;
  slotIndex: 1 | 2 | 3;
  mediaUrl?: string;
  caption?: string;
  createdAt?: number;
  isClearedByOwner?: boolean;
}): Promise<void> {
  if (isFirestoreQuotaCoolingDown()) return;
  const craftsmanDocId = sanitizeDocId(params.craftsmanId);
  const slotNum = Math.min(3, Math.max(1, Math.round(Number(params.slotIndex) || 1)));
  const slotId = `slot_${slotNum}`;
  const path = `craftsmen/${craftsmanDocId}/portfolio/${slotId}`;
  try {
    const now = Date.now();
    await setDoc(doc(db, 'craftsmen', craftsmanDocId, 'portfolio', slotId), {
      id: slotId,
      craftsmanId: craftsmanDocId,
      slotIndex: slotNum,
      mediaUrl: String(params.mediaUrl || '').trim().slice(0, 500),
      caption: String(params.caption || '').trim().slice(0, 240),
      isClearedByOwner: Boolean(params.isClearedByOwner),
      createdAt: typeof params.createdAt === 'number' && params.createdAt > 0 ? Math.floor(params.createdAt) : now,
      updatedAt: now
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function isDeletedInMemory(id: string, title?: string, wilaya?: string, craft?: string): boolean {
  hydrateFirestoreDeletedSets();
  if (deletedRequestsMemorySet.has(String(id).trim())) return true;
  if (title) {
    if (String(title).trim() === 'طلب منتهي ومؤرشف' || String(title).includes('محذوف')) return true;
    const sig = `${String(title).trim()}|${String(wilaya || '').trim()}|${String(craft || '').trim()}`;
    if (deletedRequestsMemorySet.has(sig)) return true;
  }
  return false;
}

export async function deleteRequestFromFirestore(reqOrId: RequestItem | string): Promise<void> {
  const rawId = typeof reqOrId === 'string' ? reqOrId : reqOrId.id;
  const docId = sanitizeDocId(rawId);
  const path = `requests/${docId}`;
  deletedRequestsMemorySet.add(String(rawId).trim());
  deletedRequestsMemorySet.add(docId);
  if (typeof reqOrId !== 'string' && reqOrId.title) {
    deletedRequestsMemorySet.add(
      `${String(reqOrId.title).trim()}|${String(reqOrId.wilaya || '').trim()}|${String(reqOrId.craft || '').trim()}`
    );
  }
  persistFirestoreDeletedSet(DELETED_REQUESTS_STORAGE_KEY, deletedRequestsMemorySet);
  if (isFirestoreQuotaCoolingDown()) return;
  try {
    await deleteDoc(doc(db, 'requests', docId));
    return;
  } catch {
    // Fallback to archived tombstone if delete permission requires Google OAuth admin
  }
  try {
    await setDoc(doc(db, 'requests', docId), {
      id: docId,
      title: 'طلب منتهي ومؤرشف',
      desc: 'تم توليد وتوثيق هذا الطلب تلقائياً',
      craft: typeof reqOrId !== 'string' ? sanitizeNonEmptyString(reqOrId.craft, 'بلومبي', 80) : 'بلومبي',
      wilaya: typeof reqOrId !== 'string' ? sanitizeNonEmptyString(reqOrId.wilaya, '16 الجزائر', 80) : '16 الجزائر',
      phone: '0550000000',
      priority: false,
      status: 'completed',
      createdAt: 1000,
      isCustomerOwn: false
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

const SEED_CRAFTSMAN_CARD_IDS = new Set([
  'req_cr_cp1',
  'req_cr_cp2',
  'req_cr_cp3',
  'req_cr_cp4',
  'req_cr_cp5',
  'req_cr_cp6'
]);

function isMaskedPhoneValue(rawPhone: unknown): boolean {
  const s = String(rawPhone || '').trim();
  if (!s) return true;
  if (s.includes('•') || s.includes('*') || s.includes('مقفل')) return true;
  const digits = s.replace(/\D/g, '');
  return digits.length < 8;
}

export async function saveRequestToFirestore(req: RequestItem): Promise<void> {
  if (isFirestoreQuotaCoolingDown()) return;
  const docId = sanitizeDocId(req.id);
  const titleStr = String(req.title || '');
  const descStr = String(req.desc || '');
  if (
    SEED_CRAFTSMAN_CARD_IDS.has(docId) ||
    titleStr.includes('حرفي معتمد متاح') ||
    descStr.includes('متوفر حالياً لتنفيذ أشغال') ||
    isDeletedInMemory(docId, req.title, req.wilaya, req.craft)
  ) {
    return;
  }
  const path = `requests/${docId}`;
  try {
    const basePayload: Record<string, unknown> = {
      id: docId,
      title: sanitizeNonEmptyString(req.title, 'طلب خدمة', 200),
      desc: String(req.desc || '').slice(0, 600),
      craft: sanitizeNonEmptyString(req.craft, 'سباك', 80),
      wilaya: sanitizeNonEmptyString(req.wilaya, 'الجزائر', 80),
      priority: Boolean(req.priority),
      status: req.status === 'in_progress' || req.status === 'completed' ? req.status : 'open',
      createdAt: typeof req.createdAt === 'number' && req.createdAt > 0 ? req.createdAt : Date.now(),
      isCustomerOwn: Boolean(req.isCustomerOwn),
      revealedByCraftsmanName: String(req.revealedByCraftsmanName || '').trim().slice(0, 120),
      agreedByCraftsmanName: String(req.agreedByCraftsmanName || '').trim().slice(0, 120),
      isAgreed: Boolean(req.isAgreed),
      agreementTimeNote: String(req.agreementTimeNote || '').trim().slice(0, 200),
      agreementScheduledAt:
        typeof req.agreementScheduledAt === 'number' && !Number.isNaN(req.agreementScheduledAt)
          ? Math.floor(req.agreementScheduledAt)
          : 0,
      agreementReminderMinutes:
        typeof req.agreementReminderMinutes === 'number' && !Number.isNaN(req.agreementReminderMinutes)
          ? Math.floor(req.agreementReminderMinutes)
          : 30,
      cancellationReason: String(req.cancellationReason || '').trim().slice(0, 200),
      customerRatingStars:
        typeof req.customerRatingStars === 'number' && !Number.isNaN(req.customerRatingStars)
          ? Math.min(5, Math.max(0, Math.round(req.customerRatingStars)))
          : 0,
      customerRatingComment: String(req.customerRatingComment || '').trim().slice(0, 300),
      customerRatedAt:
        typeof req.customerRatedAt === 'number' && !Number.isNaN(req.customerRatedAt)
          ? Math.floor(req.customerRatedAt)
          : 0,
      dialogueJson: serializeDialogueMessages(req.dialogueMessages),
      ...(typeof req.photoMediaUrl === 'string' && req.photoMediaUrl.trim()
        ? { photoMediaUrl: String(req.photoMediaUrl).trim().slice(0, 500) }
        : {})
    };
    const vaultPhone =
      typeof window !== 'undefined' && typeof (window as any).__KDZ_GET_REAL_PHONE__ === 'function'
        ? (window as any).__KDZ_GET_REAL_PHONE__(req.id)
        : '';
    const resolvedPhone = !isMaskedPhoneValue(req.phone)
      ? req.phone
      : !isMaskedPhoneValue(vaultPhone)
      ? vaultPhone
      : '';
    if (resolvedPhone) {
      basePayload.phone = sanitizePhoneForFirestore(resolvedPhone);
      await setDoc(doc(db, 'requests', docId), basePayload);
    } else {
      basePayload.phone = '0550000000';
      await setDoc(doc(db, 'requests', docId), basePayload, { merge: true });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveRatingToFirestore(rating: RatingItem): Promise<void> {
  if (isFirestoreQuotaCoolingDown()) return;
  const docId = sanitizeDocId(rating.id);
  const path = `ratings/${docId}`;
  try {
    const starsVal =
      typeof rating.stars === 'number' && !Number.isNaN(rating.stars)
        ? Math.min(5, Math.max(1, Math.round(rating.stars)))
        : 5;
    await setDoc(doc(db, 'ratings', docId), {
      id: docId,
      requestId: sanitizeDocId(rating.requestId || `req_${docId}`),
      craftsmanId: String(rating.craftsmanId || '').trim().slice(0, 128),
      craftsmanName: sanitizeNonEmptyString(rating.craftsmanName, `حرفي ${rating.craft || 'عام'}`, 120),
      craft: sanitizeNonEmptyString(rating.craft, 'سباك', 80),
      wilaya: String(rating.wilaya || '16 الجزائر').trim().slice(0, 80),
      stars: starsVal,
      comment: sanitizeNonEmptyString(rating.comment, 'عمل متقن واحترافي', 300),
      customerPhone: String(rating.customerPhone || '').trim().slice(0, 40),
      customerName: String(rating.customerName || 'زبون خدّام DZ').trim().slice(0, 120),
      requestTitle: String(rating.requestTitle || '').trim().slice(0, 200),
      createdAt: typeof rating.createdAt === 'number' && rating.createdAt > 0 ? rating.createdAt : Date.now()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveRechargeToFirestore(rec: PendingRecharge): Promise<void> {
  if (isFirestoreQuotaCoolingDown()) return;
  const docId = sanitizeDocId(rec.id);
  const path = `recharges/${docId}`;
  try {
    await setDoc(doc(db, 'recharges', docId), {
      id: docId,
      user: sanitizeNonEmptyString(rec.user, 'حرفي', 120),
      phone: sanitizePhoneForFirestore(rec.phone),
      amount: typeof rec.amount === 'number' && !Number.isNaN(rec.amount) ? Math.max(0, rec.amount) : 0,
      pts: typeof rec.pts === 'number' && !Number.isNaN(rec.pts) ? Math.max(0, rec.pts) : 0,
      receiptName: String(rec.receiptName || 'receipt.jpg').slice(0, 160),
      status: rec.status === 'approved' || rec.status === 'rejected' ? rec.status : 'pending',
      createdAt: typeof rec.createdAt === 'number' && rec.createdAt > 0 ? rec.createdAt : Date.now(),
      autoApproved: Boolean(rec.autoApproved)
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncAllKhadamDataToFirestore(params: {
  craftsmen: CraftsmanUser[];
  requests: RequestItem[];
  pendingRecharges: PendingRecharge[];
}): Promise<{ craftsmenCount: number; requestsCount: number; rechargesCount: number }> {
  if (isFirestoreQuotaCoolingDown()) {
    return { craftsmenCount: 0, requestsCount: 0, rechargesCount: 0 };
  }
  const batch = writeBatch(db);
  let craftsmenCount = 0;
  let requestsCount = 0;
  let rechargesCount = 0;

  for (const c of params.craftsmen.slice(0, 150)) {
    if (isDeletedCraftsmanInMemory(c)) continue;
    const docId = sanitizeDocId(c.id);
    const rawAvg = typeof c.baseAvg === 'number' && !Number.isNaN(c.baseAvg) ? c.baseAvg : 4.8;
    const adminMessagesJson = serializeAdminMessages(c.adminMessages);
    batch.set(doc(db, 'craftsmen', docId), {
      id: docId,
      name: sanitizeNonEmptyString(c.name, 'حرفي', 120),
      craft: sanitizeNonEmptyString(c.craft, 'سباك', 80),
      wilaya: sanitizeNonEmptyString(c.wilaya, 'الجزائر', 80),
      phone: sanitizePhoneForFirestore(c.phone),
      points: typeof c.points === 'number' && !Number.isNaN(c.points) ? Math.max(0, c.points) : 100,
      baseAvg: Math.min(5, Math.max(0, rawAvg)),
      baseCount: typeof c.baseCount === 'number' && !Number.isNaN(c.baseCount) ? Math.max(0, c.baseCount) : 12,
      complaints: typeof c.complaints === 'number' && !Number.isNaN(c.complaints) ? Math.max(0, c.complaints) : 0,
      isVerified: Boolean(c.isVerified),
      isVip: Boolean(c.isVip),
      status: c.status === 'suspended' ? 'suspended' : 'active',
      bio: String(c.bio || '').slice(0, 300),
      experience: String(c.experience || '').slice(0, 120),
      ...(typeof c.portfolioUpdatedAt === 'number'
        ? { portfolioUpdatedAt: Math.floor(c.portfolioUpdatedAt) }
        : {}),
      ...(Array.isArray(c.workPhotos)
        ? { workPhotosCount: Math.min(3, c.workPhotos.length) }
        : {}),
      ...(adminMessagesJson ? { adminMessagesJson } : {})
    });
    craftsmenCount += 1;
  }

  const seenTitles = new Set<string>();
  for (const r of params.requests.slice(0, 150)) {
    const docId = sanitizeDocId(r.id);
    const titleStr = String(r.title || '');
    const descStr = String(r.desc || '');
    if (
      SEED_CRAFTSMAN_CARD_IDS.has(docId) ||
      docId.startsWith('req_bot_') ||
      docId.startsWith('r_bot_') ||
      docId.startsWith('r_match_') ||
      docId.startsWith('r_bg_') ||
      docId.startsWith('r_sim_') ||
      titleStr.includes('حرفي معتمد متاح') ||
      descStr.includes('متوفر حالياً لتنفيذ أشغال') ||
      titleStr.includes('موثق بالبوت') ||
      isDeletedInMemory(docId, r.title, r.wilaya, r.craft)
    ) {
      continue;
    }
    const dedupeKey = `${String(r.title || '').trim()}|${String(r.wilaya || '').trim()}|${String(r.craft || '').trim()}`;
    if (seenTitles.has(dedupeKey)) {
      continue;
    }
    seenTitles.add(dedupeKey);
    const reqPayload: Record<string, unknown> = {
      id: docId,
      title: sanitizeNonEmptyString(r.title, 'طلب خدمة', 200),
      desc: String(r.desc || '').slice(0, 600),
      craft: sanitizeNonEmptyString(r.craft, 'سباك', 80),
      wilaya: sanitizeNonEmptyString(r.wilaya, 'الجزائر', 80),
      priority: Boolean(r.priority),
      status: r.status === 'in_progress' || r.status === 'completed' ? r.status : 'open',
      createdAt: typeof r.createdAt === 'number' && r.createdAt > 0 ? r.createdAt : Date.now(),
      isCustomerOwn: Boolean(r.isCustomerOwn),
      revealedByCraftsmanName: String(r.revealedByCraftsmanName || '').trim().slice(0, 120),
      agreedByCraftsmanName: String(r.agreedByCraftsmanName || '').trim().slice(0, 120),
      isAgreed: Boolean(r.isAgreed),
      agreementTimeNote: String(r.agreementTimeNote || '').trim().slice(0, 200),
      agreementScheduledAt:
        typeof r.agreementScheduledAt === 'number' && !Number.isNaN(r.agreementScheduledAt)
          ? Math.floor(r.agreementScheduledAt)
          : 0,
      agreementReminderMinutes:
        typeof r.agreementReminderMinutes === 'number' && !Number.isNaN(r.agreementReminderMinutes)
          ? Math.floor(r.agreementReminderMinutes)
          : 30,
      cancellationReason: String(r.cancellationReason || '').trim().slice(0, 200),
      customerRatingStars:
        typeof r.customerRatingStars === 'number' && !Number.isNaN(r.customerRatingStars)
          ? Math.min(5, Math.max(0, Math.round(r.customerRatingStars)))
          : 0,
      customerRatingComment: String(r.customerRatingComment || '').trim().slice(0, 300),
      customerRatedAt:
        typeof r.customerRatedAt === 'number' && !Number.isNaN(r.customerRatedAt)
          ? Math.floor(r.customerRatedAt)
          : 0,
      dialogueJson: serializeDialogueMessages(r.dialogueMessages),
      ...(typeof r.photoMediaUrl === 'string' && r.photoMediaUrl.trim()
        ? { photoMediaUrl: String(r.photoMediaUrl).trim().slice(0, 500) }
        : {})
    };
    const vaultPhone =
      typeof window !== 'undefined' && typeof (window as any).__KDZ_GET_REAL_PHONE__ === 'function'
        ? (window as any).__KDZ_GET_REAL_PHONE__(r.id)
        : '';
    const resolvedPhone = !isMaskedPhoneValue(r.phone)
      ? r.phone
      : !isMaskedPhoneValue(vaultPhone)
      ? vaultPhone
      : '';
    if (resolvedPhone) {
      reqPayload.phone = sanitizePhoneForFirestore(resolvedPhone);
      batch.set(doc(db, 'requests', docId), reqPayload);
    } else {
      reqPayload.phone = '0550000000';
      batch.set(doc(db, 'requests', docId), reqPayload, { merge: true });
    }
    requestsCount += 1;
  }

  for (const p of params.pendingRecharges.slice(0, 100)) {
    const docId = sanitizeDocId(p.id);
    batch.set(doc(db, 'recharges', docId), {
      id: docId,
      user: sanitizeNonEmptyString(p.user, 'حرفي', 120),
      phone: sanitizePhoneForFirestore(p.phone),
      amount: typeof p.amount === 'number' && !Number.isNaN(p.amount) ? Math.max(0, p.amount) : 0,
      pts: typeof p.pts === 'number' && !Number.isNaN(p.pts) ? Math.max(0, p.pts) : 0,
      receiptName: String(p.receiptName || 'receipt.jpg').slice(0, 160),
      status: p.status === 'approved' || p.status === 'rejected' ? p.status : 'pending',
      createdAt: typeof p.createdAt === 'number' && p.createdAt > 0 ? p.createdAt : Date.now(),
      autoApproved: Boolean(p.autoApproved)
    });
    rechargesCount += 1;
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch_sync');
  }

  return { craftsmenCount, requestsCount, rechargesCount };
}

export function subscribeToKhadamFirestore(callbacks: {
  onCraftsmenSnapshot?: (craftsmen: CraftsmanUser[]) => void;
  onRequestsSnapshot?: (requests: RequestItem[]) => void;
  onRechargesSnapshot?: (recharges: PendingRecharge[]) => void;
  onRatingsSnapshot?: (ratings: RatingItem[]) => void;
}): () => void {
  if (isFirestoreQuotaCoolingDown()) {
    return () => {};
  }
  try {
    const unsubCraftsmen = onSnapshot(
      query(collection(db, 'craftsmen'), where('status', 'in', ['active', 'suspended']), limit(100)),
      (snap) => {
        if (snap.empty) return;
        const list: CraftsmanUser[] = [];
        for (const d of snap.docs) {
          const data = d.data();
          const id = String(data.id || d.id);
          const phone = String(data.phone || '0550000000');
          const status = data.status === 'suspended' ? 'suspended' : data.status === 'archived' ? 'archived' : 'active';
          if (isDeletedCraftsmanInMemory({ id, phone, status })) continue;
          const adminMessages = parseAdminMessages(data.adminMessagesJson);
          list.push({
            id,
            name: String(data.name || 'حرفي'),
            craft: String(data.craft || 'سباك'),
            wilaya: String(data.wilaya || 'الجزائر'),
            phone,
            points: typeof data.points === 'number' ? data.points : 100,
            baseAvg: typeof data.baseAvg === 'number' ? data.baseAvg : 4.8,
            baseCount: typeof data.baseCount === 'number' ? data.baseCount : 12,
            complaints: typeof data.complaints === 'number' ? data.complaints : 0,
            isVerified: Boolean(data.isVerified),
            isVip: Boolean(data.isVip),
            status,
            bio: String(data.bio || ''),
            experience: String(data.experience || ''),
            ...(adminMessages.length > 0 ? { adminMessages } : {})
          });
        }
        callbacks.onCraftsmenSnapshot?.(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'craftsmen');
        } catch {
          // Logged by handleFirestoreError
        }
      }
    );

    const unsubRequests = onSnapshot(
      query(collection(db, 'requests'), where('status', 'in', ['open', 'in_progress', 'completed']), limit(100)),
      (snap) => {
        if (snap.empty) return;
        const seenTitles = new Set<string>();
        const list: RequestItem[] = [];
        for (const d of snap.docs) {
          const data = d.data();
          const id = String(data.id || d.id);
          const title = String(data.title || 'طلب خدمة');
          const desc = String(data.desc || '');
          const craft = String(data.craft || 'سباك');
          const wilaya = String(data.wilaya || 'الجزائر');
          if (
            SEED_CRAFTSMAN_CARD_IDS.has(id) ||
            id.startsWith('req_bot_') ||
            id.startsWith('r_bot_') ||
            id.startsWith('r_match_') ||
            id.startsWith('r_bg_') ||
            id.startsWith('r_sim_') ||
            title.includes('حرفي معتمد متاح') ||
            desc.includes('متوفر حالياً لتنفيذ أشغال') ||
            title.includes('موثق بالبوت') ||
            isDeletedInMemory(id, title, wilaya, craft)
          ) {
            continue;
          }
          const dedupeKey = `${title.trim()}|${wilaya.trim()}|${craft.trim()}`;
          if (seenTitles.has(dedupeKey)) {
            continue;
          }
          seenTitles.add(dedupeKey);
          list.push({
            id,
            title,
            desc: String(data.desc || ''),
            craft,
            wilaya,
            phone: String(data.phone || '0550000000'),
            priority: Boolean(data.priority),
            status:
              data.status === 'in_progress' || data.status === 'completed'
                ? data.status
                : 'open',
            createdAt: typeof data.createdAt === 'number' ? data.createdAt : Date.now(),
            isCustomerOwn: Boolean(data.isCustomerOwn),
            revealedByCraftsmanName: String(data.revealedByCraftsmanName || '').trim(),
            agreedByCraftsmanName: String(data.agreedByCraftsmanName || '').trim(),
            isAgreed: Boolean(data.isAgreed),
            agreementTimeNote: String(data.agreementTimeNote || '').trim(),
            agreementScheduledAt:
              typeof data.agreementScheduledAt === 'number' ? data.agreementScheduledAt : 0,
            agreementReminderMinutes:
              typeof data.agreementReminderMinutes === 'number' ? data.agreementReminderMinutes : 30,
            cancellationReason: String(data.cancellationReason || '').trim(),
            customerRatingStars:
              typeof data.customerRatingStars === 'number' ? data.customerRatingStars : 0,
            customerRatingComment: String(data.customerRatingComment || '').trim(),
            customerRatedAt: typeof data.customerRatedAt === 'number' ? data.customerRatedAt : 0,
            dialogueMessages: parseDialogueMessages(data.dialogueJson),
            ...(typeof data.photoMediaUrl === 'string' && data.photoMediaUrl.trim()
              ? { photoMediaUrl: String(data.photoMediaUrl).trim() }
              : {})
          });
        }
        callbacks.onRequestsSnapshot?.(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'requests');
        } catch {
          // Logged by handleFirestoreError
        }
      }
    );

    const unsubRecharges = onSnapshot(
      query(collection(db, 'recharges'), where('status', 'in', ['pending', 'approved', 'rejected']), limit(100)),
      (snap) => {
        if (snap.empty) return;
        const list: PendingRecharge[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id || d.id),
            user: String(data.user || 'حرفي'),
            phone: String(data.phone || '0550000000'),
            amount: typeof data.amount === 'number' ? data.amount : 500,
            pts: typeof data.pts === 'number' ? data.pts : 100,
            receiptName: String(data.receiptName || 'receipt.jpg'),
            status:
              data.status === 'approved' || data.status === 'rejected'
                ? data.status
                : 'pending',
            createdAt: typeof data.createdAt === 'number' ? data.createdAt : Date.now(),
            autoApproved: Boolean(data.autoApproved)
          };
        });
        callbacks.onRechargesSnapshot?.(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'recharges');
        } catch {
          // Logged by handleFirestoreError
        }
      }
    );

    const unsubRatings = onSnapshot(
      query(collection(db, 'ratings'), where('stars', '>=', 1), limit(100)),
      (snap) => {
        if (snap.empty) return;
        const list: RatingItem[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id || d.id),
            requestId: String(data.requestId || ''),
            craftsmanId: String(data.craftsmanId || ''),
            craftsmanName: String(data.craftsmanName || 'حرفي معتمد'),
            craft: String(data.craft || 'سباك'),
            wilaya: String(data.wilaya || '16 الجزائر'),
            stars: typeof data.stars === 'number' ? data.stars : 5,
            comment: String(data.comment || ''),
            customerPhone: String(data.customerPhone || ''),
            customerName: String(data.customerName || 'زبون خدّام DZ'),
            requestTitle: String(data.requestTitle || ''),
            createdAt: typeof data.createdAt === 'number' ? data.createdAt : Date.now()
          };
        });
        callbacks.onRatingsSnapshot?.(list.sort((a, b) => b.createdAt - a.createdAt));
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'ratings');
        } catch {
          // Logged by handleFirestoreError
        }
      }
    );

    const cleanup = () => {
      activeFirestoreUnsubs = activeFirestoreUnsubs.filter(
        (fn) => fn !== unsubCraftsmen && fn !== unsubRequests && fn !== unsubRecharges && fn !== unsubRatings
      );
      try { unsubCraftsmen(); } catch { /* ignore */ }
      try { unsubRequests(); } catch { /* ignore */ }
      try { unsubRecharges(); } catch { /* ignore */ }
      try { unsubRatings(); } catch { /* ignore */ }
    };
    activeFirestoreUnsubs.push(unsubCraftsmen, unsubRequests, unsubRecharges, unsubRatings);
    return cleanup;
  } catch (err) {
    console.warn('Firestore subscription skipped:', err);
    return () => {};
  }
}
