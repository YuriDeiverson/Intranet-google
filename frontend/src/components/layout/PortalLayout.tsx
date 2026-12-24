import React, { useState, useRef, useEffect } from 'react';
import {
  Bell,
  Briefcase,
  Calendar,
  ChevronDown,
  Compass,
  FileText,
  Grid2x2,
  Home,
  LogOut,
  Megaphone,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings2,
  Share2,
  Users,
  Vote,
  X,
} from 'lucide-react';
import { useIntranet } from '../../context/IntranetContext';
import { PortalPage, UserRole } from '../../types/intranet';
import { BrandMark } from '../shared/BrandMark';
import { Avatar } from '../shared/Avatar';
import { OnboardingTour } from '../shared/OnboardingTour';

interface PortalLayoutProps {
  children: React.ReactNode;
}

export const PortalLayout: React.FC<PortalLayoutProps> = ({ children }) => {
  const {
    portalPage,
    setPortalPage,
    setWorkspace,
    currentUser,
    currentUserRole,
    switchUserRole,
    canAccessAdmin,
    canAccessManagerArea,
    notifications,
    markAllNotificationsRead,
    markNotificationRead,
    conversations,
    openChatWithEmployee,
    employees,
    publications,
    documents,
    systems,
    openEmployeeProfile,
    getEmployeeById,
    portalConfig,
    openOnboardingTour,
    logout,
    unitThemeEnabled,
    setUnitThemeEnabled,
  } = useIntranet();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('jrca_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [openPopover, setOpenPopover] = useState<'none' | 'notifications' | 'messages' | 'profile'>('none');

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

  const popoverRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setOpenPopover('none');
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadNotifications = notifications.filter((n) => !n.read).length;
  const notificationGroup = (time: string) => /ontem/i.test(time) ? 'Ontem' : /^(há|hoje)/i.test(time) ? 'Hoje' : 'Anteriores';
  const notificationGroups = ['Hoje', 'Ontem', 'Anteriores'].map((label) => ({ label, items: notifications.filter((notification) => notificationGroup(notification.time) === label) })).filter((group) => group.items.length);
  const visibleConversations = conversations.filter((c) => c.participantId !== currentUser.id);
  const unreadMessages = visibleConversations.reduce((acc, c) => acc + c.unreadCount, 0);

  const navItems: { id: PortalPage; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'inicio', label: 'Início', icon: Home },
    { id: 'mural', label: 'Mural de Comunicação', icon: Megaphone },
    { id: 'social', label: 'Rede Social', icon: Share2 },
    { id: 'mensagens', label: 'Mensagens', icon: MessageSquare },
    { id: 'documentos', label: 'Documentos', icon: FileText },
    { id: 'agenda', label: 'Agenda', icon: Calendar },
    { id: 'colaboradores', label: 'Colaboradores', icon: Users },
    { id: 'campanhas', label: 'Campanhas e Enquetes', icon: Vote },
    { id: 'sistemas', label: 'Central de Sistemas', icon: Grid2x2 },
  ];

  if (canAccessManagerArea) {
    navItems.push({ id: 'gestor', label: 'Área do Gestor', icon: Briefcase });
  }

  const trimmed = searchQuery.trim().toLowerCase();
  const searchPeople = trimmed
    ? employees.filter(
        (e) =>
          e.name.toLowerCase().includes(trimmed) ||
          e.role.toLowerCase().includes(trimmed) ||
          e.unit.toLowerCase().includes(trimmed)
      ).slice(0, 3)
    : [];
  const searchPosts = trimmed
    ? publications.filter(
        (p) =>
          p.status === 'publicado' &&
          (p.title.toLowerCase().includes(trimmed) || p.content.toLowerCase().includes(trimmed))
      ).slice(0, 3)
    : [];
  const searchDocs = trimmed
    ? documents.filter((d) => d.title.toLowerCase().includes(trimmed)).slice(0, 3)
    : [];
  const searchSystems = trimmed
    ? systems.filter((s) => s.active && s.name.toLowerCase().includes(trimmed)).slice(0, 2)
    : [];
  const hasSearchResults =
    searchPeople.length + searchPosts.length + searchDocs.length + searchSystems.length > 0;

  const navigate = (page: PortalPage) => {
    setPortalPage(page);
    setMobileMenuOpen(false);
    setOpenPopover('none');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const roleLabels: Record<UserRole, string> = {
    colaborador: 'Colaborador',
    gestor: 'Gestor de setor',
    analista_dp: 'Analista DP',
    administrador: 'Gestor DP (Admin)',
  };

  const allRoles: UserRole[] = ['colaborador', 'gestor', 'analista_dp', 'administrador'];

  const mobileTabs: { id: PortalPage; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'inicio', label: 'Início', icon: Home },
    { id: 'mural', label: 'Mural', icon: Megaphone },
    { id: 'social', label: 'Social', icon: Share2 },
    { id: 'documentos', label: 'Docs', icon: FileText },
    { id: 'sistemas', label: 'Sistemas', icon: Grid2x2 },
  ];

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip jrca-app-canvas flex">
      {/* Desktop Sidebar — Obsidian/Navy JRCA */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 jrca-sidebar-surface text-slate-300 border-r border-slate-800/90 z-30 transition-[width] duration-200 ease-out ${
          sidebarCollapsed ? 'lg:w-[72px]' : 'lg:w-64'
        }`}
      >
        <div
          className={`h-16 flex items-center border-b border-white/10 shrink-0 ${
            sidebarCollapsed ? 'justify-center px-2' : 'px-5'
          }`}
        >
          <button
            type="button"
            onClick={() => (sidebarCollapsed ? toggleSidebar() : navigate('inicio'))}
            title={sidebarCollapsed ? 'Expandir menu' : portalConfig.companyName}
            aria-label={sidebarCollapsed ? 'Expandir menu' : `Ir para o início — ${portalConfig.companyName}`}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg"
          >
            <BrandMark dark compact={sidebarCollapsed} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto scrollbar-dark px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = portalPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-tour-target={item.id}
                onClick={() => navigate(item.id)}
                title={sidebarCollapsed ? item.label : undefined}
                aria-label={sidebarCollapsed ? item.label : undefined}
                className={`group relative w-full flex items-center rounded-lg text-sm font-medium transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  sidebarCollapsed ? 'justify-center px-0 py-2.5' : 'gap-3 px-3 py-2.5'
                } ${
                  active
                    ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white font-semibold shadow-md ring-1 ring-blue-400/30'
                    : 'text-slate-300/90 hover:bg-white/10 hover:text-white hover:translate-x-[2px]'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-110 ${active ? 'text-white' : 'text-blue-300/75 group-hover:text-white'}`} />
                {!sidebarCollapsed && (
                  <span className="truncate flex-1 text-left">{item.label}</span>
                )}
                {item.id === 'mensagens' && unreadMessages > 0 && (
                  <span
                    className={`rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums shrink-0 ${
                      sidebarCollapsed
                        ? 'absolute top-1 right-1.5 h-4 min-w-4 px-1'
                        : 'h-5 min-w-5 px-1.5'
                    }`}
                  >
                    {unreadMessages}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {canAccessAdmin && (
          <div className="p-3 border-t border-white/10 shrink-0">
            <button
              type="button"
              onClick={() => setWorkspace('admin')}
              title={sidebarCollapsed ? 'Painel Administrativo' : undefined}
              aria-label={sidebarCollapsed ? 'Painel Administrativo' : undefined}
              className={`group w-full flex items-center justify-center rounded-lg text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 hover:text-white border border-white/10 transition-all duration-150 whitespace-nowrap shrink-0 shadow-sm cursor-pointer ${
                sidebarCollapsed ? 'px-0 py-2.5' : 'gap-2 px-3 py-2.5'
              }`}
            >
              <Settings2 className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:rotate-45" />
              {!sidebarCollapsed && <span>Painel Administrativo</span>}
            </button>
          </div>
        )}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/45"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] jrca-sidebar-surface text-slate-300 h-full flex flex-col border-r border-slate-800 shadow-2xl">
            <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
              <BrandMark dark />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fechar menu"
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto scrollbar-dark px-3 py-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = portalPage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-tour-target={item.id}
                    onClick={() => navigate(item.id)}
                    className={`group w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-all duration-150 cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white font-semibold'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-110" />
                    <span className="truncate flex-1 text-left">{item.label}</span>
                    {item.id === 'mensagens' && unreadMessages > 0 && (
                      <span className="h-5 min-w-5 px-1.5 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums shrink-0">
                        {unreadMessages}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
            {canAccessAdmin && (
              <div className="p-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setWorkspace('admin');
                  }}
                  className="group w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 hover:text-white border border-white/10 transition-all duration-150 cursor-pointer"
                >
                  <Settings2 className="h-4 w-4 transition-transform duration-200 group-hover:rotate-45" />
                  <span>Painel Administrativo</span>
                </button>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-[padding] duration-200 ease-out ${
          sidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-64'
        }`}
      >
        {/* Topbar */}
        <header className="sticky top-0 z-20 bg-white border-b border-slate-200">
          <div className="h-16 px-3 sm:px-4 lg:px-6 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menu"
              className="lg:hidden p-2 -ml-1.5 rounded-lg text-slate-600 hover:bg-slate-100 shrink-0"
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

            <div className="lg:hidden shrink-0">
              <button
                type="button"
                onClick={() => navigate('inicio')}
                aria-label={`Ir para o início — ${portalConfig.companyName}`}
                className="flex items-center"
              >
                <BrandMark compact />
              </button>
            </div>

            {/* Global Search (desktop / tablet) */}
            <div ref={searchRef} className="relative hidden sm:block flex-1 max-w-md min-w-0">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar comunicados, pessoas, documentos ou sistemas..."
                className="w-full h-9 pl-9 pr-3 text-sm bg-[#edf2f9] border border-slate-200 focus:border-blue-600 focus:bg-white rounded-lg text-slate-900 placeholder:text-slate-500 focus:outline-none transition-colors"
              />
              {searchFocused && trimmed && (
                <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-xl border border-slate-200 shadow-lg overflow-hidden z-40">
                  {!hasSearchResults ? (
                    <div className="p-4 text-sm text-slate-500 text-center">
                      Nenhum resultado para "{searchQuery}".
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
                      {searchPeople.length > 0 && (
                        <div className="p-2">
                          <p className="px-2 py-1 text-[11px] font-semibold text-slate-500">Colaboradores</p>
                          {searchPeople.map((emp) => (
                            <button
                              key={emp.id}
                              type="button"
                              onClick={() => {
                                openEmployeeProfile(emp.id);
                                setSearchFocused(false);
                                setSearchQuery('');
                              }}
                              className="w-full flex items-center gap-2.5 px-2 py-2 rounded-lg hover:bg-slate-50 text-left"
                            >
                              <Avatar employee={emp} size="sm" />
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-slate-900 truncate">{emp.name}</p>
                                <p className="text-xs text-slate-500 truncate">
                                  {emp.role} · {emp.unit}
                                </p>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                      {searchPosts.length > 0 && (
                        <div className="p-2">
                          <p className="px-2 py-1 text-[11px] font-semibold text-slate-500">Comunicados e feed</p>
                          {searchPosts.map((post) => (
                            <button
                              key={post.id}
                              type="button"
                              onClick={() => {
                                navigate(post.kind === 'mural' ? 'mural' : 'social');
                                setSearchFocused(false);
                                setSearchQuery('');
                              }}
                              className="w-full px-2 py-2 rounded-lg hover:bg-slate-50 text-left"
                            >
                              <p className="text-sm font-medium text-slate-900 truncate">{post.title}</p>
                              <p className="text-xs text-slate-500 truncate">{post.category}</p>
                            </button>
                          ))}
                        </div>
                      )}
                      {searchDocs.length > 0 && (
                        <div className="p-2">
                          <p className="px-2 py-1 text-[11px] font-semibold text-slate-500">Documentos</p>
                          {searchDocs.map((doc) => (
                            <button
                              key={doc.id}
                              type="button"
                              onClick={() => {
                                navigate('documentos');
                                setSearchFocused(false);
                                setSearchQuery('');
                              }}
                              className="w-full px-2 py-2 rounded-lg hover:bg-slate-50 text-left"
                            >
                              <p className="text-sm font-medium text-slate-900 truncate">{doc.title}</p>
                              <p className="text-xs text-slate-500">
                                {doc.category} · {doc.format}
                              </p>
                            </button>
                          ))}
                        </div>
                      )}
                      {searchSystems.length > 0 && (
                        <div className="p-2">
                          <p className="px-2 py-1 text-[11px] font-semibold text-slate-500">Sistemas</p>
                          {searchSystems.map((sys) => (
                            <button
                              key={sys.id}
                              type="button"
                              onClick={() => {
                                navigate('sistemas');
                                setSearchFocused(false);
                                setSearchQuery('');
                              }}
                              className="w-full px-2 py-2 rounded-lg hover:bg-slate-50 text-left"
                            >
                              <p className="text-sm font-medium text-slate-900 truncate">{sys.name}</p>
                              <p className="text-xs text-slate-500 truncate">{sys.description}</p>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Topbar Actions */}
          <div ref={popoverRef} className="flex items-center gap-1 sm:gap-2 shrink-0 relative">
            <button
              type="button"
              onClick={() => {
                setMobileSearchOpen((v) => !v);
                setOpenPopover('none');
              }}
              aria-label="Buscar"
              className="sm:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
            >
              {mobileSearchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setOpenPopover(openPopover === 'messages' ? 'none' : 'messages');
                setMobileSearchOpen(false);
              }}
              aria-label="Mensagens"
              className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <MessageSquare className="h-5 w-5" />
              {unreadMessages > 0 && (
                <span className="absolute top-1 right-1 h-4 min-w-4 px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadMessages}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setOpenPopover(openPopover === 'notifications' ? 'none' : 'notifications')}
              aria-label="Notificações"
              className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <Bell className="h-5 w-5" />
              {unreadNotifications > 0 && (
                <span
                  className="absolute top-1 right-1 h-4 min-w-4 px-1 rounded-full text-white text-[10px] font-semibold flex items-center justify-center tabular-nums"
                  style={{ backgroundColor: portalConfig.accentColor }}
                >
                  {unreadNotifications}
                </span>
              )}
            </button>

            <div className="h-6 w-px bg-slate-200 mx-1 hidden sm:block" />

            <button
              type="button"
              data-tour-target="perfil"
              onClick={() => setOpenPopover(openPopover === 'profile' ? 'none' : 'profile')}
              className="flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-lg hover:bg-slate-100 transition-colors shrink-0"
            >
              <Avatar employee={currentUser} size="sm" />
              <div className="hidden md:block text-left leading-tight">
                <p className="text-sm font-semibold text-slate-900 whitespace-nowrap">{currentUser.name.split(' ')[0]}</p>
                <p className="text-[11px] text-slate-500 whitespace-nowrap">{roleLabels[currentUserRole]}</p>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 hidden sm:block" />
            </button>

            {/* Notifications Popover */}
            {openPopover === 'notifications' && (
              <div className="fixed left-3 right-3 top-[4.25rem] sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96 bg-white rounded-xl border border-slate-200 shadow-xl z-40 overflow-hidden animate-popover-in">
                <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900">Notificações</h3>
                  {unreadNotifications > 0 && (
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-xs font-medium hover:underline"
                      style={{ color: portalConfig.accentColor }}
                    >
                      Marcar todas como lidas
                    </button>
                  )}
                </div>
                <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                  {notificationGroups.map((group) => <section key={group.label}>
                    <h4 className="sticky top-0 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-500">{group.label}</h4>
                    {group.items.map((n) => {
                      const Icon = n.targetPage === 'documentos' ? FileText : n.targetPage === 'campanhas' ? Vote : n.targetPage === 'mural' ? Megaphone : n.targetPage === 'agenda' ? Calendar : Bell;
                      return (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        markNotificationRead(n.id);
                        navigate(n.targetPage);
                      }}
                      className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors ${
                        !n.read ? 'bg-blue-50/40' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <Icon aria-hidden="true" className="h-4 w-4 text-slate-500" />
                        {!n.read && <span className="text-[10px] font-semibold text-blue-700">Não lida</span>}
                      </div>
                      <div className="flex items-start justify-between gap-2">
                        <p className={`text-sm ${!n.read ? 'font-semibold text-slate-900' : 'font-medium text-slate-700'}`}>
                          {n.title}
                        </p>
                        <span className="text-[11px] text-slate-400 whitespace-nowrap shrink-0">{n.time}</span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">{n.subtitle}</p>
                    </button>
                  ); })}
                  </section>)}
                  {notifications.length === 0 && <p className="p-6 text-sm text-slate-500 text-center">Você está em dia. Novidades aparecerão aqui.</p>}
                </div>
              </div>
            )}

            {/* Messages Popover */}
            {openPopover === 'messages' && (
              <div className="fixed left-3 right-3 top-[4.25rem] sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96 bg-white rounded-xl border border-slate-200 shadow-xl z-40 overflow-hidden animate-popover-in">
                <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900">Mensagens recentes</h3>
                  <button
                    type="button"
                    onClick={() => navigate('mensagens')}
                    className="text-xs font-medium hover:underline whitespace-nowrap shrink-0"
                    style={{ color: portalConfig.accentColor }}
                  >
                    Ver todas as mensagens
                  </button>
                </div>
                <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                  {visibleConversations.length === 0 ? (
                    <div className="px-4 py-8 text-center text-xs text-slate-500">
                      Nenhuma conversa iniciada ainda.
                    </div>
                  ) : (
                    visibleConversations.map((conv) => {
                      const participant = getEmployeeById(conv.participantId);
                      const lastMsg = conv.messages[conv.messages.length - 1];
                      const previewPrefix =
                        lastMsg && lastMsg.senderId === currentUser.id ? 'Você: ' : '';
                      return (
                        <button
                          key={conv.id}
                          type="button"
                          onClick={() => {
                            openChatWithEmployee(conv.participantId);
                            setOpenPopover('none');
                          }}
                          className={`w-full flex items-start gap-3 px-4 py-3 hover:bg-slate-50 text-left transition-colors ${
                            conv.unreadCount > 0 ? 'bg-blue-50/40' : ''
                          }`}
                        >
                          <Avatar employee={participant} size="sm" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p
                                className={`text-sm truncate ${
                                  conv.unreadCount > 0
                                    ? 'font-semibold text-slate-900'
                                    : 'font-medium text-slate-800'
                                }`}
                              >
                                {participant?.name || 'Colaborador'}
                              </p>
                              {lastMsg && (
                                <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                                  {lastMsg.time}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center justify-between gap-2 mt-0.5">
                              <p className="text-xs text-slate-500 line-clamp-2 flex-1 min-w-0">
                                {lastMsg
                                  ? `${previewPrefix}${lastMsg.text}`
                                  : 'Conversa iniciada'}
                              </p>
                              {conv.unreadCount > 0 && (
                                <span
                                  className="h-4 min-w-4 px-1 rounded-full text-white text-[10px] font-semibold flex items-center justify-center tabular-nums shrink-0"
                                  style={{ backgroundColor: portalConfig.accentColor }}
                                >
                                  {conv.unreadCount}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* Profile Popover */}
            {openPopover === 'profile' && (
              <div className="fixed right-3 top-[4.25rem] w-64 max-w-[calc(100vw-1.5rem)] sm:absolute sm:right-0 sm:top-full sm:mt-2 bg-white rounded-xl border border-slate-200 shadow-xl z-40 overflow-hidden animate-popover-in">
                <div className="px-4 py-3 border-b border-slate-200">
                  <p className="text-sm font-semibold text-slate-900 truncate">{currentUser.name}</p>
                  <p className="text-xs text-slate-500 truncate">{currentUser.role}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{currentUser.unit}</p>
                </div>
                <div className="p-1.5 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => openEmployeeProfile(currentUser.id)}
                    className="w-full text-left px-3 py-2 rounded-lg text-sm text-slate-700 hover:bg-slate-100"
                  >
                    Meu perfil
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenPopover('none');
                      openOnboardingTour();
                    }}
                    className="w-full flex items-center gap-2 text-left px-3 py-2 rounded-lg text-sm text-slate-700 hover:bg-slate-100"
                  >
                    <Compass className="h-4 w-4 text-slate-500" />
                    <span>Tour guiado</span>
                  </button>
                  {canAccessManagerArea && (
                    <button
                      type="button"
                      onClick={() => navigate('gestor')}
                      className="w-full text-left px-3 py-2 rounded-lg text-sm text-slate-700 hover:bg-slate-100"
                    >
                      Área do Gestor
                    </button>
                  )}
                  {canAccessAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setOpenPopover('none');
                        setWorkspace('admin');
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-slate-900 hover:bg-slate-100"
                    >
                      Ir para Administração (CMS)
                    </button>
                  )}
                </div>
                <div className="p-3 border-t border-slate-100 bg-slate-50">
                  <label className="flex min-h-11 items-center justify-between gap-3 text-xs font-medium text-slate-700 mb-2">
                    Cores da minha unidade
                    <input type="checkbox" checked={unitThemeEnabled} onChange={(event) => setUnitThemeEnabled(event.target.checked)} className="h-4 w-4 accent-blue-700" />
                  </label>
                  <p className="text-[11px] font-medium text-slate-500 mb-1.5">Alternar visão de acesso</p>
                  <div className="flex flex-col gap-1">
                    {allRoles.map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => {
                          switchUserRole(role);
                          setOpenPopover('none');
                        }}
                        className={`text-left px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                          currentUserRole === role
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-700 hover:bg-slate-200/70'
                        }`}
                      >
                        {roleLabels[role]}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="p-1.5 border-t border-slate-200 bg-white">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenPopover('none');
                      logout();
                    }}
                    className="group w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-red-50 hover:text-red-700 transition-colors"
                  >
                    <LogOut className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                    <span>Sair da conta</span>
                  </button>
                </div>
              </div>
            )}
          </div>
          </div>

          {/* Expandable Mobile Search Row */}
          {mobileSearchOpen && (
            <div className="sm:hidden px-3 pb-3 border-t border-slate-100 pt-2.5">
              <div className="relative">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar pessoas, comunicados, docs..."
                  className="w-full h-9 pl-9 pr-3 text-sm bg-slate-100 border border-slate-200 focus:border-slate-300 focus:bg-white rounded-lg text-slate-900 placeholder:text-slate-500 focus:outline-none"
                />
              </div>
              {trimmed && (
                <div className="mt-2 bg-white rounded-xl border border-slate-200 shadow-lg overflow-hidden max-h-72 overflow-y-auto divide-y divide-slate-100">
                  {!hasSearchResults ? (
                    <div className="p-4 text-sm text-slate-500 text-center">
                      Nenhum resultado para "{searchQuery}".
                    </div>
                  ) : (
                    <>
                      {searchPeople.map((emp) => (
                        <button
                          key={emp.id}
                          type="button"
                          onClick={() => {
                            openEmployeeProfile(emp.id);
                            setMobileSearchOpen(false);
                            setSearchQuery('');
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2.5 hover:bg-slate-50 text-left"
                        >
                          <Avatar employee={emp} size="sm" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-900 truncate">{emp.name}</p>
                            <p className="text-xs text-slate-500 truncate">
                              {emp.role} · {emp.unit}
                            </p>
                          </div>
                        </button>
                      ))}
                      {searchPosts.map((post) => (
                        <button
                          key={post.id}
                          type="button"
                          onClick={() => {
                            navigate(post.kind === 'mural' ? 'mural' : 'social');
                            setMobileSearchOpen(false);
                            setSearchQuery('');
                          }}
                          className="w-full px-3 py-2.5 hover:bg-slate-50 text-left"
                        >
                          <p className="text-sm font-medium text-slate-900 truncate">{post.title}</p>
                          <p className="text-xs text-slate-500 truncate">{post.category}</p>
                        </button>
                      ))}
                      {searchDocs.map((doc) => (
                        <button
                          key={doc.id}
                          type="button"
                          onClick={() => {
                            navigate('documentos');
                            setMobileSearchOpen(false);
                            setSearchQuery('');
                          }}
                          className="w-full px-3 py-2.5 hover:bg-slate-50 text-left"
                        >
                          <p className="text-sm font-medium text-slate-900 truncate">{doc.title}</p>
                          <p className="text-xs text-slate-500 truncate">
                            {doc.category} · {doc.format}
                          </p>
                        </button>
                      ))}
                      {searchSystems.map((sys) => (
                        <button
                          key={sys.id}
                          type="button"
                          onClick={() => {
                            navigate('sistemas');
                            setMobileSearchOpen(false);
                            setSearchQuery('');
                          }}
                          className="w-full px-3 py-2.5 hover:bg-slate-50 text-left"
                        >
                          <p className="text-sm font-medium text-slate-900 truncate">{sys.name}</p>
                          <p className="text-xs text-slate-500 truncate">{sys.description}</p>
                        </button>
                      ))}
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </header>

        {/* Page Content */}
        <main
          key={portalPage}
          className="flex-1 w-full min-w-0 max-w-[1440px] mx-auto px-3.5 sm:px-4 lg:px-6 py-5 sm:py-6 pb-24 lg:pb-10 animate-page-in"
        >
          {children}
        </main>

        {/* Mobile Bottom Navigation */}
        <nav
          aria-label="Navegação móvel"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white/95 backdrop-blur-sm border-t border-slate-200 grid grid-cols-5"
        >
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const active = portalPage === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => navigate(tab.id)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                  active ? 'text-blue-700' : 'text-slate-500'
                }`}
                style={active ? { color: portalConfig.accentColor } : undefined}
              >
                <Icon className="h-4 w-4" />
                <span className="truncate max-w-full px-1">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
      <OnboardingTour />
    </div>
  );
};
