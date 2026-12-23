import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed safe-bottom-float left-4 sm:left-5 z-50 flex items-center gap-2 rounded-xl bg-[#1d150e] border border-[#d49a3a]/60 px-3.5 py-2 text-xs font-medium text-[#f5ead6] shadow-xl"
    >
      <span className="h-2 w-2 rounded-full bg-[#d49a3a] animate-pulse shrink-0" />
      <WifiOff className="w-3.5 h-3.5 text-[#d49a3a] shrink-0" />
      <span>Mode hors ligne — Cache local actif</span>
    </div>
  );
};

export default OfflineIndicator;
