import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Wallpaper,
  WallpaperCategory,
  WallpaperOrientation,
  DetectedDeviceType,
  DeviceMode,
  PexelsColorPalette,
  PexelsResolutionRange,
} from './types';
import {
  detectDeviceType,
  getDeviceModeFromDevice,
  getDetectedScreenSize,
  downloadWallpaperPackZip,
} from './utils/downloadHelper';
import { matchesStrictOrientation } from './utils/qualityFilter';
import {
  SEO_COLLECTIONS,
  SeoCollection,
  getCollectionByPath,
} from './data/collections';
import { fetchAggregatedWallpapers } from './services/multiApiAggregator';
import { useSystemTheme } from './hooks/useSystemTheme';
import { Navbar } from './components/Navbar';
import { PixelDropHero } from './components/PixelDropHero';
import { CategoryPills } from './components/CategoryPills';
import { AdvancedSearchFilters } from './components/AdvancedSearchFilters';
import { MasonryGrid } from './components/MasonryGrid';
import { WallpaperModal } from './components/WallpaperModal';
import { Footer } from './components/Footer';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { PrivacyAdSenseModal } from './components/PrivacyAdSenseModal';
import { NextjsInstructionsModal } from './components/NextjsInstructionsModal';
import { TopAdBanner } from './components/TopAdBanner';
import { FloatingApkBadge } from './components/FloatingApkBadge';
import { ApkDownloadModal } from './components/ApkDownloadModal';
import { AppUpdateModal } from './components/AppUpdateModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PackPage } from './components/PackPage';
import { Heart, Search, X } from 'lucide-react';
import { useLanguage } from './context/LanguageContext';
import { COLLECTION_LABELS } from './i18n/translations';

const FAVORITES_STORAGE_KEY = 'pixeldrop_favorites_v3';

const VALID_CATEGORIES = new Set<string>([
  'all', 'trending', 'western', 'nature', 'amoled', 'dark', 'space',
  'minimalist', 'cars', 'anime', 'abstract', 'fantasy', 'cyberpunk', 'city', 'tech',
]);

const CATEGORY_SEO_LABELS: Record<string, string> = {
  all: '4K & Ultra HD',
  trending: 'Trending 4K',
  western: 'Wild West & Desert',
  nature: 'Nature & Landscape 4K',
  amoled: 'Dark AMOLED',
  dark: 'Dark & Moody 4K',
  space: 'Deep Space & Galaxy 4K',
  minimalist: 'Minimalist Aesthetic',
  cars: 'Supercar & Automotive 4K',
  anime: 'Anime & Scenery 4K',
  abstract: 'Abstract 3D Art 4K',
  fantasy: 'Fantasy Concept Art 4K',
  cyberpunk: 'Cyberpunk Neon 4K',
  city: 'City Skyline Night 4K',
  tech: 'Futuristic Tech 4K',
};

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
  const { lang, t } = useLanguage();
  const [isPackPage, setIsPackPage] = useState<boolean>(isPackRoute);
  const {
    resolvedTheme,
    isDark,
    toggleTheme,
  } = useSystemTheme();

  const detectedDevice = useMemo<DetectedDeviceType>(() => detectDeviceType(), []);
  const screenSize = useMemo(() => getDetectedScreenSize(), []);

  const [activeCollection, setActiveCollection] = useState<SeoCollection | null>(() => {
    if (typeof window === 'undefined') return null;
    return getCollectionByPath(window.location.pathname) || null;
  });

  const [activeTab, setActiveTab] = useState<'wallpapers' | 'favorites'>(() => {
    const t = readInitialUrlParam('tab');
    if (t === 'favorites' || (typeof window !== 'undefined' && window.location.hash === '#favorites')) {
      return 'favorites';
    }
    return 'wallpapers';
  });
  const [selectedCategory, setSelectedCategory] = useState<WallpaperCategory>(() => {
    if (typeof window !== 'undefined') {
      const col = getCollectionByPath(window.location.pathname);
      if (col) return col.category;
    }
    const cat = readInitialUrlParam('category').toLowerCase();
    return (VALID_CATEGORIES.has(cat) ? cat : 'all') as WallpaperCategory;
  });
  const [deviceMode, setDeviceMode] = useState<DeviceMode>(() => {
    if (typeof window !== 'undefined') {
      const col = getCollectionByPath(window.location.pathname);
      if (col) return col.deviceMode;
    }
    const ori = readInitialUrlParam('orientation').toLowerCase();
    if (ori === 'portrait') return 'phone';
    if (ori === 'landscape') return 'desktop';
    const devParam = readInitialUrlParam('device').toLowerCase();
    if (devParam === 'phone' || devParam === 'desktop' || devParam === 'tablet' || devParam === 'all') {
      return devParam;
    }
    // Automatically adapt wallpapers to visitor's detected device (Phone / Tablet / PC)
    return getDeviceModeFromDevice(detectDeviceType());
  });
  const orientation: WallpaperOrientation = useMemo(() => {
    if (deviceMode === 'phone') return 'portrait';
    if (deviceMode === 'desktop') return 'landscape';
    return 'all';
  }, [deviceMode]);

  const [selectedColor, setSelectedColor] = useState<PexelsColorPalette>('all');
  const [selectedResolution, setSelectedResolution] = useState<PexelsResolutionRange>('all');
  const [searchQuery, setSearchQuery] = useState(() => {
    const q = readInitialUrlParam('query');
    if (q) return q;
    if (typeof window !== 'undefined') {
      const col = getCollectionByPath(window.location.pathname);
      if (col) return col.query;
    }
    return '';
  });

  // Only runs when user submits via Enter or Search button (or clears/selects a category)
  const debouncedSearch = useMemo(() => searchQuery.trim(), [searchQuery]);

  // Infinite Scroll & Wallpapers State
  const [wallpapers, setWallpapers] = useState<Wallpaper[]>([]);
  const [deadImageIds, setDeadImageIds] = useState<Set<string>>(() => new Set());
  const [mismatchedOrientationIds, setMismatchedOrientationIds] = useState<Set<string>>(() => new Set());
  const [page, setPage] = useState(1);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [totalIndexed, setTotalIndexed] = useState(480);
  const [isPackingZip, setIsPackingZip] = useState(false);
  const [packProgress, setPackProgress] = useState<string | null>(null);
  const isFetchingRef = useRef(false);
  const activeRequestIdRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const wallpapersStartRef = useRef<HTMLDivElement | null>(null);

  const scrollToWallpapers = useCallback(() => {
    window.requestAnimationFrame(() => {
      const target = wallpapersStartRef.current;
      if (!target) return;
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, []);

  // Modals state
  const [selectedWallpaper, setSelectedWallpaper] = useState<Wallpaper | null>(null);
  const [modalPreviewMode, setModalPreviewMode] = useState<'raw' | 'phone' | 'desktop'>('raw');
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState(false);
  const [legalModalTab, setLegalModalTab] = useState<'privacy' | 'terms' | 'dmca' | 'contact'>('terms');
  const [isNextjsModalOpen, setIsNextjsModalOpen] = useState(false);
  const [isApkModalOpen, setIsApkModalOpen] = useState(false);

  // Favorites state with local storage persistence
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(FAVORITES_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Sync deep-linked wallpaper modal if ?wallpaper= is present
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

  // Listen for browser back/forward navigation between /, /pack, and /wallpapers/:slug collections
  useEffect(() => {
    const onPopState = () => {
      if (isPackRoute()) {
        setIsPackPage(true);
        return;
      }
      setIsPackPage(false);
      const col = getCollectionByPath(window.location.pathname);
      if (col) {
        setActiveCollection(col);
        setSelectedCategory(col.category);
        setDeviceMode(col.deviceMode);
        setSearchQuery(col.query);
        setActiveTab('wallpapers');
      } else {
        setActiveCollection(null);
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
      // Ignore history errors in restricted contexts
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const navigateHomeFromPack = useCallback(() => {
    setIsPackPage(false);
    setActiveCollection(null);
    setActiveTab('wallpapers');
    try {
      window.history.pushState(null, '', '/');
    } catch {
      // Ignore history errors in restricted contexts
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const navigateToCollection = useCallback((col: SeoCollection) => {
    setIsPackPage(false);
    setActiveCollection(col);
    setSelectedCategory(col.category);
    setDeviceMode(col.deviceMode);
    setSearchQuery(col.query);
    setActiveTab('wallpapers');
    setPage(1);
    setMismatchedOrientationIds(new Set());
    try {
      window.history.pushState(null, '', col.path);
    } catch {
      // Ignore history errors in restricted contexts
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Dynamic SEO title, description, canonical URL, and OpenGraph sync
  useEffect(() => {
    if (isPackPage) return;
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    const catLabel = CATEGORY_SEO_LABELS[selectedCategory] || 'Ultra HD';
    const orientLabel =
      deviceMode === 'phone'
        ? 'for iPhone & Android '
        : deviceMode === 'tablet'
        ? 'for iPad & Tablet '
        : deviceMode === 'desktop'
        ? 'for Desktop PC '
        : '';

    const pageTitle = activeCollection
      ? activeCollection.title
      : debouncedSearch
      ? `${debouncedSearch} Wallpapers – PixelDrop`
      : selectedCategory !== 'all' || deviceMode !== 'all'
      ? `${catLabel} Wallpapers ${orientLabel}– PixelDrop`.replace(/\s+/g, ' ').trim()
      : 'PixelDrop – Free Ultra HD Wallpapers for Mobile & PC';

    const pageDesc = activeCollection
      ? activeCollection.description
      : debouncedSearch
      ? `Browse and download free ${debouncedSearch} wallpapers ${orientLabel}auto-fitted to your exact screen resolution on PixelDrop.`
      : `Download free ${catLabel.toLowerCase()} wallpapers auto-fitted to your exact screen resolution for iPhone, Android, Tablet, and PC on PixelDrop.`;

    document.title = pageTitle;

    let canonicalUrl = `${window.location.origin}/`;
    if (activeCollection) {
      canonicalUrl = `${window.location.origin}${activeCollection.path}`;
    } else {
      // Keep canonical strictly free of ?orientation= / ?device= / ?query= params
      canonicalUrl = `${window.location.origin}/`;
      const params = new URLSearchParams();
      if (selectedCategory !== 'all') params.set('category', selectedCategory);
      if (orientation !== 'all') params.set('orientation', orientation);
      if (debouncedSearch.trim()) params.set('query', debouncedSearch.trim());
      const qs = params.toString();
      try {
        window.history.replaceState(null, '', qs ? `/?${qs}` : '/');
      } catch {
        // Ignore history errors in restricted contexts
      }
    }

    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute('content', content);
    };
    setMeta('meta[name="description"]', pageDesc);
    setMeta('meta[property="og:title"]', pageTitle);
    setMeta('meta[property="og:description"]', pageDesc);
    setMeta('meta[property="og:url"]', canonicalUrl);
    setMeta('meta[name="twitter:title"]', pageTitle);
    setMeta('meta[name="twitter:description"]', pageDesc);

    const canonicalEl = document.querySelector('link[rel="canonical"]');
    if (canonicalEl) canonicalEl.setAttribute('href', canonicalUrl);
  }, [isPackPage, activeCollection, selectedCategory, deviceMode, orientation, debouncedSearch]);

  // Initial and Category/Search/Color/Resolution load (cancels stale requests so older fetches never overwrite new searches)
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
    setPage(1);

    const batchSize = 40;
    const effectiveQuery =
      deviceMode === 'tablet' && !debouncedSearch.trim() ? 'scenic tablet landscape aesthetic' : debouncedSearch;

    try {
      const res = await fetchAggregatedWallpapers(
        1,
        batchSize,
        selectedCategory,
        effectiveQuery,
        selectedColor !== 'all' ? selectedColor : undefined,
        selectedResolution !== 'all' ? selectedResolution : undefined,
        orientation !== 'all' ? orientation : undefined,
        'all',
        controller.signal
      );

      if (reqId !== activeRequestIdRef.current || controller.signal.aborted) return;

      setWallpapers(res.wallpapers);
      setPage(1);
      setHasMore(res.hasMore);
      setTotalIndexed(res.total);
    } catch (err: any) {
      if (err?.name === 'AbortError' || controller.signal.aborted || reqId !== activeRequestIdRef.current) {
        return;
      }
      console.warn('Initial wallpaper fetch fell back:', err);
    } finally {
      if (reqId === activeRequestIdRef.current) {
        isFetchingRef.current = false;
        setIsLoadingMore(false);
      }
    }
  }, [selectedCategory, debouncedSearch, selectedColor, selectedResolution, orientation, deviceMode]);

  useEffect(() => {
    if (isPackPage) return;
    loadInitialWallpapers();
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [isPackPage, loadInitialWallpapers]);

  // High-performance Infinite Scroll Handler (guarded by activeRequestIdRef so old pages never append to a new search)
  const handleLoadMore = useCallback(async () => {
    if (isFetchingRef.current || !hasMore) return;
    const reqId = activeRequestIdRef.current;
    const signal = abortControllerRef.current?.signal;
    isFetchingRef.current = true;
    setIsLoadingMore(true);
    const nextPage = page + 1;
    const batchSize = 36;
    const effectiveQuery =
      deviceMode === 'tablet' && !debouncedSearch.trim() ? 'scenic tablet landscape aesthetic' : debouncedSearch;

    try {
      const res = await fetchAggregatedWallpapers(
        nextPage,
        batchSize,
        selectedCategory,
        effectiveQuery,
        selectedColor !== 'all' ? selectedColor : undefined,
        selectedResolution !== 'all' ? selectedResolution : undefined,
        orientation !== 'all' ? orientation : undefined,
        'all',
        signal
      );

      if (reqId !== activeRequestIdRef.current || signal?.aborted) return;

      if (res.wallpapers && res.wallpapers.length > 0) {
        setWallpapers((prev) => {
          const existingIds = new Set(prev.map((w) => w.id));
          const uniqueNext = res.wallpapers.filter((w) => !existingIds.has(w.id));
          return [...prev, ...uniqueNext];
        });
        setPage(nextPage);
        setHasMore(res.hasMore);
      } else {
        setHasMore(false);
      }
    } catch (err: any) {
      if (err?.name === 'AbortError' || signal?.aborted || reqId !== activeRequestIdRef.current) {
        return;
      }
      console.warn('Infinite scroll fetch fell back:', err);
    } finally {
      if (reqId === activeRequestIdRef.current) {
        isFetchingRef.current = false;
        setIsLoadingMore(false);
      }
    }
  }, [hasMore, page, selectedCategory, debouncedSearch, selectedColor, selectedResolution, orientation, deviceMode]);

  const toggleFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavorites((prev) => {
      const updated = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Storage error handling
      }
      return updated;
    });
  };

  const handleResetFilters = useCallback(() => {
    setSelectedColor('all');
    setSelectedResolution('all');
    setDeviceMode('all');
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

  // STRICT Filtered Wallpapers computation:
  // PC / landscape ONLY displays true landscape images (width > height && ratio >= 1.2).
  // Phone / portrait ONLY displays true portrait images (height > width && ratio >= 1.15).
  const filteredWallpapers = useMemo(() => {
    let list = wallpapers.filter((w) => !deadImageIds.has(w.id) && !mismatchedOrientationIds.has(w.id));

    if (activeTab === 'favorites') {
      list = list.filter((w) => favorites.includes(w.id));
    }

    if (orientation !== 'all') {
      list = list.filter((w) => matchesStrictOrientation(w.width, w.height, orientation));
    }

    if (selectedResolution === 'large') {
      list = list.filter((w) => w.width >= 3840 || w.height >= 2160 || (w.width * w.height) >= 8000000);
    } else if (selectedResolution === 'medium') {
      list = list.filter((w) => w.width >= 2560 || w.height >= 1440 || (w.width * w.height) >= 3600000);
    } else if (selectedResolution === 'small') {
      list = list.filter((w) => w.width >= 1920 || w.height >= 1080 || (w.width * w.height) >= 2000000);
    }

    return list;
  }, [wallpapers, deadImageIds, mismatchedOrientationIds, activeTab, orientation, favorites, selectedResolution]);

  const handleDownloadPack = useCallback(async () => {
    if (isPackingZip || filteredWallpapers.length === 0) return;
    setIsPackingZip(true);
    setPackProgress(`0/${Math.min(10, filteredWallpapers.length)}`);
    const packLabel = activeCollection?.label || debouncedSearch || (selectedCategory !== 'all' ? selectedCategory : 'pixeldrop-curated');
    try {
      await downloadWallpaperPackZip(filteredWallpapers, packLabel, (done, total) => {
        setPackProgress(`${done}/${total}`);
      });
      setPackProgress('ZIP Saved!');
    } catch (err) {
      console.error('Pack ZIP download failed:', err);
      setPackProgress('Retry Pack');
    } finally {
      setTimeout(() => {
        setIsPackingZip(false);
        setPackProgress(null);
      }, 2200);
    }
  }, [isPackingZip, filteredWallpapers, activeCollection, debouncedSearch, selectedCategory]);

  const handleNextWallpaper = useCallback(() => {
    if (!selectedWallpaper || filteredWallpapers.length === 0) return;
    const currentIndex = filteredWallpapers.findIndex((w) => w.id === selectedWallpaper.id);
    if (currentIndex === -1) {
      setSelectedWallpaper(filteredWallpapers[0]);
    } else {
      const nextIndex = (currentIndex + 1) % filteredWallpapers.length;
      setSelectedWallpaper(filteredWallpapers[nextIndex]);
    }
  }, [selectedWallpaper, filteredWallpapers]);

  const handlePrevWallpaper = useCallback(() => {
    if (!selectedWallpaper || filteredWallpapers.length === 0) return;
    const currentIndex = filteredWallpapers.findIndex((w) => w.id === selectedWallpaper.id);
    if (currentIndex === -1) {
      setSelectedWallpaper(filteredWallpapers[filteredWallpapers.length - 1]);
    } else {
      const prevIndex = (currentIndex - 1 + filteredWallpapers.length) % filteredWallpapers.length;
      setSelectedWallpaper(filteredWallpapers[prevIndex]);
    }
  }, [selectedWallpaper, filteredWallpapers]);

  const handleTagClick = (tag: string) => {
    setSearchQuery(tag);
    setSelectedCategory('all');
    setActiveTab('wallpapers');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (isPackPage) {
    return (
      <>
        <PackPage
          onNavigateHome={navigateHomeFromPack}
          onOpenLegal={(tab) => {
            setLegalModalTab(tab);
            setIsPrivacyModalOpen(true);
          }}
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
    <div
      className={`min-h-screen min-h-dvh w-full max-w-full overflow-x-clip relative ${
        isDark ? 'bg-[#140e09] text-[#f5ead6]' : 'bg-[#efe3c9] text-[#24160b]'
      } flex flex-col font-['Plus_Jakarta_Sans',sans-serif] selection:bg-[#8f341b]/25 transition-colors`}
    >
      {/* Clean Subtle Atmospheric Background */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 z-0 pointer-events-none ${
          isDark
            ? 'bg-[radial-gradient(ellipse_at_top,#2a1c11_0%,#140e09_60%)]'
            : 'bg-[radial-gradient(ellipse_at_top,#f6ecda_0%,#efe3c9_58%,#e6d4b2_100%)]'
        }`}
      />

      {/* Navigation Bar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={(tab) => {
          setActiveTab(tab);
          window.history.replaceState(null, '', window.location.pathname);
        }}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        favoritesCount={favorites.length}
        selectedCategory={selectedCategory}
        onSelectCategory={(cat) => {
          setSelectedCategory(cat);
          setSearchQuery('');
        }}
        onOpenPrivacyModal={() => {
          setLegalModalTab('terms');
          setIsPrivacyModalOpen(true);
        }}
        onOpenPack={navigateToPack}
        onOpenNextjsModal={() => setIsNextjsModalOpen(true)}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-4 space-y-4 relative z-10">
        {/* Wallpapers Discovery View */}
        {activeTab === 'wallpapers' && (
          <>
            {/* Western Frontier Hero Section (Above the fold — unobstructed by ads) */}
            <PixelDropHero
              searchQuery={searchQuery}
              onSearchChange={(val) => {
                // Only sync clears from non-submit actions (e.g. clicking a genre chip)
                if (!val) {
                  setActiveCollection(null);
                  setSearchQuery('');
                  setActiveTab('wallpapers');
                  setPage(1);
                }
              }}
              onSearchSubmit={(val) => {
                const trimmed = val.trim();
                setActiveCollection(null);
                setSearchQuery(trimmed);
                if (trimmed) {
                  setSelectedCategory('all');
                }
                setActiveTab('wallpapers');
                setPage(1);
                if (trimmed) {
                  scrollToWallpapers();
                }
              }}
              selectedCategory={selectedCategory}
              onSelectCategory={(cat) => {
                setActiveCollection(null);
                setSelectedCategory(cat);
                setSearchQuery('');
              }}
              totalCount={Math.max(totalIndexed, filteredWallpapers.length)}
              showingCount={filteredWallpapers.length}
              headingOverride={activeCollection?.h1}
              descriptionOverride={activeCollection?.introCopy}
              badgeOverride={activeCollection?.badge}
            />

            {/* Device Auto-Detection Format Selector, ZIP Pack & Theme Toggle */}
            <CategoryPills
              selectedCategory={selectedCategory}
              onSelectCategory={(cat) => {
                setActiveCollection(null);
                setSelectedCategory(cat);
                setSearchQuery('');
              }}
              deviceMode={deviceMode}
              detectedDevice={detectedDevice}
              screenSizeLabel={screenSize.label}
              onChangeDeviceMode={(mode) => {
                setDeviceMode(mode);
                setMismatchedOrientationIds(new Set());
                setPage(1);
              }}
              totalCount={filteredWallpapers.length}
              archiveTotal={Math.max(totalIndexed, filteredWallpapers.length)}
              isPackingZip={isPackingZip}
              packProgress={packProgress}
              onDownloadPack={handleDownloadPack}
              resolvedTheme={resolvedTheme}
              onToggleTheme={toggleTheme}
            />

            {/* Advanced Filters (Color & Resolution) */}
            <AdvancedSearchFilters
              selectedColor={selectedColor}
              onChangeColor={(color) => {
                setSelectedColor(color);
                setPage(1);
              }}
              selectedResolution={selectedResolution}
              onChangeResolution={(res) => {
                setSelectedResolution(res);
                setPage(1);
              }}
              onResetFilters={handleResetFilters}
              activeCount={
                (selectedColor !== 'all' ? 1 : 0) + (selectedResolution !== 'all' ? 1 : 0)
              }
              totalResults={filteredWallpapers.length}
              isDark={isDark}
            />

            {/* Sponsored Partner Bar moved below hero, search bar, and filter chips */}
            <TopAdBanner />

            {/* Anchor for smooth scroll when submitting a search */}
            <div ref={wallpapersStartRef} id="wallpapers-start" className="scroll-mt-20" />

            {/* Active Search Banner */}
            {searchQuery && (
              <div className="flex items-center justify-between p-3 rounded-xl bg-[#f8efe0] dark:bg-[#1d150e] border border-[#c9b086] dark:border-[#38281a] text-xs text-[#3d2716] dark:text-[#d8c3a5]">
                <div className="flex items-center gap-2">
                  <Search className="w-3.5 h-3.5 text-[#8f341b] dark:text-[#d49a3a]" />
                  <span>
                    {t.search.searchingFor} &ldquo;
                    <strong className="text-[#24160b] dark:text-[#f5ead6] font-semibold">{searchQuery}</strong>
                    &rdquo;
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                  }}
                  className="text-[#8f341b] dark:text-[#d49a3a] hover:underline font-semibold cursor-pointer flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>{t.search.clearSearch}</span>
                </button>
              </div>
            )}
          </>
        )}

        {/* Favorites Header View */}
        {activeTab === 'favorites' && (
          <div className="py-4 space-y-3">
            <div className="p-4 rounded-xl bg-[#f8efe0] dark:bg-[#1d150e] border border-[#c9b086] dark:border-[#38281a] flex items-center justify-between">
              <div className="flex items-center gap-2.5 text-[#24160b] dark:text-[#f5ead6] font-semibold text-sm">
                <Heart className="w-4 h-4 text-[#8f341b] dark:text-[#d49a3a] fill-current" />
                <span>{t.favorites.title(favorites.length)}</span>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('wallpapers')}
                className="text-xs text-[#8f341b] dark:text-[#d49a3a] hover:underline cursor-pointer font-semibold"
              >
                {t.favorites.back}
              </button>
            </div>
            {favorites.length === 0 && (
              <div className="py-16 text-center text-[#5e432c] dark:text-[#b59d7d] text-xs">
                {t.favorites.empty}
              </div>
            )}
          </div>
        )}

        {/* Responsive 60fps Masonry Grid with Strict Aspect Verification & Infinite Scroll */}
        <MasonryGrid
          wallpapers={filteredWallpapers}
          favorites={favorites}
          isLoadingMore={isLoadingMore}
          hasMore={hasMore && activeTab === 'wallpapers'}
          strictOrientation={orientation === 'landscape' || orientation === 'portrait' ? orientation : 'all'}
          onSelect={(wp, mode = 'raw') => {
            setModalPreviewMode(mode);
            setSelectedWallpaper(wp);
          }}
          onToggleFavorite={toggleFavorite}
          onResetSearch={() => {
            setActiveCollection(null);
            setSearchQuery('');
            setSelectedCategory('all');
            setSelectedColor('all');
            setSelectedResolution('all');
            setDeviceMode('all');
          }}
          onOpenPrivacyModal={() => setIsPrivacyModalOpen(true)}
          onLoadMore={handleLoadMore}
          onImageDead={handleImageDead}
          onOrientationMismatch={handleOrientationMismatch}
        />

        {/* Thematic SEO Collection Pages Strip (/wallpapers/*) */}
        <section
          aria-label="Thematic wallpaper collections"
          className="pt-4 pb-2 border-t border-[#c9b086]/60 dark:border-[#38281a]"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="font-western-display text-sm sm:text-base font-bold text-[#24160b] dark:text-[#f5ead6]">
              {t.collections.title}
            </h2>
            {activeCollection && (
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  setActiveCollection(null);
                  setSelectedCategory('all');
                  setSearchQuery('');
                  try {
                    window.history.pushState(null, '', '/');
                  } catch {
                    // Ignore history errors
                  }
                }}
                className="text-xs font-semibold text-[#8f341b] dark:text-[#d49a3a] hover:underline"
              >
                {t.collections.allWallpapers}
              </a>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {SEO_COLLECTIONS.map((col) => {
              const isCurrent = activeCollection?.slug === col.slug;
              return (
                <a
                  key={col.slug}
                  href={col.path}
                  onClick={(e) => {
                    e.preventDefault();
                    navigateToCollection(col);
                  }}
                  className={`western-btn-frame px-3.5 py-2 rounded-lg text-xs font-medium border-2 whitespace-nowrap transition-colors ${
                    isCurrent
                      ? 'bg-[#4a2c18] text-[#f8efe0] border-[#24160b] dark:bg-[#d49a3a] dark:text-[#140e09] dark:border-[#f3d8a8] font-semibold'
                      : 'bg-[#f8efe0]/90 hover:bg-[#eddcc0] text-[#3d2716] border-[#c2a472] hover:border-[#8f341b] dark:bg-[#1d150e] dark:hover:bg-[#2a1e14] dark:text-[#d8c3a5] dark:border-[#3c2b1c] dark:hover:border-[#d49a3a]'
                  }`}
                >
                  {COLLECTION_LABELS[lang][col.slug] || col.label}
                </a>
              );
            })}
          </div>
        </section>
      </main>

      {/* Global Studio Footer */}
      <Footer
        onSelectCategory={(cat) => {
          setActiveCollection(null);
          setSelectedCategory(cat);
          setActiveTab('wallpapers');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSelectCollection={navigateToCollection}
        onOpenFavorites={() => {
          setActiveTab('favorites');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenLegal={(tab) => {
          setLegalModalTab(tab);
          setIsPrivacyModalOpen(true);
        }}
        onOpenApkModal={() => setIsApkModalOpen(true)}
        onOpenPack={navigateToPack}
      />

      {/* 4K Wallpaper Modal */}
      <WallpaperModal
        wallpaper={selectedWallpaper}
        initialPreviewMode={modalPreviewMode}
        isFavorite={selectedWallpaper ? favorites.includes(selectedWallpaper.id) : false}
        onClose={() => setSelectedWallpaper(null)}
        onToggleFavorite={toggleFavorite}
        onTagClick={handleTagClick}
        onOpenPrivacyModal={() => {
          setLegalModalTab('terms');
          setIsPrivacyModalOpen(true);
        }}
        onSelectWallpaper={(wp) => setSelectedWallpaper(wp)}
        categoryWallpapers={filteredWallpapers}
        categoryName={selectedCategory}
        onNextWallpaper={handleNextWallpaper}
        onPrevWallpaper={handlePrevWallpaper}
      />

      {/* GDPR / CCPA Cookie Consent Banner */}
      <CookieConsentBanner
        onOpenPrivacyModal={() => {
          setLegalModalTab('privacy');
          setIsPrivacyModalOpen(true);
        }}
      />

      {/* License, Terms, Privacy & DMCA Modal */}
      <PrivacyAdSenseModal
        isOpen={isPrivacyModalOpen}
        onClose={() => setIsPrivacyModalOpen(false)}
        initialTab={legalModalTab}
      />

      {/* Next.js & Vercel Stack Architecture Modal */}
      <NextjsInstructionsModal
        isOpen={isNextjsModalOpen}
        onClose={() => setIsNextjsModalOpen(false)}
      />

      {/* Discreet Floating APK Download Badge (hidden when running inside APK / installed PWA) */}
      <FloatingApkBadge onOpen={() => setIsApkModalOpen(true)} />

      {/* APK Download Confirmation Modal with 7s Countdown + Configurable Sponsor Slot */}
      <ApkDownloadModal
        isOpen={isApkModalOpen}
        onClose={() => setIsApkModalOpen(false)}
      />

      {/* Remote version.json Update Check Modal */}
      <AppUpdateModal />

      {/* Offline Connectivity Indicator */}
      <OfflineIndicator />
    </div>
  );
}
