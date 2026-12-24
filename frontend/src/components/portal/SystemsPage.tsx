import React, { useState } from 'react';
import { ExternalLink, Search, ShieldCheck, Star } from 'lucide-react';
import { useIntranet } from '../../context/IntranetContext';
import { SystemIcon } from '../shared/SystemIcon';
import { EmptySearch } from '../shared/EmptyState';

export const SystemsPage: React.FC = () => {
  const { systems, toggleFavoriteSystem, launchSystem } = useIntranet();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Todos');

  const activeSystems = [...systems].filter((s) => s.active).sort((a, b) => a.order - b.order);
  const categories = ['Todos', 'Pessoas e RH', 'Operações', 'Gestão e Dados', 'Suporte'];

  const favorites = activeSystems.filter((s) => s.favorite);
  const filtered = activeSystems.filter((s) => {
    if (category !== 'Todos' && s.category !== category) return false;
    const q = search.trim().toLowerCase();
    if (q && !s.name.toLowerCase().includes(q) && !s.description.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-end gap-4">
        <div className="relative w-full md:w-72">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar sistema..."
            className="w-full h-9 pl-9 pr-3 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-600"
          />
        </div>
      </div>

      {/* Favorites */}
      {favorites.length > 0 && !search && category === 'Todos' && (
        <section className="space-y-3">
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Favoritos e mais acessados
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {favorites.slice(0, 4).map((sys) => (
              <div
                key={`fav-${sys.id}`}
                className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 flex flex-col transition-colors"
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="h-9 w-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
                    <SystemIcon iconKey={sys.iconKey} className="h-4 w-4" />
                  </div>
                  <button
                    type="button"
                    aria-label="Remover dos favoritos"
                    onClick={() => toggleFavoriteSystem(sys.id)}
                    className="p-1 text-amber-500 hover:bg-slate-100 rounded-md"
                  >
                    <Star className="h-4 w-4 fill-current" />
                  </button>
                </div>
                <p className="text-sm font-semibold text-slate-900">{sys.name}</p>
                <p className="text-xs text-slate-500 mt-1 flex-1 line-clamp-2">{sys.description}</p>
                <button
                  type="button"
                  onClick={() => launchSystem(sys.id)}
                  className="mt-4 w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition-colors"
                >
                  <span>Acessar</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              category === cat
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* All Systems */}
      {filtered.length === 0 && <div className="bg-white border border-slate-200 rounded-2xl"><EmptySearch query={search} onClear={() => { setSearch(''); setCategory('Todos'); }} /></div>}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {filtered.map((sys) => (
          <div
            key={sys.id}
            className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-5 flex flex-col transition-colors"
          >
            <div className="flex items-start justify-between gap-2 mb-3">
              <div className="h-10 w-10 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
                <SystemIcon iconKey={sys.iconKey} className="h-5 w-5" />
              </div>
              <button
                type="button"
                aria-label={sys.favorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
                onClick={() => toggleFavoriteSystem(sys.id)}
                className={`p-1.5 rounded-md hover:bg-slate-100 transition-colors ${
                  sys.favorite ? 'text-amber-500' : 'text-slate-300 hover:text-slate-500'
                }`}
              >
                <Star className={`h-4 w-4 ${sys.favorite ? 'fill-current' : ''}`} />
              </button>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-slate-500 mb-0.5">
              <span>{sys.category}</span>
              {sys.ssoEnabled && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                    <ShieldCheck className="h-3 w-3" />
                    SSO
                  </span>
                </>
              )}
            </div>
            <h3 className="text-sm font-semibold text-slate-900">{sys.name}</h3>
            <p className="text-xs text-slate-600 mt-1 flex-1">{sys.description}</p>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-400 tabular-nums">{sys.clicks} acessos</span>
              <button
                type="button"
                onClick={() => launchSystem(sys.id)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
              >
                <span>Abrir sistema</span>
                <ExternalLink className="h-3 w-3" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
