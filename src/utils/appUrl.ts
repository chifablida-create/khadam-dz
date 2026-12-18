export const OFFICIAL_CUSTOM_DOMAIN = 'https://khadam-dz-adua.vercel.app';
export const OFFICIAL_VERCEL_APP_URL = 'https://khadam-dz-adua.vercel.app';
export const SECONDARY_VERCEL_APP_URL = 'https://khadam-dz-adua.vercel.app';
export const OFFICIAL_FACEBOOK_PAGE_URL = 'https://www.facebook.com/share/1CCuf6aCuD/';
export const PERMANENT_VERCEL_URL = OFFICIAL_VERCEL_APP_URL;
export const GITHUB_PAGES_URL = 'https://khadam-dz-adua.vercel.app/';
export const GITHUB_REPO_URL = 'https://khadam-dz-adua.vercel.app';
export const DEFAULT_PUBLIC_TUNNEL_URL = OFFICIAL_VERCEL_APP_URL;
export const CLOUD_RUN_PRE_URL = OFFICIAL_VERCEL_APP_URL;
export const DEV_PREVIEW_URL = OFFICIAL_VERCEL_APP_URL;

let livePublicUrl = OFFICIAL_VERCEL_APP_URL;
const listeners = new Set<(url: string) => void>();

export function setLivePublicTunnelUrl(url?: string | null) {
  if (!url || typeof url !== 'string' || !url.startsWith('https://')) return;
  if (url.includes('.trycloudflare.com') || url.includes('github.io')) {
    return;
  }
  if (url !== livePublicUrl) {
    livePublicUrl = url;
    listeners.forEach((fn) => fn(url));
  }
}

export function subscribePublicAppUrl(fn: (url: string) => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

if (typeof window !== 'undefined') {
  try {
    if (window.location.hostname.includes('github.io')) {
      window.location.replace('https://khadam-dz-2q6o.vercel.app/');
    }
  } catch {
    // ignore
  }
}

export const SHARED_PUBLIC_URL = OFFICIAL_VERCEL_APP_URL;

export function getPublicAppUrl(): string {
  if (typeof window !== 'undefined' && window.location) {
    if (window.location.hostname.includes('khadmadz.com')) {
      return OFFICIAL_CUSTOM_DOMAIN;
    }
    if (window.location.hostname.includes('khadam-dz-adua.vercel.app')) {
      return SECONDARY_VERCEL_APP_URL;
    }
  }
  return OFFICIAL_VERCEL_APP_URL;
}

export function getOfficialPublicAppUrl(): string {
  return getPublicAppUrl();
}

export function getCurrentServerOrigin(): string {
  if (
    typeof window !== 'undefined' &&
    window.location &&
    window.location.origin &&
    window.location.origin !== 'null'
  ) {
    return window.location.origin;
  }
  return OFFICIAL_VERCEL_APP_URL;
}
