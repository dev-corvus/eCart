import { BookOpen, ShoppingCart, UserRound, Users } from 'lucide-react';
import { AppTab } from '../types/ecart';

interface BottomNavProps {
  activeTab: AppTab;
  pendingItemsCount: number;
  pendingFriendInvitesCount: number;
  userPhoto?: string | null;
  onSelectTab: (tab: AppTab) => void;
}

export function BottomNav({
  activeTab,
  pendingItemsCount,
  pendingFriendInvitesCount,
  userPhoto,
  onSelectTab,
}: BottomNavProps) {
  return (
    <nav
      aria-label="Navegação principal"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#364143]/95 backdrop-blur-md border-t border-[#dedbd2]/15 pb-safe"
    >
      <div className="max-w-lg mx-auto h-16 px-2 grid grid-cols-4 items-center gap-1">
        <button
          type="button"
          onClick={() => onSelectTab('lista')}
          aria-current={activeTab === 'lista' ? 'page' : undefined}
          className={`min-h-[48px] flex flex-col items-center justify-center rounded-2xl transition-colors cursor-pointer ${
            activeTab === 'lista'
              ? 'text-[#edafb8]'
              : 'text-[#dedbd2]/70 hover:text-[#f7e1d7]'
          }`}
        >
          <div className="flex items-center justify-center">
            <ShoppingCart
              className={`w-[21px] h-[21px] ${activeTab === 'lista' ? 'stroke-[2.5]' : ''}`}
              aria-hidden="true"
            />
            {pendingItemsCount > 0 && (
              <span className="ml-0.5 text-[11px] font-bold tabular-nums">
                ({pendingItemsCount})
              </span>
            )}
          </div>
          <span className="text-[11px] font-bold tracking-tight mt-0.5">Lista</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('receitas')}
          aria-current={activeTab === 'receitas' ? 'page' : undefined}
          className={`min-h-[48px] flex flex-col items-center justify-center rounded-2xl transition-colors cursor-pointer ${
            activeTab === 'receitas'
              ? 'text-[#edafb8]'
              : 'text-[#dedbd2]/70 hover:text-[#f7e1d7]'
          }`}
        >
          <BookOpen
            className={`w-[21px] h-[21px] ${activeTab === 'receitas' ? 'stroke-[2.5]' : ''}`}
            aria-hidden="true"
          />
          <span className="text-[11px] font-bold tracking-tight mt-0.5">Receitas</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('amigos')}
          aria-current={activeTab === 'amigos' ? 'page' : undefined}
          className={`min-h-[48px] flex flex-col items-center justify-center rounded-2xl transition-colors cursor-pointer ${
            activeTab === 'amigos'
              ? 'text-[#edafb8]'
              : 'text-[#dedbd2]/70 hover:text-[#f7e1d7]'
          }`}
        >
          <div className="flex items-center justify-center">
            <Users
              className={`w-[21px] h-[21px] ${activeTab === 'amigos' ? 'stroke-[2.5]' : ''}`}
              aria-hidden="true"
            />
            {pendingFriendInvitesCount > 0 && (
              <span className="ml-0.5 text-[11px] font-bold text-[#edafb8] tabular-nums">
                ({pendingFriendInvitesCount})
              </span>
            )}
          </div>
          <span className="text-[11px] font-bold tracking-tight mt-0.5">Amigos</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('perfil')}
          aria-current={activeTab === 'perfil' ? 'page' : undefined}
          className={`min-h-[48px] flex flex-col items-center justify-center rounded-2xl transition-colors cursor-pointer ${
            activeTab === 'perfil'
              ? 'text-[#edafb8]'
              : 'text-[#dedbd2]/70 hover:text-[#f7e1d7]'
          }`}
        >
          {userPhoto ? (
            <img
              src={userPhoto}
              alt="Foto do perfil"
              className={`w-[23px] h-[23px] rounded-full object-cover ${
                activeTab === 'perfil'
                  ? 'ring-2 ring-[#edafb8]'
                  : 'ring-1 ring-[#dedbd2]/30'
              }`}
            />
          ) : (
            <UserRound
              className={`w-[21px] h-[21px] ${activeTab === 'perfil' ? 'stroke-[2.5]' : ''}`}
              aria-hidden="true"
            />
          )}
          <span className="text-[11px] font-bold tracking-tight mt-0.5">Perfil</span>
        </button>
      </div>
    </nav>
  );
}
