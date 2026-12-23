import React, { useEffect, useState } from 'react';
import { Smartphone } from 'lucide-react';
import { isInsideApp } from '../utils/appRuntime';

interface FloatingApkBadgeProps {
  onOpen: () => void;
}

export const FloatingApkBadge: React.FC<FloatingApkBadgeProps> = ({ onOpen }) => {
  const [hidden, setHidden] = useState<boolean>(() => isInsideApp());
  const [raisedForBackToTop, setRaisedForBackToTop] = useState(false);

  useEffect(() => {
    setHidden(isInsideApp());
    const handleScroll = () => {
      setRaisedForBackToTop(window.scrollY > 520);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  if (hidden) return null;

  return (
    <button
      id="floating-apk-badge"
      type="button"
      onClick={onOpen}
      aria-label="Télécharger l'application Android APK PixelDrop"
      className={`western-btn-frame fixed right-5 z-30 px-3.5 py-2.5 rounded-xl bg-[#1d150e]/95 hover:bg-[#2a1e14] text-[#f5ead6] border-2 border-[#d49a3a]/80 hover:border-[#f3d8a8] shadow-xl flex items-center gap-2 text-xs font-semibold cursor-pointer whitespace-nowrap transition-all duration-200 ${
        raisedForBackToTop ? 'bottom-18' : 'bottom-5'
      }`}
    >
      <Smartphone className="w-3.5 h-3.5 text-[#d49a3a] shrink-0" />
      <span>Télécharger APK</span>
    </button>
  );
};

export default FloatingApkBadge;
