import React from 'react';
import { WallpaperCategory, WallpaperOrientation } from '../types';
import { Monitor, Smartphone, Grid, Sun, Moon } from 'lucide-react';
import { ActiveTheme } from '../hooks/useSystemTheme';

interface CategoryPillsProps {
  selectedCategory: WallpaperCategory;
  onSelectCategory: (category: WallpaperCategory) => void;
  orientation: WallpaperOrientation;
  onChangeOrientation: (orientation: WallpaperOrientation) => void;
  totalCount: number;
  resolvedTheme?: ActiveTheme;
  onToggleTheme?: () => void;
}

export const CategoryPills: React.FC<CategoryPillsProps> = ({
  orientation,
  onChangeOrientation,
  totalCount,
  resolvedTheme = 'light',
  onToggleTheme,
}) => {
  return (
    <div className="w-full flex flex-wrap items-center justify-between gap-3 pt-1 pb-3 border-b border-[#c9b086]/70 dark:border-[#38281a] text-xs">
      {/* Left side: Clean Unboxed Tabular Count */}
      <div className="flex items-center gap-2 text-[#5e432c] dark:text-[#b59d7d] font-medium">
        <span className="font-semibold text-[#24160b] dark:text-[#f5ead6] font-western-mono">
          {totalCount > 0 ? `${totalCount.toLocaleString()} Wallpapers` : 'Wallpapers'}
        </span>
        <span aria-hidden="true">·</span>
        <span className="hidden sm:inline font-western-mono text-[11px]">
          4K &amp; Ultra HD
        </span>
      </div>

      {/* Right side: Orientation Segmented Controls + Parchment/Night Mode Switch */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 bg-[#e8d6b6] dark:bg-[#1d150e] p-1 rounded-xl border border-[#c9b086] dark:border-[#38281a]">
          <button
            type="button"
            onClick={() => onChangeOrientation('all')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              orientation === 'all'
                ? 'bg-[#4a2c18] text-[#f8efe0] dark:bg-[#d49a3a] dark:text-[#140e09] font-semibold'
                : 'text-[#5e432c] hover:text-[#24160b] dark:text-[#b59d7d] dark:hover:text-[#f5ead6]'
            }`}
            title="All aspect ratios"
          >
            <Grid className="w-3.5 h-3.5" />
            <span>All</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeOrientation('landscape')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              orientation === 'landscape'
                ? 'bg-[#4a2c18] text-[#f8efe0] dark:bg-[#d49a3a] dark:text-[#140e09] font-semibold'
                : 'text-[#5e432c] hover:text-[#24160b] dark:text-[#b59d7d] dark:hover:text-[#f5ead6]'
            }`}
            title="Desktop 16:9 Widescreen"
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>Desktop</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeOrientation('portrait')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              orientation === 'portrait'
                ? 'bg-[#4a2c18] text-[#f8efe0] dark:bg-[#d49a3a] dark:text-[#140e09] font-semibold'
                : 'text-[#5e432c] hover:text-[#24160b] dark:text-[#b59d7d] dark:hover:text-[#f5ead6]'
            }`}
            title="Phone 9:16 Portrait"
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Phone</span>
          </button>
        </div>

        {onToggleTheme && (
          <button
            id="btn-theme-toggle"
            type="button"
            onClick={onToggleTheme}
            className="px-3 py-2 rounded-xl bg-[#f8efe0] hover:bg-[#eddcc0] dark:bg-[#1d150e] dark:hover:bg-[#2a1e14] text-[#24160b] dark:text-[#f5ead6] border border-[#c9b086] dark:border-[#38281a] font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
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
