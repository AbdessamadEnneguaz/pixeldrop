import React from 'react';

interface MotifProps {
  className?: string;
}

/**
 * Vintage Cowboy Stetson Hat SVG silhouette
 */
export const CowboyHatIcon: React.FC<MotifProps> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 64 42"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Hat Crown */}
    <path
      d="M19 25L22.5 9.5C23.2 6.8 25.8 5.2 28.4 6.2L31 7.2C31.6 7.4 32.4 7.4 33 7.2L35.6 6.2C38.2 5.2 40.8 6.8 41.5 9.5L45 25"
      stroke="currentColor"
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Leather Hat Band */}
    <path
      d="M19.8 21.5C27 23.2 37 23.2 44.2 21.5"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    {/* Hat Brim with classic Western upturned sides */}
    <path
      d="M4 22.5C8.5 29.5 18 32 32 32C46 32 55.5 29.5 60 22.5C56 24.5 50 25.5 45 25C37 26.8 27 26.8 19 25C14 25.5 8 24.5 4 22.5Z"
      fill="currentColor"
      fillOpacity="0.16"
      stroke="currentColor"
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * 8-Point Cartographer's Compass Rose SVG
 */
export const CompassRoseIcon: React.FC<MotifProps> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <circle cx="16" cy="16" r="12" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.45" />
    <path
      d="M16 2L18.8 13.2L30 16L18.8 18.8L16 30L13.2 18.8L2 16L13.2 13.2L16 2Z"
      fill="currentColor"
      fillOpacity="0.15"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <circle cx="16" cy="16" r="2.2" fill="currentColor" />
  </svg>
);

/**
 * Frontier Sheriff Star Badge SVG
 */
export const SheriffStarIcon: React.FC<MotifProps> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M12 3.2L14.3 8.4L20 8.9L15.7 12.7L17 18.3L12 15.3L7 18.3L8.3 12.7L4 8.9L9.7 8.4L12 3.2Z"
      fill="currentColor"
      fillOpacity="0.18"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="2.6" r="1" fill="currentColor" />
    <circle cx="20.6" cy="8.9" r="1" fill="currentColor" />
    <circle cx="17.4" cy="18.9" r="1" fill="currentColor" />
    <circle cx="6.6" cy="18.9" r="1" fill="currentColor" />
    <circle cx="3.4" cy="8.9" r="1" fill="currentColor" />
  </svg>
);

/**
 * Subtle Western Cartography Divider Line with Center Compass
 */
export const FrontierMapDivider: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`w-full flex items-center gap-3 select-none ${className}`} aria-hidden="true">
    <div className="h-px flex-1 bg-[#c9b086]/60 dark:bg-[#38281a]" />
    <CompassRoseIcon className="w-4 h-4 text-[#8f341b]/70 dark:text-[#d49a3a]/70 shrink-0" />
    <div className="h-px flex-1 bg-[#c9b086]/60 dark:bg-[#38281a]" />
  </div>
);
