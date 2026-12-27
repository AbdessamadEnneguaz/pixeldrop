import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { WallpaperCard } from './WallpaperCard';
import { Wallpaper } from '../types';
import { Loader2, ArrowDown, ArrowUp, Search } from 'lucide-react';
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

function getColumnCount(): number {
  if (typeof window === 'undefined') return 5;
  const w = window.innerWidth;
  if (w < 640) return 2; // Mobile: 2 columns
  if (w < 860) return 3; // Tablet small: 3 columns
  if (w < 1120) return 4; // Tablet large: 4 columns
  if (w < 1400) return 5; // Desktop: 5 columns
  return 6; // Wide desktop: 6 columns
}

const SKELETON_PATTERNS = [
  'aspect-[9/16]',
  'aspect-[3/4]',
  'aspect-[16/9]',
  'aspect-[2/3]',
  'aspect-[4/3]',
  'aspect-[1/1]',
  'aspect-[9/15]',
  'aspect-[3/2]',
];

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
  const { lang } = useLanguage();
  const isAr = lang === 'ar';
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const loadingLockRef = useRef(false);
  const [showBackToTop, setShowBackToTop] = useState(false);

  const [columnCount, setColumnCount] = useState<number>(getColumnCount);
  const favoritesSet = useMemo(() => new Set(favorites), [favorites]);

  const placementCacheRef = useRef<PlacementCache>({
    columnCount,
    ids: [],
    colAssignments: [],
    colHeights: new Array<number>(columnCount).fill(0),
  });

  useEffect(() => {
    const handleResize = () => {
      const count = getColumnCount();
      setColumnCount((prev) => (prev !== count ? count : prev));
    };

    window.addEventListener('resize', handleResize, { passive: true });
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Prefix-stable shortest-column greedy masonry preserving exact natural aspect ratios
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

    for (let i = 0; i < startIndex; i++) {
      const colIdx = colAssignments[i] ?? (i % columnCount);
      cols[colIdx].push({ wallpaper: wallpapers[i], globalIndex: i });
    }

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
          ? Math.min(2.2, Math.max(0.42, wp.height / wp.width))
          : 1.3;

      cols[shortestCol].push({ wallpaper: wp, globalIndex: i });
      colHeights[shortestCol] += ratio + 0.05;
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

  useEffect(() => {
    const sentinel = sentinelRef.current;
    let observer: IntersectionObserver | null = null;
    if (sentinel && hasMore) {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting && !loadingLockRef.current) {
            triggerLoadMore();
          }
        },
        { root: null, rootMargin: '1100px 0px', threshold: 0 }
      );
      observer.observe(sentinel);
    }

    let rafPending = false;
    const handleScroll = () => {
      if (rafPending) return;
      rafPending = true;
      window.requestAnimationFrame(() => {
        rafPending = false;
        const shouldShow = window.scrollY > 520;
        setShowBackToTop((prev) => (prev !== shouldShow ? shouldShow : prev));
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', handleScroll);
    };
  }, [hasMore, triggerLoadMore]);

  useEffect(() => {
    if (!isLoadingMore && hasMore && sentinelRef.current) {
      const rect = sentinelRef.current.getBoundingClientRect();
      if (rect.top <= window.innerHeight + 800 && !loadingLockRef.current) {
        triggerLoadMore();
      }
    }
  }, [isLoadingMore, hasMore, wallpapers.length, triggerLoadMore]);

  // Masonry-brick skeleton loader on initial fetch
  if (wallpapers.length === 0 && isLoadingMore) {
    const skeletonCols = Array.from({ length: columnCount }, (_, cIdx) => cIdx);
    const bricksPerCol = 3;
    return (
      <div
        className="w-full flex flex-row gap-2.5 sm:gap-3 items-start"
        aria-busy="true"
        aria-label={isAr ? 'جاري تحميل الخلفيات' : 'Loading wallpapers'}
      >
        {skeletonCols.map((colIdx) => (
          <div key={colIdx} className="flex-1 flex flex-col gap-2.5 sm:gap-3 min-w-0">
            {Array.from({ length: bricksPerCol }).map((_, brickIdx) => {
              const ratioClass =
                strictOrientation === 'portrait'
                  ? brickIdx % 2 === 0
                    ? 'aspect-[9/16]'
                    : 'aspect-[3/4]'
                  : strictOrientation === 'landscape'
                  ? brickIdx % 2 === 0
                    ? 'aspect-[16/9]'
                    : 'aspect-[16/10]'
                  : SKELETON_PATTERNS[(colIdx * 3 + brickIdx * 2) % SKELETON_PATTERNS.length];
              return (
                <div
                  key={brickIdx}
                  className={`w-full ${ratioClass} rounded-2xl bg-[#e9e9ef] dark:bg-[#18181f] border border-[#e4e4e7] dark:border-[#202028]`}
                />
              );
            })}
          </div>
        ))}
      </div>
    );
  }

  if (wallpapers.length === 0 && !isLoadingMore) {
    return (
      <div className="w-full py-20 px-4 text-center rounded-2xl border border-[#e4e4e7] dark:border-[#22222a] bg-white dark:bg-[#121216] flex flex-col items-center justify-center gap-3">
        <div className="w-12 h-12 rounded-full bg-[#f1f1f4] dark:bg-[#1c1c23] flex items-center justify-center text-[#62626d] dark:text-[#a1a1aa]">
          <Search className="w-5 h-5" />
        </div>
        <h3 className="text-base font-semibold text-[#111115] dark:text-[#f4f4f6]">
          {isAr ? 'لم يتم العثور على خلفيات' : 'No wallpapers found'}
        </h3>
        <p className="text-xs sm:text-sm text-[#62626d] dark:text-[#a1a1aa] max-w-sm">
          {isAr
            ? 'جرّب تصنيفاً آخر أو عد إلى الأكثر رواجاً.'
            : 'Try another search query or switch back to Trending.'}
        </p>
        <button
          type="button"
          onClick={onResetSearch}
          className="mt-1 px-5 py-2 rounded-full bg-[#111115] hover:bg-[#27272a] dark:bg-[#f4f4f6] dark:hover:bg-white text-white dark:text-[#0b0b0d] text-xs font-semibold cursor-pointer transition-colors"
        >
          {isAr ? 'عرض الأكثر رواجاً' : 'Explore Trending'}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5 w-full relative">
      <div className="flex flex-row gap-2.5 sm:gap-3 w-full items-start">
        {columns.map((colItems, colIndex) => (
          <div key={colIndex} className="flex-1 flex flex-col gap-2.5 sm:gap-3 min-w-0">
            {colItems.map(({ wallpaper, globalIndex }) => (
              <WallpaperCard
                key={wallpaper.id}
                wallpaper={wallpaper}
                priority={globalIndex < 6}
                eagerLoad={globalIndex < 12}
                strictOrientation={strictOrientation}
                isFavorite={favoritesSet.has(wallpaper.id)}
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
        className="w-full py-8 flex flex-col items-center justify-center gap-3 min-h-[76px]"
      >
        {isLoadingMore ? (
          <div className="flex items-center gap-2 text-xs font-medium text-[#27272a] dark:text-[#d4d4d8] bg-white dark:bg-[#16161b] px-5 py-2.5 rounded-full border border-[#e4e4e7] dark:border-[#26262f]">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#e11d48]" />
            <span>{isAr ? 'جاري تحميل المزيد...' : 'Loading more wallpapers...'}</span>
          </div>
        ) : hasMore ? (
          <button
            type="button"
            onClick={triggerLoadMore}
            className="group flex items-center gap-2 text-xs font-semibold text-[#111115] dark:text-[#f4f4f6] bg-white hover:bg-[#f1f1f4] dark:bg-[#16161b] dark:hover:bg-[#23232c] px-6 py-2.5 rounded-full border border-[#e4e4e7] dark:border-[#2a2a33] cursor-pointer transition-colors whitespace-nowrap"
          >
            <span>{isAr ? 'تحميل المزيد' : 'Load more'}</span>
            <ArrowDown className="w-3.5 h-3.5 text-[#62626d] dark:text-[#a1a1aa] group-hover:translate-y-0.5 transition-transform" />
          </button>
        ) : (
          <p className="text-xs text-[#62626d] dark:text-[#71717a] tabular-nums">
            {isAr
              ? `تم عرض ${wallpapers.length.toLocaleString()} خلفية`
              : `Showing all ${wallpapers.length.toLocaleString()} wallpapers`}
          </p>
        )}
      </div>

      {/* Minimal Back-to-Top Button */}
      {showBackToTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label={isAr ? 'العودة إلى الأعلى' : 'Back to top'}
          title={isAr ? 'العودة إلى الأعلى' : 'Back to top'}
          className="fixed safe-bottom-float end-4 z-30 h-10 px-3.5 rounded-full bg-white hover:bg-[#f1f1f4] dark:bg-[#16161b] dark:hover:bg-[#24242e] text-[#111115] dark:text-[#f4f4f6] border border-[#e4e4e7] dark:border-[#2f2f38] shadow-lg flex items-center gap-1.5 text-xs font-medium cursor-pointer transition-colors"
        >
          <ArrowUp className="w-3.5 h-3.5" />
          <span>{isAr ? 'أعلى' : 'Top'}</span>
        </button>
      )}
    </div>
  );
};

export default MasonryGrid;
