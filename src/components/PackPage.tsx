import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  FolderArchive,
  Image as ImageIcon,
  Languages,
  Layers,
  Lock,
  Monitor,
  Moon,
  Sun,
} from 'lucide-react';
import brandCrestIcon from '../assets/images/pixeldrop_brand_icon_1796327422864.jpg';
import { LegalTab } from './Footer';
import { useLanguage } from '../context/LanguageContext';

interface PackPageProps {
  onNavigateHome: () => void;
  onOpenLegal: (tab: LegalTab) => void;
  theme?: 'dark' | 'light';
  onToggleTheme?: () => void;
}

interface PreviewCardItem {
  id: string;
  title: string;
  titleAr: string;
  spec: string;
  aspect: string;
  category: string;
  categoryAr: string;
  imageUrl: string;
  fallbackGradient: string;
}

const PREVIEW_CARDS: PreviewCardItem[] = [
  {
    id: 'amoled-dark',
    title: 'Obsidian Chrome AMOLED',
    titleAr: 'كروم داكن لشاشات AMOLED',
    spec: '3840×2160',
    aspect: '16:9',
    category: 'AMOLED Dark',
    categoryAr: 'داكن AMOLED',
    imageUrl: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&w=800&q=80&fm=webp',
    fallbackGradient: 'from-[#18181f] via-[#24242f] to-[#0b0b0d]',
  },
  {
    id: 'cyber-desk',
    title: 'Neo-Tokyo Rain Alleyway',
    titleAr: 'أزقة نيو-طوكيو تحت المطر',
    spec: '5120×2160',
    aspect: '21:9',
    category: 'Ultrawide Setup',
    categoryAr: 'شاشة عريضة',
    imageUrl: 'https://images.unsplash.com/photo-1514565131-fce0801e5785?auto=format&fit=crop&w=800&q=80&fm=webp',
    fallbackGradient: 'from-[#181820] via-[#262030] to-[#0c0c10]',
  },
  {
    id: 'deep-space',
    title: 'Cosmic Horizon Nebula',
    titleAr: 'سديم الأفق الكوني',
    spec: '3840×2160',
    aspect: '16:9',
    category: 'Deep Space',
    categoryAr: 'الفضاء العميق',
    imageUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80&fm=webp',
    fallbackGradient: 'from-[#0f1622] via-[#1c2330] to-[#0b0b0d]',
  },
  {
    id: 'alpine-desk',
    title: 'Alpine Lake & Misty Peaks',
    titleAr: 'بحيرة جبلية وقمم ضبابية',
    spec: '3840×2160',
    aspect: '16:9',
    category: 'Minimal Desktop',
    categoryAr: 'سطح مكتب هادئ',
    imageUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80&fm=webp',
    fallbackGradient: 'from-[#121d1a] via-[#1e2d28] to-[#0b0b0d]',
  },
];

const DEFAULT_CPAGRIP_PACK_URL = 'https://installyourfiles.com/1925240';

function getSafeCpaUrl(): string {
  const raw = (import.meta.env.VITE_CPAGRIP_PACK_URL || DEFAULT_CPAGRIP_PACK_URL).trim();
  if (!raw) return '#';
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '#';
  }
  return '#';
}

export const PackPage: React.FC<PackPageProps> = ({
  onNavigateHome,
  onOpenLegal,
  theme = 'dark',
  onToggleTheme,
}) => {
  const { lang, toggleLang } = useLanguage();
  const isAr = lang === 'ar';
  const [logoFallback, setLogoFallback] = useState(false);
  const [failedImages, setFailedImages] = useState<Set<string>>(() => new Set());

  const packUrl = getSafeCpaUrl();
  const isConfigured = packUrl !== '#';

  useEffect(() => {
    const title = isAr
      ? 'حزمة خلفيات 4K والشاشات العريضة الحصرية – PixelDrop'
      : 'Exclusive 4K & Ultrawide Wallpaper Pack – PixelDrop';
    const description = isAr
      ? 'حزمة ZIP منتقاة تضم 40 خلفية بدقة 4K UHD و 21:9 Ultrawide للحاسوب وشاشات AMOLED.'
      : 'Curated ZIP archive of 40 high-resolution 4K UHD and 21:9 ultrawide wallpapers for desktop and AMOLED displays.';

    document.title = title;
    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute('content', content);
    };
    setMeta('meta[name="description"]', description);
    setMeta('meta[property="og:title"]', title);
    setMeta('meta[property="og:description"]', description);
    setMeta('meta[property="og:url"]', `${window.location.origin}/pack`);
    const canonicalEl = document.querySelector('link[rel="canonical"]');
    if (canonicalEl) canonicalEl.setAttribute('href', `${window.location.origin}/pack`);
  }, [isAr]);

  const specs = isAr
    ? [
        { icon: Monitor, label: 'الدقة', value: '3840×2160 & 5120×2160' },
        { icon: ImageIcon, label: 'العدد', value: '40 خلفية منتقاة' },
        { icon: FolderArchive, label: 'الحجم التقريبي', value: 'ZIP · ~85 MB' },
        { icon: Layers, label: 'الصيغ', value: '16:9 / 21:9 / AMOLED' },
      ]
    : [
        { icon: Monitor, label: 'Resolution', value: '3840×2160 & 5120×2160' },
        { icon: ImageIcon, label: 'Included', value: '40 Curated Wallpapers' },
        { icon: FolderArchive, label: 'Archive Size', value: 'ZIP · ~85 MB' },
        { icon: Layers, label: 'Aspect Ratios', value: '16:9 / 21:9 / AMOLED' },
      ];

  const includedItems = isAr
    ? [
        'ملفات JPG / PNG أصلية بدون علامات مائية',
        'متوافقة مع شاشات سطح المكتب 4K والشاشات العريضة 21:9',
        'تشكيلة منتقاة تشمل AMOLED الداكن، النيون، الفضاء والطبيعة',
        'ملف ZIP واحد منظم في مجلدات حسب الفئة',
      ]
    : [
        'Uncompressed JPG/PNG originals with zero watermarks',
        'Sized for 4K desktop monitors and 21:9 ultrawide displays',
        'Curated mix of AMOLED dark, neon city, deep space, and minimal nature',
        'Single ZIP archive neatly organized into category folders',
      ];

  return (
    <div className="min-h-screen min-h-dvh w-full flex flex-col bg-[#fafafa] text-[#111115] dark:bg-[#0b0b0d] dark:text-[#f4f4f6] selection:bg-[#e11d48]/25 relative overflow-x-clip">
      {/* Minimal Header matching main PixelDrop bar */}
      <header className="sticky top-0 z-30 w-full border-b border-[#e4e4e7] dark:border-[#1f1f26] bg-[#fafafa]/96 dark:bg-[#0b0b0d]/96">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-15 flex items-center justify-between gap-4">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome();
            }}
            className="flex items-center gap-2 text-[#111115] dark:text-[#f4f4f6] hover:opacity-85 transition-opacity whitespace-nowrap shrink-0"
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
            <span className="font-bold text-[17px] tracking-tight">PixelDrop</span>
          </a>

          <div className="flex items-center gap-2">
            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                className="h-9 w-9 rounded-full flex items-center justify-center cursor-pointer transition-colors bg-[#f1f1f4] hover:bg-[#e4e4e7] border border-[#e4e4e7] dark:bg-[#16161b] dark:hover:bg-[#22222a] dark:border-[#26262f]"
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4 text-[#f59e0b]" />
                ) : (
                  <Moon className="w-4 h-4 text-[#3f3f46]" />
                )}
              </button>
            )}
            <button
              type="button"
              onClick={toggleLang}
              aria-label={isAr ? 'Switch language to English' : 'التبديل إلى اللغة العربية'}
              className="h-9 px-3 rounded-full text-xs font-medium flex items-center gap-1.5 cursor-pointer border border-[#e4e4e7] dark:border-[#26262f] bg-[#f1f1f4] hover:bg-[#e4e4e7] dark:bg-[#16161b] dark:hover:bg-[#22222a] text-[#111115] dark:text-[#f4f4f6] transition-colors"
            >
              <Languages className="w-3.5 h-3.5 text-[#62626d] dark:text-[#a1a1aa]" />
              <span>{isAr ? 'EN' : 'العربية'}</span>
            </button>
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHome();
              }}
              className="h-9 px-3.5 rounded-full text-xs font-medium flex items-center gap-1.5 border border-[#e4e4e7] dark:border-[#26262f] bg-white hover:bg-[#f1f1f4] dark:bg-[#16161b] dark:hover:bg-[#22222a] text-[#111115] dark:text-[#d4d4d8] transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
              <span>{isAr ? 'المعرض المجاني' : 'Free Gallery'}</span>
            </a>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
        {/* Hero Surface */}
        <section className="rounded-3xl border border-[#e4e4e7] dark:border-[#24242d] bg-white dark:bg-[#141418] p-6 sm:p-10 space-y-7">
          <div className="space-y-4 max-w-3xl">
            <p className="text-xs font-medium text-[#62626d] dark:text-[#a1a1aa]">
              {isAr ? 'حزمة مجمعة اختيارية · بدون اشتراك' : 'Optional curated bundle · No account required'}
            </p>

            <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-[#111115] dark:text-[#f4f4f6] leading-[1.15] [text-wrap:balance]">
              {isAr ? 'حزمة خلفيات 4K والشاشات العريضة الحصرية' : 'Exclusive 4K & Ultrawide Wallpaper Pack'}
            </h1>

            <p className="text-sm sm:text-base text-[#62626d] dark:text-[#a1a1aa] leading-relaxed max-w-2xl">
              {isAr
                ? 'أرشيف ZIP واحد يضم 40 خلفية عالية الدقة لسطح المكتب وشاشات AMOLED العريضة. تبقى كل الخلفيات الفردية في الصفحة الرئيسية مجانية بالكامل للتحميل المباشر.'
                : 'A single curated ZIP archive containing 40 high-resolution desktop and AMOLED ultrawide wallpapers. Every individual wallpaper on the main gallery remains completely free.'}
            </p>
          </div>

          {/* Honest Specs Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {specs.map(({ icon: Icon, label, value }) => (
              <div
                key={label}
                className="rounded-2xl border border-[#e4e4e7] dark:border-[#24242d] bg-[#fafafa] dark:bg-[#0f0f13] p-4 space-y-1.5"
              >
                <div className="flex items-center gap-2 text-xs text-[#62626d] dark:text-[#a1a1aa]">
                  <Icon className="w-3.5 h-3.5 text-[#e11d48] shrink-0" />
                  <span>{label}</span>
                </div>
                <div className="text-sm font-semibold text-[#111115] dark:text-[#f4f4f6] tabular-nums">
                  {value}
                </div>
              </div>
            ))}
          </div>

          {/* Single Primary CTA */}
          <div className="pt-1 flex flex-col sm:flex-row sm:items-center gap-4">
            <a
              id="btn-unlock-4k-pack"
              href={packUrl}
              target={isConfigured ? '_blank' : undefined}
              rel={isConfigured ? 'noopener noreferrer' : undefined}
              aria-disabled={!isConfigured}
              onClick={(e) => {
                if (!isConfigured) {
                  e.preventDefault();
                }
              }}
              className={`inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-[#e11d48] hover:bg-[#f43f5e] text-white font-semibold text-sm sm:text-[15px] shadow-md transition-colors whitespace-nowrap ${
                !isConfigured ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'
              }`}
            >
              <Lock className="w-4 h-4 shrink-0" />
              <span>{isAr ? 'فتح حزمة 4K' : 'Unlock 4K Pack'}</span>
              <ArrowUpRight className="w-4 h-4 shrink-0" />
            </a>

            <p className="text-xs text-[#62626d] dark:text-[#a1a1aa] leading-relaxed max-w-md">
              {isConfigured
                ? isAr
                  ? 'سيُفتح رابط التحقق من الشريك في نافذة جديدة للوصول إلى رابط تحميل ملف ZIP (~85 MB).'
                  : 'Opens our partner verification link in a new tab to unlock the ZIP archive download (~85 MB).'
                : isAr
                  ? 'رابط الحزمة قيد الإعداد حالياً. عُد لاحقاً أو تصفح المعرض المجاني على الصفحة الرئيسية.'
                  : 'Pack download link is not yet configured. Set VITE_CPAGRIP_PACK_URL in your environment or browse the free gallery.'}
            </p>
          </div>
        </section>

        {/* Preview Cards (4 Curated Highlights) */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111115] dark:text-[#f4f4f6]">
              {isAr ? 'معاينة من محتويات الحزمة' : 'Inside the Pack'}
            </h2>
            <span className="text-xs text-[#62626d] dark:text-[#a1a1aa] tabular-nums">
              {isAr ? '4 أمثلة من أصل 40 خلفية' : '4 of 40 included wallpapers'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {PREVIEW_CARDS.map((card) => {
              const hasFailed = failedImages.has(card.id);
              return (
                <article
                  key={card.id}
                  className="group rounded-2xl overflow-hidden border border-[#e4e4e7] dark:border-[#24242d] bg-white dark:bg-[#141418]"
                >
                  <div className={`relative aspect-[16/9] w-full overflow-hidden bg-gradient-to-br ${card.fallbackGradient}`}>
                    {!hasFailed ? (
                      <img
                        src={card.imageUrl}
                        alt={isAr ? card.titleAr : card.title}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => {
                            const next = new Set(prev);
                            next.add(card.id);
                            return next;
                          })
                        }
                        className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#a1a1aa]">
                        <ImageIcon className="w-10 h-10" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent pointer-events-none" />
                    <div className="absolute bottom-3 start-3.5 end-3.5 flex items-end justify-between gap-2">
                      <div>
                        <p className="text-[11px] text-white/80">
                          {isAr ? card.categoryAr : card.category}
                        </p>
                        <h3 className="text-sm sm:text-base font-semibold text-white">
                          {isAr ? card.titleAr : card.title}
                        </h3>
                      </div>
                      <span className="text-[11px] font-mono text-white/90 tabular-nums whitespace-nowrap">
                        {card.spec} · {card.aspect}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Included Details */}
        <section className="rounded-3xl border border-[#e4e4e7] dark:border-[#24242d] bg-white dark:bg-[#141418] p-6 sm:p-8">
          <h2 className="text-lg font-bold text-[#111115] dark:text-[#f4f4f6] mb-4">
            {isAr ? 'ما الذي تتضمنه الحزمة' : "What's Included"}
          </h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-[#3f3f46] dark:text-[#d4d4d8]">
            {includedItems.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#e11d48] shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-[#e4e4e7] dark:border-[#1f1f26] bg-[#fafafa] dark:bg-[#0b0b0d] text-xs text-[#62626d] dark:text-[#8c8c99]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© {new Date().getFullYear()} PixelDrop</p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHome();
              }}
              className="hover:text-[#111115] dark:hover:text-[#f4f4f6] transition-colors"
            >
              {isAr ? 'الرئيسية' : 'Home Gallery'}
            </a>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              className="hover:text-[#111115] dark:hover:text-[#f4f4f6] transition-colors cursor-pointer"
            >
              {isAr ? 'سياسة الخصوصية' : 'Privacy Policy'}
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onOpenLegal('contact')}
              className="hover:text-[#111115] dark:hover:text-[#f4f4f6] transition-colors cursor-pointer"
            >
              {isAr ? 'تواصل معنا' : 'Contact'}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default PackPage;
