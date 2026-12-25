import React from 'react';
import { WallpaperCategory, DeviceMode, DetectedDeviceType } from '../types';
import { Monitor, Smartphone, Tablet, Grid, Sun, Moon, PackageCheck, Loader2 } from 'lucide-react';
import { ActiveTheme } from '../hooks/useSystemTheme';
import { useLanguage } from '../context/LanguageContext';
import { DEVICE_DETECTED_LABELS } from '../i18n/translations';

interface CategoryPillsProps {
  selectedCategory: WallpaperCategory;
  onSelectCategory: (category: WallpaperCategory) => void;
  deviceMode: DeviceMode;
  detectedDevice: DetectedDeviceType;
  screenSizeLabel?: string;
  onChangeDeviceMode: (mode: DeviceMode) => void;
  totalCount: number;
  archiveTotal?: number;
  isPackingZip?: boolean;
  packProgress?: string | null;
  onDownloadPack?: () => void;
  resolvedTheme?: ActiveTheme;
  onToggleTheme?: () => void;
}

export const CategoryPills: React.FC<CategoryPillsProps> = ({
  deviceMode,
  detectedDevice,
  screenSizeLabel,
  onChangeDeviceMode,
  totalCount,
  archiveTotal,
  isPackingZip = false,
  packProgress = null,
  onDownloadPack,
  resolvedTheme = 'light',
  onToggleTheme,
}) => {
  const { lang, t } = useLanguage();
  return (
    <div className="w-full flex flex-wrap items-center justify-between gap-3 pt-1 pb-3 border-b border-[#c9b086]/70 dark:border-[#38281a] text-xs">
      {/* Left side: Coherent Showing X of Y+ Count + Auto-Detected Device & Exact Screen Size */}
      <div className="flex flex-wrap items-center gap-2 text-[#5e432c] dark:text-[#b59d7d] font-medium">
        <span className="font-semibold text-[#24160b] dark:text-[#f5ead6] font-western-mono">
          {totalCount > 0 && archiveTotal && archiveTotal > totalCount
            ? t.controls.showingOf(totalCount, archiveTotal)
            : totalCount > 0
            ? t.controls.wallpapersCount(totalCount)
            : t.controls.wallpapersFallback}
        </span>
        <span aria-hidden="true">·</span>
        <span className="font-western-mono text-[11px] text-[#8f341b] dark:text-[#d49a3a]">
          {DEVICE_DETECTED_LABELS[lang][detectedDevice]}
          {screenSizeLabel ? ` (${screenSizeLabel})` : ''}
        </span>
      </div>

      {/* Right side: Download Pack (10 ZIP) + Device Screen Format Controls + Theme Switch */}
      <div className="flex flex-wrap items-center gap-2">
        {onDownloadPack && totalCount > 0 && (
          <button
            id="btn-download-pack-zip"
            type="button"
            disabled={isPackingZip}
            onClick={onDownloadPack}
            className="western-btn-frame px-3 py-2 rounded-xl bg-[#8f341b] hover:bg-[#772914] dark:bg-[#d49a3a] dark:hover:bg-[#e3ab4c] text-[#fffaf0] dark:text-[#140e09] border-2 border-[#6e2410] dark:border-[#f3d8a8]/60 font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 shadow-xs disabled:opacity-75"
            title={`Download top ${Math.min(10, totalCount)} wallpapers fitted to your screen as a ZIP`}
          >
            {isPackingZip ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{packProgress || t.controls.packingZip}</span>
              </>
            ) : (
              <>
                <PackageCheck className="w-3.5 h-3.5" />
                <span>{t.controls.downloadPack(Math.min(10, totalCount))}</span>
              </>
            )}
          </button>
        )}

        <div
          role="group"
          aria-label="Screen and device format filter"
          className="flex items-center gap-1 bg-[#e8d6b6] dark:bg-[#1d150e] p-1 rounded-xl border-2 border-[#c9b086] dark:border-[#3c2b1c] shadow-xs"
        >
          <button
            id="btn-device-all"
            type="button"
            onClick={() => onChangeDeviceMode('all')}
            className={`western-btn-frame px-2.5 sm:px-3 py-1.5 rounded-lg font-medium cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 border ${
              deviceMode === 'all'
                ? 'bg-[#4a2c18] text-[#f8efe0] border-[#24160b] dark:bg-[#d49a3a] dark:text-[#140e09] dark:border-[#f3d8a8] font-semibold shadow-xs'
                : 'border-transparent hover:border-[#c2a472] dark:hover:border-[#493422] text-[#5e432c] hover:text-[#24160b] dark:text-[#b59d7d] dark:hover:text-[#f5ead6]'
            }`}
            title="All aspect ratios"
          >
            <Grid className="w-3.5 h-3.5" />
            <span>{t.controls.all}</span>
          </button>

          <button
            id="btn-device-desktop"
            type="button"
            onClick={() => onChangeDeviceMode('desktop')}
            className={`western-btn-frame px-2.5 sm:px-3 py-1.5 rounded-lg font-medium cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 border ${
              deviceMode === 'desktop'
                ? 'bg-[#4a2c18] text-[#f8efe0] border-[#24160b] dark:bg-[#d49a3a] dark:text-[#140e09] dark:border-[#f3d8a8] font-semibold shadow-xs'
                : 'border-transparent hover:border-[#c2a472] dark:hover:border-[#493422] text-[#5e432c] hover:text-[#24160b] dark:text-[#b59d7d] dark:hover:text-[#f5ead6]'
            }`}
            title="PC & Desktop Strict Landscape Wallpapers"
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>{t.controls.pc}</span>
          </button>

          <button
            id="btn-device-phone"
            type="button"
            onClick={() => onChangeDeviceMode('phone')}
            className={`western-btn-frame px-2.5 sm:px-3 py-1.5 rounded-lg font-medium cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 border ${
              deviceMode === 'phone'
                ? 'bg-[#4a2c18] text-[#f8efe0] border-[#24160b] dark:bg-[#d49a3a] dark:text-[#140e09] dark:border-[#f3d8a8] font-semibold shadow-xs'
                : 'border-transparent hover:border-[#c2a472] dark:hover:border-[#493422] text-[#5e432c] hover:text-[#24160b] dark:text-[#b59d7d] dark:hover:text-[#f5ead6]'
            }`}
            title="Phone Strict Portrait Wallpapers"
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>{t.controls.phone}</span>
          </button>

          <button
            id="btn-device-tablet"
            type="button"
            onClick={() => onChangeDeviceMode('tablet')}
            className={`western-btn-frame px-2.5 sm:px-3 py-1.5 rounded-lg font-medium cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 border ${
              deviceMode === 'tablet'
                ? 'bg-[#4a2c18] text-[#f8efe0] border-[#24160b] dark:bg-[#d49a3a] dark:text-[#140e09] dark:border-[#f3d8a8] font-semibold shadow-xs'
                : 'border-transparent hover:border-[#c2a472] dark:hover:border-[#493422] text-[#5e432c] hover:text-[#24160b] dark:text-[#b59d7d] dark:hover:text-[#f5ead6]'
            }`}
            title="Tablet & iPad Retina Wallpapers"
          >
            <Tablet className="w-3.5 h-3.5" />
            <span>{t.controls.tablet}</span>
          </button>
        </div>

        {onToggleTheme && (
          <button
            id="btn-theme-toggle"
            type="button"
            onClick={onToggleTheme}
            className="western-btn-frame px-3.5 py-2 rounded-xl bg-[#f8efe0] hover:bg-[#eddcc0] dark:bg-[#1d150e] dark:hover:bg-[#2a1e14] text-[#24160b] dark:text-[#f5ead6] border-2 border-[#c9b086] hover:border-[#8f341b] dark:border-[#3c2b1c] dark:hover:border-[#d49a3a] font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
            title={resolvedTheme === 'dark' ? 'Switch to Aged Parchment Map' : 'Switch to Frontier Night'}
          >
            {resolvedTheme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-[#d49a3a]" />
                <span>{t.controls.lightTheme}</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-[#8f341b]" />
                <span>{t.controls.darkTheme}</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
};
