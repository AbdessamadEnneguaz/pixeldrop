import React, { useState, useEffect } from 'react';
import { Download, Heart, ExternalLink, Check } from 'lucide-react';
import { Wallpaper } from '../types';
import { downloadWallpaperDirectly } from '../utils/downloadHelper';

interface WallpaperCardProps {
  wallpaper: Wallpaper;
  isFavorite: boolean;
  onSelect: (wallpaper: Wallpaper) => void;
  onToggleFavorite: (id: string, e: React.MouseEvent) => void;
}

export const WallpaperCard: React.FC<WallpaperCardProps> = ({
  wallpaper,
  isFavorite,
  onSelect,
  onToggleFavorite,
}) => {
  const getThumbnailSrc = (wp: Wallpaper) => {
    return wp?.rawSrc?.medium || wp?.thumbUrl || wp?.imageUrl || wp?.url || '';
  };

  const initialSrc = getThumbnailSrc(wallpaper);
  const [imgSrc, setImgSrc] = useState(initialSrc);
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(!initialSrc);
  const [quickDownloading, setQuickDownloading] = useState(false);

  useEffect(() => {
    const nextSrc = getThumbnailSrc(wallpaper);
    setImgSrc(nextSrc);
    setIsLoaded(false);
    setHasError(!nextSrc);
  }, [wallpaper?.id, wallpaper?.rawSrc?.medium, wallpaper?.thumbUrl, wallpaper?.imageUrl, wallpaper?.url]);

  if (hasError) {
    return null;
  }

  const handleImageError = () => {
    const fallback = wallpaper?.thumbUrl || wallpaper?.imageUrl || wallpaper?.url;
    if (fallback && fallback !== imgSrc) {
      setImgSrc(fallback);
    } else {
      setHasError(true);
    }
  };

  const handleQuickDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setQuickDownloading(true);
    try {
      await downloadWallpaperDirectly(wallpaper, 'original');
    } catch (err) {
      console.error('Quick download failed:', err);
    } finally {
      setTimeout(() => setQuickDownloading(false), 1500);
    }
  };

  const resolutionLabel =
    wallpaper.width >= 3840 || wallpaper.height >= 2160
      ? '4K UHD'
      : wallpaper.width >= 2560 || wallpaper.height >= 1440
      ? '2K QHD'
      : '1080p';

  const seoAltText = `PixelDrop - 4K Wallpaper ${wallpaper.title} by ${wallpaper.authorName}`;

  return (
    <div
      id={`wallpaper-card-${wallpaper.id}`}
      onClick={() => onSelect(wallpaper)}
      className="group wallpaper-card-contain western-card relative mb-0 break-inside-avoid block w-full cursor-pointer rounded-xl overflow-hidden bg-[#e6d4b5] dark:bg-[#1d150e] border border-[#c9b086] dark:border-[#38281a] hover:border-[#8f341b] dark:hover:border-[#d49a3a] active:scale-[0.98] touch-manipulation"
    >
      <div
        className="relative w-full overflow-hidden bg-[#e4d0ae] dark:bg-[#241a11]"
        style={{
          aspectRatio: `${wallpaper.width || 16} / ${wallpaper.height || 9}`,
        }}
      >
        {/* Lightweight Skeleton State */}
        {!isLoaded && (
          <div className="absolute inset-0 w-full h-full bg-[#e4d0ae] dark:bg-[#241a11] animate-pulse" />
        )}

        {/* Wallpaper Image */}
        {imgSrc && (
          <img
            src={imgSrc}
            alt={seoAltText}
            loading="lazy"
            decoding="async"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            referrerPolicy="no-referrer"
            onLoad={() => setIsLoaded(true)}
            onError={handleImageError}
            className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
              isLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}

        {/* Measured Contrast Hover Scrim */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#160e08]/90 via-[#160e08]/25 to-[#160e08]/55 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-10" />

        {/* Top Bar: Clean Unboxed Resolution Readout & Favorite Button */}
        <div className="absolute top-2.5 inset-x-3 flex items-center justify-between z-20 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <span className="text-[11px] font-western-mono font-semibold text-[#f8efe0] drop-shadow-sm">
            {resolutionLabel}
          </span>

          <button
            type="button"
            onClick={(e) => onToggleFavorite(wallpaper.id, e)}
            className={`pointer-events-auto w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer border ${
              isFavorite
                ? 'bg-[#8f341b] text-[#fffaf0] border-[#8f341b]'
                : 'bg-[#160e08]/70 hover:bg-[#8f341b] text-[#f8efe0] border-[#f8efe0]/25'
            }`}
            title={isFavorite ? 'Remove from saved' : 'Save wallpaper'}
            aria-label="Save wallpaper"
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Bottom Bar: Creator Credit & Quick Download */}
        <div className="absolute inset-x-0 bottom-0 p-3 flex items-center justify-between gap-2 text-[#f8efe0] z-20 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <div className="min-w-0 pr-1">
            <div className="flex items-center gap-1">
              <span className="text-xs font-semibold text-white truncate">
                {wallpaper.authorName}
              </span>
              {(wallpaper.authorProfile || wallpaper.authorLink) && (
                <a
                  href={wallpaper.authorProfile || wallpaper.authorLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="text-[#e2cdb0] hover:text-white transition-colors"
                  title="View creator"
                >
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              )}
            </div>
            <p className="text-[11px] text-[#d4bea0] capitalize truncate">
              {wallpaper.category || 'wallpaper'} · {wallpaper.width}×{wallpaper.height}
            </p>
          </div>

          <button
            type="button"
            onClick={handleQuickDownload}
            disabled={quickDownloading}
            className={`shrink-0 px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer border whitespace-nowrap ${
              quickDownloading
                ? 'bg-[#3d7a47] text-white border-[#3d7a47]'
                : 'bg-[#8f341b] hover:bg-[#a63d20] text-[#fffaf0] border-[#f8efe0]/20'
            }`}
            title="Download 4K Master"
            aria-label="Download wallpaper"
          >
            {quickDownloading ? (
              <>
                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                <span className="hidden sm:inline">Saved</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5 stroke-[2.2]" />
                <span className="hidden sm:inline">Download</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
