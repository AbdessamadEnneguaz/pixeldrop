import React, { useState, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import { WallpaperCategory } from '../types';
import { CompassRoseIcon } from './WesternMotifs';
import { useLanguage } from '../context/LanguageContext';
import { CATEGORY_LABELS } from '../i18n/translations';

interface PixelDropHeroProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit?: (value: string) => void;
  selectedCategory: WallpaperCategory;
  onSelectCategory: (category: WallpaperCategory) => void;
  totalCount: number;
  showingCount?: number;
  headingOverride?: string;
  descriptionOverride?: string;
  badgeOverride?: string;
}

const GENRE_IDS: WallpaperCategory[] = [
  'all',
  'western',
  'nature',
  'amoled',
  'space',
  'minimalist',
  'cars',
  'anime',
  'abstract',
];

export const PixelDropHero: React.FC<PixelDropHeroProps> = ({
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  selectedCategory,
  onSelectCategory,
  totalCount,
  showingCount,
  headingOverride,
  descriptionOverride,
  badgeOverride,
}) => {
  const { lang, t } = useLanguage();
  const [localInput, setLocalInput] = useState(searchQuery);

  useEffect(() => {
    setLocalInput(searchQuery);
  }, [searchQuery]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const val = localInput.trim();
    const inputEl = e.currentTarget.querySelector('input');
    if (inputEl) inputEl.blur();
    if (onSearchSubmit) onSearchSubmit(val);
    else onSearchChange(val);
  };

  const handleClear = () => {
    setLocalInput('');
    if (onSearchSubmit) onSearchSubmit('');
    else onSearchChange('');
  };

  return (
    <section className="w-full pt-4 pb-2">
      <div className="w-full flex flex-col justify-between bg-[#f8efe0]/95 dark:bg-[#1d150e]/95 border border-[#c9b086] dark:border-[#38281a] rounded-2xl p-5 sm:p-7 shadow-sm">
        <div className="space-y-3.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs font-western-mono text-[#8f341b] dark:text-[#d49a3a]">
            <CompassRoseIcon className="w-4 h-4 shrink-0" />
            <span>{badgeOverride || t.hero.badge}</span>
            <span aria-hidden="true">·</span>
            <span>
              {showingCount !== undefined && showingCount > 0 && totalCount > showingCount
                ? t.hero.showingOf(showingCount, totalCount)
                : totalCount > 0
                ? t.hero.curated(totalCount)
                : t.hero.fallbackCount}
            </span>
          </div>

          <h1 className="font-western-display text-3xl sm:text-4xl lg:text-[2.65rem] font-bold tracking-tight text-[#24160b] dark:text-[#f5ead6] leading-[1.18] [text-wrap:balance]">
            {headingOverride || t.hero.heading}
          </h1>

          <p className="text-sm sm:text-[15px] text-[#5e432c] dark:text-[#b59d7d] max-w-2xl leading-relaxed">
            {descriptionOverride || t.hero.description}
          </p>
        </div>

        {/* Interactive Search Input (executes only on Enter or Search button click) */}
        <div className="mt-6 space-y-4">
          <form onSubmit={handleSubmit} role="search" autoComplete="off" className="w-full max-w-3xl">
            <div className="flex items-center rounded-xl bg-[#fffaf0] dark:bg-[#140e09] border border-[#b99c6b] dark:border-[#493422] focus-within:border-[#8f341b] dark:focus-within:border-[#d49a3a] focus-within:ring-2 focus-within:ring-[#8f341b]/20 dark:focus-within:ring-[#d49a3a]/25 transition-all">
              <Search className="w-4 h-4 text-[#78573a] dark:text-[#b59d7d] ms-3.5 shrink-0" />

              <input
                id="hero-search-input"
                name="pixeldrop-search"
                type="text"
                inputMode="search"
                enterKeyHint="search"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder={t.hero.searchPlaceholder}
                value={localInput}
                onChange={(e) => {
                  setLocalInput(e.target.value);
                }}
                className="w-full bg-transparent px-3 py-3 text-sm text-[#24160b] dark:text-[#f5ead6] placeholder-[#8a6c4e] dark:placeholder-[#877156] focus:outline-none"
              />

              {localInput && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="p-2 text-[#78573a] hover:text-[#24160b] dark:text-[#b59d7d] dark:hover:text-[#f5ead6] cursor-pointer"
                  aria-label={t.hero.clearSearchAria}
                >
                  <X className="w-4 h-4" />
                </button>
              )}

              <button
                type="submit"
                className="western-btn-frame m-1.5 px-4 py-2 rounded-lg bg-[#8f341b] hover:bg-[#772914] dark:bg-[#d49a3a] dark:hover:bg-[#e3ab4c] text-[#fffaf0] dark:text-[#140e09] border-2 border-[#6e2410] dark:border-[#f3d8a8]/60 font-semibold text-xs sm:text-sm cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
              >
                {t.hero.searchBtn}
              </button>
            </div>
          </form>

          {/* Interactive Category Filter Buttons */}
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Wallpaper genres">
            {GENRE_IDS.map((catId) => {
              const isActive = !searchQuery && selectedCategory === catId;
              return (
                <button
                  key={catId}
                  type="button"
                  onClick={() => {
                    setLocalInput('');
                    onSearchChange('');
                    onSelectCategory(catId);
                  }}
                  className={`western-btn-frame px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 border-2 shadow-xs ${
                    isActive
                      ? 'bg-[#4a2c18] text-[#f8efe0] border-[#24160b] dark:bg-[#d49a3a] dark:text-[#140e09] dark:border-[#f3d8a8] font-semibold shadow-sm'
                      : 'bg-[#efe1c6]/90 hover:bg-[#e4cfa7] text-[#3d2716] border-[#c2a472] hover:border-[#8f341b] dark:bg-[#261b12] dark:hover:bg-[#332418] dark:text-[#d8c3a5] dark:border-[#493422] dark:hover:border-[#d49a3a]'
                  }`}
                >
                  {CATEGORY_LABELS[lang][catId]}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
