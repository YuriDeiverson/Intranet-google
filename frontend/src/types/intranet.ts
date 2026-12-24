export type UserRole = 'colaborador' | 'gestor' | 'analista_dp' | 'administrador';

export type WorkspaceMode = 'portal' | 'admin';

export type PortalPage =
  | 'inicio'
  | 'mural'
  | 'social'
  | 'documentos'
  | 'agenda'
  | 'colaboradores'
  | 'campanhas'
  | 'sistemas'
  | 'gestor'
  | 'mensagens'
  | 'perfil';

export type AdminPage =
  | 'dashboard'
  | 'publicacoes'
  | 'personalizacao'
  | 'banners'
  | 'documentos'
  | 'colaboradores'
  | 'eventos'
  | 'campanhas'
  | 'sistemas'
  | 'configuracoes'
  | 'relatorios'
  | 'auditoria';

export interface Employee {
  id: string;
  name: string;
  role: string;
  accessRole: UserRole;
  unit: string;
  department: string;
  sector: string;
  shift: 'Comercial' | 'Manhã' | 'Tarde' | 'Noite';
  email: string;
  extension: string;
  phone: string;
  managerId: string | null;
  hireDate: string; // YYYY-MM-DD
  tenureLabel: string;
  birthday: string; // MM-DD
  birthdayLabel: string;
  bio: string;
  avatarUrl?: string;
  initials: string;
  avatarTone: string;
  active: boolean;
  probationEndsAt?: string;
  nextVacation?: string;
  vacationStart?: string; // YYYY-MM-DD
  vacationEnd?: string; // YYYY-MM-DD
  achievements: EmployeeAchievement[];
  username?: string;
  password?: string;
  accountStatus?: 'pendente' | 'ativada';
  activationToken?: string;
  isInstitutional?: boolean;
  workMode?: 'Presencial' | 'Híbrido' | 'Remoto';
  shirtSize?: 'PP' | 'P' | 'M' | 'G' | 'GG' | 'XG';
  hobbies?: string;
  skills?: string;
  emergencyContact?: string;
  offboardingReason?: string;
  offboardingDate?: string;
  offboardingNote?: string;
  offboardedBy?: string;
}

export interface EmployeeAchievement {
  id: string;
  title: string;
  date: string;
  description: string;
  kind?: 'certificado' | 'reconhecimento' | 'conquista';
  fileName?: string;
}

export type PostCategory =
  | 'Comunicado Institucional'
  | 'Notícia'
  | 'Campanha Interna'
  | 'Resultados e Metas'
  | 'Evento Corporativo'
  | 'Comunicado Urgente'
  | 'Vídeo da Diretoria'
  | 'Destaque da Semana';

export type SocialPostType =
  | 'comum'
  | 'reconhecimento'
  | 'boas_vindas'
  | 'conquista'
  | 'institucional'
  | 'concurso';

export interface FeedTopic {
  id: string;
  label: string;
  hashtag: string;
  description: string;
  color: string;
  active: boolean;
  createdByDp?: boolean;
}

export interface HashtagSuggestion {
  tag: string;
  count: number;
  lastUsedAt: string;
}

export type PublicationStatus =
  | 'rascunho'
  | 'aguardando_aprovacao'
  | 'agendado'
  | 'publicado'
  | 'arquivado';

export interface AudienceSegmentation {
  scope: 'all' | 'custom';
  units: string[];
  departments: string[];
  roles: string[];
  shifts: string[];
  employeeIds?: string[];
}

export interface CommentItem {
  id: string;
  authorId: string;
  text: string;
  createdAt: string;
}

export type ReactionType = 'like' | 'aplausos' | 'fogo' | 'festa';

export interface Publication {
  id: string;
  title: string;
  subtitle: string;
  content: string;
  kind: 'mural' | 'social';
  category: PostCategory;
  socialType?: SocialPostType;
  topicId?: string;
  authorId: string;
  createdById?: string;
  isAutomated?: boolean;
  recognizedEmployeeId?: string;
  createdAt: string;
  publishedAt: string;
  status: PublicationStatus;
  priority: 'normal' | 'alta' | 'urgente';
  featured: boolean;
  requiresReadConfirmation: boolean;
  confirmedByIds: string[];
  coverImage?: string;
  videoDuration?: string;
  tags: string[];
  audience: AudienceSegmentation;
  likes: number;
  likedByMe: boolean;
  reactions?: Partial<Record<ReactionType, number>>;
  myReaction?: ReactionType | null;
  shares: number;
  views: number;
  comments: CommentItem[];
  attachmentName?: string;
}

export interface BannerItem {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  tabletImageUrl?: string;
  mobileImageUrl?: string;
  linkLabel: string;
  targetPage: PortalPage;
  targetEventId?: string;
  startDate: string;
  endDate: string;
  active: boolean;
  order: number;
}

export type DocumentCategory =
  | 'Manual do Colaborador'
  | 'Código de Ética'
  | 'Dress Code'
  | 'Política de Benefícios'
  | 'Política de Day Off'
  | 'Documentos de Gestão'
  | 'Formulários'
  | 'Solicitações Internas'
  | 'Contratos e Termos Individuais';

export interface DocumentVersion {
  version: string;
  date: string;
  author: string;
  summary: string;
}

export interface CorporateDocument {
  id: string;
  title: string;
  category: DocumentCategory;
  description: string;
  updatedAt: string;
  version: string;
  format: 'PDF' | 'DOCX' | 'XLSX';
  size: string;
  mandatory: boolean;
  requiresReadConfirmation: boolean;
  confirmedByIds: string[];
  downloads: number;
  history: DocumentVersion[];
  audience?: AudienceSegmentation;
}

export type EventCategory =
  | 'Treinamento'
  | 'Campanha'
  | 'Reunião'
  | 'Evento Interno'
  | 'Data Comemorativa';

export interface CorporateEvent {
  id: string;
  title: string;
  category: EventCategory;
  date: string; // YYYY-MM-DD
  startTime: string;
  endTime: string;
  location: string;
  unit: string;
  description: string;
  organizer: string;
  attendeesCount: number;
  confirmedByMe: boolean;
  audienceLabel: string;
}

export type HolidayScope = 'nacional' | 'estadual' | 'municipal' | 'facultativo';

export type OperationMode = 'fechado' | 'horario_especial' | 'normal';

export interface HolidayItem {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  scope: HolidayScope;
  states: string[]; // [] = todos os estados
  cities: string[]; // [] = todas as cidades
  affectedUnits: string[]; // [] = todas as unidades compatíveis com estado/cidade
  operationMode: OperationMode;
  specialHours?: string;
  dpNote?: string;
  publishedByDp: boolean;
}

export interface MeetingRoom {
  id: string;
  name: string;
  unit: string;
  capacity: number;
  resources: string[];
}

export interface RoomReservation {
  id: string;
  roomId: string;
  date: string;
  startTime: string;
  endTime: string;
  title: string;
  requesterId: string;
  status: 'confirmada' | 'pendente' | 'recusada';
  requestedAt?: string;
  rejectReason?: string;
}

export interface PollOption {
  id: string;
  label: string;
  votes: number;
}

export type CampaignKind = 'enquete' | 'campanha' | 'votacao' | 'sorteio';

export type ContestRankingCriteria =
  | 'curtidas'
  | 'curtidas_comentarios'
  | 'engajamento_total';

export interface CampaignItem {
  id: string;
  kind: CampaignKind;
  title: string;
  description: string;
  imageUrl?: string;
  startDate: string;
  endDate: string;
  drawDate?: string;
  status: 'ativa' | 'encerrada' | 'agendada';
  audienceLabel: string;
  participantsCount: number;
  userParticipated: boolean;
  userVoteOptionId?: string;
  userTicket?: string;
  options?: PollOption[];
  prize?: string;
  contestHashtag?: string; // Ex.: '#CarnavalJRCA2027' -> vincula posts com foto no feed e ranking
  rulesText?: string;
  featured?: boolean;
  rankingCriteria?: ContestRankingCriteria;
  showRanking?: boolean;
  requirePhoto?: boolean;
  maxEntriesPerUser?: number;
  winnerPostId?: string;
  winnerEmployeeId?: string;
  winnerCount?: number; // 1–3 lugares
  prize2?: string;
  prize3?: string;
  podium?: PodiumEntry[];
  participants?: RaffleParticipant[];
}

export interface RaffleParticipant {
  employeeId: string;
  ticket: string; // número da sorte, ex.: 'VT-4821'
}

export interface PodiumEntry {
  place: 1 | 2 | 3;
  employeeId: string;
  postId?: string;
  prize?: string;
  ticket?: string;
}

export interface CorporateSystem {
  id: string;
  name: string;
  description: string;
  category: 'Pessoas e RH' | 'Operações' | 'Gestão e Dados' | 'Suporte';
  url: string;
  iconKey:
    | 'users'
    | 'cloud'
    | 'briefcase'
    | 'id-card'
    | 'layers'
    | 'bar-chart'
    | 'graduation-cap'
    | 'headphones';
  ssoEnabled: boolean;
  favorite: boolean;
  active: boolean;
  clicks: number;
  order: number;
}

export type HomepageWidgetId =
  | 'banner'
  | 'comunicados'
  | 'feed_social'
  | 'aniversariantes'
  | 'tempo_empresa'
  | 'novos_colaboradores'
  | 'eventos'
  | 'campanhas'
  | 'sistemas'
  | 'avisos_gestor';

export interface HomepageWidgetConfig {
  id: HomepageWidgetId;
  title: string;
  description: string;
  column: 'full' | 'main' | 'side';
  enabled: boolean;
  order: number;
  maxItems: number;
  audience: string;
}

export interface StoreMetadata {
  phone?: string;
  hours?: string;
  manager?: string;
  address?: string;
}

export interface AutoCelebrateConfig {
  enabled: boolean;
  autoBirthday: boolean;
  autoTenure: boolean;
  autoWelcome: boolean;
  accountId: string;
  birthdayTemplateImage: string;
  birthdayTemplateText: string;
  tenureTemplateImage: string;
  tenureTemplateText: string;
  welcomeTemplateImage: string;
  welcomeTemplateText: string;
}

export interface PortalConfig {
  companyName: string;
  portalName: string;
  accentColor: string;
  secondaryAccentColor: string;
  darkAccentMode: boolean;
  requireApprovalForPosts: boolean;
  allowEmployeeSocialPosts: boolean;
  allowFeedMentions: boolean;
  allowAnonymousPolls: boolean;
  emailDigestEnabled: boolean;
  pushMobileEnabled: boolean;
  holidayAlertHoursBefore: number;
  mandatoryDocReminderDays: number;
  sessionTimeoutMinutes: number;
  enforce2FAForDP: boolean;
  allowedEmailDomain: string;
  maintenanceMode: boolean;
  ssoProvider: 'Microsoft 365' | 'Google Workspace' | 'Okta / SAML' | 'Desativado';
  erpIntegrationEnabled: boolean;
  webhookUrl: string;
  portalTagline: string;
  brandLogoUrl?: string;
  modules: {
    social: boolean;
    campaigns: boolean;
    rooms: boolean;
    messages: boolean;
    birthdays: boolean;
    systems: boolean;
  };
  units: string[];
  departments: string[];
  categories: PostCategory[];
  feedTopics: FeedTopic[];
  storeMetadata: Record<string, StoreMetadata>;
  autoCelebrate?: AutoCelebrateConfig;
}

export interface NotificationItem {
  id: string;
  title: string;
  subtitle: string;
  time: string;
  read: boolean;
  targetPage: PortalPage;
}

export interface MessageItem {
  id: string;
  senderId: string;
  preview: string;
  time: string;
  unread: boolean;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  time: string;
}

export interface Conversation {
  id: string;
  participantId: string;
  unreadCount: number;
  messages: ChatMessage[];
}

export interface ApprovalRequest {
  id: string;
  type: 'banner' | 'layout';
  title: string;
  summary: string;
  requestedById: string;
  createdAt: string;
  bannerPayload?: BannerItem;
  widgetPayload?: HomepageWidgetConfig[];
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'success' | 'info' | 'warning';
}

export type AuditAction =
  | 'criar'
  | 'editar'
  | 'excluir'
  | 'publicar'
  | 'aprovar'
  | 'rejeitar'
  | 'encerrar'
  | 'reabrir'
  | 'status'
  | 'configuracao'
  | 'vencedor';

export type AuditModule =
  | 'publicacoes'
  | 'documentos'
  | 'campanhas'
  | 'topicos'
  | 'eventos'
  | 'feriados'
  | 'salas'
  | 'colaboradores'
  | 'banners'
  | 'personalizacao'
  | 'sistemas'
  | 'configuracoes'
  | 'aprovacoes';

export interface AuditLogEntry {
  id: string;
  timestamp: string; // YYYY-MM-DD HH:mm
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: AuditAction;
  module: AuditModule;
  targetLabel: string;
  summary: string;
  details?: string;
}

