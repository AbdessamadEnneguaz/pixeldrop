export const DEFAULT_APP_VERSION = '1.0.0';
export const DEFAULT_APK_URL = '/pixeldrop.apk';
export const INSTAGRAM_HANDLE = '@pixeldrop.wallpapers';
export const INSTAGRAM_URL = 'https://www.instagram.com/pixeldrop.wallpapers/';
export const DEFAULT_MONETAG_DIRECT_LINK = 'https://uplcm.com/4/12452820';

export type ApkAdProvider = 'adsense' | 'monetag' | 'community';

export interface AppVersionManifest {
  version: string;
  apkUrl: string;
  changelog: string[];
  forceUpdate: boolean;
  releaseDate?: string;
}

export interface ApkAdConfig {
  provider: ApkAdProvider;
  adsenseClient: string;
  adsenseSlot: string;
  monetagDirectLink: string;
}

export function getAppVersion(): string {
  const fromEnv = (import.meta.env.VITE_APP_VERSION as string | undefined)?.trim();
  return fromEnv || DEFAULT_APP_VERSION;
}

export function getApkDownloadUrl(): string {
  const fromEnv = (import.meta.env.VITE_APK_DOWNLOAD_URL as string | undefined)?.trim();
  return fromEnv || DEFAULT_APK_URL;
}

export function getApkAdConfig(): ApkAdConfig {
  const rawProvider = ((import.meta.env.VITE_APK_AD_PROVIDER as string | undefined) || '')
    .trim()
    .toLowerCase();
  const adsenseClient = ((import.meta.env.VITE_ADSENSE_CLIENT as string | undefined) || '').trim();
  const adsenseSlot = ((import.meta.env.VITE_ADSENSE_SLOT as string | undefined) || '').trim();
  const monetagDirectLink =
    ((import.meta.env.VITE_MONETAG_DIRECT_LINK as string | undefined) || '').trim() ||
    DEFAULT_MONETAG_DIRECT_LINK;

  let provider: ApkAdProvider = 'community';
  if (rawProvider === 'adsense' && adsenseClient && adsenseSlot) {
    provider = 'adsense';
  } else if (rawProvider === 'monetag' && monetagDirectLink) {
    provider = 'monetag';
  } else if (adsenseClient && adsenseSlot) {
    provider = 'adsense';
  } else if (monetagDirectLink) {
    provider = 'monetag';
  }

  return {
    provider,
    adsenseClient,
    adsenseSlot,
    monetagDirectLink,
  };
}

/** Detect if running inside the Capacitor Android/iOS native shell */
export function isCapacitorNative(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string } })
    .Capacitor;
  if (cap?.isNativePlatform && typeof cap.isNativePlatform === 'function') {
    try {
      return cap.isNativePlatform();
    } catch {
      return false;
    }
  }
  if (cap?.getPlatform && typeof cap.getPlatform === 'function') {
    const p = cap.getPlatform();
    return p === 'android' || p === 'ios';
  }
  return false;
}

/** Detect if running as an installed standalone PWA on mobile or desktop */
export function isStandalonePWA(): boolean {
  if (typeof window === 'undefined') return false;
  const displayModeStandalone =
    typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches;
  const iosStandalone = (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  const androidTWA = document.referrer.startsWith('android-app://');
  return displayModeStandalone || iosStandalone || androidTWA;
}

export function isInsideApp(): boolean {
  return isCapacitorNative() || isStandalonePWA();
}

/**
 * Detects Android System WebView / Capacitor APK shell where <a download href="blob:...">
 * is silently ignored by the WebView engine.
 */
export function isAndroidWebView(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  if (isCapacitorNative()) return true;
  const ua = navigator.userAgent || '';
  return /Android/i.test(ua) && (/;\s*wv\)/i.test(ua) || /Version\/\d/i.test(ua));
}

export function isIOSDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return /iphone|ipad|ipod/.test(window.navigator.userAgent.toLowerCase());
}

/**
 * Lightweight semantic version comparison.
 * Returns true if `remote` is strictly newer than `local` (e.g. "1.1.0" > "1.0.0").
 */
export function isNewerVersion(remote: string, local: string): boolean {
  const parse = (v: string) =>
    v
      .trim()
      .replace(/^v/i, '')
      .split('-')[0]
      .split('.')
      .map((part) => {
        const n = Number.parseInt(part, 10);
        return Number.isFinite(n) && n >= 0 ? n : 0;
      });

  const r = parse(remote);
  const l = parse(local);
  const len = Math.max(r.length, l.length, 3);

  for (let i = 0; i < len; i++) {
    const rv = r[i] ?? 0;
    const lv = l[i] ?? 0;
    if (rv > lv) return true;
    if (rv < lv) return false;
  }
  return false;
}

export function sanitizeManifest(raw: unknown): AppVersionManifest | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const version = typeof obj.version === 'string' ? obj.version.trim() : '';
  const apkUrl = typeof obj.apkUrl === 'string' ? obj.apkUrl.trim() : '';
  if (!version || !apkUrl) return null;

  // Enforce HTTPS, HTTP, or safe same-origin relative path (e.g. /pixeldrop.apk)
  const isSafeRelative = apkUrl.startsWith('/') && !apkUrl.startsWith('//');
  if (!isSafeRelative && !apkUrl.startsWith('https://') && !apkUrl.startsWith('http://')) {
    return null;
  }

  const changelog = Array.isArray(obj.changelog)
    ? obj.changelog.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    : [];

  return {
    version,
    apkUrl,
    changelog,
    forceUpdate: obj.forceUpdate === true,
    releaseDate: typeof obj.releaseDate === 'string' ? obj.releaseDate : undefined,
  };
}
