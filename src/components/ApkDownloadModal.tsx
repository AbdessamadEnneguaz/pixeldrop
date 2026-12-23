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

  // Trigger AdSense slot only when configured via env variables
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
      className="fixed inset-0 z-[65] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="apk-download-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-[#f8efe0] dark:bg-[#1d150e] border-2 border-[#c9b086] dark:border-[#3c2b1c] shadow-2xl overflow-hidden text-[#24160b] dark:text-[#f5ead6]"
      >
        {/* Header */}
        <div className="px-6 pt-5 pb-4 flex items-start justify-between gap-3 border-b border-[#c9b086]/60 dark:border-[#3c2b1c]">
          <div className="flex items-start gap-3">
            <img
              src="/pwa-192x192.png"
              alt="PixelDrop Android App icon"
              width={44}
              height={44}
              className="w-11 h-11 rounded-xl object-cover border-2 border-[#8f341b]/40 dark:border-[#d49a3a]/60 shadow-sm shrink-0"
            />
            <div>
              <h2 id="apk-download-modal-title" className="font-western-display text-lg font-bold leading-snug">
                PixelDrop pour Android
              </h2>
              <p className="mt-0.5 text-xs font-western-mono text-[#5e432c] dark:text-[#b59d7d]">
                APK officiel · v{appVersion} · 9,9 Mo
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-1.5 rounded-lg text-[#5e432c] dark:text-[#b59d7d] hover:bg-[#e8d6b6] dark:hover:bg-[#2a1e14] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-4">
          {alreadyInstalled ? (
            <div className="rounded-xl border border-[#8f341b]/30 dark:border-[#d49a3a]/35 bg-[#efe3c9]/65 dark:bg-[#140e09] p-4 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#8f341b] dark:text-[#d49a3a] shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs">
                <p className="font-semibold text-[#24160b] dark:text-[#f5ead6]">
                  Version installée détectée
                </p>
                <p className="text-[#5e432c] dark:text-[#b59d7d] leading-relaxed">
                  Vous utilisez déjà PixelDrop en mode application (v{appVersion}). Les futures mises à jour vous seront proposées automatiquement au lancement.
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Clean Env-Configurable Ad / Sponsor Slot */}
              <div className="rounded-xl border border-[#c9b086]/80 dark:border-[#3c2b1c] bg-[#efe3c9]/70 dark:bg-[#140e09] overflow-hidden">
                <div className="px-3 py-1.5 border-b border-[#c9b086]/50 dark:border-[#3c2b1c] flex items-center justify-between text-[10px] font-western-mono uppercase tracking-wider text-[#5e432c] dark:text-[#b59d7d]">
                  <span>
                    {adConfig.provider === 'community' ? 'Communauté PixelDrop' : 'Annonce sponsorisée'}
                  </span>
                  <span>Aide à garder l&apos;app gratuite</span>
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
                    className="p-4 flex items-center justify-between gap-3 group hover:bg-[#e8d6b6]/60 dark:hover:bg-[#1f160f] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#24160b] dark:text-[#f5ead6] group-hover:text-[#8f341b] dark:group-hover:text-[#d49a3a] transition-colors">
                        Soutenir PixelDrop gratuitement
                      </p>
                      <p className="mt-1 text-[11px] text-[#5e432c] dark:text-[#b59d7d] leading-relaxed">
                        Découvrez la sélection de notre partenaire pendant la préparation de votre APK.
                      </p>
                    </div>
                    <span className="shrink-0 px-3 py-1.5 rounded-lg bg-[#24160b] dark:bg-[#d49a3a]/20 border border-[#3c2b1c] dark:border-[#d49a3a]/40 text-[#f5ead6] dark:text-[#d49a3a] text-[11px] font-semibold inline-flex items-center gap-1">
                      <span>Voir</span>
                      <ExternalLink className="w-3 h-3" />
                    </span>
                  </a>
                )}

                {adConfig.provider === 'community' && (
                  <a
                    href={INSTAGRAM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-4 flex items-center justify-between gap-3 group hover:bg-[#e8d6b6]/60 dark:hover:bg-[#1f160f] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-lg bg-[#8f341b]/15 dark:bg-[#d49a3a]/15 border border-[#8f341b]/30 dark:border-[#d49a3a]/35 flex items-center justify-center shrink-0">
                        <Instagram className="w-4 h-4 text-[#8f341b] dark:text-[#d49a3a]" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#24160b] dark:text-[#f5ead6] truncate">
                          {INSTAGRAM_HANDLE}
                        </p>
                        <p className="text-[11px] text-[#5e432c] dark:text-[#b59d7d] truncate">
                          Nouveaux fonds d&apos;écran 4K chaque jour
                        </p>
                      </div>
                    </div>
                    <ExternalLink className="w-4 h-4 text-[#8f341b] dark:text-[#d49a3a] shrink-0" />
                  </a>
                )}
              </div>

              {/* 7-Second Countdown Progress Bar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#5e432c] dark:text-[#b59d7d]">
                    {isUnlocked ? 'Lien direct prêt' : 'Préparation du téléchargement sécurisé…'}
                  </span>
                  <span className="font-western-mono font-bold text-[#8f341b] dark:text-[#d49a3a]">
                    {isUnlocked ? 'Prêt' : `${secondsRemaining}s`}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#e3d0ad] dark:bg-[#140e09] border border-[#c9b086]/60 dark:border-[#3c2b1c] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#8f341b] dark:bg-[#d49a3a] transition-all duration-1000 ease-linear"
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
                  className="w-full py-3 px-4 rounded-xl bg-[#8f341b] hover:bg-[#772914] dark:bg-[#d49a3a] dark:hover:bg-[#e3ab4c] text-[#fffaf0] dark:text-[#140e09] border-2 border-[#6e2410] dark:border-[#f3d8a8]/60 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors shadow-md"
                >
                  {hasStartedDownload ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Téléchargement lancé — Relancer</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" />
                      <span>Télécharger l&apos;APK (pixeldrop.apk)</span>
                    </>
                  )}
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="w-full py-3 px-4 rounded-xl bg-[#dfd0b3] dark:bg-[#261b12] text-[#7a6045] dark:text-[#8d765c] border-2 border-[#c9b086] dark:border-[#3c2b1c] text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-not-allowed"
                >
                  <span className="font-western-mono">Patientez {secondsRemaining}s…</span>
                </button>
              )}

              {/* Trust note */}
              <div className="flex items-start gap-2 text-[11px] text-[#5e432c] dark:text-[#b59d7d] leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-[#8f341b] dark:text-[#d49a3a] shrink-0 mt-0.5" />
                <span>
                  Téléchargement direct depuis PixelDrop (fichier vérifié). Aucun pop-under, aucun compte requis.
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ApkDownloadModal;
