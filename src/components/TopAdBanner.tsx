import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export const TopAdBanner: React.FC = () => {
  const [isDismissed, setIsDismissed] = useState(false);
  const pushedRef = useRef(false);

  useEffect(() => {
    if (pushedRef.current || isDismissed) return;
    pushedRef.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // AdSense script blocked or unavailable in local preview
    }
  }, [isDismissed]);

  if (isDismissed) {
    return null;
  }

  return (
    <aside
      id="top-ad-banner-slot"
      aria-label="Top advertisement banner"
      data-monetag-zone="12451762"
      data-monetag-domain="3nbf4.com"
      className="w-full max-w-4xl mx-auto"
    >
      <div className="relative rounded-xl border border-[#c9b086]/85 dark:border-[#3c2b1c] bg-[#f8efe0]/85 dark:bg-[#1d150e]/85 px-3 py-2 shadow-xs">
        <div className="flex items-center justify-between gap-2 pb-1">
          <span className="text-[10px] font-western-mono text-[#6b4f34] dark:text-[#b59d7d] tracking-wide">
            Sponsored · Keeps PixelDrop 4K Free
          </span>
          <button
            type="button"
            onClick={() => setIsDismissed(true)}
            aria-label="Hide top banner"
            title="Hide banner"
            className="western-btn-frame p-1 rounded-md text-[#6b4f34] hover:text-[#24160b] dark:text-[#b59d7d] dark:hover:text-[#f5ead6] hover:bg-[#e8d6b6] dark:hover:bg-[#2a1e14] cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        </div>

        {/* Non-intrusive Top Leaderboard Slot (Desktop 728x90 / Mobile 320x50) */}
        <div
          id="monetag-top-banner"
          className="w-full min-h-[54px] sm:min-h-[76px] max-h-[96px] overflow-hidden flex items-center justify-center rounded-lg bg-[#efe3c9]/65 dark:bg-[#140e09]/70 border border-[#c9b086]/50 dark:border-[#38281a]"
        >
          <ins
            className="adsbygoogle block w-full text-center"
            style={{ display: 'block', minHeight: '50px', maxHeight: '90px' }}
            data-ad-client="ca-pub-7012260166484402"
            data-ad-format="horizontal"
            data-full-width-responsive="true"
          />
        </div>
      </div>
    </aside>
  );
};
