import React, { useState } from 'react';
import { CheckCircle2, Edit3, History, Plus, Search, Trash2, UploadCloud } from 'lucide-react';
import { useIntranet } from '../../context/IntranetContext';
import { CorporateDocument, DocumentCategory } from '../../types/intranet';
import { Modal } from '../shared/Modal';
import { ReadConfirmationsModal } from './ReadConfirmationsModal';
import { AudienceSelector } from '../shared/AudienceSelector';
import { PaginationBar } from '../shared/PaginationBar';
import { DEFAULT_AUDIENCE, formatAudienceSummary } from '../../utils/audience';

const DOC_CATS: DocumentCategory[] = [
  'Manual do Colaborador',
  'Código de Ética',
  'Dress Code',
  'Política de Benefícios',
  'Política de Day Off',
  'Documentos de Gestão',
  'Contratos e Termos Individuais',
  'Formulários',
  'Solicitações Internas',
];

export const AdminDocuments: React.FC = () => {
  const { documents, employees, currentUser, portalConfig, saveDocument, deleteDocument } =
    useIntranet();
  const [editing, setEditing] = useState<CorporateDocument | null>(null);
  const [changeNote, setChangeNote] = useState('');
  const [readersDocId, setReadersDocId] = useState<string | null>(null);
  const [historyDoc, setHistoryDoc] = useState<CorporateDocument | null>(null);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'Todas' | DocumentCategory>('Todas');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const readersDoc = readersDocId
    ? documents.find((d) => d.id === readersDocId) || null
    : null;

  const filtered = documents.filter((d) => {
    if (catFilter !== 'Todas' && d.category !== catFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const audienceText = formatAudienceSummary(d.audience, employees).toLowerCase();
    return (
      d.title.toLowerCase().includes(q) ||
      d.category.toLowerCase().includes(q) ||
      audienceText.includes(q)
    );
  });

  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const openNew = () => {
    setChangeNote('Publicação inicial');
    setEditing({
      id: `doc-${Date.now()}`,
      title: '',
      category: 'Manual do Colaborador',
      description: '',
      updatedAt: '2026-12-22',
      version: 'v1.0',
      format: 'PDF',
      size: '1,2 MB',
      mandatory: false,
      requiresReadConfirmation: false,
      confirmedByIds: [],
      downloads: 0,
      history: [],
      audience: { ...DEFAULT_AUDIENCE },
    });
  };

  const handleSave = () => {
    if (!editing || !editing.title.trim()) return;
    const isUpdate = documents.some((d) => d.id === editing.id);
    const updatedHistory = [
      {
        version: editing.version,
        date: '22/12/2026',
        author: currentUser.name,
        summary: changeNote.trim() || (isUpdate ? 'Revisão de conteúdo' : 'Versão inicial publicada'),
      },
      ...editing.history.filter((h) => h.version !== editing.version),
    ];
    saveDocument({
      ...editing,
      updatedAt: '2026-12-22',
      history: updatedHistory,
      audience: editing.audience || { ...DEFAULT_AUDIENCE },
    });
    setEditing(null);
    setChangeNote('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Gerenciamento de documentos
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Controle versões, categorias, confirmações de leitura e envie contratos ou termos para um colaborador, loja, setor ou toda a empresa.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity"
          style={{ backgroundColor: portalConfig.accentColor }}
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Cadastrar documento</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Buscar por documento, categoria ou destinatário..."
            className="w-full h-9 pl-9 pr-3 rounded-lg bg-white border border-slate-200 text-sm focus:outline-none focus:border-blue-600"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => {
            setCatFilter(e.target.value as 'Todas' | DocumentCategory);
            setPage(1);
          }}
          className="h-9 px-3 rounded-lg bg-white border border-slate-200 text-sm text-slate-700"
        >
          <option value="Todas">Todas as categorias</option>
          {DOC_CATS.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Documento</th>
                <th className="py-3 px-4">Categoria</th>
                <th className="py-3 px-4">Público / Destino</th>
                <th className="py-3 px-4">Versão</th>
                <th className="py-3 px-4">Obrigatório</th>
                <th className="py-3 px-4 text-right">Confirmações</th>
                <th className="py-3 px-4 text-right">Downloads</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {paged.map((doc) => {
                const audienceSummary = formatAudienceSummary(doc.audience, employees);
                const isTargeted = doc.audience && doc.audience.scope === 'custom';
                const isIndividual = isTargeted && (doc.audience?.employeeIds?.length || 0) > 0;
                return (
                  <tr key={doc.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-medium text-slate-900 max-w-xs truncate">
                      {doc.title}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {doc.category}
                    </td>
                    <td className="py-3 px-4 text-xs max-w-[220px] truncate">
                      <span
                        className={
                          isIndividual
                            ? 'font-semibold text-red-700'
                            : isTargeted
                            ? 'font-medium text-blue-700'
                            : 'text-slate-500'
                        }
                        title={audienceSummary}
                      >
                        {audienceSummary}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setHistoryDoc(doc)}
                        title="Ver histórico de versões"
                        className="inline-flex items-center gap-1.5 px-2 py-1 rounded text-xs font-medium text-slate-700 hover:text-blue-700 hover:bg-blue-50 transition-colors"
                      >
                        <History className="h-3.5 w-3.5" />
                        <span>{doc.version}</span>
                        {doc.history.length > 1 && (
                          <span className="font-sans text-[11px] text-slate-400">
                            ({doc.history.length})
                          </span>
                        )}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <span
                        className={doc.mandatory ? 'font-semibold text-amber-700' : 'text-slate-500'}
                      >
                        {doc.mandatory ? 'Obrigatório' : 'Consulta'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right text-xs whitespace-nowrap">
                      {doc.requiresReadConfirmation ? (
                        <button
                          type="button"
                          onClick={() => setReadersDocId(doc.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium text-blue-700 hover:bg-blue-50 tabular-nums"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>{doc.confirmedByIds.length} · Ver lista</span>
                        </button>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-600 tabular-nums">
                      {doc.downloads}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing({
                            ...doc,
                            audience: doc.audience
                              ? {
                                  ...doc.audience,
                                  units: [...doc.audience.units],
                                  departments: [...doc.audience.departments],
                                  roles: [...doc.audience.roles],
                                  shifts: [...doc.audience.shifts],
                                  employeeIds: [...(doc.audience.employeeIds || [])],
                                }
                              : { ...DEFAULT_AUDIENCE },
                          });
                          setChangeNote('');
                        }}
                        className="p-1.5 rounded text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteDocument(doc.id)}
                        className="p-1.5 rounded text-slate-400 hover:text-rose-700 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <PaginationBar
        currentPage={page}
        totalItems={filtered.length}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        pageSizeOptions={[10, 20, 40]}
        itemLabel="documentos"
      />

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={documents.some((d) => d.id === editing?.id) ? 'Editar documento' : 'Novo documento'}
        maxWidthClass="max-w-2xl"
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
                onClick={handleSave}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white"
                style={{ backgroundColor: portalConfig.accentColor }}
              >
                Salvar documento
              </button>
            </>
          )
        }
      >
        {editing && (
          <div className="space-y-4">
            <div className="border border-dashed border-slate-300 rounded-xl p-4 bg-slate-50 flex items-center gap-3 text-xs text-slate-600">
              <UploadCloud className="h-5 w-5 text-blue-700 shrink-0" />
              <div>
                <p className="font-semibold text-slate-800">Upload de arquivo (simulado)</p>
                <p>Formatos aceitos: PDF, DOCX ou XLSX até 25 MB.</p>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Nome do documento</label>
              <input
                type="text"
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Categoria</label>
                <select
                  value={editing.category}
                  onChange={(e) =>
                    setEditing({ ...editing, category: e.target.value as DocumentCategory })
                  }
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  {DOC_CATS.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Versão</label>
                <input
                  type="text"
                  value={editing.version}
                  onChange={(e) => setEditing({ ...editing, version: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs font-mono"
                />
              </div>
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
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nota desta atualização (histórico)
              </label>
              <input
                type="text"
                value={changeNote}
                onChange={(e) => setChangeNote(e.target.value)}
                placeholder="Ex.: Atualização das regras de reembolso 2027"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div className="flex flex-wrap gap-5 pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={editing.mandatory}
                  onChange={(e) => setEditing({ ...editing, mandatory: e.target.checked })}
                />
                <span>Documento obrigatório</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={editing.requiresReadConfirmation}
                  onChange={(e) =>
                    setEditing({ ...editing, requiresReadConfirmation: e.target.checked })
                  }
                />
                <span>Exigir confirmação de leitura</span>
              </label>
            </div>

            <div className="pt-3 border-t border-slate-200">
              <AudienceSelector
                value={editing.audience || DEFAULT_AUDIENCE}
                onChange={(next) => setEditing({ ...editing, audience: next })}
                units={portalConfig.units}
                departments={portalConfig.departments}
                employees={employees}
                compact
              />
            </div>
          </div>
        )}
      </Modal>

      <ReadConfirmationsModal
        open={!!readersDoc}
        onClose={() => setReadersDocId(null)}
        title={readersDoc?.title || ''}
        subtitle={
          readersDoc
            ? `${readersDoc.category} · Versão ${readersDoc.version}`
            : undefined
        }
        confirmedByIds={readersDoc?.confirmedByIds || []}
      />

      <Modal
        open={!!historyDoc}
        onClose={() => setHistoryDoc(null)}
        title="Histórico de versões"
        subtitle={historyDoc?.title}
      >
        {historyDoc && (
          <div className="divide-y divide-slate-100">
            {historyDoc.history.map((h, idx) => (
              <div key={h.version} className="py-3.5 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-semibold text-slate-900">
                    {h.version}
                    {idx === 0 && (
                      <span className="font-sans font-medium text-emerald-700 ml-2">
                        · Vigente
                      </span>
                    )}
                  </span>
                  <span className="text-slate-500 tabular-nums">{h.date}</span>
                </div>
                <p className="text-sm text-slate-700 mt-1">{h.summary}</p>
                <p className="text-xs text-slate-500 mt-0.5">Responsável: {h.author}</p>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
};
