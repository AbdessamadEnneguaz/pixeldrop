import React from 'react';
import { WallpaperCategory } from '../types';
import { SeoCollection } from '../data/collections';
import { CheckCircle2, Instagram, Smartphone } from 'lucide-react';
import { INSTAGRAM_HANDLE, INSTAGRAM_URL, isInsideApp } from '../utils/appRuntime';
import { useLanguage } from '../context/LanguageContext';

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
  onOpenLegal,
  onOpenApkModal,
  onOpenPack,
}) => {
  const { lang } = useLanguage();
  const isAr = lang === 'ar';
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
      className="w-full mt-8 border-t border-[#e4e4e7] dark:border-[#1f1f26] bg-[#fafafa] dark:bg-[#0b0b0d] text-[#62626d] dark:text-[#8c8c99] text-xs relative z-10"
    >
      <div className="max-w-[1800px] mx-auto px-4 sm:px-6 py-7 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
          <span className="font-semibold text-[#111115] dark:text-[#f4f4f6]">PixelDrop</span>
          <span aria-hidden="true">·</span>
          <span>© {currentYear}</span>
          <span aria-hidden="true">·</span>
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:text-[#111115] dark:hover:text-[#f4f4f6] transition-colors"
          >
            <Instagram className="w-3.5 h-3.5" />
            <span>{INSTAGRAM_HANDLE}</span>
          </a>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4">
          <a
            href="/pack"
            onClick={(e) => {
              if (onOpenPack) {
                e.preventDefault();
                onOpenPack();
              }
            }}
            className="hover:text-[#111115] dark:hover:text-[#f4f4f6] transition-colors cursor-pointer"
          >
            {isAr ? 'حزمة 4K' : '4K Pack'}
          </a>
          {alreadyInstalled ? (
            <span className="inline-flex items-center gap-1 text-[#27272a] dark:text-[#d4d4d8]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{isAr ? 'التطبيق مثبّت' : 'App Installed'}</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onOpenApkModal?.()}
              className="inline-flex items-center gap-1 hover:text-[#111115] dark:hover:text-[#f4f4f6] transition-colors cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>{isAr ? 'تطبيق Android' : 'Android APK'}</span>
            </button>
          )}
          <button type="button" onClick={() => handleLegalClick('privacy', '/privacy')} className="hover:text-[#111115] dark:hover:text-[#f4f4f6] transition-colors cursor-pointer">
            {isAr ? 'الخصوصية' : 'Privacy'}
          </button>
          <button type="button" onClick={() => handleLegalClick('terms', '/terms')} className="hover:text-[#111115] dark:hover:text-[#f4f4f6] transition-colors cursor-pointer">
            {isAr ? 'الشروط' : 'Terms'}
          </button>
          <button type="button" onClick={() => handleLegalClick('dmca', '/dmca')} className="hover:text-[#111115] dark:hover:text-[#f4f4f6] transition-colors cursor-pointer">
            DMCA
          </button>
          <button type="button" onClick={() => handleLegalClick('contact', '/contact')} className="hover:text-[#111115] dark:hover:text-[#f4f4f6] transition-colors cursor-pointer">
            {isAr ? 'تواصل' : 'Contact'}
          </button>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
