import { Wallpaper, DownloadResolution, DetectedDeviceType, DeviceMode } from '../types';

const MOBILE_MAX_DIMENSION = 1920; // Safe for all Android WallpaperManager / GPU textures & iOS Safari canvas limits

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
  const device = detectDeviceType();
  if (device === 'phone') return 'mobile';
  if (device === 'tablet') return 'tablet';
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
        return `${trimmed.split('?')[0]}?auto=compress&cs=tinysrgb&w=1440&q=90`;
      }
      if (trimmed.includes('images.unsplash.com')) {
        return `${trimmed.split('?')[0]}?w=1440&fm=jpg&q=90`;
      }
      if (trimmed.includes('i.pinimg.com')) {
        return trimmed.replace(/\/(170x|236x|474x|originals)\//i, '/736x/');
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

  // Provider-specific resolution handling
  // 1. Pexels
  if (chosenUrl.includes('images.pexels.com')) {
    const cleanBase = chosenUrl.split('?')[0];
    if (resolution === 'mobile') {
      return `${cleanBase}?auto=compress&cs=tinysrgb&w=1440&q=90`;
    }
    if (resolution === 'fhd') {
      return `${cleanBase}?auto=compress&cs=tinysrgb&w=1920&q=92`;
    }
    if (resolution === 'qhd') {
      return `${cleanBase}?auto=compress&cs=tinysrgb&w=2560&q=94`;
    }
    if (resolution === 'desktop' || resolution === '4k') {
      return `${cleanBase}?cs=tinysrgb&fit=crop&w=3840&h=2160&q=100`;
    }
    if (resolution === 'tablet') {
      return `${cleanBase}?cs=tinysrgb&fit=crop&w=2048&h=1536&q=100`;
    }
    return cleanBase;
  }

  // 2. Unsplash (Strictly enforce fm=jpg and remove auto=format to prevent AVIF/WebP issues)
  if (chosenUrl.includes('images.unsplash.com')) {
    const cleanBase = chosenUrl.split('?')[0];
    if (resolution === 'mobile') {
      return `${cleanBase}?w=1440&fm=jpg&q=90`;
    }
    if (resolution === 'fhd') {
      return `${cleanBase}?w=1920&fm=jpg&q=92`;
    }
    if (resolution === 'qhd') {
      return `${cleanBase}?w=2560&fm=jpg&q=94`;
    }
    if (resolution === 'desktop' || resolution === '4k') {
      return `${cleanBase}?fit=crop&w=3840&h=2160&q=100&fm=jpg`;
    }
    if (resolution === 'tablet') {
      return `${cleanBase}?fit=crop&w=2048&h=1536&q=100&fm=jpg`;
    }
    const search = chosenUrl.includes('?') ? chosenUrl.split('?')[1] : '';
    const params = new URLSearchParams(search);
    params.delete('w');
    params.delete('h');
    params.delete('fit');
    params.delete('crop');
    params.delete('auto');
    params.set('fm', 'jpg');
    params.set('q', '95');
    return `${cleanBase}?${params.toString()}`;
  }

  // 3. Wallhaven & Pixabay (canvas downscaling handles mobile/fhd/qhd size caps smoothly)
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
    return new Blob([rawBlob], { type: 'image/jpeg' });
  }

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
        ctx.drawImage(drawBitmap, 0, 0, width, height);
        drawBitmap.close();

        const encoded = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.92)
        );
        if (encoded && encoded.size > 0) {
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
          ctx.drawImage(img, 0, 0, width, height);
          canvas.toBlob(
            (convertedBlob) => {
              URL.revokeObjectURL(objUrl);
              if (convertedBlob && convertedBlob.size > 0) {
                resolve(convertedBlob);
              } else {
                resolve(new Blob([rawBlob], { type: 'image/jpeg' }));
              }
            },
            'image/jpeg',
            0.92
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

function triggerBlobSave(blob: Blob, filename: string): void {
  const blobUrl = URL.createObjectURL(blob);
  const trigger = () => {
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  trigger();

  // On mobile, if tab was backgrounded by a sponsor tab opening at tap time,
  // re-fire cleanly as soon as focus returns if needed, then revoke safely.
  if (typeof document !== 'undefined' && document.hidden) {
    const onReturn = () => {
      if (!document.hidden) {
        trigger();
        document.removeEventListener('visibilitychange', onReturn);
      }
    };
    document.addEventListener('visibilitychange', onReturn);
    setTimeout(() => document.removeEventListener('visibilitychange', onReturn), 45000);
  }

  setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
}

/**
 * Downloads the wallpaper through /api/download.
 * On mobile (or 'mobile' resolution), automatically enforces <= 1920px dimensions
 * and clean Baseline JPEG encoding so every phone applies the wallpaper smoothly.
 */
export async function downloadWallpaperDirectly(
  wallpaper: Wallpaper,
  resolution: DownloadResolution = getDefaultDownloadResolution(),
  onProgress?: (status: string) => void
): Promise<void> {
  const isPhoneProfile = resolution === 'mobile';
  const maxDimensionForProfile =
    resolution === 'mobile'
      ? MOBILE_MAX_DIMENSION
      : resolution === 'fhd'
      ? 1920
      : resolution === 'qhd'
      ? 2560
      : 0;
  const shouldOptimizeJpeg = maxDimensionForProfile > 0;

  const targetUrl = getOriginalHighResUrl(wallpaper, resolution);
  const fallbackUrl = getPhoneSafeFallbackUrl(wallpaper);

  if (!targetUrl && !fallbackUrl) {
    console.error('No wallpaper URL available for download.');
    return;
  }

  const cleanId = String(wallpaper.id || 'wallpaper').replace(
    /^pexels-|^pixabay-|^wallhaven-|^unsplash-|^pinterest-rss-|^pinterest-/,
    ''
  );
  const rawExt = (targetUrl || fallbackUrl).toLowerCase().includes('.png') ? '.png' : '.jpg';
  let filename = isPhoneProfile
    ? `PixelDrop-Mobile-HD-${cleanId}.jpg`
    : resolution === 'fhd'
    ? `PixelDrop-1080p-${cleanId}.jpg`
    : resolution === 'qhd'
    ? `PixelDrop-2K-QHD-${cleanId}.jpg`
    : resolution === 'original'
    ? `PixelDrop-4K-${cleanId}${rawExt}`
    : `PixelDrop-4K-${cleanId}-${resolution}${rawExt}`;

  onProgress?.(
    shouldOptimizeJpeg
      ? `Preparing ${resolution === 'mobile' ? 'Mobile HD' : resolution === 'fhd' ? 'Full HD 1080p' : 'QHD 2K'} image...`
      : 'Contacting high-speed download proxy...'
  );

  const primaryUrl = targetUrl || fallbackUrl;
  const fallbackParam = fallbackUrl && fallbackUrl !== primaryUrl ? `&fallback=${encodeURIComponent(fallbackUrl)}` : '';
  const mobileParam = isPhoneProfile ? '&mobile=1' : '';
  const maxWParam = maxDimensionForProfile > 0 ? `&maxw=${maxDimensionForProfile}` : '';
  const proxyUrl = `/api/download?url=${encodeURIComponent(primaryUrl)}${fallbackParam}${mobileParam}${maxWParam}&filename=${encodeURIComponent(filename)}`;

  try {
    const response = await fetch(proxyUrl);
    if (response.ok) {
      const rawBlob = await response.blob();
      if (rawBlob.size > 0) {
        if (shouldOptimizeJpeg) {
          onProgress?.(
            resolution === 'mobile'
              ? 'Optimizing phone-safe JPEG...'
              : `Sizing ${resolution === 'qhd' ? '2K QHD' : '1080p Full HD'} JPEG...`
          );
          const safeBlob = await convertBlobToPhoneSafeJpeg(rawBlob, maxDimensionForProfile);
          triggerBlobSave(safeBlob, filename);
          onProgress?.(
            resolution === 'mobile'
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
        const finalType = headerType.includes('png')
          ? 'image/png'
          : headerType.includes('webp')
          ? 'image/webp'
          : 'image/jpeg';

        const safeBlob = new Blob([rawBlob], { type: finalType });
        triggerBlobSave(safeBlob, filename);
        onProgress?.('Download complete (Full 4K Quality)!');
        return;
      }
    } else {
      console.warn(`[Download Helper] Proxy returned HTTP ${response.status}, trying direct proxy stream...`);
    }
  } catch (fetchErr) {
    console.warn('[Download Helper] Blob fetch failed, triggering proxy download stream:', fetchErr);
  }

  // Fallback: Direct Proxy Link Trigger
  onProgress?.('Starting download stream...');
  const streamUrl =
    shouldOptimizeJpeg && fallbackUrl
      ? `/api/download?url=${encodeURIComponent(fallbackUrl)}${mobileParam}${maxWParam}&filename=${encodeURIComponent(filename)}`
      : proxyUrl;

  const proxyLink = document.createElement('a');
  proxyLink.href = streamUrl;
  proxyLink.download = filename;
  proxyLink.style.display = 'none';
  document.body.appendChild(proxyLink);
  proxyLink.click();
  document.body.removeChild(proxyLink);

  onProgress?.('Download initiated!');
}
