import React, { useState, useEffect } from 'react';
import { Settings, Check, X, ExternalLink, Shield } from 'lucide-react';
import { ConsentSettings } from '../types';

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
        const timer = setTimeout(() => setIsVisible(true), 1200);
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
      className="fixed bottom-4 left-4 right-4 md:left-8 md:right-8 lg:left-auto lg:right-8 lg:max-w-lg z-50"
    >
      <div className="p-4 sm:p-5 rounded-2xl border border-[#e4e4e7] dark:border-[#26262f] bg-white dark:bg-[#141418] shadow-2xl text-[#111115] dark:text-[#f4f4f6]">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-full bg-[#f1f1f4] dark:bg-[#1e1e26] flex items-center justify-center text-[#e11d48] shrink-0">
            <Shield className="w-4 h-4" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-semibold text-[#111115] dark:text-[#f4f4f6]">
                  Privacy &amp; Cookie Preferences
                </h3>
                <span className="text-xs text-[#62626d] dark:text-[#a1a1aa]">
                  · GDPR &amp; CCPA
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsVisible(false)}
                className="text-[#62626d] hover:text-[#111115] dark:text-[#a1a1aa] dark:hover:text-white p-1 rounded-full cursor-pointer"
                aria-label="Dismiss banner"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="mt-1.5 text-xs text-[#62626d] dark:text-[#a1a1aa] leading-relaxed">
              We use essential local storage for your saved wallpapers and theme, plus optional cookies for traffic analytics and non-intrusive ads.
            </p>

            {showPreferences && (
              <div className="mt-3.5 pt-3.5 border-t border-[#e4e4e7] dark:border-[#26262f] space-y-2 text-xs">
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#fafafa] dark:bg-[#1c1c23] border border-[#e4e4e7] dark:border-[#26262f]">
                  <div>
                    <span className="font-semibold">Strictly Necessary</span>
                    <p className="text-[11px] text-[#62626d] dark:text-[#a1a1aa]">Theme, favorites, and wallpaper downloads.</p>
                  </div>
                  <span className="text-[11px] text-[#e11d48] font-semibold">Active</span>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#fafafa] dark:bg-[#1c1c23] border border-[#e4e4e7] dark:border-[#26262f]">
                  <div>
                    <span className="font-semibold">AdSense &amp; Analytics</span>
                    <p className="text-[11px] text-[#62626d] dark:text-[#a1a1aa]">Supports free 4K wallpaper hosting.</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consent.marketing}
                      onChange={(e) => setConsent({ ...consent, marketing: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-[#d4d4d8] dark:bg-[#2c2c38] rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-transform peer-checked:bg-[#e11d48]"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#fafafa] dark:bg-[#1c1c23] border border-[#e4e4e7] dark:border-[#26262f]">
                  <div>
                    <span className="font-semibold">CCPA: Do Not Sell Info</span>
                    <p className="text-[11px] text-[#62626d] dark:text-[#a1a1aa]">California Consumer Privacy Act opt-out.</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consent.doNotSellCCPA}
                      onChange={(e) => setConsent({ ...consent, doNotSellCCPA: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-[#d4d4d8] dark:bg-[#2c2c38] rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-transform peer-checked:bg-[#e11d48]"></div>
                  </label>
                </div>
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#e4e4e7] dark:border-[#26262f]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPreferences(!showPreferences)}
                  className="text-xs text-[#62626d] hover:text-[#111115] dark:text-[#a1a1aa] dark:hover:text-white flex items-center gap-1 cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>{showPreferences ? 'Hide Options' : 'Customize'}</span>
                </button>
                <span aria-hidden="true" className="text-[#d4d4d8] dark:text-[#3f3f46]">·</span>
                <button
                  type="button"
                  onClick={onOpenPrivacyModal}
                  className="text-xs text-[#e11d48] hover:underline flex items-center gap-1 cursor-pointer font-medium"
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
                    className="px-3.5 py-1.5 rounded-full bg-[#f1f1f4] hover:bg-[#e4e4e7] dark:bg-[#22222c] dark:hover:bg-[#2c2c38] text-[#111115] dark:text-[#f4f4f6] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Save Choices
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleRejectNonEssential}
                    className="px-3 py-1.5 rounded-full bg-[#f1f1f4] hover:bg-[#e4e4e7] dark:bg-[#1e1e26] dark:hover:bg-[#2a2a35] text-[#62626d] dark:text-[#d4d4d8] text-xs font-medium border border-[#e4e4e7] dark:border-[#2c2c38] transition-colors cursor-pointer"
                  >
                    Decline
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleAcceptAll}
                  className="px-4 py-1.5 rounded-full bg-[#e11d48] hover:bg-[#f43f5e] text-white text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer"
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
