import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Instagram,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  getApkAdConfig,
  getApkDownloadUrl,
  getAppVersion,
  INSTAGRAM_HANDLE,
  INSTAGRAM_URL,
  isInsideApp,
} from '../utils/appRuntime';

const COUNTDOWN_SECONDS = 7;

interface ApkDownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ApkDownloadModal: React.FC<ApkDownloadModalProps> = ({ isOpen, onClose }) => {
  const [secondsRemaining, setSecondsRemaining] = useState(COUNTDOWN_SECONDS);
  const [hasStartedDownload, setHasStartedDownload] = useState(false);
  const adsenseRef = useRef<HTMLModElement | null>(null);

  const apkUrl = useMemo(() => getApkDownloadUrl(), []);
  const appVersion = useMemo(() => getAppVersion(), []);
  const adConfig = useMemo(() => getApkAdConfig(), []);
  const alreadyInstalled = useMemo(() => isInsideApp(), []);

  useEffect(() => {
    if (!isOpen) return;

    setSecondsRemaining(COUNTDOWN_SECONDS);
    setHasStartedDownload(false);

    if (alreadyInstalled) return;

    const timer = window.setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isOpen, alreadyInstalled]);

  useEffect(() => {
    if (!isOpen || alreadyInstalled || adConfig.provider !== 'adsense') return;
    if (!adsenseRef.current) return;
    try {
      const win = window as unknown as { adsbygoogle?: unknown[] };
      win.adsbygoogle = win.adsbygoogle || [];
      win.adsbygoogle.push({});
    } catch {
      // Ignore ad-blocker errors cleanly
    }
  }, [isOpen, alreadyInstalled, adConfig.provider]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isUnlocked = secondsRemaining === 0;
  const progressPercent = ((COUNTDOWN_SECONDS - secondsRemaining) / COUNTDOWN_SECONDS) * 100;

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center bg-black/75 dark:bg-black/85 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="apk-download-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl bg-white dark:bg-[#141418] border border-[#e4e4e7] dark:border-[#262630] shadow-2xl overflow-hidden text-[#111115] dark:text-[#f4f4f6]"
      >
        {/* Header */}
        <div className="px-6 pt-5 pb-4 flex items-start justify-between gap-3 border-b border-[#e4e4e7] dark:border-[#22222b]">
          <div className="flex items-start gap-3">
            <img
              src="/pwa-192x192.png"
              alt="PixelDrop Android App icon"
              width={44}
              height={44}
              className="w-11 h-11 rounded-2xl object-cover border border-[#e4e4e7] dark:border-[#2f2f38] shrink-0"
            />
            <div>
              <h2 id="apk-download-modal-title" className="text-lg font-bold leading-snug">
                PixelDrop for Android
              </h2>
              <p className="mt-0.5 text-xs font-mono text-[#62626d] dark:text-[#a1a1aa] tabular-nums">
                Official APK · v{appVersion} · 9.9 MB
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-[#f1f1f4] hover:bg-[#e4e4e7] dark:bg-[#1e1e26] dark:hover:bg-[#2a2a35] text-[#62626d] dark:text-[#a1a1aa] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-4">
          {alreadyInstalled ? (
            <div className="rounded-2xl border border-[#e4e4e7] dark:border-[#262630] bg-[#fafafa] dark:bg-[#1c1c23] p-4 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#e11d48] shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs">
                <p className="font-semibold">App installed</p>
                <p className="text-[#62626d] dark:text-[#a1a1aa] leading-relaxed">
                  You are already using PixelDrop in app mode (v{appVersion}). Updates will be shown automatically when available.
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Clean Sponsor / Community Slot */}
              <div className="rounded-2xl border border-[#e4e4e7] dark:border-[#262630] bg-[#fafafa] dark:bg-[#1a1a22] overflow-hidden">
                <div className="px-3.5 py-2 border-b border-[#e4e4e7] dark:border-[#262630] flex items-center justify-between text-[11px] text-[#62626d] dark:text-[#a1a1aa]">
                  <span>
                    {adConfig.provider === 'community' ? 'PixelDrop Community' : 'Sponsored'}
                  </span>
                  <span>Helps keep downloads free</span>
                </div>

                {adConfig.provider === 'adsense' && (
                  <div className="min-h-[120px] flex items-center justify-center p-2">
                    <ins
                      ref={adsenseRef}
                      className="adsbygoogle block w-full text-center"
                      data-ad-client={adConfig.adsenseClient}
                      data-ad-slot={adConfig.adsenseSlot}
                      data-ad-format="auto"
                      data-full-width-responsive="true"
                    />
                  </div>
                )}

                {adConfig.provider === 'monetag' && (
                  <a
                    href={adConfig.monetagDirectLink}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="p-4 flex items-center justify-between gap-3 group hover:bg-[#f1f1f4] dark:hover:bg-[#22222c] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold">Support PixelDrop for free</p>
                      <p className="mt-1 text-[11px] text-[#62626d] dark:text-[#a1a1aa] leading-relaxed">
                        Visit our partner while your APK link is prepared.
                      </p>
                    </div>
                    <span className="shrink-0 px-3 py-1.5 rounded-full bg-[#111115] dark:bg-[#f4f4f6] text-white dark:text-[#0b0b0d] text-[11px] font-semibold inline-flex items-center gap-1">
                      <span>View</span>
                      <ExternalLink className="w-3 h-3" />
                    </span>
                  </a>
                )}

                {adConfig.provider === 'community' && (
                  <a
                    href={INSTAGRAM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-4 flex items-center justify-between gap-3 hover:bg-[#f1f1f4] dark:hover:bg-[#22222c] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-full bg-[#e11d48]/12 flex items-center justify-center shrink-0">
                        <Instagram className="w-4 h-4 text-[#e11d48]" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">{INSTAGRAM_HANDLE}</p>
                        <p className="text-[11px] text-[#62626d] dark:text-[#a1a1aa] truncate">
                          Fresh 4K wallpapers daily
                        </p>
                      </div>
                    </div>
                    <ExternalLink className="w-4 h-4 text-[#e11d48] shrink-0" />
                  </a>
                )}
              </div>

              {/* 7-Second Countdown Progress Bar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#62626d] dark:text-[#a1a1aa]">
                    {isUnlocked ? 'Direct link ready' : 'Preparing secure download...'}
                  </span>
                  <span className="font-mono font-semibold text-[#e11d48] tabular-nums">
                    {isUnlocked ? 'Ready' : `${secondsRemaining}s`}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#e4e4e7] dark:bg-[#22222c] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#e11d48] transition-all duration-1000 ease-linear"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              {/* Primary CTA */}
              {isUnlocked ? (
                <a
                  href={apkUrl}
                  download="pixeldrop.apk"
                  rel="noopener noreferrer"
                  onClick={() => setHasStartedDownload(true)}
                  className="w-full py-3 px-4 rounded-full bg-[#e11d48] hover:bg-[#f43f5e] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors shadow-md"
                >
                  {hasStartedDownload ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Download started — Retry</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" />
                      <span>Download APK (pixeldrop.apk)</span>
                    </>
                  )}
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="w-full py-3 px-4 rounded-full bg-[#f1f1f4] dark:bg-[#1e1e26] text-[#71717a] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-not-allowed tabular-nums"
                >
                  <span>Please wait {secondsRemaining}s...</span>
                </button>
              )}

              <div className="flex items-start gap-2 text-[11px] text-[#62626d] dark:text-[#a1a1aa] leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-[#e11d48] shrink-0 mt-0.5" />
                <span>Direct verified download from PixelDrop. No account required.</span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ApkDownloadModal;
