import React, { useEffect, useState, useRef } from 'react';
import { Heart, Languages, Monitor, Moon, Search, Smartphone, Sun, LayoutGrid, X } from 'lucide-react';
import { DeviceMode } from '../types';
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
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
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
  theme,
  onToggleTheme,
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

  const orientOptions: { mode: DeviceMode; label: string; icon: React.ReactNode }[] = [
    { mode: 'all', label: isAr ? 'الكل' : 'All', icon: <LayoutGrid className="w-3.5 h-3.5" /> },
    { mode: 'phone', label: isAr ? 'هاتف 9:16' : 'Phone 9:16', icon: <Smartphone className="w-3.5 h-3.5" /> },
    { mode: 'desktop', label: isAr ? 'حاسوب 16:9' : 'Desktop 16:9', icon: <Monitor className="w-3.5 h-3.5" /> },
  ];

  return (
    <header
      id="main-navigation-header"
      className="sticky top-0 z-40 w-full bg-[#fafafa]/96 dark:bg-[#0b0b0d]/96 border-b border-[#e4e4e7] dark:border-[#1f1f26] safe-top"
    >
      <div className="max-w-[1800px] mx-auto px-3 sm:px-5 h-15 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Compact Brand Wordmark */}
        <button
          type="button"
          onClick={onResetHome}
          className="flex items-center gap-2 text-[#111115] dark:text-[#f4f4f6] hover:opacity-85 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
          aria-label="PixelDrop Home"
        >
          <span className="w-8 h-8 rounded-full overflow-hidden border border-[#e4e4e7] dark:border-[#2f2f38] bg-[#f1f1f4] dark:bg-[#141418] flex items-center justify-center shrink-0">
            {!logoFallback ? (
              <img
                src={brandCrestIcon}
                alt="PixelDrop"
                referrerPolicy="no-referrer"
                onError={() => setLogoFallback(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-xs font-extrabold text-[#e11d48]">P</span>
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
          <div className="flex items-center h-10 rounded-full bg-[#f1f1f4] hover:bg-[#e9e9ef] focus-within:bg-white dark:bg-[#16161b] dark:hover:bg-[#1c1c23] dark:focus-within:bg-[#1b1b22] border border-[#e4e4e7] focus-within:border-[#a1a1aa] dark:border-[#26262f] dark:focus-within:border-[#52525e] transition-colors px-3.5 gap-2">
            <Search className="w-4 h-4 text-[#71717a] dark:text-[#8c8c99] shrink-0" />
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
              className="w-full min-w-0 bg-transparent text-sm text-[#111115] dark:text-[#f4f4f6] placeholder-[#71717a] dark:placeholder-[#7f7f8c] focus:outline-none"
            />
            {localInput && (
              <button
                type="button"
                onClick={handleClear}
                aria-label={isAr ? 'مسح البحث' : 'Clear search'}
                className="p-1 rounded-full text-[#71717a] hover:text-[#111115] hover:bg-[#e4e4e7] dark:text-[#a1a1aa] dark:hover:text-[#f4f4f6] dark:hover:bg-[#2a2a33] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </form>

        {/* Right: Orientation Toggle (Desktop) + Pack Link + Saved + Theme + Lang */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div
            role="group"
            aria-label="Wallpaper orientation"
            className="hidden lg:flex items-center p-0.5 rounded-full bg-[#f1f1f4] dark:bg-[#16161b] border border-[#e4e4e7] dark:border-[#26262f]"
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
                      ? 'bg-[#111115] text-white dark:bg-[#f4f4f6] dark:text-[#0b0b0d]'
                      : 'text-[#62626d] hover:text-[#111115] dark:text-[#a1a1aa] dark:hover:text-[#f4f4f6]'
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
            className="hidden xl:inline-flex items-center px-3 py-2 rounded-full text-xs font-medium text-[#62626d] hover:text-[#111115] hover:bg-[#f1f1f4] dark:text-[#b4b4c0] dark:hover:text-[#f4f4f6] dark:hover:bg-[#1a1a21] transition-colors whitespace-nowrap shrink-0"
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
                ? 'bg-[#111115] text-white border-[#111115] dark:bg-[#f4f4f6] dark:text-[#0b0b0d] dark:border-[#f4f4f6]'
                : 'bg-[#f1f1f4] hover:bg-[#e4e4e7] text-[#111115] border-[#e4e4e7] dark:bg-[#16161b] dark:hover:bg-[#22222a] dark:text-[#e4e4e7] dark:border-[#26262f]'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${favoritesCount > 0 ? 'fill-current text-[#e11d48]' : ''}`} />
            {favoritesCount > 0 && <span className="tabular-nums">{favoritesCount}</span>}
          </button>

          <button
            id="btn-theme-toggle"
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? (isAr ? 'الوضع الفاتح' : 'Switch to light mode') : (isAr ? 'الوضع الداكن' : 'Switch to dark mode')}
            title={theme === 'dark' ? (isAr ? 'الوضع الفاتح' : 'Light mode') : (isAr ? 'الوضع الداكن' : 'Dark mode')}
            className="h-9 w-9 rounded-full flex items-center justify-center cursor-pointer transition-colors shrink-0 bg-[#f1f1f4] hover:bg-[#e4e4e7] text-[#111115] border border-[#e4e4e7] dark:bg-[#16161b] dark:hover:bg-[#22222a] dark:text-[#f4f4f6] dark:border-[#26262f]"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-[#f59e0b]" /> : <Moon className="w-4 h-4 text-[#3f3f46]" />}
          </button>

          <button
            id="btn-lang-toggle"
            type="button"
            onClick={toggleLang}
            aria-label={isAr ? 'Switch language to English' : 'التبديل إلى اللغة العربية'}
            title={isAr ? 'Switch to English' : 'العربية'}
            className="h-9 px-2.5 rounded-full text-xs font-medium flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap shrink-0 bg-[#f1f1f4] hover:bg-[#e4e4e7] text-[#111115] border border-[#e4e4e7] dark:bg-[#16161b] dark:hover:bg-[#22222a] dark:text-[#d4d4d8] dark:border-[#26262f]"
          >
            <Languages className="w-3.5 h-3.5 text-[#62626d] dark:text-[#a1a1aa]" />
            <span className="hidden sm:inline">{isAr ? 'EN' : 'ع'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
