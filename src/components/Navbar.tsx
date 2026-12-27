import React, { useEffect, useState, useRef } from 'react';
import { Heart, Languages, Monitor, Search, Smartphone, LayoutGrid, X } from 'lucide-react';
import { DeviceMode } from '../types';
import { CowboyHatIcon } from './WesternMotifs';
import brandCrestIcon from '../assets/images/pixeldrop_brand_icon_1796327422864.jpg';
import { useLanguage } from '../context/LanguageContext';

interface NavbarProps {
  activeTab: 'wallpapers' | 'favorites';
  setActiveTab: (tab: 'wallpapers' | 'favorites') => void;
  searchQuery: string;
  onSearchInput: (value: string) => void;
  onSearchSubmit: (value: string) => void;
  deviceMode: DeviceMode;
  onChangeDeviceMode: (mode: DeviceMode) => void;
  favoritesCount: number;
  onResetHome: () => void;
  onOpenPack?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  searchQuery,
  onSearchInput,
  onSearchSubmit,
  deviceMode,
  onChangeDeviceMode,
  favoritesCount,
  onResetHome,
  onOpenPack,
}) => {
  const { lang, toggleLang } = useLanguage();
  const isAr = lang === 'ar';
  const [logoFallback, setLogoFallback] = useState(false);
  const [localInput, setLocalInput] = useState(searchQuery);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setLocalInput(searchQuery);
  }, [searchQuery]);

  // Keyboard shortcut '/' or 'Cmd+K' to focus pill search bar
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        (e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    inputRef.current?.blur();
    onSearchSubmit(localInput.trim());
  };

  const handleClear = () => {
    setLocalInput('');
    onSearchInput('');
    onSearchSubmit('');
    inputRef.current?.focus();
  };

  const orientOptions: { mode: DeviceMode; label: string; shortLabel: string; icon: React.ReactNode }[] = [
    { mode: 'all', label: isAr ? 'الكل' : 'All', shortLabel: isAr ? 'الكل' : 'All', icon: <LayoutGrid className="w-3.5 h-3.5" /> },
    { mode: 'phone', label: isAr ? 'هاتف 9:16' : 'Phone 9:16', shortLabel: '9:16', icon: <Smartphone className="w-3.5 h-3.5" /> },
    { mode: 'desktop', label: isAr ? 'حاسوب 16:9' : 'Desktop 16:9', shortLabel: '16:9', icon: <Monitor className="w-3.5 h-3.5" /> },
  ];

  return (
    <header
      id="main-navigation-header"
      className="sticky top-0 z-40 w-full bg-[#0b0b0d]/92 backdrop-blur-xl border-b border-[#1f1f26] safe-top"
    >
      <div className="max-w-[1800px] mx-auto px-3 sm:px-5 h-16 flex items-center justify-between gap-2.5 sm:gap-4">
        {/* Left: Compact Brand Wordmark */}
        <button
          type="button"
          onClick={onResetHome}
          className="flex items-center gap-2 text-[#f4f4f6] hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
          aria-label="PixelDrop Home"
        >
          <span className="w-8 h-8 rounded-full overflow-hidden border border-[#2f2f38] bg-[#141418] flex items-center justify-center shrink-0">
            {!logoFallback ? (
              <img
                src={brandCrestIcon}
                alt="PixelDrop"
                referrerPolicy="no-referrer"
                onError={() => setLogoFallback(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <CowboyHatIcon className="w-4 h-3 text-[#e11d48]" />
            )}
          </span>
          <span className="font-bold text-[17px] tracking-tight hidden sm:inline">
            PixelDrop
          </span>
        </button>

        {/* Center: Pill-Shaped Instant Search Bar */}
        <form
          onSubmit={handleSubmit}
          role="search"
          autoComplete="off"
          className="flex-1 max-w-2xl min-w-0"
        >
          <div className="flex items-center h-10 rounded-full bg-[#16161b] hover:bg-[#1b1b22] focus-within:bg-[#1b1b22] border border-[#26262f] focus-within:border-[#52525e] transition-colors px-3.5 gap-2.5">
            <Search className="w-4 h-4 text-[#8c8c99] shrink-0" />
            <input
              ref={inputRef}
              id="hero-search-input"
              name="pixeldrop-search"
              type="text"
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={localInput}
              onChange={(e) => {
                const next = e.target.value;
                setLocalInput(next);
                onSearchInput(next);
              }}
              placeholder={
                isAr
                  ? 'ابحث: سيارات، أنمي، ساموراي، دراجات...'
                  : 'Search wallpapers: cars, anime, samurai, bikes...'
              }
              className="w-full min-w-0 bg-transparent text-sm text-[#f4f4f6] placeholder-[#7f7f8c] focus:outline-none"
            />
            {localInput && (
              <button
                type="button"
                onClick={handleClear}
                aria-label={isAr ? 'مسح البحث' : 'Clear search'}
                className="p-1 rounded-full text-[#a1a1aa] hover:text-[#f4f4f6] hover:bg-[#2a2a33] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </form>

        {/* Right: Minimal Orientation Toggle (Desktop) + Subtle Pack Link + Saved + Lang */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div
            role="group"
            aria-label="Wallpaper orientation"
            className="hidden lg:flex items-center p-0.5 rounded-full bg-[#16161b] border border-[#26262f]"
          >
            {orientOptions.map(({ mode, label, icon }) => {
              const active = deviceMode === mode || (mode === 'all' && deviceMode === 'tablet');
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onChangeDeviceMode(mode)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#f4f4f6] text-[#0b0b0d]'
                      : 'text-[#a1a1aa] hover:text-[#f4f4f6]'
                  }`}
                >
                  {icon}
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <a
            id="nav-link-pack"
            href="/pack"
            onClick={(e) => {
              if (onOpenPack) {
                e.preventDefault();
                onOpenPack();
              }
            }}
            className="hidden xl:inline-flex items-center px-3 py-2 rounded-full text-xs font-medium text-[#b4b4c0] hover:text-[#f4f4f6] hover:bg-[#1a1a21] transition-colors whitespace-nowrap shrink-0"
          >
            {isAr ? 'حزمة 4K' : '4K Pack'}
          </a>

          <button
            id="nav-tab-favorites"
            type="button"
            onClick={() => {
              setActiveTab(activeTab === 'favorites' ? 'wallpapers' : 'favorites');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            aria-label={isAr ? 'المحفوظات' : 'Saved wallpapers'}
            title={isAr ? 'المحفوظات' : 'Saved wallpapers'}
            className={`h-9 px-2.5 sm:px-3 rounded-full text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 border ${
              activeTab === 'favorites'
                ? 'bg-[#f4f4f6] text-[#0b0b0d] border-[#f4f4f6]'
                : 'bg-[#16161b] hover:bg-[#22222a] text-[#e4e4e7] border-[#26262f]'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${favoritesCount > 0 ? 'fill-current text-[#e11d48]' : ''}`} />
            {favoritesCount > 0 && <span className="tabular-nums">{favoritesCount}</span>}
          </button>

          <button
            id="btn-lang-toggle"
            type="button"
            onClick={toggleLang}
            aria-label={isAr ? 'Switch language to English' : 'التبديل إلى اللغة العربية'}
            title={isAr ? 'Switch to English' : 'العربية'}
            className="h-9 px-2.5 rounded-full text-xs font-medium flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap shrink-0 bg-[#16161b] hover:bg-[#22222a] text-[#d4d4d8] border border-[#26262f]"
          >
            <Languages className="w-3.5 h-3.5 text-[#a1a1aa]" />
            <span className="hidden sm:inline">{isAr ? 'EN' : 'ع'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
