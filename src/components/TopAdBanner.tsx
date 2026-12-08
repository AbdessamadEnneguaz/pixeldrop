import React from 'react';
import { ExternalLink } from 'lucide-react';
import { CompassRoseIcon } from './WesternMotifs';
import { MONETAG_DIRECT_LINK, markSponsorUnlocked } from '../utils/monetagSponsor';

export const TopAdBanner: React.FC = () => {
  return (
    <aside
      id="top-ad-banner-slot"
      aria-label="Sponsored partner banner"
      className="w-full max-w-5xl mx-auto"
    >
      <a
        href={MONETAG_DIRECT_LINK}
        target="_blank"
        rel="noopener noreferrer sponsored"
        onClick={() => markSponsorUnlocked()}
        className="relative rounded-xl border-2 border-[#c9b086] dark:border-[#3c2b1c] hover:border-[#8f341b] dark:hover:border-[#d49a3a] bg-[#f8efe0]/92 dark:bg-[#1d150e]/92 px-3.5 sm:px-4 py-2.5 shadow-sm hover:shadow-md transition-all flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 group cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <span className="w-9 h-9 rounded-lg bg-[#e8d6b6] dark:bg-[#2a1e14] border-2 border-[#c9b086] dark:border-[#493422] flex items-center justify-center text-[#8f341b] dark:text-[#d49a3a] shrink-0">
            <CompassRoseIcon className="w-5 h-5" />
          </span>

          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-western-mono text-[#6b4f34] dark:text-[#b59d7d]">
              <span>Sponsored</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">Keeps PixelDrop 4K Free</span>
            </div>
            <p className="text-xs sm:text-sm font-semibold text-[#24160b] dark:text-[#f5ead6] group-hover:text-[#8f341b] dark:group-hover:text-[#d49a3a] transition-colors truncate">
              Explore Featured Partner Deals &amp; Curated Apps
            </p>
          </div>
        </div>

        <span className="western-btn-frame px-3.5 py-1.5 rounded-lg bg-[#8f341b] group-hover:bg-[#772914] dark:bg-[#d49a3a] dark:group-hover:bg-[#e3ab4c] text-[#fffaf0] dark:text-[#140e09] border-2 border-[#6e2410] dark:border-[#f3d8a8]/60 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shadow-xs shrink-0 ml-auto">
          <span>Open Offer</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </span>
      </a>
    </aside>
  );
};
