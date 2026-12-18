import { getKhadamApiBase, hasLocalExpressBackend } from '../hooks/useKeepAlive';

export interface CompressedUploadResult {
  dataUrl: string;
  mediaUrl?: string;
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(objectUrl);
      reject(err);
    };
    img.src = objectUrl;
  });
}

function renderScaledJpeg(img: HTMLImageElement, maxDim: number, quality: number): string {
  const srcW = img.naturalWidth || img.width || 720;
  const srcH = img.naturalHeight || img.height || 720;
  const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
  const targetW = Math.max(120, Math.round(srcW * scale));
  const targetH = Math.max(120, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('تعذر تهيئة ضغط الصورة');
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(img, 0, 0, targetW, targetH);
  return canvas.toDataURL('image/jpeg', quality);
}

/**
 * Compresses an uploaded photo on the client canvas into a crisp compact JPEG <= ~45 KB
 * so it syncs reliably across Express, Supabase, and all mobile browsers without payload bloat.
 */
export async function compressImageToCompactJpeg(
  file: File,
  opts?: { maxDim?: number; maxDataUrlLength?: number }
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('يرجى اختيار ملف صورة صالح (JPG / PNG / WebP)');
  }
  const maxDim = opts?.maxDim ?? 720;
  const maxLen = opts?.maxDataUrlLength ?? 62000; // ~45 KB binary

  const img = await loadImageFromFile(file);
  const attempts: Array<[number, number]> = [
    [maxDim, 0.8],
    [maxDim, 0.68],
    [maxDim, 0.55],
    [560, 0.55],
    [480, 0.48],
    [400, 0.42]
  ];

  let bestDataUrl = '';
  for (const [dim, q] of attempts) {
    const candidate = renderScaledJpeg(img, dim, q);
    bestDataUrl = candidate;
    if (candidate.length <= maxLen) {
      return candidate;
    }
  }
  return bestDataUrl;
}

export function containsPhoneOrContactInfo(rawText?: string | null): boolean {
  const txt = String(rawText || '').trim();
  if (!txt) return false;
  const ascii = txt
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776));

  // Detect Algerian phone formats even with spaces, dots, dashes, underscores, or parentheses
  const sepPattern = /(?:0|\+?213|00213)[\s._\-()]*[234567](?:[\s._\-()]*\d){7,9}/g;
  if (sepPattern.test(ascii)) return true;

  // Detect compressed 9-12 digit sequences starting with 5/6/7 (missing leading 0) or 05/06/07
  const digitsOnly = ascii.replace(/[\s._\-()+/]+/g, ' ');
  if (/(?:^|\D)(?:0?[567]\d{8}|0[234]\d{7,8}|213[567]\d{8})(?:\D|$)/.test(digitsOnly)) {
    return true;
  }

  return false;
}

export async function inspectImageForPhoneOnServer(
  imageSrc: string
): Promise<{ allowed: boolean; hasPhoneNumber: boolean; detectedValue?: string; reasonAr?: string }> {
  const cleanSrc = String(imageSrc || '').trim();
  if (!cleanSrc || !hasLocalExpressBackend()) {
    return { allowed: true, hasPhoneNumber: false };
  }
  try {
    const resp = await fetch(`${getKhadamApiBase()}/api/khadam-dz/media/inspect`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageSrc: cleanSrc })
    });
    const json = await resp.json().catch(() => null);
    if (json && json.hasPhoneNumber === true) {
      return {
        allowed: false,
        hasPhoneNumber: true,
        detectedValue: json.detectedValue || '',
        reasonAr:
          json.reasonAr ||
          '⛔ مرفوض: الصورة تحتوي على رقم هاتف! يُمنع رفع أي صورة بها رقم هاتف وسيتم حذفها.'
      };
    }
    return { allowed: true, hasPhoneNumber: false };
  } catch {
    return { allowed: true, hasPhoneNumber: false };
  }
}

export async function uploadKhadamImage(file: File): Promise<CompressedUploadResult> {
  const dataUrl = await compressImageToCompactJpeg(file);
  let mediaUrl: string | undefined;

  if (hasLocalExpressBackend()) {
    let resp: Response | null = null;
    try {
      resp = await fetch(`${getKhadamApiBase()}/api/khadam-dz/media/upload`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl, mimeType: 'image/jpeg' })
      });
    } catch {
      resp = null;
    }

    if (resp) {
      const json = await resp.json().catch(() => null);
      if (resp.status === 422 || json?.rejectedReason === 'phone_in_image' || json?.hasPhoneNumber === true) {
        const detectedHint = json?.detectedValue ? ` (${json.detectedValue})` : '';
        throw new Error(
          json?.error ||
            `⛔ مرفوض: هذه الصورة تحتوي على رقم هاتف${detectedHint}! يُمنع نشر صور بها أرقام هواتف أو وسائل تواصل وسيتم حذفها تلقائياً.`
        );
      }
      if (resp.ok && json?.success && typeof json.mediaUrl === 'string') {
        mediaUrl = json.mediaUrl;
      }
    }
  }

  return { dataUrl, mediaUrl };
}

export function resolveSafeImageSrc(primary?: string, fallbackMediaUrl?: string): string {
  const p = String(primary || '').trim();
  if (p.startsWith('data:image/') || p.startsWith('https://') || p.startsWith('http://') || p.startsWith('/api/khadam-dz/media/')) {
    return p;
  }
  const m = String(fallbackMediaUrl || '').trim();
  if (m.startsWith('https://') || m.startsWith('http://') || m.startsWith('/api/khadam-dz/media/') || m.startsWith('data:image/')) {
    return m;
  }
  return '';
}

export function normalizeOwnerPhone(raw?: string | null): string {
  let digits = String(raw || '')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
    .replace(/\D/g, '')
    .replace(/^(?:00)?2130?/, '0');
  if (/^[567]\d{8}$/.test(digits)) {
    digits = `0${digits}`;
  }
  return digits.trim();
}

export function isCraftsmanOwnerMatch(
  craftsman: { id?: string; phone?: string } | null | undefined,
  viewerUser: { id?: string; phone?: string } | null | undefined
): boolean {
  if (!craftsman || !viewerUser) return false;
  if (!craftsman.id || !viewerUser.id) return false;
  const cPhone = normalizeOwnerPhone(craftsman.phone);
  const vPhone = normalizeOwnerPhone(viewerUser.phone);
  return craftsman.id === viewerUser.id && cPhone.length >= 8 && cPhone === vPhone;
}
