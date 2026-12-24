import React from 'react';
import { useIntranet } from '../../context/IntranetContext';

const BRAND_LOGO_SRC = '/assets/aistudio/logo_7dc3134a.webp';

interface BrandMarkProps {
  dark?: boolean;
  compact?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<NonNullable<BrandMarkProps['size']>, { full: string; compact: string }> = {
  sm: { full: 'h-4', compact: 'h-4 w-[15px]' },
  md: { full: 'h-7', compact: 'h-6 w-[22px]' },
  lg: { full: 'h-8', compact: 'h-7 w-[26px]' },
};

export const BrandMark: React.FC<BrandMarkProps> = ({
  dark = false,
  compact = false,
  size = 'md',
}) => {
  const { portalConfig } = useIntranet();
  const logoSrc = portalConfig.brandLogoUrl || BRAND_LOGO_SRC;
  const toneClass = portalConfig.brandLogoUrl ? '' : dark ? '' : 'brightness-0 opacity-90';
  const dims = SIZE_CLASSES[size];

  if (compact) {
    return (
      <div
        className={`relative overflow-hidden shrink-0 flex items-center select-none ${dims.compact}`}
        title={portalConfig.companyName}
      >
        <img
          src={logoSrc}
          alt={portalConfig.companyName}
          draggable={false}
          className={`h-full w-auto max-w-none object-left object-contain select-none ${toneClass}`}
        />
      </div>
    );
  }

  return (
    <div className="flex items-center shrink-0 select-none">
      <img
        src={logoSrc}
        alt={portalConfig.companyName}
        draggable={false}
        className={`${dims.full} w-auto object-contain select-none ${toneClass}`}
      />
    </div>
  );
};
