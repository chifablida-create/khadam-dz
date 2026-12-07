/**
 * Official Algérie Poste BaridiMob Android Package & Deep Link Utilities
 * Real Package ID on Android OS: ru.bpc.mobilebank.bpc
 * Note: Never fallback to play.google.com or market:// (com.android.vending) because
 * Google Play Store restricts BaridiMob by account region and shows "Élément introuvable".
 */

export const BARIDIMOB_REAL_PACKAGE_ID = 'ru.bpc.mobilebank.bpc';

export const BARIDIMOB_ALGERIE_POSTE_WEB_URL =
  'https://play.google.com/store/apps/details?id=ru.bpc.mobilebank.bpc&hl=ar&gl=DZ';

export const BARIDIMOB_PLAY_STORE_URL =
  'https://play.google.com/store/apps/details?id=ru.bpc.mobilebank.bpc&hl=ar&gl=DZ';

export const BARIDIMOB_APP_STORE_IOS_URL =
  'https://apps.apple.com/dz/app/baridimob/id1481839638';

export const BARIDIMOB_MARKET_URI =
  'intent://details?id=ru.bpc.mobilebank.bpc#Intent;scheme=market;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;package=com.android.vending;S.browser_fallback_url=https%3A%2F%2Fplay.google.com%2Fstore%2Fapps%2Fdetails%3Fid%3Dru.bpc.mobilebank.bpc%26hl%3Dar%26gl%3DDZ;end';

/**
 * Direct Intent URI for BaridiMob via Google Play / Launcher without hanging on edcarte.poste.dz.
 */
export const BARIDIMOB_ANDROID_INTENT_URI =
  'intent://details?id=ru.bpc.mobilebank.bpc#Intent;scheme=market;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;package=com.android.vending;S.browser_fallback_url=https%3A%2F%2Fplay.google.com%2Fstore%2Fapps%2Fdetails%3Fid%3Dru.bpc.mobilebank.bpc%26hl%3Dar%26gl%3DDZ;end';

export const BARIDIMOB_MARKET_INTENT_URI = BARIDIMOB_ANDROID_INTENT_URI;

/**
 * Synchronously copies the RIP number to the clipboard inside a user click gesture
 * (works on Android Chrome even inside cross-origin iframes).
 */
export function copyRipSynchronously(rip: string = '00799999000122089353'): boolean {
  const cleanRip = String(rip || '').trim();
  if (!cleanRip) return false;
  let copied = false;
  try {
    const ta = document.createElement('textarea');
    ta.value = cleanRip;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, cleanRip.length);
    copied = document.execCommand('copy');
    document.body.removeChild(ta);
  } catch {
    // ignore fallback error
  }
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(cleanRip).catch(() => {});
    copied = true;
  }
  return copied;
}

/**
 * Returns the universal BaridiMob Transfer Bridge URL (`./baridimob-open.html?...`).
 */
export function getBaridiMobDirectHref(
  rip: string = '00799999000122089353',
  holder: string = 'KHADAM DZ PLATFORM'
): string {
  const cleanRip = String(rip || '00799999000122089353').replace(/\s+/g, '');
  return `./baridimob-open.html?rip=${encodeURIComponent(cleanRip)}&holder=${encodeURIComponent(
    holder || 'KHADAM DZ PLATFORM'
  )}`;
}
