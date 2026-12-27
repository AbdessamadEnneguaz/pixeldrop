import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  Download,
  Check,
  Copy,
  Heart,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Loader2,
  Monitor,
  Smartphone,
} from 'lucide-react';
import { Wallpaper, DownloadResolution } from '../types';
import {
  downloadWallpaperDirectly,
  getDefaultDownloadResolution,
  getDetectedScreenSize,
  isMobileDevice,
} from '../utils/downloadHelper';
import { fetchAggregatedWallpapers } from '../services/multiApiAggregator';
import { MONETAG_DIRECT_LINK, isSponsorUnlocked, markSponsorUnlocked } from '../utils/monetagSponsor';
import { isAndroidWebView } from '../utils/appRuntime';
import {
  getResolutionTier,
  sanitizeWallpaperTitle,
  inferCategoryFromText,
} from '../utils/qualityFilter';
import { getCardBadgeLabel, toPinterestGridThumb } from '../utils/pinterestFeed';
import { useLanguage } from '../context/LanguageContext';

interface WallpaperModalProps {
  wallpaper: Wallpaper | null;
  initialPreviewMode?: 'raw' | 'phone' | 'desktop';
  isFavorite: boolean;
  onClose: () => void;
  onToggleFavorite: (id: string, e: React.MouseEvent) => void;
  onTagClick: (tag: string) => void;
  onOpenPrivacyModal?: () => void;
  onSelectWallpaper?: (wallpaper: Wallpaper) => void;
  categoryWallpapers?: Wallpaper[];
  categoryName?: string;
  onNextWallpaper?: () => void;
  onPrevWallpaper?: () => void;
}

const STOP_WORDS = new Set([
  'wallpaper', 'wallpapers', '4k', 'ultra', 'hd', 'free', 'background', 'backgrounds',
  'photo', 'image', 'curated', 'by', 'high', 'resolution', 'desktop', 'mobile', 'for',
  'and', 'the', 'pexels', 'wallhaven', 'unsplash', 'pixabay', 'pinterest', 'artist',
  'creator', 'collection', 'setup', 'pixeldrop',
]);

function extractRelatedQuery(wp: Wallpaper): string {
  const tagCandidate = (wp.tags || []).find(
    (t) => t.length > 2 && !STOP_WORDS.has(t.toLowerCase())
  );
  const titleWords = (wp.title || '')
    .toLowerCase()
    .replace(/[^a-zA-Z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));

  if (titleWords.length >= 2) return titleWords.slice(0, 2).join(' ');
  if (tagCandidate) return tagCandidate;
  if (titleWords.length === 1) return titleWords[0];
  if (wp.category && wp.category !== 'all' && wp.category !== 'trending') return wp.category;
  return 'dark aesthetic 4k';
}

export const WallpaperModal: React.FC<WallpaperModalProps> = ({
  wallpaper,
  initialPreviewMode = 'raw',
  isFavorite,
  onClose,
  onToggleFavorite,
  onTagClick,
  onSelectWallpaper,
  onNextWallpaper,
  onPrevWallpaper,
}) => {
  const { lang } = useLanguage();
  const isAr = lang === 'ar';

  const [downloadingRes, setDownloadingRes] = useState<DownloadResolution | null>(null);
  const [downloadFeedback, setDownloadFeedback] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [previewMode, setPreviewMode] = useState<'raw' | 'phone' | 'desktop'>(initialPreviewMode);
  const [selectedResolution, setSelectedResolution] = useState<DownloadResolution>(() =>
    getDefaultDownloadResolution()
  );
  const [showResMenu, setShowResMenu] = useState(false);
  const [relatedWallpapers, setRelatedWallpapers] = useState<Wallpaper[]>([]);
  const [isLoadingRelated, setIsLoadingRelated] = useState(false);
  const [relatedQueryLabel, setRelatedQueryLabel] = useState('');
  const [, setSponsorTick] = useState(0);

  const modalScrollRef = useRef<HTMLDivElement | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  const modalCandidates = useMemo(() => {
    if (!wallpaper) return [];
    const primaryFull = wallpaper.fullUrl || wallpaper.url || wallpaper.rawSrc?.large2x;
    const fastThumb =
      toPinterestGridThumb(wallpaper.rawSrc?.large || wallpaper.thumbUrl || wallpaper.imageUrl) ||
      wallpaper.rawSrc?.medium;
    const preferFastFirst = isAndroidWebView() || isMobileDevice();
    const first = preferFastFirst ? fastThumb : primaryFull;
    const second = preferFastFirst ? primaryFull : fastThumb;

    const list: string[] = [];
    for (const url of [first, second]) {
      if (!url || !url.startsWith('http')) continue;
      const proxied = `/api/image-proxy?url=${encodeURIComponent(url)}`;
      if (url.includes('pixabay.com/get/')) {
        list.push(proxied, url);
      } else {
        list.push(url, proxied);
      }
    }
    return Array.from(new Set(list));
  }, [
    wallpaper?.id,
    wallpaper?.fullUrl,
    wallpaper?.url,
    wallpaper?.thumbUrl,
    wallpaper?.imageUrl,
    wallpaper?.rawSrc?.large2x,
    wallpaper?.rawSrc?.large,
    wallpaper?.rawSrc?.medium,
  ]);

  const cachedThumbPreview = useMemo(() => {
    if (!wallpaper) return null;
    const raw =
      toPinterestGridThumb(wallpaper.rawSrc?.medium || wallpaper.thumbUrl || wallpaper.imageUrl) ||
      wallpaper.rawSrc?.large ||
      null;
    return raw && raw.startsWith('http') ? raw : null;
  }, [wallpaper?.id, wallpaper?.rawSrc?.medium, wallpaper?.rawSrc?.large, wallpaper?.thumbUrl, wallpaper?.imageUrl]);

  const [modalSrcIdx, setModalSrcIdx] = useState(0);
  const modalImgSrc = modalCandidates[modalSrcIdx] || null;

  useEffect(() => {
    setModalSrcIdx(0);
    setImageLoaded(false);
    setDownloadFeedback(null);
    setShowResMenu(false);
    setPreviewMode(initialPreviewMode);
    if (modalScrollRef.current) {
      modalScrollRef.current.scrollTop = 0;
    }
  }, [wallpaper?.id, initialPreviewMode]);

  useEffect(() => {
    if (!wallpaper) return;
    const origOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = origOverflow;
    };
  }, [Boolean(wallpaper)]);

  useEffect(() => {
    if (!wallpaper) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      if (e.key === 'Escape') {
        if (showResMenu) setShowResMenu(false);
        else onClose();
      } else if (e.key === 'ArrowRight' && onNextWallpaper) {
        onNextWallpaper();
      } else if (e.key === 'ArrowLeft' && onPrevWallpaper) {
        onPrevWallpaper();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [wallpaper, showResMenu, onClose, onNextWallpaper, onPrevWallpaper]);

  // Fetch 12 "More like this" similar wallpapers based on current wallpaper's tags/title
  useEffect(() => {
    if (!wallpaper) return;
    let active = true;
    const query = extractRelatedQuery(wallpaper);
    setRelatedQueryLabel(query);
    setIsLoadingRelated(true);
    setRelatedWallpapers([]);

    const loadMoreLikeThis = async () => {
      try {
        const res = await fetchAggregatedWallpapers(
          1,
          16,
          wallpaper.category || 'all',
          query,
          undefined,
          undefined,
          undefined,
          'all'
        );
        if (!active) return;

        let items = (res.wallpapers || []).filter(
          (w) => w.id !== wallpaper.id && (w.fullUrl || w.url) !== (wallpaper.fullUrl || wallpaper.url)
        );

        if (items.length < 6 && wallpaper.category && wallpaper.category !== 'all') {
          const catRes = await fetchAggregatedWallpapers(
            1,
            16,
            wallpaper.category,
            '',
            undefined,
            undefined,
            undefined,
            'all'
          );
          if (!active) return;
          const seen = new Set(items.map((i) => i.id));
          for (const candidate of catRes.wallpapers || []) {
            if (candidate.id !== wallpaper.id && !seen.has(candidate.id)) {
              seen.add(candidate.id);
              items.push(candidate);
            }
          }
        }

        const normalized = items.slice(0, 12).map((w) => {
          const wWidth = Number(w.width) || 1080;
          const wHeight = Number(w.height) || 1920;
          return {
            ...w,
            title: sanitizeWallpaperTitle(w.title || query, wWidth, wHeight),
            category: inferCategoryFromText(`${w.title || ''} ${w.category || ''}`, wallpaper.category),
          };
        });

        setRelatedWallpapers(normalized);
      } catch {
        if (active) setRelatedWallpapers([]);
      } finally {
        if (active) setIsLoadingRelated(false);
      }
    };

    loadMoreLikeThis();
    return () => {
      active = false;
    };
  }, [wallpaper?.id, wallpaper?.title, wallpaper?.category]);

  if (!wallpaper) return null;

  const detectedScreen = getDetectedScreenSize();
  const nativeTier = getResolutionTier(wallpaper.width || 0, wallpaper.height || 0);
  const badgeLabel = getCardBadgeLabel(wallpaper.width, wallpaper.height);

  const resolutionOptions: { id: DownloadResolution; label: string; sub: string }[] = [
    {
      id: 'original',
      label: isAr ? 'الجودة الأصلية' : 'Original Quality',
      sub: `${wallpaper.width || 1920} × ${wallpaper.height || 1080} · ${nativeTier.originalLabel}`,
    },
    {
      id: 'screen',
      label: isAr ? 'مقاس شاشتك' : 'Fit My Screen',
      sub: detectedScreen.label,
    },
    {
      id: '4k',
      label: 'Ultra HD 4K',
      sub: '3840 × 2160',
    },
    {
      id: 'qhd',
      label: '2K QHD',
      sub: '2560 × 1440',
    },
    {
      id: 'fhd',
      label: 'Full HD 1080p',
      sub: '1920 × 1080',
    },
  ];

  const handleDownload = async (res: DownloadResolution) => {
    if (downloadingRes !== null) return;
    markSponsorUnlocked();
    setSponsorTick((v) => v + 1);
    setDownloadingRes(res);
    setShowResMenu(false);
    setDownloadFeedback(isAr ? 'جاري التحميل...' : 'Downloading...');
    try {
      await downloadWallpaperDirectly(wallpaper, res);
      setDownloadFeedback(isAr ? 'تم التحميل' : 'Downloaded!');
    } catch {
      setDownloadFeedback(isAr ? 'فشل التحميل، حاول مجدداً' : 'Download failed, try again');
    } finally {
      window.setTimeout(() => {
        setDownloadingRes(null);
        setDownloadFeedback(null);
      }, 1800);
    }
  };

  const handleCopyLink = async () => {
    const shareUrl = `${window.location.origin}/?wallpaper=${encodeURIComponent(wallpaper.id)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = shareUrl;
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopiedLink(true);
        window.setTimeout(() => setCopiedLink(false), 1800);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
    touchStartYRef.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartXRef.current;
    const dy = e.changedTouches[0].clientY - touchStartYRef.current;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      if (dx < 0 && onNextWallpaper) onNextWallpaper();
      else if (dx > 0 && onPrevWallpaper) onPrevWallpaper();
    }
    touchStartXRef.current = null;
    touchStartYRef.current = null;
  };

  const relatedCols = [0, 1, 2, 3].map((colIdx) =>
    relatedWallpapers.filter((_, idx) => idx % 4 === colIdx)
  );

  const displayTags = (wallpaper.tags || [])
    .filter((tag) => tag.length > 1 && !/wallhaven|pexels|pixabay|unsplash|pinterest|pixeldrop/i.test(tag))
    .slice(0, 8);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={wallpaper.title || 'Wallpaper preview'}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/75 dark:bg-black/85 backdrop-blur-sm flex flex-col items-center overflow-hidden"
    >
      {/* Top Close & Prev/Next Controls */}
      <button
        type="button"
        onClick={onClose}
        aria-label={isAr ? 'إغلاق' : 'Close preview'}
        className="fixed top-4 end-4 z-[60] w-10 h-10 rounded-full bg-white/95 hover:bg-white text-[#111115] dark:bg-[#1a1a22]/90 dark:hover:bg-[#2a2a36] dark:text-white border border-black/10 dark:border-white/15 flex items-center justify-center cursor-pointer shadow-lg transition-colors"
      >
        <X className="w-5 h-5" />
      </button>

      {onPrevWallpaper && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onPrevWallpaper();
          }}
          aria-label="Previous wallpaper"
          className="hidden md:flex fixed start-4 top-1/2 -translate-y-1/2 z-[60] w-11 h-11 rounded-full bg-white/90 hover:bg-white text-[#111115] dark:bg-[#1a1a22]/85 dark:hover:bg-[#2a2a36] dark:text-white border border-black/10 dark:border-white/15 items-center justify-center cursor-pointer shadow-lg transition-colors"
        >
          <ChevronLeft className="w-5 h-5 rtl:rotate-180" />
        </button>
      )}

      {onNextWallpaper && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onNextWallpaper();
          }}
          aria-label="Next wallpaper"
          className="hidden md:flex fixed end-4 top-1/2 -translate-y-1/2 z-[60] w-11 h-11 rounded-full bg-white/90 hover:bg-white text-[#111115] dark:bg-[#1a1a22]/85 dark:hover:bg-[#2a2a36] dark:text-white border border-black/10 dark:border-white/15 items-center justify-center cursor-pointer shadow-lg transition-colors"
        >
          <ChevronRight className="w-5 h-5 rtl:rotate-180" />
        </button>
      )}

      {/* Scrollable Pinterest-Style Modal Container */}
      <div
        ref={modalScrollRef}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="w-full h-full overflow-y-auto custom-scrollbar px-3 sm:px-6 py-4 sm:py-8"
      >
        <div className="max-w-5xl mx-auto space-y-8 pb-12">
          {/* Primary Pin Card: Image (left/top) + Action Panel (right/bottom) */}
          <div className="rounded-3xl bg-white dark:bg-[#121216] border border-[#e4e4e7] dark:border-[#24242d] overflow-hidden shadow-2xl grid grid-cols-1 lg:grid-cols-12">
            {/* Sharp Preview Area */}
            <div className="lg:col-span-7 bg-[#f1f1f4] dark:bg-[#09090b] flex flex-col items-center justify-center p-3 sm:p-5 relative min-h-[300px] sm:min-h-[420px]">
              {!imageLoaded && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <Loader2 className="w-6 h-6 animate-spin text-[#62626d] dark:text-[#a1a1aa]" />
                </div>
              )}

              {previewMode === 'phone' ? (
                <div className="w-[230px] sm:w-[255px] aspect-[9/19.5] rounded-[34px] border-[6px] border-[#272730] bg-black overflow-hidden shadow-2xl relative">
                  <div className="absolute top-2 left-1/2 -translate-x-1/2 w-16 h-4 rounded-full bg-black z-10" />
                  {modalImgSrc && (
                    <img
                      src={modalImgSrc}
                      alt={wallpaper.title}
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onLoad={() => setImageLoaded(true)}
                      onError={() => {
                        if (modalSrcIdx + 1 < modalCandidates.length) setModalSrcIdx((i) => i + 1);
                      }}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
              ) : previewMode === 'desktop' ? (
                <div className="w-full max-w-lg aspect-[16/9] rounded-xl border-[6px] border-[#272730] bg-black overflow-hidden shadow-2xl">
                  {modalImgSrc && (
                    <img
                      src={modalImgSrc}
                      alt={wallpaper.title}
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onLoad={() => setImageLoaded(true)}
                      onError={() => {
                        if (modalSrcIdx + 1 < modalCandidates.length) setModalSrcIdx((i) => i + 1);
                      }}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
              ) : (
                <div className="relative flex items-center justify-center max-w-full">
                  {!imageLoaded && cachedThumbPreview && (
                    <img
                      src={cachedThumbPreview}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      className="max-h-[72vh] w-auto max-w-full rounded-2xl object-contain"
                    />
                  )}
                  {modalImgSrc && (
                    <img
                      src={modalImgSrc}
                      alt={wallpaper.title}
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onLoad={() => setImageLoaded(true)}
                      onError={() => {
                        if (modalSrcIdx + 1 < modalCandidates.length) setModalSrcIdx((i) => i + 1);
                      }}
                      className={`max-h-[72vh] w-auto max-w-full rounded-2xl object-contain transition-opacity duration-150 ${
                        !imageLoaded && cachedThumbPreview ? 'absolute inset-0 m-auto opacity-0' : imageLoaded ? 'opacity-100' : 'opacity-0'
                      }`}
                    />
                  )}
                </div>
              )}

              {/* Subtle Preview Mode Switch */}
              <div className="mt-3 flex items-center gap-1 p-1 rounded-full bg-white dark:bg-[#17171d] border border-[#e4e4e7] dark:border-[#262630]">
                <button
                  type="button"
                  onClick={() => setPreviewMode('raw')}
                  className={`px-3 py-1 rounded-full text-[11px] font-medium cursor-pointer transition-colors ${
                    previewMode === 'raw' ? 'bg-[#111115] text-white dark:bg-[#f4f4f6] dark:text-[#0b0b0d]' : 'text-[#62626d] hover:text-[#111115] dark:text-[#a1a1aa] dark:hover:text-white'
                  }`}
                >
                  {isAr ? 'أصلي' : 'Full'}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('phone')}
                  className={`px-3 py-1 rounded-full text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                    previewMode === 'phone' ? 'bg-[#111115] text-white dark:bg-[#f4f4f6] dark:text-[#0b0b0d]' : 'text-[#62626d] hover:text-[#111115] dark:text-[#a1a1aa] dark:hover:text-white'
                  }`}
                >
                  <Smartphone className="w-3 h-3" />
                  <span>9:16</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('desktop')}
                  className={`px-3 py-1 rounded-full text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                    previewMode === 'desktop' ? 'bg-[#111115] text-white dark:bg-[#f4f4f6] dark:text-[#0b0b0d]' : 'text-[#62626d] hover:text-[#111115] dark:text-[#a1a1aa] dark:hover:text-white'
                  }`}
                >
                  <Monitor className="w-3 h-3" />
                  <span>16:9</span>
                </button>
              </div>
            </div>

            {/* Right / Bottom Action Panel */}
            <div className="lg:col-span-5 p-5 sm:p-7 flex flex-col justify-between gap-6 border-t lg:border-t-0 lg:border-s border-[#e4e4e7] dark:border-[#22222b]">
              <div className="space-y-5">
                {/* Top Action Icons + Primary Download Pill */}
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => onToggleFavorite(wallpaper.id, e)}
                      aria-label={isFavorite ? 'Remove from saved' : 'Save wallpaper'}
                      className={`w-10 h-10 rounded-full flex items-center justify-center cursor-pointer transition-colors border ${
                        isFavorite
                          ? 'bg-[#e11d48] text-white border-[#e11d48]'
                          : 'bg-[#f1f1f4] hover:bg-[#e4e4e7] text-[#111115] border-[#e4e4e7] dark:bg-[#1a1a22] dark:hover:bg-[#252530] dark:text-[#f4f4f6] dark:border-[#2c2c38]'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
                    </button>

                    <button
                      type="button"
                      onClick={handleCopyLink}
                      aria-label={isAr ? 'نسخ الرابط' : 'Copy link'}
                      title={isAr ? 'نسخ الرابط' : 'Copy link'}
                      className="h-10 px-3.5 rounded-full bg-[#f1f1f4] hover:bg-[#e4e4e7] text-[#111115] border border-[#e4e4e7] dark:bg-[#1a1a22] dark:hover:bg-[#252530] dark:text-[#f4f4f6] dark:border-[#2c2c38] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                    >
                      {copiedLink ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                          <span>{isAr ? 'تم النسخ' : 'Copied'}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>{isAr ? 'نسخ الرابط' : 'Copy link'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Title & Clean Resolution Info */}
                <div className="space-y-2">
                  <h2 className="text-lg sm:text-xl font-bold text-[#111115] dark:text-[#f4f4f6] leading-snug">
                    {wallpaper.title || 'PixelDrop 4K Wallpaper'}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#62626d] dark:text-[#a1a1aa] tabular-nums">
                    <span className="text-[#111115] dark:text-[#f4f4f6] font-medium">{badgeLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {wallpaper.width} × {wallpaper.height} px
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{wallpaper.category}</span>
                  </div>
                </div>

                {/* Primary Original-Quality Download Control + Resolution Picker */}
                <div className="space-y-2 relative">
                  <div className="flex items-stretch gap-2">
                    {isSponsorUnlocked() ? (
                      <button
                        type="button"
                        onClick={() => handleDownload(selectedResolution)}
                        disabled={downloadingRes !== null}
                        className="flex-1 h-12 px-5 rounded-full bg-[#e11d48] hover:bg-[#f43f5e] disabled:opacity-75 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer shadow-lg transition-colors"
                      >
                        {downloadingRes !== null ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>{downloadFeedback || (isAr ? 'جاري التحميل...' : 'Downloading...')}</span>
                          </>
                        ) : (
                          <>
                            <Download className="w-4 h-4 stroke-[2.2]" />
                            <span>
                              {downloadFeedback || (isAr ? 'تحميل الجودة الأصلية' : 'Download Original')}
                            </span>
                          </>
                        )}
                      </button>
                    ) : (
                      <a
                        href={MONETAG_DIRECT_LINK}
                        target="_blank"
                        rel="noopener noreferrer sponsored"
                        onClick={() => handleDownload(selectedResolution)}
                        className="flex-1 h-12 px-5 rounded-full bg-[#e11d48] hover:bg-[#f43f5e] text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer shadow-lg transition-colors"
                      >
                        <Download className="w-4 h-4 stroke-[2.2]" />
                        <span>
                          {downloadFeedback || (isAr ? 'تحميل الجودة الأصلية' : 'Download Original')}
                        </span>
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() => setShowResMenu((v) => !v)}
                      aria-label="Choose resolution"
                      className="w-12 h-12 rounded-full bg-[#f1f1f4] hover:bg-[#e4e4e7] text-[#111115] border border-[#e4e4e7] dark:bg-[#1a1a22] dark:hover:bg-[#252530] dark:text-[#f4f4f6] dark:border-[#2c2c38] flex items-center justify-center cursor-pointer transition-colors shrink-0"
                    >
                      <ChevronDown className={`w-4 h-4 transition-transform ${showResMenu ? 'rotate-180' : ''}`} />
                    </button>
                  </div>

                  {showResMenu && (
                    <div className="w-full rounded-2xl bg-white dark:bg-[#18181f] border border-[#e4e4e7] dark:border-[#2a2a35] overflow-hidden shadow-xl divide-y divide-[#e4e4e7] dark:divide-[#23232c]">
                      {resolutionOptions.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setSelectedResolution(opt.id);
                            handleDownload(opt.id);
                          }}
                          className="w-full px-4 py-2.5 flex items-center justify-between text-start hover:bg-[#f4f4f6] dark:hover:bg-[#22222c] cursor-pointer transition-colors"
                        >
                          <div>
                            <div className="text-xs font-semibold text-[#111115] dark:text-[#f4f4f6]">{opt.label}</div>
                            <div className="text-[11px] font-mono text-[#62626d] dark:text-[#a1a1aa] tabular-nums">{opt.sub}</div>
                          </div>
                          {selectedResolution === opt.id && (
                            <Check className="w-4 h-4 text-[#e11d48] shrink-0" />
                          )}
                        </button>
                      ))}
                    </div>
                  )}

                  <p className="text-[11px] text-[#62626d] dark:text-[#71717a] text-center">
                    {isAr
                      ? 'تحميل مجاني بدقة عالية · متوافق مع الهاتف والحاسوب'
                      : 'Free high-resolution download · Original master quality'}
                  </p>
                </div>

                {/* Clickable Tags */}
                {displayTags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {displayTags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => {
                          onTagClick(tag);
                          onClose();
                        }}
                        className="px-3 py-1 rounded-full bg-[#f1f1f4] hover:bg-[#e4e4e7] text-[#27272a] border border-[#e4e4e7] dark:bg-[#1a1a22] dark:hover:bg-[#262632] dark:text-[#d4d4d8] dark:hover:text-white dark:border-[#282833] text-xs cursor-pointer transition-colors"
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-[#e4e4e7] dark:border-[#22222b] flex items-center justify-between text-xs text-[#62626d] dark:text-[#71717a]">
                <span className="truncate">
                  {/wallhaven|pexels|pixabay|unsplash/i.test(wallpaper.authorName || '')
                    ? 'PixelDrop Studio'
                    : wallpaper.authorName || 'PixelDrop Studio'}
                </span>
                <span className="font-mono">{wallpaper.source}</span>
              </div>
            </div>
          </div>

          {/* "More like this" Masonry Grid */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2 px-1">
              <h3 className="text-base sm:text-lg font-bold text-white">
                {isAr ? 'المزيد مثل هذه الخلفية' : 'More like this'}
              </h3>
              {relatedQueryLabel && (
                <span className="text-xs text-[#d4d4d8] truncate max-w-[50%]">
                  {relatedQueryLabel}
                </span>
              )}
            </div>

            {isLoadingRelated ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
                {[
                  'aspect-[9/16]', 'aspect-[4/3]', 'aspect-[3/4]', 'aspect-[16/9]',
                  'aspect-[3/4]', 'aspect-[9/16]', 'aspect-[16/9]', 'aspect-[2/3]',
                ].map((cls, i) => (
                  <div
                    key={i}
                    className={`w-full ${cls} rounded-2xl bg-white/10 dark:bg-[#18181f] border border-white/10 dark:border-[#202028]`}
                  />
                ))}
              </div>
            ) : relatedWallpapers.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 items-start">
                {relatedCols.map((colItems, colIdx) => (
                  <div key={colIdx} className="flex flex-col gap-2.5 sm:gap-3 min-w-0">
                    {colItems.map((relWp) => {
                      const relSrc =
                        toPinterestGridThumb(relWp.thumbUrl || relWp.thumbnail || relWp.imageUrl) ||
                        relWp.fullUrl ||
                        relWp.url ||
                        null;
                      const relRatio = `${Math.max(relWp.width || 9, 1)} / ${Math.max(relWp.height || 16, 1)}`;
                      return (
                        <button
                          key={relWp.id}
                          type="button"
                          onClick={() => {
                            if (onSelectWallpaper) onSelectWallpaper(relWp);
                          }}
                          className="group relative block w-full rounded-2xl overflow-hidden bg-white/10 dark:bg-[#18181f] cursor-pointer text-start focus-visible:outline-2 focus-visible:outline-[#e11d48]"
                          style={{ aspectRatio: relRatio }}
                        >
                          {relSrc && (
                            <img
                              src={relSrc}
                              alt={relWp.title}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                const img = e.currentTarget;
                                if (!img.dataset.proxied && relSrc.startsWith('http')) {
                                  img.dataset.proxied = '1';
                                  img.src = `/api/image-proxy?url=${encodeURIComponent(relSrc)}`;
                                }
                              }}
                              className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                            />
                          )}
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors pointer-events-none" />
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#d4d4d8] px-1">
                {isAr ? 'لا توجد اقتراحات مشابهة حالياً.' : 'No similar wallpapers found right now.'}
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
