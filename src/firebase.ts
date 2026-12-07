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
import { CraftsmanUser, RequestItem, PendingRecharge, RatingItem } from './types';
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

let firestoreQuotaCooldownUntil = 0;

export function isFirestoreQuotaCoolingDown(): boolean {
  return Date.now() < firestoreQuotaCooldownUntil;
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
    msg.includes('429')
  ) {
    firestoreQuotaCooldownUntil = Date.now() + 10 * 60 * 1000;
    console.warn('[Firestore Quota Protector] Quota limit reached; routing sync via Supabase & Server.');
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
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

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

export async function saveCraftsmanToFirestore(craftsman: CraftsmanUser): Promise<void> {
  const docId = sanitizeDocId(craftsman.id);
  const path = `craftsmen/${docId}`;
  try {
    const rawAvg = typeof craftsman.baseAvg === 'number' && !Number.isNaN(craftsman.baseAvg) ? craftsman.baseAvg : 4.8;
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
      status: craftsman.status === 'suspended' ? 'suspended' : 'active',
      bio: String(craftsman.bio || '').slice(0, 300),
      experience: String(craftsman.experience || '').slice(0, 120),
      ...(typeof craftsman.portfolioUpdatedAt === 'number'
        ? { portfolioUpdatedAt: Math.floor(craftsman.portfolioUpdatedAt) }
        : {}),
      ...(Array.isArray(craftsman.workPhotos)
        ? { workPhotosCount: Math.min(3, craftsman.workPhotos.length) }
        : {})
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

const deletedRequestsMemorySet = new Set<string>();

function isDeletedInMemory(id: string, title?: string, wilaya?: string, craft?: string): boolean {
  if (deletedRequestsMemorySet.has(String(id).trim())) return true;
  if (title) {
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
  if (isFirestoreQuotaCoolingDown()) return;
  try {
    await setDoc(doc(db, 'requests', docId), {
      id: docId,
      title: 'موثق بالبوت - محذوف',
      desc: 'تم توليد وتوثيق هذا الطلب تلقائياً',
      craft: typeof reqOrId !== 'string' ? sanitizeNonEmptyString(reqOrId.craft, 'سباك', 80) : 'سباك',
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
    if (!isMaskedPhoneValue(req.phone)) {
      basePayload.phone = sanitizePhoneForFirestore(req.phone);
      await setDoc(doc(db, 'requests', docId), basePayload);
    } else {
      await setDoc(doc(db, 'requests', docId), basePayload, { merge: true });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveRatingToFirestore(rating: RatingItem): Promise<void> {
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
  const batch = writeBatch(db);
  let craftsmenCount = 0;
  let requestsCount = 0;
  let rechargesCount = 0;

  for (const c of params.craftsmen.slice(0, 150)) {
    const docId = sanitizeDocId(c.id);
    const rawAvg = typeof c.baseAvg === 'number' && !Number.isNaN(c.baseAvg) ? c.baseAvg : 4.8;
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
        : {})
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
    if (!isMaskedPhoneValue(r.phone)) {
      reqPayload.phone = sanitizePhoneForFirestore(r.phone);
      batch.set(doc(db, 'requests', docId), reqPayload);
    } else {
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
  try {
    const unsubCraftsmen = onSnapshot(
      query(collection(db, 'craftsmen'), where('status', 'in', ['active', 'suspended'])),
      (snap) => {
        if (snap.empty) return;
        const list: CraftsmanUser[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id || d.id),
            name: String(data.name || 'حرفي'),
            craft: String(data.craft || 'سباك'),
            wilaya: String(data.wilaya || 'الجزائر'),
            phone: String(data.phone || '0550000000'),
            points: typeof data.points === 'number' ? data.points : 100,
            baseAvg: typeof data.baseAvg === 'number' ? data.baseAvg : 4.8,
            baseCount: typeof data.baseCount === 'number' ? data.baseCount : 12,
            complaints: typeof data.complaints === 'number' ? data.complaints : 0,
            isVerified: Boolean(data.isVerified),
            isVip: Boolean(data.isVip),
            status: data.status === 'suspended' ? 'suspended' : 'active',
            bio: String(data.bio || ''),
            experience: String(data.experience || '')
          };
        });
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
      query(collection(db, 'requests'), where('status', 'in', ['open', 'in_progress', 'completed'])),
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
      query(collection(db, 'recharges'), where('status', 'in', ['pending', 'approved', 'rejected'])),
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
      query(collection(db, 'ratings'), where('stars', '>=', 1)),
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

    return () => {
      unsubCraftsmen();
      unsubRequests();
      unsubRecharges();
      unsubRatings();
    };
  } catch (err) {
    console.warn('Firestore subscription skipped:', err);
    return () => {};
  }
}
