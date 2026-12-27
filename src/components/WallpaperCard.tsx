import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Download, Heart, Check, RefreshCw, Image as ImageIcon } from 'lucide-react';
import { Wallpaper } from '../types';
import {
  downloadWallpaperDirectly,
  getDefaultDownloadResolution,
} from '../utils/downloadHelper';
import { MONETAG_DIRECT_LINK, isSponsorUnlocked, markSponsorUnlocked } from '../utils/monetagSponsor';
import { getCardBadgeLabel, toPinterestGridThumb } from '../utils/pinterestFeed';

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
  // Prioritize /736x/ for fast Pinterest grid thumbnails while preserving full /originals/ for downloads
  const candidateSources = useMemo(() => {
    const raw = [
      toPinterestGridThumb(wallpaper?.rawSrc?.medium),
      toPinterestGridThumb(wallpaper?.thumbUrl),
      toPinterestGridThumb(wallpaper?.rawSrc?.large),
      toPinterestGridThumb(wallpaper?.imageUrl),
      wallpaper?.rawSrc?.small,
      wallpaper?.url,
    ].filter((u): u is string => Boolean(u && typeof u === 'string' && u.startsWith('http')));

    const deduped = Array.from(new Set(raw));
    if (deduped.length === 0) return [];

    const ordered: string[] = [];
    for (const url of deduped.slice(0, 3)) {
      const isPixabayTemp = url.includes('pixabay.com/get/');
      const proxied = `/api/image-proxy?url=${encodeURIComponent(url)}`;
      if (isPixabayTemp) {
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
      { rootMargin: '900px 0px', threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [priority, wallpaper?.id]);

  useEffect(() => {
    setSourceIndex(0);
    setAllFailed(candidateSources.length === 0);
    setIsLoaded(false);
  }, [wallpaper?.id, candidateSources.length]);

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setIsLoaded(true);
    }
  }, [currentSrc]);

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
      className="group wallpaper-card-contain relative block w-full cursor-pointer rounded-2xl overflow-hidden bg-[#141418] focus-visible:outline-2 focus-visible:outline-[#e11d48] touch-manipulation"
    >
      <div
        className="relative w-full overflow-hidden bg-[#16161c]"
        style={{ aspectRatio: aspectRatioValue }}
      >
        {/* Minimal dark masonry brick skeleton while decoding */}
        {!isLoaded && !allFailed && (
          <div className="absolute inset-0 w-full h-full bg-gradient-to-br from-[#191920] via-[#1f1f28] to-[#15151a] animate-pulse pointer-events-none" />
        )}

        {/* Styled fallback if all CDNs fail */}
        {allFailed && (
          <div className="absolute inset-0 w-full h-full flex flex-col items-center justify-center p-4 text-center bg-[#18181f] text-[#a1a1aa] gap-2.5">
            <ImageIcon className="w-7 h-7 opacity-45" />
            <button
              type="button"
              onClick={handleRetryImage}
              className="px-3 py-1.5 rounded-full bg-[#24242e] hover:bg-[#30303d] text-[#f4f4f6] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Sharp Natural-Aspect Wallpaper Image */}
        {currentSrc && !allFailed && (isNearViewport || priority) && (
          <img
            ref={imgRef}
            src={currentSrc}
            alt={altText}
            loading={priority ? 'eager' : 'lazy'}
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
            className={`w-full h-full object-cover transition-all duration-300 group-hover:scale-[1.025] ${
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
          className={`absolute top-2.5 start-2.5 z-20 w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-all duration-150 ${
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
