/**
 * Vercel Serverless Function: High-Resolution Wallpaper Download Proxy
 * Route: /api/download?url=...&fallback=...&filename=...&mobile=1
 *
 * Strictly demands standard JPEG/PNG from CDNs (no AVIF/WebP auto-transcode),
 * validates image magic bytes, and prevents Vercel 4.5MB payload crashes.
 */

const MAX_VERCEL_BYTES = 4_200_000;

function sanitizeTargetUrl(rawUrl: string, isMobile: boolean, maxWidth?: number): string {
  let targetUrl = rawUrl.trim();
  if (!targetUrl) return '';

  const effectiveWidth = maxWidth && maxWidth > 0 ? Math.max(maxWidth, 2560) : isMobile ? 2560 : 0;

  if (targetUrl.includes('images.unsplash.com')) {
    try {
      const urlObj = new URL(targetUrl);
      urlObj.searchParams.delete('auto');
      urlObj.searchParams.set('fm', 'jpg');
      if (effectiveWidth > 0) {
        urlObj.searchParams.set('w', String(effectiveWidth));
      }
      urlObj.searchParams.set('q', '100');
      targetUrl = urlObj.toString();
    } catch {
      targetUrl = targetUrl.replace(/auto=format/g, 'fm=jpg');
    }
  } else if (targetUrl.includes('images.pexels.com')) {
    const cleanBase = targetUrl.split('?')[0];
    // Never pass auto=compress — it aggressively crushes wallpapers down to ~350–450KB
    targetUrl =
      effectiveWidth > 0
        ? `${cleanBase}?cs=tinysrgb&w=${effectiveWidth}&q=100`
        : `${cleanBase}`;
  } else if (targetUrl.includes('i.pinimg.com')) {
    targetUrl = targetUrl.replace(/\/(170x|236x|474x|736x)\//i, '/originals/');
  }

  return targetUrl;
}

function buildHeadersForUrl(url: string): Record<string, string> {
  const headers: Record<string, string> = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    Accept: 'image/jpeg,image/png,image/*;q=0.5',
    'Accept-Language': 'en-US,en;q=0.9',
  };

  const lowerUrl = url.toLowerCase();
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

  return headers;
}

async function fetchWithTimeout(url: string, headers: Record<string, string>, timeoutMs = 8500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { method: 'GET', headers, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchValidImageBuffer(url: string): Promise<{
  buffer: Buffer;
  contentType: string;
  ext: string;
} | null> {
  if (!url || !url.startsWith('http')) return null;

  const headers = buildHeadersForUrl(url);
  const candidates: string[] = [url];
  if (url.toLowerCase().includes('pinimg.com') && url.includes('/originals/')) {
    if (url.toLowerCase().endsWith('.jpg')) {
      candidates.push(url.replace(/\.jpg$/i, '.png'));
      candidates.push(url.replace(/\.jpg$/i, '.webp'));
    }
  }

  for (const candidateUrl of candidates) {
    try {
      let upstream = await fetchWithTimeout(candidateUrl, headers);

      if (!upstream.ok && upstream.status === 403 && headers['Referer']) {
        upstream = await fetchWithTimeout(candidateUrl, {
          'User-Agent': headers['User-Agent'],
          Accept: headers['Accept'],
        });
      }

      if (!upstream.ok) {
        console.error(`[Vercel /api/download] Upstream HTTP ${upstream.status} for ${candidateUrl}`);
        continue;
      }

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

      if (!isJpeg && !isPng && !isWebP) continue;

      return {
        buffer,
        contentType: isPng ? 'image/png' : isWebP ? 'image/webp' : 'image/jpeg',
        ext: isPng ? '.png' : isWebP ? '.webp' : '.jpg',
      };
    } catch (err: any) {
      console.error(`[Vercel /api/download] Fetch error for ${candidateUrl}:`, err?.name || err?.message);
    }
  }

  return null;
}

export default async function handler(req: any, res: any) {
  try {
    const rawUrl = (req.query?.url || '') as string;
    const rawFallback = (req.query?.fallback || '') as string;
    const isMobile = req.query?.mobile === '1' || req.query?.mobile === 'true';
    const parsedMaxW = parseInt((req.query?.maxw || '0') as string, 10);
    const maxWidth = Number.isFinite(parsedMaxW) && parsedMaxW > 0 ? Math.min(parsedMaxW, 3840) : 0;
    let filename = ((req.query?.filename || 'PixelDrop-HD.jpg') as string).trim();

    if (!rawUrl) {
      return res.status(400).send('Missing url parameter');
    }

    const targetUrl = sanitizeTargetUrl(rawUrl, isMobile, maxWidth);
    const autoPinterestFallback =
      !rawFallback && targetUrl.includes('pinimg.com') && targetUrl.includes('/originals/')
        ? targetUrl.replace('/originals/', '/736x/')
        : rawFallback;
    const fallbackUrl =
      autoPinterestFallback && autoPinterestFallback.includes('pinimg.com') && autoPinterestFallback.includes('/736x/')
        ? autoPinterestFallback
        : sanitizeTargetUrl(autoPinterestFallback, isMobile, maxWidth);

    let result = await fetchValidImageBuffer(targetUrl);

    // If upstream failed OR exceeds Vercel's 4.5MB serverless response cap, try phone-safe fallback URL
    if ((!result || result.buffer.length > MAX_VERCEL_BYTES) && fallbackUrl && fallbackUrl !== targetUrl) {
      const fbResult = await fetchValidImageBuffer(fallbackUrl);
      if (fbResult && fbResult.buffer.length <= MAX_VERCEL_BYTES) {
        result = fbResult;
      }
    }

    if (!result) {
      return res.status(502).json({ error: 'Upstream image unavailable' });
    }

    // Never crash with FUNCTION_PAYLOAD_TOO_LARGE on huge 4K/8K originals
    if (result.buffer.length > MAX_VERCEL_BYTES) {
      return res.redirect(302, fallbackUrl || targetUrl);
    }

    if (!filename.toLowerCase().endsWith(result.ext)) {
      filename = filename.replace(/\.[a-zA-Z0-9]+$/, '') + result.ext;
    }

    const asciiFilename = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
    res.setHeader('Content-Type', result.contentType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${asciiFilename}"; filename*=UTF-8''${encodeURIComponent(filename)}`
    );
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition, Content-Type, Content-Length');
    res.setHeader('Content-Length', result.buffer.length);

    return res.status(200).send(result.buffer);
  } catch (err) {
    console.error('Error in /api/download handler:', err);
    return res.status(500).json({ error: 'Internal server error while processing download.' });
  }
}
