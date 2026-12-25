import JSZip from 'jszip';
import { Wallpaper, DownloadResolution, DetectedDeviceType, DeviceMode } from '../types';
import { isAndroidWebView } from './appRuntime';
import {
  applySmartSharpen,
  ENHANCED_CANVAS_FILTER,
  ENHANCED_JPEG_QUALITY,
  enhanceImageBlobInPlace,
} from './imageEnhancer';

const MOBILE_MAX_DIMENSION = 2560; // Razor-sharp on 1080p/1440p AMOLED phones while safe for GPU/WallpaperManager

export interface DetectedScreenSize {
  width: number;
  height: number;
  label: string;
  deviceLabel: string;
}

/**
 * Automatically detects the visitor's real physical screen resolution
 * (CSS screen dimensions × devicePixelRatio, capped cleanly at 3840px max side
 * and snapped to crisp standard screen profiles when within ~3%).
 */
export function getDetectedScreenSize(): DetectedScreenSize {
  const device = detectDeviceType();
  const deviceLabel = device === 'phone' ? 'Phone' : device === 'tablet' ? 'Tablet' : 'PC';
  if (typeof window === 'undefined' || !window.screen) {
    return { width: 1920, height: 1080, label: '1920×1080', deviceLabel };
  }

  const dpr = Math.min(Math.max(window.devicePixelRatio || 1, 1), 3);
  let w = Math.round((window.screen.width || 1920) * dpr);
  let h = Math.round((window.screen.height || 1080) * dpr);

  // Guard against degenerate/sandboxed iframes
  if (w < 320 || h < 320) {
    return device === 'phone'
      ? { width: 1080, height: 1920, label: '1080×1920', deviceLabel }
      : { width: 1920, height: 1080, label: '1920×1080', deviceLabel };
  }

  // Cap longest side at 3840px (4K) so canvas export stays instantaneous
  const maxSide = Math.max(w, h);
  if (maxSide > 3840) {
    const scale = 3840 / maxSide;
    w = Math.round(w * scale);
    h = Math.round(h * scale);
  }

  // Snap near-standard resolutions so labels read cleanly (e.g. 1920×1080 instead of 1919×1079)
  const standards: Array<[number, number]> = [
    [1920, 1080],
    [2560, 1440],
    [3840, 2160],
    [1366, 768],
    [1440, 900],
    [1536, 864],
    [2880, 1800],
    [1080, 1920],
    [1080, 2340],
    [1080, 2400],
    [1170, 2532],
    [1179, 2556],
    [1284, 2778],
    [1290, 2796],
    [1440, 3200],
    [2048, 2732],
    [2732, 2048],
  ];
  for (const [sw, sh] of standards) {
    if (Math.abs(w - sw) <= 28 && Math.abs(h - sh) <= 28) {
      w = sw;
      h = sh;
      break;
    }
  }

  // Ensure even dimensions
  w = Math.max(2, Math.round(w / 2) * 2);
  h = Math.max(2, Math.round(h / 2) * 2);

  return { width: w, height: h, label: `${w}×${h}`, deviceLabel };
}

/**
 * Builds a direct Pinterest Pin creation share link (opens safely in a new tab via anchor tag).
 */
export function buildPinterestShareUrl(wallpaper: Wallpaper, pageUrl?: string): string {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://pixeldrop-orcin.vercel.app';
  const sharePage =
    pageUrl ||
    `${origin}/?wallpaper=${encodeURIComponent(wallpaper.id)}`;
  const media =
    wallpaper.thumbUrl ||
    wallpaper.rawSrc?.large ||
    wallpaper.imageUrl ||
    wallpaper.fullUrl ||
    wallpaper.url ||
    '';
  const description = `${wallpaper.title || 'Ultra HD Wallpaper'} — Free download for Desktop & Mobile on PixelDrop`;
  return `https://pinterest.com/pin/create/button/?url=${encodeURIComponent(
    sharePage
  )}&media=${encodeURIComponent(media)}&description=${encodeURIComponent(description)}`;
}

/**
 * Automatically detects whether the visitor is using a Phone, Tablet, or PC/Desktop.
 */
export function detectDeviceType(): DetectedDeviceType {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent || '';
  const width = window.innerWidth || screen?.width || 1280;
  const maxTouchPoints = navigator.maxTouchPoints || 0;

  // Explicit iPad / Android tablet detection (including iPadOS Safari reporting Macintosh + multi-touch)
  const isIpad = /iPad/i.test(ua) || (/Macintosh/i.test(ua) && maxTouchPoints > 1);
  const isAndroidTablet = /Android/i.test(ua) && !/Mobile/i.test(ua);
  const isGenericTablet = /Tablet|PlayBook|Silk|Kindle/i.test(ua);

  if (isIpad || isAndroidTablet || isGenericTablet) {
    return 'tablet';
  }

  // Smartphones
  if (/Android.*Mobile|iPhone|iPod|BlackBerry|IEMobile|Opera Mini|Windows Phone/i.test(ua)) {
    return 'phone';
  }

  // Fallback viewport heuristic
  if (width < 768) return 'phone';
  if (width >= 768 && width <= 1180 && maxTouchPoints > 0) return 'tablet';
  return 'desktop';
}

export function getDeviceModeFromDevice(device: DetectedDeviceType): DeviceMode {
  if (device === 'phone') return 'phone';
  if (device === 'tablet') return 'tablet';
  return 'desktop';
}

/**
 * Detects whether the current visitor is on a phone / small touch screen
 * where 4K/8K raw wallpapers often fail to apply or crash gallery pickers.
 */
export function isMobileDevice(): boolean {
  return detectDeviceType() === 'phone';
}

export function getDefaultDownloadResolution(): DownloadResolution {
  return 'original';
}

/**
 * Picks a mid/large fallback image URL (1280px-1920px range) in case a raw 4K/8K
 * file is oversized (>4.2MB) or unavailable on upstream CDNs.
 */
export function getPhoneSafeFallbackUrl(wallpaper: Wallpaper | any): string {
  if (!wallpaper) return '';
  const candidates = [
    wallpaper.rawSrc?.large,
    wallpaper.src?.large,
    wallpaper.rawSrc?.medium,
    wallpaper.src?.medium,
    wallpaper.imageUrl,
    wallpaper.thumbUrl,
    wallpaper.thumbnail,
    wallpaper.url,
  ];
  for (const c of candidates) {
    if (c && typeof c === 'string' && c.trim().startsWith('http')) {
      const trimmed = c.trim();
      if (trimmed.includes('images.pexels.com')) {
        return `${trimmed.split('?')[0]}?cs=tinysrgb&w=2560&q=100`;
      }
      if (trimmed.includes('images.unsplash.com')) {
        return `${trimmed.split('?')[0]}?w=2560&fm=jpg&q=100`;
      }
      if (trimmed.includes('i.pinimg.com')) {
        return trimmed.replace(/\/(170x|236x|474x)\//i, '/originals/');
      }
      return trimmed;
    }
  }
  return '';
}

/**
 * Extracts the authentic high-resolution URL tuned to the selected resolution profile.
 * - 'original' / 'desktop' / '4k': Full 4K/UHD master fidelity
 * - 'mobile': Crisp Full HD+ (<= 1440px-1920px) universal JPEG so every phone sets it reliably
 * - 'tablet': 2048x1536 Retina quality
 */
export function getOriginalHighResUrl(
  wallpaper: Wallpaper | any,
  resolution: DownloadResolution = 'original'
): string {
  if (!wallpaper) return '';

  const knownThumbnails = new Set(
    [
      wallpaper.thumbnail,
      wallpaper.thumbUrl,
      wallpaper.rawSrc?.small,
      wallpaper.rawSrc?.tiny,
      wallpaper.rawSrc?.medium,
      wallpaper.src?.small,
      wallpaper.src?.tiny,
      wallpaper.src?.medium,
    ].filter(Boolean)
  );

  // Ordered candidate list: Highest fidelity first (unless mobile prefers large/original safely)
  const candidates: (string | undefined)[] = [
    wallpaper.url,
    wallpaper.rawSrc?.original,
    wallpaper.src?.original,
    wallpaper.fullUrl,
    wallpaper.rawSrc?.large2x,
    wallpaper.src?.large2x,
    wallpaper.rawSrc?.large,
    wallpaper.src?.large,
  ];

  let chosenUrl = '';
  for (const candidate of candidates) {
    if (!candidate || typeof candidate !== 'string') continue;
    const trimmed = candidate.trim();
    if (!trimmed) continue;

    if (knownThumbnails.has(trimmed)) continue;

    const isSmallUrl =
      trimmed.includes('_150.png') ||
      trimmed.includes('_150.jpg') ||
      trimmed.includes('_640.png') ||
      trimmed.includes('_640.jpg') ||
      trimmed.includes('/previewURL') ||
      trimmed.includes('thumbs.wallhaven.cc/small') ||
      trimmed.includes('h=130') ||
      trimmed.includes('w=280') ||
      trimmed.includes('h=200');

    if (isSmallUrl) continue;

    chosenUrl = trimmed;
    break;
  }

  if (!chosenUrl) {
    chosenUrl = wallpaper.url || wallpaper.fullUrl || wallpaper.rawSrc?.original || '';
  }

  // Provider-specific resolution handling (never use auto=compress — it crushes files down to ~350KB!)
  // 1. Pexels
  if (chosenUrl.includes('images.pexels.com')) {
    const cleanBase = chosenUrl.split('?')[0];
    if (resolution === 'mobile' || resolution === 'fhd' || resolution === 'qhd') {
      return `${cleanBase}?cs=tinysrgb&w=2560&q=100`;
    }
    if (resolution === 'desktop' || resolution === '4k') {
      return `${cleanBase}?cs=tinysrgb&fit=crop&w=3840&h=2160&q=100`;
    }
    if (resolution === 'tablet') {
      return `${cleanBase}?cs=tinysrgb&fit=crop&w=2560&h=1920&q=100`;
    }
    return cleanBase;
  }

  // 2. Unsplash (Strictly enforce fm=jpg and q=100 for 1.5–3.5 MB crisp detail)
  if (chosenUrl.includes('images.unsplash.com')) {
    const cleanBase = chosenUrl.split('?')[0];
    if (resolution === 'mobile' || resolution === 'fhd' || resolution === 'qhd') {
      return `${cleanBase}?w=2560&fm=jpg&q=100`;
    }
    if (resolution === 'desktop' || resolution === '4k') {
      return `${cleanBase}?fit=crop&w=3840&h=2160&q=100&fm=jpg`;
    }
    if (resolution === 'tablet') {
      return `${cleanBase}?fit=crop&w=2560&h=1920&q=100&fm=jpg`;
    }
    const search = chosenUrl.includes('?') ? chosenUrl.split('?')[1] : '';
    const params = new URLSearchParams(search);
    params.delete('w');
    params.delete('h');
    params.delete('fit');
    params.delete('crop');
    params.delete('auto');
    params.set('fm', 'jpg');
    params.set('q', '100');
    return `${cleanBase}?${params.toString()}`;
  }

  // 3. Pinterest: always request full /originals/ master first
  if (chosenUrl.includes('i.pinimg.com')) {
    return chosenUrl.replace(/\/(170x|236x|474x|736x)\//i, '/originals/');
  }

  // 4. Wallhaven & Pixabay (canvas downscaling handles mobile/fhd/qhd size caps smoothly)
  return chosenUrl;
}

/**
 * Converts any fetched image Blob into a 100% compliant Baseline JPEG scaled to fit
 * safely within `maxDimension` (default 1920px longest side).
 * Prevents 4K/8K PNG/WebP wallpaper crashes on Android (Samsung, Xiaomi, Pixel) & iPhone.
 */
export async function convertBlobToPhoneSafeJpeg(
  rawBlob: Blob,
  maxDimension: number = MOBILE_MAX_DIMENSION
): Promise<Blob> {
  if (typeof document === 'undefined') {
    return rawBlob;
  }

  const pickOutputMime = (w: number, h: number): 'image/png' | 'image/jpeg' =>
    w * h <= 4_500_000 ? 'image/png' : 'image/jpeg';

  const computeTargetSize = (w: number, h: number) => {
    if (!w || !h) return { width: 1080, height: 1920 };
    const longest = Math.max(w, h);
    if (longest <= maxDimension) {
      return { width: w, height: h };
    }
    const scale = maxDimension / longest;
    return {
      width: Math.max(1, Math.round(w * scale)),
      height: Math.max(1, Math.round(h * scale)),
    };
  };

  // Fast path: createImageBitmap with native resizeWidth/resizeHeight avoids allocating giant 4K/8K canvases
  if (typeof createImageBitmap === 'function') {
    try {
      const probeBitmap = await createImageBitmap(rawBlob);
      const { width, height } = computeTargetSize(probeBitmap.width, probeBitmap.height);
      const needsResize = width !== probeBitmap.width || height !== probeBitmap.height;

      let drawBitmap = probeBitmap;
      if (needsResize) {
        try {
          const resized = await createImageBitmap(rawBlob, {
            resizeWidth: width,
            resizeHeight: height,
            resizeQuality: 'high',
          });
          probeBitmap.close();
          drawBitmap = resized;
        } catch {
          // Older Safari/WebKit doesn't support resizeWidth options; fall back to canvas drawImage scaling
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        try { ctx.filter = ENHANCED_CANVAS_FILTER; } catch { /* ignore */ }
        ctx.drawImage(drawBitmap, 0, 0, width, height);
        drawBitmap.close();
        try { ctx.filter = 'none'; } catch { /* ignore */ }
        applySmartSharpen(ctx, width, height);

        const outMime = pickOutputMime(width, height);
        const encoded = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(
            (b) => resolve(b),
            outMime,
            outMime === 'image/jpeg' ? ENHANCED_JPEG_QUALITY : undefined
          )
        );
        if (encoded && encoded.size > 0) {
          // Never return a heavily compressed result smaller than a pristine source when no resize occurred
          if (!needsResize && encoded.size < rawBlob.size * 0.75) {
            return rawBlob;
          }
          return encoded;
        }
      } else {
        drawBitmap.close();
      }
    } catch {
      // Fallback to standard Image decode below
    }
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objUrl = URL.createObjectURL(rawBlob);

    img.onload = () => {
      try {
        const { width, height } = computeTargetSize(img.naturalWidth, img.naturalHeight);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          try { ctx.filter = ENHANCED_CANVAS_FILTER; } catch { /* ignore */ }
          ctx.drawImage(img, 0, 0, width, height);
          try { ctx.filter = 'none'; } catch { /* ignore */ }
          applySmartSharpen(ctx, width, height);
          const outMime = pickOutputMime(width, height);
          canvas.toBlob(
            (convertedBlob) => {
              URL.revokeObjectURL(objUrl);
              if (convertedBlob && convertedBlob.size > 0) {
                resolve(convertedBlob);
              } else {
                resolve(rawBlob);
              }
            },
            outMime,
            outMime === 'image/jpeg' ? ENHANCED_JPEG_QUALITY : undefined
          );
          return;
        }
      } catch {
        // Canvas fallback
      }
      URL.revokeObjectURL(objUrl);
      resolve(new Blob([rawBlob], { type: 'image/jpeg' }));
    };

    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      resolve(new Blob([rawBlob], { type: 'image/jpeg' }));
    };

    img.src = objUrl;
  });
}

/**
 * Center-crops (object-fit: cover) any image Blob to exact target dimensions
 * and outputs a clean high-quality Baseline JPEG (0.93 quality).
 */
export async function cropBlobToExactSize(
  rawBlob: Blob,
  targetW: number,
  targetH: number
): Promise<Blob> {
  if (typeof document === 'undefined' || targetW <= 0 || targetH <= 0) {
    return new Blob([rawBlob], { type: 'image/jpeg' });
  }

  const drawCover = (
    ctx: CanvasRenderingContext2D,
    source: CanvasImageSource,
    srcW: number,
    srcH: number
  ) => {
    const srcRatio = srcW / srcH;
    const dstRatio = targetW / targetH;
    let sx = 0;
    let sy = 0;
    let sw = srcW;
    let sh = srcH;
    if (srcRatio > dstRatio) {
      sw = Math.round(srcH * dstRatio);
      sx = Math.round((srcW - sw) / 2);
    } else if (srcRatio < dstRatio) {
      sh = Math.round(srcW / dstRatio);
      sy = Math.round((srcH - sh) / 2);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    try { ctx.filter = ENHANCED_CANVAS_FILTER; } catch { /* ignore */ }
    ctx.drawImage(source, sx, sy, sw, sh, 0, 0, targetW, targetH);
    try { ctx.filter = 'none'; } catch { /* ignore */ }
    applySmartSharpen(ctx, targetW, targetH);
  };

  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(rawBlob);
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        drawCover(ctx, bitmap, bitmap.width, bitmap.height);
        bitmap.close();
        const outMime = targetW * targetH <= 4_500_000 ? 'image/png' : 'image/jpeg';
        const encoded = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(
            (b) => resolve(b),
            outMime,
            outMime === 'image/jpeg' ? ENHANCED_JPEG_QUALITY : undefined
          )
        );
        if (encoded && encoded.size > 0) return encoded;
      } else {
        bitmap.close();
      }
    } catch {
      // Fallback to Image decode below
    }
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objUrl = URL.createObjectURL(rawBlob);
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          drawCover(ctx, img, img.naturalWidth, img.naturalHeight);
          const outMime = targetW * targetH <= 4_500_000 ? 'image/png' : 'image/jpeg';
          canvas.toBlob(
            (convertedBlob) => {
              URL.revokeObjectURL(objUrl);
              resolve(convertedBlob && convertedBlob.size > 0 ? convertedBlob : rawBlob);
            },
            outMime,
            outMime === 'image/jpeg' ? ENHANCED_JPEG_QUALITY : undefined
          );
          return;
        }
      } catch {
        // Fallback below
      }
      URL.revokeObjectURL(objUrl);
      resolve(rawBlob);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      resolve(rawBlob);
    };
    img.src = objUrl;
  });
}

const activeDownloadKeys = new Map<string, number>();

/**
 * Saves a generated Blob reliably across desktop browsers, mobile browsers, and Android APK WebViews.
 * Android System WebView ignores <a download href="blob:...">, so inside WebView/Capacitor we use
 * native Web Share (Save to Gallery / Set Wallpaper) or fall back to a real HTTPS download URL.
 */
async function triggerBlobSave(
  blob: Blob,
  filename: string,
  directHttpFallbackUrl?: string
): Promise<'shared' | 'downloaded' | 'redirected' | 'cancelled'> {
  if (isAndroidWebView()) {
    const fileType = blob.type || (filename.toLowerCase().endsWith('.zip') ? 'application/zip' : 'image/jpeg');
    try {
      const file = new File([blob], filename, { type: fileType, lastModified: Date.now() });
      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: filename,
          files: [file],
        });
        return 'shared';
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return 'cancelled';
      // Fall through to real HTTPS URL fallback below
    }

    if (directHttpFallbackUrl) {
      const absoluteUrl = directHttpFallbackUrl.startsWith('http')
        ? directHttpFallbackUrl
        : `${window.location.origin}${directHttpFallbackUrl}`;
      // Use direct navigation so Android WebView's DownloadListener / system browser receives a real HTTPS attachment URL
      const extLink = document.createElement('a');
      extLink.href = absoluteUrl;
      extLink.target = '_blank';
      extLink.rel = 'noopener noreferrer';
      extLink.style.display = 'none';
      document.body.appendChild(extLink);
      extLink.click();
      document.body.removeChild(extLink);
      return 'redirected';
    }
  }

  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
  return 'downloaded';
}

/**
 * Downloads the wallpaper through /api/download.
 * Supports exact screen size center-crop ('screen') as well as Mobile HD, 1080p, QHD, 4K, and Original.
 */
export async function downloadWallpaperDirectly(
  wallpaper: Wallpaper,
  resolution: DownloadResolution = getDefaultDownloadResolution(),
  onProgress?: (status: string) => void
): Promise<void> {
  const dedupeKey = `${wallpaper?.id || wallpaper?.url || 'unknown'}|${resolution}`;
  const now = Date.now();
  const lastStarted = activeDownloadKeys.get(dedupeKey);
  if (lastStarted && now - lastStarted < 2000) {
    return;
  }
  activeDownloadKeys.set(dedupeKey, now);
  setTimeout(() => {
    if (activeDownloadKeys.get(dedupeKey) === now) {
      activeDownloadKeys.delete(dedupeKey);
    }
  }, 2000);

  const isScreenProfile = resolution === 'screen';
  const detectedScreen = isScreenProfile ? getDetectedScreenSize() : null;
  const isPhoneProfile = resolution === 'mobile';
  const maxDimensionForProfile =
    resolution === 'mobile'
      ? MOBILE_MAX_DIMENSION
      : resolution === 'fhd'
      ? 1920
      : resolution === 'qhd'
      ? 2560
      : isScreenProfile && detectedScreen
      ? Math.max(detectedScreen.width, detectedScreen.height)
      : 0;
  const shouldOptimizeJpeg = !isScreenProfile && maxDimensionForProfile > 0;

  const targetUrl = getOriginalHighResUrl(wallpaper, isScreenProfile ? 'original' : resolution);
  const fallbackUrl = getPhoneSafeFallbackUrl(wallpaper);

  if (!targetUrl && !fallbackUrl) {
    console.error('No wallpaper URL available for download.');
    return;
  }

  const cleanId = String(wallpaper.id || 'wallpaper').replace(
    /^pexels-|^pixabay-|^wallhaven-|^unsplash-|^pinterest-rss-|^pinterest-|^pd-[a-d]-/,
    ''
  );
  const rawExt = (targetUrl || fallbackUrl).toLowerCase().includes('.png') ? '.png' : '.jpg';
  let filename =
    isScreenProfile && detectedScreen
      ? `PixelDrop-${detectedScreen.width}x${detectedScreen.height}-${cleanId}.jpg`
      : isPhoneProfile
      ? `PixelDrop-Mobile-HD-${cleanId}.jpg`
      : resolution === 'fhd'
      ? `PixelDrop-1080p-${cleanId}.jpg`
      : resolution === 'qhd'
      ? `PixelDrop-2K-QHD-${cleanId}.jpg`
      : resolution === 'original'
      ? `PixelDrop-4K-${cleanId}${rawExt}`
      : `PixelDrop-4K-${cleanId}-${resolution}${rawExt}`;

  onProgress?.(
    isScreenProfile && detectedScreen
      ? `Fitting to your screen (${detectedScreen.label})...`
      : shouldOptimizeJpeg
      ? `Preparing ${resolution === 'mobile' ? 'Mobile HD' : resolution === 'fhd' ? 'Full HD 1080p' : 'QHD 2K'} image...`
      : 'Contacting high-speed download proxy...'
  );

  const primaryUrl = targetUrl || fallbackUrl;
  const fallbackParam = fallbackUrl && fallbackUrl !== primaryUrl ? `&fallback=${encodeURIComponent(fallbackUrl)}` : '';
  const mobileParam = isPhoneProfile ? '&mobile=1' : '';
  // Always fetch at least 2560px–3840px master from the proxy so client crop/enhance has full real detail (supersampling)
  const sourceFetchMaxW = maxDimensionForProfile > 0 ? Math.max(maxDimensionForProfile, 2560) : 0;
  const maxWParam = sourceFetchMaxW > 0 ? `&maxw=${sourceFetchMaxW}` : '';
  const proxyUrl = `/api/download?url=${encodeURIComponent(primaryUrl)}${fallbackParam}${mobileParam}${maxWParam}&filename=${encodeURIComponent(filename)}`;

  const inAndroidApk = isAndroidWebView();
  const absoluteProxyUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${proxyUrl}` : proxyUrl;

  try {
    const response = await fetch(proxyUrl);
    if (response.ok) {
      const rawBlob = await response.blob();
      if (rawBlob.size > 0) {
        if (isScreenProfile && detectedScreen) {
          onProgress?.(`Cropping exact ${detectedScreen.label} HD...`);
          const cropped = await cropBlobToExactSize(rawBlob, detectedScreen.width, detectedScreen.height);
          const finalMime = cropped.type || 'image/png';
          const outName = filename.replace(/\.[a-zA-Z0-9]+$/, finalMime.includes('png') ? '.png' : '.jpg');
          const outcome = await triggerBlobSave(cropped, outName, absoluteProxyUrl);
          onProgress?.(
            outcome === 'cancelled'
              ? 'Save cancelled'
              : outcome === 'redirected'
              ? 'Opening download in browser...'
              : `Saved ${detectedScreen.label} wallpaper!`
          );
          return;
        }

        if (shouldOptimizeJpeg) {
          onProgress?.(
            resolution === 'mobile'
              ? 'Optimizing high-detail Mobile HD...'
              : `Sizing ${resolution === 'qhd' ? '2K QHD' : '1080p Full HD'} lossless...`
          );
          const safeBlob = await convertBlobToPhoneSafeJpeg(rawBlob, maxDimensionForProfile);
          const finalMime = safeBlob.type || 'image/png';
          const outName = filename.replace(/\.[a-zA-Z0-9]+$/, finalMime.includes('png') ? '.png' : '.jpg');
          const outcome = await triggerBlobSave(safeBlob, outName, absoluteProxyUrl);
          onProgress?.(
            outcome === 'cancelled'
              ? 'Save cancelled'
              : outcome === 'redirected'
              ? 'Opening download in browser...'
              : resolution === 'mobile'
              ? 'Saved Mobile HD wallpaper!'
              : resolution === 'fhd'
              ? 'Saved Full HD 1080p wallpaper!'
              : 'Saved QHD 2K wallpaper!'
          );
          return;
        }

        const disposition = response.headers.get('content-disposition');
        if (disposition && disposition.includes('filename=')) {
          const match = disposition.match(/filename="?([^";]+)"?/);
          if (match && match[1]) {
            try {
              filename = decodeURIComponent(match[1]);
            } catch {
              filename = match[1];
            }
          }
        }

        const headerType = response.headers.get('content-type') || '';
        const isPng = headerType.includes('png');
        const isWebp = headerType.includes('webp');
        let finalBlob: Blob = new Blob([rawBlob], {
          type: isPng ? 'image/png' : isWebp ? 'image/webp' : 'image/jpeg',
        });

        // For true high-res originals (>= 900 KB JPG/PNG), keep untouched master bytes so detail is never lost!
        // For smaller compressed sources (< 900 KB) or WebP, enhance losslessly to PNG so sharpness & details stay rich.
        if (isWebp || (!isPng && rawBlob.size < 900_000)) {
          onProgress?.('Enhancing clarity & sharpness...');
          const enhancedBlob = await enhanceImageBlobInPlace(rawBlob, 'image/png');
          if (enhancedBlob && enhancedBlob.size > rawBlob.size * 0.85) {
            finalBlob = enhancedBlob;
          }
        } else if (isPng) {
          onProgress?.('Saving lossless master PNG...');
        } else {
          onProgress?.('Saving full-detail master...');
        }

        const finalMime = finalBlob.type || 'image/jpeg';
        const correctExt = finalMime.includes('png') ? '.png' : finalMime.includes('webp') ? '.webp' : '.jpg';
        filename = filename.replace(/\.[a-zA-Z0-9]+$/, '') + correctExt;
        const outcome = await triggerBlobSave(finalBlob, filename, absoluteProxyUrl);
        onProgress?.(
          outcome === 'cancelled'
            ? 'Save cancelled'
            : outcome === 'redirected'
            ? 'Opening download in browser...'
            : 'Download complete!'
        );
        return;
      }
    } else {
      console.warn(`[Download Helper] Proxy returned HTTP ${response.status}, trying direct proxy stream...`);
    }
  } catch (fetchErr) {
    console.warn('[Download Helper] Blob fetch failed, triggering proxy download stream:', fetchErr);
  }

  // Fallback: Direct HTTPS Proxy Link Trigger (works in both browsers & Android WebView)
  onProgress?.(inAndroidApk ? 'Opening direct download...' : 'Starting download stream...');
  const streamUrl =
    (shouldOptimizeJpeg || isScreenProfile) && fallbackUrl
      ? `/api/download?url=${encodeURIComponent(fallbackUrl)}${mobileParam}${maxWParam}&filename=${encodeURIComponent(filename)}`
      : proxyUrl;

  const absoluteStreamUrl =
    typeof window !== 'undefined' && !streamUrl.startsWith('http')
      ? `${window.location.origin}${streamUrl}`
      : streamUrl;

  const proxyLink = document.createElement('a');
  proxyLink.href = absoluteStreamUrl;
  if (inAndroidApk) {
    proxyLink.target = '_blank';
    proxyLink.rel = 'noopener noreferrer';
  } else {
    proxyLink.download = filename;
  }
  proxyLink.style.display = 'none';
  document.body.appendChild(proxyLink);
  proxyLink.click();
  document.body.removeChild(proxyLink);

  onProgress?.('Download initiated!');
}

/**
 * Bundles up to 10 wallpapers from the active theme/search into a single client-side ZIP file
 * sized cleanly for the user's screen so Vercel serverless payload limits are never exceeded.
 */
export async function downloadWallpaperPackZip(
  wallpapers: Wallpaper[],
  packLabel: string,
  onProgress?: (completed: number, total: number) => void
): Promise<{ savedCount: number; filename: string }> {
  const selected = wallpapers.slice(0, 10);
  if (selected.length === 0) {
    throw new Error('No wallpapers available to pack');
  }

  const detectedScreen = getDetectedScreenSize();
  const maxSide = Math.max(Math.max(detectedScreen.width, detectedScreen.height), 2560);
  const zip = new JSZip();
  const slug = (packLabel || 'pixeldrop')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'pack';
  const folder = zip.folder(`pixeldrop-${slug}`);
  let completed = 0;
  let savedCount = 0;

  const concurrency = 3;
  let cursor = 0;

  const worker = async () => {
    while (cursor < selected.length) {
      const idx = cursor++;
      const wp = selected[idx];
      const primaryUrl = getOriginalHighResUrl(wp, 'qhd') || getPhoneSafeFallbackUrl(wp);
      const fallbackUrl = getPhoneSafeFallbackUrl(wp);
      const cleanId = String(wp.id || idx + 1).replace(
        /^pexels-|^pixabay-|^wallhaven-|^unsplash-|^pinterest-rss-|^pinterest-|^pd-[a-d]-/,
        ''
      );
      const baseItemName = `${String(idx + 1).padStart(2, '0')}-${slug}-${cleanId}`;
      const fallbackParam =
        fallbackUrl && fallbackUrl !== primaryUrl
          ? `&fallback=${encodeURIComponent(fallbackUrl)}`
          : '';
      const proxyUrl = `/api/download?url=${encodeURIComponent(
        primaryUrl || fallbackUrl
      )}${fallbackParam}&maxw=${maxSide}&filename=${encodeURIComponent(`${baseItemName}.jpg`)}`;

      try {
        const res = await fetch(proxyUrl);
        if (res.ok) {
          const rawBlob = await res.blob();
          if (rawBlob.size > 0) {
            const sizedBlob = await cropBlobToExactSize(
              rawBlob,
              detectedScreen.width,
              detectedScreen.height
            );
            const ext = (sizedBlob.type || '').includes('png') ? '.png' : '.jpg';
            const buf = await sizedBlob.arrayBuffer();
            folder?.file(`${baseItemName}${ext}`, buf);
            savedCount++;
          }
        }
      } catch {
        // Skip failed item and keep packing the rest cleanly
      } finally {
        completed++;
        onProgress?.(completed, selected.length);
      }
    }
  };

  await Promise.all(Array.from({ length: Math.min(concurrency, selected.length) }, () => worker()));

  if (savedCount === 0) {
    throw new Error('Could not fetch wallpapers for ZIP pack');
  }

  const readme = `PixelDrop Wallpaper Pack: ${packLabel}\nResolution: ${detectedScreen.label}\nCount: ${savedCount} wallpapers\nSource: https://pixeldrop-orcin.vercel.app/\n`;
  folder?.file('README.txt', readme);

  const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
  const filename = `PixelDrop-${slug}-${savedCount}-Pack-${detectedScreen.width}x${detectedScreen.height}.zip`;
  await triggerBlobSave(zipBlob, filename);

  return { savedCount, filename };
}
