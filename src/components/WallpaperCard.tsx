import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Download, Heart, Check, MonitorSmartphone, RefreshCw, Share2 } from 'lucide-react';
import { Wallpaper } from '../types';
import {
  buildPinterestShareUrl,
  downloadWallpaperDirectly,
  getDefaultDownloadResolution,
} from '../utils/downloadHelper';
import { MONETAG_DIRECT_LINK, isSponsorUnlocked, markSponsorUnlocked } from '../utils/monetagSponsor';
import { CompassRoseIcon, CowboyHatIcon } from './WesternMotifs';

interface WallpaperCardProps {
  wallpaper: Wallpaper;
  isFavorite: boolean;
  priority?: boolean;
  strictOrientation?: 'landscape' | 'portrait' | 'all';
  onSelect: (wallpaper: Wallpaper, initialPreviewMode?: 'raw' | 'phone' | 'desktop') => void;
  onToggleFavorite: (id: string, e: React.MouseEvent) => void;
  onImageDead?: (id: string) => void;
  onOrientationMismatch?: (id: string) => void;
}

export const WallpaperCard: React.FC<WallpaperCardProps> = ({
  wallpaper,
  isFavorite,
  priority = false,
  strictOrientation = 'all',
  onSelect,
  onToggleFavorite,
  onImageDead,
  onOrientationMismatch,
}) => {
  // Ordered candidates: 1 fast direct thumbnail, immediate server proxy fallback (recovers blocked/hotlink/rate-limited CDNs like pixabay.com/get/ & i.pinimg.com in 1 hop), then alternate sizes
  const candidateSources = useMemo(() => {
    const raw = [
      wallpaper?.rawSrc?.medium,
      wallpaper?.thumbUrl,
      wallpaper?.rawSrc?.large,
      wallpaper?.rawSrc?.small,
      wallpaper?.imageUrl,
      wallpaper?.url,
    ].filter((u): u is string => Boolean(u && typeof u === 'string' && u.startsWith('http')));

    const deduped = Array.from(new Set(raw));
    if (deduped.length === 0) return [];

    const ordered: string[] = [];
    for (const url of deduped.slice(0, 3)) {
      const isPixabayTemp = url.includes('pixabay.com/get/');
      const proxied = `/api/image-proxy?url=${encodeURIComponent(url)}`;
      if (isPixabayTemp) {
        // pixabay.com/get/ often returns 0-byte or 429 directly in mobile WebViews; prefer server proxy first
        ordered.push(proxied);
        ordered.push(url);
      } else {
        ordered.push(url);
        ordered.push(proxied);
      }
    }

    if (wallpaper?.url && wallpaper.url.startsWith('http') && !deduped.slice(0, 3).includes(wallpaper.url)) {
      ordered.push(`/api/image-proxy?url=${encodeURIComponent(wallpaper.url)}`);
    }

    return Array.from(new Set(ordered));
  }, [
    wallpaper?.id,
    wallpaper?.rawSrc?.medium,
    wallpaper?.rawSrc?.large,
    wallpaper?.rawSrc?.small,
    wallpaper?.thumbUrl,
    wallpaper?.imageUrl,
    wallpaper?.url,
  ]);

  const [sourceIndex, setSourceIndex] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [allFailed, setAllFailed] = useState(candidateSources.length === 0);
  const [isNearViewport, setIsNearViewport] = useState(priority);
  const [quickDownloading, setQuickDownloading] = useState(false);
  const [, setSponsorTick] = useState(0);
  const cardRef = useRef<HTMLElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const quickDownloadLockRef = useRef(false);

  const currentSrc = candidateSources[sourceIndex] || null;

  // Track when card approaches viewport so offscreen lazy cards never time out before browser starts loading them
  useEffect(() => {
    if (priority) {
      setIsNearViewport(true);
      return;
    }
    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsNearViewport(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setIsNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: '850px 0px', threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [priority, wallpaper?.id]);

  // Reset when wallpaper changes
  useEffect(() => {
    setSourceIndex(0);
    setAllFailed(candidateSources.length === 0);
    setIsLoaded(false);
  }, [wallpaper?.id, candidateSources.length]);

  // Immediately reveal cached images where browser already completed decode
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setIsLoaded(true);
    }
  }, [currentSrc]);

  // Stall watchdog: starts ONLY once card is near/in viewport (9s per attempt)
  useEffect(() => {
    if (!isNearViewport || isLoaded || allFailed || !currentSrc) return;
    const timer = window.setTimeout(() => {
      setSourceIndex((prev) => {
        if (prev + 1 < candidateSources.length) {
          return prev + 1;
        }
        setAllFailed(true);
        return prev;
      });
    }, 9000);
    return () => window.clearTimeout(timer);
  }, [isNearViewport, currentSrc, isLoaded, allFailed, candidateSources.length]);

  useEffect(() => {
    if (allFailed && wallpaper?.id && onImageDead) {
      onImageDead(wallpaper.id);
    }
  }, [allFailed, wallpaper?.id, onImageDead]);

  // Automatically recover failed images when phone/WebView reconnects to the internet
  useEffect(() => {
    if (!allFailed) return;
    const handleOnline = () => {
      setAllFailed(false);
      setIsLoaded(false);
      setSourceIndex(0);
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [allFailed]);

  const handleImageError = () => {
    setIsLoaded(false);
    if (sourceIndex + 1 < candidateSources.length) {
      setSourceIndex((prev) => prev + 1);
    } else {
      setAllFailed(true);
    }
  };

  const handleRetryImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setAllFailed(false);
    setIsLoaded(false);
    setSourceIndex(0);
  };

  const handleQuickDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (quickDownloadLockRef.current || quickDownloading) {
      e.preventDefault();
      return;
    }
    quickDownloadLockRef.current = true;
    markSponsorUnlocked();
    setSponsorTick((t) => t + 1);
    setQuickDownloading(true);
    try {
      await downloadWallpaperDirectly(wallpaper, getDefaultDownloadResolution());
    } catch (err) {
      console.error('Quick download failed:', err);
    } finally {
      setTimeout(() => {
        quickDownloadLockRef.current = false;
        setQuickDownloading(false);
      }, 1600);
    }
  };

  const handleOpenScreenPreview = (e: React.MouseEvent) => {
    e.stopPropagation();
    const preferredMode = wallpaper.orientation === 'portrait' ? 'phone' : 'desktop';
    onSelect(wallpaper, preferredMode);
  };

  const resolutionLabel =
    wallpaper.width >= 3840 || wallpaper.height >= 2160
      ? '4K UHD'
      : wallpaper.width >= 2560 || wallpaper.height >= 1440
      ? '2K QHD'
      : '1080p';

  const seoAltText = `PixelDrop - 4K Wallpaper ${wallpaper.title} by ${wallpaper.authorName}`;
  const aspectRatioValue = `${Math.max(wallpaper.width || 16, 1)} / ${Math.max(wallpaper.height || 9, 1)}`;

  return (
    <article
      ref={cardRef}
      id={`wallpaper-card-${wallpaper.id}`}
      onClick={() => onSelect(wallpaper, 'raw')}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(wallpaper, 'raw');
        }
      }}
      className="group wallpaper-card-contain western-card relative mb-0 break-inside-avoid block w-full cursor-pointer rounded-xl overflow-hidden bg-[#e8d6b6] dark:bg-[#1d150e] border-2 border-[#c9b086] dark:border-[#3c2b1c] hover:border-[#8f341b] dark:hover:border-[#d49a3a] shadow-sm hover:shadow-xl focus-visible:outline-2 focus-visible:outline-[#8f341b] dark:focus-visible:outline-[#d49a3a] touch-manipulation"
    >
      <div
        className="relative w-full overflow-hidden bg-gradient-to-br from-[#e7d4b1] to-[#d6bd92] dark:from-[#261b12] dark:to-[#17100a]"
        style={{
          aspectRatio: aspectRatioValue,
        }}
      >
        {/* Warm Western Shimmer Placeholder while decoding */}
        {!isLoaded && !allFailed && (
          <div className="absolute inset-0 w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#e8d5b3] via-[#dec69b] to-[#d2b584] dark:from-[#261b12] dark:via-[#1e150e] dark:to-[#140e09] animate-pulse pointer-events-none">
            <CompassRoseIcon className="w-7 h-7 text-[#8f341b]/45 dark:text-[#d49a3a]/40" />
            <span className="text-[11px] font-western-mono text-[#5e432c]/75 dark:text-[#b59d7d]/70 px-3 text-center truncate max-w-[85%]">
              {wallpaper.category || 'Loading'}
            </span>
          </div>
        )}

        {/* Styled Fallback Card if every CDN & Proxy fallback fails (Zero blank voids) */}
        {allFailed && (
          <div className="absolute inset-0 w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-[#ead7b5] via-[#dfc69c] to-[#cfb07d] dark:from-[#2b1f15] dark:via-[#20160e] dark:to-[#140e09] text-[#3d2716] dark:text-[#e8d6b6]">
            <CowboyHatIcon className="w-12 h-8 text-[#8f341b] dark:text-[#d49a3a] mb-2 opacity-85" />
            <p className="font-western-display text-sm font-bold line-clamp-2 leading-snug mb-1">
              {wallpaper.title || '4K Wallpaper'}
            </p>
            <p className="text-[11px] font-western-mono opacity-75 mb-3">
              {wallpaper.width} × {wallpaper.height} · {wallpaper.authorName}
            </p>
            <button
              type="button"
              onClick={handleRetryImage}
              className="western-btn-frame px-3 py-1.5 rounded-lg bg-[#f8efe0] hover:bg-[#fffaf0] dark:bg-[#140e09] dark:hover:bg-[#261b12] text-[#8f341b] dark:text-[#d49a3a] border-2 border-[#8f341b]/50 dark:border-[#d49a3a]/50 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Reload Preview</span>
            </button>
          </div>
        )}

        {/* Resilient Wallpaper Image */}
        {currentSrc && !allFailed && (isNearViewport || priority) && (
          <img
            ref={imgRef}
            src={currentSrc}
            alt={seoAltText}
            loading="eager"
            fetchPriority={priority ? 'high' : 'auto'}
            decoding="async"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            referrerPolicy="no-referrer"
            onLoad={(e) => {
              const img = e.currentTarget;
              if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                const ratio = img.naturalWidth / img.naturalHeight;
                if (strictOrientation === 'landscape' && ratio < 1.15 && onOrientationMismatch) {
                  onOrientationMismatch(wallpaper.id);
                  return;
                }
                if (strictOrientation === 'portrait' && ratio > 0.92 && onOrientationMismatch) {
                  onOrientationMismatch(wallpaper.id);
                  return;
                }
                setIsLoaded(true);
              } else {
                handleImageError();
              }
            }}
            onError={handleImageError}
            className={`w-full h-full object-cover contrast-[1.04] saturate-[1.06] transition-all duration-300 group-hover:scale-[1.03] ${
              isLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}

        {/* Measured Contrast Scrim (always subtle at bottom for touch clarity, stronger on hover) */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#140d07]/90 via-[#140d07]/20 to-[#140d07]/45 opacity-85 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity duration-200 pointer-events-none z-10" />

        {/* Top Bar: Clean Unboxed Resolution Readout & Framed Favorite Button */}
        <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between z-20 pointer-events-none">
          <span className="text-[11px] font-western-mono font-semibold text-[#f8efe0] drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity duration-200">
            {resolutionLabel}
          </span>

          <button
            type="button"
            onClick={(e) => onToggleFavorite(wallpaper.id, e)}
            className={`western-btn-frame pointer-events-auto w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer border-2 shadow-md ${
              isFavorite
                ? 'bg-[#8f341b] text-[#fffaf0] border-[#f3d8a8]/80 dark:bg-[#d49a3a] dark:text-[#140e09] dark:border-[#fffaf0]/70 opacity-100'
                : 'bg-[#160e08]/75 hover:bg-[#8f341b] text-[#f8efe0] border-[#f8efe0]/45 opacity-95 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100'
            }`}
            title={isFavorite ? 'Remove from saved' : 'Save wallpaper'}
            aria-label={isFavorite ? 'Remove from saved' : 'Save wallpaper'}
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Bottom Interactive Action Bar: Creator Credit + Framed Preview & Download Buttons */}
        <div className="absolute inset-x-0 bottom-0 p-2.5 sm:p-3 flex items-end justify-between gap-2 text-[#f8efe0] z-20 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity duration-200">
          <div className="min-w-0 pr-1 hidden sm:block">
            <div className="flex items-center gap-1">
              <span className="text-xs font-semibold text-white truncate drop-shadow">
                {/wallhaven|pexels|pixabay|unsplash/i.test(wallpaper.authorName || '')
                  ? 'PixelDrop Studio'
                  : wallpaper.authorName || 'PixelDrop Studio'}
              </span>
            </div>
            <p className="text-[11px] text-[#e2cdb0] capitalize truncate drop-shadow">
              {wallpaper.category || 'wallpaper'} · {wallpaper.width}×{wallpaper.height}
            </p>
          </div>

          <div className="flex items-center gap-1.5 ml-auto shrink-0">
            {/* Direct Pinterest Pin Share Link */}
            <a
              href={buildPinterestShareUrl(wallpaper)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="western-btn-frame px-2 py-1.5 rounded-lg bg-[#b31b24]/90 hover:bg-[#cc212b] text-white border-2 border-[#f8efe0]/40 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shadow-md whitespace-nowrap"
              title="Pin on Pinterest"
              aria-label="Pin wallpaper on Pinterest"
            >
              <Share2 className="w-3 h-3" />
              <span className="hidden lg:inline">Pin</span>
            </a>

            {/* Screen Mockup Preview Framed Button */}
            <button
              type="button"
              onClick={handleOpenScreenPreview}
              className="western-btn-frame px-2.5 py-1.5 rounded-lg bg-[#1c130c]/85 hover:bg-[#332215] text-[#f8efe0] border-2 border-[#f8efe0]/40 hover:border-[#f3d8a8] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shadow-md whitespace-nowrap"
              title="Preview on Phone or Desktop frame"
              aria-label="Preview wallpaper on device frame"
            >
              <MonitorSmartphone className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Preview</span>
            </button>

            {/* Quick 4K Download Framed Button (opens Monetag Direct Link when unlock needed) */}
            {isSponsorUnlocked() ? (
              <button
                type="button"
                onClick={handleQuickDownload}
                disabled={quickDownloading}
                className={`western-btn-frame px-2.5 sm:px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-xs font-semibold cursor-pointer border-2 shadow-md whitespace-nowrap ${
                  quickDownloading
                    ? 'bg-[#2f6b3a] text-white border-[#8ad696]'
                    : 'bg-[#8f341b] hover:bg-[#a63d20] dark:bg-[#d49a3a] dark:hover:bg-[#e5ae4d] text-[#fffaf0] dark:text-[#140e09] border-[#f3d8a8]/65 dark:border-[#fffaf0]/60'
                }`}
                title="Download 4K Master"
                aria-label="Download wallpaper"
              >
                {quickDownloading ? (
                  <>
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Saved</span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5 stroke-[2.2]" />
                    <span>Download</span>
                  </>
                )}
              </button>
            ) : (
              <a
                href={MONETAG_DIRECT_LINK}
                target="_blank"
                rel="noopener noreferrer sponsored"
                onClick={handleQuickDownload}
                className={`western-btn-frame px-2.5 sm:px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-xs font-semibold cursor-pointer border-2 shadow-md whitespace-nowrap ${
                  quickDownloading
                    ? 'bg-[#2f6b3a] text-white border-[#8ad696]'
                    : 'bg-[#8f341b] hover:bg-[#a63d20] dark:bg-[#d49a3a] dark:hover:bg-[#e5ae4d] text-[#fffaf0] dark:text-[#140e09] border-[#f3d8a8]/65 dark:border-[#fffaf0]/60'
                }`}
                title="Download 4K Master"
                aria-label="Download wallpaper"
              >
                {quickDownloading ? (
                  <>
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Saved</span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5 stroke-[2.2]" />
                    <span>Download</span>
                  </>
                )}
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};
