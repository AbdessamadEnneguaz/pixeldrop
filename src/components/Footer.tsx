import React from 'react';
import { WallpaperCategory } from '../types';
import { CowboyHatIcon, FrontierMapDivider } from './WesternMotifs';

export type LegalTab = 'privacy' | 'terms' | 'dmca' | 'contact';

interface FooterProps {
  onSelectCategory?: (category: WallpaperCategory) => void;
  onOpenFavorites?: () => void;
  onOpenLegal?: (tab: LegalTab) => void;
}

export const Footer: React.FC<FooterProps> = ({
  onSelectCategory,
  onOpenFavorites,
  onOpenLegal,
}) => {
  const currentYear = new Date().getFullYear();

  const handleLegalClick = (tab: LegalTab, fallbackHref: string) => {
    if (onOpenLegal) {
      onOpenLegal(tab);
    } else {
      window.location.href = fallbackHref;
    }
  };

  return (
    <footer
      id="global-footer"
      className="w-full mt-14 border-t border-[#c9b086] dark:border-[#38281a] bg-[#e9d8b8]/92 dark:bg-[#110c08]/95 text-[#5e432c] dark:text-[#b59d7d] text-xs relative z-10 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <FrontierMapDivider />

        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pt-2">
          {/* Col 1: Brand */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 text-[#24160b] dark:text-[#f5ead6]">
              <CowboyHatIcon className="w-6 h-4 text-[#8f341b] dark:text-[#d49a3a]" />
              <span className="font-western-display font-bold text-lg tracking-tight">
                PixelDrop
              </span>
            </div>
            <p className="text-xs text-[#5e432c] dark:text-[#b59d7d] leading-relaxed">
              Free 4K and Ultra HD wallpapers for desktop, phone, and tablet. Explore frontier vistas, desert canyons, nature, and minimalist art.
            </p>
            <div className="text-[11px] font-western-mono text-[#8f341b] dark:text-[#d49a3a]">
              Ultra HD 4K · Desktop &amp; Mobile · Free Personal Use
            </div>
          </div>

          {/* Col 2: Popular Categories */}
          <div>
            <h4 className="font-western-display font-bold text-[#24160b] dark:text-[#f5ead6] text-sm mb-3">
              Popular Trails
            </h4>
            <ul className="space-y-2 text-xs">
              {[
                { id: 'western', label: 'Wild West & Frontier' },
                { id: 'nature', label: 'Nature & Mountains' },
                { id: 'amoled', label: 'Dark & AMOLED' },
                { id: 'anime', label: 'Anime & Scenery 4K' },
                { id: 'space', label: 'Deep Space & Galaxy' },
                { id: 'minimalist', label: 'Minimalist Aesthetic' },
                { id: 'cars', label: 'Classic & Supercars' },
              ].map((cat) => (
                <li key={cat.id}>
                  <a
                    href={`/?category=${cat.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onSelectCategory?.(cat.id as WallpaperCategory);
                    }}
                    className="hover:text-[#8f341b] dark:hover:text-[#d49a3a] transition-colors cursor-pointer"
                  >
                    {cat.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 3: Explore */}
          <div>
            <h4 className="font-western-display font-bold text-[#24160b] dark:text-[#f5ead6] text-sm mb-3">
              Explore
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <a
                  href="/?category=trending"
                  onClick={(e) => {
                    e.preventDefault();
                    onSelectCategory?.('trending');
                  }}
                  className="hover:text-[#8f341b] dark:hover:text-[#d49a3a] transition-colors cursor-pointer"
                >
                  Trending 4K Wallpapers
                </a>
              </li>
              <li>
                <a
                  href="/?source=pinterest"
                  className="hover:text-[#8f341b] dark:hover:text-[#d49a3a] transition-colors cursor-pointer"
                >
                  Pinterest Wallpapers Feed
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenFavorites?.()}
                  className="hover:text-[#8f341b] dark:hover:text-[#d49a3a] transition-colors cursor-pointer"
                >
                  Saved Wallpapers
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleLegalClick('contact', '/contact')}
                  className="hover:text-[#8f341b] dark:hover:text-[#d49a3a] transition-colors cursor-pointer"
                >
                  Contact &amp; Submit
                </button>
              </li>
            </ul>
          </div>

          {/* Col 4: Legal & Policies */}
          <div>
            <h4 className="font-western-display font-bold text-[#24160b] dark:text-[#f5ead6] text-sm mb-3">
              Legal &amp; License
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <button
                  type="button"
                  onClick={() => handleLegalClick('privacy', '/privacy')}
                  className="hover:text-[#8f341b] dark:hover:text-[#d49a3a] transition-colors cursor-pointer"
                >
                  Privacy Policy (GDPR / CCPA)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleLegalClick('terms', '/terms')}
                  className="hover:text-[#8f341b] dark:hover:text-[#d49a3a] transition-colors cursor-pointer"
                >
                  Terms of Service &amp; License
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleLegalClick('dmca', '/dmca')}
                  className="hover:text-[#8f341b] dark:hover:text-[#d49a3a] transition-colors cursor-pointer"
                >
                  DMCA Copyright
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 border-t border-[#c9b086]/60 dark:border-[#38281a] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#5e432c] dark:text-[#b59d7d]">
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 text-center sm:text-left">
            <p>© {currentYear} PixelDrop. Free 4K wallpapers for desktop and mobile.</p>
            <span className="hidden sm:inline" aria-hidden="true">·</span>
            <p>
              Designed by{' '}
              <a
                href="https://abdessamad-enneguaz.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#8f341b] dark:text-[#d49a3a] hover:underline"
              >
                Abdessamad
              </a>
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => handleLegalClick('privacy', '/privacy')} className="hover:underline cursor-pointer">
              Privacy
            </button>
            <span aria-hidden="true">·</span>
            <button type="button" onClick={() => handleLegalClick('terms', '/terms')} className="hover:underline cursor-pointer">
              Terms
            </button>
            <span aria-hidden="true">·</span>
            <button type="button" onClick={() => handleLegalClick('dmca', '/dmca')} className="hover:underline cursor-pointer">
              DMCA
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
