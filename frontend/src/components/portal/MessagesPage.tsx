import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  MessageSquare,
  Search,
  Send,
  SquarePen,
  User,
} from 'lucide-react';
import { useIntranet } from '../../context/IntranetContext';
import { Avatar } from '../shared/Avatar';
import { EmptyState } from '../shared/EmptyState';
import { Skeleton } from '../shared/Skeleton';
import { Modal } from '../shared/Modal';

export const MessagesPage: React.FC = () => {
  const {
    conversations,
    selectedConversationId,
    setSelectedConversationId,
    openChatWithEmployee,
    sendChatMessage,
    markConversationRead,
    openEmployeeProfile,
    employees,
    currentUser,
    getEmployeeById,
    portalConfig,
  } = useIntranet();

  const [convSearch, setConvSearch] = useState('');
  const [draft, setDraft] = useState('');
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [colleagueSearch, setColleagueSearch] = useState('');
  const [mobileShowThread, setMobileShowThread] = useState(false);
  const [listReady, setListReady] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setListReady(true), 450);
    return () => clearTimeout(t);
  }, []);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const visibleConversations = useMemo(
    () => conversations.filter((c) => c.participantId !== currentUser.id),
    [conversations, currentUser.id]
  );

  const filteredConversations = useMemo(() => {
    const q = convSearch.trim().toLowerCase();
    if (!q) return visibleConversations;
    return visibleConversations.filter((c) => {
      const person = getEmployeeById(c.participantId);
      const lastText = c.messages[c.messages.length - 1]?.text || '';
      return (
        person?.name.toLowerCase().includes(q) ||
        person?.role.toLowerCase().includes(q) ||
        person?.unit.toLowerCase().includes(q) ||
        lastText.toLowerCase().includes(q)
      );
    });
  }, [convSearch, getEmployeeById, visibleConversations]);

  const activeConversation = useMemo(() => {
    const bySelected = visibleConversations.find((c) => c.id === selectedConversationId);
    return bySelected || visibleConversations[0] || null;
  }, [selectedConversationId, visibleConversations]);

  const activeParticipant = activeConversation
    ? getEmployeeById(activeConversation.participantId)
    : undefined;

  // Ensure a valid conversation is selected when switching personas
  useEffect(() => {
    if (activeConversation && activeConversation.id !== selectedConversationId) {
      setSelectedConversationId(activeConversation.id);
    }
  }, [activeConversation, selectedConversationId, setSelectedConversationId]);

  // Clear unread badge on the active conversation when viewing
  useEffect(() => {
    if (activeConversation && activeConversation.unreadCount > 0) {
      markConversationRead(activeConversation.id);
    }
  }, [activeConversation, markConversationRead]);

  // Keep scroll pinned to the newest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConversation?.id, activeConversation?.messages.length]);

  const availableColleagues = useMemo(() => {
    const q = colleagueSearch.trim().toLowerCase();
    return employees.filter((e) => {
      if (e.id === currentUser.id || !e.active) return false;
      if (!q) return true;
      return (
        e.name.toLowerCase().includes(q) ||
        e.role.toLowerCase().includes(q) ||
        e.department.toLowerCase().includes(q) ||
        e.unit.toLowerCase().includes(q)
      );
    });
  }, [colleagueSearch, currentUser.id, employees]);

  const handleSelectConversation = (convId: string) => {
    setSelectedConversationId(convId);
    markConversationRead(convId);
    setMobileShowThread(true);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversation || !draft.trim()) return;
    sendChatMessage(activeConversation.id, draft);
    setDraft('');
  };

  const handleStartNewChat = (employeeId: string) => {
    openChatWithEmployee(employeeId);
    setNewChatOpen(false);
    setColleagueSearch('');
    setMobileShowThread(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-end gap-3">
        <button
          type="button"
          onClick={() => setNewChatOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white transition-opacity hover:opacity-95 whitespace-nowrap shrink-0 self-start sm:self-auto"
          style={{ backgroundColor: portalConfig.accentColor }}
        >
          <SquarePen className="h-4 w-4 shrink-0" />
          <span>Nova conversa</span>
        </button>
      </div>

      {/* Two-column chat shell */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex h-[calc(100vh-14.5rem)] min-h-[520px] max-h-[760px]">
        {/* Left: Conversations list */}
        <aside
          className={`${
            mobileShowThread ? 'hidden md:flex' : 'flex'
          } w-full md:w-80 lg:w-96 flex-col border-r border-slate-200 shrink-0 min-h-0`}
        >
          <div className="p-3 border-b border-slate-200 shrink-0">
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={convSearch}
                onChange={(e) => setConvSearch(e.target.value)}
                placeholder="Buscar conversa ou colaborador..."
                className="w-full h-9 pl-9 pr-3 text-sm bg-slate-100/80 border border-transparent focus:border-slate-300 focus:bg-white rounded-lg text-slate-900 placeholder:text-slate-500 focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {!listReady ? (
              <div className="p-3 space-y-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3 p-2">
                    <Skeleton className="h-10 w-10 rounded-full shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-3 w-2/5" />
                      <Skeleton className="h-2.5 w-3/5" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredConversations.length === 0 ? (
              <EmptyState
                icon={MessageSquare}
                title={convSearch.trim() ? 'Nenhuma conversa encontrada' : 'Você ainda não tem conversas'}
                description={
                  convSearch.trim()
                    ? 'Tente buscar por outro nome ou assunto.'
                    : 'Inicie uma conversa clicando em "Nova conversa".'
                }
              />
            ) : (
              filteredConversations.map((conv) => {
                const person = getEmployeeById(conv.participantId);
                const lastMessage = conv.messages[conv.messages.length - 1];
                const isSelected = activeConversation?.id === conv.id;
                const previewPrefix =
                  lastMessage && lastMessage.senderId === currentUser.id ? 'Você: ' : '';

                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => handleSelectConversation(conv.id)}
                    className={`w-full flex items-start gap-3 px-4 py-3.5 text-left transition-colors ${
                      isSelected
                        ? 'bg-slate-100/90'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <Avatar employee={person} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {person?.name || 'Colaborador'}
                        </p>
                        {lastMessage && (
                          <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                            {lastMessage.time}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        {person ? `${person.role} · ${person.unit}` : 'Grupo JRCA'}
                      </p>
                      <div className="flex items-center justify-between gap-2 mt-1">
                        <p
                          className={`text-xs truncate ${
                            conv.unreadCount > 0
                              ? 'font-medium text-slate-900'
                              : 'text-slate-500'
                          }`}
                        >
                          {lastMessage
                            ? `${previewPrefix}${lastMessage.text}`
                            : 'Conversa iniciada — envie a primeira mensagem.'}
                        </p>
                        {conv.unreadCount > 0 && (
                          <span
                            className="h-5 min-w-5 px-1.5 rounded-full text-white text-[10px] font-semibold flex items-center justify-center tabular-nums shrink-0"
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
        </aside>

        {/* Right: Active thread */}
        <section
          className={`${
            mobileShowThread ? 'flex' : 'hidden md:flex'
          } flex-1 flex-col min-w-0 min-h-0 bg-white`}
        >
          {!activeConversation || !activeParticipant ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <div className="h-12 w-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
                <MessageSquare className="h-6 w-6" />
              </div>
              <h2 className="text-base font-semibold text-slate-900">
                Selecione uma conversa
              </h2>
              <p className="text-sm text-slate-500 mt-1 max-w-xs">
                Escolha um contato ao lado ou comece uma nova conversa com um colega da empresa.
              </p>
              <button
                type="button"
                onClick={() => setNewChatOpen(true)}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-slate-900 border border-slate-200 hover:bg-slate-50 transition-colors"
              >
                <SquarePen className="h-4 w-4" />
                <span>Nova conversa</span>
              </button>
            </div>
          ) : (
            <>
              {/* Thread header */}
              <div className="h-16 px-4 sm:px-5 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileShowThread(false)}
                    aria-label="Voltar para conversas"
                    className="md:hidden p-1.5 -ml-1.5 rounded-lg text-slate-600 hover:bg-slate-100 shrink-0"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </button>
                  <Avatar employee={activeParticipant} size="md" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {activeParticipant.name}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {activeParticipant.role} · {activeParticipant.unit}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openEmployeeProfile(activeParticipant.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <User className="h-3.5 w-3.5 shrink-0" />
                  <span>Ver perfil</span>
                </button>
              </div>

              {/* Scrollable message history */}
              <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-4">
                <div className="flex items-center justify-center">
                  <span className="text-[11px] font-medium text-slate-500 px-3 py-1 rounded-full bg-slate-100">
                    Hoje
                  </span>
                </div>

                {activeConversation.messages.length === 0 ? (
                  <div className="py-12 text-center">
                    <p className="text-sm text-slate-500">
                      Nenhuma mensagem por aqui ainda. Envie um olá para{' '}
                      <span className="font-medium text-slate-800">
                        {activeParticipant.name.split(' ')[0]}
                      </span>
                      .
                    </p>
                  </div>
                ) : (
                  activeConversation.messages.map((msg) => {
                    const isMine = msg.senderId === currentUser.id;
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[82%] sm:max-w-[70%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words ${
                            isMine
                              ? 'text-white rounded-br-sm'
                              : 'bg-slate-100 text-slate-900 rounded-bl-sm'
                          }`}
                          style={
                            isMine
                              ? { backgroundColor: portalConfig.accentColor }
                              : undefined
                          }
                        >
                          {msg.text}
                        </div>
                        <span className="text-[11px] text-slate-400 mt-1 px-1 tabular-nums">
                          {msg.time}
                        </span>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Composer */}
              <form
                onSubmit={handleSend}
                className="p-3 sm:p-4 border-t border-slate-200 bg-white flex items-center gap-2.5 shrink-0"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Escreva uma mensagem para ${activeParticipant.name.split(' ')[0]}...`}
                  className="flex-1 min-w-0 h-10 px-3.5 text-sm bg-slate-100/80 border border-transparent focus:border-slate-300 focus:bg-white rounded-lg text-slate-900 placeholder:text-slate-500 focus:outline-none transition-colors"
                />
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  aria-label="Enviar mensagem"
                  className="h-10 px-4 rounded-lg text-sm font-semibold text-white inline-flex items-center gap-2 transition-opacity hover:opacity-95 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                  style={{ backgroundColor: portalConfig.accentColor }}
                >
                  <Send className="h-4 w-4 shrink-0" />
                  <span className="hidden sm:inline">Enviar</span>
                </button>
              </form>
            </>
          )}
        </section>
      </div>

      {/* Modal: New conversation */}
      <Modal
        open={newChatOpen}
        onClose={() => {
          setNewChatOpen(false);
          setColleagueSearch('');
        }}
        title="Nova conversa"
        subtitle="Selecione um colaborador para iniciar ou retomar uma conversa."
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-4">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={colleagueSearch}
              onChange={(e) => setColleagueSearch(e.target.value)}
              placeholder="Buscar por nome, cargo, departamento ou unidade..."
              className="w-full h-9 pl-9 pr-3 text-sm bg-slate-100/80 border border-transparent focus:border-slate-300 focus:bg-white rounded-lg text-slate-900 placeholder:text-slate-500 focus:outline-none transition-colors"
            />
          </div>

          <div className="divide-y divide-slate-100 -mx-2 max-h-80 overflow-y-auto">
            {availableColleagues.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-8">
                Nenhum colaborador encontrado.
              </p>
            ) : (
              <>
                {availableColleagues.slice(0, 40).map((emp) => (
                  <button
                    key={emp.id}
                    type="button"
                    onClick={() => handleStartNewChat(emp.id)}
                    className="w-full flex items-center gap-3 px-2 py-2.5 rounded-lg hover:bg-slate-50 text-left transition-colors"
                  >
                    <Avatar employee={emp} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 truncate">{emp.name}</p>
                      <p className="text-xs text-slate-500 truncate">
                        {emp.role} · {emp.unit}
                      </p>
                    </div>
                    <MessageSquare className="h-4 w-4 text-slate-400 shrink-0" />
                  </button>
                ))}
                {availableColleagues.length > 40 && (
                  <p className="text-[11px] text-slate-500 text-center py-2.5 tabular-nums">
                    Exibindo 40 de {availableColleagues.length} colaboradores. Refine a busca para localizar alguém específico.
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
};
