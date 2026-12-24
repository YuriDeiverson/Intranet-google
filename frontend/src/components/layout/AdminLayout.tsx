import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Calendar,
  ExternalLink,
  FileText,
  Grid2x2,
  Image as ImageIcon,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  Presentation,
  Printer,
  Newspaper,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
  Users,
  Vote,
  X,
} from 'lucide-react';
import { useIntranet } from '../../context/IntranetContext';
import { AdminPage } from '../../types/intranet';
import { BrandMark } from '../shared/BrandMark';
import { Avatar } from '../shared/Avatar';
import { CommandPaletteButton } from '../shared/CommandPalette';

interface AdminLayoutProps {
  children: React.ReactNode;
}

const ADMIN_NAV: { id: AdminPage; label: string; group: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', group: 'Visão geral', icon: LayoutDashboard },
  { id: 'relatorios', label: 'Relatórios e métricas', group: 'Visão geral', icon: BarChart3 },
  { id: 'publicacoes', label: 'Publicações', group: 'Conteúdo e portal', icon: Newspaper },
  { id: 'personalizacao', label: 'Personalização do portal', group: 'Conteúdo e portal', icon: LayoutTemplate },
  { id: 'banners', label: 'Banners', group: 'Conteúdo e portal', icon: ImageIcon },
  { id: 'documentos', label: 'Documentos', group: 'Conteúdo e portal', icon: FileText },
  { id: 'eventos', label: 'Agenda e feriados', group: 'Engajamento', icon: Calendar },
  { id: 'campanhas', label: 'Campanhas e enquetes', group: 'Engajamento', icon: Vote },
  { id: 'colaboradores', label: 'Colaboradores', group: 'Estrutura', icon: Users },
  { id: 'sistemas', label: 'Sistemas e atalhos', group: 'Estrutura', icon: Grid2x2 },
  { id: 'auditoria', label: 'Auditoria', group: 'Estrutura', icon: ShieldCheck },
  { id: 'configuracoes', label: 'Configurações gerais', group: 'Estrutura', icon: Settings },
];

export const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => {
  const {
    adminPage,
    setAdminPage,
    setWorkspace,
    currentUser,
    isFullAdmin,
    portalConfig,
    publications,
    approvalRequests,
    logout,
  } = useIntranet();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [presenting, setPresenting] = useState(false);
  const canPresent = adminPage === 'dashboard' || adminPage === 'relatorios';
  const presentationActive = presenting && canPresent;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.querySelector('[aria-modal="true"]')) setPresenting(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => { if (!canPresent) setPresenting(false); }, [canPresent]);
  const [profileOpen, setProfileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('jrca_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('jrca_sidebar_collapsed', String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const visibleNav = isFullAdmin
    ? ADMIN_NAV
    : ADMIN_NAV.filter((item) => item.id !== 'configuracoes' && item.id !== 'sistemas');

  const pendingApprovalsTotal =
    publications.filter((p) => p.status === 'aguardando_aprovacao').length +
    approvalRequests.length;

  const currentItem = visibleNav.find((i) => i.id === adminPage) || visibleNav[0];
  const groups = Array.from(new Set(visibleNav.map((n) => n.group)));

  const navigate = (page: AdminPage) => {
    setAdminPage(page);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderSidebarContent = (collapsed: boolean) => (
    <div className="flex flex-col h-full jrca-sidebar-surface text-slate-300">
      <div
        className={`h-16 flex items-center border-b border-white/10 shrink-0 ${
          collapsed ? 'justify-center px-2' : 'justify-between px-5'
        }`}
      >
        <button
          type="button"
          onClick={() => (collapsed ? toggleSidebar() : navigate('dashboard'))}
          title={collapsed ? 'Expandir menu' : portalConfig.companyName}
          aria-label={collapsed ? 'Expandir menu' : portalConfig.companyName}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg"
        >
          <BrandMark dark compact={collapsed} />
        </button>
        {!collapsed && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Fechar menu administrativo"
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav
        className={`flex-1 overflow-y-auto scrollbar-dark px-3 py-4 ${
          collapsed ? 'space-y-3' : 'space-y-5'
        }`}
      >
        {groups.map((group, groupIndex) => (
          <div
            key={group}
            className={collapsed && groupIndex > 0 ? 'pt-3 border-t border-slate-800' : undefined}
          >
            {!collapsed && (
              <p className="px-3 mb-1.5 text-[11px] font-medium text-slate-500">{group}</p>
            )}
            <div className="space-y-0.5">
              {visibleNav.filter((n) => n.group === group).map((item) => {
                const Icon = item.icon;
                const active = adminPage === item.id;
                const showBadge = item.id === 'dashboard' && pendingApprovalsTotal > 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    title={collapsed ? item.label : undefined}
                    aria-label={collapsed ? item.label : undefined}
                    className={`group relative w-full flex items-center rounded-lg text-sm font-medium transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                      collapsed ? 'justify-center px-0 py-2.5' : 'gap-2.5 px-3 py-2'
                    } ${
                      active
                        ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-sm'
                        : 'text-slate-400 hover:bg-slate-800/80 hover:text-white hover:translate-x-[2px]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-110" />
                    {!collapsed && <span className="truncate flex-1 text-left">{item.label}</span>}
                    {showBadge && (
                      <span
                        className={`rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums shrink-0 ${
                          collapsed
                            ? 'absolute top-1 right-1.5 h-4 min-w-4 px-1'
                            : 'h-4.5 min-w-4.5 px-1.5'
                        }`}
                      >
                        {pendingApprovalsTotal}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-slate-800 shrink-0">
        <button
          type="button"
          onClick={() => setWorkspace('portal')}
          title={collapsed ? 'Voltar ao Portal' : undefined}
          aria-label={collapsed ? 'Voltar ao Portal' : undefined}
          className={`group w-full flex items-center justify-center rounded-lg text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 hover:text-white border border-white/10 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
            collapsed ? 'px-0 py-2.5' : 'gap-2 px-3 py-2'
          }`}
        >
          <ArrowLeft className="h-3.5 w-3.5 shrink-0 transition-transform duration-150 group-hover:-translate-x-0.5" />
          {!collapsed && <span>Voltar ao Portal</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div data-presentation={presentationActive} className="jrca-admin-shell min-h-screen w-full max-w-full overflow-x-clip jrca-app-canvas flex">
      {presentationActive && <div className="jrca-presentation-controls fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg">
        <button type="button" onClick={() => window.print()} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm text-slate-700 hover:bg-slate-100"><Printer className="h-4 w-4" />Imprimir</button>
        <button type="button" onClick={() => setPresenting(false)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-slate-900 px-3 text-sm text-white"><X className="h-4 w-4" />Sair da apresentação</button>
      </div>}
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block lg:fixed lg:inset-y-0 z-30 border-r border-slate-800 transition-[width] duration-200 ease-out ${
          sidebarCollapsed ? 'lg:w-[72px]' : 'lg:w-64'
        }`}
      >
        {renderSidebarContent(sidebarCollapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] h-full shadow-2xl">
            {renderSidebarContent(false)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div
        className={`jrca-admin-content flex-1 flex flex-col min-w-0 transition-[padding] duration-200 ease-out ${
          sidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-64'
        }`}
      >
        <header className="sticky top-0 z-20 bg-white border-b border-slate-200">
          <div className="h-16 px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir menu administrativo"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={sidebarCollapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'}
              title={sidebarCollapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'}
              className="hidden lg:inline-flex p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors shrink-0"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-5 w-5" />
              ) : (
                <PanelLeftClose className="h-5 w-5" />
              )}
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 whitespace-nowrap hidden sm:inline">Administração</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 truncate">{currentItem.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {canPresent && <button type="button" onClick={() => { setPresenting(true); setMobileOpen(false); setProfileOpen(false); window.scrollTo({ top: 0 }); }} aria-label="Modo apresentação" title="Modo apresentação" className="min-h-11 min-w-11 flex items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"><Presentation className="h-4 w-4" /></button>}
            <CommandPaletteButton />
            <button
              type="button"
              onClick={() => setWorkspace('portal')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Ver {portalConfig.portalName}</span>
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className="flex items-center gap-2 rounded-lg p-1 pr-2 hover:bg-slate-100 transition-colors"
                aria-label="Abrir menu do usuário"
              >
                <Avatar employee={currentUser} size="sm" />
                <div className="hidden md:block leading-tight text-left">
                  <p className="text-xs font-semibold text-slate-900 whitespace-nowrap">{currentUser.name}</p>
                  <p className="text-[11px] text-slate-500 whitespace-nowrap">
                    {isFullAdmin ? 'Gestor DP · Admin geral' : 'Analista DP · Operacional'}
                  </p>
                </div>
              </button>
              {profileOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setProfileOpen(false)}
                  />
                  <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl border border-slate-200 shadow-xl z-40 overflow-hidden">
                    <div className="px-3.5 py-2.5 border-b border-slate-100">
                      <p className="text-xs font-semibold text-slate-900 truncate">{currentUser.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">{currentUser.unit}</p>
                    </div>
                    <div className="p-1.5 space-y-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false);
                          setWorkspace('portal');
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        Voltar ao portal
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false);
                          logout();
                        }}
                        className="group w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-700 hover:bg-red-50 hover:text-red-700 transition-colors"
                      >
                        <LogOut className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                        <span>Sair da conta</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
        </header>

        <main
          key={adminPage}
          className="flex-1 w-full min-w-0 px-3.5 sm:px-5 lg:px-7 py-5 sm:py-6 pb-12 animate-page-in"
        >
          {children}
        </main>
      </div>
    </div>
  );
};
