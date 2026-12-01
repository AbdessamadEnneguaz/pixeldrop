import React, { useState, useEffect } from 'react';
import { Settings, Check, X, ExternalLink } from 'lucide-react';
import { ConsentSettings } from '../types';
import { CowboyHatIcon } from './WesternMotifs';

interface CookieConsentBannerProps {
  onOpenPrivacyModal: () => void;
}

const STORAGE_KEY = 'pixeldrop_cookie_consent';
const LEGACY_STORAGE_KEY = 'wallcraft_cookie_consent_v2';

export const CookieConsentBanner: React.FC<CookieConsentBannerProps> = ({ onOpenPrivacyModal }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [consent, setConsent] = useState<ConsentSettings>({
    hasConsented: false,
    necessary: true,
    analytics: true,
    marketing: true,
    doNotSellCCPA: false,
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        setConsent(parsed);
        setIsVisible(false);
      } else {
        const timer = setTimeout(() => setIsVisible(true), 800);
        return () => clearTimeout(timer);
      }
    } catch {
      setIsVisible(true);
    }
  }, []);

  const saveConsent = (updated: ConsentSettings) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...updated, timestamp: Date.now() }));
    } catch {
      // Storage fallback
    }
    setConsent(updated);
    setIsVisible(false);
    setShowPreferences(false);
  };

  const handleAcceptAll = () => {
    saveConsent({
      hasConsented: true,
      necessary: true,
      analytics: true,
      marketing: true,
      doNotSellCCPA: false,
    });
  };

  const handleRejectNonEssential = () => {
    saveConsent({
      hasConsented: true,
      necessary: true,
      analytics: false,
      marketing: false,
      doNotSellCCPA: true,
    });
  };

  const handleSavePreferences = () => {
    saveConsent({
      ...consent,
      hasConsented: true,
    });
  };

  if (!isVisible) return null;

  return (
    <div
      id="cookie-consent-banner"
      className="fixed bottom-4 left-4 right-4 md:left-8 md:right-8 lg:left-auto lg:right-8 lg:max-w-xl z-50"
    >
      <div className="p-4 sm:p-5 rounded-2xl border border-[#c9b086] dark:border-[#38281a] bg-[#f8efe0]/95 dark:bg-[#1a120b]/95 backdrop-blur-md shadow-2xl text-[#24160b] dark:text-[#f5ead6] relative">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#e8d6b6] dark:bg-[#261b12] border border-[#c9b086] dark:border-[#38281a] flex items-center justify-center text-[#8f341b] dark:text-[#d49a3a] shrink-0">
            <CowboyHatIcon className="w-6 h-4" />
          </div>

          <div className="flex-1">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-western-display text-sm font-bold text-[#24160b] dark:text-[#f5ead6]">
                  Privacy &amp; Cookie Preferences
                </h3>
                <span className="text-[11px] font-western-mono text-[#5e432c] dark:text-[#b59d7d]">
                  · GDPR &amp; CCPA
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsVisible(false)}
                className="text-[#5e432c] hover:text-[#24160b] dark:text-[#b59d7d] dark:hover:text-[#f5ead6] p-1 cursor-pointer"
                aria-label="Dismiss banner"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="mt-1.5 text-xs text-[#5e432c] dark:text-[#b59d7d] leading-relaxed">
              We use essential local storage for your saved wallpapers and theme, plus optional cookies for traffic analytics and non-intrusive ads.
            </p>

            {showPreferences && (
              <div className="mt-3.5 pt-3.5 border-t border-[#c9b086]/60 dark:border-[#38281a] space-y-2.5 text-xs">
                <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#f4ead5] dark:bg-[#231910] border border-[#c9b086]/70 dark:border-[#38281a]">
                  <div>
                    <span className="font-semibold">Strictly Necessary</span>
                    <p className="text-[11px] text-[#5e432c] dark:text-[#b59d7d]">Theme saving, favorites, and wallpaper downloads.</p>
                  </div>
                  <span className="text-[11px] font-western-mono text-[#8f341b] dark:text-[#d49a3a] font-semibold">Active</span>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#f4ead5] dark:bg-[#231910] border border-[#c9b086]/70 dark:border-[#38281a]">
                  <div>
                    <span className="font-semibold">AdSense &amp; Analytics</span>
                    <p className="text-[11px] text-[#5e432c] dark:text-[#b59d7d]">Supports free 4K wallpaper hosting.</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consent.marketing}
                      onChange={(e) => setConsent({ ...consent, marketing: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-[#c9b086] dark:bg-[#38281a] rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#8f341b] dark:peer-checked:bg-[#d49a3a]"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#f4ead5] dark:bg-[#231910] border border-[#c9b086]/70 dark:border-[#38281a]">
                  <div>
                    <span className="font-semibold">CCPA: Do Not Sell Info</span>
                    <p className="text-[11px] text-[#5e432c] dark:text-[#b59d7d]">California Consumer Privacy Act opt-out.</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consent.doNotSellCCPA}
                      onChange={(e) => setConsent({ ...consent, doNotSellCCPA: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-[#c9b086] dark:bg-[#38281a] rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#8f341b] dark:peer-checked:bg-[#d49a3a]"></div>
                  </label>
                </div>
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#c9b086]/60 dark:border-[#38281a]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPreferences(!showPreferences)}
                  className="text-xs text-[#5e432c] hover:text-[#24160b] dark:text-[#b59d7d] dark:hover:text-[#f5ead6] flex items-center gap-1 cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>{showPreferences ? 'Hide Options' : 'Customize'}</span>
                </button>
                <span aria-hidden="true" className="text-[#c9b086] dark:text-[#38281a]">·</span>
                <button
                  type="button"
                  onClick={onOpenPrivacyModal}
                  className="text-xs text-[#8f341b] dark:text-[#d49a3a] hover:underline flex items-center gap-1 cursor-pointer font-semibold"
                >
                  <span>Policy</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                {showPreferences ? (
                  <button
                    type="button"
                    onClick={handleSavePreferences}
                    className="px-3.5 py-1.5 rounded-lg bg-[#e8d6b6] hover:bg-[#dec79f] dark:bg-[#261b12] text-[#24160b] dark:text-[#f5ead6] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Save Choices
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleRejectNonEssential}
                    className="px-3 py-1.5 rounded-lg bg-[#f4ead5] hover:bg-[#e8d6b6] dark:bg-[#261b12] dark:hover:bg-[#332418] text-[#5e432c] dark:text-[#b59d7d] text-xs font-medium border border-[#c9b086] dark:border-[#38281a] transition-colors cursor-pointer"
                  >
                    Decline Optional
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleAcceptAll}
                  className="px-4 py-1.5 rounded-lg bg-[#8f341b] hover:bg-[#772914] dark:bg-[#d49a3a] dark:hover:bg-[#e3ab4c] text-[#fffaf0] dark:text-[#140e09] text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Accept All</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
