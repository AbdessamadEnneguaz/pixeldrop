import { Wallpaper, WallpaperCategory } from '../types';

export interface CuratedChip {
  id: string;
  label: string;
  labelAr: string;
  emoji: string;
  category: WallpaperCategory;
  query: string;
}

export const CURATED_CHIPS: CuratedChip[] = [
  {
    id: 'trending',
    label: 'Trending',
    labelAr: 'الأكثر رواجاً',
    emoji: '🔥',
    category: 'trending',
    query: '',
  },
  {
    id: 'cars',
    label: 'Cars',
    labelAr: 'سيارات',
    emoji: '🚗',
    category: 'cars',
    query: 'dark luxury cars 4k wallpaper',
  },
  {
    id: 'anime',
    label: 'Anime',
    labelAr: 'أنمي',
    emoji: '🎌',
    category: 'anime',
    query: 'anime dark aesthetic wallpaper',
  },
  {
    id: 'bikes',
    label: 'Bikes',
    labelAr: 'دراجات',
    emoji: '🏍️',
    category: 'bikes',
    query: 'motogp sportbike 4k',
  },
  {
    id: 'dark-minimal',
    label: 'Dark Minimal',
    labelAr: 'داكن بسيط',
    emoji: '🌑',
    category: 'amoled',
    query: 'dark minimal aesthetic amoled wallpaper',
  },
  {
    id: 'samurai',
    label: 'Samurai',
    labelAr: 'ساموراي',
    emoji: '⚔️',
    category: 'samurai',
    query: 'samurai minimal dark wallpaper',
  },
  {
    id: 'setups',
    label: 'Setups',
    labelAr: 'إعدادات',
    emoji: '🖥️',
    category: 'tech',
    query: 'minimal dark desk setup 4k wallpaper',
  },
  {
    id: 'abstract',
    label: 'Abstract',
    labelAr: 'تجريدي',
    emoji: '🌌',
    category: 'abstract',
    query: 'abstract dark 3d 4k wallpaper',
  },
];

export const TRENDING_CURATED_QUERIES = [
  'dark luxury cars 4k wallpaper',
  'anime dark aesthetic wallpaper',
  'motogp sportbike 4k',
  'samurai minimal wallpaper',
] as const;

/**
 * Converts i.pinimg.com URLs to fast grid thumbnail sizes (/474x/ on mobile, /736x/ on desktop)
 * while never affecting the full-resolution /originals/ download URL.
 */
export function toPinterestGridThumb(
  url?: string | null,
  size: '474x' | '736x' = '736x'
): string | null {
  if (!url || typeof url !== 'string') return null;
  if (!url.includes('i.pinimg.com')) return url;
  return url.replace(/\/(originals|1200x|736x|564x|474x|236x|170x)\//i, `/${size}/`);
}

/**
 * Optimizes Unsplash thumbnail URLs for crisp, lightweight grid previews.
 */
export function toFastGridThumb(url?: string | null, isMobile = false): string | null {
  if (!url || typeof url !== 'string') return null;
  if (url.includes('i.pinimg.com')) {
    return toPinterestGridThumb(url, isMobile ? '474x' : '736x');
  }
  if (url.includes('images.unsplash.com')) {
    try {
      const parsed = new URL(url);
      parsed.searchParams.set('w', isMobile ? '480' : '680');
      parsed.searchParams.set('q', '75');
      parsed.searchParams.set('fm', 'webp');
      parsed.searchParams.set('fit', 'max');
      return parsed.toString();
    } catch {
      return url;
    }
  }
  return url;
}

/**
 * Returns true if a URL points to a full-resolution multi-MB master file
 * that should NOT be pulled inside small masonry grid cards.
 */
export function isHeavyOriginalUrl(url?: string | null): boolean {
  if (!url) return false;
  return (
    url.includes('i.pinimg.com/originals/') ||
    url.includes('w.wallhaven.cc/full/')
  );
}

/**
 * Upgrades i.pinimg.com URLs to /originals/ for full-resolution master downloads.
 */
export function toPinterestOriginalUrl(url?: string | null): string | null {
  if (!url || typeof url !== 'string') return null;
  if (!url.includes('i.pinimg.com')) return url;
  return url.replace(/\/(170x|236x|474x|736x|1200x)\//i, '/originals/');
}

/**
 * Interleaves arrays round-robin and deduplicates by id and URL
 * so the curated Trending feed mixes cars, anime, bikes, and samurai evenly.
 */
export function interleaveAndDedupeWallpapers(batches: Wallpaper[][]): Wallpaper[] {
  const seenIds = new Set<string>();
  const seenUrls = new Set<string>();
  const result: Wallpaper[] = [];

  const maxLen = batches.reduce((max, b) => Math.max(max, b.length), 0);
  for (let i = 0; i < maxLen; i++) {
    for (const batch of batches) {
      const item = batch[i];
      if (!item) continue;
      const keyUrl = (item.fullUrl || item.url || item.thumbUrl || '').toLowerCase();
      if (seenIds.has(item.id) || (keyUrl && seenUrls.has(keyUrl))) continue;
      seenIds.add(item.id);
      if (keyUrl) seenUrls.add(keyUrl);
      result.push(item);
    }
  }

  return result;
}

/**
 * Returns a clean concise aspect/resolution badge label for card hover overlay.
 */
export function getCardBadgeLabel(width: number, height: number): string {
  const maxDim = Math.max(width || 0, height || 0);
  const resTag =
    maxDim >= 3840 ? '4K' : maxDim >= 2560 ? '2K' : maxDim >= 1920 ? 'HD' : '';
  if (!width || !height) return resTag || 'HD';
  const ratio = width / height;
  const aspectTag =
    ratio <= 0.68 ? '9:16' : ratio >= 1.55 ? (ratio >= 2.1 ? '21:9' : '16:9') : ratio >= 0.9 && ratio <= 1.1 ? '1:1' : '';
  if (resTag && aspectTag) return `${resTag} · ${aspectTag}`;
  return resTag || aspectTag || `${width}×${height}`;
}
