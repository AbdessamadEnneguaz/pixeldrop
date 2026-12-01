import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { WallpaperCard } from './WallpaperCard';
import { Wallpaper } from '../types';
import { Loader2, ArrowDown } from 'lucide-react';
import { CowboyHatIcon } from './WesternMotifs';

interface MasonryGridProps {
  wallpapers: Wallpaper[];
  favorites: string[];
  isLoadingMore: boolean;
  hasMore: boolean;
  onSelect: (wallpaper: Wallpaper) => void;
  onToggleFavorite: (id: string, e: React.MouseEvent) => void;
  onResetSearch: () => void;
  onOpenPrivacyModal?: () => void;
  onLoadMore: () => void;
}

export const MasonryGrid: React.FC<MasonryGridProps> = ({
  wallpapers,
  favorites,
  isLoadingMore,
  hasMore,
  onSelect,
  onToggleFavorite,
  onResetSearch,
  onLoadMore,
}) => {
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const loadingLockRef = useRef(false);

  // Responsive column count (2 columns on standard mobile, 3 on tablet, 4 on desktop)
  const [columnCount, setColumnCount] = useState<number>(() => {
    if (typeof window === 'undefined') return 4;
    const w = window.innerWidth;
    if (w < 420) return 1;
    if (w < 768) return 2;
    if (w < 1080) return 3;
    return 4;
  });

  useEffect(() => {
    const handleResize = () => {
      const w = window.innerWidth;
      let count = 4;
      if (w < 420) count = 1;
      else if (w < 768) count = 2;
      else if (w < 1080) count = 3;
      else count = 4;

      setColumnCount((prev) => (prev !== count ? count : prev));
    };

    window.addEventListener('resize', handleResize, { passive: true });
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Stable Append-Only Column Buckets (Zero jump, existing cards stay pinned)
  const columns = useMemo(() => {
    const cols: Wallpaper[][] = Array.from({ length: columnCount }, () => []);
    for (let i = 0; i < wallpapers.length; i++) {
      cols[i % columnCount].push(wallpapers[i]);
    }
    return cols;
  }, [wallpapers, columnCount]);

  useEffect(() => {
    loadingLockRef.current = isLoadingMore;
  }, [isLoadingMore]);

  const triggerLoadMore = useCallback(() => {
    if (!loadingLockRef.current && hasMore) {
      loadingLockRef.current = true;
      onLoadMore();
    }
  }, [hasMore, onLoadMore]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !loadingLockRef.current) {
          triggerLoadMore();
        }
      },
      {
        root: null,
        rootMargin: '350px 0px',
        threshold: 0,
      }
    );

    observer.observe(sentinel);
    return () => {
      observer.disconnect();
    };
  }, [hasMore, triggerLoadMore]);

  if (wallpapers.length === 0 && !isLoadingMore) {
    return (
      <div className="w-full py-16 px-4 text-center rounded-2xl border border-[#c9b086] dark:border-[#38281a] bg-[#f8efe0]/95 dark:bg-[#1d150e]/95 flex flex-col items-center justify-center space-y-4">
        <div className="w-14 h-14 rounded-xl bg-[#e8d6b6] dark:bg-[#2a1e14] border border-[#c9b086] dark:border-[#38281a] flex items-center justify-center text-[#8f341b] dark:text-[#d49a3a]">
          <CowboyHatIcon className="w-9 h-6" />
        </div>
        <h3 className="font-western-display text-lg font-bold text-[#24160b] dark:text-[#f5ead6]">
          No wallpapers found on this trail
        </h3>
        <p className="text-xs sm:text-sm text-[#5e432c] dark:text-[#b59d7d] max-w-sm leading-relaxed">
          Try another genre or reset your filters to explore the full 4K wallpaper archive.
        </p>
        <button
          type="button"
          onClick={onResetSearch}
          className="px-5 py-2.5 rounded-lg bg-[#8f341b] hover:bg-[#772914] dark:bg-[#d49a3a] dark:hover:bg-[#e3ab4c] text-[#fffaf0] dark:text-[#140e09] text-xs font-semibold transition-colors cursor-pointer"
        >
          Reset Filters
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 w-full">
      <div className="flex flex-row gap-4 w-full items-start">
        {columns.map((colWallpapers, colIndex) => (
          <div key={colIndex} className="flex-1 flex flex-col gap-4 min-w-0">
            {colWallpapers.map((wallpaper) => (
              <WallpaperCard
                key={wallpaper.id}
                wallpaper={wallpaper}
                isFavorite={favorites.includes(wallpaper.id)}
                onSelect={onSelect}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </div>
        ))}
      </div>

      {/* Infinite Scroll Trigger Sentinel */}
      <div
        ref={sentinelRef}
        id="infinite-scroll-sentinel"
        className="w-full py-8 flex flex-col items-center justify-center gap-3 min-h-[84px]"
      >
        {isLoadingMore ? (
          <div className="flex items-center gap-2.5 text-xs font-medium text-[#24160b] dark:text-[#f5ead6] bg-[#f8efe0] dark:bg-[#1d150e] px-5 py-2.5 rounded-xl border border-[#c9b086] dark:border-[#38281a]">
            <Loader2 className="w-4 h-4 animate-spin text-[#8f341b] dark:text-[#d49a3a]" />
            <span>Loading more 4K wallpapers...</span>
          </div>
        ) : hasMore ? (
          <button
            type="button"
            onClick={triggerLoadMore}
            className="group flex items-center gap-2 text-xs font-semibold text-[#24160b] dark:text-[#f5ead6] bg-[#f8efe0] hover:bg-[#eddcc0] dark:bg-[#1d150e] dark:hover:bg-[#2a1e14] px-6 py-2.5 rounded-xl border border-[#c9b086] dark:border-[#38281a] transition-colors cursor-pointer active:scale-95"
          >
            <span>Load more wallpapers</span>
            <ArrowDown className="w-3.5 h-3.5 text-[#8f341b] dark:text-[#d49a3a] group-hover:translate-y-0.5 transition-transform" />
          </button>
        ) : (
          <div className="text-xs text-[#5e432c] dark:text-[#b59d7d] py-3 font-western-mono">
            All {wallpapers.length.toLocaleString()} wallpapers loaded
          </div>
        )}
      </div>
    </div>
  );
};

export default MasonryGrid;
