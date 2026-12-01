import React, { useEffect } from 'react';
import { Heart } from 'lucide-react';
import { CowboyHatIcon } from './WesternMotifs';
import { WallpaperCategory } from '../types';

interface NavbarProps {
  activeTab: 'wallpapers' | 'favorites';
  setActiveTab: (tab: 'wallpapers' | 'favorites') => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  favoritesCount: number;
  selectedCategory?: WallpaperCategory;
  onSelectCategory?: (category: WallpaperCategory) => void;
  onOpenPrivacyModal: () => void;
  onOpenNextjsModal?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  setSearchQuery,
  favoritesCount,
  selectedCategory = 'all',
  onSelectCategory,
  onOpenPrivacyModal,
}) => {
  // Keyboard shortcut '/' or 'Cmd+K' to focus hero search input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        (e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        const heroInput = document.getElementById('hero-search-input');
        if (heroInput) {
          heroInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
          heroInput.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleNavCategory = (cat: WallpaperCategory) => {
    setActiveTab('wallpapers');
    setSearchQuery('');
    onSelectCategory?.(cat);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header
      id="main-navigation-header"
      className="sticky top-0 z-40 w-full border-b border-[#c9b086]/80 dark:border-[#38281a] bg-[#f4ead5]/92 dark:bg-[#140e09]/92 backdrop-blur-md mobile-no-blur transition-colors duration-200 safe-top"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single-line Brand Wordmark with Cowboy Hat Mark */}
        <button
          type="button"
          onClick={() => handleNavCategory('all')}
          className="flex items-center gap-2.5 text-[#24160b] dark:text-[#f5ead6] hover:text-[#8f341b] dark:hover:text-[#d49a3a] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <CowboyHatIcon className="w-6 h-4 text-[#8f341b] dark:text-[#d49a3a] shrink-0" />
          <span className="font-western-display font-bold text-xl tracking-tight whitespace-nowrap shrink-0">
            PixelDrop
          </span>
        </button>

        {/* Zone 2: Clean Single-Line Typographic Navigation Links */}
        <nav
          aria-label="Primary categories"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5e432c] dark:text-[#b59d7d]"
        >
          <button
            type="button"
            onClick={() => handleNavCategory('all')}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
              activeTab === 'wallpapers' && selectedCategory === 'all'
                ? 'text-[#8f341b] dark:text-[#d49a3a] border-[#8f341b] dark:border-[#d49a3a] font-semibold'
                : 'border-transparent hover:text-[#24160b] dark:hover:text-[#f5ead6] hover:border-[#c9b086]'
            }`}
          >
            Explore
          </button>

          <button
            type="button"
            onClick={() => handleNavCategory('western')}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
              activeTab === 'wallpapers' && selectedCategory === 'western'
                ? 'text-[#8f341b] dark:text-[#d49a3a] border-[#8f341b] dark:border-[#d49a3a] font-semibold'
                : 'border-transparent hover:text-[#24160b] dark:hover:text-[#f5ead6] hover:border-[#c9b086]'
            }`}
          >
            Wild West
          </button>

          <button
            type="button"
            onClick={() => handleNavCategory('nature')}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
              activeTab === 'wallpapers' && selectedCategory === 'nature'
                ? 'text-[#8f341b] dark:text-[#d49a3a] border-[#8f341b] dark:border-[#d49a3a] font-semibold'
                : 'border-transparent hover:text-[#24160b] dark:hover:text-[#f5ead6] hover:border-[#c9b086]'
            }`}
          >
            Nature
          </button>

          <button
            type="button"
            onClick={() => handleNavCategory('minimalist')}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
              activeTab === 'wallpapers' && selectedCategory === 'minimalist'
                ? 'text-[#8f341b] dark:text-[#d49a3a] border-[#8f341b] dark:border-[#d49a3a] font-semibold'
                : 'border-transparent hover:text-[#24160b] dark:hover:text-[#f5ead6] hover:border-[#c9b086]'
            }`}
          >
            Minimal
          </button>

          <button
            type="button"
            onClick={onOpenPrivacyModal}
            className="py-1 whitespace-nowrap shrink-0 border-b-2 border-transparent hover:text-[#24160b] dark:hover:text-[#f5ead6] hover:border-[#c9b086] transition-colors cursor-pointer"
          >
            License
          </button>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            id="nav-tab-favorites"
            type="button"
            onClick={() => {
              setActiveTab(activeTab === 'favorites' ? 'wallpapers' : 'favorites');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
              activeTab === 'favorites'
                ? 'bg-[#8f341b] dark:bg-[#d49a3a] text-[#fffaf0] dark:text-[#140e09] border-transparent'
                : 'bg-[#4a2c18] hover:bg-[#5e3920] dark:bg-[#d49a3a] dark:hover:bg-[#e2ac4d] text-[#f8efe0] dark:text-[#140e09] border-[#382010] dark:border-transparent'
            }`}
          >
            <Heart
              className={`w-3.5 h-3.5 ${
                favoritesCount > 0 ? 'fill-current' : ''
              }`}
            />
            <span>Saved{favoritesCount > 0 ? ` (${favoritesCount})` : ''}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
