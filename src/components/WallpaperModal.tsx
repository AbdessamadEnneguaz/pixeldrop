import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Download,
  Share2,
  Check,
  Monitor,
  Smartphone,
  Tablet,
  Heart,
  Tag,
  ExternalLink,
  Sparkles,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  Clock,
  Sliders,
  Keyboard,
  ChevronDown,
  ShieldCheck,
  Laptop,
  Terminal,
  HelpCircle,
} from 'lucide-react';
import { Wallpaper, DownloadResolution } from '../types';
import { CowboyHatIcon, CompassRoseIcon } from './WesternMotifs';
import {
  buildPinterestShareUrl,
  convertBlobToPhoneSafeJpeg,
  downloadWallpaperDirectly,
  getDefaultDownloadResolution,
  getDetectedScreenSize,
  getOriginalHighResUrl,
  getPhoneSafeFallbackUrl,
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

interface WallpaperModalProps {
  wallpaper: Wallpaper | null;
  initialPreviewMode?: 'raw' | 'phone' | 'desktop';
  isFavorite: boolean;
  onClose: () => void;
  onToggleFavorite: (id: string, e: React.MouseEvent) => void;
  onTagClick: (tag: string) => void;
  onOpenPrivacyModal: () => void;
  onSelectWallpaper?: (wallpaper: Wallpaper) => void;
  categoryWallpapers?: Wallpaper[];
  categoryName?: string;
  onNextWallpaper?: () => void;
  onPrevWallpaper?: () => void;
}

const STOP_WORDS = new Set([
  'wallpaper', 'wallpapers', '4k', 'ultra', 'hd', 'fond', "d'écran", 'decran',
  'free', 'gratuit', 'background', 'backgrounds', 'photo', 'image', 'curated', 'by',
  'high', 'resolution', 'desktop', 'mobile', 'for', 'and', 'the', 'pexels', 'wallhaven',
  'unsplash', 'pixabay', 'artist', 'creator', 'illustration', 'collection', 'setup'
]);

function extractKeywords(wp: Wallpaper): string {
  if (!wp) return '4k';
  const words = (wp.title || '')
    .toLowerCase()
    .replace(/[^a-zA-Z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));

  if (words.length > 0) return words.slice(0, 2).join(' ');
  if (wp.tags && wp.tags.length > 0) {
    const candidateTag = wp.tags.find((t) => !STOP_WORDS.has(t.toLowerCase()) && t.length > 2);
    if (candidateTag) return candidateTag;
  }
  if (wp.category && wp.category !== 'all') return wp.category;
  return 'cyberpunk';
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
  const [downloadingRes, setDownloadingRes] = useState<DownloadResolution | null>(null);
  const [downloadStatus, setDownloadStatus] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [hasWebShare, setHasWebShare] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [previewMode, setPreviewMode] = useState<'raw' | 'phone' | 'desktop'>(initialPreviewMode);
  const modalImgRef = useRef<HTMLImageElement | null>(null);

  const modalCandidates = React.useMemo(() => {
    if (!wallpaper) return [];
    const primaryFull = wallpaper.fullUrl || wallpaper.url || wallpaper.rawSrc?.large2x;
    const primaryThumb = wallpaper.rawSrc?.large || wallpaper.thumbUrl || wallpaper.imageUrl || wallpaper.rawSrc?.medium;
    const ordered: string[] = [];
    const preferFastPreview = isAndroidWebView() || isMobileDevice();

    const first = preferFastPreview ? primaryThumb : primaryFull;
    const second = preferFastPreview ? primaryFull : primaryThumb;

    if (first && first.startsWith('http')) {
      const proxied = `/api/image-proxy?url=${encodeURIComponent(first)}`;
      if (first.includes('pixabay.com/get/')) {
        ordered.push(proxied);
        ordered.push(first);
      } else {
        ordered.push(first);
        ordered.push(proxied);
      }
    }
    if (second && second.startsWith('http') && second !== first) {
      const proxied = `/api/image-proxy?url=${encodeURIComponent(second)}`;
      if (second.includes('pixabay.com/get/')) {
        ordered.push(proxied);
        ordered.push(second);
      } else {
        ordered.push(second);
        ordered.push(proxied);
      }
    }

    return Array.from(new Set(ordered));
  }, [
    wallpaper?.id,
    wallpaper?.fullUrl,
    wallpaper?.url,
    wallpaper?.imageUrl,
    wallpaper?.thumbUrl,
    wallpaper?.rawSrc?.large2x,
    wallpaper?.rawSrc?.large,
    wallpaper?.rawSrc?.medium,
  ]);

  const [modalSrcIdx, setModalSrcIdx] = useState(0);
  const modalImgSrc = modalCandidates[modalSrcIdx] || null;

  const [selectedResolution, setSelectedResolution] = useState<DownloadResolution>(() =>
    getDefaultDownloadResolution()
  );
  const [showResDropdown, setShowResDropdown] = useState(false);
  const [showDesktopModal, setShowDesktopModal] = useState(false);
  const [isSettingPhone, setIsSettingPhone] = useState(false);
  const [phoneActionFeedback, setPhoneActionFeedback] = useState<string | null>(null);
  const [desktopActionFeedback, setDesktopActionFeedback] = useState<string | null>(null);
  const [pendingSponsoredAction, setPendingSponsoredAction] = useState<
    | { type: 'download'; resolution: DownloadResolution }
    | { type: 'phone' }
    | { type: 'desktop-bat' }
    | null
  >(null);

  const detectedScreen = getDetectedScreenSize();
  const nativeTier = getResolutionTier(wallpaper?.width || 0, wallpaper?.height || 0);
  const desktopCropLabel = nativeTier.is4K
    ? '3840 × 2160 UHD Crop'
    : nativeTier.is2K
    ? '2560 × 1440 QHD Crop'
    : '1920 × 1080 Full HD Crop';

  const resolutionLabelMap: Record<DownloadResolution, string> = {
    screen: `Exact Size (${detectedScreen.label})`,
    mobile: 'Mobile HD',
    fhd: 'Full HD 1080p',
    qhd: nativeTier.is2K ? 'QHD 2K' : 'Original Full HD',
    original: nativeTier.originalLabel,
    desktop: 'Desktop 16:9',
    tablet: 'Tablet 4:3',
    '4k': nativeTier.is4K ? 'Ultra HD 4K' : nativeTier.originalLabel,
  };

  useEffect(() => {
    setHasWebShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
  }, []);

  useEffect(() => {
    if (!wallpaper) return;
    const tier = getResolutionTier(wallpaper.width, wallpaper.height);
    setSelectedResolution((prev) => {
      if ((prev === 'qhd' && !tier.is2K) || (prev === '4k' && !tier.is4K)) {
        return 'original';
      }
      return prev;
    });
  }, [wallpaper?.id, wallpaper?.width, wallpaper?.height]);

  useEffect(() => {
    setPreviewMode(initialPreviewMode);
  }, [initialPreviewMode, wallpaper?.id]);

  // Slideshow Mode State
  const [isSlideshowActive, setIsSlideshowActive] = useState(false);
  const [slideshowDelay, setSlideshowDelay] = useState<number>(4);
  const [slideshowProgress, setSlideshowProgress] = useState(0);
  const [showSlideshowSettings, setShowSlideshowSettings] = useState(false);

  // Keyboard navigation & gestures
  const [showKeyboardHelper, setShowKeyboardHelper] = useState(false);
  const [keyNavIndicator, setKeyNavIndicator] = useState<'left' | 'right' | null>(null);
  const [ariaAnnouncement, setAriaAnnouncement] = useState<string>('');

  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
    touchStartYRef.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartXRef.current;
    const deltaY = e.changedTouches[0].clientY - touchStartYRef.current;

    if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY) * 1.3) {
      if (deltaX < 0 && onNextWallpaper) {
        setKeyNavIndicator('right');
        setTimeout(() => setKeyNavIndicator(null), 400);
        onNextWallpaper();
      } else if (deltaX > 0 && onPrevWallpaper) {
        setKeyNavIndicator('left');
        setTimeout(() => setKeyNavIndicator(null), 400);
        onPrevWallpaper();
      }
    }
    touchStartXRef.current = null;
    touchStartYRef.current = null;
  };

  // Related wallpapers
  const [relatedWallpapers, setRelatedWallpapers] = useState<Wallpaper[]>([]);
  const [isLoadingRelated, setIsLoadingRelated] = useState(false);
  const [relatedKeyword, setRelatedKeyword] = useState('');

  // Keyboard Navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = (document.activeElement?.tagName || '').toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea') return;

      if (e.key === 'Escape') {
        if (pendingSponsoredAction) setPendingSponsoredAction(null);
        else if (showKeyboardHelper) setShowKeyboardHelper(false);
        else if (showSlideshowSettings) setShowSlideshowSettings(false);
        else if (showResDropdown) setShowResDropdown(false);
        else onClose();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (onNextWallpaper) {
          setKeyNavIndicator('right');
          setTimeout(() => setKeyNavIndicator(null), 400);
          onNextWallpaper();
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (onPrevWallpaper) {
          setKeyNavIndicator('left');
          setTimeout(() => setKeyNavIndicator(null), 400);
          onPrevWallpaper();
        }
      } else if (e.key === ' ' || e.code === 'Space') {
        if (activeTag !== 'button') {
          e.preventDefault();
          setIsSlideshowActive((prev) => !prev);
        }
      } else if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        setShowKeyboardHelper((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, onNextWallpaper, onPrevWallpaper, showKeyboardHelper, showSlideshowSettings, showResDropdown]);

  useEffect(() => {
    if (wallpaper) {
      setAriaAnnouncement(`Displaying wallpaper: ${wallpaper.title} by ${wallpaper.authorName}`);
    }
  }, [wallpaper?.id]);

  useEffect(() => {
    if (!isSlideshowActive || !wallpaper || !onNextWallpaper) {
      setSlideshowProgress(0);
      return;
    }
    const intervalMs = 100;
    const totalMs = slideshowDelay * 1000;
    let elapsedMs = 0;

    const timer = setInterval(() => {
      elapsedMs += intervalMs;
      const progressPercent = Math.min(100, (elapsedMs / totalMs) * 100);
      setSlideshowProgress(progressPercent);

      if (elapsedMs >= totalMs) {
        elapsedMs = 0;
        setSlideshowProgress(0);
        onNextWallpaper();
      }
    }, intervalMs);

    return () => clearInterval(timer);
  }, [isSlideshowActive, slideshowDelay, wallpaper?.id, onNextWallpaper]);

  useEffect(() => {
    setImageLoaded(false);
    setModalSrcIdx(0);
    setShowResDropdown(false);
    setPendingSponsoredAction(null);
  }, [wallpaper?.id, wallpaper?.fullUrl, wallpaper?.url, wallpaper?.imageUrl]);

  useEffect(() => {
    const img = modalImgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setImageLoaded(true);
    }
  }, [modalImgSrc, previewMode]);

  // Modal stall watchdog: if 4K CDN URL stalls > 9s, immediately advance to /api/image-proxy or crisp thumbnail fallback
  useEffect(() => {
    if (imageLoaded || !modalImgSrc) return;
    const timer = window.setTimeout(() => {
      if (modalSrcIdx + 1 < modalCandidates.length) {
        setModalSrcIdx((i) => i + 1);
      } else {
        setImageLoaded(true);
      }
    }, 9000);
    return () => window.clearTimeout(timer);
  }, [imageLoaded, modalImgSrc, modalSrcIdx, modalCandidates.length]);

  // Fetch related wallpapers
  useEffect(() => {
    if (!wallpaper) return;
    const keyword = extractKeywords(wallpaper);
    setRelatedKeyword(keyword);
    setIsLoadingRelated(true);

    let isMounted = true;
    const fetchRelated = async () => {
      try {
        const res = await fetch(`/api/wallpapers?query=${encodeURIComponent(keyword)}&per_page=12`);
        if (res.ok) {
          const data = await res.json();
          let items: Wallpaper[] = [];
          if (data.wallpapers && data.wallpapers.length > 0) {
            items = data.wallpapers.map((w: any) => {
              const wWidth = Number(w.width) || 1920;
              const wHeight = Number(w.height) || 1080;
              const wTitle = sanitizeWallpaperTitle(w.title || keyword, wWidth, wHeight);
              const wCat = inferCategoryFromText(`${wTitle} ${w.category || ''}`, wallpaper.category);
              return {
                id: w.id,
                url: w.fullUrl || w.url,
                thumbnail: w.thumbUrl || w.thumbnail,
                fullUrl: w.fullUrl || w.url,
                thumbUrl: w.thumbUrl || w.thumbnail,
                imageUrl: w.thumbUrl || w.thumbnail,
                title: wTitle,
                authorName: /wallhaven|pexels|pixabay|unsplash/i.test(w.authorName || '')
                  ? 'PixelDrop Studio'
                  : w.authorName || 'PixelDrop Studio',
                authorProfile: '',
                authorLink: '',
                category: wCat as any,
                width: wWidth,
                height: wHeight,
                tags: [keyword, wCat],
                description: `Related wallpaper for ${keyword} on PixelDrop`,
                source: w.source || 'pexels',
                views: 1200,
                downloads: 400,
                likes: 90,
                orientation: wWidth >= wHeight ? 'landscape' : 'portrait',
              };
            });
          }
          const filtered = items.filter((item) => item.id !== wallpaper.id && item.url !== wallpaper.url);
          if (isMounted) {
            if (filtered.length > 0) {
              setRelatedWallpapers(filtered.slice(0, 8));
            } else {
              const fallbackRes = await fetchAggregatedWallpapers(1, 8, wallpaper.category, keyword);
              const fbFiltered = fallbackRes.wallpapers.filter((w) => w.id !== wallpaper.id);
              setRelatedWallpapers(fbFiltered.slice(0, 8));
            }
          }
        }
      } catch {
        // Silently handle
      } finally {
        if (isMounted) setIsLoadingRelated(false);
      }
    };

    fetchRelated();
    return () => {
      isMounted = false;
    };
  }, [wallpaper?.id, wallpaper?.title, wallpaper?.category]);

  if (!wallpaper) return null;

  const executeDownload = async (resolution: DownloadResolution) => {
    if (downloadingRes !== null) return;
    setDownloadingRes(resolution);
    setShowResDropdown(false);
    setDownloadStatus(
      resolution === 'original'
        ? `Downloading ${nativeTier.originalLabel} (${wallpaper.width}×${wallpaper.height})...`
        : `Preparing ${resolutionLabelMap[resolution]}...`
    );

    try {
      await downloadWallpaperDirectly(wallpaper, resolution, (status) => {
        setDownloadStatus(status);
      });
    } catch (err) {
      console.error('Download error:', err);
      setDownloadStatus('Download error, please retry.');
    } finally {
      setTimeout(() => {
        setDownloadingRes(null);
        setDownloadStatus('');
      }, 2000);
    }
  };

  const handleDownload = (resolution: DownloadResolution) => {
    setShowResDropdown(false);
    if (!isSponsorUnlocked()) {
      setPendingSponsoredAction({ type: 'download', resolution });
      return;
    }
    void executeDownload(resolution);
  };

  // Helper to ensure an image is converted to a 100% valid <= 1920px baseline JPEG readable by all phone galleries
  const preparePhoneJpegBlob = async (targetUrl: string): Promise<Blob> => {
    const response = await fetch(targetUrl);
    if (!response.ok) throw new Error(`Fetch failed with status ${response.status}`);
    const rawBlob = await response.blob();
    return convertBlobToPhoneSafeJpeg(rawBlob, 2560);
  };

  const handleShare = async () => {
    if (!wallpaper) return;
    const shareUrl = `${window.location.origin}?wallpaper=${wallpaper.id}`;
    const shareTitle = displayTitle
      ? `${displayTitle} - ${nativeTier.shortLabel} Wallpaper`
      : `${nativeTier.shortLabel} Wallpaper on PixelDrop`;
    const shareText = `Check out "${displayTitle || 'Wallpaper'}" (${nativeTier.shortLabel}) by ${wallpaper.authorName} on PixelDrop!`;

    // 1. Try Web Share API (native mobile share sheet with "Use as Wallpaper" / "Add to Home Screen")
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      setIsSharing(true);
      setShareFeedback('Opening share sheet...');

      try {
        let fileShared = false;
        const cleanId = String(wallpaper.id || 'wallpaper').replace(
          /^pexels-|^pixabay-|^wallhaven-|^unsplash-|^pinterest-rss-|^pinterest-/,
          ''
        );
        const highResUrl = getOriginalHighResUrl(wallpaper, 'mobile') || wallpaper.url;
        const proxyUrl = `/api/download?url=${encodeURIComponent(highResUrl)}&filename=${encodeURIComponent(`PixelDrop-Share-${cleanId}.jpg`)}`;

        // On mobile devices, share a guaranteed standard JPEG File object
        if (typeof navigator.canShare === 'function' && highResUrl) {
          try {
            const jpegBlob = await preparePhoneJpegBlob(proxyUrl);
            const file = new File([jpegBlob], `PixelDrop-Share-${cleanId}.jpg`, {
              type: 'image/jpeg',
            });

            if (navigator.canShare({ files: [file] })) {
              await navigator.share({
                title: shareTitle,
                text: shareText,
                url: shareUrl,
                files: [file],
              });
              fileShared = true;
              setShareFeedback('Shared successfully!');
              setTimeout(() => setShareFeedback(null), 2500);
              return;
            }
          } catch (fileErr: any) {
            if (fileErr?.name === 'AbortError') return;
          }
        }

        if (!fileShared) {
          await navigator.share({
            title: shareTitle,
            text: shareText,
            url: shareUrl,
          });
          setShareFeedback('Shared successfully!');
          setTimeout(() => setShareFeedback(null), 2500);
          return;
        }
      } catch (err: any) {
        if (err?.name === 'AbortError') {
          setShareFeedback(null);
          return;
        }
        console.warn('Web Share failed, falling back to clipboard:', err);
      } finally {
        setIsSharing(false);
      }
    }

    // 2. Fallback to copying direct link to clipboard
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const input = document.createElement('input');
        input.value = shareUrl;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setCopiedLink(true);
      setShareFeedback('Link copied to clipboard!');
      setTimeout(() => {
        setCopiedLink(false);
        setShareFeedback(null);
      }, 2500);
    } catch (e) {
      console.error('Failed to copy share link:', e);
      setShareFeedback('Could not copy link');
      setTimeout(() => setShareFeedback(null), 2000);
    }
  };

  const handleCopyShareLink = handleShare;

  const executeSetAsPhoneWallpaper = async () => {
    if (!wallpaper) return;
    setIsSettingPhone(true);
    setPhoneActionFeedback('Preparing universal phone format...');

    const cleanId = String(wallpaper.id || 'wallpaper').replace(
      /^pexels-|^pixabay-|^wallhaven-|^unsplash-|^pinterest-rss-|^pinterest-/,
      '',
    );
    const highResUrl = getOriginalHighResUrl(wallpaper, 'mobile') || wallpaper.url;
    const fallbackUrl = getPhoneSafeFallbackUrl(wallpaper);
    const fallbackParam = fallbackUrl && fallbackUrl !== highResUrl ? `&fallback=${encodeURIComponent(fallbackUrl)}` : '';
    const filename = `PixelDrop-Phone-HD-${cleanId}.jpg`;
    const proxyUrl = `/api/download?url=${encodeURIComponent(highResUrl)}${fallbackParam}&mobile=1&filename=${encodeURIComponent(filename)}`;

    try {
      // 1. Fetch and resize to <= 1920px Baseline JPEG (fixes 4K phone wallpaper crashes)
      setPhoneActionFeedback('Optimizing for your phone screen...');
      const jpegBlob = await preparePhoneJpegBlob(proxyUrl);
      const phoneFile = new File([jpegBlob], filename, {
        type: 'image/jpeg',
        lastModified: Date.now(),
      });

      // 2. Try Web Share API with verified phone-sized JPEG File
      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [phoneFile] })
      ) {
        try {
          setPhoneActionFeedback('Opening system wallpaper sheet...');
          await navigator.share({
            title: wallpaper.title || 'HD Phone Wallpaper',
            text: 'Set as Wallpaper',
            files: [phoneFile],
          });
          setPhoneActionFeedback('Success! Applied as wallpaper.');
          setTimeout(() => setPhoneActionFeedback(null), 4000);
          return;
        } catch (shareErr: any) {
          if (shareErr?.name === 'AbortError') {
            setPhoneActionFeedback(null);
            return;
          }
          // Fall through cleanly to direct verified JPEG gallery save if share sheet was blocked (e.g. tab switch)
        }
      }

      // 3. Inside Android APK WebView, <a download href="blob:..."> is silently ignored — open real HTTPS proxy URL
      if (isAndroidWebView()) {
        setPhoneActionFeedback('Opening direct download...');
        const absoluteProxyUrl = `${window.location.origin}${proxyUrl}`;
        const extLink = document.createElement('a');
        extLink.href = absoluteProxyUrl;
        extLink.target = '_blank';
        extLink.rel = 'noopener noreferrer';
        extLink.style.display = 'none';
        document.body.appendChild(extLink);
        extLink.click();
        document.body.removeChild(extLink);
        setPhoneActionFeedback('Download started! Open Gallery → "Set as Wallpaper"');
        setTimeout(() => setPhoneActionFeedback(null), 5000);
        return;
      }

      // Direct Native Download of verified <= 1920px JPEG file on standard browsers
      setPhoneActionFeedback('Saving phone-ready HD JPEG to Gallery...');
      const blobUrl = URL.createObjectURL(phoneFile);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);

      setPhoneActionFeedback('Saved to Gallery! Open & tap "Set as Wallpaper"');
      setTimeout(() => setPhoneActionFeedback(null), 5000);
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        setPhoneActionFeedback(null);
        return;
      }
      console.warn('Set as phone wallpaper fallback to proxy download:', err);
      try {
        await downloadWallpaperDirectly(wallpaper, 'mobile', (status) => setPhoneActionFeedback(status));
        setPhoneActionFeedback('Saved! Open Gallery -> "Set as Wallpaper"');
        setTimeout(() => setPhoneActionFeedback(null), 4500);
      } catch {
        setPhoneActionFeedback('Download failed, please retry.');
        setTimeout(() => setPhoneActionFeedback(null), 3000);
      }
    } finally {
      setIsSettingPhone(false);
    }
  };

  const handleSetAsPhoneWallpaper = () => {
    if (!wallpaper) return;
    if (!isSponsorUnlocked()) {
      setPendingSponsoredAction({ type: 'phone' });
      return;
    }
    void executeSetAsPhoneWallpaper();
  };

  const executeDownloadWindowsWallpaperBat = () => {
    if (!wallpaper) return;
    const rawMasterUrl = getOriginalHighResUrl(wallpaper, 'desktop') || wallpaper.fullUrl || wallpaper.url || wallpaper.imageUrl;
    const sanitizedTitle = (wallpaper.title || 'wallpaper').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 30);
    const originUrl = typeof window !== 'undefined' ? window.location.origin : '';
    const pixelDropDownloadUrl = originUrl
      ? `${originUrl}/api/download?url=${encodeURIComponent(rawMasterUrl)}&filename=${encodeURIComponent(`PixelDrop-${sanitizedTitle}.jpg`)}`
      : rawMasterUrl;

    // Auto-setter Windows Batch script using PowerShell Win32 SystemParametersInfo
    const batContent = `@echo off
chcp 65001 >nul
title PixelDrop - Setting Desktop Wallpaper
cls
echo ========================================================
echo   PixelDrop ${nativeTier.shortLabel} Wallpaper Auto-Setter
echo ========================================================
echo.
echo [1/2] Downloading ${nativeTier.shortLabel} wallpaper from PixelDrop...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ProgressPreference = 'SilentlyContinue'; $dest = [System.IO.Path]::Combine($env:TEMP, 'pixeldrop_${sanitizedTitle}.jpg'); Invoke-WebRequest -Uri '${pixelDropDownloadUrl}' -OutFile $dest; $code = @'
using System;
using System.Runtime.InteropServices;
public class WinWallpaper {
    [DllImport(\\"user32.dll\\", CharSet = CharSet.Auto)]
    public static extern int SystemParametersInfo(int uAction, int uParam, string lpvParam, int fuWinIni);
}
'@; Add-Type -TypeDefinition $code; [WinWallpaper]::SystemParametersInfo(0x0014, 0, $dest, 0x01 | 0x02); Write-Host '[2/2] Wallpaper applied successfully!';"
echo.
echo ========================================================
echo   Success! Your Windows desktop wallpaper has been updated.
echo ========================================================
timeout /t 3 >nul
exit
`;

    const blob = new Blob([batContent], { type: 'application/bat;charset=utf-8' });
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = `Set-Desktop-Wallpaper-${sanitizedTitle}.bat`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(blobUrl);

    setDesktopActionFeedback('Script downloaded! Double-click to set desktop.');
    setTimeout(() => setDesktopActionFeedback(null), 5000);
  };

  const handleDownloadWindowsWallpaperBat = () => {
    if (!wallpaper) return;
    if (!isSponsorUnlocked()) {
      setShowDesktopModal(false);
      setPendingSponsoredAction({ type: 'desktop-bat' });
      return;
    }
    executeDownloadWindowsWallpaperBat();
  };

  const handleConfirmSponsoredAction = () => {
    const action = pendingSponsoredAction;
    markSponsorUnlocked();
    setPendingSponsoredAction(null);
    if (!action) return;

    if (action.type === 'download') {
      void executeDownload(action.resolution);
    } else if (action.type === 'phone') {
      void executeSetAsPhoneWallpaper();
    } else if (action.type === 'desktop-bat') {
      executeDownloadWindowsWallpaperBat();
    }
  };

  const handleSelectRelated = (relatedWp: Wallpaper) => {
    if (onSelectWallpaper) onSelectWallpaper(relatedWp);
    const scrollContainer = document.getElementById('wallpaper-modal-scroll');
    if (scrollContainer) scrollContainer.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const safeAuthorName =
    wallpaper.authorName && !/wallhaven|pexels|pixabay|unsplash/i.test(wallpaper.authorName)
      ? wallpaper.authorName
      : 'PixelDrop Studio';
  const authorInitial = safeAuthorName.charAt(0).toUpperCase() || 'P';
  const resolvedCategory = inferCategoryFromText(
    `${wallpaper.title || ''} ${wallpaper.description || ''} ${(wallpaper.tags || []).join(' ')}`,
    wallpaper.category
  );
  const categoryCapitalized = resolvedCategory.charAt(0).toUpperCase() + resolvedCategory.slice(1);
  const displayTitle = sanitizeWallpaperTitle(wallpaper.title, wallpaper.width, wallpaper.height);
  const licenseName = `PixelDrop Free ${nativeTier.shortLabel} License`;

  return (
    <div
      id="wallpaper-details-modal"
      role="dialog"
      aria-modal="true"
      aria-label={`Wallpaper details for ${displayTitle}`}
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-[#140e09]/80 backdrop-blur-md overflow-y-auto overscroll-contain safe-inset"
      onClick={onClose}
    >
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {ariaAnnouncement}
      </div>

      <div
        id="wallpaper-modal-container"
        className="w-full max-w-5xl my-auto bg-[#f8efe0] dark:bg-[#1a120b] border border-[#c9b086] dark:border-[#38281a] rounded-2xl shadow-2xl overflow-hidden flex flex-col text-[#24160b] dark:text-[#f5ead6] relative max-h-[94vh] max-h-[94dvh] gpu-layer"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header (wraps cleanly on narrow Android APK screens with zero horizontal overflow) */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-6 py-2.5 sm:py-3.5 border-b border-[#c9b086]/80 dark:border-[#38281a] bg-[#f4ead5] dark:bg-[#140e09] select-none">
          {/* PixelDrop Creator Info (No External Archive Links) */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 basis-[180px]">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#e8d6b6] dark:bg-[#261b12] text-[#8f341b] dark:text-[#d49a3a] font-bold flex items-center justify-center text-sm shrink-0 border-2 border-[#c9b086] dark:border-[#3c2b1c]">
              {authorInitial}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-xs sm:text-sm text-[#24160b] dark:text-[#f5ead6] truncate">
                  {safeAuthorName}
                </span>
                <span className="hidden sm:inline text-[11px] font-western-mono text-[#5e432c] dark:text-[#b59d7d]">
                  · PixelDrop {nativeTier.shortLabel} Archive
                </span>
              </div>
              <p className="text-[11px] text-[#5e432c] dark:text-[#b59d7d] truncate">
                {displayTitle || `${categoryCapitalized} Wallpaper`}
              </p>
            </div>
          </div>

          {/* Right Header Actions */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0 w-full sm:w-auto justify-end">
            {/* Download HD Framed Split Button */}
            <div className="relative flex items-center">
              <div className="inline-flex rounded-lg border-2 border-[#6e2410] dark:border-[#f3d8a8]/60 shadow-sm overflow-hidden">
                <button
                  id="btn-modal-free-download"
                  type="button"
                  onClick={() => handleDownload(selectedResolution)}
                  disabled={downloadingRes !== null}
                  className="western-btn-frame px-2.5 sm:px-4 py-1.5 sm:py-2 bg-[#8f341b] hover:bg-[#772914] dark:bg-[#d49a3a] dark:hover:bg-[#e3ab4c] text-[#fffaf0] dark:text-[#140e09] font-semibold text-xs sm:text-sm flex items-center gap-1.5 sm:gap-2 cursor-pointer whitespace-nowrap"
                >
                  {downloadingRes ? (
                    <span className="animate-spin">◷</span>
                  ) : (
                    <Download className="w-4 h-4 stroke-[2.3]" />
                  )}
                  <span className="max-w-[140px] sm:max-w-none truncate">{resolutionLabelMap[selectedResolution]}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowResDropdown((prev) => !prev)}
                  className="western-btn-frame px-2.5 py-2 bg-[#772914] hover:bg-[#5e1f0e] dark:bg-[#b88228] dark:hover:bg-[#d49a3a] text-[#fffaf0] dark:text-[#140e09] border-l border-white/25 dark:border-black/25 cursor-pointer"
                  title="Choose resolution"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>

              {showResDropdown && (
                <div className="absolute right-0 top-full mt-2 w-64 p-2 rounded-xl bg-[#f8efe0] dark:bg-[#1d150e] border border-[#c9b086] dark:border-[#38281a] shadow-2xl z-50 space-y-1">
                  <div className="px-2 py-1 text-[11px] font-semibold text-[#5e432c] dark:text-[#b59d7d] font-western-mono">
                    Select Resolution
                  </div>
                  {(
                    [
                      {
                        id: 'screen' as DownloadResolution,
                        name: `Exact Size for My Screen`,
                        sub: `${detectedScreen.label} · ${detectedScreen.deviceLabel} Auto-Fit`,
                        badge: 'Best Fit',
                      },
                      { id: 'mobile' as DownloadResolution, name: 'Mobile HD', sub: '≤ 1920px Phone-Safe JPEG', badge: 'Phone' },
                      { id: 'fhd' as DownloadResolution, name: 'Full HD 1080p', sub: '1920px Max · Low Memory', badge: '1080p' },
                      ...(nativeTier.is2K
                        ? [{ id: 'qhd' as DownloadResolution, name: 'QHD 2K', sub: '2560px Max · High Detail', badge: '2K' }]
                        : []),
                      {
                        id: 'original' as DownloadResolution,
                        name: nativeTier.originalLabel,
                        sub: `${wallpaper.width} × ${wallpaper.height} Native`,
                        badge: nativeTier.originalBadge,
                      },
                      { id: 'desktop' as DownloadResolution, name: 'Desktop 16:9', sub: desktopCropLabel, badge: '16:9' },
                      { id: 'tablet' as DownloadResolution, name: 'Tablet 4:3', sub: '2048 × 1536 Retina', badge: '4:3' },
                    ]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setSelectedResolution(opt.id);
                        handleDownload(opt.id);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-center justify-between transition-colors cursor-pointer ${
                        selectedResolution === opt.id
                          ? 'bg-[#e8d6b6] dark:bg-[#2a1e14] font-semibold'
                          : 'hover:bg-[#e8d6b6] dark:hover:bg-[#2a1e14]'
                      }`}
                    >
                      <div>
                        <div className="font-semibold">{opt.name}</div>
                        <div className="text-[10px] text-[#5e432c] dark:text-[#b59d7d] font-western-mono">
                          {opt.sub}
                        </div>
                      </div>
                      <span className="text-[10px] font-western-mono font-bold text-[#8f341b] dark:text-[#d49a3a]">
                        {opt.badge}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Favorite Button */}
            <button
              type="button"
              onClick={(e) => onToggleFavorite(wallpaper.id, e)}
              className={`western-btn-frame p-2 rounded-lg cursor-pointer border-2 ${
                isFavorite
                  ? 'bg-[#8f341b] text-[#fffaf0] border-[#6e2410] dark:bg-[#d49a3a] dark:text-[#140e09] dark:border-[#f3d8a8]'
                  : 'bg-[#efe1c6] hover:bg-[#e4cfa7] dark:bg-[#261b12] dark:hover:bg-[#332418] text-[#5e432c] dark:text-[#b59d7d] border-[#c9b086] dark:border-[#493422]'
              }`}
              title={isFavorite ? 'Remove from saved' : 'Save wallpaper'}
              aria-label="Save wallpaper"
            >
              <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
            </button>

            {/* Direct Pinterest Pin Share Button */}
            <a
              href={buildPinterestShareUrl(wallpaper)}
              target="_blank"
              rel="noopener noreferrer"
              className="western-btn-frame px-2.5 py-2 rounded-lg cursor-pointer border-2 bg-[#b31b24] hover:bg-[#cc212b] text-white border-[#86131a] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap"
              title="Pin directly to Pinterest"
              aria-label="Pin wallpaper on Pinterest"
            >
              <span>Pin</span>
            </a>

            {/* Share Button */}
            <div className="relative">
              <button
                id="btn-modal-share"
                type="button"
                onClick={handleShare}
                disabled={isSharing}
                className="western-btn-frame p-2 rounded-lg cursor-pointer border-2 bg-[#efe1c6] hover:bg-[#e4cfa7] dark:bg-[#261b12] dark:hover:bg-[#332418] text-[#5e432c] dark:text-[#b59d7d] border-[#c9b086] dark:border-[#493422]"
                title={hasWebShare ? 'Share wallpaper' : 'Copy wallpaper link'}
                aria-label="Share wallpaper"
              >
                {isSharing ? (
                  <span className="w-4 h-4 flex items-center justify-center animate-spin text-xs">◷</span>
                ) : copiedLink || (shareFeedback && shareFeedback.includes('Shared')) ? (
                  <Check className="w-4 h-4 text-[#3d7a47]" />
                ) : (
                  <Share2 className="w-4 h-4" />
                )}
              </button>
              {shareFeedback && (
                <div className="absolute right-0 top-full mt-1.5 px-2.5 py-1 bg-[#24160b] text-[#f8efe0] text-[11px] font-medium rounded-lg shadow-xl whitespace-nowrap z-50 pointer-events-none">
                  {shareFeedback}
                </div>
              )}
            </div>

            {/* Slideshow Toggle */}
            <button
              type="button"
              onClick={() => setIsSlideshowActive((prev) => !prev)}
              className={`western-btn-frame p-2 rounded-lg cursor-pointer hidden sm:block border-2 ${
                isSlideshowActive
                  ? 'bg-[#8f341b] text-[#fffaf0] border-[#6e2410] dark:bg-[#d49a3a] dark:text-[#140e09] dark:border-[#f3d8a8]'
                  : 'bg-[#efe1c6] hover:bg-[#e4cfa7] dark:bg-[#261b12] dark:hover:bg-[#332418] text-[#5e432c] dark:text-[#b59d7d] border-[#c9b086] dark:border-[#493422]'
              }`}
              title={isSlideshowActive ? 'Pause slideshow' : 'Start slideshow'}
              aria-label="Toggle slideshow"
            >
              {isSlideshowActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="western-btn-frame p-2 rounded-lg border-2 border-[#c9b086] dark:border-[#493422] text-[#5e432c] hover:text-[#24160b] dark:text-[#b59d7d] dark:hover:text-[#f5ead6] hover:bg-[#e8d6b6] dark:hover:bg-[#261b12] cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Stage & Details */}
        <div id="wallpaper-modal-scroll" className="overflow-y-auto p-4 sm:p-6 space-y-6 flex-1 custom-scrollbar">
          {/* Interactive Preview Mode Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#e8d6b6] dark:bg-[#140e09] border-2 border-[#c9b086] dark:border-[#3c2b1c]"
              role="group"
              aria-label="Preview frame mode"
            >
              <button
                type="button"
                onClick={() => setPreviewMode('raw')}
                className={`western-btn-frame px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  previewMode === 'raw'
                    ? 'bg-[#4a2c18] text-[#f8efe0] dark:bg-[#d49a3a] dark:text-[#140e09]'
                    : 'text-[#5e432c] hover:text-[#24160b] dark:text-[#b59d7d] dark:hover:text-[#f5ead6]'
                }`}
              >
                Full View
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('phone')}
                className={`western-btn-frame px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  previewMode === 'phone'
                    ? 'bg-[#4a2c18] text-[#f8efe0] dark:bg-[#d49a3a] dark:text-[#140e09]'
                    : 'text-[#5e432c] hover:text-[#24160b] dark:text-[#b59d7d] dark:hover:text-[#f5ead6]'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Phone Screen</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('desktop')}
                className={`western-btn-frame px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  previewMode === 'desktop'
                    ? 'bg-[#4a2c18] text-[#f8efe0] dark:bg-[#d49a3a] dark:text-[#140e09]'
                    : 'text-[#5e432c] hover:text-[#24160b] dark:text-[#b59d7d] dark:hover:text-[#f5ead6]'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Desktop Screen</span>
              </button>
            </div>

            <span className="text-[11px] font-western-mono text-[#5e432c] dark:text-[#b59d7d] hidden sm:inline">
              Use ← / → arrows or swipe to browse
            </span>
          </div>

          {/* Wallpaper Image Stage */}
          <div
            className="w-full flex items-center justify-center bg-[#e8d6b6] dark:bg-[#110b07] border-2 border-[#c9b086] dark:border-[#3c2b1c] rounded-xl p-3 sm:p-5 relative overflow-hidden min-h-[300px] select-none"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {isSlideshowActive && (
              <div className="absolute top-0 left-0 right-0 h-1 bg-[#c9b086]/40 dark:bg-[#38281a] z-30">
                <div
                  className="h-full bg-[#8f341b] dark:bg-[#d49a3a] transition-all duration-100 ease-linear"
                  style={{ width: `${slideshowProgress}%` }}
                />
              </div>
            )}

            {onPrevWallpaper && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onPrevWallpaper();
                }}
                className="western-btn-frame absolute left-3 top-1/2 -translate-y-1/2 z-20 p-2.5 rounded-lg bg-[#140e09]/75 hover:bg-[#8f341b] text-[#f8efe0] border-2 border-[#f8efe0]/35 cursor-pointer shadow-lg"
                title="Previous (Left arrow)"
                aria-label="Previous wallpaper"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            {onNextWallpaper && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onNextWallpaper();
                }}
                className="western-btn-frame absolute right-3 top-1/2 -translate-y-1/2 z-20 p-2.5 rounded-lg bg-[#140e09]/75 hover:bg-[#8f341b] text-[#f8efe0] border-2 border-[#f8efe0]/35 cursor-pointer shadow-lg"
                title="Next (Right arrow)"
                aria-label="Next wallpaper"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}

            {keyNavIndicator && (
              <div
                className={`absolute z-30 top-1/2 -translate-y-1/2 p-3 rounded-lg bg-[#8f341b] text-white shadow-xl ${
                  keyNavIndicator === 'left' ? 'left-8' : 'right-8'
                }`}
              >
                {keyNavIndicator === 'left' ? <ChevronLeft className="w-6 h-6" /> : <ChevronRight className="w-6 h-6" />}
              </div>
            )}

            {!imageLoaded && (wallpaper.thumbUrl || wallpaper.thumbnail) && (
              <img
                src={wallpaper.thumbUrl || wallpaper.thumbnail}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="max-h-[58vh] w-auto max-w-full rounded-lg object-contain blur-sm opacity-60 scale-[0.99] pointer-events-none select-none"
              />
            )}

            {!imageLoaded && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 pointer-events-none z-20">
                <CompassRoseIcon className="w-8 h-8 text-[#8f341b] dark:text-[#d49a3a] animate-spin drop-shadow" />
                <span className="text-xs font-western-mono text-[#24160b] dark:text-[#f8efe0] bg-[#f8efe0]/85 dark:bg-[#140e09]/85 px-2.5 py-1 rounded-md">
                  Loading high-resolution preview...
                </span>
              </div>
            )}

            {modalImgSrc && previewMode === 'raw' && (
              <img
                ref={modalImgRef}
                src={modalImgSrc}
                alt={wallpaper.title}
                referrerPolicy="no-referrer"
                onLoad={(e) => {
                  if (e.currentTarget.naturalWidth > 0) setImageLoaded(true);
                  else if (modalSrcIdx + 1 < modalCandidates.length) setModalSrcIdx((i) => i + 1);
                }}
                onError={() => {
                  if (modalSrcIdx + 1 < modalCandidates.length) {
                    setModalSrcIdx((i) => i + 1);
                  } else {
                    setImageLoaded(true);
                  }
                }}
                className={`max-h-[48dvh] sm:max-h-[58vh] w-auto max-w-full rounded-lg object-contain contrast-[1.04] saturate-[1.06] shadow-md relative z-10 transition-opacity duration-200 ${
                  imageLoaded ? 'opacity-100' : 'opacity-0'
                }`}
              />
            )}

            {modalImgSrc && previewMode === 'phone' && (
              <div className="relative z-10 w-[230px] sm:w-[250px] aspect-[9/19] rounded-[34px] border-[6px] border-[#24160b] dark:border-[#3c2b1c] bg-[#110b07] shadow-2xl overflow-hidden flex flex-col">
                <img
                  ref={modalImgRef}
                  src={modalImgSrc}
                  alt={`${wallpaper.title} phone lockscreen preview`}
                  referrerPolicy="no-referrer"
                  onLoad={(e) => {
                    if (e.currentTarget.naturalWidth > 0) setImageLoaded(true);
                  }}
                  onError={() => {
                    if (modalSrcIdx + 1 < modalCandidates.length) setModalSrcIdx((i) => i + 1);
                  }}
                  className="absolute inset-0 w-full h-full object-cover contrast-[1.04] saturate-[1.06]"
                />
                <div className="relative z-10 flex flex-col items-center pt-5 text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] pointer-events-none">
                  <div className="w-16 h-3.5 rounded-full bg-black/80 mb-4" />
                  <span className="text-[11px] font-medium tracking-wide opacity-90">
                    {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                  </span>
                  <span className="text-4xl font-bold tracking-tight tabular-nums leading-tight">
                    {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}
                  </span>
                </div>
                <div className="mt-auto mb-2.5 mx-auto w-20 h-1 rounded-full bg-white/80 relative z-10" />
              </div>
            )}

            {modalImgSrc && previewMode === 'desktop' && (
              <div className="relative z-10 w-full max-w-2xl flex flex-col items-center">
                <div className="w-full aspect-video rounded-xl border-[6px] border-[#24160b] dark:border-[#3c2b1c] bg-[#110b07] shadow-2xl overflow-hidden relative">
                  <img
                    ref={modalImgRef}
                    src={modalImgSrc}
                    alt={`${wallpaper.title} desktop screen preview`}
                    referrerPolicy="no-referrer"
                    onLoad={(e) => {
                      if (e.currentTarget.naturalWidth > 0) setImageLoaded(true);
                    }}
                    onError={() => {
                      if (modalSrcIdx + 1 < modalCandidates.length) setModalSrcIdx((i) => i + 1);
                    }}
                    className="w-full h-full object-cover contrast-[1.04] saturate-[1.06]"
                  />
                  {/* Subtle desktop dock preview bar */}
                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 h-5 px-4 rounded-lg bg-[#140e09]/65 backdrop-blur-sm border border-white/20 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#f3d8a8]/80" />
                    <span className="w-2.5 h-2.5 rounded-sm bg-white/75" />
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#d49a3a]/85" />
                    <span className="w-2.5 h-2.5 rounded-sm bg-white/75" />
                  </div>
                </div>
                <div className="w-20 h-3 bg-[#3d2716] dark:bg-[#2a1e14] rounded-b-sm" />
                <div className="w-36 h-1.5 bg-[#24160b] dark:bg-[#3c2b1c] rounded-full" />
              </div>
            )}
          </div>

          {/* Unboxed Technical Details Row */}
          <div className="flex flex-wrap items-center justify-between gap-4 py-3 border-y border-[#c9b086]/70 dark:border-[#38281a] text-xs text-[#5e432c] dark:text-[#b59d7d]">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 w-full sm:w-auto">
              <div>
                <span className="text-[11px] font-western-mono block">Resolution</span>
                <span className="font-semibold text-[#24160b] dark:text-[#f5ead6] font-western-mono text-sm">
                  {wallpaper.width} × {wallpaper.height}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-western-mono block">Category</span>
                <span className="font-semibold text-[#24160b] dark:text-[#f5ead6] capitalize text-sm">
                  {categoryCapitalized}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-western-mono block">Views</span>
                <span className="font-semibold text-[#24160b] dark:text-[#f5ead6] font-western-mono text-sm">
                  {(wallpaper.views || 14200).toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-western-mono block">Quality</span>
                <span className="font-semibold text-[#8f341b] dark:text-[#d49a3a] text-sm">
                  {nativeTier.shortLabel}
                </span>
              </div>
            </div>

            <div className="text-[11px] font-western-mono">
              {licenseName}
            </div>
          </div>

          {/* 1-Click Set as Wallpaper Hub (Phone & Desktop) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#24160b] dark:text-[#f5ead6] flex items-center gap-2 font-western-display">
                <CowboyHatIcon className="w-5 h-3.5 text-[#8f341b] dark:text-[#d49a3a]" />
                <span>Set Directly on Your Device</span>
              </span>
              {(phoneActionFeedback || desktopActionFeedback) && (
                <span className="text-xs font-western-mono text-[#8f341b] dark:text-[#d49a3a] font-semibold">
                  {phoneActionFeedback || desktopActionFeedback}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Phone Wallpaper Card */}
              <div className="p-4 rounded-xl bg-[#f4ead5] dark:bg-[#231910] border border-[#c9b086] dark:border-[#38281a] flex flex-col justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[#e8d6b6] dark:bg-[#2e2116] text-[#8f341b] dark:text-[#d49a3a] flex items-center justify-center shrink-0 border border-[#c9b086] dark:border-[#38281a]">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-sm text-[#24160b] dark:text-[#f5ead6]">
                      Set as Phone Wallpaper
                    </h4>
                    <p className="text-xs text-[#5e432c] dark:text-[#b59d7d] mt-0.5 leading-relaxed">
                      iOS &amp; Android compatible JPEG — opens native share sheet or saves cleanly to your gallery.
                    </p>
                  </div>
                </div>

                <button
                  id="btn-set-as-phone-wallpaper"
                  type="button"
                  onClick={handleSetAsPhoneWallpaper}
                  disabled={isSettingPhone}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#8f341b] hover:bg-[#772914] dark:bg-[#d49a3a] dark:hover:bg-[#e3ab4c] text-[#fffaf0] dark:text-[#140e09] font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Smartphone className="w-4 h-4" />
                  <span>{isSettingPhone ? 'Preparing Image...' : 'Set as Phone Wallpaper'}</span>
                </button>
              </div>

              {/* Desktop / PC Wallpaper Card */}
              <div className="p-4 rounded-xl bg-[#f4ead5] dark:bg-[#231910] border border-[#c9b086] dark:border-[#38281a] flex flex-col justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[#e8d6b6] dark:bg-[#2e2116] text-[#4a2c18] dark:text-[#d49a3a] flex items-center justify-center shrink-0 border border-[#c9b086] dark:border-[#38281a]">
                    <Laptop className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-sm text-[#24160b] dark:text-[#f5ead6]">
                      Set as Desktop Wallpaper
                    </h4>
                    <p className="text-xs text-[#5e432c] dark:text-[#b59d7d] mt-0.5 leading-relaxed">
                      Windows 1-click script (.bat) or instant right-click background setup for PC and Mac.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    id="btn-set-desktop-windows-script"
                    type="button"
                    onClick={handleDownloadWindowsWallpaperBat}
                    className="py-2.5 px-3 rounded-lg bg-[#4a2c18] hover:bg-[#5e3920] dark:bg-[#2e2116] dark:hover:bg-[#3c2b1c] text-[#f8efe0] font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer border border-transparent dark:border-[#4a3523]"
                  >
                    <Terminal className="w-3.5 h-3.5" />
                    <span>Windows Script</span>
                  </button>
                  <button
                    id="btn-set-desktop-guide"
                    type="button"
                    onClick={() => setShowDesktopModal(true)}
                    className="py-2.5 px-3 rounded-lg bg-[#efe1c6] hover:bg-[#e5d1ac] dark:bg-[#1a120b] dark:hover:bg-[#261b12] text-[#24160b] dark:text-[#f5ead6] font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer border border-[#c9b086] dark:border-[#38281a]"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>How it works</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Resolution Selector & Download Panel */}
          <div className="space-y-3 p-4 rounded-xl bg-[#f4ead5] dark:bg-[#1e150d] border-2 border-[#c9b086] dark:border-[#3c2b1c]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#24160b] dark:text-[#f5ead6] flex items-center gap-1.5 font-western-display">
                <Sliders className="w-3.5 h-3.5 text-[#8f341b] dark:text-[#d49a3a]" />
                <span>Choose Download Resolution</span>
              </span>
              {downloadStatus ? (
                <span className="text-xs font-western-mono text-[#8f341b] dark:text-[#d49a3a] font-semibold">
                  {downloadStatus}
                </span>
              ) : (
                <span className="text-[11px] font-western-mono text-[#5e432c] dark:text-[#b59d7d]">
                  {isMobileDevice()
                    ? 'Mobile HD & 1080p prevent phone memory overload'
                    : `Native Master: ${wallpaper.width} × ${wallpaper.height}`}
                </span>
              )}
            </div>

            <div
              role="radiogroup"
              aria-label="Download resolution selector"
              className="grid grid-cols-2 sm:grid-cols-4 gap-2.5"
            >
              {(
                [
                  {
                    id: 'mobile' as DownloadResolution,
                    title: 'Mobile HD',
                    spec: '≤ 1920px · ~0.6 MB',
                    badge: 'Phone Safe',
                  },
                  {
                    id: 'fhd' as DownloadResolution,
                    title: 'Full HD 1080p',
                    spec: '1920px Max · Low RAM',
                    badge: '1080p',
                  },
                  ...(nativeTier.is2K
                    ? [
                        {
                          id: 'qhd' as DownloadResolution,
                          title: 'QHD 2K',
                          spec: '2560px Max · Crisp',
                          badge: '2K',
                        },
                      ]
                    : [
                        {
                          id: 'screen' as DownloadResolution,
                          title: 'My Screen',
                          spec: `${detectedScreen.label} Fit`,
                          badge: 'Best Fit',
                        },
                      ]),
                  {
                    id: 'original' as DownloadResolution,
                    title: nativeTier.originalLabel,
                    spec: `${wallpaper.width}×${wallpaper.height} Native`,
                    badge: nativeTier.originalBadge,
                  },
                ]
              ).map((option) => {
                const isSelected = selectedResolution === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setSelectedResolution(option.id)}
                    className={`western-btn-frame p-3 rounded-xl text-left transition-all cursor-pointer border-2 flex flex-col justify-between gap-1.5 ${
                      isSelected
                        ? 'bg-[#efe1c6] dark:bg-[#2d2014] border-[#8f341b] dark:border-[#d49a3a] shadow-sm'
                        : 'bg-[#f8efe0] hover:bg-[#efe1c6] dark:bg-[#160f0a] dark:hover:bg-[#241a11] border-[#c9b086] dark:border-[#38281a]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-bold text-xs text-[#24160b] dark:text-[#f5ead6]">
                        {option.title}
                      </span>
                      <span
                        className={`text-[10px] font-western-mono font-bold ${
                          isSelected
                            ? 'text-[#8f341b] dark:text-[#d49a3a]'
                            : 'text-[#5e432c] dark:text-[#b59d7d]'
                        }`}
                      >
                        {isSelected ? '✓ Active' : option.badge}
                      </span>
                    </div>
                    <span className="text-[10px] font-western-mono text-[#5e432c] dark:text-[#b59d7d]">
                      {option.spec}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
              <button
                id="btn-modal-download-selected"
                type="button"
                onClick={() => handleDownload(selectedResolution)}
                disabled={downloadingRes !== null}
                className="western-btn-frame flex-1 py-2.5 px-4 rounded-xl bg-[#8f341b] hover:bg-[#772914] dark:bg-[#d49a3a] dark:hover:bg-[#e3ab4c] text-[#fffaf0] dark:text-[#140e09] border-2 border-[#6e2410] dark:border-[#f3d8a8]/65 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shadow-sm"
              >
                <Download className="w-4 h-4 stroke-[2.3]" />
                <span>
                  {downloadingRes
                    ? `Downloading ${resolutionLabelMap[downloadingRes]}...`
                    : `Download ${resolutionLabelMap[selectedResolution]}`}
                </span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedResolution('desktop');
                    handleDownload('desktop');
                  }}
                  disabled={downloadingRes !== null}
                  className="western-btn-frame flex-1 sm:flex-initial py-2.5 px-3 rounded-xl bg-[#efe1c6] hover:bg-[#e4cfa7] dark:bg-[#261b12] dark:hover:bg-[#332418] text-[#24160b] dark:text-[#f5ead6] border-2 border-[#c9b086] dark:border-[#3c2b1c] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>16:9</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedResolution('tablet');
                    handleDownload('tablet');
                  }}
                  disabled={downloadingRes !== null}
                  className="western-btn-frame flex-1 sm:flex-initial py-2.5 px-3 rounded-xl bg-[#efe1c6] hover:bg-[#e4cfa7] dark:bg-[#261b12] dark:hover:bg-[#332418] text-[#24160b] dark:text-[#f5ead6] border-2 border-[#c9b086] dark:border-[#3c2b1c] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Tablet className="w-3.5 h-3.5" />
                  <span>4:3</span>
                </button>
              </div>
            </div>
          </div>

          {/* Related Wallpapers Grid */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <h3 className="font-western-display text-base font-bold text-[#24160b] dark:text-[#f5ead6] flex items-center gap-2">
                <CompassRoseIcon className="w-4 h-4 text-[#8f341b] dark:text-[#d49a3a]" />
                <span>Related Wallpapers</span>
              </h3>
              {relatedKeyword && (
                <span className="text-xs text-[#5e432c] dark:text-[#b59d7d] font-western-mono">{relatedKeyword}</span>
              )}
            </div>

            {isLoadingRelated ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="aspect-video rounded-xl bg-[#e8d6b6] dark:bg-[#241a11] animate-pulse" />
                ))}
              </div>
            ) : relatedWallpapers.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {relatedWallpapers.map((relWp) => {
                  const relSrc = relWp.thumbnail || relWp.imageUrl || relWp.url || null;
                  return (
                  <button
                    key={relWp.id}
                    type="button"
                    onClick={() => handleSelectRelated(relWp)}
                    className="group relative aspect-video rounded-xl overflow-hidden bg-[#e8d6b6] dark:bg-[#241a11] border-2 border-[#c9b086] dark:border-[#3c2b1c] hover:border-[#8f341b] dark:hover:border-[#d49a3a] transition-colors cursor-pointer text-left"
                  >
                    {relSrc && (
                      <img
                        src={relSrc}
                        alt={relWp.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          const img = e.currentTarget;
                          if (!img.dataset.proxied && relSrc.startsWith('http')) {
                            img.dataset.proxied = '1';
                            img.src = `/api/image-proxy?url=${encodeURIComponent(relSrc)}`;
                          }
                        }}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#160e08]/85 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-2 flex flex-col justify-end">
                      <span className="text-[11px] font-semibold text-white truncate">
                        {relWp.title}
                      </span>
                      <span className="text-[10px] text-[#e2cdb0] truncate">
                        by {relWp.authorName}
                      </span>
                    </div>
                  </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          {/* Interactive Tags & License */}
          <div className="p-4 rounded-xl bg-[#f4ead5] dark:bg-[#140e09] border border-[#c9b086] dark:border-[#38281a] space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {wallpaper.tags
                .filter((tag) => !/wallhaven|pexels|pixabay|unsplash/i.test(tag))
                .map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      onTagClick(tag);
                      onClose();
                    }}
                    className="western-btn-frame px-2.5 py-1 rounded-lg text-xs bg-[#efe1c6] hover:bg-[#e4cfa7] dark:bg-[#261b12] dark:hover:bg-[#332418] text-[#3d2716] dark:text-[#d8c3a5] border border-[#c9b086] dark:border-[#38281a] cursor-pointer"
                  >
                    {tag}
                  </button>
                ))}
            </div>

            <p className="text-xs text-[#5e432c] dark:text-[#b59d7d] leading-relaxed font-western-mono">
              {displayTitle} · by {safeAuthorName} · {licenseName}
            </p>
          </div>
        </div>

        {/* Desktop Setup Helper Modal */}
        {showDesktopModal && (
          <div
            className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-4 bg-[#140e09]/80 backdrop-blur-sm"
            onClick={() => setShowDesktopModal(false)}
          >
            <div
              className="w-full max-w-lg bg-[#f8efe0] dark:bg-[#1a120b] border border-[#c9b086] dark:border-[#38281a] rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4 text-[#24160b] dark:text-[#f5ead6]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-2 border-b border-[#c9b086]/70 dark:border-[#38281a]">
                <div className="flex items-center gap-2">
                  <Laptop className="w-5 h-5 text-[#8f341b] dark:text-[#d49a3a]" />
                  <h3 className="font-western-display font-bold text-base">Set as Desktop Wallpaper</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDesktopModal(false)}
                  className="p-1 rounded-lg text-[#5e432c] hover:text-[#24160b] dark:text-[#b59d7d] dark:hover:text-[#f5ead6] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3.5 rounded-xl bg-[#f4ead5] dark:bg-[#231910] border border-[#c9b086] dark:border-[#38281a] space-y-2">
                  <div className="font-bold text-[#8f341b] dark:text-[#d49a3a] flex items-center gap-1.5">
                    <Terminal className="w-4 h-4" />
                    <span>Option 1: Windows 1-Click Script (.bat)</span>
                  </div>
                  <p className="text-[#5e432c] dark:text-[#b59d7d] leading-relaxed text-[11px]">
                    Downloads a small script that fetches the {nativeTier.shortLabel} wallpaper and applies it to your Windows desktop automatically.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      handleDownloadWindowsWallpaperBat();
                      setShowDesktopModal(false);
                    }}
                    className="w-full py-2 px-3 rounded-lg bg-[#8f341b] hover:bg-[#772914] dark:bg-[#d49a3a] dark:hover:bg-[#e3ab4c] text-[#fffaf0] dark:text-[#140e09] font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download 1-Click Script</span>
                  </button>
                </div>

                <div className="p-3.5 rounded-xl bg-[#f4ead5] dark:bg-[#231910] border border-[#c9b086] dark:border-[#38281a] space-y-1">
                  <div className="font-bold">Option 2: Browser Right-Click</div>
                  <p className="text-[#5e432c] dark:text-[#b59d7d] leading-relaxed text-[11px]">
                    Right-click the wallpaper preview above and choose <strong>"Set as desktop background"</strong>.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-[#f4ead5] dark:bg-[#231910] border border-[#c9b086] dark:border-[#38281a] space-y-1">
                  <div className="font-bold">Option 3: macOS</div>
                  <p className="text-[#5e432c] dark:text-[#b59d7d] leading-relaxed text-[11px]">
                    Click <strong>&quot;{nativeTier.originalLabel}&quot;</strong>, right-click the saved file in Finder, and select <strong>&quot;Set Desktop Picture&quot;</strong>.
                  </p>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowDesktopModal(false)}
                  className="px-4 py-2 rounded-lg bg-[#4a2c18] hover:bg-[#5e3920] dark:bg-[#2e2116] text-[#f8efe0] font-semibold text-xs transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
        {/* Mandatory Monetag Sponsor Unlock Gate (No Skip Choice) */}
        {pendingSponsoredAction && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Unlock Free ${nativeTier.shortLabel} Download`}
            className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#140e09]/85 backdrop-blur-sm"
            onClick={() => setPendingSponsoredAction(null)}
          >
            <div
              className="w-full max-w-md bg-[#f8efe0] dark:bg-[#1a120b] border-2 border-[#8f341b] dark:border-[#d49a3a] rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4 text-[#24160b] dark:text-[#f5ead6]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#e8d6b6] dark:bg-[#2a1e14] border-2 border-[#c9b086] dark:border-[#493422] flex items-center justify-center text-[#8f341b] dark:text-[#d49a3a] shrink-0">
                  <CowboyHatIcon className="w-7 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-western-mono uppercase tracking-wide text-[#8f341b] dark:text-[#d49a3a] font-bold">
                    PixelDrop Free {nativeTier.shortLabel} Unlock
                  </p>
                  <h3 className="font-western-display font-bold text-lg leading-snug">
                    1 Step to Unlock Your Download
                  </h3>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-[#5e432c] dark:text-[#c9b496] leading-relaxed">
                Click the button below to visit our featured sponsor partner. Your free{' '}
                <span className="font-semibold text-[#24160b] dark:text-[#f5ead6]">
                  {pendingSponsoredAction.type === 'phone'
                    ? 'Mobile HD Wallpaper'
                    : pendingSponsoredAction.type === 'desktop-bat'
                    ? 'Desktop Auto-Setter Script'
                    : resolutionLabelMap[pendingSponsoredAction.resolution]}
                </span>{' '}
                starts downloading automatically right after you click.
              </p>

              {pendingSponsoredAction.type === 'download' && (
                <div className="space-y-1.5">
                  <span className="text-[11px] font-western-mono text-[#5e432c] dark:text-[#b59d7d] block">
                    Resolution (adjust if needed):
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {(
                      [
                        { id: 'mobile' as DownloadResolution, label: 'Mobile HD' },
                        { id: 'fhd' as DownloadResolution, label: '1080p FHD' },
                        ...(nativeTier.is2K
                          ? [{ id: 'qhd' as DownloadResolution, label: 'QHD 2K' }]
                          : [{ id: 'screen' as DownloadResolution, label: detectedScreen.label }]),
                        { id: 'original' as DownloadResolution, label: nativeTier.originalLabel },
                      ]
                    ).map((resOpt) => {
                      const active = pendingSponsoredAction.resolution === resOpt.id;
                      return (
                        <button
                          key={resOpt.id}
                          type="button"
                          onClick={() => {
                            setSelectedResolution(resOpt.id);
                            setPendingSponsoredAction({ type: 'download', resolution: resOpt.id });
                          }}
                          className={`western-btn-frame px-2 py-1.5 rounded-lg text-[11px] font-semibold border-2 cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-[#8f341b] text-[#fffaf0] border-[#6e2410] dark:bg-[#d49a3a] dark:text-[#140e09] dark:border-[#f3d8a8]/65'
                              : 'bg-[#efe1c6] hover:bg-[#e5d1ac] dark:bg-[#241a11] dark:hover:bg-[#312317] text-[#24160b] dark:text-[#f5ead6] border-[#c9b086] dark:border-[#3c2b1c]'
                          }`}
                        >
                          {resOpt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="pt-1 flex flex-col gap-2.5">
                <a
                  id="btn-sponsor-unlock-download"
                  href={MONETAG_DIRECT_LINK}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  onClick={handleConfirmSponsoredAction}
                  className="western-btn-frame w-full py-3 px-4 rounded-xl bg-[#8f341b] hover:bg-[#772914] dark:bg-[#d49a3a] dark:hover:bg-[#e3ab4c] text-[#fffaf0] dark:text-[#140e09] border-2 border-[#6e2410] dark:border-[#f3d8a8]/65 font-bold text-sm flex items-center justify-center gap-2 whitespace-nowrap shadow-md cursor-pointer"
                >
                  <span>
                    {pendingSponsoredAction.type === 'phone'
                      ? 'Continue & Set Phone Wallpaper'
                      : pendingSponsoredAction.type === 'desktop-bat'
                      ? 'Continue & Download Script'
                      : `Continue & Download ${resolutionLabelMap[pendingSponsoredAction.resolution]}`}
                  </span>
                  <ExternalLink className="w-4 h-4 shrink-0" />
                </a>

                <button
                  type="button"
                  onClick={() => setPendingSponsoredAction(null)}
                  className="western-btn-frame w-full py-2 px-4 rounded-xl bg-[#efe1c6] hover:bg-[#e5d1ac] dark:bg-[#241a11] dark:hover:bg-[#312317] text-[#5e432c] dark:text-[#b59d7d] border-2 border-[#c9b086] dark:border-[#3c2b1c] font-semibold text-xs cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
