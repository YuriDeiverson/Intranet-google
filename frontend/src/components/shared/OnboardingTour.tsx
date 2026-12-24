import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  FileText,
  Home,
  Megaphone,
  Share2,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { useIntranet } from '../../context/IntranetContext';
import { PortalPage } from '../../types/intranet';

interface TourStep {
  title: string;
  description: string;
  checklistLabel: string;
  targetPage: PortalPage;
  targetSelector: string;
  icon: React.ComponentType<{ className?: string }>;
}

const TOUR_STEPS: TourStep[] = [
  {
    title: 'Início',
    description:
      'Sua home: comunicados urgentes, aniversariantes de hoje e quem chegou na empresa.',
    checklistLabel: 'Conhecer a página inicial',
    targetPage: 'inicio',
    targetSelector: '[data-tour-target="inicio"]',
    icon: Home,
  },
  {
    title: 'Mural de Comunicação',
    description:
      'Avisos oficiais do DP e da Diretoria. Se pedir confirmação de leitura, clique para registrar sua ciência.',
    checklistLabel: 'Verificar avisos e confirmar leitura',
    targetPage: 'mural',
    targetSelector: '[data-tour-target="mural"]',
    icon: Megaphone,
  },
  {
    title: 'Rede Social',
    description:
      'Poste conquistas, reaja com emojis, marque colegas com @nome e participe dos concursos com hashtag.',
    checklistLabel: 'Explorar a Rede Social',
    targetPage: 'social',
    targetSelector: '[data-tour-target="social"]',
    icon: Share2,
  },
  {
    title: 'Documentos',
    description:
      'Manuais, políticas e arquivos enviados só para você (contratos, termos). Baixe quando precisar.',
    checklistLabel: 'Conferir documentos pendentes',
    targetPage: 'documentos',
    targetSelector: '[data-tour-target="documentos"]',
    icon: FileText,
  },
  {
    title: 'Agenda',
    description:
      'Feriados, eventos das lojas e reserva de salas de reunião.',
    checklistLabel: 'Consultar calendário da unidade',
    targetPage: 'agenda',
    targetSelector: '[data-tour-target="agenda"]',
    icon: Calendar,
  },
  {
    title: 'Seu perfil',
    description:
      'Adicione sua foto e, se quiser, hobbies e contato de emergência. Clique no seu nome aqui em cima.',
    checklistLabel: 'Atualizar foto e dados do perfil',
    targetPage: 'perfil',
    targetSelector: '[data-tour-target="perfil"]',
    icon: UserCheck,
  },
];

const BALLOON_W = 280;
const BALLOON_H = 170;
const CONTROL_H = 64;

interface Rect {
  top: number;
  left: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export const OnboardingTour: React.FC = () => {
  const {
    onboardingTourOpen,
    closeOnboardingTour,
    setPortalPage,
    openEmployeeProfile,
    currentUser,
    portalConfig,
  } = useIntranet();

  const [stepIdx, setStepIdx] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [targetRect, setTargetRect] = useState<Rect | null>(null);
  const balloonRef = useRef<HTMLDivElement>(null);
  const tourRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!onboardingTourOpen) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const buttons = () => Array.from(tourRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') || []);
    buttons()[0]?.focus();
    const onKey = (event: KeyboardEvent) => {
      const dialogs = document.querySelectorAll('[aria-modal="true"]');
      if (dialogs[dialogs.length - 1] !== tourRef.current) return;
      if (event.key === 'Escape') { event.preventDefault(); closeOnboardingTour(); }
      if (event.key === 'Tab') {
        const items = buttons();
        if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items[items.length - 1]?.focus(); }
        else if (!event.shiftKey && document.activeElement === items[items.length - 1]) { event.preventDefault(); items[0]?.focus(); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); if (previousFocus?.isConnected) previousFocus.focus(); };
  }, [onboardingTourOpen, closeOnboardingTour]);

  useEffect(() => {
    if (onboardingTourOpen) {
      setStepIdx(0);
      setCompletedSteps([]);
    }
  }, [onboardingTourOpen]);

  const step = TOUR_STEPS[stepIdx];

  // Mede o elemento alvo e posiciona o balão ao lado dele
  const measure = () => {
    if (!onboardingTourOpen || !step) return;
    const el = document.querySelector(step.targetSelector);
    if (!el) {
      setTargetRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) {
      setTargetRect(null);
      return;
    }
    setTargetRect({
      top: r.top,
      left: r.left,
      right: r.right,
      bottom: r.bottom,
      width: r.width,
      height: r.height,
    });
  };

  useLayoutEffect(() => {
    if (!onboardingTourOpen) return;
    // Aguarda a navegação de página renderizar antes de medir
    const t = setTimeout(measure, 60);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      clearTimeout(t);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onboardingTourOpen, stepIdx]);

  if (!onboardingTourOpen || !step) return null;

  const Icon = step.icon;
  const isFirst = stepIdx === 0;
  const isLast = stepIdx === TOUR_STEPS.length - 1;

  const navigateToStep = (idx: number) => {
    const target = TOUR_STEPS[idx].targetPage;
    if (target === 'perfil') {
      openEmployeeProfile(currentUser.id);
    } else {
      setPortalPage(target);
    }
  };

  const handleNext = () => {
    setCompletedSteps((prev) => (prev.includes(stepIdx) ? prev : [...prev, stepIdx]));
    if (isLast) {
      closeOnboardingTour();
      openEmployeeProfile(currentUser.id);
      return;
    }
    const nextIdx = stepIdx + 1;
    setStepIdx(nextIdx);
    navigateToStep(nextIdx);
  };

  const handlePrev = () => {
    if (isFirst) return;
    const prevIdx = stepIdx - 1;
    setStepIdx(prevIdx);
    navigateToStep(prevIdx);
  };

  // Posicionamento do balão: ao lado do alvo (sidebar → direita; header → abaixo)
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let balloonStyle: React.CSSProperties;
  let arrowStyle: React.CSSProperties | null = null;
  let arrowSide: 'left' | 'top' | null = null;

  if (targetRect) {
    const placeRight = targetRect.left < vw / 2;
    const targetCenterY = targetRect.top + targetRect.height / 2;
    const targetCenterX = targetRect.left + targetRect.width / 2;
    let top: number;
    let left: number;
    if (placeRight) {
      left = Math.min(targetRect.right + 14, vw - BALLOON_W - 12);
      top = targetRect.top + targetRect.height / 2 - BALLOON_H / 2;
      top = Math.max(12, Math.min(top, vh - BALLOON_H - CONTROL_H - 12));
      arrowSide = 'left';
      // Seta alinhada ao centro vertical do elemento alvo
      arrowStyle = {
        top: Math.max(14, Math.min(targetCenterY - top - 7, BALLOON_H - 14)),
        left: -7,
      };
    } else {
      left = Math.max(12, Math.min(targetRect.left, vw - BALLOON_W - 12));
      top = targetRect.bottom + 12;
      if (top + BALLOON_H > vh - CONTROL_H - 12) {
        top = Math.max(12, targetRect.top - BALLOON_H - 12);
        arrowSide = 'top';
        arrowStyle = {
          top: -7,
          left: Math.max(14, Math.min(targetCenterX - left - 7, BALLOON_W - 14)),
        };
      } else {
        arrowSide = 'top';
        arrowStyle = {
          top: -7,
          left: Math.max(14, Math.min(targetCenterX - left - 7, BALLOON_W - 14)),
        };
      }
    }
    balloonStyle = { top, left, width: BALLOON_W };
  } else {
    // Fallback: acima dos controles, canto inferior direito
    balloonStyle = {
      bottom: CONTROL_H + 16,
      right: 20,
      width: BALLOON_W,
    };
  }

  // Padding do recorte de spotlight ao redor do elemento alvo
  const HOLE_PAD = 8;
  const hole = targetRect
    ? {
        top: Math.max(0, targetRect.top - HOLE_PAD),
        left: Math.max(0, targetRect.left - HOLE_PAD),
        right: Math.min(window.innerWidth, targetRect.right + HOLE_PAD),
        bottom: Math.min(window.innerHeight, targetRect.bottom + HOLE_PAD),
      }
    : null;

  return (
    <div ref={tourRef} className="fixed inset-0 z-40 pointer-events-none" role="dialog" aria-modal="true" aria-label="Tour guiado do portal">
      {/* Véu escurecido com recorte no elemento do tour */}
      {hole ? (
        <>
          <div className="absolute bg-slate-950/60" style={{ top: 0, left: 0, right: 0, height: hole.top }} />
          <div className="absolute bg-slate-950/60" style={{ top: hole.bottom, left: 0, right: 0, bottom: 0 }} />
          <div className="absolute bg-slate-950/60" style={{ top: hole.top, left: 0, width: hole.left, height: hole.bottom - hole.top }} />
          <div className="absolute bg-slate-950/60" style={{ top: hole.top, left: hole.right, right: 0, height: hole.bottom - hole.top }} />
          {/* Borda de destaque ao redor do elemento */}
          <div
            className="absolute rounded-lg ring-2 ring-blue-400/80 shadow-[0_0_0_4px_rgba(59,130,246,0.15)]"
            style={{
              top: hole.top,
              left: hole.left,
              width: hole.right - hole.left,
              height: hole.bottom - hole.top,
            }}
          />
        </>
      ) : (
        <div className="absolute inset-0 bg-slate-950/50" />
      )}

      {/* Bloqueador: impede cliques na tela durante o tour (balão e controles ficam acima) */}
      <div className="absolute inset-0 pointer-events-auto" />

      {/* Balão ancorado no elemento do tour */}
      <div
        ref={balloonRef}
        className="absolute bg-white rounded-xl border border-slate-200 shadow-2xl p-3.5 pointer-events-auto animate-pop-in"
        style={balloonStyle}
        role="group"
        aria-label={`Tour: ${step.title}`}
      >
        {/* Setinha apontando para o alvo (alinhada ao centro do elemento) */}
        {arrowStyle && arrowSide === 'left' && (
          <span
            className="absolute w-3.5 h-3.5 bg-white border-l border-b border-slate-200"
            style={{ ...arrowStyle, transform: 'translateY(-50%) rotate(45deg)' }}
          />
        )}
        {arrowStyle && arrowSide === 'top' && (
          <span
            className="absolute w-3.5 h-3.5 bg-white border-l border-t border-slate-200"
            style={{ ...arrowStyle, transform: 'translateX(-50%) rotate(45deg)' }}
          />
        )}

        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className="h-7 w-7 rounded-lg text-white flex items-center justify-center shrink-0"
              style={{ backgroundColor: portalConfig.accentColor }}
            >
              <Icon className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold text-slate-500 tabular-nums">
                Passo {stepIdx + 1} de {TOUR_STEPS.length}
              </p>
              <h2 className="font-display text-[13px] font-bold text-slate-950 leading-tight truncate">
                {step.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={closeOnboardingTour}
            aria-label="Fechar tour"
            className="p-1 rounded-md text-slate-400 hover:text-slate-900 hover:bg-slate-100 shrink-0 pointer-events-auto"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <p className="text-[11px] text-slate-600 leading-relaxed mt-2">{step.description}</p>

        {/* Checklist compacto */}
        <div className="mt-2.5 rounded-lg bg-slate-50 border border-slate-200 px-2 py-1.5">
          <div className="flex items-center justify-between mb-1">
            <p className="inline-flex items-center gap-1 text-[9px] font-semibold uppercase tracking-wide text-slate-500">
              <Sparkles className="h-2.5 w-2.5" />
              <span>Primeiros passos</span>
            </p>
            <span className="text-[9px] font-mono font-semibold text-slate-500 tabular-nums">
              {Math.min(completedSteps.length + 1, TOUR_STEPS.length)}/{TOUR_STEPS.length}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-0.5">
            {TOUR_STEPS.map((s, idx) => {
              const done = completedSteps.includes(idx) || idx < stepIdx;
              const active = idx === stepIdx;
              return (
                <button
                  key={s.targetPage}
                  type="button"
                  onClick={() => {
                    setStepIdx(idx);
                    navigateToStep(idx);
                  }}
                  className={`flex items-center gap-1 px-1.5 py-1 rounded-md text-left text-[9px] transition-colors pointer-events-auto ${
                    active
                      ? 'bg-white border border-slate-300 font-semibold text-slate-950 shadow-xs'
                      : done
                      ? 'text-emerald-700 font-medium hover:bg-white/60'
                      : 'text-slate-500 hover:bg-white/60'
                  }`}
                >
                  <CheckCircle2
                    className={`h-2.5 w-2.5 shrink-0 ${
                      done ? 'text-emerald-600' : active ? 'text-blue-600' : 'text-slate-300'
                    }`}
                  />
                  <span className="truncate">{s.checklistLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Pontinhos de progresso */}
        <div className="flex items-center gap-1 mt-2.5">
          {TOUR_STEPS.map((_, idx) => (
            <span
              key={idx}
              className="h-1 rounded-full transition-all"
              style={{
                width: idx === stepIdx ? 16 : 6,
                backgroundColor:
                  idx <= stepIdx ? portalConfig.accentColor : '#e2e8f0',
              }}
            />
          ))}
        </div>
      </div>

      {/* Controles fixos no canto inferior direito */}
      <div className="absolute bottom-5 right-5 flex items-center gap-2 pointer-events-auto">
        <button
          type="button"
          onClick={closeOnboardingTour}
          className="px-3 py-2 rounded-lg bg-white/95 backdrop-blur border border-slate-200 text-[11px] font-medium text-slate-500 hover:text-slate-900 shadow-lg"
        >
          Pular tour
        </button>
        {!isFirst && (
          <button
            type="button"
            onClick={handlePrev}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-white/95 backdrop-blur border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 shadow-lg"
          >
            <ArrowLeft className="h-3 w-3" />
            <span>Voltar</span>
          </button>
        )}
        <button
          type="button"
          onClick={handleNext}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-[11px] font-semibold text-white shadow-lg hover:opacity-90 transition-opacity"
          style={{ backgroundColor: portalConfig.accentColor }}
        >
          <span>{isLast ? 'Concluir' : 'Próximo'}</span>
          <ArrowRight className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
};
