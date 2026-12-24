import React, { useEffect, useState } from 'react';
import { Building2 } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  tabletSrc?: string;
  mobileSrc?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  tabletSrc,
  mobileSrc,
  alt,
  className = 'w-full h-full object-cover',
  fallbackLabel,
}) => {
  const [failed, setFailed] = useState(false);
  const [loadedSource, setLoadedSource] = useState('');
  const sourceKey = [src, tabletSrc, mobileSrc].join('|');
  const imageClassName = `${className} ${loadedSource !== sourceKey ? 'skeleton-shimmer' : ''}`;

  useEffect(() => {
    setFailed(false);
  }, [src, tabletSrc, mobileSrc]);

  if (!src || failed) {
    return (
      <div role="img" aria-label={alt} className="w-full h-full bg-gradient-to-br from-slate-800 via-slate-700 to-blue-900 flex flex-col items-center justify-center gap-2 text-slate-200 p-6 text-center">
        <Building2 className="h-7 w-7 opacity-70" />
        {fallbackLabel && <span className="text-xs font-medium opacity-80 max-w-xs">{fallbackLabel}</span>}
      </div>
    );
  }

  if (mobileSrc || tabletSrc) {
    return (
      <picture className="block w-full h-full">
        {mobileSrc && <source media="(max-width: 639px)" srcSet={mobileSrc} />}
        {!mobileSrc && tabletSrc && <source media="(max-width: 639px)" srcSet={tabletSrc} />}
        {tabletSrc && <source media="(max-width: 1023px)" srcSet={tabletSrc} />}
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          onLoad={() => setLoadedSource(sourceKey)}
          className={imageClassName}
        />
      </picture>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      onLoad={() => setLoadedSource(sourceKey)}
      className={imageClassName}
    />
  );
};
