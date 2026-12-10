import React from 'react';
import { WallpaperCategory, DeviceMode, DetectedDeviceType } from '../types';
import { Monitor, Smartphone, Tablet, Grid, Sun, Moon } from 'lucide-react';
import { ActiveTheme } from '../hooks/useSystemTheme';

interface CategoryPillsProps {
  selectedCategory: WallpaperCategory;
  onSelectCategory: (category: WallpaperCategory) => void;
  deviceMode: DeviceMode;
  detectedDevice: DetectedDeviceType;
  onChangeDeviceMode: (mode: DeviceMode) => void;
  totalCount: number;
  resolvedTheme?: ActiveTheme;
  onToggleTheme?: () => void;
}

const DEVICE_LABELS: Record<DetectedDeviceType, string> = {
  phone: 'Phone Detected',
  tablet: 'Tablet Detected',
  desktop: 'PC Detected',
};

export const CategoryPills: React.FC<CategoryPillsProps> = ({
  deviceMode,
  detectedDevice,
  onChangeDeviceMode,
  totalCount,
  resolvedTheme = 'light',
  onToggleTheme,
}) => {
  return (
    <div className="w-full flex flex-wrap items-center justify-between gap-3 pt-1 pb-3 border-b border-[#c9b086]/70 dark:border-[#38281a] text-xs">
      {/* Left side: Clean Unboxed Tabular Count + Auto-Detected Device */}
      <div className="flex items-center gap-2 text-[#5e432c] dark:text-[#b59d7d] font-medium">
        <span className="font-semibold text-[#24160b] dark:text-[#f5ead6] font-western-mono">
          {totalCount > 0 ? `${totalCount.toLocaleString()} Wallpapers` : 'Wallpapers'}
        </span>
        <span aria-hidden="true">·</span>
        <span className="font-western-mono text-[11px] text-[#8f341b] dark:text-[#d49a3a]">
          {DEVICE_LABELS[detectedDevice]}
        </span>
      </div>

      {/* Right side: Device Screen Format Controls (All | Desktop | Phone | Tablet) + Theme Switch */}
      <div className="flex flex-wrap items-center gap-2">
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
            <span>All</span>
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
            title="PC & Desktop 16:9 4K Wallpapers"
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>PC</span>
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
            title="Phone 9:16 Portrait Wallpapers"
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Phone</span>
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
            <span>Tablet</span>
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
                <span>Parchment</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-[#8f341b]" />
                <span>Night Mode</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
};
