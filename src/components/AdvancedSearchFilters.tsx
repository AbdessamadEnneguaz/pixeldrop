import React, { useState } from 'react';
import {
  Palette,
  Maximize2,
  SlidersHorizontal,
  X,
  RotateCcw,
  Check,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { PexelsColorPalette, PexelsResolutionRange } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { COLOR_LABELS, RESOLUTION_LABELS } from '../i18n/translations';

export interface AdvancedSearchFiltersProps {
  selectedColor: PexelsColorPalette;
  onChangeColor: (color: PexelsColorPalette) => void;
  selectedResolution: PexelsResolutionRange;
  onChangeResolution: (size: PexelsResolutionRange) => void;
  onResetFilters: () => void;
  activeCount: number;
  totalResults?: number;
  isDark?: boolean;
}

export const PEXELS_COLOR_PALETTES: {
  id: string;
  name: string;
  hex: string;
  border?: string;
}[] = [
  { id: 'all', name: 'All Colors', hex: 'transparent' },
  { id: 'red', name: 'Red', hex: '#c83e2b' },
  { id: 'orange', name: 'Orange', hex: '#d97724' },
  { id: 'yellow', name: 'Yellow', hex: '#d4a22c' },
  { id: 'green', name: 'Green', hex: '#3d7a47' },
  { id: 'turquoise', name: 'Turquoise', hex: '#1e8a8a' },
  { id: 'blue', name: 'Blue', hex: '#2e5d8c' },
  { id: 'violet', name: 'Violet', hex: '#6c4f8c' },
  { id: 'pink', name: 'Pink', hex: '#b84c78' },
  { id: 'brown', name: 'Brown', hex: '#6e4226' },
  { id: 'black', name: 'Black', hex: '#181411', border: '#4b3b2c' },
  { id: 'gray', name: 'Gray', hex: '#716a63' },
  { id: 'white', name: 'White', hex: '#f4efe6', border: '#c9b086' },
];

export const PEXELS_RESOLUTION_RANGES: {
  id: PexelsResolutionRange;
  label: string;
  badge: string;
}[] = [
  { id: 'all', label: 'All Resolutions', badge: 'Standard' },
  { id: 'large', label: '4K UHD & 8K (≥ 3840×2160)', badge: '4K' },
  { id: 'medium', label: '2K Quad HD (≥ 2560×1440)', badge: '2K' },
  { id: 'small', label: 'Full HD 1080p (≥ 1920×1080)', badge: '1080p' },
];

export const AdvancedSearchFilters: React.FC<AdvancedSearchFiltersProps> = ({
  selectedColor,
  onChangeColor,
  selectedResolution,
  onChangeResolution,
  onResetFilters,
  activeCount,
}) => {
  const { lang, t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [customHexInput, setCustomHexInput] = useState('');
  const [showCustomHexInput, setShowCustomHexInput] = useState(false);

  const hasActiveFilters = selectedColor !== 'all' || selectedResolution !== 'all';
  const currentColorObj = PEXELS_COLOR_PALETTES.find((c) => c.id === selectedColor);
  const currentResolutionObj = PEXELS_RESOLUTION_RANGES.find((r) => r.id === selectedResolution);

  const handleApplyCustomHex = (e: React.FormEvent) => {
    e.preventDefault();
    let hex = customHexInput.trim();
    if (!hex) return;
    if (!hex.startsWith('#')) hex = `#${hex}`;
    if (/^#[0-9A-Fa-f]{3,6}$/.test(hex)) {
      onChangeColor(hex);
      setCustomHexInput('');
      setShowCustomHexInput(false);
    }
  };

  return (
    <div id="advanced-search-filters-container" className="w-full text-xs select-none">
      {/* Filter Toggle Row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className={`western-btn-frame flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-medium cursor-pointer border-2 whitespace-nowrap shrink-0 shadow-xs ${
              isOpen || hasActiveFilters
                ? 'bg-[#4a2c18] text-[#f8efe0] border-[#24160b] dark:bg-[#d49a3a] dark:text-[#140e09] dark:border-[#f3d8a8] font-semibold'
                : 'bg-[#f8efe0] hover:bg-[#eddcc0] dark:bg-[#1d150e] dark:hover:bg-[#2a1e14] text-[#3d2716] dark:text-[#d8c3a5] border-[#c9b086] hover:border-[#8f341b] dark:border-[#3c2b1c] dark:hover:border-[#d49a3a]'
            }`}
            aria-expanded={isOpen}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{t.controls.filters}{hasActiveFilters ? ` (${activeCount})` : ''}</span>
            {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {selectedResolution !== 'all' && (
            <button
              type="button"
              onClick={() => onChangeResolution('all')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#f8efe0] dark:bg-[#1d150e] text-[#24160b] dark:text-[#f5ead6] border border-[#c9b086] dark:border-[#38281a] text-xs cursor-pointer hover:border-[#8f341b]"
              title="Remove resolution filter"
            >
              <Maximize2 className="w-3 h-3 text-[#8f341b] dark:text-[#d49a3a]" />
              <span>{currentResolutionObj?.badge}</span>
              <X className="w-3 h-3 opacity-70" />
            </button>
          )}

          {selectedColor !== 'all' && (
            <button
              type="button"
              onClick={() => onChangeColor('all')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#f8efe0] dark:bg-[#1d150e] text-[#24160b] dark:text-[#f5ead6] border border-[#c9b086] dark:border-[#38281a] text-xs cursor-pointer hover:border-[#8f341b]"
              title="Remove color filter"
            >
              <span
                className="w-2.5 h-2.5 rounded-full border border-black/25"
                style={{ backgroundColor: currentColorObj?.hex || selectedColor }}
              />
              <span className="capitalize">{currentColorObj ? COLOR_LABELS[lang][currentColorObj.id] || currentColorObj.name : selectedColor}</span>
              <X className="w-3 h-3 opacity-70" />
            </button>
          )}
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="flex items-center gap-1 text-xs text-[#8f341b] dark:text-[#d49a3a] hover:underline font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>{t.controls.reset}</span>
          </button>
        )}
      </div>

      {/* Expanded Filter Panel */}
      {isOpen && (
        <div className="mt-3 p-4 rounded-xl bg-[#f8efe0] dark:bg-[#1d150e] border border-[#c9b086] dark:border-[#38281a] space-y-4 shadow-sm">
          {/* Resolution Options */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#24160b] dark:text-[#f5ead6] flex items-center gap-1.5">
              <Maximize2 className="w-3.5 h-3.5 text-[#8f341b] dark:text-[#d49a3a]" />
              <span>{t.controls.resolutionQuality}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PEXELS_RESOLUTION_RANGES.map((res) => {
                const isSelected = selectedResolution === res.id;
                return (
                  <button
                    key={res.id}
                    type="button"
                    onClick={() => onChangeResolution(res.id)}
                    className={`western-btn-frame px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer border-2 whitespace-nowrap ${
                      isSelected
                        ? 'bg-[#8f341b] text-[#fffaf0] border-[#6e2410] dark:bg-[#d49a3a] dark:text-[#140e09] dark:border-[#f3d8a8] font-semibold'
                        : 'bg-[#efe1c6]/80 hover:bg-[#e5d1ac] text-[#3d2716] border-[#cfb68a] hover:border-[#8f341b] dark:bg-[#261b12] dark:hover:bg-[#332418] dark:text-[#d8c3a5] dark:border-[#493422] dark:hover:border-[#d49a3a]'
                    }`}
                  >
                    {RESOLUTION_LABELS[lang][res.id]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color Palette Options */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold text-[#24160b] dark:text-[#f5ead6] flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-[#8f341b] dark:text-[#d49a3a]" />
                <span>{t.controls.colorPalette}</span>
              </div>
              <button
                type="button"
                onClick={() => setShowCustomHexInput(!showCustomHexInput)}
                className="text-[11px] font-semibold text-[#8f341b] dark:text-[#d49a3a] hover:underline cursor-pointer"
              >
                {showCustomHexInput ? t.controls.customHexHide : t.controls.customHexAdd}
              </button>
            </div>

            {showCustomHexInput && (
              <form onSubmit={handleApplyCustomHex} className="flex items-center gap-2 pb-1">
                <input
                  type="text"
                  placeholder="#8f341b"
                  value={customHexInput}
                  onChange={(e) => setCustomHexInput(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-[#fffaf0] dark:bg-[#140e09] border border-[#c9b086] dark:border-[#38281a] text-xs text-[#24160b] dark:text-[#f5ead6] font-western-mono w-28 focus:outline-none focus:border-[#8f341b] dark:focus:border-[#d49a3a]"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-lg bg-[#8f341b] dark:bg-[#d49a3a] text-[#fffaf0] dark:text-[#140e09] font-semibold text-xs cursor-pointer"
                >
                  {t.controls.apply}
                </button>
              </form>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {PEXELS_COLOR_PALETTES.map((color) => {
                const isSelected = selectedColor === color.id;
                return (
                  <button
                    key={color.id}
                    type="button"
                    onClick={() => onChangeColor(color.id as PexelsColorPalette)}
                    className={`relative w-6 h-6 rounded-full flex items-center justify-center transition-transform hover:scale-110 cursor-pointer ${
                      isSelected ? 'ring-2 ring-[#8f341b] dark:ring-[#d49a3a] ring-offset-2 ring-offset-[#f8efe0] dark:ring-offset-[#1d150e]' : ''
                    }`}
                    style={{
                      backgroundColor: color.id === 'all' ? '#b89e78' : color.hex,
                      border: color.border ? `1px solid ${color.border}` : '1px solid rgba(36,22,11,0.2)',
                    }}
                    title={COLOR_LABELS[lang][color.id] || color.name}
                    aria-label={COLOR_LABELS[lang][color.id] || color.name}
                  >
                    {isSelected && (
                      <Check
                        className={`w-3 h-3 ${
                          color.id === 'white' || color.id === 'yellow' ? 'text-[#24160b]' : 'text-white'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
