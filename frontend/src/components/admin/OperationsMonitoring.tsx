import React, { useState } from 'react';
import { AlertTriangle, ArrowRight, Calendar, CheckCircle2, Clock, FileText, Image as ImageIcon, Layers, Newspaper, Users, Vote } from 'lucide-react';
import { useIntranet } from '../../context/IntranetContext';
import { UnitPerformanceMetric } from '../../data/mockData';
import { isAudienceVisibleToUser } from '../../utils/audience';
import { ReadConfirmationsModal } from './ReadConfirmationsModal';

export function OperationsMonitoring({ units, onViewUnits, hasUnitFilter }: {
  units: UnitPerformanceMetric[];
  onViewUnits: () => void;
  hasUnitFilter: boolean;
}) {
  const {
    employees, publications, banners, documents, reservations, campaigns, systems,
    portalConfig, isFullAdmin, approvalRequests, approveRequest, rejectRequest,
    setAdminPage, savePublication, getEmployeeById, pushToast, auditLogs,
  } = useIntranet();
  const headcount = units.reduce((total, unit) => total + unit.headcount, 0);
  const networkStats = {
    lowReadUnits: units.filter(unit => unit.readRate < 90),
    pendingConfirms: units.reduce((total, unit) => total + unit.pendingConfirmations, 0),
    mandatoryDocsRate: headcount ? units.reduce((total, unit) => total + unit.mandatoryDocsRate * unit.headcount, 0) / headcount : 0,
  };
  const publishedCount = publications.filter((p) => p.status === 'publicado').length;
  const scheduledCount = publications.filter((p) => p.status === 'agendado').length;
  const pendingPubs = publications.filter((p) => p.status === 'aguardando_aprovacao');
  const pendingTotal = pendingPubs.length + approvalRequests.length;
  const activeCampaigns = campaigns.filter((c) => c.status === 'ativa');
  const totalCampaignParticipants = activeCampaigns.reduce((a, c) => a + c.participantsCount, 0);
  const activeBanners = banners.filter((b) => b.active);
  const bannersMissingMobile = activeBanners.filter((b) => !b.mobileImageUrl).length;
  const mandatoryDocs = documents.filter((d) => d.mandatory || d.requiresReadConfirmation);
  const ssoSystems = systems.filter((s) => s.active && s.ssoEnabled).length;
  const totalSystemClicks = systems.reduce((a, s) => a + s.clicks, 0);
  const pendingReservations = reservations.filter((r) => r.status === 'pendente').length;
  const directoryActive = employees.filter((e) => e.active).length;
  const probationCount = employees.filter((e) => e.active && e.probationEndsAt).length;
  const pendingAccounts = employees.filter((e) => e.active && e.accountStatus === 'pendente').length;
  const [selectedReading, setSelectedReading] = useState<string | null>(null);
  const unitNames = new Set(units.map(unit => unit.unit));
  const readers = employees.filter(employee =>
    employee.active && !employee.isInstitutional && (!hasUnitFilter || unitNames.has(employee.unit))
  );
  const pendingReadings = [
    ...publications.filter(post => post.status === 'publicado' && post.requiresReadConfirmation)
      .map(post => ({ ...post, id: `post-${post.id}`, label: 'Comunicado', urgent: post.priority === 'urgente' })),
    ...mandatoryDocs.map(document => ({ ...document, id: `doc-${document.id}`, label: 'Documento', urgent: false })),
  ].map(item => {
    const targetEmployeeIds = readers.filter(employee => isAudienceVisibleToUser(item.audience, employee)).map(employee => employee.id);
    const confirmedIds = new Set(item.confirmedByIds);
    const confirmed = targetEmployeeIds.filter(id => confirmedIds.has(id)).length;
    return { ...item, targetEmployeeIds, confirmed, missing: targetEmployeeIds.length - confirmed };
  }).filter(item => item.missing > 0).sort((a, b) => Number(b.urgent) - Number(a.urgent) || b.missing - a.missing);
  const selectedItem = pendingReadings.find(item => item.id === selectedReading);

  const attentionAlerts = [
    ...(pendingAccounts > 0 ? [{
      id: 'al-activation',
      level: 'Acesso',
      text: `${pendingAccounts} conta(s) aguardando ativação`,
      actionLabel: 'Abrir colaboradores',
      onAction: () => setAdminPage('colaboradores'),
    }] : []),
    ...(pendingTotal > 0
      ? [
          {
            id: 'al-approval',
            level: 'Atenção',
            text: `${pendingTotal} solicitação(ões) aguardando aprovação do Gestor do DP`,
            actionLabel: 'Revisar fila',
            onAction: () => {
              const el = document.getElementById('fila-aprovacao-dp');
              el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            },
          },
        ]
      : []),
    ...(networkStats.lowReadUnits.length > 0
      ? [
          {
            id: 'al-lowread',
            level: 'Prioridade',
            text: `${networkStats.lowReadUnits.length} unidade(s) com leitura obrigatória abaixo de 90% (${networkStats.pendingConfirms} pendências)`,
            actionLabel: 'Ver unidades',
            onAction: onViewUnits,
          },
        ]
      : []),
    ...(bannersMissingMobile > 0
      ? [
          {
            id: 'al-banner',
            level: 'Qualidade',
            text: `${bannersMissingMobile} banner(s) ativo(s) sem imagem dedicada para celular (61% dos acessos são mobile)`,
            actionLabel: 'Ajustar banners',
            onAction: () => setAdminPage('banners'),
          },
        ]
      : []),
    ...(pendingReservations > 0
      ? [
          {
            id: 'al-res',
            level: 'Agenda',
            text: `${pendingReservations} reserva(s) de sala aguardando confirmação`,
            actionLabel: 'Abrir agenda',
            onAction: () => setAdminPage('eventos'),
          },
        ]
      : []),
    ...(probationCount > 0
      ? [
          {
            id: 'al-prob',
            level: 'DP',
            text: `${probationCount} colaborador(es) em período de experiência ativo no diretório`,
            actionLabel: 'Ver pessoas',
            onAction: () => setAdminPage('colaboradores'),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="font-display text-base font-semibold text-slate-900">Leituras obrigatórias pendentes</h2>
          <p className="mt-1 text-sm text-slate-600">Comunicados e documentos com confirmações faltantes no público selecionado.</p>
        </div>
        {pendingReadings.length === 0 ? (
          <p className="p-5 text-sm text-slate-600">Nenhuma confirmação em aberto neste recorte.</p>
        ) : (
          <div className="max-h-96 overflow-auto">
            <table className="w-full min-w-[580px] text-left text-sm">
              <thead className="sticky top-0"><tr>
                <th scope="col" className="px-5 py-3">Item</th>
                <th scope="col" className="px-3 py-3 text-right">Público</th>
                <th scope="col" className="px-3 py-3 text-right">Confirmadas</th>
                <th scope="col" className="px-3 py-3 text-right">Pendentes</th>
                <th scope="col"><span className="sr-only">Detalhes</span></th>
              </tr></thead>
              <tbody className="divide-y divide-slate-100">
                {pendingReadings.map(item => (
                  <tr key={item.id}>
                    <th scope="row" className="px-5 py-2 font-medium text-slate-900">
                      {item.title}
                      <span className="block text-xs font-normal text-slate-600">{item.label}{item.urgent && ' · Urgente'}</span>
                    </th>
                    <td className="px-3 text-right tabular-nums">{item.targetEmployeeIds.length}</td>
                    <td className="px-3 text-right tabular-nums">{item.confirmed}</td>
                    <td className="px-3 text-right font-semibold tabular-nums text-amber-800">{item.missing}</td>
                    <td className="px-3 text-right">
                      <button type="button" onClick={() => setSelectedReading(item.id)} aria-label={`Ver confirmações de ${item.title}`} className="min-h-11 whitespace-nowrap rounded-lg px-3 font-medium text-blue-700 hover:bg-blue-50">
                        Ver lista
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {selectedItem && (
        <ReadConfirmationsModal
          open
          onClose={() => setSelectedReading(null)}
          title={selectedItem.title}
          subtitle={selectedItem.label}
          confirmedByIds={selectedItem.confirmedByIds}
          targetEmployeeIds={selectedItem.targetEmployeeIds}
        />
      )}
      <div className="grid gap-6 xl:grid-cols-2">
        {/* Operational Health Snapshot */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 min-w-0">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Resumo operacional do portal
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-3">
            Indicadores ativos em tempo real no CMS
          </p>
          <div className="divide-y divide-slate-100">
            {[
              { label: 'Publicações no ar', value: `${publishedCount} ativos`, sub: `${scheduledCount} agendadas`, icon: Newspaper, page: 'publicacoes' as const },
              { label: 'Documentos obrigatórios', value: `${mandatoryDocs.length} vigentes`, sub: `${networkStats.mandatoryDocsRate.toFixed(0)}% de leitura`, icon: FileText, page: 'documentos' as const },
              { label: 'Banners responsivos', value: `${activeBanners.length} ativos`, sub: bannersMissingMobile > 0 ? `${bannersMissingMobile} sem mobile` : 'Desktop + mobile', icon: ImageIcon, page: 'banners' as const },
              { label: 'Campanhas em andamento', value: `${activeCampaigns.length} ativas`, sub: `${totalCampaignParticipants.toLocaleString('pt-BR')} participações`, icon: Vote, page: 'campanhas' as const },
              { label: 'Sistemas com SSO', value: `${ssoSystems} ativos`, sub: `${totalSystemClicks.toLocaleString('pt-BR')} acessos acumulados`, icon: Layers, page: 'sistemas' as const },
              { label: 'Diretório cadastrado', value: `${directoryActive} ativos`, sub: `${probationCount} em experiência`, icon: Users, page: 'colaboradores' as const },
            ].map((row) => {
              const Icon = row.icon;
              const disabled = !isFullAdmin && row.page === 'sistemas';
              return (
                <button
                  key={row.label}
                  type="button"
                  disabled={disabled}
                  onClick={() => setAdminPage(row.page)}
                  className="w-full py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-left hover:bg-slate-50 -mx-2 px-2 rounded-lg transition-colors disabled:opacity-75 disabled:cursor-default"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className="h-4 w-4 text-slate-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-800 truncate">{row.label}</p>
                      <p className="text-[11px] text-slate-500 truncate">{row.sub}</p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums shrink-0">
                    {row.value}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Executive Attention Alerts */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 min-w-0 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Pontos de atenção
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Ações recomendadas para diretoria e DP
              </p>
            </div>
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
          </div>
          {attentionAlerts.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8">
              <CheckCircle2 className="h-7 w-7 text-emerald-600 mb-2" />
              <p className="text-sm font-medium text-slate-800">Tudo sob controle</p>
              <p className="text-xs text-slate-500 mt-1">
                Nenhum alerta operacional aberto neste recorte.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 flex-1">
              {attentionAlerts.map((item) => (
                <div key={item.id} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                  <p className="text-[11px] font-semibold text-amber-700">{item.level}</p>
                  <p className="text-xs text-slate-800 leading-relaxed">{item.text}</p>
                  <button
                    type="button"
                    onClick={item.onAction}
                    className="inline-flex items-center gap-1 text-xs font-medium hover:underline"
                    style={{ color: portalConfig.accentColor }}
                  >
                    <span>{item.actionLabel}</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Pending Approvals & Unit Ranking */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section
          id="fila-aprovacao-dp"
          className="xl:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden min-w-0"
        >
          <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Fila de aprovação do DP ({pendingTotal})
              </h2>
              <p className="text-xs text-slate-500">
                {isFullAdmin
                  ? 'Itens de alto impacto aguardando seu aval para ir ao ar.'
                  : 'Solicitações aguardando validação do Gestor do DP.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAdminPage('publicacoes')}
              className="text-xs font-medium inline-flex items-center gap-1 hover:underline"
              style={{ color: portalConfig.accentColor }}
            >
              <span>Ver publicações</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {pendingTotal === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Nenhuma solicitação pendente de revisão neste momento.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {approvalRequests.map((req) => {
                const author = getEmployeeById(req.requestedById);
                return (
                  <div key={req.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500 mb-0.5">
                        <span className="font-semibold text-amber-700">
                          {req.type === 'banner' ? 'Banner da capa' : 'Layout do portal'}
                        </span>
                        {' · '}Solicitado por {author?.name || 'DP'} · {req.createdAt}
                      </p>
                      <p className="text-sm font-semibold text-slate-900">{req.title}</p>
                      <p className="text-xs text-slate-500 mt-1">{req.summary}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {isFullAdmin ? (
                        <>
                          <button
                            type="button"
                            onClick={() => rejectRequest(req.id, 'Ajustes solicitados pelo Gestor DP.')}
                            className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                          >
                            Devolver
                          </button>
                          <button
                            type="button"
                            onClick={() => approveRequest(req.id)}
                            className="px-3.5 py-2 rounded-lg text-xs font-semibold text-white whitespace-nowrap"
                            style={{ backgroundColor: portalConfig.accentColor }}
                          >
                            Aprovar e aplicar
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => rejectRequest(req.id)}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap"
                        >
                          Cancelar envio
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {pendingPubs.map((pub) => {
                const author = getEmployeeById(pub.authorId);
                return (
                  <div key={pub.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500 mb-0.5">
                        <span className="font-semibold text-amber-700">Comunicado</span>
                        {' · '}{pub.category} · Enviado por {author?.name}
                      </p>
                      <p className="text-sm font-semibold text-slate-900">{pub.title}</p>
                      <p className="text-xs text-slate-500 mt-1">
                        Público: {pub.audience.scope === 'all' ? 'Toda a empresa' : pub.audience.units.join(', ')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {isFullAdmin ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              savePublication({ ...pub, status: 'rascunho' });
                              pushToast('Comunicado devolvido', 'Retornado para rascunho para ajustes.', 'warning');
                            }}
                            className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                          >
                            Devolver
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              savePublication({
                                ...pub,
                                status: 'publicado',
                                publishedAt: '2026-12-22',
                              })
                            }
                            className="px-3.5 py-2 rounded-lg text-xs font-semibold text-white whitespace-nowrap"
                            style={{ backgroundColor: portalConfig.accentColor }}
                          >
                            Aprovar e publicar
                          </button>
                        </>
                      ) : (
                        <span className="text-xs font-medium text-amber-700 whitespace-nowrap">
                          Aguardando Gestor DP
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="xl:col-span-6 bg-white border border-slate-200 rounded-xl p-5 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Trilha de atividades e governança
              </h2>
              <p className="text-xs text-slate-500">Últimas movimentações registradas no JRCA Hub</p>
            </div>
          </div>
          <div className="divide-y divide-slate-100">
            {auditLogs.slice(0, 6).map((act) => (
              <div key={act.id} className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-start justify-between gap-1.5">
                <div className="min-w-0">
                  <p className="text-xs text-slate-800 leading-relaxed">{act.summary}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {act.actorName} · {act.targetLabel}
                  </p>
                </div>
                <span className="text-[11px] text-slate-400 font-mono tabular-nums whitespace-nowrap shrink-0">
                  {act.timestamp}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
