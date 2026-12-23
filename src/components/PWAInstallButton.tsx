import React, { useState } from 'react';
import { Download, Share, PlusSquare, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="px-3 py-1.5 rounded-lg border border-[#c9b086] dark:border-[#3c2b1c] bg-[#f8efe0] hover:bg-[#eddcc0] dark:bg-[#1d150e] dark:hover:bg-[#2a1e14] text-[#24160b] dark:text-[#f5ead6] hover:border-[#8f341b] dark:hover:border-[#d49a3a] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        title="Installer PixelDrop sur votre appareil"
      >
        <Download className="w-3.5 h-3.5 text-[#8f341b] dark:text-[#d49a3a]" />
        <span className="hidden sm:inline">Installer</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="px-3 py-1.5 rounded-lg border border-[#c9b086] dark:border-[#3c2b1c] bg-[#f8efe0] hover:bg-[#eddcc0] dark:bg-[#1d150e] dark:hover:bg-[#2a1e14] text-[#24160b] dark:text-[#f5ead6] hover:border-[#8f341b] dark:hover:border-[#d49a3a] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          title="Ajouter PixelDrop à l'écran d'accueil"
        >
          <Download className="w-3.5 h-3.5 text-[#8f341b] dark:text-[#d49a3a]" />
          <span className="hidden sm:inline">Installer</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="ios-install-title"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl bg-[#f8efe0] dark:bg-[#1d150e] border border-[#c9b086] dark:border-[#3c2b1c] p-6 shadow-2xl text-[#24160b] dark:text-[#f5ead6]"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 id="ios-install-title" className="font-western-display text-lg font-bold">
                    Installer sur iPhone / iPad
                  </h3>
                  <p className="mt-1 text-xs text-[#5e432c] dark:text-[#b59d7d]">
                    Ajoutez PixelDrop à votre écran d&apos;accueil pour un accès plein écran.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Fermer"
                  className="p-1.5 rounded-lg text-[#5e432c] dark:text-[#b59d7d] hover:bg-[#e8d6b6] dark:hover:bg-[#2a1e14] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <ol className="mt-4 space-y-3 text-xs text-[#3d2716] dark:text-[#d8c3a5]">
                <li className="flex items-center gap-3 p-2.5 rounded-xl bg-[#efe3c9]/70 dark:bg-[#140e09] border border-[#c9b086]/60 dark:border-[#3c2b1c]">
                  <Share className="w-4 h-4 text-[#8f341b] dark:text-[#d49a3a] shrink-0" />
                  <span>
                    1. Appuyez sur le bouton <strong>Partager</strong> dans la barre de Safari.
                  </span>
                </li>
                <li className="flex items-center gap-3 p-2.5 rounded-xl bg-[#efe3c9]/70 dark:bg-[#140e09] border border-[#c9b086]/60 dark:border-[#3c2b1c]">
                  <PlusSquare className="w-4 h-4 text-[#8f341b] dark:text-[#d49a3a] shrink-0" />
                  <span>
                    2. Faites défiler et choisissez <strong>Sur l&apos;écran d&apos;accueil</strong>.
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full py-2.5 rounded-xl bg-[#8f341b] hover:bg-[#772914] dark:bg-[#d49a3a] dark:hover:bg-[#e3ab4c] text-[#fffaf0] dark:text-[#140e09] text-xs font-bold transition-colors cursor-pointer"
              >
                Compris
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export default PWAInstallButton;
