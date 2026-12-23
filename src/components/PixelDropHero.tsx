import React, { useState, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import { WallpaperCategory } from '../types';
import { CowboyHatIcon, CompassRoseIcon } from './WesternMotifs';
import heroCowboyEmblem from '../assets/images/western_cowboy_hero_emblem_1796144799493.jpg';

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

const GENRE_FILTERS: {
  id: WallpaperCategory;
  label: string;
}[] = [
  { id: 'all', label: 'All Wallpapers' },
  { id: 'western', label: 'Wild West' },
  { id: 'nature', label: 'Nature' },
  { id: 'amoled', label: 'Dark & AMOLED' },
  { id: 'space', label: 'Space' },
  { id: 'minimalist', label: 'Minimalist' },
  { id: 'cars', label: 'Cars' },
  { id: 'anime', label: 'Anime' },
  { id: 'abstract', label: 'Abstract' },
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
  const [localInput, setLocalInput] = useState(searchQuery);
  const [heroImgError, setHeroImgError] = useState(false);

  useEffect(() => {
    setLocalInput(searchQuery);
  }, [searchQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = localInput.trim();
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
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Column: Frontier Typography + Interactive Search & Genre Strip */}
        <div className="lg:col-span-7 flex flex-col justify-between bg-[#f8efe0]/92 dark:bg-[#1d150e]/92 border border-[#c9b086] dark:border-[#38281a] rounded-2xl p-5 sm:p-7 shadow-sm">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-western-mono text-[#8f341b] dark:text-[#d49a3a]">
              <CompassRoseIcon className="w-4 h-4 shrink-0" />
              <span>{badgeOverride || 'Ultra HD Wallpaper Archive'}</span>
              <span aria-hidden="true">·</span>
              <span>
                {showingCount !== undefined && showingCount > 0 && totalCount > showingCount
                  ? `Showing ${showingCount.toLocaleString()} of ${totalCount.toLocaleString()}+`
                  : totalCount > 0
                  ? `${totalCount.toLocaleString()}+ Curated`
                  : 'Desktop & Mobile'}
              </span>
            </div>

            <h1 className="font-western-display text-3xl sm:text-4xl lg:text-[2.65rem] font-bold tracking-tight text-[#24160b] dark:text-[#f5ead6] leading-[1.15] [text-wrap:balance]">
              {headingOverride || 'Frontier Horizons & Ultra HD Wallpapers for Every Screen'}
            </h1>

            <p className="text-sm sm:text-[15px] text-[#5e432c] dark:text-[#b59d7d] max-w-xl leading-relaxed">
              {descriptionOverride ||
                'Browse desert canyons, wild frontier photography, minimalist landscapes, and crisp wallpapers auto-fitted to your exact screen resolution.'}
            </p>
          </div>

          {/* Interactive Search Input */}
          <div className="mt-6 space-y-4">
            <form onSubmit={handleSubmit} className="w-full">
              <div className="flex items-center rounded-xl bg-[#fffaf0] dark:bg-[#140e09] border border-[#b99c6b] dark:border-[#493422] focus-within:border-[#8f341b] dark:focus-within:border-[#d49a3a] focus-within:ring-2 focus-within:ring-[#8f341b]/20 dark:focus-within:ring-[#d49a3a]/25 transition-all">
                <Search className="w-4 h-4 text-[#78573a] dark:text-[#b59d7d] ml-3.5 shrink-0" />

                <input
                  id="hero-search-input"
                  type="text"
                  placeholder="Search wallpapers (e.g. desert sunset, porsche, dark mountains, anime)..."
                  value={localInput}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setLocalInput(nextVal);
                    onSearchChange(nextVal);
                  }}
                  className="w-full bg-transparent px-3 py-3 text-sm text-[#24160b] dark:text-[#f5ead6] placeholder-[#8a6c4e] dark:placeholder-[#877156] focus:outline-none"
                />

                {localInput && (
                  <button
                    type="button"
                    onClick={handleClear}
                    className="p-2 text-[#78573a] hover:text-[#24160b] dark:text-[#b59d7d] dark:hover:text-[#f5ead6] cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}

                <button
                  type="submit"
                  className="western-btn-frame m-1.5 px-4 py-2 rounded-lg bg-[#8f341b] hover:bg-[#772914] dark:bg-[#d49a3a] dark:hover:bg-[#e3ab4c] text-[#fffaf0] dark:text-[#140e09] border-2 border-[#6e2410] dark:border-[#f3d8a8]/60 font-semibold text-xs sm:text-sm cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
                >
                  Search
                </button>
              </div>
            </form>

            {/* Interactive Category Filter Buttons */}
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Wallpaper genres">
              {GENRE_FILTERS.map((cat) => {
                const isActive = !searchQuery && selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setLocalInput('');
                      onSearchChange('');
                      onSelectCategory(cat.id);
                    }}
                    className={`western-btn-frame px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 border-2 shadow-xs ${
                      isActive
                        ? 'bg-[#4a2c18] text-[#f8efe0] border-[#24160b] dark:bg-[#d49a3a] dark:text-[#140e09] dark:border-[#f3d8a8] font-semibold shadow-sm'
                        : 'bg-[#efe1c6]/90 hover:bg-[#e4cfa7] text-[#3d2716] border-[#c2a472] hover:border-[#8f341b] dark:bg-[#261b12] dark:hover:bg-[#332418] dark:text-[#d8c3a5] dark:border-[#493422] dark:hover:border-[#d49a3a]'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Cowboy Hat & Frontier Map Illustration Card */}
        <button
          type="button"
          onClick={() => {
            setLocalInput('');
            onSearchChange('');
            onSelectCategory('western');
          }}
          className="lg:col-span-5 group relative rounded-2xl overflow-hidden border border-[#c9b086] dark:border-[#38281a] bg-[#e6d4b5] dark:bg-[#1d150e] text-left cursor-pointer min-h-[220px] lg:min-h-full western-card"
          title="Explore Wild West & Frontier 4K Wallpapers"
        >
          {!heroImgError ? (
            <img
              src={heroCowboyEmblem}
              alt="Vintage Western cowboy Stetson hat resting on an old frontier map beside a brass compass"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgError(true)}
              className="w-full h-full object-cover lg:h-full transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-[#e7d4b1] to-[#cfaf7e] dark:from-[#261b12] dark:to-[#140e09] text-[#4a2c18] dark:text-[#d49a3a]">
              <CowboyHatIcon className="w-20 h-14 mb-3" />
              <span className="font-western-display font-bold text-lg">Western Frontier Collection</span>
            </div>
          )}

          {/* Strong Multi-Stop Dark Scrim so title never clashes with underlying map lettering */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b0603]/96 via-[#120904]/80 via-42% to-transparent pointer-events-none" />

          <div className="absolute bottom-0 inset-x-0 p-4 sm:p-5 flex items-end justify-between gap-3 text-[#f8efe0]">
            <div className="bg-[#0e0804]/65 backdrop-blur-[3px] rounded-xl px-3.5 py-2 border border-[#f8efe0]/15 shadow-lg">
              <span className="text-[11px] font-western-mono text-[#f0cb82] block tracking-wide">
                Featured Dispatch
              </span>
              <span className="font-western-display text-lg font-bold leading-snug block text-[#fffaf0] drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
                Wild West &amp; Desert Horizons
              </span>
            </div>
            <span className="px-3.5 py-2 rounded-lg bg-[#8f341b]/95 group-hover:bg-[#a63d20] border border-[#f3d8a8]/45 text-xs font-semibold whitespace-nowrap shrink-0 text-[#fffaf0] shadow-lg transition-colors">
              Explore Collection
            </span>
          </div>
        </button>
      </div>
    </section>
  );
};
