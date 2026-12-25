/**
 * PixelDrop Automatic Smart HD Enhancer
 * Enhances perceived clarity, sharpness, and vibrance WITHOUT changing image dimensions
 * (e.g. 1080p stays 1080p, 2K stays 2K, 4K stays 4K).
 */

const MAX_SHARPEN_PIXELS = 9_000_000; // Covers up to 4K UHD (3840×2160 ≈ 8.29M px) safely
const DEFAULT_SHARPEN_AMOUNT = 0.32; // Crisp fine detail without edge halos
const DEFAULT_NOISE_THRESHOLD = 4; // Protects dark AMOLED skies & smooth gradients from grain
export const ENHANCED_JPEG_QUALITY = 1.0; // Maximum JPEG detail (~1–3 MB instead of crushed 350–450 KB)
export const ENHANCED_CANVAS_FILTER = 'contrast(1.04) saturate(1.06)';

/**
 * Applies a fast, luminance-thresholded 3×3 unsharp-mask sharpen pass in place
 * on a canvas context. Keeps flat/dark areas clean while crisping edges & textures.
 */
export function applySmartSharpen(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  amount: number = DEFAULT_SHARPEN_AMOUNT,
  threshold: number = DEFAULT_NOISE_THRESHOLD
): void {
  if (width < 3 || height < 3 || width * height > MAX_SHARPEN_PIXELS || amount <= 0) {
    return;
  }

  let imgData: ImageData;
  try {
    imgData = ctx.getImageData(0, 0, width, height);
  } catch {
    // Tainted canvas or memory pressure — fail gracefully and keep drawn image
    return;
  }

  const src = new Uint8ClampedArray(imgData.data);
  const dst = imgData.data;
  const rowStride = width * 4;

  // Weighted 3×3 sharpening kernel (gentle cross + center emphasis)
  for (let y = 1; y < height - 1; y++) {
    const rowOff = y * rowStride;
    for (let x = 1; x < width - 1; x++) {
      const i = rowOff + x * 4;
      const up = i - rowStride;
      const down = i + rowStride;
      const left = i - 4;
      const right = i + 4;

      // Check luminance delta first so dark/smooth gradients stay noise-free
      const lC = (src[i] * 77 + src[i + 1] * 150 + src[i + 2] * 29) >> 8;
      const lAvg =
        (((src[up] + src[down] + src[left] + src[right]) * 77 +
          (src[up + 1] + src[down + 1] + src[left + 1] + src[right + 1]) * 150 +
          (src[up + 2] + src[down + 2] + src[left + 2] + src[right + 2]) * 29) >>
          10);
      const lDiff = lC - lAvg;

      if (lDiff > -threshold && lDiff < threshold) {
        continue;
      }

      const rAvg = (src[up] + src[down] + src[left] + src[right]) * 0.25;
      const gAvg = (src[up + 1] + src[down + 1] + src[left + 1] + src[right + 1]) * 0.25;
      const bAvg = (src[up + 2] + src[down + 2] + src[left + 2] + src[right + 2]) * 0.25;

      const r = src[i] + (src[i] - rAvg) * amount;
      const g = src[i + 1] + (src[i + 1] - gAvg) * amount;
      const b = src[i + 2] + (src[i + 2] - bAvg) * amount;

      dst[i] = r < 0 ? 0 : r > 255 ? 255 : r;
      dst[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
      dst[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

/**
 * Enhances an image Blob in place while preserving its exact width × height dimensions.
 * Falls back safely to the original Blob if decoding fails or memory is constrained.
 */
export async function enhanceImageBlobInPlace(
  rawBlob: Blob,
  mimeType: 'image/jpeg' | 'image/png' = 'image/jpeg'
): Promise<Blob> {
  if (typeof document === 'undefined' || !rawBlob || rawBlob.size === 0) {
    return rawBlob;
  }

  const encodeCanvas = (canvas: HTMLCanvasElement): Promise<Blob | null> =>
    new Promise((resolve) =>
      canvas.toBlob(
        (b) => resolve(b),
        mimeType,
        mimeType === 'image/jpeg' ? ENHANCED_JPEG_QUALITY : undefined
      )
    );

  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(rawBlob);
      const { width, height } = bitmap;
      // Guard against extreme 8K+ raw files causing mobile WebView OOM
      if (width <= 0 || height <= 0 || width * height > 24_000_000) {
        bitmap.close();
        return rawBlob;
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        try {
          ctx.filter = ENHANCED_CANVAS_FILTER;
        } catch {
          // Older WebViews without ctx.filter support still get smart sharpening
        }
        ctx.drawImage(bitmap, 0, 0, width, height);
        bitmap.close();
        try {
          ctx.filter = 'none';
        } catch {
          // Ignore
        }
        applySmartSharpen(ctx, width, height);
        const encoded = await encodeCanvas(canvas);
        if (encoded && encoded.size > 0) {
          return encoded;
        }
      } else {
        bitmap.close();
      }
      return rawBlob;
    } catch {
      // Fall through to Image decode
    }
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objUrl = URL.createObjectURL(rawBlob);

    img.onload = () => {
      try {
        const width = img.naturalWidth;
        const height = img.naturalHeight;
        if (width <= 0 || height <= 0 || width * height > 24_000_000) {
          URL.revokeObjectURL(objUrl);
          resolve(rawBlob);
          return;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          try {
            ctx.filter = ENHANCED_CANVAS_FILTER;
          } catch {
            // Ignore
          }
          ctx.drawImage(img, 0, 0, width, height);
          try {
            ctx.filter = 'none';
          } catch {
            // Ignore
          }
          applySmartSharpen(ctx, width, height);
          canvas.toBlob(
            (enhancedBlob) => {
              URL.revokeObjectURL(objUrl);
              resolve(enhancedBlob && enhancedBlob.size > 0 ? enhancedBlob : rawBlob);
            },
            mimeType,
            mimeType === 'image/jpeg' ? ENHANCED_JPEG_QUALITY : undefined
          );
          return;
        }
      } catch {
        // Fallback safely
      }
      URL.revokeObjectURL(objUrl);
      resolve(rawBlob);
    };

    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      resolve(rawBlob);
    };

    img.src = objUrl;
  });
}
