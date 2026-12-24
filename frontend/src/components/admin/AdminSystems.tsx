import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Trash2,
} from 'lucide-react';
import { useIntranet } from '../../context/IntranetContext';
import { CorporateSystem } from '../../types/intranet';
import { SystemIcon } from '../shared/SystemIcon';
import { Modal } from '../shared/Modal';

export const AdminSystems: React.FC = () => {
  const { systems, portalConfig, saveSystem, deleteSystem, moveSystem } = useIntranet();
  const [editing, setEditing] = useState<CorporateSystem | null>(null);

  const sorted = [...systems].sort((a, b) => a.order - b.order);

  const openNew = () => {
    setEditing({
      id: `sys-${Date.now()}`,
      name: '',
      description: '',
      category: 'Operações',
      url: 'https://',
      iconKey: 'layers',
      ssoEnabled: true,
      favorite: false,
      active: true,
      clicks: 0,
      order: sorted.length + 1,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Gerenciamento de sistemas e atalhos
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Configure os sistemas corporativos exibidos na Central de Sistemas e na página inicial.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white whitespace-nowrap shrink-0"
          style={{ backgroundColor: portalConfig.accentColor }}
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Cadastrar sistema</span>
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Ordem</th>
                <th className="py-3 px-4">Sistema</th>
                <th className="py-3 px-4">Categoria</th>
                <th className="py-3 px-4">SSO</th>
                <th className="py-3 px-4 text-right">Acessos</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {sorted.map((sys, idx) => (
                <tr key={sys.id} className={`hover:bg-slate-50 ${sys.active ? '' : 'opacity-55'}`}>
                  <td className="py-2.5 px-4 whitespace-nowrap">
                    <div className="inline-flex items-center gap-0.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveSystem(sys.id, 'up')}
                        className="p-1 rounded hover:bg-slate-200 disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === sorted.length - 1}
                        onClick={() => moveSystem(sys.id, 'down')}
                        className="p-1 rounded hover:bg-slate-200 disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                  <td className="py-2.5 px-4">
                    <div className="flex items-center gap-2.5">
                      <div className="h-8 w-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                        <SystemIcon iconKey={sys.iconKey} className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900">{sys.name}</p>
                        <p className="text-[11px] text-slate-500 truncate max-w-xs">{sys.url}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 px-4 text-xs text-slate-600 whitespace-nowrap">{sys.category}</td>
                  <td className="py-2.5 px-4 text-xs font-medium">
                    <span className={sys.ssoEnabled ? 'text-emerald-700' : 'text-slate-400'}>
                      {sys.ssoEnabled ? 'Ativo' : 'Manual'}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums text-slate-700">
                    {sys.clicks}
                  </td>
                  <td className="py-2.5 px-4 text-xs font-semibold">
                    <span className={sys.active ? 'text-emerald-700' : 'text-slate-400'}>
                      {sys.active ? 'Visível' : 'Oculto'}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => saveSystem({ ...sys, active: !sys.active })}
                      className="p-1.5 rounded text-slate-500 hover:bg-slate-100"
                    >
                      {sys.active ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing({ ...sys })}
                      className="p-1.5 rounded text-slate-500 hover:bg-slate-100"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSystem(sys.id)}
                      className="p-1.5 rounded text-slate-400 hover:text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={systems.some((s) => s.id === editing?.id) ? 'Editar sistema' : 'Cadastrar sistema'}
        footer={
          editing && (
            <>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!editing.name.trim()) return;
                  saveSystem(editing);
                  setEditing(null);
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white"
                style={{ backgroundColor: portalConfig.accentColor }}
              >
                Salvar sistema
              </button>
            </>
          )
        }
      >
        {editing && (
          <div className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Nome do sistema</label>
                <input
                  type="text"
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Categoria</label>
                <select
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value as CorporateSystem['category'] })}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  <option>Pessoas e RH</option>
                  <option>Operações</option>
                  <option>Gestão e Dados</option>
                  <option>Suporte</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">URL de acesso</label>
              <input
                type="url"
                value={editing.url}
                onChange={(e) => setEditing({ ...editing, url: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Descrição</label>
              <textarea
                rows={2}
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="w-full p-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={editing.ssoEnabled}
                onChange={(e) => setEditing({ ...editing, ssoEnabled: e.target.checked })}
              />
              <span>Habilitar Single Sign-On (SSO)</span>
            </label>
          </div>
        )}
      </Modal>
    </div>
  );
};
