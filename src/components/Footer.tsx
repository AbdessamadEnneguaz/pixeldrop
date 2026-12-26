import React from 'react';
import { WallpaperCategory } from '../types';
import { SEO_COLLECTIONS, SeoCollection } from '../data/collections';
import { CowboyHatIcon, FrontierMapDivider } from './WesternMotifs';
import { CheckCircle2, Instagram, Smartphone } from 'lucide-react';
import { INSTAGRAM_HANDLE, INSTAGRAM_URL, isInsideApp } from '../utils/appRuntime';
import { useLanguage } from '../context/LanguageContext';
import { COLLECTION_LABELS } from '../i18n/translations';

export type LegalTab = 'privacy' | 'terms' | 'dmca' | 'contact';

interface FooterProps {
  onSelectCategory?: (category: WallpaperCategory) => void;
  onSelectCollection?: (collection: SeoCollection) => void;
  onOpenFavorites?: () => void;
  onOpenLegal?: (tab: LegalTab) => void;
  onOpenApkModal?: () => void;
  onOpenPack?: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onSelectCategory,
  onSelectCollection,
  onOpenFavorites,
  onOpenLegal,
  onOpenApkModal,
  onOpenPack,
}) => {
  const { lang, t } = useLanguage();
  const currentYear = new Date().getFullYear();
  const alreadyInstalled = isInsideApp();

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
              {t.footer.description}
            </p>
            <div className="text-[11px] font-western-mono text-[#8f341b] dark:text-[#d49a3a]">
              {t.footer.tagline}
            </div>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8f341b] dark:text-[#d49a3a] hover:underline"
            >
              <Instagram className="w-3.5 h-3.5" />
              <span>{INSTAGRAM_HANDLE}</span>
            </a>
          </div>

          {/* Col 2: Popular Categories */}
          <div>
            <h4 className="font-western-display font-bold text-[#24160b] dark:text-[#f5ead6] text-sm mb-3">
              {t.footer.thematicCollections}
            </h4>
            <ul className="space-y-2 text-xs">
              {SEO_COLLECTIONS.slice(0, 7).map((col) => (
                <li key={col.slug}>
                  <a
                    href={col.path}
                    onClick={(e) => {
                      e.preventDefault();
                      if (onSelectCollection) {
                        onSelectCollection(col);
                      } else {
                        onSelectCategory?.(col.category);
                      }
                    }}
                    className="hover:text-[#8f341b] dark:hover:text-[#d49a3a] transition-colors cursor-pointer"
                  >
                    {COLLECTION_LABELS[lang][col.slug] || col.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 3: Explore */}
          <div>
            <h4 className="font-western-display font-bold text-[#24160b] dark:text-[#f5ead6] text-sm mb-3">
              {t.footer.explore}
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
                  {t.footer.trending}
                </a>
              </li>
              <li>
                <a
                  href="/?source=pinterest"
                  className="hover:text-[#8f341b] dark:hover:text-[#d49a3a] transition-colors cursor-pointer"
                >
                  {t.footer.pinterest}
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenFavorites?.()}
                  className="hover:text-[#8f341b] dark:hover:text-[#d49a3a] transition-colors cursor-pointer"
                >
                  {t.footer.saved}
                </button>
              </li>
              <li>
                <a
                  href="/pack"
                  onClick={(e) => {
                    if (onOpenPack) {
                      e.preventDefault();
                      onOpenPack();
                    }
                  }}
                  className="hover:text-[#8f341b] dark:hover:text-[#d49a3a] transition-colors cursor-pointer"
                >
                  {t.nav.pack}
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleLegalClick('contact', '/contact')}
                  className="hover:text-[#8f341b] dark:hover:text-[#d49a3a] transition-colors cursor-pointer"
                >
                  {t.footer.contact}
                </button>
              </li>
              <li>
                {alreadyInstalled ? (
                  <span className="inline-flex items-center gap-1.5 text-[#8f341b] dark:text-[#d49a3a] font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{t.footer.installed}</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenApkModal?.()}
                    className="inline-flex items-center gap-1.5 font-semibold text-[#8f341b] dark:text-[#d49a3a] hover:underline transition-colors cursor-pointer"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>{t.footer.downloadApk}</span>
                  </button>
                )}
              </li>
            </ul>
          </div>

          {/* Col 4: Legal & Policies */}
          <div>
            <h4 className="font-western-display font-bold text-[#24160b] dark:text-[#f5ead6] text-sm mb-3">
              {t.footer.legalHeading}
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <button
                  type="button"
                  onClick={() => handleLegalClick('privacy', '/privacy')}
                  className="hover:text-[#8f341b] dark:hover:text-[#d49a3a] transition-colors cursor-pointer"
                >
                  {t.footer.privacyLong}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleLegalClick('terms', '/terms')}
                  className="hover:text-[#8f341b] dark:hover:text-[#d49a3a] transition-colors cursor-pointer"
                >
                  {t.footer.termsLong}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleLegalClick('dmca', '/dmca')}
                  className="hover:text-[#8f341b] dark:hover:text-[#d49a3a] transition-colors cursor-pointer"
                >
                  {t.footer.dmcaLong}
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 border-t border-[#c9b086]/60 dark:border-[#38281a] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#5e432c] dark:text-[#b59d7d]">
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 text-center sm:text-start">
            <p>{t.footer.copyright(currentYear)}</p>
            <span className="hidden sm:inline" aria-hidden="true">·</span>
            <p>
              {t.footer.designedBy}{' '}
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
              {t.footer.privacyShort}
            </button>
            <span aria-hidden="true">·</span>
            <button type="button" onClick={() => handleLegalClick('terms', '/terms')} className="hover:underline cursor-pointer">
              {t.footer.termsShort}
            </button>
            <span aria-hidden="true">·</span>
            <button type="button" onClick={() => handleLegalClick('dmca', '/dmca')} className="hover:underline cursor-pointer">
              {t.footer.dmcaShort}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
