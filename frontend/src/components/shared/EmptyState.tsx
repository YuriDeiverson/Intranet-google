import React from 'react';
import { LucideIcon, SearchX, Inbox } from 'lucide-react';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon = Inbox,
  title,
  description,
  action,
}) => (
  <div role="status" className="flex flex-col items-center justify-center text-center py-14 px-6 animate-fade-up">
    <div aria-hidden="true" className="jrca-empty-icon h-16 w-16 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center mb-5">
      <Icon className="h-7 w-7 text-slate-500" />
    </div>
    <h3 className="font-display text-base font-semibold text-slate-800 break-words max-w-full">{title}</h3>
    {description && (
      <p className="text-sm text-slate-500 mt-2 max-w-sm leading-relaxed">{description}</p>
    )}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const EmptySearch: React.FC<{ query?: string; onClear?: () => void }> = ({
  query,
  onClear,
}) => (
  <EmptyState
    icon={SearchX}
    title={query ? `Nada encontrado para "${query}"` : 'Nenhum resultado'}
    description="Tente outro termo de busca ou remova os filtros aplicados."
    action={
      onClear ? (
        <button
          type="button"
          onClick={onClear}
          className="min-h-11 px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
        >
          Limpar busca
        </button>
      ) : undefined
    }
  />
);
