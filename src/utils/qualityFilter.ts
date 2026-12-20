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
];

export const CURATED_DEFAULT_SCENES: string[] = [
  'mountain lake alpine sunrise landscape',
  'desert red rock canyon golden sunset',
  'misty pine forest dark moody atmosphere',
  'milky way night sky dramatic landscape',
  'minimalist brutalist architecture shadows light',
  'dramatic ocean cliffs waves twilight',
];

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
