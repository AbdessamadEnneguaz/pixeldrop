import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export const TopAdBanner: React.FC = () => {
  const [isDismissed, setIsDismissed] = useState(false);
  const [isFilled, setIsFilled] = useState(false);
  const insRef = useRef<HTMLModElement | null>(null);
  const pushedRef = useRef(false);

  useEffect(() => {
    if (pushedRef.current || isDismissed) return;
    pushedRef.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // AdSense script blocked or unavailable
    }
  }, [isDismissed]);

  // Only reveal the top banner wrapper once a real ad fills the slot (never render a blank white box)
  useEffect(() => {
    const insEl = insRef.current;
    if (!insEl || isDismissed) return;

    const checkFilled = () => {
      const status = insEl.getAttribute('data-ad-status');
      const hasIframe = Boolean(insEl.querySelector('iframe'));
      if (status === 'filled' || (hasIframe && status !== 'unfilled')) {
        setIsFilled(true);
      } else if (status === 'unfilled') {
        setIsFilled(false);
      }
    };

    checkFilled();
    const observer = new MutationObserver(checkFilled);
    observer.observe(insEl, {
      attributes: true,
      attributeFilter: ['data-ad-status', 'style'],
      childList: true,
      subtree: true,
    });

    return () => observer.disconnect();
  }, [isDismissed]);

  if (isDismissed) {
    return null;
  }

  return (
    <aside
      id="top-ad-banner-slot"
      aria-label="Top advertisement banner"
      className={
        isFilled
          ? 'w-full max-w-4xl mx-auto'
          : 'sr-only pointer-events-none overflow-hidden h-0 w-0'
      }
    >
      <div className="relative rounded-xl border border-[#c9b086]/85 dark:border-[#3c2b1c] bg-[#f8efe0]/90 dark:bg-[#1d150e]/90 px-3 py-2 shadow-xs">
        <div className="flex items-center justify-between gap-2 pb-1">
          <span className="text-[10px] font-western-mono text-[#6b4f34] dark:text-[#b59d7d] tracking-wide">
            Sponsored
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

        {/* Top-only Horizontal Leaderboard Ad Slot */}
        <div
          id="top-horizontal-ad-container"
          className="w-full max-h-[96px] overflow-hidden flex items-center justify-center rounded-lg bg-transparent"
        >
          <ins
            ref={insRef}
            className="adsbygoogle block w-full text-center bg-transparent"
            style={{ display: 'block', backgroundColor: 'transparent', maxHeight: '90px' }}
            data-ad-client="ca-pub-7012260166484402"
            data-ad-format="horizontal"
            data-full-width-responsive="true"
          />
        </div>
      </div>
    </aside>
  );
};
