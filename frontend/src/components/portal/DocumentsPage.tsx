import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Search,
} from 'lucide-react';
import { useIntranet } from '../../context/IntranetContext';
import { CorporateDocument, DocumentCategory } from '../../types/intranet';
import { Modal } from '../shared/Modal';
import { BrandMark } from '../shared/BrandMark';
import { isAudienceVisibleToUser } from '../../utils/audience';
import { EmptySearch } from '../shared/EmptyState';
import { ConfettiBurst } from '../shared/ConfettiBurst';

const DOC_CATEGORIES: ('Todas' | DocumentCategory)[] = [
  'Todas',
  'Contratos e Termos Individuais',
  'Manual do Colaborador',
  'Código de Ética',
  'Dress Code',
  'Política de Benefícios',
  'Política de Day Off',
  'Documentos de Gestão',
  'Formulários',
  'Solicitações Internas',
];

export const DocumentsPage: React.FC = () => {
  const {
    documents,
    currentUser,
    canAccessAdmin,
    portalConfig,
    confirmReadDocument,
    downloadDocument,
  } = useIntranet();

  const [category, setCategory] = useState<'Todas' | DocumentCategory>('Todas');
  const [search, setSearch] = useState('');
  const [previewDoc, setPreviewDoc] = useState<CorporateDocument | null>(null);
  const [burstId, setBurstId] = useState<string | null>(null);

  const visibleDocuments = documents.filter((d) =>
    isAudienceVisibleToUser(d.audience, currentUser, canAccessAdmin)
  );

  const filtered = visibleDocuments.filter((d) => {
    if (category !== 'Todas' && d.category !== category) return false;
    const q = search.trim().toLowerCase();
    if (q && !d.title.toLowerCase().includes(q) && !d.description.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });

  const pendingMandatory = visibleDocuments.filter(
    (d) => d.requiresReadConfirmation && !d.confirmedByIds.includes(currentUser.id)
  ).length;

  const getTargetedLabel = (doc: CorporateDocument): { text: string; tone: string } | null => {
    if (!doc.audience || doc.audience.scope === 'all') return null;
    if (doc.audience.employeeIds && doc.audience.employeeIds.includes(currentUser.id)) {
      return { text: 'Exclusivo para você', tone: 'font-semibold text-red-700' };
    }
    if (doc.audience.employeeIds && doc.audience.employeeIds.length > 0 && canAccessAdmin) {
      return { text: 'Envio individual', tone: 'font-semibold text-red-700' };
    }
    if (doc.audience.units.length > 0) {
      return { text: 'Direcionado à loja', tone: 'font-medium text-blue-700' };
    }
    if (doc.audience.departments.length > 0) {
      return { text: 'Direcionado ao setor', tone: 'font-medium text-blue-700' };
    }
    return { text: 'Direcionado', tone: 'font-medium text-blue-700' };
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-end gap-4">
        {pendingMandatory > 0 && (
          <span className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2 self-start md:self-auto whitespace-nowrap">
            {pendingMandatory} documento(s) aguardando confirmação de leitura.
          </span>
        )}
        <div className="relative w-full md:w-72">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar documento ou política..."
            className="w-full h-9 pl-9 pr-3 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-600"
          />
        </div>
      </div>

      {/* Category tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {DOC_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-all ${
              category === cat
                ? 'bg-slate-950 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-blue-300'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Documents List */}
      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {filtered.length === 0 ? (
          <EmptySearch query={search} />
        ) : (
          filtered.map((doc) => {
            const confirmed = doc.confirmedByIds.includes(currentUser.id);
            const targeted = getTargetedLabel(doc);
            const isIndividual = targeted?.text === 'Exclusivo para você' || targeted?.text === 'Envio individual';
            return (
              <div
                key={doc.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/80 transition-colors"
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <div
                    className={`h-10 w-10 rounded-lg flex items-center justify-center shrink-0 ${
                      isIndividual ? 'bg-slate-100 text-slate-700' : 'bg-blue-50 text-blue-700'
                    }`}
                  >
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 mb-0.5">
                      <span className="font-medium text-slate-700">{doc.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {doc.format} ({doc.size})
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        Atualizado em {doc.updatedAt.split('-').reverse().join('/')}
                      </span>
                      {targeted && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className={targeted.tone}>{targeted.text}</span>
                        </>
                      )}
                      {doc.mandatory && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-amber-700">Leitura obrigatória</span>
                        </>
                      )}
                    </div>
                    <h2 className="text-[15px] font-semibold text-slate-900">{doc.title}</h2>
                    <p className="text-xs text-slate-600 mt-1 max-w-2xl">{doc.description}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewDoc(doc)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Visualizar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadDocument(doc.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white hover:opacity-90 transition-opacity"
                    style={{ backgroundColor: portalConfig.accentColor }}
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Baixar</span>
                  </button>
                  {doc.requiresReadConfirmation && (
                    <span className="relative inline-flex">
                      {burstId === doc.id && <ConfettiBurst />}
                      <button
                        type="button"
                        disabled={confirmed}
                        onClick={() => {
                          confirmReadDocument(doc.id);
                          setBurstId(doc.id);
                          window.setTimeout(() => setBurstId(null), 1000);
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                          confirmed
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                            : 'bg-slate-950 text-white hover:bg-slate-800'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{confirmed ? 'Confirmado' : 'Confirmar leitura'}</span>
                      </button>
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Preview Modal */}
      <Modal
        open={!!previewDoc}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc?.title || ''}
        subtitle={
          previewDoc
            ? `${previewDoc.category} · ${previewDoc.format} (${previewDoc.size})`
            : undefined
        }
        maxWidthClass="max-w-2xl"
        footer={
          previewDoc && (
            <>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
              >
                Fechar
              </button>
              <button
                type="button"
                onClick={() => downloadDocument(previewDoc.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white"
                style={{ backgroundColor: portalConfig.accentColor }}
              >
                <Download className="h-3.5 w-3.5" />
                <span>Baixar arquivo ({previewDoc.size})</span>
              </button>
            </>
          )
        }
      >
        {previewDoc && (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-4 text-sm text-slate-700 leading-relaxed">
            <div className="pb-4 border-b border-slate-200 flex items-center justify-between">
              <div className="space-y-1">
                <BrandMark size="sm" />
                <p className="text-xs text-slate-500">Documento Corporativo Oficial</p>
              </div>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {previewDoc.format}
              </span>
            </div>
            <h3 className="font-display text-base font-bold text-slate-900">{previewDoc.title}</h3>
            <p>{previewDoc.description}</p>
            <p>
              1. <strong>Objetivo e Abrangência:</strong> Este documento aplica-se a todos os
              colaboradores, gestores e prestadores vinculados às unidades da companhia, servindo
              como referência oficial para processos, direitos e diretrizes internas.
            </p>
            <p>
              2. <strong>Vigência e Atualizações:</strong> Este documento foi atualizado em{' '}
              {previewDoc.updatedAt.split('-').reverse().join('/')} e substitui revisões anteriores.
            </p>
            <p className="text-xs text-slate-500 pt-2">
              Visualização simulada para apresentação do protótipo.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
};
