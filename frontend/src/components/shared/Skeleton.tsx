import React from 'react';

export const Skeleton: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div aria-hidden="true" className={`skeleton-shimmer rounded-lg ${className}`} />
);

export const SkeletonCard: React.FC = () => (
  <div role="status" aria-label="Carregando publicação" className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
    <div className="flex items-center gap-3">
      <Skeleton className="h-10 w-10 rounded-full" />
      <div className="flex-1 space-y-1.5">
        <Skeleton className="h-3.5 w-2/5" />
        <Skeleton className="h-3 w-1/4" />
      </div>
    </div>
    <Skeleton className="h-3 w-full" />
    <Skeleton className="h-3 w-4/5" />
    <Skeleton className="h-3 w-3/5" />
    <Skeleton className="h-32 w-full rounded-xl" />
    <div className="flex gap-4 border-t border-slate-100 pt-3">
      <Skeleton className="h-4 w-16" /><Skeleton className="h-4 w-20" />
    </div>
  </div>
);

export const SkeletonList: React.FC<{ rows?: number }> = ({ rows = 4 }) => (
  <div className="space-y-3">
    {Array.from({ length: rows }).map((_, i) => (
      <SkeletonCard key={i} />
    ))}
  </div>
);
