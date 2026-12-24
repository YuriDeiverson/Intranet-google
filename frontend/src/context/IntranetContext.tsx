import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { getUnitAccent } from '../utils/unitTheme';
import { formatDateBR } from '../utils/vacation';
import {
  AdminPage,
  ApprovalRequest,
  AuditAction,
  AuditLogEntry,
  AuditModule,
  AutoCelebrateConfig,
  BannerItem,
  CampaignItem,
  Conversation,
  CorporateDocument,
  CorporateEvent,
  CorporateSystem,
  Employee,
  FeedTopic,
  HashtagSuggestion,
  HolidayItem,
  HomepageWidgetConfig,
  HomepageWidgetId,
  MessageItem,
  NotificationItem,
  PortalConfig,
  PortalPage,
  Publication,
  ReactionType,
  RoomReservation,
  ToastMessage,
  UserRole,
  WorkspaceMode,
} from '../types/intranet';
import {
  INITIAL_APPROVAL_REQUESTS,
  INITIAL_AUDIT_LOGS,
  INITIAL_BANNERS,
  INITIAL_CAMPAIGNS,
  INITIAL_CONVERSATIONS,
  INITIAL_DOCUMENTS,
  INITIAL_EMPLOYEES,
  INITIAL_EVENTS,
  INITIAL_HOLIDAYS,
  INITIAL_MESSAGES,
  INITIAL_NOTIFICATIONS,
  INITIAL_PORTAL_CONFIG,
  INITIAL_PUBLICATIONS,
  INITIAL_RESERVATIONS,
  INITIAL_SYSTEMS,
  INITIAL_WIDGETS,
  seedRaffleParticipants,
  MEETING_ROOMS,
} from '../data/mockData';

interface IntranetContextValue {
  // Navigation & Persona
  workspace: WorkspaceMode;
  setWorkspace: (mode: WorkspaceMode) => void;
  portalPage: PortalPage;
  setPortalPage: (page: PortalPage) => void;
  adminPage: AdminPage;
  setAdminPage: (page: AdminPage) => void;
  selectedProfileId: string;
  openEmployeeProfile: (employeeId: string) => void;
  currentUserRole: UserRole;
  switchUserRole: (role: UserRole) => void;
  currentUser: Employee;
  canAccessAdmin: boolean;
  isFullAdmin: boolean;
  canAccessManagerArea: boolean;

  // Auth & Account Activation
  isAuthenticated: boolean;
  loginWithCredentials: (username: string, password: string) => { ok: boolean; error?: string };
  logout: () => void;
  findEmployeeByActivationToken: (token: string) => Employee | undefined;
  activateAccount: (token: string, fullName: string, password: string) => { ok: boolean; error?: string };
  getActivationLink: (token: string) => string;
  regenerateActivationToken: (employeeId: string) => string | null;
  activationPreviewToken: string | null;
  openActivationPreview: (token: string) => void;
  clearActivationPreview: () => void;

  // Domain Data
  portalConfig: PortalConfig;
  unitThemeEnabled: boolean;
  setUnitThemeEnabled: (enabled: boolean) => void;
  updatePortalConfig: (patch: Partial<PortalConfig>) => void;
  addFeedTopic: (topic: Omit<FeedTopic, 'id'>) => void;
  toggleFeedTopic: (id: string) => void;
  deleteFeedTopic: (id: string) => void;
  hashtagSuggestions: HashtagSuggestion[];
  registerHashtags: (tags: string[]) => void;
  promoteHashtagSuggestion: (tag: string) => void;
  dismissHashtagSuggestion: (tag: string) => void;
  activeSocialHashtag: string | null;
  setActiveSocialHashtag: (tag: string | null) => void;
  agendaFocusEventId: string | null;
  setAgendaFocusEventId: (id: string | null) => void;
  employees: Employee[];
  addEmployee: (emp: Omit<Employee, 'id' | 'initials' | 'avatarTone' | 'achievements'>) => Employee;
  updateEmployee: (id: string, patch: Partial<Employee>) => void;
  saveEmployeeVacation: (id: string, start: string, end: string) => void;
  toggleEmployeeActive: (id: string) => void;
  offboardEmployee: (id: string, payload: { reason: string; date: string; note?: string }) => void;

  banners: BannerItem[];
  saveBanner: (banner: BannerItem) => void;
  deleteBanner: (id: string) => void;
  moveBanner: (id: string, direction: 'up' | 'down') => void;

  publications: Publication[];
  savePublication: (pub: Publication) => void;
  deletePublication: (id: string) => void;
  toggleLikePublication: (id: string) => void;
  reactToPublication: (id: string, reaction: ReactionType) => void;
  addCommentToPublication: (id: string, text: string) => void;
  confirmReadPublication: (id: string) => void;
  sharePublication: (id: string) => void;

  documents: CorporateDocument[];
  saveDocument: (doc: CorporateDocument) => void;
  deleteDocument: (id: string) => void;
  confirmReadDocument: (id: string) => void;
  downloadDocument: (id: string) => void;

  events: CorporateEvent[];
  saveEvent: (evt: CorporateEvent) => void;
  deleteEvent: (id: string) => void;
  toggleEventRsvp: (id: string) => void;

  holidays: HolidayItem[];
  saveHoliday: (holiday: HolidayItem) => void;
  deleteHoliday: (id: string) => void;

  reservations: RoomReservation[];
  addReservation: (res: Omit<RoomReservation, 'id' | 'requesterId' | 'status'>) => boolean;
  updateReservationStatus: (id: string, status: 'confirmada' | 'pendente') => void;
  rejectReservation: (id: string, reason: string) => void;
  deleteReservation: (id: string) => void;

  campaigns: CampaignItem[];
  saveCampaign: (camp: CampaignItem) => void;
  updateCampaignStatus: (id: string, status: CampaignItem['status']) => void;
  deleteCampaign: (id: string) => void;
  voteInCampaign: (campaignId: string, optionId: string) => void;
  enterRaffle: (campaignId: string) => void;

  systems: CorporateSystem[];
  saveSystem: (sys: CorporateSystem) => void;
  deleteSystem: (id: string) => void;
  toggleFavoriteSystem: (id: string) => void;
  launchSystem: (id: string) => void;
  moveSystem: (id: string, direction: 'up' | 'down') => void;

  homepageWidgets: HomepageWidgetConfig[];
  updateWidget: (id: HomepageWidgetId, patch: Partial<HomepageWidgetConfig>) => void;
  moveWidget: (id: HomepageWidgetId, direction: 'up' | 'down') => void;

  // Approvals (DP governance)
  approvalRequests: ApprovalRequest[];
  submitApprovalRequest: (req: Omit<ApprovalRequest, 'id' | 'requestedById' | 'createdAt'>) => void;
  approveRequest: (id: string) => void;
  rejectRequest: (id: string, reason?: string) => void;

  // Audit Log (Admin / DP movements)
  auditLogs: AuditLogEntry[];

  // Automated Celebrations (Gente e Gestão)
  runAutomatedCelebrations: (
    overrideConfig?: AutoCelebrateConfig,
    silent?: boolean
  ) => { birthdayCount: number; tenureCount: number; welcomeCount: number; created: number };

  // Notifications & Messages
  notifications: NotificationItem[];
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
  messages: MessageItem[];
  conversations: Conversation[];
  selectedConversationId: string | null;
  setSelectedConversationId: (id: string | null) => void;
  openChatWithEmployee: (employeeId: string) => void;
  sendChatMessage: (conversationId: string, text: string) => void;
  markConversationRead: (conversationId: string) => void;
  sendMessageToEmployee: (recipientId: string, text: string) => void;
  sendBirthdayWish: (employeeId: string, text: string) => void;

  // Toasts
  toasts: ToastMessage[];
  pushToast: (title: string, description?: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;

  // Onboarding Guided Tour
  onboardingTourOpen: boolean;
  openOnboardingTour: () => void;
  closeOnboardingTour: () => void;

  // Helpers
  getEmployeeById: (id: string) => Employee | undefined;
}

const IntranetContext = createContext<IntranetContextValue | null>(null);

const ROLE_DEFAULT_USER: Record<UserRole, string> = {
  colaborador: 'emp-6', // Gabriel Costa (Tecnologia)
  gestor: 'emp-2', // Ricardo Nogueira (Diretor de Operações)
  analista_dp: 'emp-3', // Camila Ferreira (Analista de Gente e Cultura / DP)
  administrador: 'emp-1', // Mariana Duarte (Gestora DP / Comunicação)
};

const AUTH_EMPLOYEES_STORAGE_KEY = 'jrca_auth_employees_v1';

function slugifyUsername(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9.]+/g, '.')
    .replace(/\.+/g, '.')
    .replace(/^\.+|\.+$/g, '');
}

function deriveUsername(emp: Pick<Employee, 'username' | 'email' | 'name'>): string {
  if (emp.username && emp.username.trim()) return slugifyUsername(emp.username);
  if (emp.email && emp.email.includes('@')) return slugifyUsername(emp.email.split('@')[0]);
  return slugifyUsername(emp.name);
}

function makeActivationToken(): string {
  return `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function loadPersistedAuthEmployees(): Employee[] {
  try {
    const raw = window.localStorage.getItem(AUTH_EMPLOYEES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistAuthEmployee(emp: Employee) {
  try {
    const existing = loadPersistedAuthEmployees();
    const next = [emp, ...existing.filter((e) => e.id !== emp.id)];
    window.localStorage.setItem(AUTH_EMPLOYEES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

function mergeEmployeesWithPersisted(base: Employee[]): Employee[] {
  const persisted = loadPersistedAuthEmployees();
  if (persisted.length === 0) return base;
  const map = new Map(base.map((e) => [e.id, e]));
  const extras: Employee[] = [];
  for (const p of persisted) {
    if (map.has(p.id)) {
      map.set(p.id, { ...map.get(p.id)!, ...p });
    } else {
      extras.push(p);
    }
  }
  return [...extras, ...Array.from(map.values())];
}

export const IntranetProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [workspace, setWorkspaceState] = useState<WorkspaceMode>('portal');
  const [portalPage, setPortalPage] = useState<PortalPage>('inicio');
  const [adminPage, setAdminPage] = useState<AdminPage>('dashboard');
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [activationPreviewToken, setActivationPreviewToken] = useState<string | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<UserRole>('administrador');
  const [loggedInUserId, setLoggedInUserId] = useState<string>('emp-1');
  const [selectedProfileId, setSelectedProfileId] = useState<string>('emp-1');

  const [portalConfig, setPortalConfig] = useState<PortalConfig>(INITIAL_PORTAL_CONFIG);
  const [unitThemeEnabled, setUnitThemeEnabled] = useState(false);
  const [employees, setEmployees] = useState<Employee[]>(() =>
    mergeEmployeesWithPersisted(INITIAL_EMPLOYEES)
  );
  const [banners, setBanners] = useState<BannerItem[]>(INITIAL_BANNERS);
  const [publications, setPublications] = useState<Publication[]>(INITIAL_PUBLICATIONS);
  const [documents, setDocuments] = useState<CorporateDocument[]>(INITIAL_DOCUMENTS);
  const [events, setEvents] = useState<CorporateEvent[]>(INITIAL_EVENTS);
  const [holidays, setHolidays] = useState<HolidayItem[]>(INITIAL_HOLIDAYS);
  const [reservations, setReservations] = useState<RoomReservation[]>(INITIAL_RESERVATIONS);
  const [campaigns, setCampaigns] = useState<CampaignItem[]>(() =>
    seedRaffleParticipants(INITIAL_CAMPAIGNS, employees)
  );
  const [systems, setSystems] = useState<CorporateSystem[]>(INITIAL_SYSTEMS);
  const [homepageWidgets, setHomepageWidgets] = useState<HomepageWidgetConfig[]>(INITIAL_WIDGETS);
  const [approvalRequests, setApprovalRequests] = useState<ApprovalRequest[]>(INITIAL_APPROVAL_REQUESTS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [messages, setMessages] = useState<MessageItem[]>(INITIAL_MESSAGES);
  const [conversations, setConversations] = useState<Conversation[]>(INITIAL_CONVERSATIONS);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(
    INITIAL_CONVERSATIONS[0]?.id ?? null
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [activeSocialHashtag, setActiveSocialHashtag] = useState<string | null>(null);
  const [agendaFocusEventId, setAgendaFocusEventId] = useState<string | null>(null);
  const [hashtagSuggestions, setHashtagSuggestions] = useState<HashtagSuggestion[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);

  const currentUser =
    employees.find((e) => e.id === loggedInUserId) ||
    employees.find((e) => e.id === ROLE_DEFAULT_USER[currentUserRole]) ||
    employees[0];

  const canAccessAdmin = currentUserRole === 'analista_dp' || currentUserRole === 'administrador';
  const isFullAdmin = currentUserRole === 'administrador';
  const canAccessManagerArea =
    currentUserRole === 'gestor' ||
    currentUserRole === 'analista_dp' ||
    currentUserRole === 'administrador';

  const [onboardingTourOpen, setOnboardingTourOpen] = useState(false);
  const introducedUsers = useRef(new Set<string>());
  useEffect(() => {
    if (!isAuthenticated || workspace !== 'portal' || introducedUsers.current.has(currentUser.id)) return;
    introducedUsers.current.add(currentUser.id);
    try {
      if (window.localStorage.getItem(`jrca_tour_seen_${currentUser.id}`)) return;
      window.localStorage.setItem(`jrca_tour_seen_${currentUser.id}`, 'true');
    } catch { /* The tour still works for this session when storage is unavailable. */ }
    setOnboardingTourOpen(true);
  }, [isAuthenticated, workspace, currentUser.id]);

  const openOnboardingTour = useCallback(() => {
    setWorkspaceState('portal');
    setOnboardingTourOpen(true);
  }, []);

  const closeOnboardingTour = useCallback(() => {
    setOnboardingTourOpen(false);
  }, []);

  const effectivePortalConfig = unitThemeEnabled && isAuthenticated && workspace === 'portal'
    ? { ...portalConfig, accentColor: getUnitAccent(currentUser.unit) }
    : portalConfig;
  // Unit colors change the presentation only; CMS settings keep their original values.
  useEffect(() => {
    document.documentElement.style.setProperty('--brand-primary', effectivePortalConfig.accentColor);
    document.documentElement.style.setProperty('--brand-red', portalConfig.secondaryAccentColor || '#dc2626');
  }, [effectivePortalConfig.accentColor, portalConfig.secondaryAccentColor]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (title: string, description?: string, tone: ToastMessage['tone'] = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, tone }]);
      window.setTimeout(() => dismissToast(id), 3800);
    },
    [dismissToast]
  );

  const logAdminAction = useCallback(
    (
      action: AuditAction,
      module: AuditModule,
      targetLabel: string,
      summary: string,
      details?: string,
      force = false
    ) => {
      if (!force && currentUserRole !== 'administrador' && currentUserRole !== 'analista_dp') return;
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const entry: AuditLogEntry = {
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: `2026-12-22 ${hh}:${mm}`,
        actorId: currentUser.id,
        actorName: currentUser.name,
        actorRole: currentUserRole,
        action,
        module,
        targetLabel,
        summary,
        details,
      };
      setAuditLogs((prev) => [entry, ...prev]);
    },
    [currentUser.id, currentUser.name, currentUserRole]
  );

  const setWorkspace = useCallback(
    (mode: WorkspaceMode) => {
      setWorkspaceState(mode);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      pushToast(
        mode === 'admin' ? 'Painel Administrativo ativado' : 'Portal do Colaborador ativado',
        mode === 'admin'
          ? 'Alterações feitas no CMS refletem em tempo real no portal.'
          : 'Visualizando a experiência dos colaboradores.',
        'info'
      );
    },
    [pushToast]
  );

  const switchUserRole = useCallback(
    (role: UserRole) => {
      setCurrentUserRole(role);
      const nextUser = employees.find((e) => e.id === ROLE_DEFAULT_USER[role]);
      if (nextUser) {
        setLoggedInUserId(nextUser.id);
      }
      const hasAdmin = role === 'administrador' || role === 'analista_dp';
      if (!hasAdmin && workspace === 'admin') {
        setWorkspaceState('portal');
      }
      if (role === 'analista_dp' && (adminPage === 'configuracoes' || adminPage === 'sistemas')) {
        setAdminPage('dashboard');
      }
      if (role === 'colaborador' && portalPage === 'gestor') {
        setPortalPage('inicio');
      }
      const labels: Record<UserRole, string> = {
        colaborador: 'Colaborador',
        gestor: 'Gestor de setor',
        analista_dp: 'Analista DP (Admin operacional)',
        administrador: 'Gestor DP (Admin geral)',
      };
      pushToast(
        `Perfil alternado: ${labels[role]}`,
        nextUser ? `Navegando como ${nextUser.name} (${nextUser.role}).` : undefined,
        'info'
      );
    },
    [adminPage, employees, portalPage, pushToast, workspace]
  );

  const loginWithCredentials = useCallback(
    (rawUsername: string, rawPassword: string): { ok: boolean; error?: string } => {
      const identifier = rawUsername.trim().toLowerCase();
      if (!identifier || !rawPassword) {
        return { ok: false, error: 'Informe usuário e senha para acessar.' };
      }
      const match = employees.find((e) => {
        const userSlug = deriveUsername(e);
        return (
          userSlug === identifier ||
          e.email.toLowerCase() === identifier ||
          (e.username && e.username.toLowerCase() === identifier)
        );
      });
      if (!match) {
        return { ok: false, error: 'Usuário ou senha inválidos.' };
      }
      if (!match.active) {
        return {
          ok: false,
          error: 'Esta conta está inativa. Procure o Departamento Pessoal.',
        };
      }
      if (match.accountStatus === 'pendente') {
        return {
          ok: false,
          error: 'Esta conta ainda não foi ativada. Utilize o link de ativação enviado pelo DP.',
        };
      }
      const expectedPassword = match.password || '123456';
      if (rawPassword !== expectedPassword) {
        return { ok: false, error: 'Usuário ou senha inválidos.' };
      }
      setLoggedInUserId(match.id);
      setCurrentUserRole(match.accessRole);
      setSelectedProfileId(match.id);
      setWorkspaceState('portal');
      setPortalPage('inicio');
      setActivationPreviewToken(null);
      setIsAuthenticated(true);
      pushToast(`Bem-vindo(a), ${match.name.split(' ')[0]}!`, `Acesso liberado ao ${portalConfig.portalName}.`);
      return { ok: true };
    },
    [employees, portalConfig.portalName, pushToast]
  );

  const logout = useCallback(() => {
    setIsAuthenticated(false);
    setWorkspaceState('portal');
    setPortalPage('inicio');
    setActivationPreviewToken(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    pushToast('Sessão encerrada', 'Você saiu do sistema com segurança.', 'info');
  }, [pushToast]);

  const findEmployeeByActivationToken = useCallback(
    (token: string) =>
      employees.find((e) => e.activationToken === token && e.accountStatus === 'pendente'),
    [employees]
  );

  const getActivationLink = useCallback((token: string) => {
    if (typeof window === 'undefined') return `?ativar=${token}`;
    return `${window.location.origin}${window.location.pathname}?ativar=${encodeURIComponent(token)}`;
  }, []);

  const openActivationPreview = useCallback((token: string) => {
    setActivationPreviewToken(token);
    setIsAuthenticated(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const clearActivationPreview = useCallback(() => {
    setActivationPreviewToken(null);
  }, []);

  const activateAccount = useCallback(
    (token: string, fullName: string, password: string): { ok: boolean; error?: string } => {
      const target = employees.find(
        (e) => e.activationToken === token && e.accountStatus === 'pendente'
      );
      if (!target) {
        return { ok: false, error: 'Link de ativação inválido ou já utilizado.' };
      }
      const cleanName = fullName.trim();
      const parts = cleanName.split(/\s+/);
      const initials = (
        (parts[0]?.[0] || '') +
        (parts.length > 1 ? parts[parts.length - 1][0] : parts[0]?.[1] || '')
      ).toUpperCase();
      const activated: Employee = {
        ...target,
        name: cleanName,
        initials,
        password,
        accountStatus: 'ativada',
        activationToken: undefined,
      };
      setEmployees((prev) => prev.map((e) => (e.id === target.id ? activated : e)));
      persistAuthEmployee(activated);
      setLoggedInUserId(activated.id);
      setCurrentUserRole(activated.accessRole);
      setSelectedProfileId(activated.id);
      setWorkspaceState('portal');
      setPortalPage('inicio');
      setActivationPreviewToken(null);
      setIsAuthenticated(true);

      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      setAuditLogs((prev) => [
        {
          id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: `2026-12-22 ${hh}:${mm}`,
          actorId: activated.id,
          actorName: activated.name,
          actorRole: activated.accessRole,
          action: 'status',
          module: 'colaboradores',
          targetLabel: activated.name,
          summary: 'Ativou a própria conta pelo link de primeiro acesso.',
          details: `Usuário: ${deriveUsername(activated)} · Unidade: ${activated.unit}`,
        },
        ...prev,
      ]);

      pushToast(
        'Conta ativada com sucesso!',
        `Bem-vindo(a), ${activated.name.split(' ')[0]}. Nos próximos acessos, entre com seu usuário e senha.`
      );
      setOnboardingTourOpen(true);
      return { ok: true };
    },
    [employees, pushToast]
  );

  const regenerateActivationToken = useCallback(
    (employeeId: string): string | null => {
      const target = employees.find((e) => e.id === employeeId);
      if (!target) return null;
      const newToken = makeActivationToken();
      const updated: Employee = {
        ...target,
        accountStatus: 'pendente',
        activationToken: newToken,
      };
      setEmployees((prev) => prev.map((e) => (e.id === employeeId ? updated : e)));
      persistAuthEmployee(updated);
      logAdminAction(
        'status',
        'colaboradores',
        target.name,
        'Gerou novo link de ativação de conta para o colaborador.'
      );
      return newToken;
    },
    [employees, logAdminAction]
  );

  const openEmployeeProfile = useCallback((employeeId: string) => {
    setSelectedProfileId(employeeId);
    setWorkspaceState('portal');
    setPortalPage('perfil');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const getEmployeeById = useCallback(
    (id: string) => employees.find((e) => e.id === id),
    [employees]
  );

  const updatePortalConfig = useCallback(
    (patch: Partial<PortalConfig>) => {
      setPortalConfig((prev) => ({ ...prev, ...patch }));
      const changedKeys = Object.keys(patch).join(', ');
      logAdminAction(
        'configuracao',
        'configuracoes',
        'Configurações gerais do portal',
        'Atualizou preferências administrativas e parâmetros do portal.',
        changedKeys ? `Campos alterados: ${changedKeys}` : undefined
      );
      pushToast('Configurações salvas', 'As preferências do portal foram atualizadas.');
    },
    [logAdminAction, pushToast]
  );

  const addFeedTopic = useCallback(
    (topic: Omit<FeedTopic, 'id'>) => {
      const cleanTag = topic.hashtag.trim().startsWith('#')
        ? topic.hashtag.trim()
        : `#${topic.hashtag.trim().replace(/\s+/g, '')}`;
      const newTopic: FeedTopic = {
        ...topic,
        id: `topic-${Date.now()}`,
        hashtag: cleanTag,
        createdByDp: true,
      };
      setPortalConfig((prev) => ({
        ...prev,
        feedTopics: [newTopic, ...prev.feedTopics],
      }));
      logAdminAction(
        'criar',
        'topicos',
        `${newTopic.label} (${newTopic.hashtag})`,
        'Criou novo tópico na Rede Social.',
        newTopic.description || undefined
      );
      pushToast('Tópico criado', `${newTopic.label} (${newTopic.hashtag}) já está disponível no Feed Social.`);
    },
    [logAdminAction, pushToast]
  );

  const toggleFeedTopic = useCallback(
    (id: string) => {
      const target = portalConfig.feedTopics.find((t) => t.id === id);
      setPortalConfig((prev) => ({
        ...prev,
        feedTopics: prev.feedTopics.map((t) =>
          t.id === id ? { ...t, active: !t.active } : t
        ),
      }));
      if (target) {
        logAdminAction(
          'status',
          'topicos',
          `${target.label} (${target.hashtag})`,
          `${target.active ? 'Pausou' : 'Ativou'} o tópico na Rede Social.`
        );
      }
    },
    [logAdminAction, portalConfig.feedTopics]
  );

  const deleteFeedTopic = useCallback(
    (id: string) => {
      const target = portalConfig.feedTopics.find((t) => t.id === id);
      setPortalConfig((prev) => ({
        ...prev,
        feedTopics: prev.feedTopics.filter((t) => t.id !== id),
      }));
      logAdminAction(
        'excluir',
        'topicos',
        target ? `${target.label} (${target.hashtag})` : id,
        'Removeu o tópico da Rede Social.'
      );
      pushToast('Tópico removido', 'Ele não aparecerá mais como opção no compositor.', 'info');
    },
    [logAdminAction, portalConfig.feedTopics, pushToast]
  );

  const registerHashtags = useCallback(
    (tags: string[]) => {
      const official = new Set(
        (portalConfig.feedTopics || []).map((t) => t.hashtag.toLowerCase())
      );
      const fresh = tags.filter((t) => t && !official.has(t.toLowerCase()));
      if (fresh.length === 0) return;
      setHashtagSuggestions((prev) => {
        const next = [...prev];
        for (const raw of fresh) {
          const tag = raw.startsWith('#') ? raw : `#${raw}`;
          const idx = next.findIndex((s) => s.tag.toLowerCase() === tag.toLowerCase());
          if (idx >= 0) {
            next[idx] = { ...next[idx], count: next[idx].count + 1, lastUsedAt: '2026-12-22' };
          } else {
            next.push({ tag, count: 1, lastUsedAt: '2026-12-22' });
          }
        }
        return next.sort((a, b) => b.count - a.count);
      });
    },
    [portalConfig.feedTopics]
  );

  const promoteHashtagSuggestion = useCallback(
    (tag: string) => {
      const clean = tag.startsWith('#') ? tag : `#${tag}`;
      addFeedTopic({
        label: clean.slice(1),
        hashtag: clean,
        description: 'Tópico promovido a partir de sugestão dos colaboradores.',
        color: '#475569',
        active: true,
      });
      setHashtagSuggestions((prev) => prev.filter((s) => s.tag.toLowerCase() !== clean.toLowerCase()));
    },
    [addFeedTopic]
  );

  const dismissHashtagSuggestion = useCallback((tag: string) => {
    setHashtagSuggestions((prev) =>
      prev.filter((s) => s.tag.toLowerCase() !== tag.toLowerCase())
    );
  }, []);

  const buildCelebrationPost = useCallback(
    (
      kind: 'birthday' | 'tenure' | 'welcome',
      emp: Employee,
      years?: number,
      overrideConfig?: AutoCelebrateConfig
    ): Publication | null => {
      const cfg = overrideConfig || portalConfig.autoCelebrate;
      if (!cfg?.enabled) return null;
      const firstName = emp.name.split(' ')[0];
      const anosLabel = years ? `${years} ${years === 1 ? 'ano' : 'anos'}` : emp.tenureLabel;
      const rawTemplate =
        kind === 'birthday'
          ? cfg.birthdayTemplateText
          : kind === 'tenure'
          ? cfg.tenureTemplateText
          : cfg.welcomeTemplateText;
      const coverImage =
        kind === 'birthday'
          ? cfg.birthdayTemplateImage
          : kind === 'tenure'
          ? cfg.tenureTemplateImage
          : cfg.welcomeTemplateImage;
      const content = rawTemplate
        .replace(/\{nome\}/g, emp.name)
        .replace(/\{primeiro_nome\}/g, firstName)
        .replace(/\{unidade\}/g, emp.unit)
        .replace(/\{cargo\}/g, emp.role)
        .replace(/\{departamento\}/g, emp.department)
        .replace(/\{anos\}/g, anosLabel);
      const tag =
        kind === 'birthday'
          ? '#AniversarianteDoDia'
          : kind === 'tenure'
          ? '#TempoDeEmpresa'
          : '#QuemChegou';
      const secondaryTag =
        kind === 'birthday'
          ? '#ParabensJRCA'
          : kind === 'tenure'
          ? '#TempoDeCasa'
          : '#BoasVindas';
      const title =
        kind === 'birthday'
          ? `Parabéns, ${firstName}!`
          : kind === 'tenure'
          ? `${firstName} completa ${anosLabel} no Grupo JRCA!`
          : `Boas-vindas, ${firstName}!`;

      return {
        id: `auto-${kind}-${emp.id}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        title,
        subtitle: content.slice(0, 120),
        content,
        kind: 'social',
        category: 'Destaque da Semana',
        socialType: kind === 'welcome' ? 'boas_vindas' : kind === 'tenure' ? 'conquista' : 'institucional',
        authorId: cfg.accountId || 'emp-gente-gestao',
        createdById: currentUser.id,
        isAutomated: true,
        recognizedEmployeeId: emp.id,
        createdAt: '2026-12-22',
        publishedAt: '2026-12-22',
        status: 'publicado',
        priority: 'normal',
        coverImage: coverImage || undefined,
        audience: { scope: 'all', units: [], departments: [], roles: [], shifts: [] },
        tags: [tag, secondaryTag, '#GenteEGestao'],
        requiresReadConfirmation: false,
        confirmedByIds: [],
        likes: 0,
        likedByMe: false,
        shares: 0,
        views: 0,
        featured: false,
        comments: [],
      };
    },
    [currentUser.id, portalConfig.autoCelebrate]
  );

  const runAutomatedCelebrations = useCallback(
    (overrideConfig?: AutoCelebrateConfig, silent = false) => {
      const cfg = overrideConfig || portalConfig.autoCelebrate;
      if (!cfg?.enabled) {
        if (!silent) {
          pushToast('Automação desativada', 'Ative as publicações automáticas em Configurações → Automação.', 'warning');
        }
        return { birthdayCount: 0, tenureCount: 0, welcomeCount: 0, created: 0 };
      }
      const todayKey = '2026-12-22';
      const todayMmDd = '12-22';
      const currentYear = 2026;
      const newPosts: Publication[] = [];
      let birthdayCount = 0;
      let tenureCount = 0;
      let welcomeCount = 0;

      const eligibleEmployees = employees.filter((e) => e.active && !e.isInstitutional);

      for (const emp of eligibleEmployees) {
        if (cfg.autoBirthday && emp.birthday === todayMmDd) {
          const already = publications.some(
            (p) =>
              p.kind === 'social' &&
              p.recognizedEmployeeId === emp.id &&
              p.publishedAt === todayKey &&
              p.tags.includes('#AniversarianteDoDia')
          );
          if (!already) {
            const post = buildCelebrationPost('birthday', emp, undefined, cfg);
            if (post) {
              newPosts.push(post);
              birthdayCount += 1;
            }
          }
        }

        if (cfg.autoTenure && emp.hireDate && emp.hireDate.slice(5, 10) === todayMmDd) {
          const hireYear = Number(emp.hireDate.slice(0, 4));
          const years = currentYear - hireYear;
          if (years >= 1) {
            const already = publications.some(
              (p) =>
                p.kind === 'social' &&
                p.recognizedEmployeeId === emp.id &&
                p.publishedAt === todayKey &&
                (p.tags.includes('#TempoDeEmpresa') || p.tags.includes('#TempoDeCasa'))
            );
            if (!already) {
              const post = buildCelebrationPost('tenure', emp, years, cfg);
              if (post) {
                newPosts.push(post);
                tenureCount += 1;
              }
            }
          }
        }
      }

      if (cfg.autoWelcome) {
        const recentHires = [...eligibleEmployees]
          .sort((a, b) => (a.hireDate < b.hireDate ? 1 : -1))
          .slice(0, 2);
        for (const emp of recentHires) {
          const already = publications.some(
            (p) =>
              p.kind === 'social' &&
              p.recognizedEmployeeId === emp.id &&
              (p.tags.includes('#QuemChegou') || p.tags.includes('#BoasVindas'))
          );
          if (!already) {
            const post = buildCelebrationPost('welcome', emp, undefined, cfg);
            if (post) {
              newPosts.push(post);
              welcomeCount += 1;
            }
          }
        }
      }

      if (newPosts.length > 0) {
        setPublications((prev) => [...newPosts, ...prev]);
        const acc = employees.find((e) => e.id === cfg.accountId);
        if (!silent) {
          logAdminAction(
            'publicar',
            'publicacoes',
            `${newPosts.length} publicação(ões) automática(s)`,
            `Executou rotina automática na Rede Social via ${acc?.name || 'Gente e Gestão'}.`,
            `Aniversários: ${birthdayCount} · Tempo de empresa: ${tenureCount} · Quem chegou: ${welcomeCount} · Conta exibida: ${acc?.name || 'Gente e Gestão'} · Acionado por: ${currentUser.name}`
          );
          pushToast(
            `${newPosts.length} publicação(ões) enviada(s) à Rede Social`,
            `Aniversários: ${birthdayCount} · Tempo de empresa: ${tenureCount} · Boas-vindas: ${welcomeCount}.`
          );
        }
      } else if (!silent) {
        pushToast(
          'Tudo em dia!',
          'Nenhum novo aniversariante, tempo de empresa ou boas-vindas pendente para hoje.',
          'info'
        );
      }
      return { birthdayCount, tenureCount, welcomeCount, created: newPosts.length };
    },
    [buildCelebrationPost, currentUser.name, employees, logAdminAction, portalConfig.autoCelebrate, publications, pushToast]
  );

  const autoCelebrationsBootRef = useRef(false);
  useEffect(() => {
    if (autoCelebrationsBootRef.current) return;
    autoCelebrationsBootRef.current = true;
    runAutomatedCelebrations(portalConfig.autoCelebrate, true);
  }, [portalConfig.autoCelebrate, runAutomatedCelebrations]);

  const addEmployee = useCallback(
    (emp: Omit<Employee, 'id' | 'initials' | 'avatarTone' | 'achievements'>): Employee => {
      const parts = emp.name.trim().split(' ');
      const initials =
        (parts[0]?.[0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : parts[0]?.[1] || '');
      const tones = ['bg-slate-800 text-white', 'bg-blue-800 text-white', 'bg-slate-700 text-white', 'bg-sky-800 text-white'];
      const username = deriveUsername(emp);
      const activationToken = makeActivationToken();
      const newEmp: Employee = {
        ...emp,
        id: `emp-${Date.now()}`,
        initials: initials.toUpperCase() || 'NC',
        avatarTone: tones[Math.floor(Math.random() * tones.length)],
        achievements: [],
        username,
        accountStatus: 'pendente',
        activationToken,
      };
      setEmployees((prev) => [newEmp, ...prev]);
      persistAuthEmployee(newEmp);

      const autoPosts: Publication[] = [];
      const cfg = portalConfig.autoCelebrate;
      if (cfg?.enabled) {
        if (cfg.autoWelcome) {
          const wPost = buildCelebrationPost('welcome', newEmp);
          if (wPost) autoPosts.push(wPost);
        }
        if (cfg.autoBirthday && newEmp.birthday === '12-22') {
          const bPost = buildCelebrationPost('birthday', newEmp);
          if (bPost) autoPosts.push(bPost);
        }
        if (cfg.autoTenure && newEmp.hireDate?.slice(5, 10) === '12-22') {
          const years = 2026 - Number(newEmp.hireDate.slice(0, 4));
          if (years >= 1) {
            const tPost = buildCelebrationPost('tenure', newEmp, years);
            if (tPost) autoPosts.push(tPost);
          }
        }
        if (autoPosts.length > 0) {
          setPublications((prev) => [...autoPosts, ...prev]);
        }
      }

      logAdminAction(
        'criar',
        'colaboradores',
        newEmp.name,
        `Cadastrou colaborador na unidade ${newEmp.unit} com link de ativação.`,
        `Usuário: ${username} · Cargo: ${newEmp.role} · Departamento: ${newEmp.department}${
          autoPosts.length > 0 ? ` · ${autoPosts.length} post(s) automático(s) publicado(s) via Gente e Gestão` : ''
        }`
      );
      pushToast(
        'Usuário criado',
        autoPosts.length > 0
          ? `Link de ativação gerado e ${autoPosts.length} celebração(ões) publicada(s) no Feed via Gente e Gestão.`
          : `Link de ativação gerado para ${newEmp.name}.`
      );
      return newEmp;
    },
    [buildCelebrationPost, logAdminAction, portalConfig.autoCelebrate, pushToast]
  );

  const updateEmployee = useCallback(
    (id: string, patch: Partial<Employee>) => {
      const target = employees.find((e) => e.id === id);
      setEmployees((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
      logAdminAction(
        'editar',
        'colaboradores',
        target?.name || id,
        'Atualizou dados cadastrais do colaborador.',
        `Campos atualizados: ${Object.keys(patch).join(', ')}`
      );
      pushToast('Dados atualizados', 'O perfil do colaborador foi salvo.');
    },
    [employees, logAdminAction, pushToast]
  );

  const saveEmployeeVacation = useCallback(
    (id: string, start: string, end: string) => {
      const target = employees.find((e) => e.id === id);
      if (!target || !start || !end) return;
      const days =
        Math.round(
          (new Date(`${end}T00:00:00`).getTime() - new Date(`${start}T00:00:00`).getTime()) /
            86400000
        ) + 1;
      const range = `${formatDateBR(start)} → ${formatDateBR(end)}`;
      const manager = target.managerId ? employees.find((e) => e.id === target.managerId) : null;
      setEmployees((prev) =>
        prev.map((e) =>
          e.id === id
            ? { ...e, vacationStart: start, vacationEnd: end, nextVacation: `${formatDateBR(start)} — ${days} dias` }
            : e
        )
      );
      logAdminAction(
        'editar',
        'colaboradores',
        target.name,
        `Programou férias de ${range} (${days} dias).`
      );
      setNotifications((prev) => [
        {
          id: `ntf-${Date.now()}`,
          title: 'Férias programadas',
          subtitle: `${target.name} (${target.unit}) — ${range} · ${days} dias${manager ? `. Gestor: ${manager.name}` : ''}`,
          time: 'Agora',
          read: false,
          targetPage: 'gestor',
        },
        ...prev,
      ]);
      pushToast('Férias programadas', `${target.name}: ${range} (${days} dias). Gestor notificado.`);
    },
    [employees, logAdminAction, pushToast]
  );

  const toggleEmployeeActive = useCallback(
    (id: string) => {
      const target = employees.find((e) => e.id === id);
      setEmployees((prev) =>
        prev.map((e) => (e.id === id ? { ...e, active: !e.active } : e))
      );
      if (target) {
        logAdminAction(
          'status',
          'colaboradores',
          target.name,
          `${target.active ? 'Inativou' : 'Reativou'} o cadastro do colaborador.`
        );
      }
      pushToast('Status alterado', 'Situação do usuário atualizada com sucesso.');
    },
    [employees, logAdminAction, pushToast]
  );

  const offboardEmployee = useCallback(
    (id: string, payload: { reason: string; date: string; note?: string }) => {
      const target = employees.find((e) => e.id === id);
      if (!target) return;
      const updated: Employee = {
        ...target,
        active: false,
        activationToken: undefined,
        offboardingReason: payload.reason,
        offboardingDate: payload.date,
        offboardingNote: payload.note?.trim() || undefined,
        offboardedBy: currentUser.name,
      };
      setEmployees((prev) => prev.map((e) => (e.id === id ? updated : e)));
      persistAuthEmployee(updated);
      logAdminAction(
        'status',
        'colaboradores',
        target.name,
        `Concluiu desligamento (offboarding) — ${payload.reason}.`,
        `Data efetiva: ${payload.date} · Unidade: ${target.unit} · Responsável: ${currentUser.name}${
          payload.note?.trim() ? ` · Observação: ${payload.note.trim()}` : ''
        }`
      );
      pushToast(
        'Desligamento registrado',
        `Acesso de ${target.name} encerrado e registrado na Auditoria.`,
        'info'
      );
    },
    [currentUser.name, employees, logAdminAction, pushToast]
  );

  const saveBanner = useCallback(
    (banner: BannerItem) => {
      const exists = banners.some((b) => b.id === banner.id);
      setBanners((prev) => {
        const has = prev.some((b) => b.id === banner.id);
        return has
          ? prev.map((b) => (b.id === banner.id ? banner : b))
          : [...prev, { ...banner, order: prev.length + 1 }];
      });
      logAdminAction(
        exists ? 'editar' : 'criar',
        'banners',
        banner.title,
        exists ? 'Atualizou banner da página inicial.' : 'Criou novo banner na página inicial.',
        `Vigência: ${banner.startDate} até ${banner.endDate} · Ativo: ${banner.active ? 'Sim' : 'Não'}`
      );
      pushToast('Banner salvo', 'O destaque foi atualizado no portal principal.');
    },
    [banners, logAdminAction, pushToast]
  );

  const deleteBanner = useCallback(
    (id: string) => {
      const target = banners.find((b) => b.id === id);
      setBanners((prev) => prev.filter((b) => b.id !== id));
      logAdminAction(
        'excluir',
        'banners',
        target?.title || id,
        'Removeu banner do carrossel principal.'
      );
      pushToast('Banner removido', 'O item foi excluído da listagem.');
    },
    [banners, logAdminAction, pushToast]
  );

  const moveBanner = useCallback((id: string, direction: 'up' | 'down') => {
    setBanners((prev) => {
      const sorted = [...prev].sort((a, b) => a.order - b.order);
      const idx = sorted.findIndex((b) => b.id === id);
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (idx < 0 || targetIdx < 0 || targetIdx >= sorted.length) return prev;
      [sorted[idx], sorted[targetIdx]] = [sorted[targetIdx], sorted[idx]];
      return sorted.map((b, i) => ({ ...b, order: i + 1 }));
    });
  }, []);

  const savePublication = useCallback(
    (pub: Publication) => {
      const existing = publications.find((p) => p.id === pub.id);
      if (existing && existing.kind === 'social' && existing.authorId !== currentUser.id) {
        pushToast(
          'Edição não permitida',
          'Apenas o autor pode editar uma publicação da Rede Social. Administradores e analistas podem apenas excluí-la.',
          'warning'
        );
        return;
      }
      const enriched: Publication = {
        ...pub,
        createdById: pub.createdById || existing?.createdById || currentUser.id,
      };
      const exists = Boolean(existing);
      setPublications((prev) => {
        const has = prev.some((p) => p.id === enriched.id);
        return has ? prev.map((p) => (p.id === enriched.id ? enriched : p)) : [enriched, ...prev];
      });
      if (enriched.kind === 'mural' || exists) {
        const displayedAuthor = employees.find((e) => e.id === enriched.authorId);
        const usedDifferentAccount = enriched.authorId !== currentUser.id;
        logAdminAction(
          enriched.status === 'publicado' && !exists ? 'publicar' : exists ? 'editar' : 'criar',
          'publicacoes',
          enriched.title,
          `${exists ? 'Editou' : enriched.status === 'publicado' ? 'Publicou' : 'Criou'} ${
            enriched.kind === 'mural' ? 'comunicado no Mural' : 'publicação na Rede Social'
          }${usedDifferentAccount ? ` usando a conta ${displayedAuthor?.name || 'institucional'}` : ''}.`,
          `Conta exibida: ${displayedAuthor?.name || currentUser.name} · Criado por: ${currentUser.name} · Status: ${enriched.status} · Prioridade: ${enriched.priority}`
        );
      }
      pushToast(
        enriched.status === 'publicado'
          ? 'Publicação no ar'
          : enriched.status === 'agendado'
          ? 'Publicação agendada'
          : 'Publicação salva',
        enriched.title
      );
    },
    [currentUser.id, currentUser.name, employees, logAdminAction, publications, pushToast]
  );

  const deletePublication = useCallback(
    (id: string) => {
      const target = publications.find((p) => p.id === id);
      setPublications((prev) => prev.filter((p) => p.id !== id));
      if (target?.kind === 'social') {
        const author = employees.find((e) => e.id === target.authorId);
        const isAuthorSelf = target.authorId === currentUser.id;
        const snippet = target.content.replace(/\s+/g, ' ').trim();
        const truncated = snippet.length > 220 ? `${snippet.slice(0, 220)}…` : snippet;
        const detailParts = [
          `Autor original: ${author?.name || 'Colaborador'}${author?.unit ? ` (${author.unit})` : ''}`,
          `Publicado em: ${target.publishedAt}`,
          `Conteúdo removido: "${truncated || target.title}"`,
        ];
        if (target.tags.length > 0) detailParts.push(`Hashtags: ${target.tags.join(' ')}`);
        if (target.coverImage) detailParts.push('Possuía imagem anexada.');
        if (target.comments.length > 0) detailParts.push(`Comentários no momento da remoção: ${target.comments.length}`);

        logAdminAction(
          'excluir',
          'publicacoes',
          `${author?.name || 'Colaborador'} · Rede Social`,
          isAuthorSelf
            ? 'Autor excluiu a própria publicação da Rede Social.'
            : `Removeu publicação de ${author?.name || 'colaborador'} (moderação da Rede Social).`,
          detailParts.join(' · '),
          true
        );
      } else {
        logAdminAction(
          'excluir',
          'publicacoes',
          target?.title || id,
          'Excluiu comunicado do Mural.'
        );
      }
      pushToast('Publicação excluída', 'O conteúdo foi removido e registrado na auditoria.');
    },
    [currentUser.id, employees, logAdminAction, publications, pushToast]
  );

  const toggleLikePublication = useCallback((id: string) => {
    setPublications((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const turningOff = p.likedByMe;
        const prevReaction = p.myReaction ?? (turningOff ? 'like' : null);
        const reactions = { ...(p.reactions || {}) };
        if (prevReaction) {
          reactions[prevReaction] = Math.max(0, (reactions[prevReaction] || 0) - 1);
        }
        if (!turningOff) {
          reactions.like = (reactions.like || 0) + 1;
        }
        return {
          ...p,
          likedByMe: !turningOff,
          myReaction: turningOff ? null : 'like',
          likes: turningOff ? Math.max(0, p.likes - 1) : p.likes + 1,
          reactions,
        };
      })
    );
  }, []);

  const reactToPublication = useCallback((id: string, reaction: ReactionType) => {
    setPublications((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const prevReaction = p.myReaction ?? (p.likedByMe ? 'like' : null);
        const reactions = { ...(p.reactions || {}) };
        const removingSame = prevReaction === reaction;

        if (prevReaction) {
          reactions[prevReaction] = Math.max(0, (reactions[prevReaction] || 0) - 1);
        }
        if (!removingSame) {
          reactions[reaction] = (reactions[reaction] || 0) + 1;
        }

        const wasActive = Boolean(prevReaction);
        const nowActive = !removingSame;
        const nextLikes =
          wasActive && !nowActive
            ? Math.max(0, p.likes - 1)
            : !wasActive && nowActive
            ? p.likes + 1
            : p.likes;

        return {
          ...p,
          likes: nextLikes,
          likedByMe: nowActive,
          myReaction: removingSame ? null : reaction,
          reactions,
        };
      })
    );
  }, []);

  const addCommentToPublication = useCallback(
    (id: string, text: string) => {
      if (!text.trim()) return;
      setPublications((prev) =>
        prev.map((p) =>
          p.id === id
            ? {
                ...p,
                comments: [
                  ...p.comments,
                  {
                    id: `c-${Date.now()}`,
                    authorId: currentUser.id,
                    text: text.trim(),
                    createdAt: 'Agora mesmo',
                  },
                ],
              }
            : p
        )
      );
      pushToast('Comentário enviado');
    },
    [currentUser.id, pushToast]
  );

  const confirmReadPublication = useCallback(
    (id: string) => {
      setPublications((prev) =>
        prev.map((p) =>
          p.id === id && !p.confirmedByIds.includes(currentUser.id)
            ? { ...p, confirmedByIds: [...p.confirmedByIds, currentUser.id] }
            : p
        )
      );
      pushToast('Leitura confirmada', 'Seu registro foi contabilizado no relatório do comunicado.');
    },
    [currentUser.id, pushToast]
  );

  const sharePublication = useCallback(
    (id: string) => {
      setPublications((prev) =>
        prev.map((p) => (p.id === id ? { ...p, shares: p.shares + 1 } : p))
      );
      pushToast('Link copiado', 'Publicação pronta para compartilhar internamente.');
    },
    [pushToast]
  );

  const saveDocument = useCallback(
    (doc: CorporateDocument) => {
      const exists = documents.some((d) => d.id === doc.id);
      setDocuments((prev) => {
        const has = prev.some((d) => d.id === doc.id);
        return has ? prev.map((d) => (d.id === doc.id ? doc : d)) : [doc, ...prev];
      });
      logAdminAction(
        exists ? 'editar' : 'criar',
        'documentos',
        `${doc.title} (${doc.version})`,
        exists ? 'Atualizou documento e/ou versão no painel administrativo.' : 'Enviou novo documento corporativo.',
        `Categoria: ${doc.category} · Formato: ${doc.format}`
      );
      pushToast('Documento salvo', `${doc.title} (${doc.version})`);
    },
    [documents, logAdminAction, pushToast]
  );

  const deleteDocument = useCallback(
    (id: string) => {
      const target = documents.find((d) => d.id === id);
      setDocuments((prev) => prev.filter((d) => d.id !== id));
      logAdminAction(
        'excluir',
        'documentos',
        target ? `${target.title} (${target.version})` : id,
        'Excluiu documento do repositório.'
      );
      pushToast('Documento excluído');
    },
    [documents, logAdminAction, pushToast]
  );

  const confirmReadDocument = useCallback(
    (id: string) => {
      setDocuments((prev) =>
        prev.map((d) =>
          d.id === id && !d.confirmedByIds.includes(currentUser.id)
            ? { ...d, confirmedByIds: [...d.confirmedByIds, currentUser.id] }
            : d
        )
      );
      pushToast('Leitura confirmada', 'Confirmação registrada com sucesso.');
    },
    [currentUser.id, pushToast]
  );

  const downloadDocument = useCallback(
    (id: string) => {
      const target = documents.find((d) => d.id === id);
      setDocuments((prev) =>
        prev.map((d) => (d.id === id ? { ...d, downloads: d.downloads + 1 } : d))
      );
      pushToast('Download iniciado', target ? `${target.title}.${target.format.toLowerCase()}` : undefined);
    },
    [documents, pushToast]
  );

  const saveEvent = useCallback(
    (evt: CorporateEvent) => {
      const exists = events.some((e) => e.id === evt.id);
      setEvents((prev) => {
        const has = prev.some((e) => e.id === evt.id);
        return has ? prev.map((e) => (e.id === evt.id ? evt : e)) : [evt, ...prev];
      });
      logAdminAction(
        exists ? 'editar' : 'criar',
        'eventos',
        evt.title,
        exists ? 'Editou evento na agenda corporativa.' : 'Criou evento na agenda corporativa.',
        `Data: ${evt.date} · ${evt.startTime}–${evt.endTime} · Local: ${evt.location}`
      );
      pushToast('Evento salvo', evt.title);
    },
    [events, logAdminAction, pushToast]
  );

  const deleteEvent = useCallback(
    (id: string) => {
      const target = events.find((e) => e.id === id);
      setEvents((prev) => prev.filter((e) => e.id !== id));
      logAdminAction('excluir', 'eventos', target?.title || id, 'Removeu evento da agenda.');
      pushToast('Evento removido');
    },
    [events, logAdminAction, pushToast]
  );

  const toggleEventRsvp = useCallback(
    (id: string) => {
      setEvents((prev) =>
        prev.map((e) => {
          if (e.id !== id) return e;
          const next = !e.confirmedByMe;
          return {
            ...e,
            confirmedByMe: next,
            attendeesCount: next ? e.attendeesCount + 1 : e.attendeesCount - 1,
          };
        })
      );
      pushToast('Presença atualizada', 'Seu status na agenda corporativa foi alterado.');
    },
    [pushToast]
  );

  const saveHoliday = useCallback(
    (holiday: HolidayItem) => {
      const exists = holidays.some((h) => h.id === holiday.id);
      setHolidays((prev) => {
        const has = prev.some((h) => h.id === holiday.id);
        return has
          ? prev.map((h) => (h.id === holiday.id ? holiday : h))
          : [...prev, holiday].sort((a, b) => a.date.localeCompare(b.date));
      });
      const modeText =
        holiday.operationMode === 'fechado'
          ? 'fechado'
          : holiday.operationMode === 'horario_especial'
          ? `horário especial${holiday.specialHours ? ` (${holiday.specialHours})` : ''}`
          : 'expediente normal';
      logAdminAction(
        exists ? 'editar' : 'criar',
        'feriados',
        `${holiday.title} (${holiday.date})`,
        `${exists ? 'Atualizou' : 'Cadastrou'} ${holiday.scope} com funcionamento: ${modeText}.`,
        holiday.dpNote || undefined
      );
      pushToast(
        'Calendário atualizado',
        `${holiday.title} (${holiday.operationMode === 'fechado' ? 'fechado' : holiday.operationMode === 'horario_especial' ? 'horário especial' : 'expediente normal'}) já reflete na agenda.`
      );
    },
    [holidays, logAdminAction, pushToast]
  );

  const deleteHoliday = useCallback(
    (id: string) => {
      const target = holidays.find((h) => h.id === id);
      setHolidays((prev) => prev.filter((h) => h.id !== id));
      logAdminAction(
        'excluir',
        'feriados',
        target ? `${target.title} (${target.date})` : id,
        'Removeu feriado/ponto facultativo do calendário.'
      );
      pushToast('Feriado removido', 'A data foi retirada do calendário corporativo.', 'info');
    },
    [holidays, logAdminAction, pushToast]
  );

  const addReservation = useCallback(
    (res: Omit<RoomReservation, 'id' | 'requesterId' | 'status'>) => {
      const conflict = reservations.find((r) => {
        if (r.roomId !== res.roomId || r.date !== res.date) return false;
        if (r.status === 'recusada') return false;
        return res.startTime < r.endTime && res.endTime > r.startTime;
      });
      if (conflict) {
        const room = MEETING_ROOMS.find((rm) => rm.id === res.roomId);
        pushToast(
          'Horário indisponível',
          `Já existe uma reserva ${conflict.status === 'confirmada' ? 'confirmada' : 'solicitada'} em ${room?.name || 'esta sala'} das ${conflict.startTime} às ${conflict.endTime} no mesmo dia.`,
          'warning'
        );
        return false;
      }
      const newRes: RoomReservation = {
        ...res,
        id: `res-${Date.now()}`,
        requesterId: currentUser.id,
        status: 'pendente',
        requestedAt: new Date().toISOString(),
      };
      setReservations((prev) => [newRes, ...prev]);
      pushToast(
        'Solicitação enviada',
        `${res.title} aguarda aprovação do DP para ${res.date} das ${res.startTime} às ${res.endTime}.`,
        'info'
      );
      return true;
    },
    [currentUser.id, pushToast, reservations]
  );

  const rejectReservation = useCallback(
    (id: string, reason: string) => {
      const target = reservations.find((r) => r.id === id);
      setReservations((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: 'recusada' as const, rejectReason: reason } : r))
      );
      logAdminAction(
        'status',
        'salas',
        target?.title || id,
        `Recusou reserva de sala. Motivo: ${reason}`
      );
      setNotifications((prev) => [
        {
          id: `ntf-${Date.now()}`,
          title: 'Reserva de sala recusada',
          subtitle: `"${target?.title || 'Reserva'}" — Motivo: ${reason}`,
          time: 'Agora',
          read: false,
          targetPage: 'agenda',
        },
        ...prev,
      ]);
      pushToast('Reserva recusada', reason ? `Motivo: ${reason}` : undefined, 'warning');
    },
    [logAdminAction, pushToast, reservations]
  );

  const updateReservationStatus = useCallback(
    (id: string, status: 'confirmada' | 'pendente') => {
      const target = reservations.find((r) => r.id === id);
      setReservations((prev) =>
        prev.map((r) =>
          r.id === id ? { ...r, status, rejectReason: undefined } : r
        )
      );
      logAdminAction(
        'status',
        'salas',
        target?.title || id,
        `Alterou status da reserva de sala para "${status}".`
      );
      pushToast('Reserva atualizada', `Status alterado para ${status}.`);
    },
    [logAdminAction, pushToast, reservations]
  );

  const deleteReservation = useCallback(
    (id: string) => {
      const target = reservations.find((r) => r.id === id);
      setReservations((prev) => prev.filter((r) => r.id !== id));
      logAdminAction('excluir', 'salas', target?.title || id, 'Cancelou reserva de sala.');
      pushToast('Reserva cancelada');
    },
    [logAdminAction, pushToast, reservations]
  );

  const saveCampaign = useCallback(
    (camp: CampaignItem) => {
      const existing = campaigns.find((c) => c.id === camp.id);
      setCampaigns((prev) => {
        const has = prev.some((c) => c.id === camp.id);
        return has ? prev.map((c) => (c.id === camp.id ? camp : c)) : [camp, ...prev];
      });
      const proclaimedNow = camp.winnerEmployeeId && camp.winnerEmployeeId !== existing?.winnerEmployeeId;
      if (proclaimedNow) {
        const podium = camp.podium?.length
          ? camp.podium
          : camp.winnerEmployeeId
          ? [
              {
                place: 1 as const,
                employeeId: camp.winnerEmployeeId,
                postId: camp.winnerPostId,
                prize: camp.prize,
              },
            ]
          : [];
        const names = podium
          .map((p) => {
            const emp = employees.find((e) => e.id === p.employeeId);
            return `${p.place}º ${emp?.name?.split(' ')[0] || 'Colaborador'}${p.prize ? ` (${p.prize})` : ''}`;
          })
          .join(' · ');
        setNotifications((prev) => [
          {
            id: `ntf-${Date.now()}`,
            title: camp.kind === 'sorteio' ? 'Resultado do sorteio' : 'Vencedor do concurso',
            subtitle: `${camp.title}${names ? ` — ${names}` : ''}`,
            time: 'Agora',
            read: false,
            targetPage: 'campanhas',
          },
          ...prev,
        ]);
      }
      logAdminAction(
        proclaimedNow ? 'vencedor' : existing ? 'editar' : 'criar',
        'campanhas',
        camp.title,
        proclaimedNow
          ? 'Proclamou vencedor oficial do concurso.'
          : existing
          ? 'Atualizou regras ou detalhes da campanha/concurso.'
          : `Criou ${camp.contestHashtag ? 'concurso no Feed' : camp.kind}.`,
        camp.contestHashtag ? `Hashtag: ${camp.contestHashtag} · Critério: ${camp.rankingCriteria || 'curtidas'}` : undefined
      );
      pushToast('Campanha salva', camp.title);
    },
    [campaigns, employees, logAdminAction, pushToast]
  );

  const updateCampaignStatus = useCallback(
    (id: string, status: CampaignItem['status']) => {
      const target = campaigns.find((c) => c.id === id);
      setCampaigns((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
      logAdminAction(
        status === 'encerrada' ? 'encerrar' : status === 'ativa' ? 'reabrir' : 'status',
        'campanhas',
        target?.title || id,
        `Alterou status da campanha para "${status}".`
      );
      const label =
        status === 'encerrada'
          ? 'Campanha encerrada'
          : status === 'ativa'
          ? 'Campanha reaberta'
          : 'Campanha agendada';
      const desc =
        status === 'encerrada'
          ? `${target?.title || 'A ação'} não aceita mais participações e já exibe o resultado final.`
          : target?.title;
      pushToast(label, desc, status === 'encerrada' ? 'warning' : 'success');
    },
    [campaigns, logAdminAction, pushToast]
  );

  const deleteCampaign = useCallback(
    (id: string) => {
      const target = campaigns.find((c) => c.id === id);
      setCampaigns((prev) => prev.filter((c) => c.id !== id));
      logAdminAction('excluir', 'campanhas', target?.title || id, 'Excluiu campanha/enquete.');
      pushToast('Campanha removida');
    },
    [campaigns, logAdminAction, pushToast]
  );

  const voteInCampaign = useCallback(
    (campaignId: string, optionId: string) => {
      const target = campaigns.find((c) => c.id === campaignId);
      if (!target || target.status !== 'ativa' || target.userParticipated) return;
      setCampaigns((prev) =>
        prev.map((c) => {
          if (c.id !== campaignId || !c.options || c.userParticipated || c.status !== 'ativa') return c;
          return {
            ...c,
            userParticipated: true,
            userVoteOptionId: optionId,
            participantsCount: c.participantsCount + 1,
            options: c.options.map((o) =>
              o.id === optionId ? { ...o, votes: o.votes + 1 } : o
            ),
          };
        })
      );
      pushToast('Voto registrado', 'Obrigado pela participação! Resultado atualizado em tempo real.');
    },
    [campaigns, pushToast]
  );

  const enterRaffle = useCallback(
    (campaignId: string) => {
      const target = campaigns.find((c) => c.id === campaignId);
      if (!target || target.status !== 'ativa' || target.userParticipated) return;
      const ticket = `VT-${Math.floor(1000 + Math.random() * 9000)}`;
      setCampaigns((prev) =>
        prev.map((c) =>
          c.id === campaignId && !c.userParticipated && c.status === 'ativa'
            ? {
                ...c,
                userParticipated: true,
                userTicket: ticket,
                participantsCount: c.participantsCount + 1,
                participants: [
                  ...(c.participants || []).filter((p) => p.employeeId !== loggedInUserId),
                  { employeeId: loggedInUserId, ticket },
                ],
              }
            : c
        )
      );
      pushToast('Participação confirmada', `Seu número da sorte é ${ticket}. Boa sorte!`);
    },
    [campaigns, loggedInUserId, pushToast]
  );

  const saveSystem = useCallback(
    (sys: CorporateSystem) => {
      const exists = systems.some((s) => s.id === sys.id);
      setSystems((prev) => {
        const has = prev.some((s) => s.id === sys.id);
        return has
          ? prev.map((s) => (s.id === sys.id ? sys : s))
          : [...prev, { ...sys, order: prev.length + 1 }];
      });
      logAdminAction(
        exists ? 'editar' : 'criar',
        'sistemas',
        sys.name,
        exists ? 'Atualizou atalho/integração na Central de Sistemas.' : 'Cadastrou novo sistema na Central.',
        `Categoria: ${sys.category} · SSO: ${sys.ssoEnabled ? 'Sim' : 'Não'}`
      );
      pushToast('Sistema salvo', sys.name);
    },
    [logAdminAction, pushToast, systems]
  );

  const deleteSystem = useCallback(
    (id: string) => {
      const target = systems.find((s) => s.id === id);
      setSystems((prev) => prev.filter((s) => s.id !== id));
      logAdminAction('excluir', 'sistemas', target?.name || id, 'Removeu sistema da Central.');
      pushToast('Sistema removido');
    },
    [logAdminAction, pushToast, systems]
  );

  const toggleFavoriteSystem = useCallback((id: string) => {
    setSystems((prev) =>
      prev.map((s) => (s.id === id ? { ...s, favorite: !s.favorite } : s))
    );
  }, []);

  const launchSystem = useCallback(
    (id: string) => {
      const sys = systems.find((s) => s.id === id);
      setSystems((prev) =>
        prev.map((s) => (s.id === id ? { ...s, clicks: s.clicks + 1 } : s))
      );
      if (sys) {
        pushToast(
          `Acessando ${sys.name}`,
          sys.ssoEnabled
            ? 'Autenticação Single Sign-On (SSO) simulada com sucesso.'
            : 'Redirecionando para o portal externo em ambiente seguro.',
          'info'
        );
      }
    },
    [systems, pushToast]
  );

  const moveSystem = useCallback((id: string, direction: 'up' | 'down') => {
    setSystems((prev) => {
      const sorted = [...prev].sort((a, b) => a.order - b.order);
      const idx = sorted.findIndex((s) => s.id === id);
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (idx < 0 || targetIdx < 0 || targetIdx >= sorted.length) return prev;
      [sorted[idx], sorted[targetIdx]] = [sorted[targetIdx], sorted[idx]];
      return sorted.map((s, i) => ({ ...s, order: i + 1 }));
    });
  }, []);

  const updateWidget = useCallback(
    (id: HomepageWidgetId, patch: Partial<HomepageWidgetConfig>) => {
      const target = homepageWidgets.find((w) => w.id === id);
      setHomepageWidgets((prev) =>
        prev.map((w) => (w.id === id ? { ...w, ...patch } : w))
      );
      logAdminAction(
        'editar',
        'personalizacao',
        target?.title || id,
        'Atualizou widget da página inicial.',
        `Campos alterados: ${Object.keys(patch).join(', ')}`
      );
    },
    [homepageWidgets, logAdminAction]
  );

  const moveWidget = useCallback((id: HomepageWidgetId, direction: 'up' | 'down') => {
    setHomepageWidgets((prev) => {
      const sorted = [...prev].sort((a, b) => a.order - b.order);
      const idx = sorted.findIndex((w) => w.id === id);
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (idx < 0 || targetIdx < 0 || targetIdx >= sorted.length) return prev;
      [sorted[idx], sorted[targetIdx]] = [sorted[targetIdx], sorted[idx]];
      return sorted.map((w, i) => ({ ...w, order: i + 1 }));
    });
  }, []);

  const submitApprovalRequest = useCallback(
    (req: Omit<ApprovalRequest, 'id' | 'requestedById' | 'createdAt'>) => {
      const now = new Date();
      const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const newReq: ApprovalRequest = {
        ...req,
        id: `req-${Date.now()}`,
        requestedById: currentUser.id,
        createdAt: `Hoje, ${time}`,
      };
      setApprovalRequests((prev) => [newReq, ...prev]);
      pushToast(
        'Enviado para aprovação',
        'O Gestor do DP foi notificado e validará antes da publicação.',
        'info'
      );
    },
    [currentUser.id, pushToast]
  );

  const approveRequest = useCallback(
    (id: string) => {
      const req = approvalRequests.find((r) => r.id === id);
      if (!req) return;
      if (req.type === 'banner' && req.bannerPayload) {
        const banner = req.bannerPayload;
        setBanners((prev) => {
          const exists = prev.some((b) => b.id === banner.id);
          return exists
            ? prev.map((b) => (b.id === banner.id ? banner : b))
            : [...prev, { ...banner, order: prev.length + 1 }];
        });
      }
      if (req.type === 'layout' && req.widgetPayload) {
        setHomepageWidgets(req.widgetPayload);
      }
      setApprovalRequests((prev) => prev.filter((r) => r.id !== id));
      logAdminAction(
        'aprovar',
        'aprovacoes',
        req.title,
        `Aprovou solicitação pendente de ${req.type}.`,
        req.summary
      );
      pushToast('Solicitação aprovada', `"${req.title}" já está aplicado no portal.`);
    },
    [approvalRequests, logAdminAction, pushToast]
  );

  const rejectRequest = useCallback(
    (id: string, reason?: string) => {
      const req = approvalRequests.find((r) => r.id === id);
      setApprovalRequests((prev) => prev.filter((r) => r.id !== id));
      if (req) {
        logAdminAction(
          'rejeitar',
          'aprovacoes',
          req.title,
          `Devolveu solicitação pendente de ${req.type}.`,
          reason ? `Motivo: ${reason}` : undefined
        );
        pushToast(
          'Solicitação devolvida',
          reason ? `${req.title} — Motivo: ${reason}` : `${req.title} foi removida da fila.`,
          'warning'
        );
      }
    },
    [approvalRequests, logAdminAction, pushToast]
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const formatNowTime = () => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  };

  const appendMessageToParticipant = useCallback(
    (participantId: string, text: string) => {
      const clean = text.trim();
      if (!clean) return null;
      const time = formatNowTime();
      const newMsg = {
        id: `cm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        senderId: currentUser.id,
        text: clean,
        time,
      };
      const existingOuter = conversations.find((c) => c.participantId === participantId);
      const targetConvId = existingOuter?.id || `conv-${participantId}`;
      setConversations((prev) => {
        const existing = prev.find((c) => c.participantId === participantId);
        if (existing) {
          const updated: Conversation = {
            ...existing,
            unreadCount: 0,
            messages: [...existing.messages, newMsg],
          };
          return [updated, ...prev.filter((c) => c.id !== existing.id)];
        }
        const created: Conversation = {
          id: targetConvId,
          participantId,
          unreadCount: 0,
          messages: [newMsg],
        };
        return [created, ...prev];
      });
      setMessages((prev) => [
        {
          id: `m-${Date.now()}`,
          senderId: participantId,
          preview: `Você: ${clean}`,
          time,
          unread: false,
        },
        ...prev.filter((m) => m.senderId !== participantId),
      ]);
      return targetConvId;
    },
    [conversations, currentUser.id]
  );

  const markConversationRead = useCallback((conversationId: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === conversationId ? { ...c, unreadCount: 0 } : c))
    );
  }, []);

  const openChatWithEmployee = useCallback(
    (employeeId: string) => {
      if (employeeId === currentUser.id) return;
      const existing = conversations.find((c) => c.participantId === employeeId);
      let nextId = existing?.id || `conv-${employeeId}`;
      if (existing) {
        setConversations((prev) =>
          prev.map((c) => (c.id === existing.id ? { ...c, unreadCount: 0 } : c))
        );
      } else {
        const created: Conversation = {
          id: nextId,
          participantId: employeeId,
          unreadCount: 0,
          messages: [],
        };
        setConversations((prev) => [created, ...prev]);
      }
      setSelectedConversationId(nextId);
      setWorkspaceState('portal');
      setPortalPage('mensagens');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [conversations, currentUser.id]
  );

  const sendChatMessage = useCallback(
    (conversationId: string, text: string) => {
      const clean = text.trim();
      if (!clean) return;
      const time = formatNowTime();
      const newMsg = {
        id: `cm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        senderId: currentUser.id,
        text: clean,
        time,
      };
      setConversations((prev) => {
        const existing = prev.find((c) => c.id === conversationId);
        if (!existing) return prev;
        const updated: Conversation = {
          ...existing,
          unreadCount: 0,
          messages: [...existing.messages, newMsg],
        };
        return [updated, ...prev.filter((c) => c.id !== conversationId)];
      });
    },
    [currentUser.id]
  );

  const sendMessageToEmployee = useCallback(
    (recipientId: string, text: string) => {
      const recipient = employees.find((e) => e.id === recipientId);
      if (!recipient || !text.trim()) return;
      const convId = appendMessageToParticipant(recipientId, text);
      if (convId) setSelectedConversationId(convId);
      pushToast('Mensagem enviada', `Enviada para ${recipient.name}.`);
    },
    [appendMessageToParticipant, employees, pushToast]
  );

  const sendBirthdayWish = useCallback(
    (employeeId: string, text: string) => {
      const recipient = employees.find((e) => e.id === employeeId);
      if (!recipient || !text.trim()) return;
      const convId = appendMessageToParticipant(employeeId, `Parabéns! ${text.trim()}`);
      if (convId) setSelectedConversationId(convId);
      pushToast('Parabéns enviados', `Sua mensagem chegou para ${recipient.name}.`);
    },
    [appendMessageToParticipant, employees, pushToast]
  );

  return (
    <IntranetContext.Provider
      value={{
        workspace,
        setWorkspace,
        portalPage,
        setPortalPage,
        adminPage,
        setAdminPage,
        selectedProfileId,
        openEmployeeProfile,
        currentUserRole,
        switchUserRole,
        currentUser,
        canAccessAdmin,
        isFullAdmin,
        canAccessManagerArea,
        isAuthenticated,
        loginWithCredentials,
        logout,
        findEmployeeByActivationToken,
        activateAccount,
        getActivationLink,
        regenerateActivationToken,
        activationPreviewToken,
        openActivationPreview,
        clearActivationPreview,
        portalConfig: effectivePortalConfig,
        unitThemeEnabled,
        setUnitThemeEnabled,
        updatePortalConfig,
        addFeedTopic,
        toggleFeedTopic,
        deleteFeedTopic,
        hashtagSuggestions,
        registerHashtags,
        promoteHashtagSuggestion,
        dismissHashtagSuggestion,
        activeSocialHashtag,
        setActiveSocialHashtag,
        agendaFocusEventId,
        setAgendaFocusEventId,
        employees,
        addEmployee,
        updateEmployee,
        saveEmployeeVacation,
        toggleEmployeeActive,
        offboardEmployee,
        banners,
        saveBanner,
        deleteBanner,
        moveBanner,
        publications,
        savePublication,
        deletePublication,
        toggleLikePublication,
        reactToPublication,
        addCommentToPublication,
        confirmReadPublication,
        sharePublication,
        documents,
        saveDocument,
        deleteDocument,
        confirmReadDocument,
        downloadDocument,
        events,
        saveEvent,
        deleteEvent,
        toggleEventRsvp,
        holidays,
        saveHoliday,
        deleteHoliday,
        reservations,
        addReservation,
        updateReservationStatus,
        rejectReservation,
        deleteReservation,
        campaigns,
        saveCampaign,
        updateCampaignStatus,
        deleteCampaign,
        voteInCampaign,
        enterRaffle,
        systems,
        saveSystem,
        deleteSystem,
        toggleFavoriteSystem,
        launchSystem,
        moveSystem,
        homepageWidgets,
        updateWidget,
        moveWidget,
        approvalRequests,
        submitApprovalRequest,
        approveRequest,
        rejectRequest,
        auditLogs,
        runAutomatedCelebrations,
        notifications,
        markAllNotificationsRead,
        markNotificationRead,
        messages,
        conversations,
        selectedConversationId,
        setSelectedConversationId,
        openChatWithEmployee,
        sendChatMessage,
        markConversationRead,
        sendMessageToEmployee,
        sendBirthdayWish,
        toasts,
        pushToast,
        dismissToast,
        onboardingTourOpen,
        openOnboardingTour,
        closeOnboardingTour,
        getEmployeeById,
      }}
    >
      {children}
    </IntranetContext.Provider>
  );
};

export function useIntranet() {
  const ctx = useContext(IntranetContext);
  if (!ctx) throw new Error('useIntranet must be used within IntranetProvider');
  return ctx;
}
