import React from 'react';
import { Monitor, Smartphone, LayoutGrid } from 'lucide-react';
import { DeviceMode } from '../types';
import { CURATED_CHIPS, CuratedChip } from '../utils/pinterestFeed';
import { useLanguage } from '../context/LanguageContext';

interface CategoryPillsProps {
  activeChipId: string;
  onSelectChip: (chip: CuratedChip) => void;
  deviceMode: DeviceMode;
  onChangeDeviceMode: (mode: DeviceMode) => void;
}

export const CategoryPills: React.FC<CategoryPillsProps> = ({
  activeChipId,
  onSelectChip,
  deviceMode,
  onChangeDeviceMode,
}) => {
  const { lang } = useLanguage();
  const isAr = lang === 'ar';

  const orientButtons: { mode: DeviceMode; label: string; icon: React.ReactNode }[] = [
    { mode: 'all', label: isAr ? 'الكل' : 'All', icon: <LayoutGrid className="w-3.5 h-3.5" /> },
    { mode: 'phone', label: '9:16', icon: <Smartphone className="w-3.5 h-3.5" /> },
    { mode: 'desktop', label: '16:9', icon: <Monitor className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="w-full max-w-[1800px] mx-auto px-3 sm:px-5 pt-3 pb-2.5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
      {/* Scrollable Quick Category Chips */}
      <div
        role="group"
        aria-label={isAr ? 'التصنيفات السريعة' : 'Quick categories'}
        className="flex items-center gap-2 overflow-x-auto no-scrollbar touch-pan-x pb-0.5"
      >
        {CURATED_CHIPS.map((chip) => {
          const isActive = activeChipId === chip.id;
          return (
            <button
              key={chip.id}
              id={`chip-${chip.id}`}
              type="button"
              onClick={() => onSelectChip(chip)}
              className={`px-3.5 py-2 rounded-full text-xs sm:text-[13px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 flex items-center gap-1.5 border ${
                isActive
                  ? 'bg-[#111115] text-white border-[#111115] dark:bg-[#f4f4f6] dark:text-[#0b0b0d] dark:border-[#f4f4f6] font-semibold'
                  : 'bg-white hover:bg-[#f1f1f4] text-[#27272a] border-[#e4e4e7] dark:bg-[#16161b] dark:hover:bg-[#22222a] dark:text-[#d4d4d8] dark:hover:text-white dark:border-[#26262f]'
              }`}
            >
              <span aria-hidden="true" className="text-[13px] leading-none">
                {chip.emoji}
              </span>
              <span>{isAr ? chip.labelAr : chip.label}</span>
            </button>
          );
        })}
      </div>

      {/* Compact Orientation Toggle for Mobile & Tablet (< lg) */}
      <div
        role="group"
        aria-label={isAr ? 'تصفية الأبعاد' : 'Orientation filter'}
        className="flex lg:hidden items-center self-start sm:self-auto p-0.5 rounded-full bg-[#f1f1f4] dark:bg-[#16161b] border border-[#e4e4e7] dark:border-[#26262f] shrink-0"
      >
        {orientButtons.map(({ mode, label, icon }) => {
          const active = deviceMode === mode || (mode === 'all' && deviceMode === 'tablet');
          return (
            <button
              key={mode}
              type="button"
              onClick={() => onChangeDeviceMode(mode)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                active
                  ? 'bg-[#111115] text-white dark:bg-[#f4f4f6] dark:text-[#0b0b0d] font-semibold'
                  : 'text-[#62626d] hover:text-[#111115] dark:text-[#a1a1aa] dark:hover:text-[#f4f4f6]'
              }`}
            >
              {icon}
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
