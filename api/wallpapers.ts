/**
 * Vercel Serverless Function: 5-Source Multi-Aggregator Wallpaper Proxy
 * Route: /api/wallpapers
 *
 * Self-contained (zero relative imports) for 100% compatibility with Vercel Node ESM runtime.
 * Supports:
 * 1. Pexels API
 * 2. Wallhaven API
 * 3. Unsplash API
 * 4. Pixabay API
 * 5. Pinterest Curated Board RSS Feeds + BaseSearchResource
 */

interface VercelReq {
  method?: string;
  url?: string;
  query?: Record<string, string | string[]>;
  headers?: Record<string, string | string[]>;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (data: unknown) => VercelRes;
  setHeader: (name: string, value: string) => VercelRes;
  end: () => void;
}

export interface UnifiedWallpaperResponseItem {
  id: string;
  url: string;
  thumbnail: string;
  fullUrl?: string;
  thumbUrl?: string;
  imageUrl?: string;
  source: 'pexels' | 'wallhaven' | 'unsplash' | 'pixabay' | 'Pinterest';
  photographer: string;
  width: number;
  height: number;
  title: string;
  authorName: string;
  authorProfile?: string;
  category: string;
  orientation: 'landscape' | 'portrait' | 'square';
  color?: string;
  src?: {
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

interface PinterestBoardEntry {
  url: string;
  label: string;
  keywords: string[];
}

const PINTEREST_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

const PINTEREST_BOARDS: Record<string, PinterestBoardEntry[]> = {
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
  ],
  cars: [
    {
      url: 'https://www.pinterest.com/porsche/porsche.rss',
      label: 'Porsche Studio',
      keywords: ['car', 'cars', 'porsche', 'supercar', 'sports car', 'automotive', 'racing'],
    },
    {
      url: 'https://www.pinterest.com/mclaren/feed.rss',
      label: 'McLaren Supercars',
      keywords: ['car', 'cars', 'mclaren', 'supercar', 'hypercar', 'f1', 'automotive'],
    },
    {
      url: 'https://www.pinterest.com/bugatti/feed.rss',
      label: 'Bugatti Hypercars',
      keywords: ['car', 'cars', 'bugatti', 'hypercar', 'luxury', 'speed', 'automotive'],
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
  ],
};

const PINTEREST_CATEGORY_GROUPS: Record<string, string[]> = {
  all: ['wallpapers', 'nature', 'dark', 'cyberpunk', 'aesthetic'],
  trending: ['wallpapers', 'dark', 'nature', 'cars', 'anime'],
  western: ['nature', 'space', 'aesthetic'],
  nature: ['nature', 'space', 'wallpapers'],
  amoled: ['dark', 'space', 'cyberpunk'],
  dark: ['dark', 'space', 'cyberpunk'],
  space: ['space', 'dark'],
  minimalist: ['aesthetic', 'wallpapers', 'cyberpunk'],
  cars: ['cars'],
  anime: ['anime', 'cyberpunk'],
  abstract: ['cyberpunk', 'dark', 'wallpapers'],
  fantasy: ['anime', 'cyberpunk', 'space'],
  cyberpunk: ['cyberpunk', 'dark', 'anime'],
  city: ['wallpapers', 'aesthetic', 'cyberpunk'],
  tech: ['cyberpunk', 'dark', 'space'],
};

const rssXmlCache = new Map<string, { xml: string; expiresAt: number }>();
const wallpapersResponseCache = new Map<string, { payload: unknown; expiresAt: number }>();
const wallhavenQueryCache = new Map<string, { items: any[]; expiresAt: number }>();
let wallhavenCooldownUntil = 0;
let pinterestGuestSession: { cookieStr: string; csrfToken: string; expiresAt: number } | null = null;
const pinterestBookmarkCache = new Map<string, { bookmark: string; ts: number }>();

async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = 3500): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function upgradePinterestUrl(rawUrl: string, target: 'originals' | '736x' | '474x' | '236x'): string {
  if (!rawUrl || !rawUrl.includes('pinimg.com')) return rawUrl;
  return rawUrl.replace(/\/(170x|236x|474x|564x|600x315|736x|originals)\//i, `/${target}/`);
}

function decodeXml(text: string): string {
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

function pickPinterestBoards(query: string, category: string, page: number): PinterestBoardEntry[] {
  const tokens = query.toLowerCase().split(/\s+/).filter((t) => t.length >= 2);
  const all: PinterestBoardEntry[] = [];
  const seen = new Set<string>();
  for (const b of Object.values(PINTEREST_BOARDS).flat()) {
    if (!seen.has(b.url)) {
      seen.add(b.url);
      all.push(b);
    }
  }

  let picked: PinterestBoardEntry[] = [];
  if (tokens.length > 0) {
    picked = all
      .map((b) => {
        let s = 0;
        for (const tk of tokens) {
          if (b.label.toLowerCase().includes(tk)) s += 4;
          for (const kw of b.keywords) {
            if (kw === tk) s += 5;
            else if (kw.includes(tk) || tk.includes(kw)) s += 2;
          }
        }
        return { b, s };
      })
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 4)
      .map((x) => x.b);
  }

  if (picked.length < 3) {
    const keys = PINTEREST_CATEGORY_GROUPS[category.toLowerCase()] || PINTEREST_CATEGORY_GROUPS.all;
    const catBoards = keys.flatMap((k) => PINTEREST_BOARDS[k] || []);
    const pickedUrls = new Set(picked.map((x) => x.url));
    for (const b of catBoards) {
      if (!pickedUrls.has(b.url)) {
        pickedUrls.add(b.url);
        picked.push(b);
      }
      if (picked.length >= 4) break;
    }
  }

  if (page > 1 && picked.length > 1) {
    const shift = (page - 1) % picked.length;
    picked = [...picked.slice(shift), ...picked.slice(0, shift)];
  }
  return picked.slice(0, 3);
}

const STOP_SEARCH_WORDS = new Set([
  'wallpaper', 'wallpapers', '4k', '8k', '5k', 'hd', 'uhd', 'background', 'backgrounds',
  'desktop', 'phone', 'mobile', 'tablet', 'aesthetic', 'popular', 'trending',
  'stunning', 'free', 'photo', 'photos', 'image', 'images', 'picture', 'pictures',
]);

const NOISE_QUERY_PATTERN =
  /\b(4k|8k|5k|uhd|ultra\s*hd|full\s*hd|hd|1080p|1440p|2160p|3840x2160|2560x1440|1920x1080|wallpapers?|backgrounds?|screensavers?|free\s*download)\b/gi;

const CURATED_DEFAULT_SCENES = [
  'mountain lake alpine sunrise landscape',
  'desert red rock canyon golden sunset',
  'misty pine forest dark moody atmosphere',
  'milky way night sky dramatic landscape',
  'minimalist brutalist architecture shadows light',
  'dramatic ocean cliffs waves twilight',
];

const CATEGORY_SCENIC_DEFAULTS: Record<string, string> = {
  trending: 'dramatic alpine peak sunset ocean cliffs',
  western: 'red rock desert canyon sunset horizon',
  nature: 'scenic mountain lake forest sunrise',
  amoled: 'obsidian black minimal dark night sky',
  dark: 'dark moody forest night obsidian minimal',
  space: 'milky way galaxy nebula stars night sky',
  minimalist: 'minimalist architecture clean horizon shadows',
  cars: 'porsche supercar dark studio mountain road',
  anime: 'anime scenery sunset sky japan',
  abstract: 'abstract 3d geometric dark gradient art',
  fantasy: 'fantasy castle mountains concept art',
  cyberpunk: 'cyberpunk neon city night rain tokyo',
  city: 'city skyline twilight night architecture',
  tech: 'dark futuristic architecture minimal light',
};

const BLACKLIST_KEYWORDS = [
  'food', 'dumpling', 'dumplings', 'gyoza', 'dim sum', 'noodle', 'noodles', 'ramen',
  'meal', 'recipe', 'cooking', 'kitchen', 'dish', 'plate', 'restaurant', 'salad',
  'pizza', 'burger', 'sushi', 'pasta', 'sandwich', 'soup', 'steak', 'taco', 'tacos',
  'breakfast', 'dinner', 'lunch', 'dessert', 'cake', 'pastry', 'bread', 'bakery',
  'cupcake', 'cookie', 'cookies', 'snack', 'grocery', 'vegetable', 'vegetables',
  'television', 'smart tv', 'tv screen', 'led tv', 'oled tv', 'qled', 'flat screen',
  'remote control', 'living room tv', 'monitor display', 'laptop screen', 'device mockup',
  '3840', '2160', '3840x2160', '1920x1080', '2560x1440', '1080p', '4k uhd', '8k uhd',
  'infographic', 'chart', 'diagram', 'graph', 'presentation', 'flyer', 'brochure',
  'coupon', 'discount', 'advertisement', 'billboard', 'quote', 'slogan', 'meme',
  'screenshot', 'wireframe', 'template', 'resume', 'invoice', 'receipt', 'document',
  'logo', 'badge', 'sticker', 'clipart', 'dog', 'dogs', 'puppy', 'puppies', 'cat',
  'cats', 'kitten', 'kittens', 'hamster', 'selfie', 'headshot', 'passport photo',
  'horizon zero dawn', 'horizon forbidden west', 'zero dawn', 'forbidden west',
  'aloy', 'playstation', 'ps4', 'ps5', 'xbox', 'nintendo', 'game logo',
  'video game logo', 'title screen', 'box art', 'cover art', 'brand logo',
];

const MULTILINGUAL_ALIASES: Record<string, string> = {
  voiture: 'car', voitures: 'cars', auto: 'car', moto: 'motorcycle', motos: 'motorcycle',
  avion: 'airplane', bateau: 'ship', chat: 'cat', chats: 'cats', chien: 'dog', chiens: 'dogs',
  cheval: 'horse', chevaux: 'horses', loup: 'wolf', montagne: 'mountain', montagnes: 'mountains',
  foret: 'forest', 'forêt': 'forest', plage: 'beach', mer: 'ocean', ciel: 'sky', nuit: 'night',
  noir: 'dark black', sombre: 'dark', espace: 'space galaxy', lune: 'moon', soleil: 'sunset',
  ville: 'city skyline', fleur: 'flower', fleurs: 'flowers', 'désert': 'desert',
  foot: 'football soccer', football: 'football soccer', manga: 'anime manga',
  tomobil: 'car', tomobila: 'car', tomobilat: 'cars', sayara: 'car', sayarat: 'cars',
  tonobil: 'car', karhba: 'car', kora: 'football soccer', lba7r: 'ocean beach', bahr: 'ocean beach',
  jbala: 'mountains', jbel: 'mountain', lil: 'night dark', k7al: 'dark black', khal: 'dark black',
  sama: 'sky', '9amar': 'moon', warda: 'flower',
  'سيارة': 'car', 'سيارات': 'cars', 'سياره': 'car', 'دراجة': 'motorcycle',
  'قط': 'cat', 'قطة': 'cat', 'كلب': 'dog', 'حصان': 'horse', 'ذئب': 'wolf', 'أسد': 'lion',
  'جبل': 'mountain', 'جبال': 'mountains', 'بحر': 'ocean', 'غابة': 'forest', 'صحراء': 'desert',
  'فضاء': 'space galaxy', 'قمر': 'moon', 'ليل': 'night dark', 'أسود': 'dark black',
  'مدينة': 'city skyline', 'ورد': 'flower', 'ورود': 'flowers', 'أنمي': 'anime', 'انمي': 'anime',
  'كرة': 'football soccer', 'رياضة': 'sports', 'طبيعة': 'nature',
};

function stripNoiseKeywords(raw: string): string {
  return (raw || '').replace(NOISE_QUERY_PATTERN, ' ').replace(/\s+/g, ' ').trim();
}

function normalizeSearchQuery(raw: string): string {
  const stripped = stripNoiseKeywords(raw);
  if (!stripped) return '';
  const exact = MULTILINGUAL_ALIASES[stripped.toLowerCase()];
  if (exact) return exact;
  return stripped
    .split(/\s+/)
    .map((w) => MULTILINGUAL_ALIASES[w.toLowerCase()] || w)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchesSearchToken(haystack: string, token: string): boolean {
  const hay = (haystack || '').toLowerCase();
  const tk = (token || '').toLowerCase().trim();
  if (!hay || !tk) return false;
  const esc = tk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const stem = tk.length > 3 && tk.endsWith('s') ? tk.slice(0, -1) : tk;
  const escStem = stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (new RegExp(`\\b${esc}s?\\b`, 'i').test(hay)) return true;
  if (stem.length >= 3 && new RegExp(`\\b${escStem}s?\\b`, 'i').test(hay)) return true;
  if (
    (tk === 'car' || tk === 'cars') &&
    /\b(supercars?|hypercars?|sportscars?|racecars?|musclecars?|automotive|porsche|ferrari|lamborghini|lambo|bmw|mercedes|audi|mclaren|bugatti|gtr|nissan|supra|mustang|camaro|dodge|corvette|koenigsegg|pagani|bentley|aston|maserati|gt3|vehicle|sedan|coupe|suv)\b/i.test(hay)
  ) {
    return true;
  }
  return tk.length >= 5 && (hay.includes(tk) || hay.includes(stem));
}

function isBlacklistedText(itemText: string, userQuery = ''): boolean {
  const hay = (itemText || '').toLowerCase();
  if (!hay) return false;
  const userLower = (userQuery || '').toLowerCase();
  for (const kw of BLACKLIST_KEYWORDS) {
    if (userLower && userLower.includes(kw)) continue;
    if (kw.includes(' ') || /\d/.test(kw)) {
      if (hay.includes(kw)) return true;
    } else {
      const regex = new RegExp(`\\b${kw}\\b`, 'i');
      if (regex.test(hay)) return true;
    }
  }
  return false;
}

function matchesStrictOrientation(width: number, height: number, orientation: string): boolean {
  const o = (orientation || 'all').toLowerCase();
  if (!o || o === 'all') return true;
  if (!width || !height || width <= 0 || height <= 0) return false;
  if (o === 'landscape') return width > height && width / height >= 1.2;
  if (o === 'portrait') return height > width && height / width >= 1.15;
  if (o === 'square') {
    const r = width / height;
    return r >= 0.85 && r <= 1.18;
  }
  return true;
}

function getCurationQualityScore(itemText: string, width: number, height: number): number {
  const hay = (itemText || '').toLowerCase();
  let score = 0;
  if (width >= 3840 || height >= 2160) score += 12;
  else if (width >= 2560 || height >= 1440) score += 8;
  else if (width >= 1920 || height >= 1080) score += 4;
  for (const term of ['mountain', 'canyon', 'desert', 'alpine', 'aurora', 'nebula', 'galaxy', 'milky way', 'sunset', 'sunrise', 'forest', 'mist', 'ocean', 'cliff', 'minimal', 'architecture', 'cyberpunk', 'neon', 'tokyo', 'supercar', 'porsche', 'anime', 'fantasy', 'dark', 'obsidian']) {
    if (hay.includes(term)) score += 3;
  }
  return score;
}

function getShortTierLabel(width: number, height: number): string {
  const longest = Math.max(Number(width) || 0, Number(height) || 0);
  const shortest = Math.min(Number(width) || 0, Number(height) || 0);
  if (longest >= 3800 || shortest >= 2100) return '4K UHD';
  if (longest >= 2500 || shortest >= 1400) return '2K QHD';
  if (longest >= 1800 || shortest >= 1000) return 'Full HD';
  return 'HD';
}

function sanitizeTitle(title: string, width: number, height: number): string {
  const is4K = Math.max(width, height) >= 3800 || Math.min(width, height) >= 2100;
  let clean = (title || '')
    .replace(/\bIllustration\s+4K\b/gi, '')
    .replace(/\bWallpaper\s+4K\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!is4K) {
    clean = clean.replace(/\b(4k|8k|5k|uhd|ultra\s*hd)\b/gi, '').replace(/\s+/g, ' ').replace(/[-–—·:\s]+$/, '').trim();
  }
  return clean || `Scenic ${getShortTierLabel(width, height)} Artwork`;
}

function inferCategory(text: string, fallback = ''): string {
  const fb = (fallback || '').toLowerCase().trim();
  if (fb && fb !== 'all' && fb !== 'general' && fb !== 'trending') return fb;
  const hay = (text || '').toLowerCase();
  if (/\b(desert|canyon|western|cowboy|mesa|dune|dunes|frontier|arizona|utah|sahara)\b/.test(hay)) return 'western';
  if (/\b(galaxy|nebula|milky way|cosmos|universe|planet|astronaut|space|stars)\b/.test(hay)) return 'space';
  if (/\b(car|cars|supercar|hypercar|porsche|ferrari|lamborghini|bmw|mclaren|bugatti|automotive)\b/.test(hay)) return 'cars';
  if (/\b(anime|manga|otaku|ghibli|shonen|sakura)\b/.test(hay)) return 'anime';
  if (/\b(cyberpunk|synthwave|neon|vaporwave)\b/.test(hay)) return 'cyberpunk';
  if (/\b(fantasy|castle|dragon|knight|wizard|magic|mythical)\b/.test(hay)) return 'fantasy';
  if (/\b(amoled|oled|obsidian|pitch black)\b/.test(hay)) return 'amoled';
  if (/\b(minimal|minimalist|brutalist|monochrome)\b/.test(hay)) return 'minimalist';
  if (/\b(city|cityscape|skyline|tokyo|new york|street|building|architecture|bridge)\b/.test(hay)) return 'city';
  if (/\b(abstract|3d render|geometric|gradient|fractal)\b/.test(hay)) return 'abstract';
  if (/\b(tech|technology|code|coding|server|circuit|futuristic|matrix)\b/.test(hay)) return 'tech';
  if (/\b(dark|moody|night|midnight|shadow|fog|mist|storm|noir)\b/.test(hay)) return 'dark';
  if (/\b(mountain|mountains|alpine|lake|forest|ocean|sea|cliff|glacier|valley|river|waterfall|sunset|sunrise|nature|tree|trees|pine|peak|peaks|aurora)\b/.test(hay)) return 'nature';
  return 'scenic';
}

function extractMeaningfulTokens(query: string): string[] {
  return query
    .toLowerCase()
    .split(/\s+/)
    .map((t) => t.replace(/[^\p{L}\p{N}-]/gu, ''))
    .filter((t) => t.length >= 2 && !STOP_SEARCH_WORDS.has(t));
}

async function fetchPinterestRssWallpapers(
  query: string,
  category: string,
  page: number,
  perPage: number,
  strictQueryMatch = false
): Promise<UnifiedWallpaperResponseItem[]> {
  const boards = pickPinterestBoards(query || category, category, page);
  const tokens = extractMeaningfulTokens(query);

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
                'User-Agent': PINTEREST_UA,
                Accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.9',
                Referer: 'https://www.pinterest.com/',
              },
            },
            strictQueryMatch ? 2600 : 3500
          );
          if (!resp.ok) {
            console.warn(`[Vercel /api/wallpapers Pinterest RSS] ${board.url} HTTP ${resp.status}`);
            return [] as Array<{ item: UnifiedWallpaperResponseItem; score: number }>;
          }
          xml = await resp.text();
          if (xml && xml.includes('<item>')) {
            rssXmlCache.set(board.url, { xml, expiresAt: Date.now() + 10 * 60 * 1000 });
          }
        }
        if (!xml || !xml.includes('<item>')) return [];

        const list: Array<{ item: UnifiedWallpaperResponseItem; score: number }> = [];
        const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
        let match: RegExpExecArray | null;
        while ((match = itemRegex.exec(xml)) !== null) {
          const block = match[1];
          const titleRaw = decodeXml(block.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || '');
          const linkRaw = decodeXml(block.match(/<link>([\s\S]*?)<\/link>/i)?.[1] || '');
          const descRaw = decodeXml(block.match(/<description>([\s\S]*?)<\/description>/i)?.[1] || '');
          const rawImg = descRaw.match(/src=["'](https:\/\/i\.pinimg\.com\/[^"']+)["']/i)?.[1] || '';
          if (
            !rawImg ||
            rawImg.includes('/avatars/') ||
            rawImg.includes('/user/') ||
            rawImg.endsWith('.gif') ||
            !/\.(jpg|jpeg|png|webp)(\?|$)/i.test(rawImg)
          ) {
            continue;
          }

          const fullUrl = upgradePinterestUrl(rawImg, 'originals');
          const thumbUrl = upgradePinterestUrl(rawImg, '736x');
          const mediumUrl = upgradePinterestUrl(rawImg, '474x');
          const smallUrl = upgradePinterestUrl(rawImg, '236x');
          const pinId =
            linkRaw.match(/\/pin\/([^/]+)/)?.[1] ||
            fullUrl.split('/').pop()?.split('.')[0]?.slice(0, 14) ||
            String(list.length + 1);
          const cleanTitle =
            titleRaw.replace(/@\w+/g, '').replace(/#[\w-]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 90) ||
            `${board.label} Wallpaper`;

          let score = 0;
          if (tokens.length > 0) {
            const ownText = `${cleanTitle} ${descRaw}`.toLowerCase();
            const hay = strictQueryMatch ? ownText : `${ownText} ${board.keywords.join(' ')}`.toLowerCase();
            for (const tk of tokens) {
              if (matchesSearchToken(cleanTitle, tk)) score += 5;
              else if (matchesSearchToken(hay, tk)) score += 2;
            }
            if (strictQueryMatch && score === 0) {
              continue;
            }
          }

          list.push({
            score,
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
              category: inferCategory(`${cleanTitle} ${board.label}`, category !== 'all' ? category : ''),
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
        return list;
      } catch (err: any) {
        const reason = err?.name || err?.message || err;
        if (reason !== 'AbortError') {
          console.warn(`[Vercel /api/wallpapers Pinterest RSS] ${board.url} fallback:`, reason);
        }
        return [];
      }
    })
  );

  const pools: Array<Array<{ item: UnifiedWallpaperResponseItem; score: number }>> = [];
  for (const r of settled) {
    if (r.status === 'fulfilled' && r.value.length > 0) pools.push(r.value);
  }
  const merged: Array<{ item: UnifiedWallpaperResponseItem; score: number }> = [];
  const seenUrls = new Set<string>();
  const maxLen = pools.reduce((m, p) => Math.max(m, p.length), 0);
  for (let i = 0; i < maxLen; i++) {
    for (const p of pools) {
      if (i < p.length && !seenUrls.has(p[i].item.url)) {
        seenUrls.add(p[i].item.url);
        merged.push(p[i]);
      }
    }
  }
  if (tokens.length > 0) merged.sort((a, b) => b.score - a.score);
  const ordered = merged.map((x) => x.item);
  if (page > 1 && ordered.length > 10) {
    const offset = ((page - 1) * 12) % ordered.length;
    const rotated = [...ordered.slice(offset), ...ordered.slice(0, offset)];
    return rotated.slice(0, perPage);
  }
  return ordered.slice(0, perPage);
}

async function getPinterestGuestSession(): Promise<{ cookieStr: string; csrfToken: string }> {
  const now = Date.now();
  if (pinterestGuestSession && now < pinterestGuestSession.expiresAt && pinterestGuestSession.csrfToken) {
    return { cookieStr: pinterestGuestSession.cookieStr, csrfToken: pinterestGuestSession.csrfToken };
  }
  try {
    const resp = await fetchWithTimeout(
      'https://www.pinterest.com/',
      {
        headers: {
          'User-Agent': PINTEREST_UA,
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      },
      4000
    );
    if (!resp.ok) return { cookieStr: '', csrfToken: '' };
    const setCookies =
      typeof (resp.headers as any).getSetCookie === 'function'
        ? ((resp.headers as any).getSetCookie() as string[])
        : [resp.headers.get('set-cookie') || ''];
    const cookieStr = setCookies
      .map((c) => c.split(';')[0]?.trim())
      .filter(Boolean)
      .join('; ');
    const csrfToken = (cookieStr.match(/csrftoken=([^;]+)/) || [])[1] || '';
    if (!csrfToken) return { cookieStr: '', csrfToken: '' };
    pinterestGuestSession = { cookieStr, csrfToken, expiresAt: now + 10 * 60 * 1000 };
    return { cookieStr, csrfToken };
  } catch {
    return { cookieStr: '', csrfToken: '' };
  }
}

function normalizeLivePinterestPin(pin: any, category: string, fallbackQuery: string): UnifiedWallpaperResponseItem | null {
  if (!pin || typeof pin !== 'object') return null;
  if (pin.type && pin.type !== 'pin') return null;
  if (pin.is_video === true || Boolean(pin.videos)) return null;
  const images = pin.images || {};
  const origObj = images.orig || images['1200x'] || images['736x'] || images['474x'];
  const rawOrigUrl = String(origObj?.url || pin.image_large_url || '');
  if (!rawOrigUrl || !rawOrigUrl.includes('i.pinimg.com') || rawOrigUrl.includes('/avatars/') || rawOrigUrl.includes('.gif')) {
    return null;
  }
  const width = Number(origObj?.width || images['736x']?.width || 1080);
  const height = Number(origObj?.height || images['736x']?.height || 1920);
  if (width > 0 && height > 0 && width < 450 && height < 450) return null;

  const fullUrl = upgradePinterestUrl(rawOrigUrl, 'originals');
  const thumbUrl = upgradePinterestUrl(String(images['736x']?.url || rawOrigUrl), '736x');
  const mediumUrl = upgradePinterestUrl(String(images['474x']?.url || thumbUrl), '474x');
  const smallUrl = upgradePinterestUrl(String(images['236x']?.url || mediumUrl), '236x');
  const pickStr = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  const rawTitle =
    [pickStr(pin.grid_title), pickStr(pin.title), pickStr(pin.seo_alt_text), pickStr(pin.description)]
      .find((s) => s.length > 0) || '';
  const cleanRaw = rawTitle.replace(/#[\w-]+/g, '').replace(/\s+/g, ' ').trim();
  const cleanTitle = sanitizeTitle(
    cleanRaw.length > 2 ? cleanRaw.slice(0, 90) : `${fallbackQuery.replace(/\s+wallpaper$/i, '').trim() || 'Curated'} Wallpaper`,
    width,
    height
  );
  const pinnerName = String(pin.pinner?.full_name || pin.pinner?.username || '').trim() || 'Pinterest Curator';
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
    category: inferCategory(`${cleanTitle} ${fallbackQuery}`, category !== 'all' ? category : ''),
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

async function fetchPinterestBaseSearch(
  query: string,
  category: string,
  orientationParam: string,
  page: number,
  perPage: number
): Promise<UnifiedWallpaperResponseItem[]> {
  try {
    const { cookieStr, csrfToken } = await getPinterestGuestSession();
    if (!csrfToken) return [];
    const orientSuffix =
      orientationParam === 'portrait' ? ' phone' : orientationParam === 'landscape' ? ' desktop' : '';
    const searchTerm = /wallpaper/i.test(query)
      ? `${query}${orientSuffix}`.trim()
      : `${query} wallpaper${orientSuffix}`.trim();
    const cacheKey = searchTerm.toLowerCase();
    const prev = page > 1 ? pinterestBookmarkCache.get(`${cacheKey}|${page - 1}`) : undefined;
    const options: Record<string, unknown> = {
      query: searchTerm,
      scope: 'pins',
      page_size: Math.min(Math.max(perPage + 10, 28), 50),
    };
    if (prev) options.bookmarks = [prev.bookmark];
    const sourceUrl = `/search/pins/?q=${encodeURIComponent(searchTerm)}`;
    const endpoint = `https://www.pinterest.com/resource/BaseSearchResource/get/?source_url=${encodeURIComponent(
      sourceUrl
    )}&data=${encodeURIComponent(JSON.stringify({ options, context: {} }))}`;
    const resp = await fetchWithTimeout(
      endpoint,
      {
        headers: {
          'User-Agent': PINTEREST_UA,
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
      3800
    );
    if (!resp.ok) {
      if (resp.status === 401 || resp.status === 403 || resp.status === 429) {
        pinterestGuestSession = null;
      }
      return [];
    }
    const json: any = await resp.json();
    const nextBookmark = json?.resource_response?.bookmark;
    if (typeof nextBookmark === 'string' && nextBookmark.length > 0 && !nextBookmark.includes('-end-')) {
      pinterestBookmarkCache.set(`${cacheKey}|${page}`, { bookmark: nextBookmark, ts: Date.now() });
    }
    const results = json?.resource_response?.data?.results;
    if (!Array.isArray(results)) return [];
    const items: UnifiedWallpaperResponseItem[] = [];
    for (const rawPin of results) {
      const normalized = normalizeLivePinterestPin(rawPin, category, query);
      if (normalized) items.push(normalized);
    }
    return items;
  } catch {
    return [];
  }
}

async function fetchPinterestHtmlFallback(
  query: string,
  category: string,
  orientationParam: string
): Promise<UnifiedWallpaperResponseItem[]> {
  try {
    const orientSuffix =
      orientationParam === 'portrait' ? ' phone' : orientationParam === 'landscape' ? ' desktop' : '';
    const searchTerm = /wallpaper/i.test(query)
      ? `${query}${orientSuffix}`.trim()
      : `${query} wallpaper${orientSuffix}`.trim();
    const resp = await fetchWithTimeout(
      `https://www.pinterest.com/search/pins/?q=${encodeURIComponent(searchTerm)}`,
      {
        headers: {
          'User-Agent': PINTEREST_UA,
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          Referer: 'https://www.pinterest.com/',
        },
      },
      3800
    );
    if (!resp.ok) return [];
    const html = await resp.text();
    const items: UnifiedWallpaperResponseItem[] = [];
    const seen = new Set<string>();
    const scriptMatches = html.matchAll(
      /<script[^>]+id=["'](?:__PWS_DATA__|__PWS_INITIAL_PROPS__)["'][^>]*>([\s\S]*?)<\/script>/gi
    );
    const collect = (node: unknown, depth = 0) => {
      if (!node || depth > 12 || typeof node !== 'object') return;
      if (Array.isArray(node)) {
        for (const el of node) collect(el, depth + 1);
        return;
      }
      const obj = node as Record<string, unknown>;
      if (obj.images && typeof obj.images === 'object' && !obj.is_video && !obj.videos) {
        const normalized = normalizeLivePinterestPin(obj, category, query);
        if (normalized && !seen.has(normalized.url)) {
          seen.add(normalized.url);
          items.push(normalized);
        }
      }
      for (const val of Object.values(obj)) {
        if (val && typeof val === 'object') collect(val, depth + 1);
      }
    };
    for (const m of scriptMatches) {
      try {
        collect(JSON.parse(m[1]));
      } catch {
        // Ignore malformed script block
      }
    }
    return items;
  } catch {
    return [];
  }
}

function isWallhavenIntent(query: string, category: string): boolean {
  const text = `${query} ${category}`.toLowerCase();
  const keywords = [
    'anime', 'fantasy', 'cyberpunk', 'digital art', 'manga', 'comic',
    'scifi', 'sci-fi', 'synthwave', 'gaming', 'game', 'waifu',
    'genshin', 'concept art', 'pixel art', 'futuristic', 'mecha',
    'naruto', 'goku', 'luffy', 'dragon ball', 'one piece', 'attack on titan',
    'demon slayer', 'jujutsu', 'gojo', 'valorant', 'elden ring', 'fortnite',
    'minecraft', 'batman', 'spiderman', 'spider-man', 'joker', 'marvel',
    'iron man', 'zelda', 'pokemon', 'samurai', 'katana', 'dragon', 'neon',
  ];
  return (
    category === 'anime' ||
    category === 'fantasy' ||
    category === 'cyberpunk' ||
    keywords.some((kw) => text.includes(kw))
  );
}

function isPixabayIllustrationIntent(query: string, category: string): boolean {
  const text = `${query} ${category}`.toLowerCase();
  const keywords = [
    'illustration', 'illustrations', 'vector', 'vectors', 'cartoon',
    'drawing', 'drawings', 'clipart', 'graphic', 'sketch', 'doodle', 'pattern',
  ];
  return keywords.some((kw) => text.includes(kw));
}

function isAestheticLifestyleIntent(query: string, category: string): boolean {
  const text = `${query} ${category}`.toLowerCase();
  const keywords = [
    'aesthetic', 'minimalist', 'minimal', 'architecture', 'lifestyle',
    'interior', 'coffee', 'cozy', 'travel', 'street', 'portrait', 'plants', 'nature',
  ];
  return (
    category === 'minimalist' ||
    category === 'nature' ||
    keywords.some((kw) => text.includes(kw))
  );
}

function interleaveAndShuffle<T>(...arrays: T[][]): T[] {
  const valid = arrays.filter((a) => a && a.length > 0);
  if (valid.length === 0) return [];
  if (valid.length === 1) return valid[0];
  const list: T[] = [];
  const maxLen = Math.max(...valid.map((a) => a.length));
  for (let i = 0; i < maxLen; i++) {
    for (const arr of valid) {
      if (i < arr.length) list.push(arr[i]);
    }
  }
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.max(0, i - Math.floor(Math.random() * 3));
    const t = list[i];
    list[i] = list[j];
    list[j] = t;
  }
  return list;
}

export default async function handler(req: VercelReq, res: VercelRes) {
  try {
    const rawQuery = (typeof req.query?.query === 'string' ? req.query.query : '')?.trim() || '';
    const category = (typeof req.query?.category === 'string' ? req.query.category : '')?.trim() || '';
    const color = (typeof req.query?.color === 'string' ? req.query.color : '')?.trim() || '';
    const size = (typeof req.query?.size === 'string' ? req.query.size : '')?.trim() || '';
    const orientationParam = ((typeof req.query?.orientation === 'string' ? req.query.orientation : '')?.trim() || '').toLowerCase();
    const sourceParam = (typeof req.query?.source === 'string' ? req.query.source : 'all')?.trim().toLowerCase() || 'all';
    const page = Math.max(1, parseInt((typeof req.query?.page === 'string' ? req.query.page : '1'), 10) || 1);
    const perPage = Math.min(
      80,
      Math.max(
        12,
        parseInt(
          (typeof req.query?.per_page === 'string'
            ? req.query.per_page
            : typeof req.query?.perPage === 'string'
            ? req.query.perPage
            : '36'),
          10
        ) || 36
      )
    );

    const cleanedUserQuery = normalizeSearchQuery(rawQuery);
    const isDefaultBrowse = !cleanedUserQuery && (!category || category === 'all');
    const effectiveScenicQuery =
      cleanedUserQuery ||
      (category && category !== 'all'
        ? CATEGORY_SCENIC_DEFAULTS[category.toLowerCase()] || category
        : CURATED_DEFAULT_SCENES[(page - 1) % CURATED_DEFAULT_SCENES.length]);

    const cacheKey = `${cleanedUserQuery.toLowerCase()}|${category.toLowerCase()}|${orientationParam}|${color}|${size}|${sourceParam}|${page}|${perPage}`;
    const cachedHit = wallpapersResponseCache.get(cacheKey);
    if (cachedHit && Date.now() < cachedHit.expiresAt) {
      res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=7200');
      return res.status(200).json(cachedHit.payload);
    }

    const searchTokens = extractMeaningfulTokens(cleanedUserQuery);
    const isSpecificSearch = searchTokens.length > 0;

    const rankSearchResults = (arrays: any[][]): UnifiedWallpaperResponseItem[] => {
      const phrase = searchTokens.join(' ');
      const matched: Array<{ item: any; score: number }> = [];

      for (const arr of arrays) {
        if (!arr || arr.length === 0) continue;
        arr.forEach((item: any, rankIdx: number) => {
          if (!item) return;
          const hay = `${item.title || ''} ${item.category || ''}`.toLowerCase();
          let tokenHits = 0;
          for (const tk of searchTokens) {
            if (matchesSearchToken(hay, tk)) {
              tokenHits++;
            }
          }
          const strictProvider = Boolean(item._strictMatch);
          const hasExactPhrase = phrase.length >= 2 && new RegExp(`\\b${phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(hay);
          const hasAllTokens = tokenHits === searchTokens.length;

          let score = 0;
          if (hasExactPhrase) score += 45;
          if (hasAllTokens) score += 25;
          score += tokenHits * 14;
          if (strictProvider) score += 18;
          score -= rankIdx * 0.4;

          if (tokenHits > 0 || strictProvider) {
            matched.push({ item, score });
          }
        });
      }

      matched.sort((a, b) => b.score - a.score);
      // Never pad an explicit search with unrelated stock photos
      return matched.map((m) => m.item);
    };

    const mergeResults = (...arrays: any[][]) =>
      isSpecificSearch ? rankSearchResults(arrays) : interleaveAndShuffle(...arrays);

    const isWh = isWallhavenIntent(rawQuery, category);
    const isPb = isPixabayIllustrationIntent(rawQuery, category);
    const isAes = isAestheticLifestyleIntent(rawQuery, category);

    const fetchWallhaven = async (count: number) => {
      try {
        if (Date.now() < wallhavenCooldownUntil) return [];
        const baseWQuery = effectiveScenicQuery;
        const wQuery = isDefaultBrowse
          ? `${baseWQuery.replace(/\bhorizon\b/gi, '').trim()} -game -logo`
          : baseWQuery;
        const whCacheKey = `${wQuery.toLowerCase()}|${orientationParam}|${page}`;
        const whCached = wallhavenQueryCache.get(whCacheKey);
        if (whCached && Date.now() < whCached.expiresAt) {
          return whCached.items.slice(0, count);
        }
        const whKey = process.env.WALLHAVEN_API_KEY?.trim() || '';
        const keyParam = whKey ? `apikey=${encodeURIComponent(whKey)}&` : '';
        const ratioParam =
          orientationParam === 'portrait'
            ? '&ratios=portrait'
            : orientationParam === 'landscape'
            ? '&ratios=landscape'
            : '';
        const sortingMode = isSpecificSearch ? 'relevance' : isDefaultBrowse ? 'toplist' : 'favorites';
        const categoriesParam = isDefaultBrowse ? '&categories=110' : '';
        const url = `https://wallhaven.cc/api/v1/search?${keyParam}q=${encodeURIComponent(
          wQuery
        )}&purity=100&sorting=${sortingMode}${categoriesParam}${ratioParam}&page=${page}`;
        const resp = await fetchWithTimeout(
          url,
          {
            headers: { 'User-Agent': 'PixelDrop-WallpaperApp/3.0', Accept: 'application/json' },
          },
          3200
        );
        if (resp.status === 429) {
          const retrySec = parseInt(resp.headers.get('retry-after') || '25', 10) || 25;
          wallhavenCooldownUntil = Date.now() + Math.min(Math.max(retrySec, 10), 60) * 1000;
          return [];
        }
        if (!resp.ok) return [];
        const data: any = await resp.json();
        const items = data.data || [];
        const mapped = items.map((item: Record<string, unknown>) => {
          const width = Number(item.dimension_x) || 1920;
          const height = Number(item.dimension_y) || 1080;
          const orientation: 'landscape' | 'portrait' | 'square' =
            width > height ? 'landscape' : width < height ? 'portrait' : 'square';
          const thumbs = item.thumbs as Record<string, string> | undefined;
          const highResUrl = String(item.path || item.url || '');
          const thumbUrl = String(thumbs?.large || thumbs?.small || highResUrl);
          const cleanBase = baseWQuery.charAt(0).toUpperCase() + baseWQuery.slice(1);
          const cleanTitle = sanitizeTitle(`${cleanBase} (${getShortTierLabel(width, height)})`, width, height);
          const resolvedCategory = inferCategory(cleanBase, category !== 'all' ? category : String(item.category || ''));
          return {
            id: `wallhaven-${String(item.id)}`,
            url: highResUrl,
            thumbnail: thumbUrl,
            source: 'wallhaven' as const,
            photographer: 'Wallhaven Artist',
            width,
            height,
            title: cleanTitle,
            authorName: 'Wallhaven Artist',
            authorProfile: String(item.url || 'https://wallhaven.cc'),
            category: resolvedCategory,
            orientation,
            _strictMatch: isSpecificSearch,
            src: {
              original: highResUrl,
              large2x: highResUrl,
              large: thumbUrl,
              medium: thumbUrl,
              small: String(thumbs?.small || thumbUrl),
              portrait: thumbUrl,
              landscape: highResUrl,
              tiny: String(thumbs?.small || thumbUrl),
            },
          };
        });
        if (mapped.length > 0) {
          if (wallhavenQueryCache.size > 120) {
            const oldest = wallhavenQueryCache.keys().next().value;
            if (oldest) wallhavenQueryCache.delete(oldest);
          }
          wallhavenQueryCache.set(whCacheKey, { items: mapped, expiresAt: Date.now() + 10 * 60 * 1000 });
        }
        return mapped.slice(0, count);
      } catch {
        return [];
      }
    };

    const fetchPixabay = async (count: number, isIllus = false) => {
      try {
        const pbKey = process.env.PIXABAY_API_KEY?.trim();
        if (!pbKey) return [];
        const pbQuery = effectiveScenicQuery;
        const imgType = isIllus ? 'illustration' : 'all';
        const pbOrientation =
          orientationParam === 'portrait'
            ? 'vertical'
            : orientationParam === 'landscape'
            ? 'horizontal'
            : 'all';
        const limit = Math.min(Math.max(count, 3), 50);
        const url = `https://pixabay.com/api/?key=${encodeURIComponent(
          pbKey
        )}&q=${encodeURIComponent(pbQuery)}&image_type=${imgType}&orientation=${pbOrientation}&safesearch=true&page=${page}&per_page=${limit}`;
        const resp = await fetchWithTimeout(url, {}, 3200);
        if (!resp.ok) return [];
        const data: any = await resp.json();
        const hits = data.hits || [];
        return hits.map((hit: Record<string, unknown>) => {
          const width = Number(hit.imageWidth) || 1920;
          const height = Number(hit.imageHeight) || 1080;
          const orientation: 'landscape' | 'portrait' | 'square' =
            width > height ? 'landscape' : width < height ? 'portrait' : 'square';
          const highResUrl = String(hit.largeImageURL || hit.imageURL || hit.webformatURL || '');
          const thumbUrl = String(hit.webformatURL || hit.previewURL || highResUrl);
          const photographer = String(hit.user || 'Pixabay Creator');
          const tags = String(hit.tags || '');
          const title = sanitizeTitle((tags.split(',')[0] || pbQuery).trim(), width, height);
          return {
            id: `pixabay-${String(hit.id)}`,
            url: highResUrl,
            thumbnail: thumbUrl,
            source: 'pixabay' as const,
            photographer,
            width,
            height,
            title,
            authorName: photographer,
            authorProfile: hit.user_id ? `https://pixabay.com/users/${hit.user}-${hit.user_id}/` : 'https://pixabay.com',
            category: inferCategory(`${tags} ${pbQuery}`, category !== 'all' ? category : isIllus ? 'illustration' : ''),
            orientation,
            src: {
              original: highResUrl,
              large2x: highResUrl,
              large: thumbUrl,
              medium: thumbUrl,
              small: String(hit.previewURL || thumbUrl),
              portrait: thumbUrl,
              landscape: highResUrl,
              tiny: String(hit.previewURL || thumbUrl),
            },
          };
        });
      } catch {
        return [];
      }
    };

    const fetchUnsplash = async (count: number) => {
      try {
        const unsKey = (process.env.UNSPLASH_ACCESS_KEY || 'Vl7pE2WkmQT6APUmQOkcNTasiaCCpLd-ckpqhjZpxcI').trim();
        if (!unsKey) return [];
        const uQuery = effectiveScenicQuery;
        const unsplashOrient =
          orientationParam === 'portrait' || orientationParam === 'landscape'
            ? `&orientation=${orientationParam}`
            : '';
        const url = uQuery
          ? `https://api.unsplash.com/search/photos?client_id=${encodeURIComponent(
              unsKey
            )}&query=${encodeURIComponent(uQuery)}&page=${page}&per_page=${count}${unsplashOrient}`
          : `https://api.unsplash.com/photos?client_id=${encodeURIComponent(
              unsKey
            )}&page=${page}&per_page=${count}&order_by=popular`;
        const resp = await fetchWithTimeout(url, { headers: { 'Accept-Version': 'v1' } }, 3200);
        if (!resp.ok) return [];
        const data: any = await resp.json();
        const items = Array.isArray(data) ? data : data.results || [];
        return items.map((item: Record<string, unknown>) => {
          const width = Number(item.width) || 1920;
          const height = Number(item.height) || 1080;
          const orientation: 'landscape' | 'portrait' | 'square' =
            width > height ? 'landscape' : width < height ? 'portrait' : 'square';
          const urls = item.urls as Record<string, string> | undefined;
          const highResUrl = String(urls?.raw || urls?.full || urls?.regular || '');
          const thumbUrl = String(urls?.regular || urls?.small || urls?.thumb || highResUrl);
          const user = item.user as Record<string, unknown> | undefined;
          const photographer = String(user?.name || user?.username || 'Unsplash Creator');
          const userLinks = user?.links as Record<string, string> | undefined;
          const altDesc = String(item.alt_description || item.description || '').trim();
          return {
            id: `unsplash-${String(item.id)}`,
            url: highResUrl,
            thumbnail: thumbUrl,
            source: 'unsplash' as const,
            photographer,
            width,
            height,
            title: sanitizeTitle(altDesc ? altDesc.charAt(0).toUpperCase() + altDesc.slice(1) : uQuery || 'Scenic View', width, height),
            authorName: photographer,
            authorProfile: String(userLinks?.html || 'https://unsplash.com'),
            category: inferCategory(`${altDesc} ${uQuery}`, category !== 'all' ? category : ''),
            orientation,
            src: {
              original: highResUrl,
              large2x: String(urls?.full || highResUrl),
              large: thumbUrl,
              medium: String(urls?.small || thumbUrl),
              small: String(urls?.small || thumbUrl),
              portrait: thumbUrl,
              landscape: highResUrl,
              tiny: String(urls?.thumb || thumbUrl),
            },
          };
        });
      } catch {
        return [];
      }
    };

    const fetchPexels = async (count: number) => {
      try {
        const pxKey = process.env.PEXELS_API_KEY?.trim();
        if (!pxKey) return [];
        const pxQuery = effectiveScenicQuery;
        let url = '';
        if (pxQuery) {
          const searchParams = new URLSearchParams();
          searchParams.set('query', pxQuery);
          searchParams.set('page', String(page));
          searchParams.set('per_page', String(count));
          if (color && color !== 'all') searchParams.set('color', color);
          if (size && size !== 'all') searchParams.set('size', size);
          if (orientationParam && orientationParam !== 'all') {
            searchParams.set('orientation', orientationParam);
          }
          url = `https://api.pexels.com/v1/search?${searchParams.toString()}`;
        } else {
          url = `https://api.pexels.com/v1/curated?page=${page}&per_page=${count}`;
        }
        const resp = await fetchWithTimeout(url, { headers: { Authorization: pxKey } }, 3200);
        if (!resp.ok) return [];
        const data: any = await resp.json();
        const photos = data.photos || [];
        return photos.map((photo: Record<string, unknown>) => {
          const width = Number(photo.width) || 1920;
          const height = Number(photo.height) || 1080;
          const orientation: 'landscape' | 'portrait' | 'square' =
            width > height ? 'landscape' : width < height ? 'portrait' : 'square';
          const src = photo.src as Record<string, string> | undefined;
          const highResUrl = String(src?.original || src?.large2x || photo.url || '');
          const thumbUrl = String(src?.large || src?.medium || highResUrl);
          const photographer = String(photo.photographer || 'Pexels Creator');
          return {
            id: `pexels-${String(photo.id)}`,
            url: highResUrl,
            thumbnail: thumbUrl,
            source: 'pexels' as const,
            photographer,
            width,
            height,
            title: sanitizeTitle(String(photo.alt || pxQuery || 'Curated View').trim(), width, height),
            authorName: photographer,
            authorProfile: String(photo.photographer_url || 'https://www.pexels.com'),
            category: inferCategory(`${String(photo.alt || '')} ${pxQuery}`, category !== 'all' ? category : ''),
            orientation,
            color: String(photo.avg_color || color || '#18181b'),
            src: {
              original: highResUrl,
              large2x: String(src?.large2x || highResUrl),
              large: thumbUrl,
              medium: String(src?.medium || thumbUrl),
              small: String(src?.small || thumbUrl),
              portrait: String(src?.portrait || thumbUrl),
              landscape: String(src?.landscape || highResUrl),
              tiny: String(src?.tiny || thumbUrl),
            },
          };
        });
      } catch {
        return [];
      }
    };

    const fetchPinterest = async (count: number) => {
      // RSS pins are portrait 1080x1920; skip them on default PC landscape feeds.
      // For specific searches (e.g. gojo, sukuna, car), run live BaseSearchResource so Vercel matches AI Studio!
      if (orientationParam === 'landscape' && sourceParam !== 'pinterest' && !isSpecificSearch) {
        return [];
      }
      if (isSpecificSearch) {
        const [livePins, rssPins] = await Promise.all([
          fetchPinterestBaseSearch(cleanedUserQuery, category, orientationParam, page, count),
          orientationParam === 'landscape'
            ? Promise.resolve([])
            : fetchPinterestRssWallpapers(cleanedUserQuery, category, page, count, true),
        ]);
        const merged: any[] = [];
        const seen = new Set<string>();
        const maxLen = Math.max(livePins.length, rssPins.length);
        for (let i = 0; i < maxLen; i++) {
          if (i < livePins.length && !seen.has(livePins[i].url)) {
            seen.add(livePins[i].url);
            // Live Pinterest BaseSearchResource pins match the user's exact query (even if title uses nickname/emoji like "Satoru")
            merged.push({ ...livePins[i], _strictMatch: true });
          }
          if (i < rssPins.length && !seen.has(rssPins[i].url)) {
            seen.add(rssPins[i].url);
            merged.push(rssPins[i]);
          }
        }
        if (merged.length === 0) {
          const htmlPins = await fetchPinterestHtmlFallback(cleanedUserQuery, category, orientationParam);
          return htmlPins.map((p) => ({ ...p, _strictMatch: true }));
        }
        return merged.slice(0, count);
      }
      return fetchPinterestRssWallpapers(cleanedUserQuery, category, page, count, false);
    };

    let collected: UnifiedWallpaperResponseItem[] = [];
    const sourcesUsed: string[] = [];
    const hasAdvancedPexelsFilter = Boolean((color && color !== 'all') || (size && size !== 'all'));
    const largeChunk = Math.max(20, Math.ceil(perPage * 0.65));
    const pinChunk =
      orientationParam === 'landscape' && !isSpecificSearch
        ? 0
        : Math.max(16, Math.ceil(perPage / 2));

    if (sourceParam === 'pinterest') {
      const pin = await fetchPinterest(perPage);
      if (pin.length > 0) sourcesUsed.push('Pinterest');
      collected = pin;
    } else if (hasAdvancedPexelsFilter) {
      const [px, pin] = await Promise.all([
        fetchPexels(perPage),
        fetchPinterest(Math.min(12, pinChunk)),
      ]);
      if (px.length > 0) sourcesUsed.push('pexels');
      if (pin.length > 0) sourcesUsed.push('Pinterest');
      collected = mergeResults(px, pin);
    } else if (isWh) {
      const [wh, pb, pin, uns] = await Promise.all([
        fetchWallhaven(perPage),
        fetchPixabay(largeChunk, true),
        fetchPinterest(pinChunk),
        isSpecificSearch ? fetchUnsplash(12) : Promise.resolve([]),
      ]);
      if (wh.length > 0) sourcesUsed.push('wallhaven');
      if (pb.length > 0) sourcesUsed.push('pixabay');
      if (pin.length > 0) sourcesUsed.push('Pinterest');
      if (uns.length > 0) sourcesUsed.push('unsplash');
      collected = mergeResults(wh, pin, uns, pb);
      if (collected.length < 18) {
        const px = await fetchPexels(largeChunk);
        if (px.length > 0) {
          sourcesUsed.push('pexels');
          collected = mergeResults(collected, px);
        }
      }
    } else if (isPb) {
      const [pb, wh, pin] = await Promise.all([
        fetchPixabay(perPage, true),
        fetchWallhaven(largeChunk),
        fetchPinterest(pinChunk),
      ]);
      if (pb.length > 0) sourcesUsed.push('pixabay');
      if (wh.length > 0) sourcesUsed.push('wallhaven');
      if (pin.length > 0) sourcesUsed.push('Pinterest');
      collected = mergeResults(pb, pin, wh);
      if (collected.length < 18) {
        const px = await fetchPexels(largeChunk);
        if (px.length > 0) {
          sourcesUsed.push('pexels');
          collected = mergeResults(collected, px);
        }
      }
    } else if (isAes) {
      const [uns, px, pin, pb, wh] = await Promise.all([
        fetchUnsplash(largeChunk),
        fetchPexels(largeChunk),
        fetchPinterest(pinChunk),
        fetchPixabay(Math.max(12, Math.floor(perPage / 3)), false),
        isSpecificSearch ? fetchWallhaven(14) : Promise.resolve([]),
      ]);
      if (uns.length > 0) sourcesUsed.push('unsplash');
      if (px.length > 0) sourcesUsed.push('pexels');
      if (pin.length > 0) sourcesUsed.push('Pinterest');
      if (pb.length > 0) sourcesUsed.push('pixabay');
      if (wh.length > 0) sourcesUsed.push('wallhaven');
      collected = mergeResults(uns, px, pin, wh, pb);
    } else {
      const [px, uns, pb, wh, pin] = await Promise.all([
        fetchPexels(largeChunk),
        fetchUnsplash(largeChunk),
        fetchPixabay(largeChunk, false),
        fetchWallhaven(largeChunk),
        fetchPinterest(pinChunk),
      ]);
      if (px.length > 0) sourcesUsed.push('pexels');
      if (uns.length > 0) sourcesUsed.push('unsplash');
      if (pb.length > 0) sourcesUsed.push('pixabay');
      if (wh.length > 0) sourcesUsed.push('wallhaven');
      if (pin.length > 0) sourcesUsed.push('Pinterest');
      collected = mergeResults(wh, pin, px, uns, pb);
    }

    const seenUrls = new Set<string>();
    collected = collected
      .filter((w) => {
        if (!w?.url || !w.url.startsWith('http') || seenUrls.has(w.url)) return false;
        if (isBlacklistedText(w.title || '', `${rawQuery} ${cleanedUserQuery}`)) return false;
        if (!matchesStrictOrientation(w.width, w.height, orientationParam)) return false;
        seenUrls.add(w.url);
        return true;
      })
      .map((w: any) => {
        if ('_strictMatch' in w) {
          const { _strictMatch, ...clean } = w;
          return clean;
        }
        return w;
      });

    if (!isSpecificSearch && page === 1 && collected.length > 6) {
      collected = [...collected].sort(
        (a, b) =>
          getCurationQualityScore(b.title || '', b.width || 0, b.height || 0) -
          getCurationQualityScore(a.title || '', a.width || 0, a.height || 0)
      );
    }

    const legacyPhotos = collected.map((w) => ({
      id: w.id,
      url: w.url,
      photographer: w.photographer,
      photographer_url: w.authorProfile || '',
      photographer_id: 0,
      width: w.width,
      height: w.height,
      src: w.src!,
      alt: w.title,
    }));

    const payload = {
      page,
      per_page: perPage,
      total_results: Math.max(collected.length * 16, 480),
      source: sourcesUsed.length === 1 ? sourcesUsed[0] : sourcesUsed.length > 1 ? 'multi' : 'fallback',
      sources_used: sourcesUsed,
      wallpapers: collected,
      photos: legacyPhotos,
    };

    if (collected.length > 0) {
      if (wallpapersResponseCache.size > 150) {
        const oldestKey = wallpapersResponseCache.keys().next().value;
        if (oldestKey) wallpapersResponseCache.delete(oldestKey);
      }
      wallpapersResponseCache.set(cacheKey, {
        payload,
        expiresAt: Date.now() + 2 * 60 * 1000,
      });
    }

    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=7200');
    return res.status(200).json(payload);
  } catch (error) {
    console.error('[Vercel Serverless /api/wallpapers] Error:', error);
    return res.status(500).json({
      error: 'Server error aggregating wallpapers multi-source stream',
      wallpapers: [],
      photos: [],
      total_results: 0,
      fallback: true,
    });
  }
}
