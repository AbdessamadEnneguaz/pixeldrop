/**
 * Vercel Serverless Function: Fast Inline Image Proxy
 * Route: /api/image-proxy?url=...
 *
 * Recovers images/thumbnails blocked by hotlink/CORS headers (especially i.pinimg.com
 * needing Referer: https://www.pinterest.com/) and gracefully falls back if /originals/
 * uses an alternate extension (.png/.webp) or hits a 404/403 by trying /736x/.
 */

const ALLOWED_IMAGE_HOSTS = [
  'pexels.com',
  'unsplash.com',
  'pixabay.com',
  'wallhaven.cc',
  'whvn.cc',
  'pinimg.com',
];

const MAX_PROXY_BYTES = 4_200_000;

async function fetchImageWithTimeout(url: string, headers: Record<string, string>, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { headers, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function buildHeadersForHost(hostname: string): Record<string, string> {
  const headers: Record<string, string> = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
    Accept: 'image/webp,image/jpeg,image/png,image/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.9',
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

  return headers;
}

export default async function handler(req: any, res: any) {
  try {
    const targetUrl = (typeof req.query?.url === 'string' ? req.query.url : '').trim();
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

    const headers = buildHeadersForHost(hostname);
    const candidates: string[] = [targetUrl];

    // Try alternate extensions & sizes for Pinterest CDN (handles .png/.webp originals or missing resize variants)
    if (hostname.includes('pinimg.com')) {
      if (targetUrl.includes('/originals/')) {
        if (targetUrl.toLowerCase().endsWith('.jpg')) {
          candidates.push(targetUrl.replace(/\.jpg$/i, '.png'));
          candidates.push(targetUrl.replace(/\.jpg$/i, '.webp'));
        }
        candidates.push(targetUrl.replace('/originals/', '/736x/'));
        candidates.push(targetUrl.replace('/originals/', '/474x/'));
      } else if (targetUrl.includes('/474x/')) {
        candidates.push(targetUrl.replace('/474x/', '/736x/'));
        candidates.push(targetUrl.replace('/474x/', '/236x/'));
      } else if (targetUrl.includes('/736x/')) {
        candidates.push(targetUrl.replace('/736x/', '/474x/'));
        candidates.push(targetUrl.replace('/736x/', '/236x/'));
      }
    }

    let finalBuffer: Buffer | null = null;
    let finalContentType = 'image/jpeg';
    let lastStatus = 502;

    for (const candidateUrl of candidates) {
      let upstream = await fetchImageWithTimeout(candidateUrl, headers);
      if (!upstream.ok && upstream.status === 403 && headers['Referer']) {
        upstream = await fetchImageWithTimeout(candidateUrl, {
          'User-Agent': headers['User-Agent'],
          Accept: headers['Accept'],
        });
      }

      lastStatus = upstream.status;
      if (!upstream.ok) {
        console.error(`[Vercel /api/image-proxy] Upstream HTTP ${upstream.status} for ${candidateUrl}`);
        continue;
      }

      const contentType = upstream.headers.get('content-type') || 'image/jpeg';
      if (!contentType.startsWith('image/')) {
        console.error(`[Vercel /api/image-proxy] Non-image Content-Type "${contentType}" for ${candidateUrl}`);
        continue;
      }

      const buffer = Buffer.from(await upstream.arrayBuffer());
      if (buffer.length > MAX_PROXY_BYTES && candidates.length > 1) {
        // Too big for Vercel response limit; continue loop to lighter /736x/ or redirect below
        continue;
      }

      finalBuffer = buffer;
      finalContentType = contentType;
      break;
    }

    if (!finalBuffer) {
      return res.status(lastStatus >= 400 ? lastStatus : 502).send('Upstream image unavailable');
    }

    if (finalBuffer.length > MAX_PROXY_BYTES) {
      return res.redirect(302, targetUrl.replace('/originals/', '/736x/'));
    }

    res.setHeader('Content-Type', finalContentType);
    res.setHeader('Cache-Control', 'public, s-maxage=86400, max-age=86400, stale-while-revalidate=604800');
    res.setHeader('Access-Control-Allow-Origin', '*');
    return res.status(200).send(finalBuffer);
  } catch (err: any) {
    console.error('[Vercel /api/image-proxy] Error:', err?.name || err?.message || err);
    return res.status(502).send('Proxy error');
  }
}
