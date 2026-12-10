/**
 * Vercel Serverless Function: Dedicated Pinterest Wallpapers Endpoint
 * Route: /api/pinterest?query=...&category=...&orientation=...&page=1&per_page=24
 *
 * Self-contained (zero relative imports) for 100% compatibility with Vercel Node ESM runtime.
 * Prioritizes parallel curated Pinterest `.rss` board feeds (resilient on AWS/Vercel IPs)
 * alongside timeout-guarded BaseSearchResource JSON API + emergency HTML fallback.
 */

interface PinterestWallpaperItem {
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

interface BoardEntry {
  url: string;
  label: string;
  keywords: string[];
}

const DESKTOP_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

const BOARD_CATALOG: Record<string, BoardEntry[]> = {
  wallpapers: [
    {
      url: 'https://www.pinterest.com/unsplash/wallpapers.rss',
      label: 'Unsplash Wallpapers',
      keywords: ['wallpaper', '4k', 'hd', 'background', 'phone', 'desktop', 'aesthetic', 'trending'],
    },
    {
      url: 'https://www.pinterest.com/unsplash/feed.rss',
      label: 'Unsplash Curated',
      keywords: ['aesthetic', 'photography', '4k', 'hd', 'wallpaper', 'modern', 'art'],
    },
    {
      url: 'https://www.pinterest.com/unsplash/architecture.rss',
      label: 'Architecture & Urban',
      keywords: ['architecture', 'city', 'building', 'minimal', 'minimalist', 'geometric', 'urban'],
    },
  ],
  dark: [
    {
      url: 'https://www.pinterest.com/nasa/james-webb-space-telescope.rss',
      label: 'Deep Space Dark',
      keywords: ['dark', 'amoled', 'black', 'space', 'cosmos', 'nebula', 'stars', 'night'],
    },
    {
      url: 'https://www.pinterest.com/unsplash/3d-renders.rss',
      label: 'Dark 3D & Abstract',
      keywords: ['dark', 'amoled', '3d', 'abstract', 'render', 'cyberpunk', 'neon', 'futuristic'],
    },
    {
      url: 'https://www.pinterest.com/dccomics/feed.rss',
      label: 'Dark Comics & Gotham',
      keywords: ['dark', 'batman', 'gothic', 'night', 'amoled', 'hero', 'noir'],
    },
  ],
  anime: [
    {
      url: 'https://www.pinterest.com/vizmedia/feed.rss',
      label: 'Anime & Manga Art',
      keywords: ['anime', 'manga', 'otaku', 'japan', 'character', 'shonen', 'illustration'],
    },
    {
      url: 'https://www.pinterest.com/funimation/feed.rss',
      label: 'Anime Classics',
      keywords: ['anime', 'animation', 'japan', 'fantasy', 'scenery', 'character'],
    },
    {
      url: 'https://www.pinterest.com/wacom/feed.rss',
      label: 'Digital Concept Art',
      keywords: ['anime', 'digital art', 'concept art', 'illustration', 'fantasy', 'drawing'],
    },
    {
      url: 'https://www.pinterest.com/behance/illustration.rss',
      label: 'Curated Illustrations',
      keywords: ['illustration', 'art', 'fantasy', 'anime', 'vector', 'colorful'],
    },
  ],
  aesthetic: [
    {
      url: 'https://www.pinterest.com/unsplash/interiors.rss',
      label: 'Minimalist Interiors',
      keywords: ['minimal', 'minimalist', 'aesthetic', 'clean', 'cozy', 'calm', 'pastel'],
    },
    {
      url: 'https://www.pinterest.com/dezeen/feed.rss',
      label: 'Architectural Minimal',
      keywords: ['minimal', 'minimalist', 'modern', 'architecture', 'design', 'aesthetic'],
    },
    {
      url: 'https://www.pinterest.com/leicacamera/feed.rss',
      label: 'Leica Fine Art',
      keywords: ['aesthetic', 'vintage', 'film', 'street', 'monochrome', 'minimal', 'portrait'],
    },
    {
      url: 'https://www.pinterest.com/unsplash/film.rss',
      label: 'Analog Film & Moody',
      keywords: ['aesthetic', 'film', 'retro', 'vintage', 'moody', 'warm', 'sunset'],
    },
  ],
  cars: [
    {
      url: 'https://www.pinterest.com/porsche/porsche.rss',
      label: 'Porsche Studio',
      keywords: ['car', 'cars', 'porsche', 'supercar', 'sports car', 'automotive', 'racing'],
    },
    {
      url: 'https://www.pinterest.com/porsche/feed.rss',
      label: 'Porsche Motorsport',
      keywords: ['car', 'cars', 'porsche', 'gt3', 'track', 'night', 'automotive'],
    },
    {
      url: 'https://www.pinterest.com/mclaren/feed.rss',
      label: 'McLaren Supercars',
      keywords: ['car', 'cars', 'mclaren', 'supercar', 'hypercar', 'f1', 'automotive'],
    },
    {
      url: 'https://www.pinterest.com/audi/feed.rss',
      label: 'Audi Performance',
      keywords: ['car', 'cars', 'audi', 'quattro', 'r8', 'sedan', 'automotive'],
    },
    {
      url: 'https://www.pinterest.com/bugatti/feed.rss',
      label: 'Bugatti Hypercars',
      keywords: ['car', 'cars', 'bugatti', 'hypercar', 'luxury', 'speed', 'automotive'],
    },
    {
      url: 'https://www.pinterest.com/ducati/feed.rss',
      label: 'Ducati Motorcycles',
      keywords: ['bike', 'motorcycle', 'ducati', 'racing', 'automotive', 'car'],
    },
  ],
  nature: [
    {
      url: 'https://www.pinterest.com/unsplash/nature.rss',
      label: 'Nature Landscapes',
      keywords: ['nature', 'mountain', 'forest', 'lake', 'sunset', 'landscape', 'ocean', 'sky'],
    },
    {
      url: 'https://www.pinterest.com/natgeo/feed.rss',
      label: 'National Geographic Earth',
      keywords: ['nature', 'earth', 'wildlife', 'mountain', 'ocean', 'western', 'desert', 'canyon'],
    },
    {
      url: 'https://www.pinterest.com/unsplash/travel.rss',
      label: 'Scenic Horizons',
      keywords: ['travel', 'nature', 'sunset', 'western', 'desert', 'beach', 'valley', 'cliff'],
    },
    {
      url: 'https://www.pinterest.com/unsplash/animals.rss',
      label: 'Wilderness & Fauna',
      keywords: ['animal', 'animals', 'wildlife', 'horse', 'western', 'nature', 'forest'],
    },
  ],
  space: [
    {
      url: 'https://www.pinterest.com/nasa/james-webb-space-telescope.rss',
      label: 'Webb Space Telescope',
      keywords: ['space', 'galaxy', 'nebula', 'stars', 'cosmos', 'universe', 'planet'],
    },
    {
      url: 'https://www.pinterest.com/nasa/earth.rss',
      label: 'NASA Earth Views',
      keywords: ['space', 'earth', 'planet', 'orbit', 'ocean', 'horizon'],
    },
    {
      url: 'https://www.pinterest.com/nasa/mars.rss',
      label: 'NASA Mars Horizons',
      keywords: ['space', 'mars', 'desert', 'planet', 'red', 'western', 'canyon'],
    },
    {
      url: 'https://www.pinterest.com/nasa/feed.rss',
      label: 'NASA Astronomy',
      keywords: ['space', 'nasa', 'astronomy', 'moon', 'rocket', 'stars', 'cosmos'],
    },
  ],
  cyberpunk: [
    {
      url: 'https://www.pinterest.com/unsplash/3d-renders.rss',
      label: '3D Neon & Sci-Fi',
      keywords: ['cyberpunk', 'neon', '3d', 'abstract', 'futuristic', 'sci-fi', 'tech', 'synthwave'],
    },
    {
      url: 'https://www.pinterest.com/unsplash/textures-patterns.rss',
      label: 'Abstract Textures',
      keywords: ['abstract', 'texture', 'pattern', 'gradient', 'fluid', 'minimal', 'art'],
    },
    {
      url: 'https://www.pinterest.com/xbox/feed.rss',
      label: 'Gaming Worlds',
      keywords: ['gaming', 'cyberpunk', 'sci-fi', 'fantasy', 'futuristic', 'neon'],
    },
    {
      url: 'https://www.pinterest.com/marvel/feed.rss',
      label: 'Sci-Fi & Fantasy',
      keywords: ['fantasy', 'hero', 'sci-fi', 'cosmic', 'action', 'art'],
    },
    {
      url: 'https://www.pinterest.com/adobe/feed.rss',
      label: 'Digital Art & Design',
      keywords: ['abstract', 'digital', 'art', 'gradient', 'creative', 'graphic'],
    },
  ],
};

const CATEGORY_TO_BOARDS: Record<string, string[]> = {
  all: ['wallpapers', 'nature', 'dark', 'cyberpunk', 'aesthetic'],
  trending: ['wallpapers', 'dark', 'nature', 'cars', 'anime'],
  western: ['nature', 'space', 'aesthetic'],
  nature: ['nature', 'space', 'wallpapers'],
  amoled: ['dark', 'space', 'cyberpunk'],
  dark: ['dark', 'space', 'cyberpunk'],
  space: ['space', 'dark'],
  minimalist: ['aesthetic', 'wallpapers', 'cyberpunk'],
  minimal: ['aesthetic', 'wallpapers'],
  aesthetic: ['aesthetic', 'wallpapers', 'nature'],
  cars: ['cars'],
  anime: ['anime', 'cyberpunk'],
  abstract: ['cyberpunk', 'dark', 'wallpapers'],
  fantasy: ['anime', 'cyberpunk', 'space'],
  cyberpunk: ['cyberpunk', 'dark', 'anime'],
  city: ['wallpapers', 'aesthetic', 'cyberpunk'],
  tech: ['cyberpunk', 'dark', 'space'],
};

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

let cachedSession: { cookieStr: string; csrfToken: string; expiresAt: number } | null = null;
const bookmarkCache = new Map<string, { bookmark: string; ts: number }>();
const rssXmlCache = new Map<string, { xml: string; expiresAt: number }>();

async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = 7500): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function upgradePinterestImageUrl(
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
    lower.includes('d53b014d86a6b6761bf649a0ed813c2b')
  ) {
    return false;
  }
  return /\.(jpg|jpeg|png|webp)(\?|$)/i.test(lower);
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .trim();
}

function selectBoardsForQuery(query: string, category: string, page: number): BoardEntry[] {
  const lowerQuery = query.toLowerCase().trim();
  const lowerCategory = category.toLowerCase().trim();
  const tokens = lowerQuery.split(/\s+/).filter((t) => t.length >= 2);

  const uniqueBoards: BoardEntry[] = [];
  const seenUrls = new Set<string>();
  for (const b of Object.values(BOARD_CATALOG).flat()) {
    if (!seenUrls.has(b.url)) {
      seenUrls.add(b.url);
      uniqueBoards.push(b);
    }
  }

  let selected: BoardEntry[] = [];
  if (tokens.length > 0) {
    const scored = uniqueBoards
      .map((board) => {
        let score = 0;
        for (const token of tokens) {
          if (board.label.toLowerCase().includes(token)) score += 4;
          if (board.url.toLowerCase().includes(token)) score += 3;
          for (const kw of board.keywords) {
            if (kw === token) score += 5;
            else if (kw.includes(token) || token.includes(kw)) score += 2;
          }
        }
        return { board, score };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.board);

    if (scored.length > 0) {
      selected = scored.slice(0, 5);
    }
  }

  if (selected.length < 3) {
    const groupKeys = CATEGORY_TO_BOARDS[lowerCategory] || CATEGORY_TO_BOARDS.all;
    const categoryBoards = groupKeys.flatMap((k) => BOARD_CATALOG[k] || []);
    const picked = new Set(selected.map((b) => b.url));
    for (const b of categoryBoards) {
      if (!picked.has(b.url)) {
        picked.add(b.url);
        selected.push(b);
      }
      if (selected.length >= 6) break;
    }
  }

  if (page > 1 && selected.length > 1) {
    const shift = (page - 1) % selected.length;
    selected = [...selected.slice(shift), ...selected.slice(0, shift)];
  }

  return selected.slice(0, 3);
}

async function getPinterestSession(): Promise<{ cookieStr: string; csrfToken: string }> {
  const now = Date.now();
  if (cachedSession && now < cachedSession.expiresAt && cachedSession.csrfToken) {
    return { cookieStr: cachedSession.cookieStr, csrfToken: cachedSession.csrfToken };
  }

  const resp = await fetchWithTimeout(
    'https://www.pinterest.com/',
    {
      headers: {
        'User-Agent': DESKTOP_UA,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    },
    6000
  );

  if (!resp.ok) {
    console.warn(`[Pinterest Session] Bootstrap HTTP ${resp.status} ${resp.statusText}`);
    return { cookieStr: '', csrfToken: '' };
  }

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

  if (!csrfToken) {
    return { cookieStr: '', csrfToken: '' };
  }

  cachedSession = { cookieStr, csrfToken, expiresAt: now + 10 * 60 * 1000 };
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
  if (width > 0 && height > 0 && width < 450 && height < 450) return null;

  const fullUrl = upgradePinterestImageUrl(rawOrigUrl, 'originals');
  const thumbUrl = upgradePinterestImageUrl(String(images['736x']?.url || rawOrigUrl), '736x');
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

async function fetchViaPublicBoardsRss(
  boards: BoardEntry[],
  category: string,
  query: string,
  page: number
): Promise<PinterestWallpaperItem[]> {
  const tokens = query
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !['wallpaper', 'wallpapers', '4k', 'hd', 'background'].includes(t));

  const settled = await Promise.allSettled(
    boards.map(async (board) => {
      try {
        let xml = '';
        const cached = rssXmlCache.get(board.url);
        if (cached && Date.now() < cached.expiresAt) {
          xml = cached.xml;
        } else {
          const resp = await fetchWithTimeout(
            board.url,
            {
              headers: {
                'User-Agent': DESKTOP_UA,
                Accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.9',
                Referer: 'https://www.pinterest.com/',
              },
            },
            7500
          );

          if (!resp.ok) {
            console.warn(`[Pinterest RSS] ${board.url} HTTP ${resp.status} ${resp.statusText}`);
            return [] as Array<{ item: PinterestWallpaperItem; matchScore: number }>;
          }

          xml = await resp.text();
          if (xml && xml.includes('<item>')) {
            rssXmlCache.set(board.url, { xml, expiresAt: Date.now() + 10 * 60 * 1000 });
          }
        }

        if (!xml || !xml.includes('<item>')) {
          return [] as Array<{ item: PinterestWallpaperItem; matchScore: number }>;
        }

        const parsed: Array<{ item: PinterestWallpaperItem; matchScore: number }> = [];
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
            .replace(/#[\w-]+/g, '')
            .replace(/\s+/g, ' ')
            .trim();

          const strippedDesc = descDecoded
            .replace(/<[^>]+>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();

          const cleanTitle =
            rawTitle && rawTitle.length > 3
              ? rawTitle.slice(0, 90)
              : strippedDesc.length > 4
              ? strippedDesc.slice(0, 90)
              : `${board.label} 4K Wallpaper`;

          let matchScore = 0;
          if (tokens.length > 0) {
            const searchable = `${cleanTitle} ${strippedDesc} ${board.label} ${board.keywords.join(' ')}`.toLowerCase();
            for (const tk of tokens) {
              if (cleanTitle.toLowerCase().includes(tk)) matchScore += 5;
              else if (searchable.includes(tk)) matchScore += 2;
            }
          }

          parsed.push({
            matchScore,
            item: {
              id: `pinterest-rss-${pinId}`,
              url: fullUrl,
              thumbnail: thumbUrl,
              fullUrl,
              thumbUrl,
              imageUrl: thumbUrl,
              source: 'Pinterest',
              photographer: board.label,
              width: 1080,
              height: 1920,
              title: cleanTitle,
              authorName: board.label,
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
            },
          });
        }

        return parsed;
      } catch (err: any) {
        const reason = err?.name || err?.message || err;
        if (reason !== 'AbortError') {
          console.warn(`[Pinterest RSS] ${board.url} fallback:`, reason);
        }
        return [] as Array<{ item: PinterestWallpaperItem; matchScore: number }>;
      }
    })
  );

  const perBoardLists: Array<Array<{ item: PinterestWallpaperItem; matchScore: number }>> = [];
  for (const res of settled) {
    if (res.status === 'fulfilled' && res.value.length > 0) {
      perBoardLists.push(res.value);
    }
  }

  const interleaved: Array<{ item: PinterestWallpaperItem; matchScore: number }> = [];
  const maxLen = perBoardLists.reduce((m, l) => Math.max(m, l.length), 0);
  const seen = new Set<string>();

  for (let idx = 0; idx < maxLen; idx++) {
    for (const list of perBoardLists) {
      if (idx < list.length) {
        const entry = list[idx];
        if (!seen.has(entry.item.fullUrl)) {
          seen.add(entry.item.fullUrl);
          interleaved.push(entry);
        }
      }
    }
  }

  if (tokens.length > 0) {
    interleaved.sort((a, b) => b.matchScore - a.matchScore);
  }

  const ordered = interleaved.map((x) => x.item);
  if (page > 1 && ordered.length > 12) {
    const offset = ((page - 1) * 12) % ordered.length;
    return [...ordered.slice(offset), ...ordered.slice(0, offset)];
  }
  return ordered;
}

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
    if (bookmarks) options.bookmarks = bookmarks;

    const sourceUrl = `/search/pins/?q=${encodeURIComponent(searchTerm)}`;
    const dataParam = JSON.stringify({ options, context: {} });
    const endpoint = `https://www.pinterest.com/resource/BaseSearchResource/get/?source_url=${encodeURIComponent(
      sourceUrl
    )}&data=${encodeURIComponent(dataParam)}`;

    const resp = await fetchWithTimeout(
      endpoint,
      {
        headers: {
          'User-Agent': DESKTOP_UA,
          Accept: 'application/json, text/javascript, */*; q=0.01',
          'Accept-Language': 'en-US,en;q=0.9',
          'X-Requested-With': 'XMLHttpRequest',
          'X-CSRFToken': csrfToken,
          'X-Pinterest-AppState': 'active',
          'X-Pinterest-PWS-Handler': 'www/search/[scope].js',
          Referer: `https://www.pinterest.com${sourceUrl}`,
          Cookie: cookieStr,
        },
      },
      6000
    );

    if (!resp.ok) {
      console.warn(
        `[Pinterest BaseSearchResource] HTTP ${resp.status} ${resp.statusText} for query="${searchTerm}"`
      );
      if (resp.status === 401 || resp.status === 403 || resp.status === 429) {
        cachedSession = null;
      }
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
  } catch (err: any) {
    const reason = err?.name || err?.message || err;
    if (reason !== 'AbortError') {
      console.warn('[Pinterest BaseSearchResource] Fallback:', reason);
    }
    return [];
  }
}

async function fetchPinterestWallpapers(opts: {
  query?: string;
  category?: string;
  orientation?: string;
  page?: number;
  perPage?: number;
}): Promise<PinterestWallpaperItem[]> {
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

  const targetBoards = selectBoardsForQuery(rawQuery || category, category, page);

  const [rssItems, searchItems] = await Promise.all([
    fetchViaPublicBoardsRss(targetBoards, category, rawQuery, page),
    fetchViaBaseSearchResource(effectiveQuery, category, page, Math.ceil(perPage * 0.7)),
  ]);

  const seen = new Set<string>();
  let collected: PinterestWallpaperItem[] = [];

  if (searchItems.length > 0 && rssItems.length > 0) {
    const maxLen = Math.max(searchItems.length, rssItems.length);
    for (let i = 0; i < maxLen; i++) {
      if (i < searchItems.length && !seen.has(searchItems[i].fullUrl)) {
        seen.add(searchItems[i].fullUrl);
        collected.push(searchItems[i]);
      }
      if (i < rssItems.length && !seen.has(rssItems[i].fullUrl)) {
        seen.add(rssItems[i].fullUrl);
        collected.push(rssItems[i]);
      }
    }
  } else if (rssItems.length > 0) {
    collected = rssItems;
  } else {
    collected = searchItems;
  }

  if (orientation === 'portrait' || orientation === 'landscape') {
    const filtered = collected.filter((item) => item.orientation === orientation);
    if (filtered.length >= 4) {
      collected = filtered;
    }
  }

  return collected.slice(0, perPage);
}

export default async function handler(req: any, res: any) {
  try {
    const query = (typeof req.query?.query === 'string' ? req.query.query : '').trim();
    const category = (typeof req.query?.category === 'string' ? req.query.category : 'all').trim();
    const orientation = (typeof req.query?.orientation === 'string' ? req.query.orientation : '').trim();
    const page = Math.max(1, parseInt(String(req.query?.page || '1'), 10) || 1);
    const perPage = Math.min(
      50,
      Math.max(8, parseInt(String(req.query?.per_page || req.query?.perPage || '24'), 10) || 24)
    );

    const wallpapers = await fetchPinterestWallpapers({
      query,
      category,
      orientation,
      page,
      perPage,
    });

    if (wallpapers.length === 0) {
      console.error(
        `[Vercel /api/pinterest] 0 wallpapers returned for query="${query}" category="${category}" orientation="${orientation}" page=${page}`
      );
    }

    const legacyPhotos = wallpapers.map((w) => ({
      id: w.id,
      url: w.fullUrl,
      photographer: w.photographer,
      photographer_url: '',
      photographer_id: 0,
      width: w.width,
      height: w.height,
      src: w.src,
      alt: w.title,
    }));

    res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=3600');
    return res.status(200).json({
      page,
      per_page: perPage,
      total_results: Math.max(wallpapers.length * 20, 200),
      source: 'Pinterest',
      sources_used: wallpapers.length > 0 ? ['Pinterest'] : [],
      wallpapers,
      photos: legacyPhotos,
    });
  } catch (err: any) {
    console.error('[Vercel /api/pinterest] Unhandled Error:', err?.status || '', err?.message || err);
    return res.status(500).json({
      error: 'Failed to fetch Pinterest wallpapers',
      wallpapers: [],
      photos: [],
      total_results: 0,
    });
  }
}
