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
import { detectDeviceType, getDeviceModeFromDevice } from './utils/downloadHelper';
import { fetchAggregatedWallpapers } from './services/multiApiAggregator';
import { useDebounce } from './hooks/useDebounce';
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
import oldMapBg from './assets/images/western_old_map_bg_1796144798754.jpg';
import { Heart, Search, X } from 'lucide-react';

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

export default function App() {
  const {
    resolvedTheme,
    isDark,
    toggleTheme,
  } = useSystemTheme();

  const detectedDevice = useMemo<DetectedDeviceType>(() => detectDeviceType(), []);

  const [activeTab, setActiveTab] = useState<'wallpapers' | 'favorites'>(() => {
    const t = readInitialUrlParam('tab');
    if (t === 'favorites' || (typeof window !== 'undefined' && window.location.hash === '#favorites')) {
      return 'favorites';
    }
    return 'wallpapers';
  });
  const [selectedCategory, setSelectedCategory] = useState<WallpaperCategory>(() => {
    const cat = readInitialUrlParam('category').toLowerCase();
    return (VALID_CATEGORIES.has(cat) ? cat : 'all') as WallpaperCategory;
  });
  const [deviceMode, setDeviceMode] = useState<DeviceMode>(() => {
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
  const [searchQuery, setSearchQuery] = useState(() => readInitialUrlParam('query'));

  // Snappy search debounce (160ms) so typing feels instant
  const debouncedSearch = useDebounce(searchQuery, 160);

  // Infinite Scroll & Wallpapers State
  const [wallpapers, setWallpapers] = useState<Wallpaper[]>([]);
  const [deadImageIds, setDeadImageIds] = useState<Set<string>>(() => new Set());
  const [page, setPage] = useState(1);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [totalIndexed, setTotalIndexed] = useState(12000);
  const isFetchingRef = useRef(false);

  // Modals state
  const [selectedWallpaper, setSelectedWallpaper] = useState<Wallpaper | null>(null);
  const [modalPreviewMode, setModalPreviewMode] = useState<'raw' | 'phone' | 'desktop'>('raw');
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState(false);
  const [legalModalTab, setLegalModalTab] = useState<'privacy' | 'terms' | 'dmca' | 'contact'>('terms');
  const [isNextjsModalOpen, setIsNextjsModalOpen] = useState(false);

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

  // Dynamic SEO title, description, canonical URL, and OpenGraph sync
  useEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    const catLabel = CATEGORY_SEO_LABELS[selectedCategory] || '4K & Ultra HD';
    const orientLabel =
      deviceMode === 'phone'
        ? 'for iPhone & Android '
        : deviceMode === 'tablet'
        ? 'for iPad & Tablet '
        : deviceMode === 'desktop'
        ? 'for Desktop PC '
        : '';

    const pageTitle = debouncedSearch
      ? `${debouncedSearch} Wallpapers 4K – PixelDrop`
      : selectedCategory !== 'all' || deviceMode !== 'all'
      ? `${catLabel} Wallpapers ${orientLabel}– PixelDrop`.replace(/\s+/g, ' ').trim()
      : 'PixelDrop – Free 4K & Ultra HD Wallpapers for Mobile & PC';

    const pageDesc = debouncedSearch
      ? `Browse and download free 4K, QHD & 1080p ${debouncedSearch} wallpapers ${orientLabel}with instant mobile-safe formatting on PixelDrop.`
      : `Download free ${catLabel.toLowerCase()} wallpapers in Mobile HD, 1080p, QHD 2K & 4K for iPhone, Android, Tablet, and PC on PixelDrop.`;

    document.title = pageTitle;

    const params = new URLSearchParams();
    if (selectedCategory !== 'all') params.set('category', selectedCategory);
    if (orientation !== 'all') params.set('orientation', orientation);
    if (debouncedSearch.trim()) params.set('query', debouncedSearch.trim());
    const qs = params.toString();
    const canonicalUrl = `${window.location.origin}/${qs ? `?${qs}` : ''}`;

    try {
      window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname);
    } catch {
      // Ignore history errors in restricted contexts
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
  }, [selectedCategory, deviceMode, orientation, debouncedSearch]);

  // Initial and Category/Search/Color/Resolution load (generous 36-item batch, Pinterest always blended)
  const loadInitialWallpapers = useCallback(async () => {
    isFetchingRef.current = true;
    setIsLoadingMore(true);
    const batchSize = 36;
    const effectiveQuery =
      deviceMode === 'tablet' && !debouncedSearch.trim() ? 'tablet 4k aesthetic' : debouncedSearch;

    try {
      const res = await fetchAggregatedWallpapers(
        1,
        batchSize,
        selectedCategory,
        effectiveQuery,
        selectedColor !== 'all' ? selectedColor : undefined,
        selectedResolution !== 'all' ? selectedResolution : undefined,
        orientation !== 'all' ? orientation : undefined,
        'all'
      );

      setWallpapers(res.wallpapers);
      setDeadImageIds(new Set());
      setPage(1);
      setHasMore(res.hasMore);
      setTotalIndexed(res.total);
    } catch (err) {
      console.error('Failed to load initial wallpapers:', err);
    } finally {
      isFetchingRef.current = false;
      setIsLoadingMore(false);
    }
  }, [selectedCategory, debouncedSearch, selectedColor, selectedResolution, orientation, deviceMode]);

  useEffect(() => {
    loadInitialWallpapers();
  }, [loadInitialWallpapers]);

  // High-performance Infinite Scroll Handler (loads 36+ wallpapers continuously as user scrolls)
  const handleLoadMore = useCallback(async () => {
    if (isFetchingRef.current || !hasMore) return;
    isFetchingRef.current = true;
    setIsLoadingMore(true);
    const nextPage = page + 1;
    const batchSize = 36;
    const effectiveQuery =
      deviceMode === 'tablet' && !debouncedSearch.trim() ? 'tablet 4k aesthetic' : debouncedSearch;

    try {
      const res = await fetchAggregatedWallpapers(
        nextPage,
        batchSize,
        selectedCategory,
        effectiveQuery,
        selectedColor !== 'all' ? selectedColor : undefined,
        selectedResolution !== 'all' ? selectedResolution : undefined,
        orientation !== 'all' ? orientation : undefined,
        'all'
      );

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
    } catch (err) {
      console.error('Infinite scroll fetch error:', err);
    } finally {
      isFetchingRef.current = false;
      setIsLoadingMore(false);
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

  // Filtered Wallpapers computation: never collapse results to tiny counts; prioritize matching orientation first
  const filteredWallpapers = useMemo(() => {
    let list = deadImageIds.size > 0
      ? wallpapers.filter((w) => !deadImageIds.has(w.id))
      : wallpapers;

    if (activeTab === 'favorites') {
      list = list.filter((w) => favorites.includes(w.id));
    }

    if (orientation !== 'all') {
      const matched = list.filter((w) => w.orientation === orientation);
      const others = list.filter((w) => w.orientation !== orientation);
      if (matched.length >= 18) {
        const hasPinterest = matched.some((w) => w.source === 'Pinterest');
        if (hasPinterest) {
          list = matched;
        } else {
          const pinItems = others.filter((w) => w.source === 'Pinterest').slice(0, Math.max(6, Math.ceil(list.length / 6)));
          if (pinItems.length > 0) {
            const blended: typeof list = [];
            let pIdx = 0;
            matched.forEach((item, idx) => {
              blended.push(item);
              if ((idx + 1) % 5 === 0 && pIdx < pinItems.length) {
                blended.push(pinItems[pIdx++]);
              }
            });
            list = blended;
          } else {
            list = matched;
          }
        }
      } else {
        list = [...matched, ...others];
      }
    }

    if (selectedResolution === 'large') {
      list = list.filter((w) => w.width >= 3840 || w.height >= 2160 || (w.width * w.height) >= 8000000);
    } else if (selectedResolution === 'medium') {
      list = list.filter((w) => w.width >= 2560 || w.height >= 1440 || (w.width * w.height) >= 3600000);
    } else if (selectedResolution === 'small') {
      list = list.filter((w) => w.width >= 1920 || w.height >= 1080 || (w.width * w.height) >= 2000000);
    }

    return list;
  }, [wallpapers, deadImageIds, activeTab, orientation, favorites, selectedResolution]);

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

  return (
    <div
      className={`min-h-screen relative ${
        isDark ? 'bg-[#140e09] text-[#f5ead6]' : 'bg-[#efe3c9] text-[#24160b]'
      } flex flex-col font-['Plus_Jakarta_Sans',sans-serif] selection:bg-[#8f341b]/25 transition-colors`}
    >
      {/* Vintage Old Western Territory Map Background */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
      >
        <div
          className={`w-full h-full bg-cover bg-center bg-no-repeat ${
            isDark ? 'opacity-[0.14] sepia contrast-125' : 'opacity-45 mix-blend-multiply'
          }`}
          style={{
            backgroundImage: `url(${oldMapBg})`,
          }}
        />
        <div
          className={`absolute inset-0 ${
            isDark
              ? 'bg-gradient-to-b from-[#140e09]/60 via-transparent to-[#140e09]/85'
              : 'bg-gradient-to-b from-[#efe3c9]/45 via-transparent to-[#e5d2ad]/65'
          }`}
        />
      </div>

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
        onOpenNextjsModal={() => setIsNextjsModalOpen(true)}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-4 relative z-10">
        {/* Wallpapers Discovery View */}
        {activeTab === 'wallpapers' && (
          <>
            {/* Compact Top Ad Banner (non-intrusive, top-only placement) */}
            <TopAdBanner />

            {/* Western Frontier Hero Section */}
            <PixelDropHero
              searchQuery={searchQuery}
              onSearchChange={(val) => {
                setSearchQuery(val);
                if (val.trim()) {
                  setSelectedCategory('all');
                }
                setActiveTab('wallpapers');
                setPage(1);
              }}
              selectedCategory={selectedCategory}
              onSelectCategory={(cat) => {
                setSelectedCategory(cat);
                setSearchQuery('');
              }}
              totalCount={totalIndexed}
            />

            {/* Device Auto-Detection Format Selector & Theme Toggle */}
            <CategoryPills
              selectedCategory={selectedCategory}
              onSelectCategory={(cat) => {
                setSelectedCategory(cat);
                setSearchQuery('');
              }}
              deviceMode={deviceMode}
              detectedDevice={detectedDevice}
              onChangeDeviceMode={(mode) => {
                setDeviceMode(mode);
                setPage(1);
              }}
              totalCount={filteredWallpapers.length}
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

            {/* Active Search Banner */}
            {searchQuery && (
              <div className="flex items-center justify-between p-3 rounded-xl bg-[#f8efe0] dark:bg-[#1d150e] border border-[#c9b086] dark:border-[#38281a] text-xs text-[#3d2716] dark:text-[#d8c3a5]">
                <div className="flex items-center gap-2">
                  <Search className="w-3.5 h-3.5 text-[#8f341b] dark:text-[#d49a3a]" />
                  <span>
                    Searching 4K wallpapers for &ldquo;
                    <strong className="text-[#24160b] dark:text-[#f5ead6] font-semibold">{searchQuery}</strong>
                    &rdquo;
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-[#8f341b] dark:text-[#d49a3a] hover:underline font-semibold cursor-pointer flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Clear search</span>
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
                <span>Saved Wallpapers ({favorites.length})</span>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('wallpapers')}
                className="text-xs text-[#8f341b] dark:text-[#d49a3a] hover:underline cursor-pointer font-semibold"
              >
                ← Back to Wallpapers
              </button>
            </div>
            {favorites.length === 0 && (
              <div className="py-16 text-center text-[#5e432c] dark:text-[#b59d7d] text-xs">
                You haven&apos;t saved any wallpapers yet. Hover on any wallpaper and click the heart icon to save it.
              </div>
            )}
          </div>
        )}

        {/* Responsive 60fps Masonry Grid with Bulletproof Infinite Scroll */}
        <MasonryGrid
          wallpapers={filteredWallpapers}
          favorites={favorites}
          isLoadingMore={isLoadingMore}
          hasMore={hasMore && activeTab === 'wallpapers'}
          onSelect={(wp, mode = 'raw') => {
            setModalPreviewMode(mode);
            setSelectedWallpaper(wp);
          }}
          onToggleFavorite={toggleFavorite}
          onResetSearch={() => {
            setSearchQuery('');
            setSelectedCategory('all');
            setSelectedColor('all');
            setSelectedResolution('all');
            setDeviceMode('all');
          }}
          onOpenPrivacyModal={() => setIsPrivacyModalOpen(true)}
          onLoadMore={handleLoadMore}
          onImageDead={handleImageDead}
        />
      </main>

      {/* Global Studio Footer */}
      <Footer
        onSelectCategory={(cat) => {
          setSelectedCategory(cat);
          setActiveTab('wallpapers');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenFavorites={() => {
          setActiveTab('favorites');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenLegal={(tab) => {
          setLegalModalTab(tab);
          setIsPrivacyModalOpen(true);
        }}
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
    </div>
  );
}
