import React, { useEffect, useState } from 'react';
import { Download, Sparkles, X, ShieldAlert } from 'lucide-react';
import {
  AppVersionManifest,
  getAppVersion,
  isNewerVersion,
  sanitizeManifest,
} from '../utils/appRuntime';

export const AppUpdateModal: React.FC = () => {
  const [updateInfo, setUpdateInfo] = useState<AppVersionManifest | null>(null);
  const [isDismissed, setIsDismissed] = useState(false);

  const localVersion = getAppVersion();

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    const forcePreview = (() => {
      try {
        return new URLSearchParams(window.location.search).get('checkUpdate') === '1';
      } catch {
        return false;
      }
    })();

    fetch(`/version.json?t=${Date.now()}`, {
      cache: 'no-store',
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active || !json) return;
        const manifest = sanitizeManifest(json);
        if (!manifest) return;

        if (isNewerVersion(manifest.version, localVersion) || forcePreview) {
          setUpdateInfo(manifest);
        }
      })
      .catch(() => {
        // Silently ignore offline / network errors during background update check
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [localVersion]);

  useEffect(() => {
    if (!updateInfo || isDismissed || updateInfo.forceUpdate) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsDismissed(true);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [updateInfo, isDismissed]);

  if (!updateInfo || isDismissed) return null;

  const canDismiss = !updateInfo.forceUpdate;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={() => {
        if (canDismiss) setIsDismissed(true);
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="app-update-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-[#f8efe0] dark:bg-[#1d150e] border-2 border-[#c9b086] dark:border-[#3c2b1c] shadow-2xl overflow-hidden text-[#24160b] dark:text-[#f5ead6]"
      >
        {/* Header */}
        <div className="px-6 pt-6 pb-4 flex items-start justify-between gap-3 border-b border-[#c9b086]/60 dark:border-[#3c2b1c]">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#8f341b]/15 dark:bg-[#d49a3a]/15 border border-[#8f341b]/30 dark:border-[#d49a3a]/35 flex items-center justify-center shrink-0">
              {updateInfo.forceUpdate ? (
                <ShieldAlert className="w-5 h-5 text-[#8f341b] dark:text-[#d49a3a]" />
              ) : (
                <Sparkles className="w-5 h-5 text-[#8f341b] dark:text-[#d49a3a]" />
              )}
            </div>
            <div>
              <h2 id="app-update-modal-title" className="font-western-display text-lg font-bold leading-snug">
                {updateInfo.forceUpdate ? 'Mise à jour requise' : 'Nouvelle version disponible'}
              </h2>
              <p className="mt-1 text-xs font-western-mono text-[#5e432c] dark:text-[#b59d7d]">
                v{localVersion} → <span className="text-[#8f341b] dark:text-[#d49a3a] font-bold">v{updateInfo.version}</span>
                {updateInfo.releaseDate ? ` · ${updateInfo.releaseDate}` : ''}
              </p>
            </div>
          </div>

          {canDismiss && (
            <button
              type="button"
              onClick={() => setIsDismissed(true)}
              aria-label="Fermer la notification de mise à jour"
              className="p-1.5 rounded-lg text-[#5e432c] dark:text-[#b59d7d] hover:bg-[#e8d6b6] dark:hover:bg-[#2a1e14] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Changelog */}
        <div className="px-6 py-5 space-y-4">
          {updateInfo.changelog.length > 0 && (
            <div className="space-y-2">
              <div className="text-[11px] font-western-mono uppercase tracking-wider text-[#5e432c] dark:text-[#b59d7d]">
                Nouveautés
              </div>
              <ul className="space-y-2 text-xs text-[#3d2716] dark:text-[#d8c3a5]">
                {updateInfo.changelog.map((note, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 rounded-xl bg-[#efe3c9]/65 dark:bg-[#140e09] border border-[#c9b086]/50 dark:border-[#3c2b1c] px-3 py-2"
                  >
                    <span className="mt-1 h-1.5 w-1.5 rounded-full bg-[#8f341b] dark:bg-[#d49a3a] shrink-0" />
                    <span className="leading-relaxed">{note}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <a
              href={updateInfo.apkUrl}
              download="pixeldrop.apk"
              {...(updateInfo.apkUrl.startsWith('http')
                ? { target: '_blank', rel: 'noopener noreferrer' }
                : {})}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#8f341b] hover:bg-[#772914] dark:bg-[#d49a3a] dark:hover:bg-[#e3ab4c] text-[#fffaf0] dark:text-[#140e09] border-2 border-[#6e2410] dark:border-[#f3d8a8]/60 text-xs font-bold flex items-center justify-center gap-2 transition-colors shadow-sm"
            >
              <Download className="w-4 h-4" />
              <span>Télécharger la mise à jour</span>
            </a>

            {canDismiss && (
              <button
                type="button"
                onClick={() => setIsDismissed(true)}
                className="sm:w-auto px-4 py-2.5 rounded-xl bg-[#e8d6b6]/80 hover:bg-[#dcc49c] dark:bg-[#261b12] dark:hover:bg-[#312318] text-[#3d2716] dark:text-[#d8c3a5] border border-[#c9b086] dark:border-[#3c2b1c] text-xs font-semibold transition-colors cursor-pointer"
              >
                Plus tard
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AppUpdateModal;
