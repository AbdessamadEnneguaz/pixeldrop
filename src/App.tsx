import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Wallpaper,
  WallpaperCategory,
  WallpaperOrientation,
  DeviceMode,
} from './types';
import { matchesStrictOrientation } from './utils/qualityFilter';
import { getCollectionByPath } from './data/collections';
import { fetchAggregatedWallpapers } from './services/multiApiAggregator';
import { useDebounce } from './hooks/useDebounce';
import {
  CURATED_CHIPS,
  CuratedChip,
  TRENDING_CURATED_QUERIES,
  interleaveAndDedupeWallpapers,
} from './utils/pinterestFeed';
import { Navbar } from './components/Navbar';
import { CategoryPills } from './components/CategoryPills';
import { MasonryGrid } from './components/MasonryGrid';
import { WallpaperModal } from './components/WallpaperModal';
import { Footer } from './components/Footer';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { PrivacyAdSenseModal } from './components/PrivacyAdSenseModal';
import { ApkDownloadModal } from './components/ApkDownloadModal';
import { AppUpdateModal } from './components/AppUpdateModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PackPage } from './components/PackPage';
import { Heart, Search, X } from 'lucide-react';
import { useLanguage } from './context/LanguageContext';

const FAVORITES_STORAGE_KEY = 'pixeldrop_favorites_v3';

function readInitialUrlParam(key: string): string {
  try {
    if (typeof window === 'undefined') return '';
    return (new URLSearchParams(window.location.search).get(key) || '').trim();
  } catch {
    return '';
  }
}

function isPackRoute(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.pathname.replace(/\/+$/, '') === '/pack';
}

export default function App() {
  const { lang } = useLanguage();
  const isAr = lang === 'ar';
  const [isPackPage, setIsPackPage] = useState<boolean>(isPackRoute);

  const [activeTab, setActiveTab] = useState<'wallpapers' | 'favorites'>(() => {
    const t = readInitialUrlParam('tab');
    if (t === 'favorites' || (typeof window !== 'undefined' && window.location.hash === '#favorites')) {
      return 'favorites';
    }
    return 'wallpapers';
  });

  const [activeChipId, setActiveChipId] = useState<string>(() => {
    const cat = readInitialUrlParam('category').toLowerCase();
    const matched = CURATED_CHIPS.find((c) => c.id === cat || c.category === cat);
    return matched ? matched.id : 'trending';
  });

  const [selectedCategory, setSelectedCategory] = useState<WallpaperCategory>(() => {
    if (typeof window !== 'undefined') {
      const col = getCollectionByPath(window.location.pathname);
      if (col) return col.category;
    }
    const cat = readInitialUrlParam('category').toLowerCase();
    const matched = CURATED_CHIPS.find((c) => c.id === cat || c.category === cat);
    return matched ? matched.category : 'trending';
  });

  const [deviceMode, setDeviceMode] = useState<DeviceMode>(() => {
    const ori = readInitialUrlParam('orientation').toLowerCase();
    if (ori === 'portrait') return 'phone';
    if (ori === 'landscape') return 'desktop';
    return 'all';
  });

  const orientation: WallpaperOrientation = useMemo(() => {
    if (deviceMode === 'phone') return 'portrait';
    if (deviceMode === 'desktop') return 'landscape';
    return 'all';
  }, [deviceMode]);

  const [searchQuery, setSearchQuery] = useState(() => {
    const q = readInitialUrlParam('query');
    if (q) return q;
    if (typeof window !== 'undefined') {
      const col = getCollectionByPath(window.location.pathname);
      if (col) return col.query;
    }
    return '';
  });

  // Instant search with light 280ms debounce while typing (and immediate on Enter)
  const [immediateQuery, setImmediateQuery] = useState<string | null>(null);
  const debouncedRaw = useDebounce(searchQuery, 280);
  const effectiveSearchQuery = useMemo(() => {
    const raw = (immediateQuery !== null ? immediateQuery : debouncedRaw).trim();
    if (raw.length === 1) return '';
    return raw;
  }, [immediateQuery, debouncedRaw]);

  const activeChip = useMemo(
    () => CURATED_CHIPS.find((c) => c.id === activeChipId) || CURATED_CHIPS[0],
    [activeChipId]
  );

  // Masonry Feed State
  const [wallpapers, setWallpapers] = useState<Wallpaper[]>([]);
  const [deadImageIds, setDeadImageIds] = useState<Set<string>>(() => new Set());
  const [mismatchedOrientationIds, setMismatchedOrientationIds] = useState<Set<string>>(() => new Set());
  const [page, setPage] = useState(1);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const isFetchingRef = useRef(false);
  const activeRequestIdRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const pendingBufferRef = useRef<Wallpaper[]>([]);
  const remoteHasMoreRef = useRef(true);
  const prefetchingPageRef = useRef<number | null>(null);
  const INITIAL_VISIBLE_BATCH = 36;
  const SCROLL_REVEAL_BATCH = 48;

  // Dual Light / Dark theme state (defaults to dark, persisted in localStorage)
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      return localStorage.getItem('pixeldrop_theme') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  // Modals state
  const [selectedWallpaper, setSelectedWallpaper] = useState<Wallpaper | null>(null);
  const [modalPreviewMode, setModalPreviewMode] = useState<'raw' | 'phone' | 'desktop'>('raw');
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState(false);
  const [legalModalTab, setLegalModalTab] = useState<'privacy' | 'terms' | 'dmca' | 'contact'>('terms');
  const [isApkModalOpen, setIsApkModalOpen] = useState(false);

  // Favorites with localStorage persistence
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(FAVORITES_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Sync theme class on <html>, meta theme-color, and localStorage
  useEffect(() => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', isDark ? '#0b0b0d' : '#fafafa');
    try {
      localStorage.setItem('pixeldrop_theme', theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  // Deep-linked wallpaper modal support (?wallpaper=ID)
  useEffect(() => {
    try {
      const wallpaperId = new URLSearchParams(window.location.search).get('wallpaper');
      if (wallpaperId && wallpapers.length > 0) {
        const found = wallpapers.find((w) => w.id === wallpaperId);
        if (found) setSelectedWallpaper(found);
      }
    } catch {
      // Ignore URL parsing errors
    }
  }, [wallpapers]);

  // Browser back/forward navigation between / and /pack
  useEffect(() => {
    const onPopState = () => {
      if (isPackRoute()) {
        setIsPackPage(true);
        return;
      }
      setIsPackPage(false);
      const col = getCollectionByPath(window.location.pathname);
      if (col) {
        setSelectedCategory(col.category);
        setSearchQuery(col.query);
        setImmediateQuery(col.query);
        setActiveTab('wallpapers');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateToPack = useCallback(() => {
    setIsPackPage(true);
    try {
      window.history.pushState(null, '', '/pack');
    } catch {
      // Ignore history errors
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const navigateHomeFromPack = useCallback(() => {
    setIsPackPage(false);
    setActiveTab('wallpapers');
    try {
      window.history.pushState(null, '', '/');
    } catch {
      // Ignore history errors
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  // Sync dynamic document title & query URL
  useEffect(() => {
    if (isPackPage || typeof document === 'undefined' || typeof window === 'undefined') return;
    const label = effectiveSearchQuery
      ? effectiveSearchQuery
      : activeChip.label;
    document.title =
      activeChip.id === 'trending' && !effectiveSearchQuery
        ? 'PixelDrop – 4K & Ultra HD Wallpapers'
        : `${label} Wallpapers – PixelDrop`;

    const params = new URLSearchParams();
    if (activeChip.id !== 'trending' && !effectiveSearchQuery) {
      params.set('category', activeChip.id);
    }
    if (orientation !== 'all') params.set('orientation', orientation);
    if (effectiveSearchQuery) params.set('query', effectiveSearchQuery);
    const qs = params.toString();
    try {
      window.history.replaceState(null, '', qs ? `/?${qs}` : '/');
    } catch {
      // Ignore history errors
    }
  }, [isPackPage, activeChip, effectiveSearchQuery, orientation]);

  // Helper to fetch either the curated multi-query Trending mix OR a single category/search query
  const fetchFeedBatch = useCallback(
    async (
      targetPage: number,
      signal: AbortSignal
    ): Promise<{ wallpapers: Wallpaper[]; hasMore: boolean }> => {
      const oriParam = orientation !== 'all' ? orientation : undefined;

      // Curated Default Trending Feed: pull 4 high-appeal queries in parallel & interleave cleanly
      if (!effectiveSearchQuery && activeChip.id === 'trending') {
        const results = await Promise.allSettled(
          TRENDING_CURATED_QUERIES.map((q) =>
            fetchAggregatedWallpapers(
              targetPage,
              12,
              'all',
              q,
              undefined,
              undefined,
              oriParam,
              'all',
              signal
            )
          )
        );

        const batches: Wallpaper[][] = [];
        let anyMore = false;
        for (const r of results) {
          if (r.status === 'fulfilled') {
            batches.push(r.value.wallpapers || []);
            if (r.value.hasMore) anyMore = true;
          }
        }
        const merged = interleaveAndDedupeWallpapers(batches);
        return {
          wallpapers: merged,
          hasMore: anyMore && merged.length >= 6 && targetPage < 20,
        };
      }

      // Active Search or Curated Category Chip
      const queryToRun = effectiveSearchQuery || activeChip.query;
      const catToRun: WallpaperCategory = effectiveSearchQuery ? 'all' : selectedCategory;
      const res = await fetchAggregatedWallpapers(
        targetPage,
        36,
        catToRun,
        queryToRun,
        undefined,
        undefined,
        oriParam,
        'all',
        signal
      );
      return {
        wallpapers: res.wallpapers || [],
        hasMore: res.hasMore,
      };
    },
    [effectiveSearchQuery, activeChip, selectedCategory, orientation]
  );

  // Load initial feed whenever chip, search, or orientation changes
  const loadInitialWallpapers = useCallback(async () => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const reqId = ++activeRequestIdRef.current;

    isFetchingRef.current = true;
    setIsLoadingMore(true);
    setWallpapers([]);
    setDeadImageIds(new Set());
    setMismatchedOrientationIds(new Set());
    pendingBufferRef.current = [];
    remoteHasMoreRef.current = true;
    prefetchingPageRef.current = null;
    setPage(1);

    try {
      const res = await fetchFeedBatch(1, controller.signal);
      if (reqId !== activeRequestIdRef.current || controller.signal.aborted) return;
      remoteHasMoreRef.current = res.hasMore;
      const initialSlice = res.wallpapers.slice(0, INITIAL_VISIBLE_BATCH);
      pendingBufferRef.current = res.wallpapers.slice(INITIAL_VISIBLE_BATCH);
      setWallpapers(initialSlice);
      setHasMore(pendingBufferRef.current.length > 0 || res.hasMore);

      // Silently prefetch page 2 right after initial paint so Load More feels instantaneous (0ms)
      if (res.hasMore && pendingBufferRef.current.length < SCROLL_REVEAL_BATCH + 12) {
        const targetNextPage = 2;
        prefetchingPageRef.current = targetNextPage;
        window.setTimeout(() => {
          if (reqId !== activeRequestIdRef.current || controller.signal.aborted) return;
          fetchFeedBatch(targetNextPage, controller.signal)
            .then((nextRes) => {
              if (reqId !== activeRequestIdRef.current || controller.signal.aborted) return;
              if (nextRes.wallpapers.length > 0) {
                const seenBuf = new Set(pendingBufferRef.current.map((w) => w.id));
                const extras = nextRes.wallpapers.filter((w) => !seenBuf.has(w.id));
                pendingBufferRef.current = [...pendingBufferRef.current, ...extras];
                remoteHasMoreRef.current = nextRes.hasMore;
                setPage((p) => (p < targetNextPage ? targetNextPage : p));
                setHasMore(pendingBufferRef.current.length > 0 || nextRes.hasMore);
              }
            })
            .catch(() => {})
            .finally(() => {
              if (prefetchingPageRef.current === targetNextPage) {
                prefetchingPageRef.current = null;
              }
            });
        }, 900);
      }
    } catch (err: any) {
      if (err?.name === 'AbortError' || controller.signal.aborted || reqId !== activeRequestIdRef.current) {
        return;
      }
      console.warn('Initial feed fetch fell back:', err);
    } finally {
      if (reqId === activeRequestIdRef.current) {
        isFetchingRef.current = false;
        setIsLoadingMore(false);
      }
    }
  }, [fetchFeedBatch]);

  useEffect(() => {
    if (isPackPage) return;
    loadInitialWallpapers();
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [isPackPage, loadInitialWallpapers]);

  // Infinite scroll / Load More (drains local buffer in 0ms and keeps next page prefetched)
  const handleLoadMore = useCallback(async () => {
    if (isFetchingRef.current || !hasMore) return;

    const reqId = activeRequestIdRef.current;
    const controller = abortControllerRef.current;

    if (pendingBufferRef.current.length > 0) {
      const nextSlice = pendingBufferRef.current.splice(0, SCROLL_REVEAL_BATCH);
      setWallpapers((prev) => {
        const seen = new Set(prev.map((w) => w.id));
        const uniqueNext = nextSlice.filter((w) => !seen.has(w.id));
        return [...prev, ...uniqueNext];
      });
      setHasMore(pendingBufferRef.current.length > 0 || remoteHasMoreRef.current);

      // Background-refill buffer whenever it runs low
      if (
        controller &&
        remoteHasMoreRef.current &&
        pendingBufferRef.current.length < SCROLL_REVEAL_BATCH &&
        prefetchingPageRef.current === null
      ) {
        const refillPage = page + 1;
        prefetchingPageRef.current = refillPage;
        fetchFeedBatch(refillPage, controller.signal)
          .then((nextRes) => {
            if (reqId !== activeRequestIdRef.current || controller.signal.aborted) return;
            remoteHasMoreRef.current = nextRes.hasMore;
            if (nextRes.wallpapers.length > 0) {
              const seenBuf = new Set(pendingBufferRef.current.map((w) => w.id));
              const extras = nextRes.wallpapers.filter((w) => !seenBuf.has(w.id));
              pendingBufferRef.current = [...pendingBufferRef.current, ...extras];
              setPage((p) => (p < refillPage ? refillPage : p));
              setHasMore(pendingBufferRef.current.length > 0 || nextRes.hasMore);
            }
          })
          .catch(() => {})
          .finally(() => {
            if (prefetchingPageRef.current === refillPage) {
              prefetchingPageRef.current = null;
            }
          });
      }
      return;
    }

    if (!remoteHasMoreRef.current) {
      setHasMore(false);
      return;
    }

    if (!controller) return;

    isFetchingRef.current = true;
    setIsLoadingMore(true);
    const nextPage = page + 1;

    try {
      const res = await fetchFeedBatch(nextPage, controller.signal);
      if (reqId !== activeRequestIdRef.current || controller.signal.aborted) return;
      remoteHasMoreRef.current = res.hasMore;
      if (res.wallpapers.length > 0) {
        const immediate = res.wallpapers.slice(0, SCROLL_REVEAL_BATCH);
        const buffered = res.wallpapers.slice(SCROLL_REVEAL_BATCH);
        pendingBufferRef.current = buffered;
        setWallpapers((prev) => {
          const seen = new Set(prev.map((w) => w.id));
          const uniqueNext = immediate.filter((w) => !seen.has(w.id));
          return [...prev, ...uniqueNext];
        });
        setPage(nextPage);
        setHasMore(buffered.length > 0 || res.hasMore);
      } else {
        setHasMore(false);
      }
    } catch (err: any) {
      if (err?.name === 'AbortError' || controller.signal.aborted || reqId !== activeRequestIdRef.current) {
        return;
      }
      console.warn('Load more failed:', err);
    } finally {
      if (reqId === activeRequestIdRef.current) {
        isFetchingRef.current = false;
        setIsLoadingMore(false);
      }
    }
  }, [hasMore, page, fetchFeedBatch]);

  const handleSelectChip = useCallback((chip: CuratedChip) => {
    setActiveTab('wallpapers');
    setActiveChipId(chip.id);
    setSelectedCategory(chip.category);
    setSearchQuery('');
    setImmediateQuery('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleResetHome = useCallback(() => {
    setActiveTab('wallpapers');
    setActiveChipId('trending');
    setSelectedCategory('trending');
    setSearchQuery('');
    setImmediateQuery('');
    setDeviceMode('all');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const toggleFavorite = useCallback((id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavorites((prev) => {
      const updated = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage errors
      }
      return updated;
    });
  }, []);

  const handleImageDead = useCallback((id: string) => {
    setDeadImageIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const handleOrientationMismatch = useCallback((id: string) => {
    setMismatchedOrientationIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const filteredWallpapers = useMemo(() => {
    const base = activeTab === 'favorites'
      ? wallpapers.filter((w) => favorites.includes(w.id))
      : wallpapers;
    const oriFilter = orientation === 'landscape' || orientation === 'portrait' ? orientation : 'all';
    return base.filter(
      (w) =>
        !deadImageIds.has(w.id) &&
        !mismatchedOrientationIds.has(w.id) &&
        matchesStrictOrientation(w.width, w.height, oriFilter)
    );
  }, [activeTab, wallpapers, favorites, deadImageIds, mismatchedOrientationIds, orientation]);

  const handleNextWallpaper = useCallback(() => {
    if (!selectedWallpaper || filteredWallpapers.length === 0) return;
    const idx = filteredWallpapers.findIndex((w) => w.id === selectedWallpaper.id);
    const nextIdx = idx === -1 ? 0 : (idx + 1) % filteredWallpapers.length;
    setSelectedWallpaper(filteredWallpapers[nextIdx]);
  }, [selectedWallpaper, filteredWallpapers]);

  const handlePrevWallpaper = useCallback(() => {
    if (!selectedWallpaper || filteredWallpapers.length === 0) return;
    const idx = filteredWallpapers.findIndex((w) => w.id === selectedWallpaper.id);
    const prevIdx = idx === -1 ? filteredWallpapers.length - 1 : (idx - 1 + filteredWallpapers.length) % filteredWallpapers.length;
    setSelectedWallpaper(filteredWallpapers[prevIdx]);
  }, [selectedWallpaper, filteredWallpapers]);

  const handleTagClick = useCallback((tag: string) => {
    setActiveTab('wallpapers');
    setSearchQuery(tag);
    setImmediateQuery(tag);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  if (isPackPage) {
    return (
      <>
        <PackPage
          onNavigateHome={navigateHomeFromPack}
          onOpenLegal={(tab) => {
            setLegalModalTab(tab);
            setIsPrivacyModalOpen(true);
          }}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
        <PrivacyAdSenseModal
          isOpen={isPrivacyModalOpen}
          onClose={() => setIsPrivacyModalOpen(false)}
          initialTab={legalModalTab}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen min-h-dvh w-full max-w-full overflow-x-clip bg-[#fafafa] text-[#111115] dark:bg-[#0b0b0d] dark:text-[#f4f4f6] flex flex-col selection:bg-[#e11d48]/25">
      {/* Sticky Pinterest-Style Top Bar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        searchQuery={searchQuery}
        onSearchInput={(val) => {
          setImmediateQuery(null);
          setSearchQuery(val);
          setActiveTab('wallpapers');
        }}
        onSearchSubmit={(val) => {
          const trimmed = val.trim();
          setSearchQuery(trimmed);
          setImmediateQuery(trimmed);
          setActiveTab('wallpapers');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        deviceMode={deviceMode}
        onChangeDeviceMode={(mode) => {
          setDeviceMode(mode);
          setMismatchedOrientationIds(new Set());
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        favoritesCount={favorites.length}
        onResetHome={handleResetHome}
        onOpenPack={navigateToPack}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      {/* Quick Category Chips Bar right under Header */}
      {activeTab === 'wallpapers' && (
        <CategoryPills
          activeChipId={effectiveSearchQuery ? '' : activeChipId}
          onSelectChip={handleSelectChip}
          deviceMode={deviceMode}
          onChangeDeviceMode={(mode) => {
            setDeviceMode(mode);
            setMismatchedOrientationIds(new Set());
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      {/* Main Visual Masonry Feed */}
      <main className="flex-1 w-full max-w-[1800px] mx-auto px-2.5 sm:px-5 pt-1 pb-8 space-y-3">
        {/* Compact Active Search Bar Indicator */}
        {activeTab === 'wallpapers' && effectiveSearchQuery && (
          <div className="flex items-center justify-between px-3.5 py-2 rounded-full bg-white dark:bg-[#141418] border border-[#e4e4e7] dark:border-[#24242d] text-xs text-[#3f3f46] dark:text-[#d4d4d8]">
            <div className="flex items-center gap-2 min-w-0">
              <Search className="w-3.5 h-3.5 text-[#62626d] dark:text-[#a1a1aa] shrink-0" />
              <span className="truncate">
                {isAr ? 'نتائج البحث عن' : 'Results for'}{' '}
                <strong className="text-[#111115] dark:text-white font-semibold">&ldquo;{effectiveSearchQuery}&rdquo;</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setImmediateQuery('');
              }}
              className="text-[#62626d] hover:text-[#111115] dark:text-[#a1a1aa] dark:hover:text-white inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
              <span>{isAr ? 'مسح' : 'Clear'}</span>
            </button>
          </div>
        )}

        {/* Saved Favorites Header */}
        {activeTab === 'favorites' && (
          <div className="pt-3 flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#111115] dark:text-[#f4f4f6]">
              <Heart className="w-4 h-4 text-[#e11d48] fill-current" />
              <span>
                {isAr ? `الخلفيات المحفوظة (${favorites.length})` : `Saved (${favorites.length})`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('wallpapers')}
              className="text-xs font-medium text-[#62626d] hover:text-[#111115] dark:text-[#a1a1aa] dark:hover:text-white cursor-pointer"
            >
              {isAr ? '← العودة' : '← Back to feed'}
            </button>
          </div>
        )}

        <MasonryGrid
          wallpapers={filteredWallpapers}
          favorites={favorites}
          isLoadingMore={activeTab === 'wallpapers' ? isLoadingMore : false}
          hasMore={activeTab === 'wallpapers' ? hasMore : false}
          strictOrientation={orientation === 'landscape' || orientation === 'portrait' ? orientation : 'all'}
          onSelect={(wp, mode = 'raw') => {
            setModalPreviewMode(mode);
            setSelectedWallpaper(wp);
          }}
          onToggleFavorite={toggleFavorite}
          onResetSearch={handleResetHome}
          onLoadMore={handleLoadMore}
          onImageDead={handleImageDead}
          onOrientationMismatch={handleOrientationMismatch}
        />
      </main>

      <Footer
        onOpenLegal={(tab) => {
          setLegalModalTab(tab);
          setIsPrivacyModalOpen(true);
        }}
        onOpenApkModal={() => setIsApkModalOpen(true)}
        onOpenPack={navigateToPack}
      />

      <WallpaperModal
        wallpaper={selectedWallpaper}
        initialPreviewMode={modalPreviewMode}
        isFavorite={selectedWallpaper ? favorites.includes(selectedWallpaper.id) : false}
        onClose={() => setSelectedWallpaper(null)}
        onToggleFavorite={toggleFavorite}
        onTagClick={handleTagClick}
        onSelectWallpaper={(wp) => setSelectedWallpaper(wp)}
        onNextWallpaper={handleNextWallpaper}
        onPrevWallpaper={handlePrevWallpaper}
      />

      <CookieConsentBanner
        onOpenPrivacyModal={() => {
          setLegalModalTab('privacy');
          setIsPrivacyModalOpen(true);
        }}
      />

      <PrivacyAdSenseModal
        isOpen={isPrivacyModalOpen}
        onClose={() => setIsPrivacyModalOpen(false)}
        initialTab={legalModalTab}
      />

      <ApkDownloadModal
        isOpen={isApkModalOpen}
        onClose={() => setIsApkModalOpen(false)}
      />

      <AppUpdateModal />
      <OfflineIndicator />
    </div>
  );
}
