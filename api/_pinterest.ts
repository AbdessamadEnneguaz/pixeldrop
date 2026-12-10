/**
 * Shared Pinterest Scraper & RSS Fetcher (No OAuth required)
 *
 * Method 1: Pinterest BaseSearchResource JSON API + __PWS_DATA__ HTML extraction
 * Method 2: Curated Public Board RSS Feeds (for trending/home feed or search fallback)
 *
 * Normalizes every pin with:
 * - thumbUrl: /736x/
 * - fullUrl: /originals/
 * - source: 'Pinterest'
 */

export interface PinterestWallpaperItem {
  id: string;
  url: string;
  thumbnail: string;
  fullUrl: string;
  thumbUrl: string;
  imageUrl: string;
  source: 'Pinterest';
  photographer: string;
  width: number;
  height: number;
  title: string;
  authorName: string;
  authorProfile: string;
  category: string;
  orientation: 'landscape' | 'portrait' | 'square';
  color: string;
  src: {
    original: string;
    large2x: string;
    large: string;
    medium: string;
    small: string;
    portrait: string;
    landscape: string;
    tiny: string;
  };
}

export interface PinterestFetchOptions {
  query?: string;
  category?: string;
  orientation?: string;
  page?: number;
  perPage?: number;
}

const DESKTOP_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

const CURATED_RSS_BOARDS = [
  'https://www.pinterest.com/unsplash/wallpapers.rss',
  'https://www.pinterest.com/unsplash/nature.rss',
  'https://www.pinterest.com/unsplash/architecture.rss',
];

const CATEGORY_TO_PINTEREST_QUERY: Record<string, string> = {
  all: 'aesthetic 4k wallpaper',
  trending: 'trending hd wallpaper',
  western: 'wild west desert cowboy sunset wallpaper',
  nature: 'nature mountain landscape 4k wallpaper',
  amoled: 'amoled black dark aesthetic wallpaper',
  dark: 'dark moody aesthetic wallpaper',
  space: 'galaxy nebula space 4k wallpaper',
  minimalist: 'minimalist aesthetic clean wallpaper',
  cars: 'supercar automotive 4k wallpaper',
  anime: 'anime scenery aesthetic wallpaper',
  abstract: 'abstract 3d art wallpaper',
  fantasy: 'fantasy landscape concept art wallpaper',
  cyberpunk: 'cyberpunk neon city night wallpaper',
  city: 'city skyline night aesthetic wallpaper',
  tech: 'futuristic tech dark wallpaper',
};

// Ephemeral session cache for Pinterest CSRF + cookies (refreshed every 10 minutes)
let cachedSession: { cookieStr: string; csrfToken: string; expiresAt: number } | null = null;
// Bookmark pagination cache keyed by normalized query + page
const bookmarkCache = new Map<string, { bookmark: string; ts: number }>();

/**
 * Replaces Pinterest resize segments (/170x/, /236x/, /474x/, /564x/, /736x/) with a target size segment.
 */
export function upgradePinterestImageUrl(
  rawUrl: string,
  targetSegment: 'originals' | '736x' | '474x' | '236x' = 'originals'
): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed.includes('pinimg.com')) return trimmed;
  return trimmed.replace(/\/(170x|236x|474x|564x|600x315|736x|originals)\//i, `/${targetSegment}/`);
}

function isValidWallpaperPinImageUrl(url: string): boolean {
  if (!url || !url.startsWith('http') || !url.includes('i.pinimg.com')) return false;
  const lower = url.toLowerCase();
  if (
    lower.includes('/avatars/') ||
    lower.includes('/user/') ||
    lower.includes('default_profile') ||
    lower.includes('.gif') ||
    lower.includes('.mp4') ||
    lower.includes('d53b014d86a6b6761bf649a0ed813c2b') // Pinterest UI sprite icon
  ) {
    return false;
  }
  return /\.(jpg|jpeg|png|webp)(\?|$)/i.test(lower);
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .trim();
}

async function getPinterestSession(): Promise<{ cookieStr: string; csrfToken: string }> {
  const now = Date.now();
  if (cachedSession && now < cachedSession.expiresAt && cachedSession.csrfToken) {
    return { cookieStr: cachedSession.cookieStr, csrfToken: cachedSession.csrfToken };
  }

  const resp = await fetch('https://www.pinterest.com/ideas/wallpapers/918523989163/', {
    headers: {
      'User-Agent': DESKTOP_UA,
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });

  const setCookies =
    typeof (resp.headers as any).getSetCookie === 'function'
      ? ((resp.headers as any).getSetCookie() as string[])
      : [resp.headers.get('set-cookie') || ''];

  const cookieStr = setCookies
    .map((c) => c.split(';')[0]?.trim())
    .filter(Boolean)
    .join('; ');

  const csrfMatch = cookieStr.match(/csrftoken=([^;]+)/);
  const csrfToken = csrfMatch ? csrfMatch[1] : '';

  if (csrfToken) {
    cachedSession = {
      cookieStr,
      csrfToken,
      expiresAt: now + 10 * 60 * 1000,
    };
  }

  return { cookieStr, csrfToken };
}

function normalizePinterestPinObject(
  pin: any,
  category: string,
  fallbackQuery: string
): PinterestWallpaperItem | null {
  if (!pin || typeof pin !== 'object') return null;
  if (pin.type && pin.type !== 'pin') return null;
  if (pin.is_video === true || Boolean(pin.videos)) return null;

  const images = pin.images || {};
  const origObj = images.orig || images['1200x'] || images['736x'] || images['474x'] || images['236x'];
  const rawOrigUrl = String(origObj?.url || pin.image_large_url || '');
  if (!isValidWallpaperPinImageUrl(rawOrigUrl)) return null;

  const width = Number(origObj?.width || images['736x']?.width || 1080);
  const height = Number(origObj?.height || images['736x']?.height || 1920);

  // Filter out tiny icons/badges (< 450px on both sides)
  if (width > 0 && height > 0 && width < 450 && height < 450) {
    return null;
  }

  const fullUrl = upgradePinterestImageUrl(rawOrigUrl, 'originals');
  const thumbUrl = upgradePinterestImageUrl(
    String(images['736x']?.url || rawOrigUrl),
    '736x'
  );
  const mediumUrl = upgradePinterestImageUrl(String(images['474x']?.url || thumbUrl), '474x');
  const smallUrl = upgradePinterestImageUrl(String(images['236x']?.url || mediumUrl), '236x');

  const rawTitle = String(pin.grid_title || pin.title || pin.seo_alt_text || pin.description || '')
    .replace(/#[\w-]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  const cleanTitle =
    rawTitle && rawTitle.length > 3
      ? rawTitle.slice(0, 90)
      : `${fallbackQuery.replace(/\s+wallpaper$/i, '').trim() || 'Curated'} Wallpaper`;

  const pinnerName =
    String(pin.pinner?.full_name || pin.pinner?.username || '').trim() || 'Pinterest Curator';
  const orientation: 'landscape' | 'portrait' | 'square' =
    width > height ? 'landscape' : width < height ? 'portrait' : 'square';
  const pinId = String(pin.id || Math.random().toString(36).slice(2, 11));

  return {
    id: `pinterest-${pinId}`,
    url: fullUrl,
    thumbnail: thumbUrl,
    fullUrl,
    thumbUrl,
    imageUrl: thumbUrl,
    source: 'Pinterest',
    photographer: pinnerName,
    width,
    height,
    title: cleanTitle,
    authorName: pinnerName,
    authorProfile: '',
    category: category || 'all',
    orientation,
    color: String(pin.dominant_color || '#18181b'),
    src: {
      original: fullUrl,
      large2x: fullUrl,
      large: thumbUrl,
      medium: mediumUrl,
      small: smallUrl,
      portrait: thumbUrl,
      landscape: fullUrl,
      tiny: smallUrl,
    },
  };
}

/**
 * Method 1A: Pinterest BaseSearchResource API (authenticated via fresh guest csrftoken)
 */
async function fetchViaBaseSearchResource(
  searchTerm: string,
  category: string,
  page: number,
  perPage: number
): Promise<PinterestWallpaperItem[]> {
  try {
    const { cookieStr, csrfToken } = await getPinterestSession();
    if (!csrfToken) return [];

    const cacheKey = searchTerm.toLowerCase();
    const prevPageEntry = page > 1 ? bookmarkCache.get(`${cacheKey}|${page - 1}`) : undefined;
    const bookmarks = prevPageEntry ? [prevPageEntry.bookmark] : undefined;

    const options: Record<string, unknown> = {
      query: searchTerm,
      scope: 'pins',
      page_size: Math.min(Math.max(perPage + 8, 24), 50),
    };
    if (bookmarks) {
      options.bookmarks = bookmarks;
    }

    const sourceUrl = `/search/pins/?q=${encodeURIComponent(searchTerm)}`;
    const dataParam = JSON.stringify({ options, context: {} });
    const endpoint = `https://www.pinterest.com/resource/BaseSearchResource/get/?source_url=${encodeURIComponent(
      sourceUrl
    )}&data=${encodeURIComponent(dataParam)}`;

    const resp = await fetch(endpoint, {
      headers: {
        'User-Agent': DESKTOP_UA,
        Accept: 'application/json, text/javascript, */*; q=0.01',
        'X-Requested-With': 'XMLHttpRequest',
        'X-CSRFToken': csrfToken,
        'X-Pinterest-AppState': 'active',
        'X-Pinterest-PWS-Handler': 'www/search/[scope].js',
        Referer: `https://www.pinterest.com${sourceUrl}`,
        Cookie: cookieStr,
      },
    });

    if (!resp.ok) {
      // Clear cached session so next request refreshes csrftoken
      if (resp.status === 401 || resp.status === 403) cachedSession = null;
      return [];
    }

    const json: any = await resp.json();
    const nextBookmark = json?.resource_response?.bookmark;
    if (typeof nextBookmark === 'string' && nextBookmark.length > 0 && !nextBookmark.includes('-end-')) {
      bookmarkCache.set(`${cacheKey}|${page}`, { bookmark: nextBookmark, ts: Date.now() });
    }

    const results = json?.resource_response?.data?.results;
    if (!Array.isArray(results)) return [];

    const items: PinterestWallpaperItem[] = [];
    for (const rawPin of results) {
      const normalized = normalizePinterestPinObject(rawPin, category, searchTerm);
      if (normalized) items.push(normalized);
    }
    return items;
  } catch (err) {
    console.warn('[Pinterest BaseSearchResource] Error:', err);
    return [];
  }
}

/**
 * Method 1B: HTML Scraping fallback (__PWS_DATA__ / __PWS_INITIAL_PROPS__ JSON extraction)
 */
async function fetchViaSearchHtmlPwsData(
  searchTerm: string,
  category: string
): Promise<PinterestWallpaperItem[]> {
  try {
    const url = `https://www.pinterest.com/search/pins/?q=${encodeURIComponent(searchTerm)}`;
    const resp = await fetch(url, {
      headers: {
        'User-Agent': DESKTOP_UA,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
    if (!resp.ok) return [];
    const html = await resp.text();

    const items: PinterestWallpaperItem[] = [];
    const seen = new Set<string>();

    // Attempt parsing <script id="__PWS_DATA__"> or <script id="__PWS_INITIAL_PROPS__">
    const scriptMatches = html.matchAll(
      /<script[^>]+id=["'](?:__PWS_DATA__|__PWS_INITIAL_PROPS__)["'][^>]*>([\s\S]*?)<\/script>/gi
    );

    const collectPinsFromTree = (node: unknown, depth = 0) => {
      if (!node || depth > 12 || typeof node !== 'object') return;
      if (Array.isArray(node)) {
        for (const el of node) collectPinsFromTree(el, depth + 1);
        return;
      }
      const obj = node as Record<string, unknown>;
      if (obj.images && typeof obj.images === 'object' && !obj.is_video && !obj.videos) {
        const normalized = normalizePinterestPinObject(obj, category, searchTerm);
        if (normalized && !seen.has(normalized.fullUrl)) {
          seen.add(normalized.fullUrl);
          items.push(normalized);
        }
      }
      for (const val of Object.values(obj)) {
        if (val && typeof val === 'object') {
          collectPinsFromTree(val, depth + 1);
        }
      }
    };

    for (const match of scriptMatches) {
      try {
        const parsed = JSON.parse(match[1]);
        collectPinsFromTree(parsed);
      } catch {
        // Ignore malformed script JSON
      }
    }

    if (items.length > 0) return items;

    // Raw pinimg regex fallback if SSR markup embedded direct image URLs
    const imgRegex = /https:\/\/i\.pinimg\.com\/(?:236x|474x|736x|originals)\/[a-f0-9/]+\.(?:jpg|jpeg|png|webp)/gi;
    const rawMatches = html.match(imgRegex) || [];
    for (const rawUrl of rawMatches) {
      if (!isValidWallpaperPinImageUrl(rawUrl)) continue;
      const fullUrl = upgradePinterestImageUrl(rawUrl, 'originals');
      if (seen.has(fullUrl)) continue;
      seen.add(fullUrl);
      const thumbUrl = upgradePinterestImageUrl(rawUrl, '736x');
      const hashId = fullUrl.split('/').pop()?.split('.')[0]?.slice(0, 14) || String(items.length + 1);
      items.push({
        id: `pinterest-${hashId}`,
        url: fullUrl,
        thumbnail: thumbUrl,
        fullUrl,
        thumbUrl,
        imageUrl: thumbUrl,
        source: 'Pinterest',
        photographer: 'Pinterest Curator',
        width: 1080,
        height: 1920,
        title: `${searchTerm.replace(/\s+wallpaper$/i, '').trim()} Wallpaper`,
        authorName: 'Pinterest Curator',
        authorProfile: '',
        category: category || 'all',
        orientation: 'portrait',
        color: '#18181b',
        src: {
          original: fullUrl,
          large2x: fullUrl,
          large: thumbUrl,
          medium: upgradePinterestImageUrl(rawUrl, '474x'),
          small: upgradePinterestImageUrl(rawUrl, '236x'),
          portrait: thumbUrl,
          landscape: fullUrl,
          tiny: upgradePinterestImageUrl(rawUrl, '236x'),
        },
      });
    }

    return items;
  } catch (err) {
    console.warn('[Pinterest HTML PWS_DATA] Error:', err);
    return [];
  }
}

/**
 * Method 2: Curated Public Pinterest Board RSS Fallback
 */
async function fetchViaPublicBoardsRss(
  category: string,
  page: number
): Promise<PinterestWallpaperItem[]> {
  const boardUrl = CURATED_RSS_BOARDS[(Math.max(1, page) - 1) % CURATED_RSS_BOARDS.length];
  const boardUrlsToFetch =
    page === 1 ? CURATED_RSS_BOARDS : [boardUrl, CURATED_RSS_BOARDS[0]];

  const settled = await Promise.allSettled(
    boardUrlsToFetch.map(async (rssUrl) => {
      const resp = await fetch(rssUrl, {
        headers: {
          'User-Agent': DESKTOP_UA,
          Accept: 'application/rss+xml, application/xml, text/xml, */*',
        },
      });
      if (!resp.ok) return [] as PinterestWallpaperItem[];
      const xml = await resp.text();
      const parsed: PinterestWallpaperItem[] = [];
      const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
      let match: RegExpExecArray | null;

      while ((match = itemRegex.exec(xml)) !== null) {
        const block = match[1];
        const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/i);
        const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/i);
        const descMatch = block.match(/<description>([\s\S]*?)<\/description>/i);

        const descDecoded = decodeXmlEntities(descMatch?.[1] || '');
        const imgMatch = descDecoded.match(/src=["'](https:\/\/i\.pinimg\.com\/[^"']+)["']/i);
        const rawImgUrl = imgMatch?.[1] || '';

        if (!isValidWallpaperPinImageUrl(rawImgUrl)) continue;

        const fullUrl = upgradePinterestImageUrl(rawImgUrl, 'originals');
        const thumbUrl = upgradePinterestImageUrl(rawImgUrl, '736x');
        const mediumUrl = upgradePinterestImageUrl(rawImgUrl, '474x');
        const smallUrl = upgradePinterestImageUrl(rawImgUrl, '236x');

        const linkUrl = decodeXmlEntities(linkMatch?.[1] || '');
        const pinIdMatch = linkUrl.match(/\/pin\/([^/]+)/);
        const pinId =
          pinIdMatch?.[1] ||
          fullUrl.split('/').pop()?.split('.')[0]?.slice(0, 14) ||
          String(parsed.length + 1);

        const rawTitle = decodeXmlEntities(titleMatch?.[1] || '')
          .replace(/@\w+/g, '')
          .replace(/\s+/g, ' ')
          .trim();

        const cleanTitle =
          rawTitle && rawTitle.length > 3
            ? rawTitle.slice(0, 90)
            : 'Curated Aesthetic Wallpaper';

        parsed.push({
          id: `pinterest-rss-${pinId}`,
          url: fullUrl,
          thumbnail: thumbUrl,
          fullUrl,
          thumbUrl,
          imageUrl: thumbUrl,
          source: 'Pinterest',
          photographer: 'Pinterest Board Curator',
          width: 1080,
          height: 1920,
          title: cleanTitle,
          authorName: 'Pinterest Curator',
          authorProfile: '',
          category: category || 'all',
          orientation: 'portrait',
          color: '#18181b',
          src: {
            original: fullUrl,
            large2x: fullUrl,
            large: thumbUrl,
            medium: mediumUrl,
            small: smallUrl,
            portrait: thumbUrl,
            landscape: fullUrl,
            tiny: smallUrl,
          },
        });
      }

      return parsed;
    })
  );

  const merged: PinterestWallpaperItem[] = [];
  const seen = new Set<string>();
  for (const res of settled) {
    if (res.status === 'fulfilled') {
      for (const item of res.value) {
        if (!seen.has(item.fullUrl)) {
          seen.add(item.fullUrl);
          merged.push(item);
        }
      }
    }
  }
  return merged;
}

/**
 * Unified Pinterest Fetcher combining Method 1 (Search API / __PWS_DATA__) & Method 2 (Board RSS)
 */
export async function fetchPinterestWallpapers(
  opts: PinterestFetchOptions = {}
): Promise<PinterestWallpaperItem[]> {
  const rawQuery = (opts.query || '').trim();
  const category = (opts.category || 'all').trim();
  const orientation = (opts.orientation || '').trim();
  const page = Math.max(1, opts.page || 1);
  const perPage = Math.min(Math.max(opts.perPage || 24, 6), 50);

  const baseQuery =
    rawQuery ||
    CATEGORY_TO_PINTEREST_QUERY[category.toLowerCase()] ||
    'aesthetic 4k wallpaper';

  const orientSuffix =
    orientation === 'portrait'
      ? ' phone'
      : orientation === 'landscape'
      ? ' desktop 4k'
      : '';

  const effectiveQuery = /wallpaper/i.test(baseQuery)
    ? `${baseQuery}${orientSuffix}`.trim()
    : `${baseQuery} wallpaper${orientSuffix}`.trim();

  let collected: PinterestWallpaperItem[] = [];

  if (rawQuery) {
    // Search Query Mode: Method 1A (BaseSearchResource) -> Method 1B (__PWS_DATA__ HTML) -> Method 2 (RSS fallback)
    collected = await fetchViaBaseSearchResource(effectiveQuery, category, page, perPage);
    if (collected.length < 4) {
      const htmlItems = await fetchViaSearchHtmlPwsData(effectiveQuery, category);
      const seen = new Set(collected.map((i) => i.fullUrl));
      for (const item of htmlItems) {
        if (!seen.has(item.fullUrl)) {
          seen.add(item.fullUrl);
          collected.push(item);
        }
      }
    }
    if (collected.length === 0) {
      collected = await fetchViaPublicBoardsRss(category, page);
    }
  } else {
    // Trending / Home Feed Mode: Combine Method 1 + Method 2 Curated Public Board RSS Feeds
    const [searchItems, rssItems] = await Promise.all([
      fetchViaBaseSearchResource(effectiveQuery, category, page, Math.ceil(perPage * 0.7)),
      fetchViaPublicBoardsRss(category, page),
    ]);

    const seen = new Set<string>();
    const combined: PinterestWallpaperItem[] = [];
    const maxLen = Math.max(searchItems.length, rssItems.length);
    for (let i = 0; i < maxLen; i++) {
      if (i < searchItems.length && !seen.has(searchItems[i].fullUrl)) {
        seen.add(searchItems[i].fullUrl);
        combined.push(searchItems[i]);
      }
      if (i < rssItems.length && !seen.has(rssItems[i].fullUrl)) {
        seen.add(rssItems[i].fullUrl);
        combined.push(rssItems[i]);
      }
    }
    collected = combined;
  }

  // Respect requested orientation if exact pin dimensions are known
  if (orientation === 'portrait' || orientation === 'landscape') {
    const filtered = collected.filter((item) => item.orientation === orientation);
    if (filtered.length >= 4) {
      collected = filtered;
    }
  }

  return collected.slice(0, perPage);
}
