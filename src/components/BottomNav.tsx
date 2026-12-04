import { BookOpen, Plus, ShoppingCart } from 'lucide-react';
import { AppTab } from '../types/ecart';

interface BottomNavProps {
  activeTab: AppTab;
  pendingItemsCount: number;
  missingIngredientsCount: number;
  onSelectTab: (tab: AppTab) => void;
  onQuickAdd: () => void;
}

export function BottomNav({
  activeTab,
  pendingItemsCount,
  missingIngredientsCount,
  onSelectTab,
  onQuickAdd,
}: BottomNavProps) {
  return (
    <nav
      aria-label="Navegação principal"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#364143]/95 backdrop-blur-md border-t border-[#dedbd2]/15 pb-safe"
    >
      <div className="max-w-lg mx-auto h-16 px-4 grid grid-cols-3 items-center gap-2">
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
          <div className="relative flex items-center justify-center">
            <ShoppingCart
              className={`w-[22px] h-[22px] ${activeTab === 'lista' ? 'stroke-[2.5]' : ''}`}
              aria-hidden="true"
            />
            {pendingItemsCount > 0 && (
              <span className="ml-1 text-[11px] font-bold tabular-nums">
                ({pendingItemsCount})
              </span>
            )}
          </div>
          <span className="text-[11px] font-bold tracking-tight mt-0.5">Lista</span>
        </button>

        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={onQuickAdd}
            aria-label={activeTab === 'lista' ? 'Adicionar item na lista' : 'Adicionar nova receita'}
            className="min-h-[46px] px-5 rounded-2xl bg-[#edafb8] hover:bg-[#f7e1d7] active:scale-[0.97] text-[#232b2d] font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-lg shadow-black/20 transition-all cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
            <span>{activeTab === 'lista' ? 'Item' : 'Receita'}</span>
          </button>
        </div>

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
          <div className="relative flex items-center justify-center">
            <BookOpen
              className={`w-[22px] h-[22px] ${activeTab === 'receitas' ? 'stroke-[2.5]' : ''}`}
              aria-hidden="true"
            />
            {missingIngredientsCount > 0 && (
              <span className="ml-1 text-[11px] font-bold tabular-nums">
                ({missingIngredientsCount})
              </span>
            )}
          </div>
          <span className="text-[11px] font-bold tracking-tight mt-0.5">Receitas</span>
        </button>
      </div>
    </nav>
  );
}
