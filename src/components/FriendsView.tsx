import {
  Archive,
  ArchiveRestore,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  LogOut,
  Plus,
  Trash2,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { FormEvent, useState } from 'react';
import { Friendship, ShoppingSpace, SpaceMember, UserProfile } from '../types/ecart';

interface FriendsViewProps {
  currentUser: UserProfile;
  friendships: Friendship[];
  spaces: ShoppingSpace[];
  activeSpace: ShoppingSpace | null;
  activeSpaceMembers: SpaceMember[];
  onSelectSpace: (spaceId: string) => void;
  onCreateSpace: (name: string) => Promise<void>;
  onToggleArchiveSpace: (spaceId: string, archived: boolean) => Promise<void>;
  onDeleteSpace: (spaceId: string) => Promise<void>;
  onSendFriendInvite: (identifier: string) => Promise<void>;
  onAcceptInvite: (friendshipId: string) => Promise<void>;
  onRemoveFriendship: (friendshipId: string) => Promise<void>;
  onAddFriendToActiveSpace: (friendUid: string, friendUsername: string) => Promise<void>;
  onRemoveMemberFromActiveSpace: (memberUid: string) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function FriendsView({
  currentUser,
  friendships,
  spaces,
  activeSpace,
  activeSpaceMembers,
  onSelectSpace,
  onCreateSpace,
  onToggleArchiveSpace,
  onDeleteSpace,
  onSendFriendInvite,
  onAcceptInvite,
  onRemoveFriendship,
  onAddFriendToActiveSpace,
  onRemoveMemberFromActiveSpace,
  onSignOut,
}: FriendsViewProps) {
  const [friendIdentifier, setFriendIdentifier] = useState('');
  const [newSpaceName, setNewSpaceName] = useState('');
  const [inviteError, setInviteError] = useState('');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [copiedUsername, setCopiedUsername] = useState(false);
  const [confirmDeleteSpaceId, setConfirmDeleteSpaceId] = useState<string | null>(null);
  const [showArchivedSpaces, setShowArchivedSpaces] = useState(false);

  const activeSpaces = spaces.filter((s) => !s.archived);
  const archivedSpaces = spaces.filter((s) => Boolean(s.archived));

  const incomingInvites = friendships.filter(
    (f) => f.status === 'pending' && f.recipientId === currentUser.uid
  );
  const outgoingInvites = friendships.filter(
    (f) => f.status === 'pending' && f.requesterId === currentUser.uid
  );
  const acceptedFriends = friendships
    .filter((f) => f.status === 'accepted')
    .map((f) => {
      const isRequester = f.requesterId === currentUser.uid;
      return {
        friendshipId: f.id,
        uid: isRequester ? f.recipientId : f.requesterId,
        username: isRequester ? f.recipientUsername : f.requesterUsername,
      };
    });

  const handleCopyUsername = async () => {
    try {
      await navigator.clipboard.writeText(`@${currentUser.username}`);
      setCopiedUsername(true);
      window.setTimeout(() => setCopiedUsername(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleInviteSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setInviteError('');
    if (!friendIdentifier.trim()) {
      setInviteError('Digite o @usuário ou e-mail do amigo.');
      return;
    }

    setBusyAction('invite');
    try {
      await onSendFriendInvite(friendIdentifier);
      setFriendIdentifier('');
    } catch (err) {
      setInviteError(err instanceof Error ? err.message : 'Erro ao enviar convite.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleCreateSpaceSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!newSpaceName.trim()) return;
    setBusyAction('create-space');
    try {
      await onCreateSpace(newSpaceName);
      setNewSpaceName('');
    } finally {
      setBusyAction(null);
    }
  };

  const isSpaceOwner = activeSpace?.ownerId === currentUser.uid;

  return (
    <div className="space-y-6">
      {/* Top Account Card */}
      <section className="rounded-3xl bg-[#3f4b4d] border border-[#dedbd2]/12 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#b0c4b1]">Sua conta no eCart</p>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-xl font-bold text-[#f7e1d7]">@{currentUser.username}</h2>
            <button
              type="button"
              onClick={handleCopyUsername}
              className="min-h-[36px] px-3 py-1 rounded-xl bg-[#364143] hover:bg-[#556466] text-xs font-bold text-[#edafb8] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {copiedUsername ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#b0c4b1]" aria-hidden="true" />
                  <span>Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copiar @usuário</span>
                </>
              )}
            </button>
          </div>
          <p className="text-xs text-[#dedbd2]/75">{currentUser.email}</p>
        </div>

        <button
          type="button"
          onClick={() => void onSignOut()}
          className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#364143] hover:bg-[#556466] text-[#dedbd2] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
        >
          <LogOut className="w-4 h-4 text-[#edafb8]" aria-hidden="true" />
          <span>Sair da conta</span>
        </button>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Market Friends */}
        <div className="lg:col-span-6 space-y-5">
          {/* Add Market Friend */}
          <section className="rounded-3xl bg-[#3f4b4d] border border-[#dedbd2]/12 p-5 space-y-3.5">
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-[#f7e1d7]">Adicionar Amigo de Mercado</h3>
              <p className="text-xs text-[#dedbd2]/80">
                Convide familiares ou colegas pelo @usuário ou e-mail para dividir listas e receitas.
              </p>
            </div>

            <form onSubmit={handleInviteSubmit} className="space-y-2.5">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={friendIdentifier}
                  onChange={(e) => {
                    setFriendIdentifier(e.target.value);
                    if (inviteError) setInviteError('');
                  }}
                  placeholder="@usuário ou amigo@email.com"
                  aria-label="Usuário ou e-mail do amigo"
                  className="flex-1 min-h-[46px] px-4 py-2 rounded-2xl bg-[#364143] text-[#dedbd2] placeholder:text-[#dedbd2]/45 border border-[#dedbd2]/15 focus:outline-none focus:border-[#edafb8] text-sm"
                />
                <button
                  type="submit"
                  disabled={busyAction === 'invite'}
                  className="min-h-[46px] px-4 rounded-2xl bg-[#edafb8] hover:bg-[#f7e1d7] text-[#232b2d] text-sm font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 disabled:opacity-60"
                >
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  <span>Convidar</span>
                </button>
              </div>
              {inviteError && <p className="text-xs font-semibold text-[#edafb8]">{inviteError}</p>}
            </form>
          </section>

          {/* Pending Requests */}
          {(incomingInvites.length > 0 || outgoingInvites.length > 0) && (
            <section className="rounded-3xl bg-[#3f4b4d] border border-[#dedbd2]/12 overflow-hidden">
              <header className="px-5 py-3.5 border-b border-[#dedbd2]/10">
                <h3 className="text-sm font-bold text-[#f7e1d7]">Convites pendentes</h3>
              </header>
              <ul className="divide-y divide-[#dedbd2]/10">
                {incomingInvites.map((inv) => (
                  <li
                    key={inv.id}
                    className="px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#dedbd2] truncate">
                        @{inv.requesterUsername}
                      </p>
                      <p className="text-xs text-[#b0c4b1]">Quer ser seu Amigo de Mercado</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void onAcceptInvite(inv.id)}
                        className="min-h-[42px] px-3.5 rounded-xl bg-[#edafb8] hover:bg-[#f7e1d7] text-[#232b2d] text-xs font-bold cursor-pointer"
                      >
                        Aceitar
                      </button>
                      <button
                        type="button"
                        onClick={() => void onRemoveFriendship(inv.id)}
                        aria-label={`Recusar convite de @${inv.requesterUsername}`}
                        className="min-w-[42px] min-h-[42px] flex items-center justify-center rounded-xl bg-[#364143] text-[#dedbd2]/75 hover:text-[#edafb8] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}

                {outgoingInvites.map((inv) => (
                  <li
                    key={inv.id}
                    className="px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#dedbd2] truncate">
                        @{inv.recipientUsername}
                      </p>
                      <p className="text-xs text-[#f7e1d7]/70">Convite enviado · Aguardando</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void onRemoveFriendship(inv.id)}
                      className="min-h-[40px] px-3 rounded-xl bg-[#364143] text-xs font-semibold text-[#dedbd2]/80 hover:text-[#edafb8] cursor-pointer shrink-0"
                    >
                      Cancelar
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Accepted Friends List */}
          <section className="rounded-3xl bg-[#3f4b4d] border border-[#dedbd2]/12 overflow-hidden">
            <header className="px-5 py-3.5 border-b border-[#dedbd2]/10 flex items-center justify-between">
              <h3 className="text-base font-bold text-[#f7e1d7]">Amigos de Mercado</h3>
              <span className="text-xs font-semibold text-[#b0c4b1] tabular-nums">
                {acceptedFriends.length}
              </span>
            </header>

            {acceptedFriends.length === 0 ? (
              <div className="p-6 text-center space-y-2">
                <Users className="w-7 h-7 text-[#b0c4b1] mx-auto" aria-hidden="true" />
                <p className="text-sm text-[#dedbd2]/80">
                  Você ainda não adicionou Amigos de Mercado. Convide alguém acima usando o @usuário ou e-mail.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#dedbd2]/10">
                {acceptedFriends.map((friend) => {
                  const alreadyInActiveSpace =
                    activeSpace?.memberIds.includes(friend.uid) ?? false;

                  return (
                    <li
                      key={friend.friendshipId}
                      className="px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-9 h-9 rounded-2xl bg-[#364143] text-[#b0c4b1] flex items-center justify-center shrink-0">
                          <UserCheck className="w-4 h-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#dedbd2] truncate">
                            @{friend.username}
                          </p>
                          <p className="text-xs text-[#b0c4b1]">
                            {alreadyInActiveSpace && activeSpace
                              ? `Na lista "${activeSpace.name}"`
                              : 'Amigo de Mercado'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {activeSpace && isSpaceOwner && !alreadyInActiveSpace && (
                          <button
                            type="button"
                            onClick={() =>
                              void onAddFriendToActiveSpace(friend.uid, friend.username)
                            }
                            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#edafb8] hover:bg-[#f7e1d7] text-[#232b2d] text-xs font-bold cursor-pointer whitespace-nowrap"
                          >
                            Incluir na lista
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void onRemoveFriendship(friend.friendshipId)}
                          aria-label={`Remover amizade com @${friend.username}`}
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#dedbd2]/60 hover:text-[#edafb8] hover:bg-[#364143] cursor-pointer"
                        >
                          <UserMinus className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        {/* Right Column: Shared Shopping Spaces */}
        <div className="lg:col-span-6 space-y-5">
          <section className="rounded-3xl bg-[#3f4b4d] border border-[#dedbd2]/12 p-5 space-y-4">
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-[#f7e1d7]">Listas Compartilhadas</h3>
              <p className="text-xs text-[#dedbd2]/80">
                Crie listas para a casa, viagens ou churrascos e escolha qual amigo entra em cada uma.
              </p>
            </div>

            <form onSubmit={handleCreateSpaceSubmit} className="flex gap-2">
              <input
                type="text"
                value={newSpaceName}
                onChange={(e) => setNewSpaceName(e.target.value)}
                placeholder="Nova lista (ex.: Casa da Praia)"
                aria-label="Nome da nova lista compartilhada"
                className="flex-1 min-h-[44px] px-4 py-2 rounded-2xl bg-[#364143] text-[#dedbd2] placeholder:text-[#dedbd2]/45 border border-[#dedbd2]/15 focus:outline-none focus:border-[#edafb8] text-sm"
              />
              <button
                type="submit"
                disabled={busyAction === 'create-space' || !newSpaceName.trim()}
                className="min-h-[44px] px-4 rounded-2xl bg-[#f7e1d7] hover:bg-[#edafb8] text-[#232b2d] text-sm font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Criar</span>
              </button>
            </form>

            {activeSpaces.length === 0 ? (
              <p className="text-xs text-[#dedbd2]/75 text-center py-3">
                Nenhuma lista ativa. Crie uma acima ou restaure uma lista arquivada.
              </p>
            ) : (
              <ul className="space-y-2">
                {activeSpaces.map((space) => {
                  const isActive = activeSpace?.id === space.id;
                  const canManage = space.ownerId === currentUser.uid;
                  const isConfirmingDelete = confirmDeleteSpaceId === space.id;
                  const isBusy = busyAction === `space-${space.id}`;

                  return (
                    <li
                      key={space.id}
                      className={`min-h-[54px] px-3 py-2 rounded-2xl flex items-center justify-between gap-2 transition-colors ${
                        isActive
                          ? 'bg-[#edafb8] text-[#232b2d]'
                          : 'bg-[#364143] text-[#dedbd2] hover:bg-[#556466]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectSpace(space.id)}
                        className="flex-1 min-w-0 text-left py-0.5 cursor-pointer"
                      >
                        <p className="text-sm font-bold truncate">{space.name}</p>
                        <p
                          className={`text-xs tabular-nums ${
                            isActive ? 'text-[#232b2d]/80 font-semibold' : 'text-[#b0c4b1]'
                          }`}
                        >
                          {space.memberIds.length}{' '}
                          {space.memberIds.length === 1 ? 'participante' : 'participantes'}
                          {canManage ? ' · Criada por você' : ' · Convidado'}
                          {isActive ? ' · Ativa' : ''}
                        </p>
                      </button>

                      {canManage && !isConfirmingDelete && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={async () => {
                              setBusyAction(`space-${space.id}`);
                              try {
                                await onToggleArchiveSpace(space.id, true);
                              } finally {
                                setBusyAction(null);
                              }
                            }}
                            aria-label={`Arquivar lista ${space.name}`}
                            title="Arquivar lista"
                            className={`min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50 ${
                              isActive
                                ? 'text-[#232b2d]/80 hover:bg-[#232b2d]/10 hover:text-[#232b2d]'
                                : 'text-[#dedbd2]/70 hover:bg-[#3f4b4d] hover:text-[#f7e1d7]'
                            }`}
                          >
                            <Archive className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteSpaceId(space.id)}
                            aria-label={`Excluir lista ${space.name}`}
                            title="Excluir lista"
                            className={`min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50 ${
                              isActive
                                ? 'text-[#232b2d]/80 hover:bg-[#232b2d]/10 hover:text-[#232b2d]'
                                : 'text-[#dedbd2]/70 hover:bg-[#3f4b4d] hover:text-[#edafb8]'
                            }`}
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      )}

                      {canManage && isConfirmingDelete && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={async () => {
                              setBusyAction(`space-${space.id}`);
                              try {
                                await onDeleteSpace(space.id);
                                setConfirmDeleteSpaceId(null);
                              } finally {
                                setBusyAction(null);
                              }
                            }}
                            className="min-h-[36px] px-3 rounded-xl bg-[#232b2d] text-[#f7e1d7] text-xs font-bold cursor-pointer disabled:opacity-50"
                          >
                            Excluir
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSpaceId(null)}
                            className={`min-h-[36px] px-2.5 rounded-xl text-xs font-semibold cursor-pointer ${
                              isActive
                                ? 'bg-[#232b2d]/15 text-[#232b2d]'
                                : 'bg-[#3f4b4d] text-[#dedbd2]'
                            }`}
                          >
                            Não
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            {/* Archived Shared Lists */}
            {archivedSpaces.length > 0 && (
              <div className="pt-2 border-t border-[#dedbd2]/10 space-y-2">
                <button
                  type="button"
                  onClick={() => setShowArchivedSpaces((prev) => !prev)}
                  aria-expanded={showArchivedSpaces}
                  className="w-full min-h-[40px] flex items-center justify-between gap-2 text-xs font-bold text-[#b0c4b1] hover:text-[#f7e1d7] transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Arquivadas ({archivedSpaces.length})</span>
                  </span>
                  {showArchivedSpaces ? (
                    <ChevronUp className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>

                {showArchivedSpaces && (
                  <ul className="space-y-2">
                    {archivedSpaces.map((space) => {
                      const canManage = space.ownerId === currentUser.uid;
                      const isConfirmingDelete = confirmDeleteSpaceId === space.id;
                      const isBusy = busyAction === `space-${space.id}`;

                      return (
                        <li
                          key={space.id}
                          className="min-h-[52px] px-3 py-2 rounded-2xl bg-[#364143]/70 border border-[#dedbd2]/10 flex items-center justify-between gap-2"
                        >
                          <button
                            type="button"
                            onClick={() => onSelectSpace(space.id)}
                            className="flex-1 min-w-0 text-left py-0.5 cursor-pointer"
                          >
                            <p className="text-sm font-bold text-[#dedbd2]/80 truncate">
                              {space.name}
                            </p>
                            <p className="text-xs text-[#b0c4b1]/75 tabular-nums">
                              Arquivada · {space.memberIds.length}{' '}
                              {space.memberIds.length === 1 ? 'participante' : 'participantes'}
                            </p>
                          </button>

                          {canManage && !isConfirmingDelete && (
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={async () => {
                                  setBusyAction(`space-${space.id}`);
                                  try {
                                    await onToggleArchiveSpace(space.id, false);
                                  } finally {
                                    setBusyAction(null);
                                  }
                                }}
                                aria-label={`Restaurar lista ${space.name}`}
                                title="Restaurar lista"
                                className="min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center text-[#b0c4b1] hover:bg-[#3f4b4d] hover:text-[#f7e1d7] transition-colors cursor-pointer disabled:opacity-50"
                              >
                                <ArchiveRestore className="w-4 h-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteSpaceId(space.id)}
                                aria-label={`Excluir lista ${space.name}`}
                                title="Excluir lista"
                                className="min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center text-[#dedbd2]/65 hover:bg-[#3f4b4d] hover:text-[#edafb8] transition-colors cursor-pointer disabled:opacity-50"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </div>
                          )}

                          {canManage && isConfirmingDelete && (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={async () => {
                                  setBusyAction(`space-${space.id}`);
                                  try {
                                    await onDeleteSpace(space.id);
                                    setConfirmDeleteSpaceId(null);
                                  } finally {
                                    setBusyAction(null);
                                  }
                                }}
                                className="min-h-[36px] px-3 rounded-xl bg-[#edafb8] text-[#232b2d] text-xs font-bold cursor-pointer disabled:opacity-50"
                              >
                                Excluir
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteSpaceId(null)}
                                className="min-h-[36px] px-2.5 rounded-xl bg-[#3f4b4d] text-[#dedbd2] text-xs font-semibold cursor-pointer"
                              >
                                Não
                              </button>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </section>

          {/* Active Space Members */}
          {activeSpace && (
            <section className="rounded-3xl bg-[#3f4b4d] border border-[#dedbd2]/12 overflow-hidden">
              <header className="px-5 py-3.5 border-b border-[#dedbd2]/10 flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#f7e1d7]">
                  Pessoas em "{activeSpace.name}"
                </h3>
                <span className="text-xs font-semibold text-[#b0c4b1] tabular-nums">
                  {activeSpaceMembers.length}/10
                </span>
              </header>

              <ul className="divide-y divide-[#dedbd2]/10">
                {activeSpaceMembers.map((member) => {
                  const isMe = member.uid === currentUser.uid;
                  const canRemove =
                    member.uid !== activeSpace.ownerId && (isSpaceOwner || isMe);

                  return (
                    <li
                      key={member.uid}
                      className="px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#dedbd2] truncate">
                          @{member.username} {isMe ? '(Você)' : ''}
                        </p>
                        <p className="text-xs text-[#b0c4b1]">
                          {member.role === 'owner' ? 'Responsável pela lista' : 'Colaborador'}
                        </p>
                      </div>

                      {canRemove && (
                        <button
                          type="button"
                          onClick={() => void onRemoveMemberFromActiveSpace(member.uid)}
                          className="min-h-[38px] px-3 rounded-xl bg-[#364143] hover:bg-[#556466] text-xs font-semibold text-[#edafb8] cursor-pointer shrink-0"
                        >
                          {isMe ? 'Sair' : 'Remover'}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
