import React, { useEffect, useState } from 'react';
import { Employee } from '../../types/intranet';

interface AvatarProps {
  employee?: Employee;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  className?: string;
}

const SIZE_CLASSES = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-20 w-20 text-xl',
  '2xl': 'h-28 w-28 text-2xl',
};

export const Avatar: React.FC<AvatarProps> = ({ employee, size = 'md', className = '' }) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [employee?.avatarUrl]);

  if (!employee) {
    return (
      <div
        className={`${SIZE_CLASSES[size]} rounded-full bg-slate-200 text-slate-600 flex items-center justify-center font-semibold shrink-0 ${className}`}
      >
        ?
      </div>
    );
  }

  if (employee.avatarUrl && !imgError) {
    return (
      <img
        src={employee.avatarUrl}
        alt={employee.name}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${SIZE_CLASSES[size]} rounded-full object-cover object-top shrink-0 ring-1 ring-slate-200/80 ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={employee.name}
      className={`${SIZE_CLASSES[size]} ${employee.avatarTone} rounded-full flex items-center justify-center font-semibold tracking-tight shrink-0 ${className}`}
    >
      {employee.initials}
    </div>
  );
};
