import React, { useEffect, useState } from 'react';
import { Download, RefreshCw, X, ShieldAlert } from 'lucide-react';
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
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 dark:bg-black/85 backdrop-blur-sm p-4"
      onClick={() => {
        if (canDismiss) setIsDismissed(true);
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="app-update-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl bg-white dark:bg-[#141418] border border-[#e4e4e7] dark:border-[#262630] shadow-2xl overflow-hidden text-[#111115] dark:text-[#f4f4f6]"
      >
        <div className="px-6 pt-6 pb-4 flex items-start justify-between gap-3 border-b border-[#e4e4e7] dark:border-[#22222b]">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-[#e11d48]/12 flex items-center justify-center shrink-0">
              {updateInfo.forceUpdate ? (
                <ShieldAlert className="w-5 h-5 text-[#e11d48]" />
              ) : (
                <RefreshCw className="w-5 h-5 text-[#e11d48]" />
              )}
            </div>
            <div>
              <h2 id="app-update-modal-title" className="text-lg font-bold leading-snug">
                {updateInfo.forceUpdate ? 'Update Required' : 'New Update Available'}
              </h2>
              <p className="mt-1 text-xs font-mono text-[#62626d] dark:text-[#a1a1aa] tabular-nums">
                v{localVersion} → <span className="text-[#e11d48] font-bold">v{updateInfo.version}</span>
                {updateInfo.releaseDate ? ` · ${updateInfo.releaseDate}` : ''}
              </p>
            </div>
          </div>

          {canDismiss && (
            <button
              type="button"
              onClick={() => setIsDismissed(true)}
              aria-label="Dismiss update notification"
              className="w-8 h-8 rounded-full bg-[#f1f1f4] hover:bg-[#e4e4e7] dark:bg-[#1e1e26] dark:hover:bg-[#2a2a35] text-[#62626d] dark:text-[#a1a1aa] flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="px-6 py-5 space-y-4">
          {updateInfo.changelog.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-medium text-[#62626d] dark:text-[#a1a1aa]">
                What&apos;s new
              </div>
              <ul className="space-y-2 text-xs text-[#3f3f46] dark:text-[#d4d4d8]">
                {updateInfo.changelog.map((note, idx) => (
                  <li
                    key={idx}
                    className="rounded-xl bg-[#fafafa] dark:bg-[#1c1c23] border border-[#e4e4e7] dark:border-[#262630] px-3.5 py-2 leading-relaxed"
                  >
                    {note}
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
              className="flex-1 py-2.5 px-4 rounded-full bg-[#e11d48] hover:bg-[#f43f5e] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors shadow-sm"
            >
              <Download className="w-4 h-4" />
              <span>Download Update</span>
            </a>

            {canDismiss && (
              <button
                type="button"
                onClick={() => setIsDismissed(true)}
                className="sm:w-auto px-5 py-2.5 rounded-full bg-[#f1f1f4] hover:bg-[#e4e4e7] dark:bg-[#1e1e26] dark:hover:bg-[#2a2a35] text-[#111115] dark:text-[#d4d4d8] text-xs font-semibold transition-colors cursor-pointer"
              >
                Later
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AppUpdateModal;
