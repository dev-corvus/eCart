import {
  Check,
  Copy,
  LogOut,
  Plus,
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

            <ul className="space-y-2">
              {spaces.map((space) => {
                const isActive = activeSpace?.id === space.id;
                return (
                  <li key={space.id}>
                    <button
                      type="button"
                      onClick={() => onSelectSpace(space.id)}
                      className={`w-full min-h-[52px] px-4 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#edafb8] text-[#232b2d]'
                          : 'bg-[#364143] text-[#dedbd2] hover:bg-[#556466]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">{space.name}</p>
                        <p
                          className={`text-xs tabular-nums ${
                            isActive ? 'text-[#232b2d]/80 font-semibold' : 'text-[#b0c4b1]'
                          }`}
                        >
                          {space.memberIds.length}{' '}
                          {space.memberIds.length === 1 ? 'participante' : 'participantes'}
                          {space.ownerId === currentUser.uid ? ' · Criada por você' : ' · Convidado'}
                        </p>
                      </div>

                      {isActive && (
                        <span className="text-xs font-extrabold shrink-0">Ativa</span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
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
