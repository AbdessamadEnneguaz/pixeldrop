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
      className="fixed safe-bottom-float start-4 sm:start-5 z-50 flex items-center gap-2 rounded-full bg-white dark:bg-[#16161b] border border-[#e4e4e7] dark:border-[#2f2f38] px-4 py-2 text-xs font-medium text-[#111115] dark:text-[#f4f4f6] shadow-xl"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#e11d48] shrink-0" />
      <span>Offline mode — Local cache active</span>
    </div>
  );
};

export default OfflineIndicator;
