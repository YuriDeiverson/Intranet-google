import React, { useState } from 'react';
import {
  ArrowLeft,
  Award,
  Building2,
  Calendar,
  Camera,
  FileBadge2,
  Heart,
  Mail,
  MessageSquare,
  Paperclip,
  Pencil,
  Phone,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  UploadCloud,
  UserCheck,
} from 'lucide-react';
import { useIntranet } from '../../context/IntranetContext';
import { EmployeeAchievement, Publication } from '../../types/intranet';
import { Avatar } from '../shared/Avatar';
import { Modal } from '../shared/Modal';
import { getUnitAccent } from '../../utils/unitTheme';

export const ProfilePage: React.FC = () => {
  const {
    selectedProfileId,
    employees,
    publications,
    currentUser,
    canAccessAdmin,
    portalConfig,
    setPortalPage,
    getEmployeeById,
    openEmployeeProfile,
    sendMessageToEmployee,
    updateEmployee,
    savePublication,
    deletePublication,
    pushToast,
  } = useIntranet();

  const employee = getEmployeeById(selectedProfileId) || employees[0];
  const isOwnProfile = employee.id === currentUser.id;
  const profileFields = [employee.avatarUrl, employee.bio, employee.hobbies, employee.skills];
  const profileProgress = Math.round(profileFields.filter((value) => value?.trim()).length / profileFields.length * 100);
  const canManagePosts = isOwnProfile || canAccessAdmin;
  const manager = employee.managerId ? getEmployeeById(employee.managerId) : undefined;
  const authoredPosts = publications.filter(
    (p) => p.authorId === employee.id && p.status === 'publicado'
  );

  // Message modal (only when viewing someone else)
  const [msgModalOpen, setMsgModalOpen] = useState(false);
  const [msgText, setMsgText] = useState('');

  // Bio & optional personal details modal
  const [bioModalOpen, setBioModalOpen] = useState(false);
  const [bioDraft, setBioDraft] = useState('');
  const [hobbiesDraft, setHobbiesDraft] = useState('');
  const [skillsDraft, setSkillsDraft] = useState('');
  const [emergencyDraft, setEmergencyDraft] = useState('');

  // Profile photo modal
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [photoDraft, setPhotoDraft] = useState<string | undefined>(undefined);
  const [photoDirty, setPhotoDirty] = useState(false);

  // Achievement / certificate modal
  const [achModalOpen, setAchModalOpen] = useState(false);
  const [editingAchId, setEditingAchId] = useState<string | null>(null);
  const [achForm, setAchForm] = useState<{
    kind: NonNullable<EmployeeAchievement['kind']>;
    title: string;
    date: string;
    description: string;
    fileName: string;
  }>({
    kind: 'certificado',
    title: '',
    date: 'Dez 2026',
    description: '',
    fileName: '',
  });
  const [achPublishToFeed, setAchPublishToFeed] = useState(true);
  const [achFeedMessage, setAchFeedMessage] = useState('');

  // Post edit & delete modals
  const [editingPost, setEditingPost] = useState<Publication | null>(null);
  const [deletePostTarget, setDeletePostTarget] = useState<Publication | null>(null);

  const openBioEditor = () => {
    setBioDraft(employee.bio);
    setHobbiesDraft(employee.hobbies || '');
    setSkillsDraft(employee.skills || '');
    setEmergencyDraft(employee.emergencyContact || '');
    setBioModalOpen(true);
  };

  const handleSaveBio = () => {
    updateEmployee(employee.id, {
      bio: bioDraft.trim() || employee.bio,
      hobbies: hobbiesDraft.trim(),
      skills: skillsDraft.trim(),
      emergencyContact: emergencyDraft.trim(),
    });
    setBioModalOpen(false);
  };

  const openPhotoModal = () => {
    setPhotoDraft(employee.avatarUrl);
    setPhotoDirty(false);
    setPhotoModalOpen(true);
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      pushToast('Formato inválido', 'Escolha uma imagem JPG, PNG ou WEBP.', 'warning');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      pushToast('Arquivo muito grande', 'A foto deve ter no máximo 5 MB.', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDraft(reader.result);
        setPhotoDirty(true);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSavePhoto = () => {
    updateEmployee(employee.id, { avatarUrl: photoDraft });
    setPhotoModalOpen(false);
    setPhotoDirty(false);
  };

  const openNewAchievement = () => {
    setEditingAchId(null);
    setAchForm({
      kind: 'certificado',
      title: '',
      date: 'Dez 2026',
      description: '',
      fileName: '',
    });
    setAchPublishToFeed(true);
    setAchFeedMessage('');
    setAchModalOpen(true);
  };

  const openEditAchievement = (ach: EmployeeAchievement) => {
    setEditingAchId(ach.id);
    setAchForm({
      kind: ach.kind || 'conquista',
      title: ach.title,
      date: ach.date,
      description: ach.description,
      fileName: ach.fileName || '',
    });
    setAchPublishToFeed(false);
    setAchFeedMessage('');
    setAchModalOpen(true);
  };

  const handleSaveAchievement = () => {
    if (!achForm.title.trim()) return;
    const item: EmployeeAchievement = {
      id: editingAchId || `ach-${Date.now()}`,
      kind: achForm.kind,
      title: achForm.title.trim(),
      date: achForm.date.trim() || 'Dez 2026',
      description: achForm.description.trim(),
      fileName: achForm.fileName.trim() || undefined,
    };
    const nextList = editingAchId
      ? employee.achievements.map((a) => (a.id === editingAchId ? item : a))
      : [item, ...employee.achievements];
    updateEmployee(employee.id, { achievements: nextList });

    if (!editingAchId && isOwnProfile && achPublishToFeed) {
      const feedText = achFeedMessage.trim() || item.description || item.title;
      savePublication({
        id: `soc-${Date.now()}`,
        title: item.title,
        subtitle: '',
        content: feedText,
        kind: 'social',
        category: 'Destaque da Semana',
        socialType: 'conquista',
        authorId: currentUser.id,
        createdAt: new Date().toISOString().slice(0, 10),
        publishedAt: new Date().toISOString().slice(0, 10),
        status: 'publicado',
        priority: 'normal',
        featured: false,
        requiresReadConfirmation: false,
        confirmedByIds: [],
        tags: [],
        audience: { scope: 'all', units: [], departments: [], roles: [], shifts: [] },
        likes: 0,
        likedByMe: false,
        shares: 0,
        views: 1,
        comments: [],
      });
      pushToast('Publicado no feed', 'Sua conquista já aparece na Rede Social.', 'success');
    }
    setAchModalOpen(false);
  };

  const handleRemoveAchievement = (achId: string) => {
    const nextList = employee.achievements.filter((a) => a.id !== achId);
    updateEmployee(employee.id, { achievements: nextList });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAchForm((prev) => ({ ...prev, fileName: file.name }));
    pushToast('Arquivo anexado', `${file.name} pronto para salvar no perfil.`, 'info');
  };

  const kindLabel: Record<NonNullable<EmployeeAchievement['kind']>, string> = {
    certificado: 'Certificado',
    reconhecimento: 'Reconhecimento',
    conquista: 'Conquista',
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <button
        type="button"
        onClick={() => setPortalPage('colaboradores')}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Voltar ao diretório</span>
      </button>

      {/* Profile Header Card */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="h-32 flex items-start justify-end p-5" style={{ background: `linear-gradient(115deg, #0a1220, ${getUnitAccent(employee.unit)})` }}>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/20 px-3 py-1.5 text-xs font-medium text-white"><Award className="h-4 w-4" />{employee.tenureLabel} de história</span>
        </div>
        <div className="px-4 sm:px-6 pb-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pt-3.5">
            <div className="flex items-start gap-3 sm:gap-4 min-w-0">
              <div className="relative -mt-12 sm:-mt-14 rounded-full p-1 bg-white shrink-0">
                {isOwnProfile ? (
                  <button
                    type="button"
                    onClick={openPhotoModal}
                    title="Alterar foto de perfil"
                    aria-label="Alterar foto de perfil"
                    className="group relative block rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                  >
                    <Avatar employee={employee} size="xl" />
                    <span className="absolute inset-0 rounded-full bg-slate-900/0 group-hover:bg-slate-900/35 transition-colors flex items-center justify-center">
                      <Camera className="h-5 w-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                    </span>
                    <span
                      className="absolute bottom-0 right-0 h-7 w-7 rounded-full border-2 border-white text-white flex items-center justify-center shadow-sm"
                      style={{ backgroundColor: portalConfig.accentColor }}
                    >
                      <Camera className="h-3.5 w-3.5" />
                    </span>
                  </button>
                ) : (
                  <Avatar employee={employee} size="xl" />
                )}
              </div>
              <div className="min-w-0">
                <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 leading-tight truncate">
                  {employee.name}
                </h1>
                <p className="text-sm text-slate-600 mt-0.5 truncate">{employee.role}</p>
              </div>
            </div>

            {isOwnProfile ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={openBioEditor}
                  className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>Editar perfil</span>
                </button>
                <button
                  type="button"
                  onClick={openNewAchievement}
                  className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold text-white hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                  style={{ backgroundColor: portalConfig.accentColor }}
                >
                  <UploadCloud className="h-3.5 w-3.5" />
                  <span>Enviar certificado</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setMsgModalOpen(true)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white whitespace-nowrap shrink-0"
                style={{ backgroundColor: portalConfig.accentColor }}
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Enviar mensagem</span>
              </button>
            )}
          </div>

          {/* Bio */}
          {isOwnProfile && <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between gap-3 text-sm"><span className="font-medium text-slate-700">Seu perfil, suas conexões</span><span className="font-semibold tabular-nums text-slate-900">{profileProgress}%</span></div>
            <div role="progressbar" aria-label="Perfil completo" aria-valuemin={0} aria-valuemax={100} aria-valuenow={profileProgress} className="h-1.5 bg-slate-200 rounded-full overflow-hidden mt-3"><div className="h-full rounded-full" style={{ width: `${profileProgress}%`, backgroundColor: getUnitAccent(employee.unit) }} /></div>
            <p className="mt-2 text-xs text-slate-500">{profileProgress === 100 ? 'Tudo pronto para a equipe conhecer você melhor.' : 'Complete sua foto, biografia, interesses e competências.'}</p>
          </div>}
          <p className="text-sm text-slate-700 mt-5 leading-relaxed max-w-2xl">
            {employee.bio}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-6 pt-5 border-t border-slate-100 text-xs">
            <div className="flex items-center gap-2.5 text-slate-600">
              <Building2 className="h-4 w-4 text-slate-400 shrink-0" />
              <span className="truncate">
                {employee.unit} · {employee.department}
              </span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-600">
              <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
              <span className="tabular-nums">
                Tempo de empresa: <strong className="text-slate-900">{employee.tenureLabel}</strong>
              </span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-600">
              <Mail className="h-4 w-4 text-slate-400 shrink-0" />
              <span className="truncate">{employee.email}</span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-600">
              <Phone className="h-4 w-4 text-slate-400 shrink-0" />
              <span className="tabular-nums">{employee.phone}</span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-600">
              <UserCheck className="h-4 w-4 text-slate-400 shrink-0" />
              <span>
                Setor: <strong className="text-slate-900">{employee.sector}</strong>
              </span>
            </div>
            {manager && (
              <div className="flex items-center gap-2.5 text-slate-600">
                <span className="text-slate-400">Gestor:</span>
                <button
                  type="button"
                  onClick={() => openEmployeeProfile(manager.id)}
                  className="font-semibold text-blue-700 hover:underline truncate"
                >
                  {manager.name}
                </button>
              </div>
            )}
          </div>

          {(employee.hobbies ||
            employee.skills ||
            ((isOwnProfile || canAccessAdmin) && employee.emergencyContact) ||
            isOwnProfile) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-5 pt-5 border-t border-slate-100 text-xs">
              <div className="space-y-1">
                <p className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                  <Heart className="h-3.5 w-3.5 text-slate-400" />
                  <span>Interesses / Hobbies</span>
                </p>
                <p className="text-slate-600 leading-relaxed">
                  {employee.hobbies || (isOwnProfile ? 'Opcional — clique em "Editar perfil" para adicionar.' : 'Não informado')}
                </p>
              </div>
              <div className="space-y-1">
                <p className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                  <Sparkles className="h-3.5 w-3.5 text-slate-400" />
                  <span>Competências / Especialidades</span>
                </p>
                <p className="text-slate-600 leading-relaxed">
                  {employee.skills || (isOwnProfile ? 'Opcional — clique em "Editar perfil" para adicionar.' : 'Não informado')}
                </p>
              </div>
              {(isOwnProfile || canAccessAdmin) && (
                <div className="space-y-1">
                  <p className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                    <ShieldAlert className="h-3.5 w-3.5 text-slate-400" />
                    <span>Contato de emergência</span>
                  </p>
                  <p className="text-slate-600 leading-relaxed">
                    {employee.emergencyContact || 'Opcional — visível apenas para você e o DP.'}
                  </p>
                  {employee.emergencyContact && (
                    <p className="text-[10px] text-slate-400">Visível apenas para você e o DP.</p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Achievements & Certificates */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="font-display text-base font-semibold text-slate-900 mb-4">
            Conquistas e reconhecimentos
          </h2>

          {employee.achievements.length === 0 ? (
            <div className="text-sm text-slate-500 space-y-3">
              <p>Ainda não há reconhecimentos ou certificados registrados neste perfil.</p>
              {isOwnProfile && (
                <button
                  type="button"
                  onClick={openNewAchievement}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline"
                >
                  <UploadCloud className="h-3.5 w-3.5" />
                  <span>Enviar primeiro certificado</span>
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {employee.achievements.map((ach) => (
                <div key={ach.id} className="py-3 first:pt-0 last:pb-0 flex items-start gap-3">
                  {ach.kind === 'certificado' ? (
                    <FileBadge2 className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" />
                  ) : (
                    <Award className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900 leading-snug">{ach.title}</p>
                      {isOwnProfile && (
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditAchievement(ach)}
                            aria-label="Editar conquista ou certificado"
                            className="p-1 rounded text-slate-400 hover:text-slate-900 hover:bg-slate-100"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveAchievement(ach.id)}
                            aria-label="Remover conquista ou certificado"
                            className="p-1 rounded text-slate-400 hover:text-rose-700 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {ach.kind ? `${kindLabel[ach.kind]} · ` : ''}
                      {ach.date}
                    </p>
                    {ach.description && (
                      <p className="text-xs text-slate-600 mt-1">{ach.description}</p>
                    )}
                    {ach.fileName && (
                      <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-blue-700">
                        <Paperclip className="h-3 w-3 shrink-0" />
                        <span className="truncate max-w-[200px]">{ach.fileName}</span>
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Authored Posts */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="font-display text-base font-semibold text-slate-900 mb-4">
            Publicações realizadas ({authoredPosts.length})
          </h2>
          {authoredPosts.length === 0 ? (
            <p className="text-sm text-slate-500">Nenhuma publicação realizada até o momento.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {authoredPosts.map((post) => (
                <div key={post.id} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-slate-500 mb-1">
                        {post.category} ·{' '}
                        <span className="tabular-nums">
                          {post.publishedAt.split('-').reverse().join('/')}
                        </span>
                      </p>
                      <p className="text-sm font-semibold text-slate-900">{post.title}</p>
                      <p className="text-xs text-slate-600 mt-1 line-clamp-2">{post.content}</p>
                    </div>
                    {canManagePosts && (
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setEditingPost({ ...post })}
                          aria-label="Editar publicação"
                          title="Editar publicação"
                          className="p-1.5 rounded text-slate-400 hover:text-slate-900 hover:bg-slate-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletePostTarget(post)}
                          aria-label="Excluir publicação"
                          title="Excluir publicação"
                          className="p-1.5 rounded text-slate-400 hover:text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Message Modal (other employees) */}
      <Modal
        open={msgModalOpen}
        onClose={() => setMsgModalOpen(false)}
        title={`Enviar mensagem para ${employee.name}`}
        subtitle={`${employee.role} · ${employee.phone}`}
        footer={
          <>
            <button
              type="button"
              onClick={() => setMsgModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                if (!msgText.trim()) return;
                sendMessageToEmployee(employee.id, msgText);
                setMsgText('');
                setMsgModalOpen(false);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white"
              style={{ backgroundColor: portalConfig.accentColor }}
            >
              <Send className="h-3.5 w-3.5" />
              <span>Enviar</span>
            </button>
          </>
        }
      >
        <textarea
          rows={4}
          value={msgText}
          onChange={(e) => setMsgText(e.target.value)}
          placeholder="Escreva sua mensagem interna..."
          className="w-full rounded-lg border border-slate-300 p-3 text-sm focus:outline-none focus:border-blue-600"
        />
      </Modal>

      {/* Edit Profile & Optional Personal Info Modal */}
      <Modal
        open={bioModalOpen}
        onClose={() => setBioModalOpen(false)}
        title="Editar perfil"
        subtitle="Atualize sua biografia e preencha suas informações pessoais opcionais."
        footer={
          <>
            <button
              type="button"
              onClick={() => setBioModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSaveBio}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white"
              style={{ backgroundColor: portalConfig.accentColor }}
            >
              Salvar perfil
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Biografia</label>
            <textarea
              rows={4}
              value={bioDraft}
              onChange={(e) => setBioDraft(e.target.value)}
              placeholder="Ex.: Cuido da jornada de chegada de novos colaboradores..."
              className="w-full rounded-lg border border-slate-300 p-3 text-sm leading-relaxed focus:outline-none focus:border-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Interesses / Hobbies <span className="text-slate-400 font-normal">(opcional)</span>
            </label>
            <input
              type="text"
              value={hobbiesDraft}
              onChange={(e) => setHobbiesDraft(e.target.value)}
              placeholder="Ex.: Corrida, música, café, futebol"
              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Competências / especialidades <span className="text-slate-400 font-normal">(opcional)</span>
            </label>
            <input
              type="text"
              value={skillsDraft}
              onChange={(e) => setSkillsDraft(e.target.value)}
              placeholder="Ex.: Atendimento consultivo, Excel, pós-venda, diagnóstico elétrico"
              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Contato de emergência <span className="text-slate-400 font-normal">(opcional · privado)</span>
            </label>
            <input
              type="text"
              value={emergencyDraft}
              onChange={(e) => setEmergencyDraft(e.target.value)}
              placeholder="Nome e telefone"
              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Apenas você e a equipe do Departamento Pessoal conseguem ver este contato.
            </p>
          </div>
        </div>
      </Modal>

      {/* Profile Photo Upload / Change Modal */}
      <Modal
        open={photoModalOpen}
        onClose={() => setPhotoModalOpen(false)}
        title="Foto de perfil"
        subtitle="Envie uma nova foto ou troque a imagem exibida no portal, no chat e nos comentários."
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setPhotoModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={!photoDirty}
              onClick={handleSavePhoto}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white disabled:opacity-40"
              style={{ backgroundColor: portalConfig.accentColor }}
            >
              Salvar foto
            </button>
          </>
        }
      >
        <div className="flex flex-col items-center text-center space-y-5 py-2">
          <div className="rounded-full p-1.5 bg-slate-100 ring-1 ring-slate-200">
            <Avatar
              employee={{ ...employee, avatarUrl: photoDraft }}
              size="2xl"
            />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <label
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer hover:opacity-90 transition-opacity"
              style={{ backgroundColor: portalConfig.accentColor }}
            >
              <Camera className="h-3.5 w-3.5" />
              <span>{photoDraft ? 'Trocar foto' : 'Enviar foto'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handlePhotoSelect}
                className="sr-only"
              />
            </label>

            {photoDraft && (
              <button
                type="button"
                onClick={() => {
                  setPhotoDraft(undefined);
                  setPhotoDirty(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-rose-700 hover:bg-rose-50 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Remover foto</span>
              </button>
            )}
          </div>

          <p className="text-xs text-slate-500 max-w-xs leading-relaxed">
            Formatos aceitos: JPG, PNG ou WEBP (até 5 MB). Recomendamos uma foto quadrada com boa iluminação.
          </p>
        </div>
      </Modal>

      {/* Achievement / Certificate Upload Modal */}
      <Modal
        open={achModalOpen}
        onClose={() => setAchModalOpen(false)}
        title={editingAchId ? 'Editar conquista ou certificado' : 'Adicionar certificado ou reconhecimento'}
        subtitle="Anexe o comprovante (PDF ou imagem) e destaque no seu perfil."
        footer={
          <>
            <button
              type="button"
              onClick={() => setAchModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={!achForm.title.trim()}
              onClick={handleSaveAchievement}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white disabled:opacity-40"
              style={{ backgroundColor: portalConfig.accentColor }}
            >
              {editingAchId ? 'Salvar alterações' : 'Adicionar ao perfil'}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Tipo</label>
              <select
                value={achForm.kind}
                onChange={(e) =>
                  setAchForm({ ...achForm, kind: e.target.value as NonNullable<EmployeeAchievement['kind']> })
                }
                className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="certificado">Certificado</option>
                <option value="reconhecimento">Reconhecimento</option>
                <option value="conquista">Conquista</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Data</label>
              <input
                type="text"
                value={achForm.date}
                onChange={(e) => setAchForm({ ...achForm, date: e.target.value })}
                placeholder="Ex.: Dez 2026"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Título</label>
            <input
              type="text"
              value={achForm.title}
              onChange={(e) => setAchForm({ ...achForm, title: e.target.value })}
              placeholder="Ex.: Certificação em Gestão de Pessoas"
              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Descrição</label>
            <textarea
              rows={2}
              value={achForm.description}
              onChange={(e) => setAchForm({ ...achForm, description: e.target.value })}
              placeholder="Resumo do curso, certificação ou reconhecimento..."
              className="w-full p-2.5 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          {isOwnProfile && !editingAchId && (
            <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3.5 space-y-3">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={achPublishToFeed}
                  onChange={(e) => setAchPublishToFeed(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-700 accent-blue-700"
                />
                <span className="text-xs font-semibold text-slate-800">
                  Publicar no feed da Rede Social
                </span>
              </label>
              {achPublishToFeed && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Texto da publicação (opcional)
                  </label>
                  <textarea
                    rows={2}
                    value={achFeedMessage}
                    onChange={(e) => setAchFeedMessage(e.target.value)}
                    placeholder="Ex.: Finalizei o curso de Segurança do Trabalho e quero compartilhar com a equipe! 🎓"
                    className="w-full p-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Deixe em branco para usar a descrição acima. O post vai direto para o feed.
                  </p>
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Comprovante / certificado (PDF, PNG ou JPG)
            </label>
            <label className="flex items-center gap-3 p-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100/70 cursor-pointer transition-colors">
              <UploadCloud className="h-5 w-5 text-slate-500 shrink-0" />
              <div className="min-w-0 flex-1 text-xs">
                <p className="font-semibold text-slate-800 truncate">
                  {achForm.fileName || 'Clique para selecionar o arquivo do certificado'}
                </p>
                <p className="text-slate-500 mt-0.5">Upload simulado para demonstração do protótipo.</p>
              </div>
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          </div>
        </div>
      </Modal>

      {/* Edit Publication Modal */}
      <Modal
        open={!!editingPost}
        onClose={() => setEditingPost(null)}
        title="Editar publicação"
        subtitle={editingPost?.category}
        footer={
          editingPost && (
            <>
              <button
                type="button"
                onClick={() => setEditingPost(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!editingPost.content.trim()}
                onClick={() => {
                  savePublication(editingPost);
                  setEditingPost(null);
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white disabled:opacity-40"
                style={{ backgroundColor: portalConfig.accentColor }}
              >
                Salvar publicação
              </button>
            </>
          )
        }
      >
        {editingPost && (
          <div className="space-y-4">
            {editingPost.kind === 'mural' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Título</label>
                <input
                  type="text"
                  value={editingPost.title}
                  onChange={(e) => setEditingPost({ ...editingPost, title: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Conteúdo</label>
              <textarea
                rows={5}
                value={editingPost.content}
                onChange={(e) => setEditingPost({ ...editingPost, content: e.target.value })}
                className="w-full p-3 rounded-lg border border-slate-300 text-sm leading-relaxed focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Publication Confirmation Modal */}
      <Modal
        open={!!deletePostTarget}
        onClose={() => setDeletePostTarget(null)}
        title="Excluir publicação?"
        subtitle={deletePostTarget?.title}
        maxWidthClass="max-w-md"
        footer={
          deletePostTarget && (
            <>
              <button
                type="button"
                onClick={() => setDeletePostTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  deletePublication(deletePostTarget.id);
                  setDeletePostTarget(null);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Excluir</span>
              </button>
            </>
          )
        }
      >
        <p className="text-sm text-slate-600 leading-relaxed">
          Esta publicação será removida permanentemente do perfil e do feed corporativo.
        </p>
      </Modal>
    </div>
  );
};
