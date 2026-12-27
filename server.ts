import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { fetchPinterestWallpapers } from './api/_pinterest';
import { getCollectionByPath } from './src/data/collections';
import {
  stripNoiseKeywords,
  normalizeSearchQuery,
  matchesSearchToken,
  isBlacklistedText,
  matchesStrictOrientation,
  getCurationQualityScore,
  getResolutionTier,
  sanitizeWallpaperTitle,
  inferCategoryFromText,
  CURATED_DEFAULT_SCENES,
} from './src/utils/qualityFilter';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // 2-minute server response cache for instant repeat/tabbed/category searches
  const wallpapersResponseCache = new Map<string, { payload: any; expiresAt: number }>();
  // Wallhaven 10-minute per-query cache + 429 rate-limit cooldown so rapid searches never stall
  const wallhavenQueryCache = new Map<string, { items: any[]; expiresAt: number }>();
  let wallhavenCooldownUntil = 0;

  const isAbortError = (err: unknown): boolean =>
    Boolean(
      err &&
        typeof err === 'object' &&
        ((err as { name?: string }).name === 'AbortError' ||
          String((err as { message?: string }).message || '').toLowerCase().includes('aborted'))
    );

  const fastFetch = async (url: string, init: RequestInit = {}, timeoutMs = 2600): Promise<Response> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  };

  // 1. Secure Server-Side 5-Source Multi-Aggregator Proxy
  // Supports Pexels, Wallhaven, Unsplash, Pixabay, and Pinterest
  app.get('/api/wallpapers', async (req, res) => {
    try {
      const rawQuery = (req.query.query as string)?.trim() || '';
      const category = (req.query.category as string)?.trim() || '';
      const color = (req.query.color as string)?.trim() || '';
      const size = (req.query.size as string)?.trim() || '';
      const orientationParam = ((req.query.orientation as string)?.trim() || '').toLowerCase();
      const sourceParam = ((req.query.source as string)?.trim() || 'all').toLowerCase();
      const page = Math.max(1, parseInt((req.query.page as string) || '1', 10));
      const perPage = Math.min(
        80,
        Math.max(12, parseInt((req.query.per_page as string) || (req.query.perPage as string) || '36', 10))
      );

      // Strip noise ("4K"/"wallpaper") and map French/Darija/Arabic aliases (e.g. voiture/tomobil/sayara -> car)
      const cleanedUserQuery = normalizeSearchQuery(rawQuery);
      const isDefaultBrowse = !cleanedUserQuery && (!category || category === 'all');
      const effectiveScenicQuery =
        cleanedUserQuery ||
        (category && category !== 'all'
          ? {
              trending: 'dark luxury supercar night neon',
              western: 'red rock desert canyon sunset horizon',
              nature: 'scenic mountain lake forest sunrise',
              amoled: 'obsidian black minimal dark night sky',
              dark: 'dark moody forest night obsidian minimal',
              space: 'milky way galaxy nebula stars night sky',
              minimalist: 'minimalist dark architecture shadows',
              cars: 'dark luxury supercar studio night',
              bikes: 'motogp sportbike racing dark asphalt',
              samurai: 'samurai minimal dark katana japan',
              anime: 'anime dark aesthetic night city',
              abstract: 'abstract dark 3d geometric render',
              fantasy: 'fantasy castle mountains concept art',
              cyberpunk: 'cyberpunk neon city night rain tokyo',
              city: 'city skyline twilight night architecture',
              tech: 'minimal dark desk setup monitor',
            }[category.toLowerCase()] || category
          : CURATED_DEFAULT_SCENES[(page - 1) % CURATED_DEFAULT_SCENES.length]);

      const cacheKey = `${cleanedUserQuery.toLowerCase()}|${category.toLowerCase()}|${orientationParam}|${color}|${size}|${sourceParam}|${page}|${perPage}`;
      const cachedHit = wallpapersResponseCache.get(cacheKey);
      if (cachedHit && Date.now() < cachedHit.expiresAt) {
        res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=7200');
        return res.json(cachedHit.payload);
      }

      const qLower = cleanedUserQuery.toLowerCase();
      const cLower = category.toLowerCase();
      const text = `${qLower} ${cLower}`;

      const STOP_WORDS = new Set([
        'wallpaper', 'wallpapers', '4k', 'hd', 'uhd', 'background', 'backgrounds',
        'desktop', 'phone', 'mobile', 'tablet', 'aesthetic', 'popular', 'trending',
        'stunning', 'free', 'photo', 'photos', 'image', 'images', 'picture', 'pictures',
      ]);
      const searchTokens = qLower
        .split(/\s+/)
        .map((t) => t.replace(/[^\p{L}\p{N}-]/gu, ''))
        .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
      const isSpecificSearch = searchTokens.length > 0;

      const wallhavenKeywords = [
        'anime', 'fantasy', 'cyberpunk', 'digital art', 'manga', 'comic',
        'scifi', 'sci-fi', 'synthwave', 'gaming', 'game', 'waifu',
        'genshin', 'concept art', 'pixel art', 'futuristic', 'mecha',
        'naruto', 'goku', 'luffy', 'dragon ball', 'one piece', 'attack on titan',
        'demon slayer', 'jujutsu', 'gojo', 'valorant', 'elden ring', 'fortnite',
        'minecraft', 'batman', 'spiderman', 'spider-man', 'joker', 'marvel',
        'iron man', 'zelda', 'pokemon', 'samurai', 'katana', 'dragon', 'neon',
      ];
      const isWallhaven =
        cLower === 'anime' ||
        cLower === 'fantasy' ||
        cLower === 'cyberpunk' ||
        wallhavenKeywords.some((kw) => text.includes(kw));

      const illustrationKeywords = [
        'illustration', 'illustrations', 'vector', 'vectors', 'cartoon',
        'drawing', 'drawings', 'clipart', 'graphic', 'sketch', 'doodle', 'pattern'
      ];
      const isPixabayIllustration = illustrationKeywords.some((kw) => text.includes(kw));

      const aestheticKeywords = [
        'aesthetic', 'minimalist', 'minimal', 'architecture', 'lifestyle',
        'interior', 'coffee', 'cozy', 'travel', 'street', 'portrait', 'plants', 'nature'
      ];
      const isAesthetic =
        cLower === 'minimalist' ||
        cLower === 'nature' ||
        aestheticKeywords.some((kw) => text.includes(kw));

      // Shuffler utility for default browse feeds
      const interleaveAndShuffle = (arrays: any[][]) => {
        const valid = arrays.filter((arr) => arr && arr.length > 0);
        if (valid.length === 0) return [];
        if (valid.length === 1) return valid[0];
        const resList: any[] = [];
        const maxLen = Math.max(...valid.map((a) => a.length));
        for (let i = 0; i < maxLen; i++) {
          for (const arr of valid) {
            if (i < arr.length) resList.push(arr[i]);
          }
        }
        for (let i = resList.length - 1; i > 0; i--) {
          const j = Math.max(0, i - Math.floor(Math.random() * 3));
          const t = resList[i];
          resList[i] = resList[j];
          resList[j] = t;
        }
        return resList;
      };

      // Relevance ranker & strict noise filter for explicit user search queries
      const rankSearchResults = (arrays: any[][]) => {
        const phrase = searchTokens.join(' ');
        const matched: Array<{ item: any; score: number }> = [];

        for (const arr of arrays) {
          if (!arr || arr.length === 0) continue;
          arr.forEach((item: any, rankIdx: number) => {
            if (!item) return;
            const hay = `${item.title || ''} ${item.alt || ''} ${item.category || ''}`.toLowerCase();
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

      const mergeResults = (arrays: any[][]) =>
        isSpecificSearch ? rankSearchResults(arrays) : interleaveAndShuffle(arrays);

      // 1. Wallhaven fetcher (with 10-min cache & HTTP 429 cooldown protection)
      const fetchWallhaven = async (q: string, p: number, count: number) => {
        try {
          if (Date.now() < wallhavenCooldownUntil) return [];
          const baseWQuery = normalizeSearchQuery(q) || effectiveScenicQuery;
          const wQuery = isDefaultBrowse
            ? `${baseWQuery.replace(/\bhorizon\b/gi, '').trim()} -game -logo`
            : baseWQuery;
          const whCacheKey = `${wQuery.toLowerCase()}|${orientationParam}|${p}`;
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
          )}&purity=100&sorting=${sortingMode}${categoriesParam}${ratioParam}&page=${p}`;
          const resp = await fastFetch(
            url,
            { headers: { 'User-Agent': 'PixelDrop-WallpaperApp/3.0', Accept: 'application/json' } },
            2400
          );
          if (resp.status === 429) {
            const retrySec = parseInt(resp.headers.get('retry-after') || '25', 10) || 25;
            wallhavenCooldownUntil = Date.now() + Math.min(Math.max(retrySec, 10), 60) * 1000;
            return [];
          }
          if (!resp.ok) return [];
          const data: any = await resp.json();
          const items = data.data || [];
          const mapped = items.map((item: any) => {
            const width = Number(item.dimension_x) || 1920;
            const height = Number(item.dimension_y) || 1080;
            const orientation = width > height ? 'landscape' : width < height ? 'portrait' : 'square';
            const highResUrl = item.path || item.url || '';
            const thumbUrl = item.thumbs?.large || item.thumbs?.small || highResUrl;
            const tier = getResolutionTier(width, height);
            const cleanBase = baseWQuery.charAt(0).toUpperCase() + baseWQuery.slice(1);
            const cleanTitle = sanitizeWallpaperTitle(`${cleanBase} (${tier.shortLabel})`, width, height);
            const resolvedCategory = inferCategoryFromText(cleanBase, category !== 'all' ? category : item.category);
            return {
              id: `pd-a-${item.id}`,
              url: highResUrl,
              thumbnail: thumbUrl,
              source: 'pixeldrop',
              photographer: 'PixelDrop Studio',
              width,
              height,
              title: cleanTitle,
              authorName: 'PixelDrop Studio',
              authorProfile: '',
              category: resolvedCategory,
              orientation,
              _strictMatch: isSpecificSearch,
              src: {
                original: highResUrl,
                large2x: highResUrl,
                large: thumbUrl,
                medium: thumbUrl,
                small: item.thumbs?.small || thumbUrl,
                portrait: thumbUrl,
                landscape: highResUrl,
                tiny: item.thumbs?.small || thumbUrl,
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
        } catch (e) {
          if (isAbortError(e)) {
            // Brief cooldown when Wallhaven times out so concurrent/repeat searches return fast
            wallhavenCooldownUntil = Date.now() + 20 * 1000;
            return [];
          }
          console.error('[Express] Wallhaven error:', e);
          return [];
        }
      };

      // 2. Pixabay fetcher
      const fetchPixabay = async (q: string, p: number, count: number, isIllus = false) => {
        try {
          const pbKey = process.env.PIXABAY_API_KEY?.trim();
          if (!pbKey) return [];
          const pbQuery = normalizeSearchQuery(q) || effectiveScenicQuery;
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
          )}&q=${encodeURIComponent(pbQuery)}&image_type=${imgType}&orientation=${pbOrientation}&safesearch=true&page=${p}&per_page=${limit}`;
          const resp = await fastFetch(url);
          if (!resp.ok) return [];
          const data: any = await resp.json();
          return (data.hits || []).map((hit: any) => {
            const width = Number(hit.imageWidth) || 1920;
            const height = Number(hit.imageHeight) || 1080;
            const orientation = width > height ? 'landscape' : width < height ? 'portrait' : 'square';
            const highResUrl = hit.largeImageURL || hit.imageURL || hit.webformatURL || '';
            const thumbUrl = hit.webformatURL || hit.previewURL || highResUrl;
            const photographer = hit.user || 'PixelDrop Creator';
            return {
              id: `pd-b-${hit.id}`,
              url: highResUrl,
              thumbnail: thumbUrl,
              source: 'pixeldrop',
              photographer,
              width,
              height,
              title: sanitizeWallpaperTitle((hit.tags?.split(',')[0] || pbQuery).trim(), width, height),
              authorName: photographer,
              authorProfile: '',
              category: inferCategoryFromText(String(hit.tags || pbQuery), category !== 'all' ? category : isIllus ? 'illustration' : ''),
              orientation,
              src: {
                original: highResUrl,
                large2x: highResUrl,
                large: thumbUrl,
                medium: thumbUrl,
                small: hit.previewURL || thumbUrl,
                portrait: thumbUrl,
                landscape: highResUrl,
                tiny: hit.previewURL || thumbUrl,
              },
            };
          });
        } catch (e) {
          if (!isAbortError(e)) {
            console.error('[Express] Pixabay error:', e);
          }
          return [];
        }
      };

      // 3. Unsplash fetcher
      const fetchUnsplash = async (q: string, p: number, count: number) => {
        try {
          const unsKey = (process.env.UNSPLASH_ACCESS_KEY || 'Vl7pE2WkmQT6APUmQOkcNTasiaCCpLd-ckpqhjZpxcI').trim();
          if (!unsKey) return [];
          const uQuery = normalizeSearchQuery(q) || effectiveScenicQuery;
          const unsplashOrient =
            orientationParam === 'portrait' || orientationParam === 'landscape'
              ? `&orientation=${orientationParam}`
              : '';
          const url = uQuery
            ? `https://api.unsplash.com/search/photos?client_id=${encodeURIComponent(
                unsKey
              )}&query=${encodeURIComponent(uQuery)}&page=${p}&per_page=${count}${unsplashOrient}`
            : `https://api.unsplash.com/photos?client_id=${encodeURIComponent(
                unsKey
              )}&page=${p}&per_page=${count}&order_by=popular`;
          const resp = await fastFetch(url, { headers: { 'Accept-Version': 'v1' } });
          if (!resp.ok) return [];
          const data: any = await resp.json();
          const items = Array.isArray(data) ? data : data.results || [];
          return items.map((item: any) => {
            const width = Number(item.width) || 1920;
            const height = Number(item.height) || 1080;
            const orientation = width > height ? 'landscape' : width < height ? 'portrait' : 'square';
            const highResUrl = item.urls?.raw || item.urls?.full || item.urls?.regular || '';
            const thumbUrl = item.urls?.regular || item.urls?.small || item.urls?.thumb || highResUrl;
            const photographer = item.user?.name || item.user?.username || 'PixelDrop Creator';
            return {
              id: `pd-c-${item.id}`,
              url: highResUrl,
              thumbnail: thumbUrl,
              source: 'pixeldrop',
              photographer,
              width,
              height,
              title: sanitizeWallpaperTitle(item.alt_description || item.description || uQuery || 'Scenic View', width, height),
              authorName: photographer,
              authorProfile: '',
              category: inferCategoryFromText(
                `${item.alt_description || ''} ${item.description || ''} ${uQuery}`,
                category !== 'all' ? category : ''
              ),
              orientation,
              src: {
                original: highResUrl,
                large2x: item.urls?.full || highResUrl,
                large: thumbUrl,
                medium: item.urls?.small || thumbUrl,
                small: item.urls?.small || thumbUrl,
                portrait: thumbUrl,
                landscape: highResUrl,
                tiny: item.urls?.thumb || thumbUrl,
              },
            };
          });
        } catch (e) {
          if (!isAbortError(e)) {
            console.error('[Express] Unsplash error:', e);
          }
          return [];
        }
      };

      // 4. Pexels fetcher with official Pexels API parameters: color, size, orientation
      const fetchPexels = async (q: string, p: number, count: number) => {
        try {
          const pxKey = process.env.PEXELS_API_KEY?.trim();
          if (!pxKey) return [];
          const pxQuery = normalizeSearchQuery(q) || effectiveScenicQuery;
          let url = '';
          if (pxQuery) {
            const searchParams = new URLSearchParams();
            searchParams.set('query', pxQuery);
            searchParams.set('page', String(p));
            searchParams.set('per_page', String(count));
            if (color && color !== 'all') {
              searchParams.set('color', color);
            }
            if (size && size !== 'all') {
              searchParams.set('size', size);
            }
            if (orientationParam && orientationParam !== 'all') {
              searchParams.set('orientation', orientationParam);
            }
            url = `https://api.pexels.com/v1/search?${searchParams.toString()}`;
          } else {
            url = `https://api.pexels.com/v1/curated?page=${p}&per_page=${count}`;
          }
          const resp = await fastFetch(url, { headers: { Authorization: pxKey } });
          if (!resp.ok) return [];
          const data: any = await resp.json();
          return (data.photos || []).map((photo: any) => {
            const width = Number(photo.width) || 1920;
            const height = Number(photo.height) || 1080;
            const orientation = width > height ? 'landscape' : width < height ? 'portrait' : 'square';
            const highResUrl = photo.src?.original || photo.src?.large2x || photo.url || '';
            const thumbUrl = photo.src?.large || photo.src?.medium || highResUrl;
            const photographer = photo.photographer || 'PixelDrop Creator';
            return {
              id: `pd-d-${photo.id}`,
              url: highResUrl,
              thumbnail: thumbUrl,
              source: 'pixeldrop',
              photographer,
              width,
              height,
              title: sanitizeWallpaperTitle(photo.alt || pxQuery || 'Curated View', width, height),
              authorName: photographer,
              authorProfile: '',
              category: inferCategoryFromText(`${photo.alt || ''} ${pxQuery}`, category !== 'all' ? category : ''),
              orientation,
              color: photo.avg_color || color || '#18181b',
              avg_color: photo.avg_color || color || '#18181b',
              src: {
                original: highResUrl,
                large2x: photo.src?.large2x || highResUrl,
                large: thumbUrl,
                medium: photo.src?.medium || thumbUrl,
                small: photo.src?.small || thumbUrl,
                portrait: photo.src?.portrait || thumbUrl,
                landscape: photo.src?.landscape || highResUrl,
                tiny: photo.src?.tiny || thumbUrl,
              },
            };
          });
        } catch (e) {
          if (!isAbortError(e)) {
            console.error('[Express] Pexels error:', e);
          }
          return [];
        }
      };

      const fetchPinterest = async (q: string, p: number, count: number, fastRssOnly = true) => {
        // RSS pins are portrait 1080x1920; skip them on default PC landscape feeds.
        // For specific searches (e.g. gojo, sukuna, car), allow live BaseSearchResource which carries real dimensions.
        if (orientationParam === 'landscape' && sourceParam !== 'pinterest' && !isSpecificSearch) {
          return [];
        }
        const items = await fetchPinterestWallpapers({
          query: normalizeSearchQuery(q),
          category,
          orientation: orientationParam,
          page: p,
          perPage: count,
          fastRssOnly,
        });
        return items.map((it) => {
          const cleanCat = inferCategoryFromText(`${it.title || ''} ${it.authorName || ''}`, category !== 'all' ? category : '');
          const isLivePinSearch = isSpecificSearch && !String(it.id || '').startsWith('pinterest-rss-');
          return { ...it, category: cleanCat, ...(isLivePinSearch ? { _strictMatch: true } : {}) };
        });
      };

      let wallpapers: any[] = [];
      const sourcesUsed: string[] = [];

      const hasAdvancedPexelsFilter = Boolean((color && color !== 'all') || (size && size !== 'all'));
      const largeChunk = Math.max(20, Math.ceil(perPage * 0.65));
      const pinChunk =
        orientationParam === 'landscape' && !isSpecificSearch
          ? 0
          : Math.max(16, Math.ceil(perPage / 2));

      if (sourceParam === 'pinterest') {
        const pin = await fetchPinterest(effectiveScenicQuery, page, perPage, false);
        if (pin.length > 0) sourcesUsed.push('Pinterest');
        wallpapers = pin;
      } else if (hasAdvancedPexelsFilter) {
        const [px, pin] = await Promise.all([
          fetchPexels(rawQuery, page, perPage),
          fetchPinterest(rawQuery, page, Math.min(12, pinChunk), true),
        ]);
        if (px.length > 0) sourcesUsed.push('pexels');
        if (pin.length > 0) sourcesUsed.push('Pinterest');
        wallpapers = mergeResults([px, pin]);
      } else if (isWallhaven) {
        const [wh, pb, pin, uns] = await Promise.all([
          fetchWallhaven(rawQuery, page, perPage),
          fetchPixabay(rawQuery, page, largeChunk, true),
          fetchPinterest(rawQuery, page, pinChunk, true),
          isSpecificSearch ? fetchUnsplash(rawQuery, page, 12) : Promise.resolve([]),
        ]);
        if (wh.length > 0) sourcesUsed.push('wallhaven');
        if (pb.length > 0) sourcesUsed.push('pixabay');
        if (pin.length > 0) sourcesUsed.push('Pinterest');
        if (uns.length > 0) sourcesUsed.push('unsplash');
        wallpapers = mergeResults([wh, pin, uns, pb]);
        if (wallpapers.length < 18) {
          const px = await fetchPexels(rawQuery, page, largeChunk);
          if (px.length > 0) {
            sourcesUsed.push('pexels');
            wallpapers = mergeResults([wallpapers, px]);
          }
        }
      } else if (isPixabayIllustration) {
        const [pb, wh, pin] = await Promise.all([
          fetchPixabay(rawQuery, page, perPage, true),
          fetchWallhaven(rawQuery, page, largeChunk),
          fetchPinterest(rawQuery, page, pinChunk, true),
        ]);
        if (pb.length > 0) sourcesUsed.push('pixabay');
        if (wh.length > 0) sourcesUsed.push('wallhaven');
        if (pin.length > 0) sourcesUsed.push('Pinterest');
        wallpapers = mergeResults([pb, pin, wh]);
        if (wallpapers.length < 18) {
          const px = await fetchPexels(rawQuery, page, largeChunk);
          if (px.length > 0) {
            sourcesUsed.push('pexels');
            wallpapers = mergeResults([wallpapers, px]);
          }
        }
      } else if (isAesthetic) {
        const [uns, px, pin, pb, wh] = await Promise.all([
          fetchUnsplash(rawQuery, page, largeChunk),
          fetchPexels(rawQuery, page, largeChunk),
          fetchPinterest(rawQuery, page, pinChunk, true),
          fetchPixabay(rawQuery, page, Math.max(12, Math.floor(perPage / 3)), false),
          isSpecificSearch ? fetchWallhaven(rawQuery, page, 14) : Promise.resolve([]),
        ]);
        if (uns.length > 0) sourcesUsed.push('unsplash');
        if (px.length > 0) sourcesUsed.push('pexels');
        if (pin.length > 0) sourcesUsed.push('Pinterest');
        if (pb.length > 0) sourcesUsed.push('pixabay');
        if (wh.length > 0) sourcesUsed.push('wallhaven');
        wallpapers = mergeResults([uns, px, pin, wh, pb]);
      } else {
        const [px, uns, pb, wh, pin] = await Promise.all([
          fetchPexels(rawQuery, page, largeChunk),
          fetchUnsplash(rawQuery, page, largeChunk),
          fetchPixabay(rawQuery, page, largeChunk, false),
          fetchWallhaven(rawQuery, page, largeChunk),
          fetchPinterest(rawQuery, page, pinChunk, true),
        ]);
        if (px.length > 0) sourcesUsed.push('pexels');
        if (uns.length > 0) sourcesUsed.push('unsplash');
        if (pb.length > 0) sourcesUsed.push('pixabay');
        if (wh.length > 0) sourcesUsed.push('wallhaven');
        if (pin.length > 0) sourcesUsed.push('Pinterest');
        wallpapers = mergeResults([wh, pin, px, uns, pb]);
      }

      // Deduplicate, strictly filter orientation & blacklisted off-topic terms, strip internal flags
      const oriFilter =
        orientationParam === 'landscape' || orientationParam === 'portrait' || orientationParam === 'square'
          ? orientationParam
          : 'all';
      const seenUrls = new Set<string>();
      wallpapers = wallpapers
        .filter((w: any) => {
          if (
            !w ||
            typeof w.url !== 'string' ||
            !w.url.startsWith('http') ||
            typeof w.thumbnail !== 'string' ||
            !w.thumbnail.startsWith('http') ||
            seenUrls.has(w.url)
          ) {
            return false;
          }
          if (isBlacklistedText(`${w.title || ''} ${w.description || ''}`, `${rawQuery} ${cleanedUserQuery}`)) {
            return false;
          }
          if (!matchesStrictOrientation(w.width, w.height, oriFilter)) {
            return false;
          }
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

      // On first-page browse feeds, rank scenic high-res photography to the top
      if (!isSpecificSearch && page === 1 && wallpapers.length > 6) {
        wallpapers = [...wallpapers].sort(
          (a, b) =>
            getCurationQualityScore(b.title || '', b.width || 0, b.height || 0) -
            getCurationQualityScore(a.title || '', a.width || 0, a.height || 0)
        );
      }

      const legacyPhotos = wallpapers.map((w: any) => ({
        id: w.id,
        url: w.url,
        photographer: w.photographer,
        photographer_url: w.authorProfile || '',
        photographer_id: 0,
        width: w.width,
        height: w.height,
        src: w.src,
        alt: w.title,
      }));

      const payload = {
        page,
        per_page: perPage,
        total_results: Math.max(wallpapers.length * 16, 480),
        source: sourcesUsed.length === 1 ? sourcesUsed[0] : sourcesUsed.length > 1 ? 'multi' : 'pixeldrop',
        sources_used: sourcesUsed.length > 0 ? sourcesUsed : ['pixeldrop'],
        wallpapers,
        photos: legacyPhotos,
      };

      if (wallpapers.length > 0) {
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
      return res.json(payload);
    } catch (err) {
      console.error('Express proxy error for /api/wallpapers:', err);
      return res.status(500).json({
        error: 'Server error proxying wallpapers multi-aggregator API',
        photos: [],
        wallpapers: [],
        total_results: 0,
        fallback: true,
      });
    }
  });

  // Dedicated Pinterest Search & Curated RSS Endpoint (No OAuth required)
  app.get('/api/pinterest', async (req, res) => {
    try {
      const query = (req.query.query as string)?.trim() || '';
      const category = (req.query.category as string)?.trim() || 'all';
      const orientation = (req.query.orientation as string)?.trim() || '';
      const page = Math.max(1, parseInt((req.query.page as string) || '1', 10) || 1);
      const perPage = Math.min(
        50,
        Math.max(8, parseInt((req.query.per_page as string) || (req.query.perPage as string) || '24', 10) || 24)
      );

      const wallpapers = await fetchPinterestWallpapers({
        query,
        category,
        orientation,
        page,
        perPage,
      });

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
      return res.json({
        page,
        per_page: perPage,
        total_results: Math.max(wallpapers.length * 20, 200),
        source: 'Pinterest',
        sources_used: ['Pinterest'],
        wallpapers,
        photos: legacyPhotos,
      });
    } catch (err) {
      console.error('Express error for /api/pinterest:', err);
      return res.status(500).json({
        error: 'Failed to fetch Pinterest wallpapers',
        wallpapers: [],
        photos: [],
        total_results: 0,
      });
    }
  });

  // Fast Inline Image Proxy (Recovers thumbnails blocked by hotlinking / CORS / rate-limit headers)
  const ALLOWED_IMAGE_HOSTS = [
    'pexels.com',
    'unsplash.com',
    'pixabay.com',
    'wallhaven.cc',
    'whvn.cc',
    'pinimg.com',
  ];

  // Bounded in-memory LRU cache for fast repeat thumbnail delivery (max ~120 entries, <=260KB each)
  const imageProxyCache = new Map<string, { buf: Buffer; contentType: string; expiresAt: number }>();
  const IMAGE_PROXY_CACHE_MAX = 120;
  const IMAGE_PROXY_MAX_CACHE_BYTES = 260 * 1024;
  const IMAGE_PROXY_CACHE_TTL_MS = 10 * 60 * 1000;

  app.get('/api/image-proxy', async (req, res) => {
    try {
      const targetUrl = (req.query.url as string)?.trim();
      if (!targetUrl || !targetUrl.startsWith('http')) {
        return res.status(400).send('Invalid image url');
      }

      let hostname = '';
      try {
        hostname = new URL(targetUrl).hostname.toLowerCase();
      } catch {
        return res.status(400).send('Malformed url');
      }

      const isAllowed = ALLOWED_IMAGE_HOSTS.some(
        (domain) => hostname === domain || hostname.endsWith(`.${domain}`)
      );
      if (!isAllowed) {
        return res.status(403).send('Disallowed image host');
      }

      const cached = imageProxyCache.get(targetUrl);
      if (cached && Date.now() < cached.expiresAt) {
        // Refresh LRU order
        imageProxyCache.delete(targetUrl);
        imageProxyCache.set(targetUrl, cached);
        res.setHeader('Content-Type', cached.contentType);
        res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=2592000');
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('X-Proxy-Cache', 'HIT');
        return res.send(cached.buf);
      }

      const headers: Record<string, string> = {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Accept: 'image/webp,image/jpeg,image/png,image/*;q=0.8',
      };

      if (hostname.includes('wallhaven.cc') || hostname.includes('whvn.cc')) {
        headers['Referer'] = 'https://wallhaven.cc/';
      } else if (hostname.includes('pixabay.com')) {
        headers['Referer'] = 'https://pixabay.com/';
      } else if (hostname.includes('pexels.com')) {
        headers['Referer'] = 'https://www.pexels.com/';
      } else if (hostname.includes('unsplash.com')) {
        headers['Referer'] = 'https://unsplash.com/';
      } else if (hostname.includes('pinimg.com')) {
        headers['Referer'] = 'https://www.pinterest.com/';
      }

      const candidates: string[] = [targetUrl];
      if (hostname.includes('pinimg.com')) {
        const lower = targetUrl.toLowerCase();
        if (targetUrl.includes('/originals/')) {
          if (lower.endsWith('.jpg')) {
            candidates.push(targetUrl.replace(/\.jpg$/i, '.png'));
            candidates.push(targetUrl.replace(/\.jpg$/i, '.webp'));
          }
          candidates.push(targetUrl.replace('/originals/', '/736x/'));
          candidates.push(targetUrl.replace('/originals/', '/474x/'));
        } else if (targetUrl.includes('/736x/')) {
          candidates.push(targetUrl.replace('/736x/', '/474x/'));
          if (lower.endsWith('.jpg')) {
            candidates.push(targetUrl.replace(/\.jpg$/i, '.png'));
          }
          candidates.push(targetUrl.replace('/736x/', '/236x/'));
        } else if (targetUrl.includes('/474x/')) {
          candidates.push(targetUrl.replace('/474x/', '/736x/'));
          if (lower.endsWith('.jpg')) {
            candidates.push(targetUrl.replace(/\.jpg$/i, '.png'));
          }
          candidates.push(targetUrl.replace('/474x/', '/236x/'));
        }
      }

      let finalBuffer: Buffer | null = null;
      let finalContentType = 'image/jpeg';
      let lastStatus = 502;

      for (const candidateUrl of candidates) {
        let upstream: Response;
        try {
          upstream = await fastFetch(candidateUrl, { headers }, 4000);
        } catch {
          lastStatus = 504;
          continue;
        }
        // Only retry without Referer on hotlink/auth rejections — never double-wait on 404s
        if ((upstream.status === 401 || upstream.status === 403) && headers['Referer']) {
          try {
            upstream = await fastFetch(
              candidateUrl,
              { headers: { 'User-Agent': headers['User-Agent'], Accept: headers['Accept'] } },
              3500
            );
          } catch {
            continue;
          }
        }
        lastStatus = upstream.status;
        if (!upstream.ok) continue;

        const contentType = upstream.headers.get('content-type') || 'image/jpeg';
        if (!contentType.startsWith('image/')) continue;

        finalBuffer = Buffer.from(await upstream.arrayBuffer());
        finalContentType = contentType;
        break;
      }

      if (!finalBuffer) {
        return res.status(lastStatus >= 400 ? lastStatus : 502).send('Upstream image unavailable');
      }

      if (finalBuffer.byteLength > 0 && finalBuffer.byteLength <= IMAGE_PROXY_MAX_CACHE_BYTES) {
        if (imageProxyCache.size >= IMAGE_PROXY_CACHE_MAX) {
          const oldestKey = imageProxyCache.keys().next().value;
          if (oldestKey) imageProxyCache.delete(oldestKey);
        }
        imageProxyCache.set(targetUrl, {
          buf: finalBuffer,
          contentType: finalContentType,
          expiresAt: Date.now() + IMAGE_PROXY_CACHE_TTL_MS,
        });
      }

      res.setHeader('Content-Type', finalContentType);
      res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=2592000');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('X-Proxy-Cache', 'MISS');
      return res.send(finalBuffer);
    } catch (err) {
      console.error('Error in /api/image-proxy:', err);
      return res.status(502).send('Proxy error');
    }
  });


  // High-Resolution Image Download Proxy (Bypasses CORS & 403 Forbidden for direct master & mobile downloads)
  // Strictly enforces genuine universal JPEG/PNG delivery so phone galleries (Samsung, iOS, Xiaomi, Google Photos)
  // never reject downloaded wallpapers with format errors or corruption messages.
  app.get('/api/download', async (req, res) => {
    try {
      const rawUrl = (req.query.url as string)?.trim() || '';
      const rawFallback = (req.query.fallback as string)?.trim() || '';
      const isMobile = req.query.mobile === '1' || req.query.mobile === 'true';
      const parsedMaxW = parseInt((req.query.maxw as string) || '0', 10);
      const maxWidth = Number.isFinite(parsedMaxW) && parsedMaxW > 0 ? Math.min(parsedMaxW, 3840) : 0;
      let filename = (req.query.filename as string)?.trim() || 'PixelDrop-HD.jpg';
      if (!rawUrl) {
        return res.status(400).send('Missing url parameter');
      }

      const effectiveWidth = maxWidth > 0 ? Math.max(maxWidth, 2560) : isMobile ? 2560 : 0;

      const sanitizeUrl = (inputUrl: string) => {
        let u = inputUrl.trim();
        if (!u) return '';
        if (u.includes('images.unsplash.com')) {
          try {
            const urlObj = new URL(u);
            urlObj.searchParams.delete('auto');
            urlObj.searchParams.set('fm', 'jpg');
            if (effectiveWidth > 0) {
              urlObj.searchParams.set('w', String(effectiveWidth));
            }
            urlObj.searchParams.set('q', '100');
            u = urlObj.toString();
          } catch {
            u = u.replace(/auto=format/g, 'fm=jpg');
          }
        } else if (u.includes('images.pexels.com')) {
          const cleanBase = u.split('?')[0];
          // Never pass auto=compress — it crushes wallpapers down to ~350–450KB
          u =
            effectiveWidth > 0
              ? `${cleanBase}?cs=tinysrgb&w=${effectiveWidth}&q=100`
              : `${cleanBase}`;
        } else if (u.includes('i.pinimg.com')) {
          u = u.replace(/\/(170x|236x|474x|736x)\//i, '/originals/');
        }
        return u;
      };

      const fetchCandidate = async (candidateUrl: string) => {
        if (!candidateUrl || !candidateUrl.startsWith('http')) return null;

        const headers: Record<string, string> = {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          Accept: 'image/jpeg,image/png,image/*;q=0.5',
          'Accept-Language': 'en-US,en;q=0.9',
        };

        const lowerUrl = candidateUrl.toLowerCase();
        if (lowerUrl.includes('wallhaven.cc') || lowerUrl.includes('whvn.cc')) {
          headers['Referer'] = 'https://wallhaven.cc/';
          headers['Origin'] = 'https://wallhaven.cc';
          headers['Sec-Fetch-Dest'] = 'image';
          headers['Sec-Fetch-Mode'] = 'no-cors';
          headers['Sec-Fetch-Site'] = 'cross-site';
        } else if (lowerUrl.includes('pexels.com')) {
          headers['Referer'] = 'https://www.pexels.com/';
        } else if (lowerUrl.includes('unsplash.com')) {
          headers['Referer'] = 'https://unsplash.com/';
        } else if (lowerUrl.includes('pixabay.com')) {
          headers['Referer'] = 'https://pixabay.com/';
        } else if (lowerUrl.includes('pinimg.com')) {
          headers['Referer'] = 'https://www.pinterest.com/';
        }

        let upstream = await fetch(candidateUrl, { method: 'GET', headers });
        if (!upstream.ok && upstream.status === 403 && headers['Referer']) {
          upstream = await fetch(candidateUrl, {
            method: 'GET',
            headers: {
              'User-Agent': headers['User-Agent'],
              Accept: headers['Accept'],
            },
          });
        }

        if (!upstream.ok) return null;

        const buffer = Buffer.from(await upstream.arrayBuffer());
        const isJpeg = buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
        const isPng =
          buffer.length >= 4 &&
          buffer[0] === 0x89 &&
          buffer[1] === 0x50 &&
          buffer[2] === 0x4e &&
          buffer[3] === 0x47;
        const isWebP =
          buffer.length >= 12 &&
          buffer.toString('ascii', 0, 4) === 'RIFF' &&
          buffer.toString('ascii', 8, 12) === 'WEBP';

        if (!isJpeg && !isPng && !isWebP) return null;

        return {
          buffer,
          finalContentType: isPng ? 'image/png' : isWebP ? 'image/webp' : 'image/jpeg',
          targetExt: isPng ? '.png' : isWebP ? '.webp' : '.jpg',
        };
      };

      const targetUrl = sanitizeUrl(rawUrl);
      const autoPinterestFallback =
        !rawFallback && targetUrl.includes('pinimg.com') && targetUrl.includes('/originals/')
          ? targetUrl.replace('/originals/', '/736x/')
          : rawFallback;
      const fallbackUrl =
        autoPinterestFallback && autoPinterestFallback.includes('pinimg.com') && autoPinterestFallback.includes('/736x/')
          ? autoPinterestFallback
          : sanitizeUrl(autoPinterestFallback);

      let result = await fetchCandidate(targetUrl);
      if (!result && targetUrl.toLowerCase().includes('pinimg.com') && targetUrl.includes('/originals/') && targetUrl.toLowerCase().endsWith('.jpg')) {
        result =
          (await fetchCandidate(targetUrl.replace(/\.jpg$/i, '.png'))) ||
          (await fetchCandidate(targetUrl.replace(/\.jpg$/i, '.webp')));
      }
      if (!result && fallbackUrl && fallbackUrl !== targetUrl) {
        result = await fetchCandidate(fallbackUrl);
      }

      if (!result) {
        return res.status(502).json({ error: 'Downloaded file is not a valid image format.' });
      }

      // Ensure filename extension strictly matches the authentic image content
      if (!filename.toLowerCase().endsWith(result.targetExt)) {
        filename = filename.replace(/\.[a-zA-Z0-9]+$/, '') + result.targetExt;
      }

      res.setHeader('Content-Type', result.finalContentType);
      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition, Content-Type, Content-Length');
      res.setHeader('Content-Length', result.buffer.length);

      return res.send(result.buffer);
    } catch (err) {
      console.error('Error in /api/download:', err);
      return res.status(500).json({ error: 'Internal server error while processing image download.' });
    }
  });

  // Google Search Console HTML Verification endpoint
  app.get('/google38525e8d8e7f1155.html', (req, res) => {
    res.type('text/html').send('google-site-verification: google38525e8d8e7f1155.html');
  });

  // Google AdSense ads.txt endpoint
  app.get('/ads.txt', (req, res) => {
    res.type('text/plain').send('google.com, pub-7012260166484402, DIRECT, f08c47fec0942fa0\n');
  });

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', hasPexelsKey: Boolean(process.env.PEXELS_API_KEY) });
  });

  // Monetag Root Verification & Multitag Service Worker (/sw.js)
  app.get('/sw.js', (_req, res) => {
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    res.setHeader('Service-Worker-Allowed', '/');
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    res.sendFile(path.join(process.cwd(), 'public', 'sw.js'));
  });

  // Direct Android APK download with correct MIME & attachment headers
  app.get('/pixeldrop.apk', (_req, res) => {
    res.setHeader('Content-Type', 'application/vnd.android.package-archive');
    res.setHeader('Content-Disposition', 'attachment; filename="pixeldrop.apk"');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.sendFile(path.join(process.cwd(), 'public', 'pixeldrop.apk'));
  });

  // Serve public/ icons and manifest explicitly with accurate MIME types
  app.use(express.static(path.join(process.cwd(), 'public')));

  // Helper to inject route-specific SEO meta tags for thematic /wallpapers/:slug pages
  const injectCollectionSeo = (html: string, pathname: string): string => {
    const col = getCollectionByPath(pathname);
    if (!col) return html;
    const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const canonical = `https://pixeldrop-orcin.vercel.app${col.path}`;
    return html
      .replace(/<title>[\s\S]*?<\/title>/i, `<title>${esc(col.title)}</title>`)
      .replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i, `<meta name="description" content="${esc(col.description)}" />`)
      .replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:title" content="${esc(col.title)}" />`)
      .replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:description" content="${esc(col.description)}" />`)
      .replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:url" content="${esc(canonical)}" />`)
      .replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i, `<link rel="canonical" href="${esc(canonical)}" />`);
  };

  // 2. Vite middleware setup (HMR disabled so proxy iframes never emit WebSocket errors)
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.get('/wallpapers/:slug', async (req, res, next) => {
      try {
        const templatePath = path.join(process.cwd(), 'index.html');
        const rawHtml = fs.readFileSync(templatePath, 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        return res.status(200).setHeader('Content-Type', 'text/html').end(injectCollectionSeo(transformed, req.path));
      } catch (e) {
        next(e);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      const indexHtml = path.join(distPath, 'index.html');
      try {
        const rawHtml = fs.readFileSync(indexHtml, 'utf-8');
        return res.status(200).setHeader('Content-Type', 'text/html').end(injectCollectionSeo(rawHtml, req.path));
      } catch {
        return res.sendFile(indexHtml);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
