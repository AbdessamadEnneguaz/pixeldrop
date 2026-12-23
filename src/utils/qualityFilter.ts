/**
 * Shared quality, noise-stripping, and strict orientation utilities
 * to eliminate off-topic stock photos (food, TVs with "4K" text, memes, dogs/cats, infographics)
 * and guarantee strict aspect-ratio matching for PC (landscape) and Phone (portrait) modes.
 */

export const NOISE_QUERY_PATTERN =
  /\b(4k|8k|5k|uhd|ultra\s*hd|full\s*hd|hd|1080p|1440p|2160p|3840x2160|2560x1440|1920x1080|wallpapers?|backgrounds?|screensavers?|free\s*download|desktop\s*background|phone\s*background)\b/gi;

export const BLACKLIST_KEYWORDS: string[] = [
  // Food & dishes
  'food', 'dumpling', 'dumplings', 'gyoza', 'dim sum', 'noodle', 'noodles', 'ramen',
  'meal', 'recipe', 'cooking', 'kitchen', 'dish', 'plate', 'restaurant', 'salad',
  'pizza', 'burger', 'sushi', 'pasta', 'sandwich', 'soup', 'steak', 'taco', 'tacos',
  'breakfast', 'dinner', 'lunch', 'dessert', 'cake', 'pastry', 'bread', 'bakery',
  'cupcake', 'cookie', 'cookies', 'snack', 'grocery', 'vegetable', 'vegetables',
  'fruit bowl', 'appetizer', 'curry', 'rice bowl', 'frying pan',
  // TVs, monitors, display specs & marketing mockups
  'television', 'smart tv', 'tv screen', 'led tv', 'oled tv', 'qled', 'flat screen',
  'remote control', 'living room tv', 'home theater tv', 'monitor display',
  'laptop screen', 'computer screen', 'desktop screen', 'phone mockup', 'device mockup',
  '3840', '2160', '3840x2160', '1920x1080', '2560x1440', '1080p', '4k uhd', '8k uhd',
  'resolution chart', 'aspect ratio', 'screen test', 'test pattern',
  // Text graphics, infographics, memes, documents
  'infographic', 'chart', 'diagram', 'graph', 'spreadsheet', 'presentation',
  'powerpoint', 'slide deck', 'flyer', 'brochure', 'coupon', 'discount', 'sale banner',
  'advertisement', 'billboard', 'signage', 'quote', 'slogan', 'motivational text',
  'typography poster', 'text overlay', 'lettering', 'calligraphy', 'meme',
  'screenshot', 'wireframe', 'ui kit', 'template', 'resume', 'invoice', 'receipt',
  'document', 'newspaper', 'magazine cover', 'business card', 'watermark', 'logo',
  'icon pack', 'badge', 'sticker', 'clipart', 'coloring page', 'crossword', 'puzzle',
  // Random pets / everyday portraits that sneak in via generic "4K" queries
  'dog', 'dogs', 'puppy', 'puppies', 'doggy', 'canine', 'bulldog', 'retriever',
  'poodle', 'husky puppy', 'beagle', 'corgi', 'cat', 'cats', 'kitten', 'kittens',
  'hamster', 'guinea pig', 'selfie', 'headshot', 'passport photo', 'wedding photo',
  'dental', 'medical', 'syringe', 'pills', 'pharmacy', 'classroom', 'office meeting',
  // Video game logos / box art / branded title screens
  'horizon zero dawn', 'horizon forbidden west', 'zero dawn', 'forbidden west',
  'aloy', 'playstation', 'ps4', 'ps5', 'xbox', 'nintendo', 'game logo',
  'video game logo', 'title screen', 'box art', 'cover art', 'brand logo',
];

export const CURATED_DEFAULT_SCENES: string[] = [
  'mountain lake alpine sunrise landscape',
  'desert red rock canyon golden sunset',
  'misty pine forest dark moody atmosphere',
  'milky way night sky dramatic landscape',
  'minimalist brutalist architecture shadows light',
  'dramatic ocean cliffs waves twilight',
];

export interface ResolutionTierInfo {
  tier: '4k' | '2k' | 'fhd' | 'hd';
  is4K: boolean;
  is2K: boolean;
  originalLabel: string;
  originalBadge: string;
  shortLabel: string;
}

/**
 * Computes the honest native resolution tier from actual pixel dimensions.
 */
export function getResolutionTier(width: number, height: number): ResolutionTierInfo {
  const w = Number(width) || 0;
  const h = Number(height) || 0;
  const longest = Math.max(w, h);
  const shortest = Math.min(w, h);

  if (longest >= 3800 || shortest >= 2100) {
    return {
      tier: '4k',
      is4K: true,
      is2K: true,
      originalLabel: 'Original 4K',
      originalBadge: '4K Native',
      shortLabel: '4K UHD',
    };
  }
  if (longest >= 2500 || shortest >= 1400) {
    return {
      tier: '2k',
      is4K: false,
      is2K: true,
      originalLabel: 'Original 2K',
      originalBadge: '2K Native',
      shortLabel: '2K QHD',
    };
  }
  if (longest >= 1800 || shortest >= 1000) {
    return {
      tier: 'fhd',
      is4K: false,
      is2K: false,
      originalLabel: 'Original Full HD',
      originalBadge: '1080p Native',
      shortLabel: 'Full HD',
    };
  }
  return {
    tier: 'hd',
    is4K: false,
    is2K: false,
    originalLabel: 'Original Size',
    originalBadge: w > 0 && h > 0 ? `${w}×${h}` : 'HD Native',
    shortLabel: 'HD',
  };
}

/**
 * Strips misleading "4K", "8K", "UHD", or fake "Illustration 4K" labels from titles
 * when the image's native dimensions do not meet 4K resolution.
 */
export function sanitizeWallpaperTitle(title: string, width: number, height: number): string {
  const tier = getResolutionTier(width, height);
  let clean = (title || '')
    .replace(/\bIllustration\s+4K\b/gi, '')
    .replace(/\bWallpaper\s+4K\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!tier.is4K) {
    clean = clean
      .replace(/\b(4k|8k|5k|uhd|ultra\s*hd)\b/gi, '')
      .replace(/\s+/g, ' ')
      .replace(/[-–—·:\s]+$/, '')
      .trim();
  }

  return clean || `Scenic ${tier.shortLabel} Artwork`;
}

/**
 * Infers a real, meaningful category from title/tags so the UI never displays "All" or "General".
 */
export function inferCategoryFromText(text: string, fallback = ''): string {
  const cleanedFallback = (fallback || '').toLowerCase().trim();
  if (cleanedFallback && cleanedFallback !== 'all' && cleanedFallback !== 'general' && cleanedFallback !== 'trending') {
    return cleanedFallback;
  }

  const hay = (text || '').toLowerCase();
  if (/\b(desert|canyon|western|cowboy|mesa|dune|dunes|frontier|arizona|utah|sahara|monument valley)\b/.test(hay)) return 'western';
  if (/\b(galaxy|nebula|milky way|cosmos|universe|planet|astronaut|space|comet|asteroid|stars)\b/.test(hay)) return 'space';
  if (/\b(car|cars|supercar|hypercar|porsche|ferrari|lamborghini|bmw|mercedes|audi|mclaren|bugatti|automotive)\b/.test(hay)) return 'cars';
  if (/\b(anime|manga|otaku|chibi|ghibli|shonen|sakura|cherry blossom)\b/.test(hay)) return 'anime';
  if (/\b(cyberpunk|synthwave|neon|vaporwave|blade runner)\b/.test(hay)) return 'cyberpunk';
  if (/\b(fantasy|castle|dragon|knight|wizard|magic|mythical|elf)\b/.test(hay)) return 'fantasy';
  if (/\b(amoled|oled|obsidian|pitch black)\b/.test(hay)) return 'amoled';
  if (/\b(minimal|minimalist|brutalist|clean geometry|monochrome)\b/.test(hay)) return 'minimalist';
  if (/\b(city|cityscape|skyline|tokyo|new york|manhattan|street|building|skyscraper|architecture|bridge)\b/.test(hay)) return 'city';
  if (/\b(abstract|3d render|geometric|gradient|fractal|liquid)\b/.test(hay)) return 'abstract';
  if (/\b(tech|technology|code|coding|server|circuit|futuristic|robot|matrix)\b/.test(hay)) return 'tech';
  if (/\b(dark|moody|night|midnight|shadow|fog|mist|storm|noir)\b/.test(hay)) return 'dark';
  if (/\b(mountain|mountains|alpine|lake|forest|ocean|sea|cliff|glacier|valley|river|waterfall|sunset|sunrise|nature|tree|trees|pine|peak|peaks|aurora)\b/.test(hay)) return 'nature';

  return 'scenic';
}

/**
 * Strips generic resolution/filler keywords ("4K", "UHD", "wallpaper", "background")
 * before querying upstream stock photo APIs so APIs return real scenic art instead of
 * TVs labeled "4K" or resolution infographics.
 */
export function stripNoiseKeywords(rawQuery: string): string {
  const cleaned = (rawQuery || '')
    .replace(NOISE_QUERY_PATTERN, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned;
}

const MULTILINGUAL_QUERY_ALIASES: Record<string, string> = {
  // French -> English
  voiture: 'car',
  voitures: 'cars',
  auto: 'car',
  moto: 'motorcycle',
  motos: 'motorcycle',
  avion: 'airplane',
  bateau: 'ship',
  chat: 'cat',
  chats: 'cats',
  chien: 'dog',
  chiens: 'dogs',
  cheval: 'horse',
  chevaux: 'horses',
  loup: 'wolf',
  montagne: 'mountain',
  montagnes: 'mountains',
  foret: 'forest',
  'forêt': 'forest',
  plage: 'beach',
  mer: 'ocean',
  ciel: 'sky',
  nuit: 'night',
  noir: 'dark black',
  sombre: 'dark',
  espace: 'space galaxy',
  lune: 'moon',
  soleil: 'sunset',
  ville: 'city skyline',
  fleur: 'flower',
  fleurs: 'flowers',
  desert: 'desert',
  'désert': 'desert',
  anime: 'anime',
  manga: 'anime manga',
  football: 'football soccer',
  foot: 'football soccer',
  // Moroccan Darija / Arabic transliteration -> English
  tomobil: 'car',
  tomobila: 'car',
  tomobilat: 'cars',
  sayara: 'car',
  sayarat: 'cars',
  tonobil: 'car',
  karhba: 'car',
  kora: 'football soccer',
  lba7r: 'ocean beach',
  bahr: 'ocean beach',
  jbala: 'mountains',
  jbel: 'mountain',
  lil: 'night dark',
  k7al: 'dark black',
  khal: 'dark black',
  sama: 'sky',
  '9amar': 'moon',
  warda: 'flower',
  // Arabic script -> English
  'سيارة': 'car',
  'سيارات': 'cars',
  'سياره': 'car',
  'دراجة': 'motorcycle',
  'قط': 'cat',
  'قطة': 'cat',
  'كلب': 'dog',
  'حصان': 'horse',
  'ذئب': 'wolf',
  'أسد': 'lion',
  'جبل': 'mountain',
  'جبال': 'mountains',
  'بحر': 'ocean',
  'غابة': 'forest',
  'صحراء': 'desert',
  'فضاء': 'space galaxy',
  'قمر': 'moon',
  'ليل': 'night dark',
  'أسود': 'dark black',
  'مدينة': 'city skyline',
  'ورد': 'flower',
  'ورود': 'flowers',
  'أنمي': 'anime',
  'انمي': 'anime',
  'كرة': 'football soccer',
  'رياضة': 'sports',
  'طبيعة': 'nature',
};

/**
 * Strips noise keywords ("4K", "wallpaper", etc.) and maps common French, Arabic,
 * and Darija search terms to English so all upstream wallpaper APIs return accurate results.
 */
export function normalizeSearchQuery(rawQuery: string): string {
  const stripped = stripNoiseKeywords(rawQuery);
  if (!stripped) return '';
  const exactAlias = MULTILINGUAL_QUERY_ALIASES[stripped.toLowerCase()];
  if (exactAlias) return exactAlias;
  return stripped
    .split(/\s+/)
    .map((word) => {
      const lower = word.toLowerCase();
      return MULTILINGUAL_QUERY_ALIASES[lower] || word;
    })
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Word-boundary / compound-safe token check so short queries like "car"
 * match "car", "cars", "supercar", "hypercar" — NOT "card", "care", "cartoon", "scarf".
 */
export function matchesSearchToken(haystack: string, token: string): boolean {
  const hay = (haystack || '').toLowerCase();
  const tk = (token || '').toLowerCase().trim();
  if (!hay || !tk) return false;

  const escaped = tk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const stem = tk.length > 3 && tk.endsWith('s') ? tk.slice(0, -1) : tk;
  const escapedStem = stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // Exact word or plural match
  if (new RegExp(`\\b${escaped}s?\\b`, 'i').test(hay)) return true;
  if (stem.length >= 3 && new RegExp(`\\b${escapedStem}s?\\b`, 'i').test(hay)) return true;

  // Allow automotive compound matches for "car" (supercar, hypercar, sportscar, racecar)
  if (tk === 'car' || tk === 'cars') {
    if (/\b(supercars?|hypercars?|sportscars?|racecars?|musclecars?|automotive|porsche|ferrari|lamborghini|lambo|bmw|mercedes|audi|mclaren|bugatti|gtr|nissan|supra|mustang|camaro|dodge|corvette|koenigsegg|pagani|bentley|aston|maserati|gt3|vehicle|sedan|coupe|suv)\b/i.test(hay)) {
      return true;
    }
  }

  // For longer tokens (>= 5 chars), substring match is safe and helpful (e.g. "spider" -> "spiderman")
  if (tk.length >= 5 && (hay.includes(tk) || hay.includes(stem))) {
    return true;
  }

  return false;
}

/**
 * Returns true if an item's text matches a blacklisted off-topic keyword
 * (unless the user explicitly searched for that keyword).
 */
export function isBlacklistedText(itemText: string, userQuery = ''): boolean {
  const hay = (itemText || '').toLowerCase();
  if (!hay) return false;
  const userLower = (userQuery || '').toLowerCase();

  for (const kw of BLACKLIST_KEYWORDS) {
    // Allow if user explicitly typed this topic
    if (userLower && userLower.includes(kw)) continue;

    if (kw.includes(' ') || /\d/.test(kw)) {
      if (hay.includes(kw)) return true;
    } else {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`\\b${escaped}\\b`, 'i');
      if (regex.test(hay)) return true;
    }
  }
  return false;
}

/**
 * Strict aspect ratio enforcement so PC mode ONLY contains true landscape images
 * (>= 1.2 ratio) and Phone mode ONLY contains true portrait images (height > width).
 */
export function matchesStrictOrientation(
  width: number,
  height: number,
  orientation: 'all' | 'landscape' | 'portrait' | 'square' | undefined,
  minLandscapeRatio = 1.2,
  minPortraitRatio = 1.15
): boolean {
  if (!orientation || orientation === 'all') return true;
  const w = Number(width) || 0;
  const h = Number(height) || 0;
  if (w <= 0 || h <= 0) return false;

  if (orientation === 'landscape') {
    return w > h && w / h >= minLandscapeRatio;
  }
  if (orientation === 'portrait') {
    return h > w && h / w >= minPortraitRatio;
  }
  if (orientation === 'square') {
    const ratio = w / h;
    return ratio >= 0.85 && ratio <= 1.18;
  }
  return true;
}

/**
 * Bonus score for scenic/cinematic artwork keywords during curation ranking.
 */
export function getCurationQualityScore(itemText: string, width: number, height: number): number {
  const hay = (itemText || '').toLowerCase();
  let score = 0;

  if (width >= 3840 || height >= 2160) score += 12;
  else if (width >= 2560 || height >= 1440) score += 8;
  else if (width >= 1920 || height >= 1080) score += 4;

  const scenicBoost = [
    'mountain', 'canyon', 'desert', 'alpine', 'aurora', 'nebula', 'galaxy',
    'milky way', 'horizon', 'sunset', 'sunrise', 'twilight', 'forest', 'mist',
    'ocean', 'cliff', 'glacier', 'volcano', 'minimal', 'minimalist', 'architecture',
    'cyberpunk', 'neon', 'tokyo', 'skyline', 'supercar', 'porsche', 'anime',
    'fantasy', 'castle', 'moon', 'stars', 'night sky', 'dark', 'obsidian',
    'desert dunes', 'fjord', 'waterfall', 'clouds', 'cinematic', 'landscape',
  ];
  for (const term of scenicBoost) {
    if (hay.includes(term)) score += 3;
  }

  return score;
}
