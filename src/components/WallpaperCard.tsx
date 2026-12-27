import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Download, Heart, Check, RefreshCw, Image as ImageIcon } from 'lucide-react';
import { Wallpaper } from '../types';
import {
  downloadWallpaperDirectly,
  getDefaultDownloadResolution,
} from '../utils/downloadHelper';
import { MONETAG_DIRECT_LINK, isSponsorUnlocked, markSponsorUnlocked } from '../utils/monetagSponsor';
import {
  getCardBadgeLabel,
  isHeavyOriginalUrl,
  toFastGridThumb,
  toPinterestGridThumb,
} from '../utils/pinterestFeed';

interface WallpaperCardProps {
  wallpaper: Wallpaper;
  isFavorite: boolean;
  priority?: boolean;
  eagerLoad?: boolean;
  strictOrientation?: 'landscape' | 'portrait' | 'all';
  onSelect: (wallpaper: Wallpaper, initialPreviewMode?: 'raw' | 'phone' | 'desktop') => void;
  onToggleFavorite: (id: string, e: React.MouseEvent) => void;
  onImageDead?: (id: string) => void;
  onOrientationMismatch?: (id: string) => void;
}

const isCompactViewport = () =>
  typeof window !== 'undefined' && window.innerWidth < 640;

const WallpaperCardInner: React.FC<WallpaperCardProps> = ({
  wallpaper,
  isFavorite,
  priority = false,
  eagerLoad = false,
  strictOrientation = 'all',
  onSelect,
  onToggleFavorite,
  onImageDead,
  onOrientationMismatch,
}) => {
  // Fast, lightweight grid candidates only — never pull multi-MB /originals/ or w.wallhaven.cc/full/ into grid tiles
  const candidateSources = useMemo(() => {
    const mobile = isCompactViewport();
    const rawPool = [
      wallpaper?.rawSrc?.medium,
      wallpaper?.thumbUrl,
      wallpaper?.imageUrl,
      wallpaper?.rawSrc?.large,
      wallpaper?.rawSrc?.small,
      wallpaper?.url,
    ].filter((u): u is string => Boolean(u && typeof u === 'string' && u.startsWith('http')));

    const lightThumbs = rawPool
      .map((u) => toFastGridThumb(u, mobile))
      .filter((u): u is string => Boolean(u && !isHeavyOriginalUrl(u)));

    const baseList = lightThumbs.length > 0 ? lightThumbs : rawPool.slice(0, 1);
    const deduped = Array.from(new Set(baseList));
    if (deduped.length === 0) return [];

    const ordered: string[] = [];
    const primary = deduped[0];
    const proxiedPrimary = `/api/image-proxy?url=${encodeURIComponent(primary)}`;

    if (primary.includes('pixabay.com/get/')) {
      ordered.push(proxiedPrimary, primary);
    } else {
      ordered.push(primary, proxiedPrimary);
    }

    // Add one fast alternate Pinterest size (/474x/ on desktop or /736x/ on mobile) if available
    if (primary.includes('i.pinimg.com/')) {
      const altSize = mobile ? '736x' : '474x';
      const alt = toPinterestGridThumb(primary, altSize);
      if (alt && alt !== primary) {
        ordered.push(alt);
        ordered.push(`/api/image-proxy?url=${encodeURIComponent(alt)}`);
      }
    } else if (deduped[1] && deduped[1] !== primary) {
      ordered.push(deduped[1]);
      ordered.push(`/api/image-proxy?url=${encodeURIComponent(deduped[1])}`);
    }

    return Array.from(new Set(ordered)).slice(0, 4);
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
  const [isNearViewport, setIsNearViewport] = useState(priority || eagerLoad);
  const [quickDownloading, setQuickDownloading] = useState(false);
  const [, setSponsorTick] = useState(0);
  const cardRef = useRef<HTMLElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const quickDownloadLockRef = useRef(false);

  const currentSrc = candidateSources[sourceIndex] || null;

  useEffect(() => {
    if (priority || eagerLoad) {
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
      { rootMargin: '420px 0px', threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [priority, eagerLoad, wallpaper?.id]);

  useEffect(() => {
    setSourceIndex(0);
    setAllFailed(candidateSources.length === 0);
    setIsLoaded(false);
  }, [wallpaper?.id, candidateSources.length]);

  // Fast callback ref to paint cached images immediately with zero flash
  const setImageElement = useCallback((img: HTMLImageElement | null) => {
    imgRef.current = img;
    if (img && img.complete && img.naturalWidth > 0) {
      setIsLoaded(true);
    }
  }, []);

  // Tight stall watchdog: fail over quickly (3.5s direct, 5s proxied) instead of stalling 9s per attempt
  useEffect(() => {
    if (!isNearViewport || isLoaded || allFailed || !currentSrc) return;
    const timeoutMs = currentSrc.startsWith('/api/image-proxy') ? 5000 : 3500;
    const timer = window.setTimeout(() => {
      setSourceIndex((prev) => {
        if (prev + 1 < candidateSources.length) {
          return prev + 1;
        }
        setAllFailed(true);
        return prev;
      });
    }, timeoutMs);
    return () => window.clearTimeout(timer);
  }, [isNearViewport, currentSrc, isLoaded, allFailed, candidateSources.length]);

  useEffect(() => {
    if (allFailed && wallpaper?.id && onImageDead) {
      onImageDead(wallpaper.id);
    }
  }, [allFailed, wallpaper?.id, onImageDead]);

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

  const handleImageError = useCallback(() => {
    setIsLoaded(false);
    setSourceIndex((prev) => {
      if (prev + 1 < candidateSources.length) {
        return prev + 1;
      }
      setAllFailed(true);
      return prev;
    });
  }, [candidateSources.length]);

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
      }, 1500);
    }
  };

  const badgeLabel = getCardBadgeLabel(wallpaper.width, wallpaper.height);
  const aspectRatioValue = `${Math.max(wallpaper.width || 9, 1)} / ${Math.max(wallpaper.height || 16, 1)}`;
  const altText = wallpaper.title ? `${wallpaper.title} wallpaper` : 'PixelDrop 4K wallpaper';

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
      className="group wallpaper-card-contain relative block w-full cursor-pointer rounded-2xl overflow-hidden bg-[#ededf1] dark:bg-[#141418] focus-visible:outline-2 focus-visible:outline-[#e11d48] touch-manipulation"
    >
      <div
        className="relative w-full overflow-hidden bg-[#e8e8ee] dark:bg-[#16161c]"
        style={{ aspectRatio: aspectRatioValue }}
      >
        {/* Lightweight static brick placeholder (avoids GPU drain from 50+ simultaneous pulse animations) */}
        {!isLoaded && !allFailed && (
          <div
            className="absolute inset-0 w-full h-full pointer-events-none bg-[#e8e8ee] dark:bg-[#18181f]"
            style={
              wallpaper.color && wallpaper.color !== '#18181b' && wallpaper.color !== '#121216'
                ? { backgroundColor: wallpaper.color }
                : undefined
            }
          />
        )}

        {/* Styled fallback if all CDNs fail */}
        {allFailed && (
          <div className="absolute inset-0 w-full h-full flex flex-col items-center justify-center p-4 text-center bg-[#f1f1f4] dark:bg-[#18181f] text-[#62626d] dark:text-[#a1a1aa] gap-2.5">
            <ImageIcon className="w-7 h-7 opacity-45" />
            <button
              type="button"
              onClick={handleRetryImage}
              className="px-3 py-1.5 rounded-full bg-white hover:bg-[#e4e4e7] dark:bg-[#24242e] dark:hover:bg-[#30303d] text-[#111115] dark:text-[#f4f4f6] border border-[#e4e4e7] dark:border-transparent text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Sharp Natural-Aspect Wallpaper Image */}
        {currentSrc && !allFailed && isNearViewport && (
          <img
            ref={setImageElement}
            src={currentSrc}
            alt={altText}
            width={wallpaper.width || undefined}
            height={wallpaper.height || undefined}
            loading={priority || eagerLoad ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : 'auto'}
            decoding="async"
            sizes="(max-width: 639px) 50vw, (max-width: 859px) 33vw, (max-width: 1119px) 25vw, (max-width: 1399px) 20vw, 17vw"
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
            className={`w-full h-full object-cover transition-opacity duration-150 sm:group-hover:scale-[1.025] sm:transition-transform sm:duration-200 ${
              isLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}

        {/* Soft Dark Hover Overlay (Desktop only; mobile tap opens modal directly) */}
        <div className="hidden sm:block absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-black/45 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150 pointer-events-none z-10" />

        {/* Desktop Hover: Top-Left Save Heart (stays visible if saved) */}
        <button
          type="button"
          onClick={(e) => onToggleFavorite(wallpaper.id, e)}
          aria-label={isFavorite ? 'Remove from saved' : 'Save wallpaper'}
          title={isFavorite ? 'Remove from saved' : 'Save wallpaper'}
          className={`absolute top-2.5 start-2.5 z-20 w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-opacity duration-150 ${
            isFavorite
              ? 'bg-[#e11d48] text-white opacity-100 shadow-md'
              : 'hidden sm:flex bg-black/55 hover:bg-black/80 text-white backdrop-blur-sm opacity-0 group-hover:opacity-100 group-focus-within:opacity-100'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${isFavorite ? 'fill-current' : ''}`} />
        </button>

        {/* Desktop Hover: Top-Right Primary Download Pill Button */}
        <div className="hidden sm:flex absolute top-2.5 end-2.5 z-20 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150">
          {isSponsorUnlocked() ? (
            <button
              type="button"
              onClick={handleQuickDownload}
              disabled={quickDownloading}
              aria-label="Download full resolution"
              className={`h-8 px-3.5 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-lg transition-colors whitespace-nowrap ${
                quickDownloading
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#e11d48] hover:bg-[#f43f5e] text-white'
              }`}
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
              aria-label="Download full resolution"
              className={`h-8 px-3.5 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-lg transition-colors whitespace-nowrap ${
                quickDownloading
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#e11d48] hover:bg-[#f43f5e] text-white'
              }`}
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

        {/* Desktop Hover: Bottom-Left Minimal Resolution / Aspect Badge */}
        <span className="hidden sm:inline-flex items-center absolute bottom-2.5 start-2.5 z-20 px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-sm text-[11px] font-mono font-medium text-white/95 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150 pointer-events-none">
          {badgeLabel}
        </span>
      </div>
    </article>
  );
};

export const WallpaperCard = React.memo(
  WallpaperCardInner,
  (prev, next) =>
    prev.wallpaper.id === next.wallpaper.id &&
    prev.isFavorite === next.isFavorite &&
    prev.priority === next.priority &&
    prev.eagerLoad === next.eagerLoad &&
    prev.strictOrientation === next.strictOrientation
);
