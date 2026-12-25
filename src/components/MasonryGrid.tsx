import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { WallpaperCard } from './WallpaperCard';
import { Wallpaper } from '../types';
import { Loader2, ArrowDown, ArrowUp } from 'lucide-react';
import { CowboyHatIcon } from './WesternMotifs';
import { useLanguage } from '../context/LanguageContext';

interface MasonryGridProps {
  wallpapers: Wallpaper[];
  favorites: string[];
  isLoadingMore: boolean;
  hasMore: boolean;
  onSelect: (wallpaper: Wallpaper, initialPreviewMode?: 'raw' | 'phone' | 'desktop') => void;
  onToggleFavorite: (id: string, e: React.MouseEvent) => void;
  onResetSearch: () => void;
  onOpenPrivacyModal?: () => void;
  onLoadMore: () => void;
  onImageDead?: (id: string) => void;
  strictOrientation?: 'landscape' | 'portrait' | 'all';
  onOrientationMismatch?: (id: string) => void;
}

interface PlacementCache {
  columnCount: number;
  ids: string[];
  colAssignments: number[];
  colHeights: number[];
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
  onImageDead,
  strictOrientation = 'all',
  onOrientationMismatch,
}) => {
  const { t } = useLanguage();
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const loadingLockRef = useRef(false);
  const [showBackToTop, setShowBackToTop] = useState(false);

  const placementCacheRef = useRef<PlacementCache>({
    columnCount: 4,
    ids: [],
    colAssignments: [],
    colHeights: [0, 0, 0, 0],
  });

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

  // Prefix-Stable Shortest-Column Greedy Masonry:
  // Keeps all already-displayed top items pinned in place while balancing column heights
  // on newly appended items so columns never finish unevenly or leave empty bottom gaps.
  const columns = useMemo(() => {
    const cols: { wallpaper: Wallpaper; globalIndex: number }[][] = Array.from(
      { length: columnCount },
      () => []
    );

    const cache = placementCacheRef.current;
    let isPrefixAppend =
      cache.columnCount === columnCount && wallpapers.length >= cache.ids.length;

    if (isPrefixAppend) {
      for (let i = 0; i < cache.ids.length; i++) {
        if (wallpapers[i]?.id !== cache.ids[i]) {
          isPrefixAppend = false;
          break;
        }
      }
    }

    const startIndex = isPrefixAppend ? cache.ids.length : 0;
    const colHeights = isPrefixAppend
      ? [...cache.colHeights]
      : new Array<number>(columnCount).fill(0);
    const colAssignments = isPrefixAppend ? [...cache.colAssignments] : [];
    const nextIds = isPrefixAppend ? [...cache.ids] : [];

    // Reconstruct already-pinned items first
    for (let i = 0; i < startIndex; i++) {
      const colIdx = colAssignments[i] ?? (i % columnCount);
      cols[colIdx].push({ wallpaper: wallpapers[i], globalIndex: i });
    }

    // Place newly appended (or full reset) items into the shortest column
    for (let i = startIndex; i < wallpapers.length; i++) {
      const wp = wallpapers[i];
      let shortestCol = 0;
      for (let c = 1; c < columnCount; c++) {
        if (colHeights[c] < colHeights[shortestCol]) {
          shortestCol = c;
        }
      }

      const ratio =
        wp.width && wp.height
          ? Math.min(2.2, Math.max(0.45, wp.height / wp.width))
          : 0.75;

      cols[shortestCol].push({ wallpaper: wp, globalIndex: i });
      colHeights[shortestCol] += ratio + 0.06;
      colAssignments.push(shortestCol);
      nextIds.push(wp.id);
    }

    placementCacheRef.current = {
      columnCount,
      ids: nextIds,
      colAssignments,
      colHeights,
    };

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

  // Dual Infinite Scroll: IntersectionObserver + Window Scroll Fallback + Back-to-Top toggle
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    let observer: IntersectionObserver | null = null;
    if (hasMore) {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries[0].isIntersecting && !loadingLockRef.current) {
            triggerLoadMore();
          }
        },
        {
          root: null,
          rootMargin: '900px 0px',
          threshold: 0,
        }
      );
      observer.observe(sentinel);
    }

    const handleScrollCheck = () => {
      setShowBackToTop(window.scrollY > 520);
      if (hasMore && !loadingLockRef.current && sentinelRef.current) {
        const rect = sentinelRef.current.getBoundingClientRect();
        if (rect.top <= window.innerHeight + 800) {
          triggerLoadMore();
        }
      }
    };

    window.addEventListener('scroll', handleScrollCheck, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', handleScrollCheck);
    };
  }, [hasMore, triggerLoadMore]);

  // Re-check sentinel visibility right after a batch finishes loading (prevents stalled tall screens)
  useEffect(() => {
    if (!isLoadingMore && hasMore && sentinelRef.current) {
      const rect = sentinelRef.current.getBoundingClientRect();
      if (rect.top <= window.innerHeight + 750 && !loadingLockRef.current) {
        triggerLoadMore();
      }
    }
  }, [isLoadingMore, hasMore, wallpapers.length, triggerLoadMore]);

  if (wallpapers.length === 0 && isLoadingMore) {
    const skeletonHeights = strictOrientation === 'portrait'
      ? ['aspect-[9/16]', 'aspect-[2/3]', 'aspect-[3/4]', 'aspect-[9/16]']
      : ['aspect-[16/9]', 'aspect-[4/3]', 'aspect-[3/2]', 'aspect-[16/10]'];
    return (
      <div className="w-full grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4" aria-busy="true" aria-label="Loading wallpapers">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div
            key={idx}
            className={`${skeletonHeights[idx % skeletonHeights.length]} rounded-xl border-2 border-[#c9b086]/60 dark:border-[#3c2b1c] bg-gradient-to-br from-[#e8d5b3] via-[#dec69b] to-[#d2b584] dark:from-[#261b12] dark:via-[#1e150e] dark:to-[#140e09] animate-pulse`}
          />
        ))}
      </div>
    );
  }

  if (wallpapers.length === 0 && !isLoadingMore) {
    return (
      <div className="w-full py-16 px-4 text-center rounded-2xl border-2 border-[#c9b086] dark:border-[#3c2b1c] bg-[#f8efe0]/95 dark:bg-[#1d150e]/95 flex flex-col items-center justify-center space-y-4">
        <div className="w-14 h-14 rounded-xl bg-[#e8d6b6] dark:bg-[#2a1e14] border-2 border-[#c9b086] dark:border-[#3c2b1c] flex items-center justify-center text-[#8f341b] dark:text-[#d49a3a]">
          <CowboyHatIcon className="w-9 h-6" />
        </div>
        <h3 className="font-western-display text-lg font-bold text-[#24160b] dark:text-[#f5ead6]">
          {t.grid.emptyTitle}
        </h3>
        <p className="text-xs sm:text-sm text-[#5e432c] dark:text-[#b59d7d] max-w-sm leading-relaxed">
          {t.grid.emptyDesc}
        </p>
        <button
          type="button"
          onClick={onResetSearch}
          className="western-btn-frame px-5 py-2.5 rounded-lg bg-[#8f341b] hover:bg-[#772914] dark:bg-[#d49a3a] dark:hover:bg-[#e3ab4c] text-[#fffaf0] dark:text-[#140e09] border-2 border-[#6e2410] dark:border-[#f3d8a8]/60 text-xs font-semibold cursor-pointer shadow-sm"
        >
          {t.grid.resetFilters}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 w-full relative">
      <div className="flex flex-row gap-4 w-full items-start">
        {columns.map((colItems, colIndex) => (
          <div key={colIndex} className="flex-1 flex flex-col gap-4 min-w-0">
            {colItems.map(({ wallpaper, globalIndex }) => (
              <WallpaperCard
                key={wallpaper.id}
                wallpaper={wallpaper}
                priority={globalIndex < 16}
                strictOrientation={strictOrientation}
                isFavorite={favorites.includes(wallpaper.id)}
                onSelect={onSelect}
                onToggleFavorite={onToggleFavorite}
                onImageDead={onImageDead}
                onOrientationMismatch={onOrientationMismatch}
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
          <div className="flex items-center gap-2.5 text-xs font-medium text-[#24160b] dark:text-[#f5ead6] bg-[#f8efe0] dark:bg-[#1d150e] px-5 py-2.5 rounded-xl border-2 border-[#c9b086] dark:border-[#3c2b1c] shadow-sm">
            <Loader2 className="w-4 h-4 animate-spin text-[#8f341b] dark:text-[#d49a3a]" />
            <span>{t.grid.loadingMore}</span>
          </div>
        ) : hasMore ? (
          <button
            type="button"
            onClick={triggerLoadMore}
            className="western-btn-frame group flex items-center gap-2 text-xs font-semibold text-[#24160b] dark:text-[#f5ead6] bg-[#f8efe0] hover:bg-[#eddcc0] dark:bg-[#1d150e] dark:hover:bg-[#2a1e14] px-6 py-2.5 rounded-xl border-2 border-[#c9b086] hover:border-[#8f341b] dark:border-[#3c2b1c] dark:hover:border-[#d49a3a] cursor-pointer shadow-sm whitespace-nowrap"
          >
            <span>{t.grid.loadMore}</span>
            <ArrowDown className="w-3.5 h-3.5 text-[#8f341b] dark:text-[#d49a3a] group-hover:translate-y-0.5 transition-transform" />
          </button>
        ) : (
          <div className="text-xs text-[#5e432c] dark:text-[#b59d7d] py-3 font-western-mono">
            {t.grid.allLoaded(wallpapers.length)}
          </div>
        )}
      </div>

      {/* Tactile Framed Back-to-Top Floating Action */}
      {showBackToTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label={t.grid.backToTopAria}
          title={t.grid.backToTopAria}
          className="western-btn-frame fixed safe-bottom-float end-4 sm:end-5 z-30 px-3.5 py-2.5 rounded-xl bg-[#f8efe0]/95 hover:bg-[#fffaf0] dark:bg-[#1d150e]/95 dark:hover:bg-[#2a1e14] text-[#24160b] dark:text-[#f5ead6] border-2 border-[#8f341b] dark:border-[#d49a3a] shadow-lg flex items-center gap-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          <ArrowUp className="w-3.5 h-3.5 text-[#8f341b] dark:text-[#d49a3a]" />
          <span>{t.grid.top}</span>
        </button>
      )}
    </div>
  );
};

export default MasonryGrid;
