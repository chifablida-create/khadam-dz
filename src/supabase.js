import { createClient } from '@supabase/supabase-js';

const metaEnv = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
const procEnv = typeof process !== 'undefined' && process.env ? process.env : {};

const supabaseUrl =
  metaEnv.VITE_SUPABASE_URL ||
  procEnv.VITE_SUPABASE_URL ||
  metaEnv.NEXT_PUBLIC_SUPABASE_URL ||
  procEnv.NEXT_PUBLIC_SUPABASE_URL ||
  'https://rtohqtpkkhmmshcthnbl.supabase.co';

const supabaseAnonKey =
  metaEnv.VITE_SUPABASE_ANON_KEY ||
  procEnv.VITE_SUPABASE_ANON_KEY ||
  metaEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  procEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'sb_publishable_VV1FgtQ3zMxMYKT5YqQ5rw_eVci_ddV';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false
  }
});

const KDZ_META_MARKER = '\n<!--kdz:';
const KDZ_META_END = '-->';

import { INITIAL_REQUESTS, INITIAL_CRAFTSMEN } from './data/constants';

// Fixed historical timestamps for static seed requests so they never override newer live requests
const SEED_REQUEST_TIMESTAMPS = new Map();
if (Array.isArray(INITIAL_REQUESTS)) {
  for (const r of INITIAL_REQUESTS) {
    if (r && r.id && typeof r.createdAt === 'number') {
      SEED_REQUEST_TIMESTAMPS.set(String(r.id), Number(r.createdAt));
    }
  }
}

export function sortRequestsNewestFirst(list) {
  if (!Array.isArray(list)) return [];
  return [...list].sort((a, b) => Number(b?.createdAt || 0) - Number(a?.createdAt || 0));
}

// In-memory 24/24 Guardian Bot store keyed strictly by id (Zero localStorage usage)
const guardianDemandesById = new Map();
const guardianArtisansById = new Map();
const guardianPointsById = new Map();
const pendingOutboundDemandes = new Map();
const pendingOutboundArtisans = new Map();
const pendingOutboundPoints = new Map();

const PENDING_OUTBOUND_DEMANDES_STORAGE_KEY = 'kdz_pending_outbound_demandes_v1';
const PENDING_OUTBOUND_ARTISANS_STORAGE_KEY = 'kdz_pending_outbound_artisans_v1';
const PENDING_OUTBOUND_POINTS_STORAGE_KEY = 'kdz_pending_outbound_points_v1';
const DELETED_REQUESTS_STORAGE_KEY = 'kdz_deleted_requests_v1';
const DELETED_CRAFTSMEN_STORAGE_KEY = 'kdz_deleted_craftsmen_v1';

const deletedRequestsSet = new Set();
const deletedCraftsmenSet = new Set();

function hydrateDeletedSets() {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const rawReqs = window.localStorage.getItem(DELETED_REQUESTS_STORAGE_KEY);
    if (rawReqs) {
      const parsed = JSON.parse(rawReqs);
      if (Array.isArray(parsed)) {
        for (const k of parsed) if (k) deletedRequestsSet.add(String(k));
      }
    }
  } catch {
    // ignore parse errors
  }
  try {
    const rawCrs = window.localStorage.getItem(DELETED_CRAFTSMEN_STORAGE_KEY);
    if (rawCrs) {
      const parsed = JSON.parse(rawCrs);
      if (Array.isArray(parsed)) {
        for (const k of parsed) if (k) deletedCraftsmenSet.add(String(k));
      }
    }
  } catch {
    // ignore parse errors
  }
}
hydrateDeletedSets();

function persistDeletedRequestsSet() {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(
      DELETED_REQUESTS_STORAGE_KEY,
      JSON.stringify(Array.from(deletedRequestsSet).slice(-300))
    );
  } catch {
    // ignore storage errors
  }
}

function persistDeletedCraftsmenSet() {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(
      DELETED_CRAFTSMEN_STORAGE_KEY,
      JSON.stringify(Array.from(deletedCraftsmenSet).slice(-300))
    );
  } catch {
    // ignore storage errors
  }
}

export function isRequestDeleted(reqOrId) {
  hydrateDeletedSets();
  if (!reqOrId) return false;
  if (typeof reqOrId === 'string') {
    return deletedRequestsSet.has(reqOrId.trim());
  }
  const idStr = String(reqOrId.id || '').trim();
  if (idStr && deletedRequestsSet.has(idStr)) return true;
  const titleStr = String(reqOrId.title || '').trim();
  const wilayaStr = String(reqOrId.wilaya || '').trim();
  const craftStr = String(reqOrId.craft || '').trim();
  if (titleStr) {
    if (titleStr === 'طلب منتهي ومؤرشف' || titleStr.includes('محذوف')) return true;
    const sig = `${titleStr}|${wilayaStr}|${craftStr}`;
    if (deletedRequestsSet.has(sig)) return true;
  }
  if (String(reqOrId.status || '') === 'craftsman_ad_hidden') return true;
  return false;
}

export function isCraftsmanDeleted(craftsmanOrId) {
  hydrateDeletedSets();
  if (!craftsmanOrId) return false;
  if (typeof craftsmanOrId === 'string') {
    const cleanId = craftsmanOrId.trim();
    return Boolean(cleanId && deletedCraftsmenSet.has(cleanId));
  }
  const idStr = String(craftsmanOrId.id || '').trim();
  if (idStr && deletedCraftsmenSet.has(idStr)) return true;
  if (String(craftsmanOrId.status || '') === 'archived') return true;
  const normPhone = normalizeDzCraftsmanPhone(craftsmanOrId.phone || '');
  if (normPhone.length >= 8) {
    if (deletedCraftsmenSet.has(`phone:${normPhone}`) || deletedCraftsmenSet.has(`cr_${normPhone}`)) {
      return true;
    }
  }
  return false;
}

export function clearCraftsmanDeletedFlag(craftsmanOrId) {
  hydrateDeletedSets();
  if (!craftsmanOrId) return;
  if (typeof craftsmanOrId === 'string') {
    const cleanId = craftsmanOrId.trim();
    if (cleanId) deletedCraftsmenSet.delete(cleanId);
    persistDeletedCraftsmenSet();
    return;
  }
  const idStr = String(craftsmanOrId.id || '').trim();
  if (idStr) deletedCraftsmenSet.delete(idStr);
  const normPhone = normalizeDzCraftsmanPhone(craftsmanOrId.phone || '');
  if (normPhone.length >= 8) {
    deletedCraftsmenSet.delete(`phone:${normPhone}`);
    deletedCraftsmenSet.delete(`cr_${normPhone}`);
  }
  persistDeletedCraftsmenSet();
}

function sanitizeCompactAdminMessages(list) {
  if (!Array.isArray(list)) return [];
  const byId = new Map();
  for (const m of list) {
    if (!m || typeof m !== 'object' || typeof m.text !== 'string' || !m.text.trim()) continue;
    const id = String(m.id || `m_${m.ts || Date.now()}_${Math.random().toString(36).slice(2, 5)}`);
    byId.set(id, {
      id,
      sender: m.sender === 'admin' || m.sender === 'bot' ? m.sender : 'craftsman',
      text: String(m.text).trim().slice(0, 500),
      ts: typeof m.ts === 'number' && !Number.isNaN(m.ts) ? Math.floor(m.ts) : Date.now()
    });
  }
  return Array.from(byId.values())
    .sort((a, b) => a.ts - b.ts)
    .slice(-40);
}

export function mergeAdminMessagesLists(a, b) {
  return sanitizeCompactAdminMessages([...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])]);
}

function persistPendingOutboundDemandes() {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const entries = Array.from(pendingOutboundDemandes.entries()).slice(-50);
    if (entries.length === 0) {
      window.localStorage.removeItem(PENDING_OUTBOUND_DEMANDES_STORAGE_KEY);
    } else {
      window.localStorage.setItem(PENDING_OUTBOUND_DEMANDES_STORAGE_KEY, JSON.stringify(entries));
    }
  } catch {
    // ignore storage quota errors
  }
}

function persistPendingOutboundArtisans() {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const entries = Array.from(pendingOutboundArtisans.entries()).slice(-30);
    if (entries.length === 0) {
      window.localStorage.removeItem(PENDING_OUTBOUND_ARTISANS_STORAGE_KEY);
    } else {
      window.localStorage.setItem(PENDING_OUTBOUND_ARTISANS_STORAGE_KEY, JSON.stringify(entries));
    }
  } catch {
    // ignore storage quota errors
  }
}

function persistPendingOutboundPoints() {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const entries = Array.from(pendingOutboundPoints.entries()).slice(-50);
    if (entries.length === 0) {
      window.localStorage.removeItem(PENDING_OUTBOUND_POINTS_STORAGE_KEY);
    } else {
      window.localStorage.setItem(PENDING_OUTBOUND_POINTS_STORAGE_KEY, JSON.stringify(entries));
    }
  } catch {
    // ignore storage quota errors
  }
}

function hydratePendingOutboundQueues() {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const rawDem = window.localStorage.getItem(PENDING_OUTBOUND_DEMANDES_STORAGE_KEY);
    if (rawDem) {
      const parsed = JSON.parse(rawDem);
      if (Array.isArray(parsed)) {
        for (const pair of parsed) {
          if (Array.isArray(pair) && pair[0] && pair[1]) {
            pendingOutboundDemandes.set(String(pair[0]), pair[1]);
          }
        }
      }
    }
  } catch {
    // ignore parse errors
  }
  try {
    const rawArt = window.localStorage.getItem(PENDING_OUTBOUND_ARTISANS_STORAGE_KEY);
    if (rawArt) {
      const parsed = JSON.parse(rawArt);
      if (Array.isArray(parsed)) {
        for (const pair of parsed) {
          if (Array.isArray(pair) && pair[0] && pair[1]?.craftsman) {
            pendingOutboundArtisans.set(String(pair[0]), pair[1]);
          }
        }
      }
    }
  } catch {
    // ignore parse errors
  }
  try {
    const rawPts = window.localStorage.getItem(PENDING_OUTBOUND_POINTS_STORAGE_KEY);
    if (rawPts) {
      const parsed = JSON.parse(rawPts);
      if (Array.isArray(parsed)) {
        for (const pair of parsed) {
          if (Array.isArray(pair) && pair[0] && typeof pair[1] === 'number') {
            pendingOutboundPoints.set(String(pair[0]), pair[1]);
          }
        }
      }
    }
  } catch {
    // ignore parse errors
  }
}

if (Array.isArray(INITIAL_REQUESTS)) {
  for (const r of sortRequestsNewestFirst(INITIAL_REQUESTS)) {
    if (r && r.id) {
      guardianDemandesById.set(String(r.id), r);
    }
  }
}
if (Array.isArray(INITIAL_CRAFTSMEN)) {
  for (const c of INITIAL_CRAFTSMEN) {
    if (c && c.id) {
      guardianArtisansById.set(String(c.id), c);
      if (typeof c.points === 'number') {
        guardianPointsById.set(String(c.id), c.points);
      }
    }
  }
}

function packTextWithMeta(cleanText, metaObj) {
  const base = String(cleanText || '').split(KDZ_META_MARKER)[0].trim();
  if (!metaObj || Object.keys(metaObj).length === 0) return base;
  try {
    return `${base}${KDZ_META_MARKER}${JSON.stringify(metaObj)}${KDZ_META_END}`;
  } catch {
    return base;
  }
}

function unpackTextAndMeta(rawText) {
  const str = String(rawText || '');
  const idx = str.indexOf(KDZ_META_MARKER);
  if (idx === -1) {
    return { text: str.trim(), meta: {} };
  }
  const cleanText = str.slice(0, idx).trim();
  const rest = str.slice(idx + KDZ_META_MARKER.length);
  const endIdx = rest.indexOf(KDZ_META_END);
  const jsonPart = endIdx !== -1 ? rest.slice(0, endIdx) : rest;
  try {
    return { text: cleanText, meta: JSON.parse(jsonPart) || {} };
  } catch {
    return { text: cleanText, meta: {} };
  }
}

const CRAFTSMAN_AD_DEMANDE_IDS = new Set([
  'r_1795938176019',
  'r_1794865802107',
  'r_1794843332786',
  'r_test_check_1',
  'req_social_1795636386136_gvn',
  'req_fb_live_1793136505389',
  'req_fb_adm_1793126302923',
  'req_fb_live_1793123330146',
  'req_social_1793119632873_ntj',
  'req_cr_c_fb_adm_1793182336382',
  'req_cr_c_fb_live_1793136505402',
  'req_cr_c_parsed_1793136812790',
  'req_cr_c_fb_adm_1793126302934',
  'req_cr_c_fb_live_1793123330150',
  'req_cr_c_social_1793119632909_2q6',
  'req_cr_cp1',
  'req_cr_cp2',
  'req_cr_cp3',
  'req_cr_cp4',
  'req_cr_cp5',
  'req_cr_cp6'
]);

export function resolveCanonicalRequestTimestamp(rawId, fallbackTs) {
  const idStr = String(rawId || '').trim();
  const seedTs = SEED_REQUEST_TIMESTAMPS.get(idStr);
  if (typeof seedTs === 'number' && seedTs > 0) {
    return seedTs;
  }
  const idMatch = idStr.match(/^r_(\d{13})$/);
  if (idMatch) {
    const parsedIdTs = Number(idMatch[1]);
    if (!Number.isNaN(parsedIdTs) && parsedIdTs > 0) {
      return parsedIdTs;
    }
  }
  const fb = Number(fallbackTs || 0);
  return !Number.isNaN(fb) && fb > 0 ? fb : Date.now();
}

export function normalizeCraftLabel(rawCraft) {
  const c = String(rawCraft || '').trim();
  if (!c || c === 'سباك') return 'بلومبي';
  return c;
}

export function isCraftsmanAdInCustomerFeed(item) {
  if (!item) return true;
  const idStr = String(item.id || '').trim();
  if (CRAFTSMAN_AD_DEMANDE_IDS.has(idStr)) return true;
  if (String(item.status || '') === 'craftsman_ad_hidden') return true;

  const titleStr = String(item.title || item.client_name || '').trim();
  const descStr = String(item.desc || item.message || '').split(KDZ_META_MARKER)[0].trim();

  // Reject synthetic/mock Facebook bot pool requests (allow only real Graph API req_fb_real_* / req_graph_*)
  if (
    !idStr.startsWith('req_fb_real_') &&
    !idStr.startsWith('req_graph_') &&
    (idStr.startsWith('req_social_') ||
      idStr.startsWith('req_fb_live_') ||
      idStr.startsWith('req_fb_adm_') ||
      idStr.startsWith('req_cr_c_fb_') ||
      idStr.startsWith('req_cr_c_parsed_') ||
      idStr.startsWith('req_cr_c_social_') ||
      descStr.includes('طلب مجلوب آلياً بواسطة بوت الفيسبوك') ||
      descStr.includes('طلب مجلوب آلياً من تعليقات صفحة فيسبوك الرسمية') ||
      descStr.includes('طلب مجلوب آلياً بواسطة بوت إنستغرام'))
  ) {
    return true;
  }

  const cancelStr = String(item.cancellationReason || '').trim();
  if (/انا\s*حر+ا?في|أنا\s*حر+ا?في|طلع\s*حر+ا?في|حرفي\s*ماشي\s*زبون|اعلان\s*حرفي/i.test(cancelStr)) {
    return true;
  }

  const combined = `${titleStr} ${descStr}`;

  if (
    /صباغ\s*بنتار|حداة\s*عامة|حدادة\s*عامة|حرفي\s*معتمد\s*متاح|متوفر\s*حالياً\s*لتنفيذ\s*أشغال|أحمد\s*-\s*سباك\s*محترف|أحمد\s*-\s*بلومبي\s*محترف/i.test(
      combined
    )
  ) {
    return true;
  }

  // If title/desc is a customer request with an explicit customer need verb
  const hasCustomerRequestIntent =
    /(?:^|\s)(?:طلب|مطلوب|أحتاج|احتاج|نحتاج|أبحث|ابحث|نبحث|خصني|خاصني|يوجد\s*تسرب|عندي\s*عطل|عطل|تصليح|إصلاح|اصلاح|فاسد|فاسدة|مكسور|تقطر|تخسر|راني\s*ف?الطريق|أومبان|en\s*panne)(?:\s|$)/i.test(
      combined
    );
  const looksLikeCraftsmanSelfPromo =
    /مرحبا\s*بالجميع|في\s*خدمتكم|تحت\s*خدمتكم|لخدماتكم|خبرة\s*(?:\d+\s*(?:سنة|سنوات|عام|أعوام)|في\s*مجال)|سنوات\s*(?:من\s*)?الخبرة|باحترافية|إتقان|اتقان\s*في\s*العمل|نقدم\s*(?:لكم\s*)?خدمات|نقوم\s*ب|اتصلوا\s*بي|جميع\s*أنواع\s*(?:الحدادة|الصباغة|الدهان|النجارة|الكهرباء|البناء|الترصيص)|كافة\s*أشغال|بأسعار\s*(?:معقولة|تنافسية)|(?:انا|أنا)\s*(?:حر+ا?في|دهان|صباغ|بناء|بلومبي|سباك|كهربائي|نجار|حداد|مرصص)/i.test(
      combined
    );
  if (looksLikeCraftsmanSelfPromo && !hasCustomerRequestIntent) {
    return true;
  }

  return false;
}

export function mapDemandeRowToRequestItem(row) {
  if (!row) return null;
  if (String(row.status || '') === 'craftsman_ad_hidden') return null;
  const { text: cleanDesc, meta } = unpackTextAndMeta(row.message || '');
  if (Boolean(meta.deleted) || Boolean(meta.kdzRecordType)) return null;
  const rawId =
    row.id !== undefined && row.id !== null
      ? String(row.id)
      : meta.appId || `dem_${Date.now()}`;

  if (CRAFTSMAN_AD_DEMANDE_IDS.has(rawId) || Boolean(meta.isCraftsmanAd)) {
    return null;
  }
  if (
    isRequestDeleted({
      id: rawId,
      title: String(row.title || row.client_name || cleanDesc || '').trim(),
      wilaya: String(row.wilaya || '').trim(),
      craft: normalizeCraftLabel(row.craft || row.metier)
    })
  ) {
    return null;
  }

  const rowTs = row.created_at ? new Date(row.created_at).getTime() : 0;
  const metaTs = typeof meta.createdAt === 'number' ? meta.createdAt : 0;
  const fallbackTs = !Number.isNaN(metaTs) && metaTs > 0 ? metaTs : !Number.isNaN(rowTs) && rowTs > 0 ? rowTs : Date.now();
  const createdTs = resolveCanonicalRequestTimestamp(rawId, fallbackTs);

  const statusVal =
    row.status === 'in_progress' || row.status === 'completed' || row.status === 'open'
      ? row.status
      : meta.isAgreed
      ? 'in_progress'
      : 'open';

  const mapped = {
    id: rawId,
    title: String(row.title || row.client_name || cleanDesc || 'طلب خدمة').replace(/سباك/g, 'بلومبي').trim(),
    phone: String(row.phone || row.client_phone || '0550000000').trim(),
    wilaya: String(row.wilaya || '16 الجزائر').trim(),
    craft: normalizeCraftLabel(row.craft || row.metier),
    desc: String(row.desc || cleanDesc || row.title || row.client_name || '').replace(/سباك/g, 'بلومبي').trim(),
    status: statusVal,
    priority: row.priority !== undefined ? Boolean(row.priority) : meta.priority !== undefined ? Boolean(meta.priority) : true,
    createdAt: Number.isNaN(createdTs) ? Date.now() : createdTs,
    isCustomerOwn: row.is_customer_own !== undefined ? Boolean(row.is_customer_own) : Boolean(meta.isCustomerOwn),
    photoUrl: typeof meta.photoUrl === 'string' && meta.photoUrl.trim() ? meta.photoUrl.trim() : '',
    photoMediaUrl: typeof meta.photoMediaUrl === 'string' && meta.photoMediaUrl.trim() ? meta.photoMediaUrl.trim() : '',
    ...(typeof meta.photoUpdatedAt === 'number' && meta.photoUpdatedAt > 0 ? { photoUpdatedAt: meta.photoUpdatedAt } : {}),
    ...(typeof meta.customerAvatarUrl === 'string' && meta.customerAvatarUrl.trim() ? { customerAvatarUrl: meta.customerAvatarUrl.trim() } : {}),
    ...(typeof meta.customerAvatarMediaUrl === 'string' && meta.customerAvatarMediaUrl.trim() ? { customerAvatarMediaUrl: meta.customerAvatarMediaUrl.trim() } : {}),
    revealedByCraftsmanName: String(meta.revealedByCraftsmanName || '').trim(),
    agreedByCraftsmanName: String(meta.agreedByCraftsmanName || '').trim(),
    isAgreed: Boolean(meta.isAgreed || statusVal === 'in_progress' || statusVal === 'completed'),
    agreementTimeNote: String(meta.agreementTimeNote || '').trim(),
    agreementScheduledAt: Number(meta.agreementScheduledAt || 0),
    agreementReminderMinutes: Number(meta.agreementReminderMinutes || 30),
    cancellationReason: String(meta.cancellationReason || '').trim(),
    customerRatingStars: Number(meta.customerRatingStars || 0),
    customerRatingComment: String(meta.customerRatingComment || '').trim(),
    customerRatedAt: Number(meta.customerRatedAt || 0),
    dialogueMessages: Array.isArray(meta.dialogueMessages) ? meta.dialogueMessages : []
  };
  if (isCraftsmanAdInCustomerFeed(mapped)) {
    guardianDemandesById.delete(String(mapped.id));
    return null;
  }
  guardianDemandesById.set(String(mapped.id), mapped);
  return mapped;
}

export function mapRequestItemToDemandePayload(req) {
  const reqId = String(req.id || `dem_${Date.now()}`).trim();
  const resolvedCreatedAt = resolveCanonicalRequestTimestamp(reqId, req.createdAt);

  const meta = {
    appId: reqId,
    priority: Boolean(req.priority),
    createdAt: resolvedCreatedAt,
    isCustomerOwn: Boolean(req.isCustomerOwn),
    photoUrl: typeof req.photoUrl === 'string' && req.photoUrl.trim() ? req.photoUrl.trim() : '',
    photoMediaUrl: typeof req.photoMediaUrl === 'string' && req.photoMediaUrl.trim() ? req.photoMediaUrl.trim() : '',
    ...(typeof req.photoUpdatedAt === 'number' && req.photoUpdatedAt > 0 ? { photoUpdatedAt: req.photoUpdatedAt } : {}),
    ...(typeof req.customerAvatarUrl === 'string' && req.customerAvatarUrl.trim() ? { customerAvatarUrl: req.customerAvatarUrl.trim() } : {}),
    ...(typeof req.customerAvatarMediaUrl === 'string' && req.customerAvatarMediaUrl.trim() ? { customerAvatarMediaUrl: req.customerAvatarMediaUrl.trim() } : {}),
    revealedByCraftsmanName: req.revealedByCraftsmanName || '',
    agreedByCraftsmanName: req.agreedByCraftsmanName || '',
    isAgreed: Boolean(req.isAgreed),
    agreementTimeNote: req.agreementTimeNote || '',
    agreementScheduledAt: req.agreementScheduledAt || 0,
    agreementReminderMinutes: req.agreementReminderMinutes || 30,
    cancellationReason: req.cancellationReason || '',
    customerRatingStars: req.customerRatingStars || 0,
    customerRatingComment: req.customerRatingComment || '',
    customerRatedAt: req.customerRatedAt || 0,
    dialogueMessages: Array.isArray(req.dialogueMessages) ? req.dialogueMessages.slice(-60) : []
  };

  const titleStr = String(req.title || 'طلب خدمة').trim();
  const descStr = String(req.desc || req.title || '').trim();
  const phoneStr = String(req.phone || '0550000000').trim();
  const wilayaStr = String(req.wilaya || '16 الجزائر').trim();
  const craftStr = normalizeCraftLabel(req.craft);
  const statusStr = req.status === 'in_progress' || req.status === 'completed' ? req.status : 'open';

  const payload = {
    id: reqId,
    title: titleStr,
    desc: descStr,
    craft: craftStr,
    wilaya: wilayaStr,
    phone: phoneStr,
    status: statusStr,
    priority: Boolean(req.priority ?? true),
    is_customer_own: Boolean(req.isCustomerOwn ?? true),
    client_name: titleStr,
    client_phone: phoneStr,
    metier: craftStr,
    message: packTextWithMeta(descStr, meta),
    created_at: new Date(resolvedCreatedAt).toISOString()
  };

  return payload;
}

export function normalizeDzCraftsmanPhone(raw) {
  let digits = String(raw || '')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/\D/g, '')
    .replace(/^(?:00)?2130?/, '0');
  if (/^[567]\d{8}$/.test(digits)) {
    digits = `0${digits}`;
  }
  return digits.trim();
}

export function deduplicateCraftsmenByPhone(list) {
  if (!Array.isArray(list)) return [];
  const seenPhones = new Map();
  const result = [];
  for (const c of list) {
    if (!c || isCraftsmanDeleted(c)) continue;
    const normPhone = normalizeDzCraftsmanPhone(c.phone);
    if (normPhone.length >= 8) {
      if (seenPhones.has(normPhone)) {
        const existingIdx = seenPhones.get(normPhone);
        const prev = result[existingIdx];
        const prevPhotos = Array.isArray(prev.workPhotos) ? prev.workPhotos.filter((p) => p && p.imageUrl) : [];
        const cPhotos = Array.isArray(c.workPhotos) ? c.workPhotos.filter((p) => p && p.imageUrl) : [];
        const prevPortTs = Number(prev.portfolioUpdatedAt || 0);
        const cPortTs = Number(c.portfolioUpdatedAt || 0);
        const mergedPhotos =
          cPortTs > prevPortTs && Array.isArray(c.workPhotos)
            ? cPhotos.slice(0, 3)
            : prevPortTs > cPortTs && Array.isArray(prev.workPhotos)
            ? prevPhotos.slice(0, 3)
            : cPhotos.length > 0
            ? cPhotos.slice(0, 3)
            : prevPhotos.length > 0
            ? prevPhotos.slice(0, 3)
            : Array.isArray(c.workPhotos) || Array.isArray(prev.workPhotos)
            ? []
            : undefined;
        const mergedAdminMsgs = mergeAdminMessagesLists(prev.adminMessages, c.adminMessages);
        result[existingIdx] = {
          ...prev,
          ...c,
          id: prev.id,
          points: typeof prev.points === 'number' ? prev.points : c.points,
          ...(mergedPhotos !== undefined ? { workPhotos: mergedPhotos } : {}),
          ...(mergedAdminMsgs.length > 0 ? { adminMessages: mergedAdminMsgs } : {}),
          portfolioUpdatedAt: Math.max(prevPortTs, cPortTs) || undefined
        };
        continue;
      }
      seenPhones.set(normPhone, result.length);
    }
    result.push(c);
  }
  return result;
}

export function buildDzPhoneVariants(rawPhone) {
  const rawStr = String(rawPhone || '').trim();
  const norm = normalizeDzCraftsmanPhone(rawStr);
  const candidates = new Set();
  if (rawStr) candidates.add(rawStr);
  if (norm) {
    candidates.add(norm);
    if (norm.startsWith('0') && norm.length === 10) {
      const noZero = norm.slice(1);
      candidates.add(noZero);
      candidates.add(`+213${noZero}`);
      candidates.add(`213${noZero}`);
      candidates.add(`00213${noZero}`);
      candidates.add(`${norm.slice(0, 4)} ${norm.slice(4, 6)} ${norm.slice(6, 8)} ${norm.slice(8, 10)}`);
      candidates.add(`${norm.slice(0, 2)} ${norm.slice(2, 4)} ${norm.slice(4, 6)} ${norm.slice(6, 8)} ${norm.slice(8, 10)}`);
    }
  }
  return Array.from(candidates).filter(Boolean);
}

const DEMO_SEED_IDS_IN_SUPABASE = new Set(['c1', 'cp1', 'cp2', 'cp3', 'cp4', 'cp5', 'cp6']);

export function sortCraftsmenNewestFirst(list) {
  if (!Array.isArray(list)) return [];
  return [...list].sort((a, b) => {
    const aIsDemo = !a || DEMO_SEED_IDS_IN_SUPABASE.has(String(a.id || ''));
    const bIsDemo = !b || DEMO_SEED_IDS_IN_SUPABASE.has(String(b.id || ''));
    if (aIsDemo !== bIsDemo) return aIsDemo ? 1 : -1;
    const aTs = Number(a?.createdAt || 0);
    const bTs = Number(b?.createdAt || 0);
    if (bTs !== aTs) return bTs - aTs;
    return 0;
  });
}

export function mapArtisanRowToCraftsmanUser(row) {
  if (!row) return null;
  const { text: cleanBio, meta } = unpackTextAndMeta(row.description || '');
  if (Boolean(meta.deleted) || meta.status === 'archived') return null;
  const normPhone = normalizeDzCraftsmanPhone(row.phone || '');
  // Check if an artisan with this phone number already exists in guardianArtisansById
  let existingByPhoneId = null;
  if (normPhone.length >= 8) {
    for (const [k, v] of guardianArtisansById.entries()) {
      if (v && normalizeDzCraftsmanPhone(v.phone) === normPhone) {
        existingByPhoneId = k;
        break;
      }
    }
  }
  const rawId =
    row.id !== undefined && row.id !== null
      ? String(row.id)
      : existingByPhoneId || meta.appId || (normPhone.length >= 8 ? `cr_${normPhone}` : `art_${Date.now()}`);
  if (isCraftsmanDeleted({ id: rawId, phone: row.phone, status: meta.status })) {
    guardianArtisansById.delete(rawId);
    return null;
  }
  const pointsFromTable =
    guardianPointsById.get(rawId) ??
    (existingByPhoneId ? guardianPointsById.get(existingByPhoneId) : undefined) ??
    (normPhone.length >= 8 ? guardianPointsById.get(`cr_${normPhone}`) : undefined);
  const pointsVal =
    typeof pointsFromTable === 'number'
      ? pointsFromTable
      : typeof row.points === 'number'
      ? row.points
      : typeof row.price === 'number'
      ? row.price
      : Number(row.price ?? meta.points ?? 50);

  const adminMsgs = sanitizeCompactAdminMessages(meta.adminMessages);
  const rowCreatedTs = row.created_at ? new Date(row.created_at).getTime() : 0;
  const metaCreatedTs = typeof meta.createdAt === 'number' ? meta.createdAt : 0;
  const createdAtVal =
    !Number.isNaN(rowCreatedTs) && rowCreatedTs > 0
      ? rowCreatedTs
      : !Number.isNaN(metaCreatedTs) && metaCreatedTs > 0
      ? metaCreatedTs
      : undefined;

  const mapped = {
    id: rawId,
    name: String(row.full_name || 'حرفي معتمد').replace(/سباك/g, 'بلومبي').trim(),
    phone: String(row.phone || '0550000000').trim(),
    wilaya: String(row.wilaya || '16 الجزائر').trim(),
    experience: String(row.commune || meta.experience || '5 سنوات').trim(),
    craft: normalizeCraftLabel(row.metier),
    bio: (cleanBio || 'حرفي معتمد في منصة خدّام ديزاد').replace(/سباك/g, 'بلومبي'),
    points: Number.isNaN(pointsVal) ? 50 : Math.max(0, pointsVal),
    status: row.is_active === false ? 'suspended' : 'active',
    isVerified: true,
    isVip: Boolean(meta.isVip),
    baseAvg: typeof meta.baseAvg === 'number' ? meta.baseAvg : 4.9,
    baseCount: typeof meta.baseCount === 'number' ? meta.baseCount : 12,
    complaints: typeof meta.complaints === 'number' ? meta.complaints : 0,
    revealedPhones: Array.isArray(meta.revealedPhones) ? meta.revealedPhones.map(String) : [],
    workPhotos: Array.isArray(meta.workPhotos)
      ? meta.workPhotos.filter((p) => p && p.imageUrl).slice(0, 3)
      : undefined,
    ...(typeof meta.avatarUrl === 'string' && meta.avatarUrl.trim() ? { avatarUrl: meta.avatarUrl.trim() } : {}),
    ...(typeof meta.avatarMediaUrl === 'string' && meta.avatarMediaUrl.trim() ? { avatarMediaUrl: meta.avatarMediaUrl.trim() } : {}),
    portfolioUpdatedAt: typeof meta.portfolioUpdatedAt === 'number' ? meta.portfolioUpdatedAt : undefined,
    ...(createdAtVal ? { createdAt: createdAtVal } : {}),
    ...(adminMsgs.length > 0 ? { adminMessages: adminMsgs } : {})
  };
  guardianArtisansById.set(String(mapped.id), mapped);
  guardianPointsById.set(String(mapped.id), mapped.points);
  return mapped;
}

export function mapCraftsmanUserToArtisanPayload(craftsman, revealedPhonesList) {
  const pointsVal =
    typeof craftsman.points === 'number' && !Number.isNaN(craftsman.points)
      ? Math.max(0, Math.floor(craftsman.points))
      : 50;

  const existingStored = guardianArtisansById.get(String(craftsman.id || ''));
  const resolvedWorkPhotos = Array.isArray(craftsman.workPhotos)
    ? craftsman.workPhotos.filter((p) => p && p.imageUrl).slice(0, 3)
    : Array.isArray(existingStored?.workPhotos)
    ? existingStored.workPhotos.filter((p) => p && p.imageUrl).slice(0, 3)
    : [];
  const resolvedAdminMessages = mergeAdminMessagesLists(
    existingStored?.adminMessages,
    craftsman.adminMessages
  );

  const meta = {
    appId: craftsman.id,
    points: pointsVal,
    experience: craftsman.experience || '5 سنوات',
    baseAvg: craftsman.baseAvg ?? 4.9,
    baseCount: craftsman.baseCount ?? 12,
    complaints: craftsman.complaints ?? 0,
    isVip: Boolean(craftsman.isVip),
    createdAt:
      typeof craftsman.createdAt === 'number' && craftsman.createdAt > 0
        ? Math.floor(craftsman.createdAt)
        : typeof existingStored?.createdAt === 'number' && existingStored.createdAt > 0
        ? Math.floor(existingStored.createdAt)
        : Date.now(),
    revealedPhones: Array.isArray(revealedPhonesList)
      ? revealedPhonesList
      : Array.isArray(craftsman.revealedPhones)
      ? craftsman.revealedPhones
      : [],
    ...(resolvedWorkPhotos.length > 0 ||
    Array.isArray(craftsman.workPhotos) ||
    typeof craftsman.portfolioUpdatedAt === 'number'
      ? { workPhotos: resolvedWorkPhotos }
      : {}),
    ...(typeof (craftsman.avatarUrl ?? existingStored?.avatarUrl) === 'string' &&
    String(craftsman.avatarUrl ?? existingStored?.avatarUrl).trim()
      ? { avatarUrl: String(craftsman.avatarUrl ?? existingStored?.avatarUrl).trim() }
      : {}),
    ...(typeof (craftsman.avatarMediaUrl ?? existingStored?.avatarMediaUrl) === 'string' &&
    String(craftsman.avatarMediaUrl ?? existingStored?.avatarMediaUrl).trim()
      ? { avatarMediaUrl: String(craftsman.avatarMediaUrl ?? existingStored?.avatarMediaUrl).trim() }
      : {}),
    ...(resolvedAdminMessages.length > 0 ? { adminMessages: resolvedAdminMessages } : {}),
    ...(typeof craftsman.portfolioUpdatedAt === 'number' || typeof existingStored?.portfolioUpdatedAt === 'number'
      ? { portfolioUpdatedAt: craftsman.portfolioUpdatedAt || existingStored?.portfolioUpdatedAt }
      : {})
  };

  return {
    full_name: String(craftsman.name || 'حرفي معتمد').trim(),
    phone: String(craftsman.phone || '0550000000').trim(),
    wilaya: String(craftsman.wilaya || '16 الجزائر').trim(),
    commune: String(craftsman.experience || 'الجزائر').trim(),
    metier: normalizeCraftLabel(craftsman.craft),
    description: packTextWithMeta(craftsman.bio || 'حرفي معتمد في منصة خدّام ديزاد', meta),
    price: pointsVal,
    is_active: craftsman.status !== 'suspended' && craftsman.status !== 'archived'
  };
}

function emitGuardianSyncToReact(detail) {
  if (typeof window === 'undefined') return;
  try {
    const sortedRequests = sortRequestsNewestFirst(Array.from(guardianDemandesById.values()));
    const uniqueCraftsmen = sortCraftsmenNewestFirst(
      deduplicateCraftsmenByPhone(Array.from(guardianArtisansById.values()))
    );
    window.dispatchEvent(
      new CustomEvent('khadam:supabase-sync', {
        detail: {
          ...detail,
          demandes: Array.isArray(detail?.demandes)
            ? sortRequestsNewestFirst(detail.demandes)
            : sortedRequests,
          requests: sortedRequests,
          craftsmen: uniqueCraftsmen,
          pointsMap: Object.fromEntries(guardianPointsById.entries()),
          timestamp: Date.now()
        }
      })
    );
  } catch {
    // ignore event errors
  }
}

export async function fetchPointsFromSupabase(maxPages = 4) {
  try {
    const pageSize = 1000;
    for (let page = 0; page < maxPages; page += 1) {
      const from = page * pageSize;
      const to = from + pageSize - 1;
      const { data, error } = await supabase.from('points').select('*').range(from, to);
      if (error || !Array.isArray(data)) break;
      for (const row of data) {
        if (row && row.id !== undefined && row.id !== null) {
          const val = Number(
            row.points ?? row.balance ?? row.value ?? row.amount ?? row.pts ?? 50
          );
          if (!Number.isNaN(val)) {
            const idKey = String(row.id);
            const cleanPts = Math.max(0, Math.floor(val));
            guardianPointsById.set(idKey, cleanPts);
            const existingArtisan = guardianArtisansById.get(idKey);
            if (existingArtisan) {
              guardianArtisansById.set(idKey, {
                ...existingArtisan,
                points: cleanPts
              });
            }
          }
        }
      }
      if (data.length < pageSize) break;
    }
    return Object.fromEntries(guardianPointsById.entries());
  } catch {
    // points table optional if points stored in artisans
  }
  return Object.fromEntries(guardianPointsById.entries());
}

export async function savePointsToSupabase(idOrCraftsman, pointsValue) {
  const rawId =
    typeof idOrCraftsman === 'object' && idOrCraftsman !== null
      ? idOrCraftsman.id
      : idOrCraftsman;
  const idStr = String(rawId || 'global_points').trim();
  const cleanPts = Math.max(0, Math.floor(Number(pointsValue) || 0));

  guardianPointsById.set(idStr, cleanPts);
  const existingArtisan = guardianArtisansById.get(idStr);
  if (existingArtisan) {
    guardianArtisansById.set(idStr, { ...existingArtisan, points: cleanPts });
  }

  let savedOk = false;
  try {
    // Upsert by id in points table (if id exists -> update, if not -> insert; never delete)
    const { error: upErr } = await supabase
      .from('points')
      .upsert([{ id: idStr, points: cleanPts }], { onConflict: 'id' });

    if (upErr) {
      pendingOutboundPoints.set(idStr, cleanPts);
      persistPendingOutboundPoints();
    } else {
      pendingOutboundPoints.delete(idStr);
      persistPendingOutboundPoints();
      savedOk = true;
    }
  } catch {
    pendingOutboundPoints.set(idStr, cleanPts);
    persistPendingOutboundPoints();
  }

  broadcastRealtimeEvent('points_updated', { id: idStr, points: cleanPts });
  emitGuardianSyncToReact({ type: 'points_updated', id: idStr, points: cleanPts });
  return { id: idStr, points: cleanPts, savedOk };
}

export async function fetchDemandesFromSupabase(maxPages = 3) {
  try {
    const pageSize = 1000;
    const allRows = [];
    for (let page = 0; page < maxPages; page += 1) {
      const from = page * pageSize;
      const to = from + pageSize - 1;
      const { data, error } = await supabase
        .from('demandes')
        .select('*')
        .neq('status', 'craftsman_ad_hidden')
        .order('created_at', { ascending: false })
        .range(from, to);

      if (error) {
        if (page === 0) {
          const fallback = await supabase
            .from('demandes')
            .select('*')
            .neq('status', 'craftsman_ad_hidden');
          if (fallback.error || !Array.isArray(fallback.data)) return null;
          return sortRequestsNewestFirst(
            fallback.data.map(mapDemandeRowToRequestItem).filter(Boolean)
          );
        }
        break;
      }
      if (!Array.isArray(data) || data.length === 0) break;
      allRows.push(...data);
      if (data.length < pageSize) break;
    }
    return sortRequestsNewestFirst(
      allRows.map(mapDemandeRowToRequestItem).filter(Boolean)
    );
  } catch {
    return null;
  }
}

export async function saveRatingToSupabase(rating) {
  if (!rating || !rating.id) return null;
  const rawId = String(rating.id).trim();
  const rowId = rawId.startsWith('kdz_rating_') ? rawId : `kdz_rating_${rawId}`;
  const cleanRating = {
    id: rawId,
    requestId: String(rating.requestId || `req_${rawId}`).trim(),
    craftsmanId: String(rating.craftsmanId || '').trim(),
    craftsmanName: String(rating.craftsmanName || 'حرفي معتمد').trim().slice(0, 120),
    craft: normalizeCraftLabel(rating.craft),
    wilaya: String(rating.wilaya || '16 الجزائر').trim().slice(0, 80),
    stars: Math.min(5, Math.max(1, Math.round(Number(rating.stars) || 5))),
    comment: String(rating.comment || 'عمل متقن واحترافي').trim().slice(0, 300),
    customerPhone: String(rating.customerPhone || '').trim().slice(0, 40),
    customerName: String(rating.customerName || 'زبون خدّام DZ').trim().slice(0, 120),
    requestTitle: String(rating.requestTitle || '').trim().slice(0, 200),
    createdAt: typeof rating.createdAt === 'number' && rating.createdAt > 0 ? rating.createdAt : Date.now()
  };

  const payload = {
    id: rowId,
    title: 'طلب منتهي ومؤرشف',
    desc: 'تقييم معتمد',
    craft: cleanRating.craft,
    wilaya: cleanRating.wilaya,
    phone: '0550000000',
    status: 'craftsman_ad_hidden',
    priority: false,
    is_customer_own: false,
    client_name: 'طلب منتهي ومؤرشف',
    client_phone: '0550000000',
    metier: cleanRating.craft,
    message: packTextWithMeta('تقييم معتمد', {
      kdzRecordType: 'rating',
      isCraftsmanAd: true,
      rating: cleanRating
    }),
    created_at: new Date(cleanRating.createdAt).toISOString()
  };

  try {
    const { error } = await supabase.from('demandes').upsert([payload], { onConflict: 'id' });
    if (!error) {
      broadcastRealtimeEvent('rating_updated', cleanRating);
      emitGuardianSyncToReact({ type: 'rating_updated', rating: cleanRating });
      return cleanRating;
    }
  } catch {
    // ignore
  }
  return null;
}

export async function saveRechargeToSupabase(rec) {
  if (!rec || !rec.id) return null;
  const rawId = String(rec.id).trim();
  const rowId = rawId.startsWith('kdz_recharge_') ? rawId : `kdz_recharge_${rawId}`;
  const cleanRec = {
    id: rawId,
    user: String(rec.user || 'حرفي').trim().slice(0, 120),
    phone: String(rec.phone || '0550000000').trim().slice(0, 40),
    amount: Math.max(0, Number(rec.amount) || 0),
    pts: Math.max(0, Math.round(Number(rec.pts) || 0)),
    receiptName: String(rec.receiptName || 'receipt.jpg').slice(0, 160),
    status: rec.status === 'approved' || rec.status === 'rejected' ? rec.status : 'pending',
    createdAt: typeof rec.createdAt === 'number' && rec.createdAt > 0 ? rec.createdAt : Date.now(),
    autoApproved: Boolean(rec.autoApproved)
  };

  const payload = {
    id: rowId,
    title: 'طلب منتهي ومؤرشف',
    desc: 'شحن رصيد',
    craft: 'بلومبي',
    wilaya: '16 الجزائر',
    phone: '0550000000',
    status: 'craftsman_ad_hidden',
    priority: false,
    is_customer_own: false,
    client_name: 'طلب منتهي ومؤرشف',
    client_phone: '0550000000',
    metier: 'بلومبي',
    message: packTextWithMeta('شحن رصيد', {
      kdzRecordType: 'recharge',
      isCraftsmanAd: true,
      recharge: cleanRec
    }),
    created_at: new Date(cleanRec.createdAt).toISOString()
  };

  try {
    const { error } = await supabase.from('demandes').upsert([payload], { onConflict: 'id' });
    if (!error) {
      broadcastRealtimeEvent('recharge_updated', cleanRec);
      emitGuardianSyncToReact({ type: 'recharge_updated', recharge: cleanRec });
      return cleanRec;
    }
  } catch {
    // ignore
  }
  return null;
}

export async function fetchRatingsAndRechargesFromSupabase() {
  try {
    const { data, error } = await supabase
      .from('demandes')
      .select('id, message, created_at')
      .eq('status', 'craftsman_ad_hidden')
      .order('created_at', { ascending: false })
      .limit(200);

    if (error || !Array.isArray(data)) {
      return { ratings: [], recharges: [] };
    }

    const ratings = [];
    const recharges = [];
    for (const row of data) {
      if (!row || !row.message) continue;
      const { meta } = unpackTextAndMeta(row.message);
      if (meta?.kdzRecordType === 'rating' && meta.rating?.id) {
        ratings.push(meta.rating);
      } else if (meta?.kdzRecordType === 'recharge' && meta.recharge?.id) {
        recharges.push(meta.recharge);
      }
    }
    return {
      ratings: ratings.sort((a, b) => Number(b?.createdAt || 0) - Number(a?.createdAt || 0)),
      recharges: recharges.sort((a, b) => Number(b?.createdAt || 0) - Number(a?.createdAt || 0))
    };
  } catch {
    return { ratings: [], recharges: [] };
  }
}

// Upsert by id (skips deleted requests permanently)
export async function saveDemandeToSupabase(req) {
  if (!req || isRequestDeleted(req)) return null;
  const reqId = String(req.id || `dem_${Date.now()}`).trim();
  const resolvedCreatedAt = resolveCanonicalRequestTimestamp(reqId, req.createdAt);
  const cleanReq = { ...req, id: reqId, createdAt: resolvedCreatedAt };

  guardianDemandesById.set(reqId, cleanReq);
  const payload = mapRequestItemToDemandePayload(cleanReq);

  try {
    const { data: upsertedRows, error: upErr } = await supabase
      .from('demandes')
      .upsert([payload], { onConflict: 'id' })
      .select();

    if (!upErr) {
      const mapped =
        Array.isArray(upsertedRows) && upsertedRows.length > 0
          ? mapDemandeRowToRequestItem(upsertedRows[0]) || cleanReq
          : cleanReq;
      pendingOutboundDemandes.delete(reqId);
      persistPendingOutboundDemandes();
      broadcastRealtimeEvent('demande_updated', mapped);
      emitGuardianSyncToReact({ type: 'demande_updated', demande: mapped });
      return mapped;
    }

    // 2. Also check if a row with same client_name + wilaya + metier exists
    const { data: existingRows } = await supabase
      .from('demandes')
      .select('id')
      .eq('client_name', payload.client_name)
      .eq('wilaya', payload.wilaya)
      .eq('metier', payload.metier)
      .limit(1);

    if (Array.isArray(existingRows) && existingRows.length > 0 && existingRows[0]?.id != null) {
      const { data: updatedRows, error: updErr } = await supabase
        .from('demandes')
        .update(payload)
        .eq('id', existingRows[0].id)
        .select();
      if (!updErr && Array.isArray(updatedRows) && updatedRows.length > 0) {
        const mapped = mapDemandeRowToRequestItem(updatedRows[0]);
        pendingOutboundDemandes.delete(reqId);
        persistPendingOutboundDemandes();
        broadcastRealtimeEvent('demande_updated', mapped);
        emitGuardianSyncToReact({ type: 'demande_updated', demande: mapped });
        return mapped;
      }
    }

    // 3. If id does not exist -> insert new row
    const { data: insertedRows, error: insErr } = await supabase
      .from('demandes')
      .insert([payload])
      .select();

    if (!insErr && Array.isArray(insertedRows) && insertedRows.length > 0) {
      const mapped = mapDemandeRowToRequestItem(insertedRows[0]);
      pendingOutboundDemandes.delete(reqId);
      persistPendingOutboundDemandes();
      broadcastRealtimeEvent('demande_inserted', mapped);
      emitGuardianSyncToReact({ type: 'demande_inserted', demande: mapped });
      return mapped;
    }

    pendingOutboundDemandes.set(reqId, cleanReq);
    persistPendingOutboundDemandes();
  } catch {
    pendingOutboundDemandes.set(reqId, cleanReq);
    persistPendingOutboundDemandes();
  }
  return null;
}

export async function deleteDemandeFromSupabase(reqOrId) {
  try {
    const rawId = typeof reqOrId === 'string' ? reqOrId.trim() : String(reqOrId?.id || '').trim();
    const existing =
      typeof reqOrId === 'object' && reqOrId !== null
        ? reqOrId
        : rawId
        ? guardianDemandesById.get(rawId)
        : null;

    if (rawId) {
      deletedRequestsSet.add(rawId);
      guardianDemandesById.delete(rawId);
      pendingOutboundDemandes.delete(rawId);
      persistPendingOutboundDemandes();
    }
    if (existing?.title) {
      const sig = `${String(existing.title).trim()}|${String(existing.wilaya || '').trim()}|${String(
        existing.craft || ''
      ).trim()}`;
      deletedRequestsSet.add(sig);
    }
    persistDeletedRequestsSet();

    if (rawId) {
      let deletedOk = false;
      const { data: delData, error: delErr } = await supabase
        .from('demandes')
        .delete()
        .eq('id', rawId)
        .select('id');
      if (!delErr && Array.isArray(delData) && delData.length > 0) {
        deletedOk = true;
      }
      if (!deletedOk) {
        // Fallback tombstone update when Supabase RLS blocks anonymous DELETE
        await supabase
          .from('demandes')
          .update({
            status: 'craftsman_ad_hidden',
            title: 'طلب منتهي ومؤرشف',
            desc: 'طلب محذوف ومؤرشف',
            client_name: 'طلب منتهي ومؤرشف',
            is_customer_own: false,
            message: packTextWithMeta('طلب محذوف ومؤرشف', {
              appId: rawId,
              deleted: true,
              deletedAt: Date.now()
            })
          })
          .eq('id', rawId);
      }
      broadcastRealtimeEvent('demande_deleted', { id: rawId });
      emitGuardianSyncToReact({ type: 'demande_deleted', id: rawId });
    }
  } catch {
    // ignore
  }
}

export async function deleteArtisanFromSupabase(craftsmanOrId) {
  try {
    const rawId =
      typeof craftsmanOrId === 'string'
        ? craftsmanOrId.trim()
        : String(craftsmanOrId?.id || '').trim();
    const existing =
      typeof craftsmanOrId === 'object' && craftsmanOrId !== null
        ? craftsmanOrId
        : rawId
        ? guardianArtisansById.get(rawId)
        : null;

    const rawPhone = existing?.phone || '';
    const normPhone = normalizeDzCraftsmanPhone(rawPhone);
    const phoneVariants = rawPhone ? buildDzPhoneVariants(rawPhone) : [];

    if (rawId) deletedCraftsmenSet.add(rawId);
    if (normPhone.length >= 8) {
      deletedCraftsmenSet.add(`phone:${normPhone}`);
      deletedCraftsmenSet.add(`cr_${normPhone}`);
    }
    persistDeletedCraftsmenSet();

    if (rawId) {
      guardianArtisansById.delete(rawId);
      guardianPointsById.delete(rawId);
      pendingOutboundArtisans.delete(rawId);
      pendingOutboundPoints.delete(rawId);
    }
    if (normPhone.length >= 8) {
      deletedCraftsmenSet.add(`cr_${normPhone}`);
      pendingOutboundArtisans.delete(`cr_${normPhone}`);
      pendingOutboundPoints.delete(`cr_${normPhone}`);
      for (const [k, v] of Array.from(guardianArtisansById.entries())) {
        if (v && normalizeDzCraftsmanPhone(v.phone) === normPhone) {
          deletedCraftsmenSet.add(String(k));
          guardianArtisansById.delete(k);
          guardianPointsById.delete(k);
          pendingOutboundArtisans.delete(String(k));
          pendingOutboundPoints.delete(String(k));
        }
      }
    }
    persistPendingOutboundArtisans();
    persistPendingOutboundPoints();
    persistDeletedCraftsmenSet();

    // Delete matching rows in Supabase artisans & points tables
    let deletedOk = false;
    const isUuidOrInt =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawId) ||
      /^\d+$/.test(rawId);

    if (rawId && isUuidOrInt) {
      const { data: delByIdRows, error: delByIdErr } = await supabase
        .from('artisans')
        .delete()
        .eq('id', rawId)
        .select('id');
      if (!delByIdErr && Array.isArray(delByIdRows) && delByIdRows.length > 0) {
        deletedOk = true;
      }
    }

    if (phoneVariants.length > 0) {
      const { data: delByPhoneRows, error: delByPhoneErr } = await supabase
        .from('artisans')
        .delete()
        .in('phone', phoneVariants)
        .select('id');
      if (!delByPhoneErr && Array.isArray(delByPhoneRows) && delByPhoneRows.length > 0) {
        deletedOk = true;
      }
    }

    const ptIds = Array.from(
      new Set([rawId, normPhone.length >= 8 ? `cr_${normPhone}` : ''].filter(Boolean))
    );
    if (ptIds.length > 0) {
      try {
        await supabase.from('points').delete().in('id', ptIds);
      } catch {
        // ignore optional points delete error
      }
    }

    if (!deletedOk) {
      const tombstoneDesc = packTextWithMeta(existing?.bio || 'حساب محذوف', {
        appId: rawId,
        deleted: true,
        status: 'archived',
        deletedAt: Date.now()
      });
      if (rawId && isUuidOrInt) {
        await supabase
          .from('artisans')
          .update({ is_active: false, description: tombstoneDesc })
          .eq('id', rawId);
      }
      if (phoneVariants.length > 0) {
        await supabase
          .from('artisans')
          .update({ is_active: false, description: tombstoneDesc })
          .in('phone', phoneVariants);
      }
    }

    broadcastRealtimeEvent('artisan_deleted', { id: rawId, phone: normPhone || rawPhone });
    emitGuardianSyncToReact({ type: 'artisan_deleted', id: rawId, phone: normPhone || rawPhone });
  } catch {
    // ignore
  }
}

export async function fetchArtisansFromSupabase(maxPages = 1) {
  try {
    await fetchPointsFromSupabase();
    const pageSize = 1000;
    const allRows = [];
    for (let page = 0; page < maxPages; page += 1) {
      const from = page * pageSize;
      const to = from + pageSize - 1;
      const { data, error } = await supabase
        .from('artisans')
        .select('id, created_at, full_name, phone, wilaya, commune, metier, description, price, is_active')
        .neq('phone', '0551234567')
        .order('created_at', { ascending: false })
        .range(from, to);

      if (error) {
        if (page === 0) {
          const fallback = await supabase
            .from('artisans')
            .select('id, full_name, phone, wilaya, commune, metier, description, price, is_active')
            .neq('phone', '0551234567')
            .range(0, 999);
          if (fallback.error || !Array.isArray(fallback.data)) return null;
          return sortCraftsmenNewestFirst(
            deduplicateCraftsmenByPhone(
              fallback.data.map(mapArtisanRowToCraftsmanUser).filter(Boolean)
            )
          );
        }
        break;
      }
      if (!Array.isArray(data) || data.length === 0) break;
      allRows.push(...data);
      if (data.length < pageSize) break;
    }
    return sortCraftsmenNewestFirst(
      deduplicateCraftsmenByPhone(
        allRows.map(mapArtisanRowToCraftsmanUser).filter(Boolean)
      )
    );
  } catch {
    return null;
  }
}

export async function fetchArtisanByPhoneFromSupabase(rawPhone) {
  const normPhone = normalizeDzCraftsmanPhone(rawPhone);
  if (normPhone.length < 8) return null;
  const phoneVariants = buildDzPhoneVariants(rawPhone);
  try {
    let rows = [];
    const { data: exactRows, error: exactErr } = await supabase
      .from('artisans')
      .select('id, created_at, full_name, phone, wilaya, commune, metier, description, price, is_active')
      .in('phone', phoneVariants)
      .order('created_at', { ascending: false })
      .limit(5);

    if (!exactErr && Array.isArray(exactRows) && exactRows.length > 0) {
      rows = exactRows;
    } else if (normPhone.length >= 9) {
      const tail9 = normPhone.slice(-9);
      const pattern = `%${tail9.split('').join('%')}%`;
      const { data: fuzzyRows, error: fuzzyErr } = await supabase
        .from('artisans')
        .select('id, created_at, full_name, phone, wilaya, commune, metier, description, price, is_active')
        .ilike('phone', pattern)
        .order('created_at', { ascending: false })
        .limit(8);
      if (!fuzzyErr && Array.isArray(fuzzyRows)) {
        rows = fuzzyRows.filter((r) => normalizeDzCraftsmanPhone(r?.phone) === normPhone);
      }
    }

    if (!Array.isArray(rows) || rows.length === 0) return null;

    // Fetch matching points rows for all matched IDs and legacy cr_ phone ID
    const idCandidates = Array.from(
      new Set([`cr_${normPhone}`, ...rows.map((r) => String(r?.id || '')).filter(Boolean)])
    );
    try {
      const { data: ptsRows } = await supabase
        .from('points')
        .select('*')
        .in('id', idCandidates);
      if (Array.isArray(ptsRows)) {
        for (const pr of ptsRows) {
          if (pr && pr.id) {
            const val = Number(pr.points ?? pr.balance ?? pr.value ?? pr.amount ?? pr.pts);
            if (!Number.isNaN(val)) {
              guardianPointsById.set(String(pr.id), Math.max(0, Math.floor(val)));
            }
          }
        }
      }
    } catch {
      // ignore optional points lookup error
    }

    const mappedList = deduplicateCraftsmenByPhone(rows.map(mapArtisanRowToCraftsmanUser).filter(Boolean));
    return mappedList[0] || null;
  } catch {
    return null;
  }
}

const inFlightArtisanSaves = new Map();

// Upsert by id / phone (if exists -> update, if not -> insert. Skips permanently deleted craftsmen!)
export async function saveArtisanToSupabase(craftsman, revealedPhonesList) {
  if (!craftsman || isCraftsmanDeleted(craftsman)) return null;
  const crId = String(craftsman.id || `art_${Date.now()}`);
  const normPhone = normalizeDzCraftsmanPhone(craftsman.phone);
  if (['cp1', 'cp2', 'cp3', 'cp4', 'cp5', 'cp6'].includes(crId) || normPhone === '0551234567') {
    return null;
  }
  const dedupeKey = normPhone.length >= 8 ? normPhone : crId;
  if (inFlightArtisanSaves.has(dedupeKey)) {
    return inFlightArtisanSaves.get(dedupeKey);
  }

  const runSave = (async () => {
    const existingStored = guardianArtisansById.get(crId);
    const preservedWorkPhotos =
      Array.isArray(craftsman.workPhotos)
        ? craftsman.workPhotos
        : Array.isArray(existingStored?.workPhotos)
        ? existingStored.workPhotos
        : undefined;
    const mergedAdminMessages = mergeAdminMessagesLists(
      existingStored?.adminMessages,
      craftsman.adminMessages
    );
    const cleanCraftsman = {
      ...(normPhone.length >= 9 ? { ...craftsman, phone: normPhone } : craftsman),
      ...(preservedWorkPhotos !== undefined ? { workPhotos: preservedWorkPhotos } : {}),
      ...(mergedAdminMessages.length > 0 ? { adminMessages: mergedAdminMessages } : {}),
      ...(typeof craftsman.portfolioUpdatedAt === 'number' || typeof existingStored?.portfolioUpdatedAt === 'number'
        ? { portfolioUpdatedAt: craftsman.portfolioUpdatedAt || existingStored?.portfolioUpdatedAt }
        : {})
    };
    guardianArtisansById.set(crId, { ...cleanCraftsman, id: crId });
    const payload = mapCraftsmanUserToArtisanPayload(cleanCraftsman, revealedPhonesList);

    try {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(crId);
      if (isUuid) {
        const { data: byIdRows, error: byIdErr } = await supabase
          .from('artisans')
          .select('id')
          .eq('id', crId)
          .limit(1);

        if (!byIdErr && Array.isArray(byIdRows) && byIdRows.length > 0 && byIdRows[0]?.id != null) {
          const { data, error } = await supabase
            .from('artisans')
            .update(payload)
            .eq('id', byIdRows[0].id)
            .select();
          if (!error && Array.isArray(data) && data.length > 0) {
            await savePointsToSupabase(byIdRows[0].id, payload.price).catch(() => {});
            const mapped = mapArtisanRowToCraftsmanUser(data[0]);
            pendingOutboundArtisans.delete(crId);
            if (normPhone.length >= 8) pendingOutboundArtisans.delete(`cr_${normPhone}`);
            persistPendingOutboundArtisans();
            broadcastRealtimeEvent('artisan_updated', mapped);
            emitGuardianSyncToReact({ type: 'artisan_updated', artisan: mapped });
            return mapped;
          }
        }
      }

      // Check by phone (covers normalized, spaced, +213, and fuzzy digit matches so duplicates never happen)
      const phoneCandidates = buildDzPhoneVariants(craftsman.phone);
      let matchedPhoneId = null;
      if (phoneCandidates.length > 0) {
        const { data: existingByPhone } = await supabase
          .from('artisans')
          .select('id, phone')
          .in('phone', phoneCandidates)
          .order('created_at', { ascending: false })
          .limit(1);
        if (Array.isArray(existingByPhone) && existingByPhone.length > 0 && existingByPhone[0]?.id != null) {
          matchedPhoneId = existingByPhone[0].id;
        }
      }
      if (!matchedPhoneId && normPhone.length >= 9) {
        const tail9 = normPhone.slice(-9);
        const pattern = `%${tail9.split('').join('%')}%`;
        const { data: fuzzyRows } = await supabase
          .from('artisans')
          .select('id, phone')
          .ilike('phone', pattern)
          .order('created_at', { ascending: false })
          .limit(5);
        const exactDigitMatch = Array.isArray(fuzzyRows)
          ? fuzzyRows.find((r) => normalizeDzCraftsmanPhone(r?.phone) === normPhone)
          : null;
        if (exactDigitMatch?.id != null) {
          matchedPhoneId = exactDigitMatch.id;
        }
      }

      if (matchedPhoneId != null) {
        const { data: updatedRows, error: updErr } = await supabase
          .from('artisans')
          .update(payload)
          .eq('id', matchedPhoneId)
          .select();
        if (!updErr && Array.isArray(updatedRows) && updatedRows.length > 0) {
          await savePointsToSupabase(matchedPhoneId, payload.price).catch(() => {});
          const mapped = mapArtisanRowToCraftsmanUser(updatedRows[0]);
          pendingOutboundArtisans.delete(crId);
          pendingOutboundArtisans.delete(String(matchedPhoneId));
          if (normPhone.length >= 8) pendingOutboundArtisans.delete(`cr_${normPhone}`);
          persistPendingOutboundArtisans();
          broadcastRealtimeEvent('artisan_updated', mapped);
          emitGuardianSyncToReact({ type: 'artisan_updated', artisan: mapped });
          return mapped;
        }
      }

      const { data: insertedRows, error: insErr } = await supabase
        .from('artisans')
        .insert([payload])
        .select();

      if (!insErr && Array.isArray(insertedRows) && insertedRows.length > 0) {
        const mapped = mapArtisanRowToCraftsmanUser(insertedRows[0]);
        if (mapped?.id) {
          await savePointsToSupabase(mapped.id, payload.price).catch(() => {});
        }
        pendingOutboundArtisans.delete(crId);
        if (normPhone.length >= 8) pendingOutboundArtisans.delete(`cr_${normPhone}`);
        persistPendingOutboundArtisans();
        broadcastRealtimeEvent('artisan_inserted', mapped);
        emitGuardianSyncToReact({ type: 'artisan_inserted', artisan: mapped });
        return mapped;
      }

      pendingOutboundArtisans.set(crId, { craftsman: cleanCraftsman, revealedPhonesList });
      persistPendingOutboundArtisans();
    } catch {
      pendingOutboundArtisans.set(crId, { craftsman: cleanCraftsman, revealedPhonesList });
      persistPendingOutboundArtisans();
    }
    return null;
  })();

  inFlightArtisanSaves.set(dedupeKey, runSave);
  try {
    return await runSave;
  } finally {
    inFlightArtisanSaves.delete(dedupeKey);
  }
}

export async function syncCraftsmanPointsToSupabase(craftsman, nextPoints, revealedPhonesList) {
  if (!craftsman) return null;
  const cleanPts = Math.max(0, Math.floor(Number(nextPoints) || 0));
  await savePointsToSupabase(craftsman.id, cleanPts);
  const updatedCraftsman = {
    ...craftsman,
    points: cleanPts
  };
  return saveArtisanToSupabase(updatedCraftsman, revealedPhonesList);
}

let activeBroadcastChannel = null;
let guardianBotStarted = false;
const realtimeSubscribers = new Set();

function broadcastRealtimeEvent(event, payload) {
  try {
    if (activeBroadcastChannel) {
      activeBroadcastChannel.send({
        type: 'broadcast',
        event,
        payload
      });
    }
  } catch {
    // ignore
  }
}

function ensureSharedSupabaseRealtimeChannel() {
  if (
    activeBroadcastChannel &&
    activeBroadcastChannel.state !== 'closed' &&
    activeBroadcastChannel.state !== 'errored'
  ) {
    return activeBroadcastChannel;
  }

  try {
    if (activeBroadcastChannel) {
      try {
        supabase.removeChannel(activeBroadcastChannel);
      } catch {
        // ignore
      }
    }

    const channel = supabase
      .channel('khadma-dz-realtime-all-phones')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'demandes' },
        async () => {
          const list = await fetchDemandesFromSupabase();
          if (list) {
            const sorted = sortRequestsNewestFirst(list);
            realtimeSubscribers.forEach((cb) => cb?.onDemandesSnapshot?.(sorted));
            emitGuardianSyncToReact({ type: 'demandes_snapshot', demandes: sorted });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'artisans' },
        async () => {
          const list = await fetchArtisansFromSupabase();
          if (list) {
            realtimeSubscribers.forEach((cb) => cb?.onArtisansSnapshot?.(list));
            emitGuardianSyncToReact({ type: 'artisans_snapshot', artisans: list });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'points' },
        async () => {
          await fetchPointsFromSupabase();
          const list = await fetchArtisansFromSupabase();
          if (list) {
            realtimeSubscribers.forEach((cb) => cb?.onArtisansSnapshot?.(list));
          }
          emitGuardianSyncToReact({ type: 'points_snapshot' });
        }
      )
      .on('broadcast', { event: 'demande_inserted' }, ({ payload }) => {
        if (payload && payload.id && !isRequestDeleted(payload)) {
          guardianDemandesById.set(String(payload.id), payload);
          realtimeSubscribers.forEach((cb) => cb?.onSingleDemandeChange?.(payload));
          emitGuardianSyncToReact({ type: 'demande_inserted', demande: payload });
        }
      })
      .on('broadcast', { event: 'demande_updated' }, ({ payload }) => {
        if (payload && payload.id && !isRequestDeleted(payload)) {
          guardianDemandesById.set(String(payload.id), payload);
          realtimeSubscribers.forEach((cb) => cb?.onSingleDemandeChange?.(payload));
          emitGuardianSyncToReact({ type: 'demande_updated', demande: payload });
        }
      })
      .on('broadcast', { event: 'demande_deleted' }, ({ payload }) => {
        if (payload && payload.id) {
          const idKey = String(payload.id);
          deletedRequestsSet.add(idKey);
          persistDeletedRequestsSet();
          guardianDemandesById.delete(idKey);
          emitGuardianSyncToReact({ type: 'demande_deleted', id: idKey });
        }
      })
      .on('broadcast', { event: 'artisan_inserted' }, ({ payload }) => {
        if (payload && payload.id && !isCraftsmanDeleted(payload)) {
          guardianArtisansById.set(String(payload.id), payload);
          realtimeSubscribers.forEach((cb) => cb?.onSingleArtisanChange?.(payload));
          emitGuardianSyncToReact({ type: 'artisan_inserted', artisan: payload });
        }
      })
      .on('broadcast', { event: 'artisan_updated' }, ({ payload }) => {
        if (payload && payload.id && !isCraftsmanDeleted(payload)) {
          guardianArtisansById.set(String(payload.id), payload);
          realtimeSubscribers.forEach((cb) => cb?.onSingleArtisanChange?.(payload));
          emitGuardianSyncToReact({ type: 'artisan_updated', artisan: payload });
        }
      })
      .on('broadcast', { event: 'artisan_deleted' }, ({ payload }) => {
        if (payload && (payload.id || payload.phone)) {
          if (payload.id) {
            const idKey = String(payload.id);
            deletedCraftsmenSet.add(idKey);
            guardianArtisansById.delete(idKey);
          }
          if (payload.phone) {
            const norm = normalizeDzCraftsmanPhone(payload.phone);
            if (norm.length >= 8) {
              deletedCraftsmenSet.add(`phone:${norm}`);
              deletedCraftsmenSet.add(`cr_${norm}`);
            }
          }
          persistDeletedCraftsmenSet();
          emitGuardianSyncToReact({ type: 'artisan_deleted', id: payload.id, phone: payload.phone });
        }
      })
      .on('broadcast', { event: 'points_updated' }, ({ payload }) => {
        if (payload && payload.id !== undefined) {
          const idKey = String(payload.id);
          const pts = Math.max(0, Math.floor(Number(payload.points) || 0));
          guardianPointsById.set(idKey, pts);
          const existingArt = guardianArtisansById.get(idKey);
          if (existingArt) {
            const updatedArt = { ...existingArt, points: pts };
            guardianArtisansById.set(idKey, updatedArt);
            realtimeSubscribers.forEach((cb) => cb?.onSingleArtisanChange?.(updatedArt));
          }
          emitGuardianSyncToReact({ type: 'points_updated', id: idKey, points: pts });
        }
      })
      .on('broadcast', { event: 'rating_updated' }, ({ payload }) => {
        if (payload && payload.id) {
          realtimeSubscribers.forEach((cb) => cb?.onSingleRatingChange?.(payload));
          emitGuardianSyncToReact({ type: 'rating_updated', rating: payload });
        }
      })
      .on('broadcast', { event: 'recharge_updated' }, ({ payload }) => {
        if (payload && payload.id) {
          realtimeSubscribers.forEach((cb) => cb?.onSingleRechargeChange?.(payload));
          emitGuardianSyncToReact({ type: 'recharge_updated', recharge: payload });
        }
      })
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          if (activeBroadcastChannel === channel) {
            activeBroadcastChannel = null;
          }
        }
      });

    activeBroadcastChannel = channel;
    return channel;
  } catch {
    return null;
  }
}

export function subscribeToSupabaseRealtime(callbacks) {
  try {
    if (callbacks && typeof callbacks === 'object') {
      realtimeSubscribers.add(callbacks);
    }
    ensureSharedSupabaseRealtimeChannel();

    return () => {
      if (callbacks && typeof callbacks === 'object') {
        realtimeSubscribers.delete(callbacks);
      }
    };
  } catch {
    return () => {};
  }
}

// ============================================================================
// بوت الحارس 24/24 (ذهاب وإياب كامل بين التطبيق و Supabase لكل الهواتف بدون عراقيل)
// يُشغَّل من src/main.tsx فقط
// ============================================================================
export const GUARDIAN_BOT_24_7_DUTY = {
  project: 'khadam-dz',
  supabaseUrl: 'https://rtohqtpkkhmmshcthnbl.supabase.co',
  region: 'eu-west-3',
  vercelProject: 'khadam-dz-adua',
  tables: ['demandes', 'artisans', 'points'],
  mode: '24/24_BIDIRECTIONAL_SYNC_NO_LOCALSTORAGE',
  rules: 'UPSERT_BY_ID_ONLY_NEVER_DELETE_NEWEST_FIRST'
};

let guardianCyclesCount = 0;

export async function runLiveSupabaseBotReply({
  message,
  craftsmanId,
  craftsmanName,
  craft,
  wilaya,
  points,
  pendingCount,
  revealCost = 25
}) {
  const [liveDemandes, liveArtisans, livePointsMap] = await Promise.all([
    fetchDemandesFromSupabase(),
    fetchArtisansFromSupabase(),
    fetchPointsFromSupabase()
  ]);

  const allDemandes = Array.isArray(liveDemandes) ? liveDemandes : Array.from(guardianDemandesById.values());
  const allArtisans = Array.isArray(liveArtisans) ? liveArtisans : Array.from(guardianArtisansById.values());
  const openDemandes = allDemandes.filter((r) => r && r.status !== 'completed');
  const matchingCraftDemandes = openDemandes.filter((r) => !craft || r.craft === craft);
  const matchingWilayaDemandes = matchingCraftDemandes.filter(
    (r) => !wilaya || String(r.wilaya || '').includes(String(wilaya).replace(/^\d+\s*/, ''))
  );

  const syncedPts =
    craftsmanId && livePointsMap && typeof livePointsMap[String(craftsmanId)] === 'number'
      ? livePointsMap[String(craftsmanId)]
      : typeof points === 'number'
      ? points
      : 50;

  const text = String(message || '').trim();
  const latestMatching = matchingWilayaDemandes[0] || matchingCraftDemandes[0] || openDemandes[0];

  if (/وصل|تفعيل|معلق|شحن|بريدي|ccp|نقاط|رصيد/i.test(text)) {
    return `🤖 [بوت خدّام DZ المباشر - متصل بـ Supabase]: مرحباً ${craftsmanName || 'حرفينا الكريم'}! رصيدك الفعلي المسجل في قاعدة البيانات هو (${syncedPts} نقطة — يكفي لكشف ${Math.floor(syncedPts / Math.max(1, revealCost))} أرقام زبائن). ${
      pendingCount > 0
        ? `تم رصد (${pendingCount}) وصل شحن وتفعيله تلقائياً في حسابك على Supabase ⚡.`
        : 'يمكنك شحن نقاطك في أي وقت عبر بريدي موب (RIP: 00799999000122089353) أو الحساب البريدي (CCP: 1220893 / Clé: 53) وسيقوم البوت بفحص الوصل وتحديث جدول النقاط (points) فوراً.'
    }`;
  }

  if (/طلب|خدمة|زبون|عمل|ورشة/i.test(text) && latestMatching) {
    return `🤖 [بوت خدّام DZ المباشر - متصل بـ Supabase]: يوجد حالياً (${openDemandes.length}) طلب مفتوح في قاعدة البيانات، منها (${matchingCraftDemandes.length}) طلب في تخصص (${normalizeCraftLabel(craft)}). أحدث طلب: "${latestMatching.title}" في (${latestMatching.wilaya}). يمكنك كشف رقم الزبون بـ ${revealCost} نقطة والتواصل معه فوراً 📞.`;
  }

  return `🤖 [بوت خدّام DZ المباشر 24/7]: أهلاً بك ${craftsmanName || 'حرفينا الكريم'}! البوت متصل بقاعدة بيانات Supabase الحية (${openDemandes.length} طلب زبون نشط • ${allArtisans.length} حرفي مسجل • رصيدك: ${syncedPts} نقطة).${
    latestMatching ? ` أحدث طلب في تخصصك: "${latestMatching.title}" (${latestMatching.wilaya}).` : ''
  } نحن في خدمتك على مدار الساعة ⚡.`;
}

export function startSync() {
  if (guardianBotStarted) return;
  guardianBotStarted = true;
  hydratePendingOutboundQueues();

  let isGuardianCycleRunning = false;
  let lastGuardianCycleCompletedAt = 0;

  const runBidirectionalGuardianCycle = async (forceNow = false) => {
    const now = Date.now();
    if (isGuardianCycleRunning) return;
    if (!forceNow && now - lastGuardianCycleCompletedAt < 10000) return;

    isGuardianCycleRunning = true;
    try {
      guardianCyclesCount += 1;

      // 0. تذكير البوت بعمله 24/24 وإعادة فتح قناة البث الفوري تلقائياً إذا انقطعت على أي هاتف
      ensureSharedSupabaseRealtimeChannel();

      // 1. Outbound (ذهاب): Push any pending requests, artisans, or points to Supabase by id
      // (Only removed inside save*ToSupabase upon confirmed success — never dropped if offline)
      for (const [, reqItem] of Array.from(pendingOutboundDemandes.entries())) {
        await saveDemandeToSupabase(reqItem);
      }
      for (const [, entry] of Array.from(pendingOutboundArtisans.entries())) {
        await saveArtisanToSupabase(entry.craftsman, entry.revealedPhonesList);
      }
      for (const [ptId, ptsVal] of Array.from(pendingOutboundPoints.entries())) {
        await savePointsToSupabase(ptId, ptsVal);
      }

      // 2. Inbound (إياب): Pull latest demandes, artisans, points, ratings, and recharges from Supabase
      const [demandes, artisans, extraMeta] = await Promise.all([
        fetchDemandesFromSupabase(),
        fetchArtisansFromSupabase(),
        fetchRatingsAndRechargesFromSupabase()
      ]);

      // If demandes table exists in Supabase and is currently empty (0 rows), seed INITIAL_REQUESTS into Supabase by id
      if (
        Array.isArray(demandes) &&
        demandes.length === 0 &&
        Array.isArray(INITIAL_REQUESTS) &&
        INITIAL_REQUESTS.length > 0
      ) {
        for (const seedReq of INITIAL_REQUESTS) {
          if (seedReq && seedReq.id && !isRequestDeleted(seedReq)) {
            pendingOutboundDemandes.set(String(seedReq.id), seedReq);
          }
        }
      }

      if (
        (Array.isArray(demandes) && demandes.length > 0) ||
        (Array.isArray(artisans) && artisans.length > 0) ||
        (extraMeta?.ratings?.length > 0) ||
        (extraMeta?.recharges?.length > 0)
      ) {
        emitGuardianSyncToReact({
          type: 'guardian_cycle',
          demandes: sortRequestsNewestFirst(demandes || []),
          artisans: artisans || [],
          ratings: extraMeta?.ratings || [],
          recharges: extraMeta?.recharges || []
        });
      }

      if (typeof window !== 'undefined') {
        window.__KDZ_GUARDIAN_BOT_24_7_STATUS__ = {
          ...GUARDIAN_BOT_24_7_DUTY,
          active: true,
          cyclesCount: guardianCyclesCount,
          lastSyncAt: Date.now()
        };
      }
    } catch {
      // Guardian bot never stops or crashes
    } finally {
      lastGuardianCycleCompletedAt = Date.now();
      isGuardianCycleRunning = false;
    }
  };

  // Run immediately on boot
  runBidirectionalGuardianCycle(true);

  // Subscribe to real-time Postgres changes & broadcast events
  subscribeToSupabaseRealtime({});

  // Run 24/24 non-stop via un-throttled Web Worker + fallback setInterval + focus/visibility/online
  if (typeof window !== 'undefined') {
    setInterval(() => runBidirectionalGuardianCycle(false), 25000);

    try {
      if (typeof Worker !== 'undefined' && typeof Blob !== 'undefined' && typeof URL !== 'undefined') {
        const workerCode = `
          setInterval(function() {
            postMessage('kdz_bot_tick');
          }, 25000);
        `;
        const blob = new Blob([workerCode], { type: 'application/javascript' });
        const worker = new Worker(URL.createObjectURL(blob));
        worker.onmessage = () => {
          runBidirectionalGuardianCycle(false);
        };
        window.__KDZ_BOT_WORKER__ = worker;
      }
    } catch {
      // fallback interval already active
    }

    window.addEventListener('focus', () => runBidirectionalGuardianCycle(true));
    window.addEventListener('online', () => {
      activeBroadcastChannel = null;
      ensureSharedSupabaseRealtimeChannel();
      runBidirectionalGuardianCycle(true);
    });
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          runBidirectionalGuardianCycle(true);
        }
      });
    }
    window.__KDZ_FORCE_BOT_30S_SYNC__ = () => runBidirectionalGuardianCycle(true);
    window.__KDZ_SUPABASE_GUARDIAN_ACTIVE__ = true;
  }
}

export default supabase;
