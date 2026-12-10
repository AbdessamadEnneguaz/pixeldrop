/**
 * Vercel Serverless Function: Dedicated Pinterest Wallpapers Endpoint
 * Route: /api/pinterest?query=...&category=...&orientation=...&page=1&per_page=24
 */

import { fetchPinterestWallpapers } from './_pinterest';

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
      sources_used: ['Pinterest'],
      wallpapers,
      photos: legacyPhotos,
    });
  } catch (err) {
    console.error('[Vercel /api/pinterest] Error:', err);
    return res.status(500).json({
      error: 'Failed to fetch Pinterest wallpapers',
      wallpapers: [],
      photos: [],
      total_results: 0,
    });
  }
}
