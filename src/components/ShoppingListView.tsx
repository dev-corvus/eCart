import {
  Check,
  ChevronDown,
  ChevronUp,
  FolderCog,
  Pencil,
  Plus,
  Search,
  ShoppingBasket,
  Store,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  normalizeSearchText,
  resolveCatalogCategoryId,
  searchBrazilianCatalog,
} from '../data/brazilianCatalog';
import {
  Category,
  ShoppingItem,
  SpaceMember,
  StoreIconKey,
  StorePlace,
  UserProfile,
} from '../types/ecart';
import { CategoryIcon } from './CategoryIcon';
import { StoreIcon } from './StoreIcon';

interface ShoppingListViewProps {
  currentUser: UserProfile;
  members: SpaceMember[];
  items: ShoppingItem[];
  categories: Category[];
  storePlaces: StorePlace[];
  availableStores: string[];
  activeStore: string;
  onSelectStore: (store: string) => void;
  onToggleCheck: (id: string) => void;
  onAssignItem: (itemId: string, uid: string | null, username: string | null) => void;
  onEditItem: (item: ShoppingItem) => void;
  onDeleteItem: (id: string) => void;
  onClearChecked: () => void;
  onOpenNewItem: () => void;
  onOpenNewItemForCategory: (
    categoryId: string,
    store: string | null,
    assigneeUid: string | null
  ) => void;
  onQuickAddCatalogItem: (data: {
    name: string;
    categoryId: string;
    store: string | null;
    assigneeUid: string | null;
    assigneeUsername: string | null;
  }) => Promise<void>;
  onOpenCategories: () => void;
  onOpenStores: () => void;
}

export function ShoppingListView({
  currentUser,
  members,
  items,
  categories,
  storePlaces,
  availableStores,
  activeStore,
  onSelectStore,
  onToggleCheck,
  onAssignItem,
  onEditItem,
  onDeleteItem,
  onClearChecked,
  onOpenNewItem,
  onOpenNewItemForCategory,
  onQuickAddCatalogItem,
  onOpenCategories,
  onOpenStores,
}: ShoppingListViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState<'all' | 'mine' | 'unassigned' | string>('all');
  const [showCheckedSection, setShowCheckedSection] = useState(true);
  const [showProgressChecked, setShowProgressChecked] = useState(false);
  const [confirmClearCart, setConfirmClearCart] = useState(false);
  const [addingSuggestionKey, setAddingSuggestionKey] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchesStore = activeStore === 'Todos' || item.store === activeStore;
      if (!matchesStore) return false;

      if (assigneeFilter === 'mine' && item.assignedToUid !== currentUser.uid) {
        return false;
      }
      if (assigneeFilter === 'unassigned' && item.assignedToUid !== null) {
        return false;
      }
      if (
        assigneeFilter !== 'all' &&
        assigneeFilter !== 'mine' &&
        assigneeFilter !== 'unassigned' &&
        item.assignedToUid !== assigneeFilter
      ) {
        return false;
      }

      if (!query) return true;
      return (
        item.name.toLowerCase().includes(query) ||
        item.shortDescription.toLowerCase().includes(query) ||
        item.store.toLowerCase().includes(query) ||
        (item.assignedToUsername ?? '').toLowerCase().includes(query)
      );
    });
  }, [items, activeStore, assigneeFilter, currentUser.uid, searchQuery]);

  const pendingItems = useMemo(
    () => filteredItems.filter((item) => !item.checked),
    [filteredItems]
  );

  const checkedItems = useMemo(
    () => filteredItems.filter((item) => item.checked),
    [filteredItems]
  );

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    categories.forEach((cat) => map.set(cat.id, cat));
    return map;
  }, [categories]);

  const storeIconMap = useMemo(() => {
    const map = new Map<string, StoreIconKey>();
    storePlaces.forEach((s) => map.set(s.name.toLowerCase(), s.icon));
    return map;
  }, [storePlaces]);

  const getStoreIcon = (storeName: string): StoreIconKey =>
    storeIconMap.get(storeName.trim().toLowerCase()) ?? 'store';

  const groupedPending = useMemo(() => {
    const groups = new Map<string, ShoppingItem[]>();
    pendingItems.forEach((item) => {
      const catId = categoryMap.has(item.categoryId) ? item.categoryId : 'cat-outros';
      const list = groups.get(catId) ?? [];
      list.push(item);
      groups.set(catId, list);
    });

    const showEmptyCustom =
      assigneeFilter === 'all' && activeStore === 'Todos' && !searchQuery.trim();

    return categories
      .filter(
        (cat) =>
          (groups.get(cat.id)?.length ?? 0) > 0 ||
          (Boolean(cat.isCustom) && showEmptyCustom)
      )
      .map((cat) => ({
        category: cat,
        items: groups.get(cat.id) ?? [],
      }));
  }, [pendingItems, categories, categoryMap, assigneeFilter, activeStore, searchQuery]);

  const resolvedFilterStore = activeStore !== 'Todos' ? activeStore : null;
  const resolvedFilterAssigneeUid =
    assigneeFilter === 'mine'
      ? currentUser.uid
      : assigneeFilter !== 'all' && assigneeFilter !== 'unassigned'
        ? assigneeFilter
        : null;
  const resolvedFilterAssigneeUsername = resolvedFilterAssigneeUid
    ? members.find((m) => m.uid === resolvedFilterAssigneeUid)?.username ??
      (resolvedFilterAssigneeUid === currentUser.uid ? currentUser.username : null)
    : null;

  const catalogSuggestions = useMemo(
    () => searchBrazilianCatalog(searchQuery, 8),
    [searchQuery]
  );

  const pendingItemNamesNormalized = useMemo(
    () =>
      new Set(
        items.filter((i) => !i.checked).map((i) => normalizeSearchText(i.name))
      ),
    [items]
  );

  const hasExactSuggestionMatch = useMemo(() => {
    const q = normalizeSearchText(searchQuery);
    if (!q) return false;
    return catalogSuggestions.some((s) => normalizeSearchText(s.name) === q);
  }, [catalogSuggestions, searchQuery]);

  const handleQuickAddSuggestion = async (name: string, categoryId: string) => {
    setAddingSuggestionKey(name);
    try {
      await onQuickAddCatalogItem({
        name,
        categoryId,
        store: resolvedFilterStore,
        assigneeUid: resolvedFilterAssigneeUid,
        assigneeUsername: resolvedFilterAssigneeUsername,
      });
    } finally {
      setAddingSuggestionKey(null);
    }
  };

  const totalCount = filteredItems.length;
  const checkedCount = checkedItems.length;
  const pendingCount = pendingItems.length;
  const progressPercent = totalCount > 0 ? Math.round((checkedCount / totalCount) * 100) : 0;

  const renderProgressCheckedList = () => {
    if (checkedItems.length === 0) {
      return (
        <p className="px-4 py-3 text-xs text-[#dedbd2]/70 border-t border-[#dedbd2]/10">
          Nenhum item marcado ainda.
        </p>
      );
    }

    return (
      <ul className="divide-y divide-[#dedbd2]/10 border-t border-[#dedbd2]/10">
        {checkedItems.map((item) => {
          const cat = categoryMap.get(item.categoryId);
          return (
            <li key={item.id} className="px-2.5 py-1.5 hover:bg-[#556466]/30 transition-colors">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleCheck(item.id)}
                  aria-label={`Desmarcar ${item.name} e voltar para a lista`}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl cursor-pointer shrink-0"
                >
                  <span className="w-6 h-6 rounded-lg bg-[#b0c4b1] text-[#232b2d] flex items-center justify-center">
                    <Check className="w-3.5 h-3.5 stroke-[2.75]" aria-hidden="true" />
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleCheck(item.id)}
                  className="flex-1 min-w-0 text-left py-1 cursor-pointer"
                >
                  <p className="text-sm font-semibold text-[#dedbd2]/75 line-through truncate">
                    {item.name}
                  </p>
                  <p className="text-xs text-[#b0c4b1]/85 truncate">
                    {[cat?.name, item.store, item.shortDescription].filter(Boolean).join(' · ')}
                  </p>
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <div className="space-y-5">
      {/* Toolbar: Search + Category Management + Quick Add */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 lg:max-w-md">
          <Search
            className="w-4 h-4 text-[#b0c4b1] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar produto, mercado ou responsável..."
            aria-label="Buscar produto, mercado ou responsável"
            className="w-full min-h-[44px] pl-11 pr-10 py-2.5 rounded-2xl bg-[#3f4b4d] text-[#dedbd2] placeholder:text-[#dedbd2]/50 border border-[#dedbd2]/15 focus:outline-none focus:border-[#edafb8] transition-colors text-sm"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Limpar busca"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl text-[#dedbd2]/70 hover:text-[#f7e1d7] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {/* Direct Catalog Quick-Add Dropdown */}
          {searchQuery.trim().length >= 2 && (
            <div className="mt-2 lg:mt-0 lg:absolute lg:left-0 lg:right-0 lg:top-full lg:mt-1.5 z-30 rounded-2xl bg-[#364143] border border-[#dedbd2]/15 shadow-2xl overflow-hidden">
              <div className="px-3.5 py-2 border-b border-[#dedbd2]/10 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#b0c4b1]">
                  Adicionar direto à lista
                </span>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-xs font-semibold text-[#dedbd2]/70 hover:text-[#f7e1d7] cursor-pointer"
                >
                  Fechar
                </button>
              </div>
              <ul className="divide-y divide-[#dedbd2]/10 max-h-72 overflow-y-auto">
                {catalogSuggestions.map((suggestion) => {
                  const catId = resolveCatalogCategoryId(suggestion, categories);
                  const cat = categoryMap.get(catId);
                  const alreadyInList = pendingItemNamesNormalized.has(
                    normalizeSearchText(suggestion.name)
                  );
                  const isAdding = addingSuggestionKey === suggestion.name;

                  return (
                    <li key={suggestion.name}>
                      <button
                        type="button"
                        disabled={isAdding}
                        onClick={() => void handleQuickAddSuggestion(suggestion.name, catId)}
                        className="w-full min-h-[48px] px-3.5 py-2 flex items-center justify-between gap-3 text-left hover:bg-[#556466]/45 transition-colors cursor-pointer disabled:opacity-60"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-8 h-8 rounded-xl bg-[#3f4b4d] text-[#edafb8] flex items-center justify-center shrink-0">
                            <CategoryIcon icon={cat?.icon ?? 'package'} className="w-4 h-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#dedbd2] truncate">
                              {suggestion.name}
                            </p>
                            <p className="text-xs text-[#b0c4b1] truncate">
                              {cat?.name ?? 'Outros'}
                              {alreadyInList ? ' · Já está na lista' : ''}
                            </p>
                          </div>
                        </div>

                        <span className="min-h-[34px] px-3 py-1 rounded-xl bg-[#edafb8] text-[#232b2d] text-xs font-bold inline-flex items-center gap-1 shrink-0">
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{isAdding ? '...' : 'Adicionar'}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}

                {!hasExactSuggestionMatch && (
                  <li>
                    <button
                      type="button"
                      disabled={addingSuggestionKey === searchQuery.trim()}
                      onClick={() =>
                        void handleQuickAddSuggestion(
                          searchQuery.trim(),
                          categoryMap.has('cat-outros')
                            ? 'cat-outros'
                            : categories[0]?.id ?? 'cat-outros'
                        )
                      }
                      className="w-full min-h-[48px] px-3.5 py-2 flex items-center justify-between gap-3 text-left hover:bg-[#556466]/45 transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-8 h-8 rounded-xl bg-[#3f4b4d] text-[#b0c4b1] flex items-center justify-center shrink-0">
                          <Plus className="w-4 h-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#f7e1d7] truncate">
                            Adicionar &ldquo;{searchQuery.trim()}&rdquo;
                          </p>
                          <p className="text-xs text-[#dedbd2]/70 truncate">
                            Item personalizado · {categoryMap.get('cat-outros')?.name ?? 'Outros'}
                          </p>
                        </div>
                      </div>
                      <span className="min-h-[34px] px-3 py-1 rounded-xl bg-[#b0c4b1] text-[#232b2d] text-xs font-bold inline-flex items-center gap-1 shrink-0">
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Criar</span>
                      </span>
                    </button>
                  </li>
                )}
              </ul>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenCategories}
            className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#3f4b4d] hover:bg-[#556466] text-[#f7e1d7] border border-[#dedbd2]/15 text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FolderCog className="w-4 h-4 text-[#edafb8]" aria-hidden="true" />
            <span>Categorias</span>
          </button>

          <button
            type="button"
            onClick={onOpenNewItem}
            className="hidden sm:inline-flex min-h-[44px] px-5 py-2 rounded-2xl bg-[#edafb8] hover:bg-[#f7e1d7] text-[#232b2d] text-sm font-bold items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Adicionar item</span>
          </button>
        </div>
      </div>

      {/* Store Filter Rail */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#f7e1d7]/80 flex items-center gap-1.5">
            <Store className="w-3.5 h-3.5 text-[#b0c4b1]" aria-hidden="true" />
            Filtrar por onde comprar
          </span>
          <div className="flex items-center gap-3">
            {activeStore !== 'Todos' && (
              <button
                type="button"
                onClick={() => onSelectStore('Todos')}
                className="text-xs font-semibold text-[#dedbd2]/80 hover:underline cursor-pointer py-1 px-1"
              >
                Ver todos
              </button>
            )}
            <button
              type="button"
              onClick={onOpenStores}
              className="text-xs font-bold text-[#edafb8] hover:text-[#f7e1d7] inline-flex items-center gap-1 cursor-pointer py-1 px-1.5"
            >
              <Pencil className="w-3 h-3" aria-hidden="true" />
              <span>Editar locais</span>
            </button>
          </div>
        </div>

        <div
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
          role="tablist"
          aria-label="Filtrar lista por mercado"
        >
          {['Todos', ...availableStores].map((store) => {
            const isActive = activeStore === store;
            const storePendingCount = items.filter(
              (i) => !i.checked && (store === 'Todos' || i.store === store)
            ).length;

            return (
              <button
                key={store}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectStore(store)}
                className={`min-h-[44px] px-4 py-2 rounded-2xl text-sm font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2 cursor-pointer ${
                  isActive
                    ? 'bg-[#edafb8] text-[#232b2d]'
                    : 'bg-[#3f4b4d] text-[#dedbd2] hover:bg-[#556466] border border-[#dedbd2]/12'
                }`}
              >
                {store !== 'Todos' && (
                  <StoreIcon
                    icon={getStoreIcon(store)}
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-[#232b2d]' : 'text-[#b0c4b1]'
                    }`}
                  />
                )}
                <span>{store}</span>
                <span
                  className={`text-xs tabular-nums ${
                    isActive ? 'text-[#232b2d]/75 font-bold' : 'text-[#b0c4b1]'
                  }`}
                >
                  {storePendingCount}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Assignee Filter Rail (Supermarket Division of Responsibilities) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#f7e1d7]/80 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#b0c4b1]" aria-hidden="true" />
            Quem vai pegar no supermercado
          </span>
          {assigneeFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setAssigneeFilter('all')}
              className="text-xs font-semibold text-[#edafb8] hover:underline cursor-pointer py-1 px-2"
            >
              Mostrar todos
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {[
            { id: 'all', label: 'Todos' },
            { id: 'mine', label: `Comigo (@${currentUser.username})` },
            { id: 'unassigned', label: 'Sem responsável' },
            ...members
              .filter((m) => m.uid !== currentUser.uid)
              .map((m) => ({ id: m.uid, label: `@${m.username}` })),
          ].map((filterOpt) => {
            const isActive = assigneeFilter === filterOpt.id;
            return (
              <button
                key={filterOpt.id}
                type="button"
                onClick={() => setAssigneeFilter(filterOpt.id)}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[#b0c4b1] text-[#232b2d]'
                    : 'bg-[#364143] text-[#dedbd2] hover:bg-[#556466] border border-[#dedbd2]/10'
                }`}
              >
                {filterOpt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content + Desktop Summary Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left/Main Column: Categories & Items */}
        <div className="lg:col-span-8 space-y-5">
          {/* Compact Mobile Progress Bar (Expandable Checked Items) */}
          <div className="lg:hidden rounded-2xl bg-[#3f4b4d] border border-[#dedbd2]/12 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowProgressChecked((prev) => !prev)}
              aria-expanded={showProgressChecked}
              className="w-full p-4 space-y-2.5 text-left hover:bg-[#556466]/25 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="font-semibold text-[#f7e1d7]">
                  {pendingCount === 0 && totalCount > 0
                    ? 'Tudo no carrinho!'
                    : `Faltam ${pendingCount} ${pendingCount === 1 ? 'item' : 'itens'}`}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#b0c4b1] tabular-nums shrink-0">
                  <span>
                    {checkedCount}/{totalCount} no carrinho
                  </span>
                  {showProgressChecked ? (
                    <ChevronUp className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  )}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[#364143] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#b0c4b1] transition-all duration-200"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </button>
            {showProgressChecked && renderProgressCheckedList()}
          </div>

          {/* Empty State */}
          {totalCount === 0 && (
            <div className="rounded-3xl bg-[#3f4b4d] border border-[#dedbd2]/12 p-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#364143] text-[#edafb8] flex items-center justify-center mx-auto">
                <ShoppingBasket className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="space-y-1 max-w-sm mx-auto">
                <h2 className="text-lg font-bold text-[#f7e1d7]">
                  {searchQuery
                    ? 'Nenhum produto encontrado'
                    : assigneeFilter !== 'all'
                      ? 'Nenhum item atribuído neste filtro'
                      : activeStore !== 'Todos'
                        ? `Nada pendente em ${activeStore}`
                        : 'Sua lista está vazia'}
                </h2>
                <p className="text-sm text-[#dedbd2]/80">
                  {searchQuery || assigneeFilter !== 'all'
                    ? 'Tente mudar os filtros acima para visualizar outros produtos.'
                    : 'Adicione o que está faltando em casa ou envie ingredientes das receitas.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenNewItem}
                className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-[#edafb8] hover:bg-[#f7e1d7] text-[#232b2d] text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Adicionar item</span>
              </button>
            </div>
          )}

          {/* Pending Items Grouped by Category */}
          {groupedPending.length > 0 && (
            <div className="space-y-4">
              {groupedPending.map(({ category, items: catItems }) => (
                <section
                  key={category.id}
                  aria-label={`Categoria ${category.name}`}
                  className="rounded-3xl bg-[#3f4b4d] border border-[#dedbd2]/12 overflow-hidden"
                >
                  <header
                    className={`px-4 py-3 flex items-center justify-between gap-2 ${
                      catItems.length > 0 ? 'border-b border-[#dedbd2]/10' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-xl bg-[#364143] text-[#edafb8] flex items-center justify-center shrink-0">
                        <CategoryIcon icon={category.icon} className="w-4 h-4" />
                      </span>
                      <h2 className="text-base font-bold text-[#f7e1d7] truncate">
                        {category.name}
                      </h2>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-semibold text-[#b0c4b1] tabular-nums">
                        {catItems.length} {catItems.length === 1 ? 'item' : 'itens'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenNewItemForCategory(
                            category.id,
                            resolvedFilterStore,
                            resolvedFilterAssigneeUid
                          )
                        }
                        aria-label={`Adicionar item em ${category.name}`}
                        title={`Adicionar item em ${category.name}`}
                        className="min-w-[38px] min-h-[38px] rounded-xl bg-[#364143] hover:bg-[#edafb8] text-[#edafb8] hover:text-[#232b2d] border border-[#dedbd2]/12 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Plus className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </header>

                  {catItems.length > 0 && (
                    <ul className="divide-y divide-[#dedbd2]/10">
                    {catItems.map((item) => {
                      const isMine = item.assignedToUid === currentUser.uid;
                      return (
                        <li
                          key={item.id}
                          onClick={() => onEditItem(item)}
                          className="px-2.5 py-2 hover:bg-[#556466]/35 transition-colors space-y-1.5 cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleCheck(item.id);
                              }}
                              aria-label={`Marcar ${item.name} no carrinho físico`}
                              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-2xl group cursor-pointer shrink-0"
                            >
                              <span className="w-7 h-7 rounded-xl border-2 border-[#edafb8] group-hover:bg-[#edafb8]/20 flex items-center justify-center transition-colors">
                                <Check
                                  className="w-4 h-4 text-[#edafb8] opacity-0 group-hover:opacity-60 transition-opacity"
                                  aria-hidden="true"
                                />
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onEditItem(item);
                              }}
                              aria-label={`Editar ${item.name}`}
                              className="flex-1 min-w-0 text-left py-1 cursor-pointer"
                            >
                              <p className="text-[15px] font-bold text-[#dedbd2] leading-snug truncate">
                                {item.name}
                              </p>
                              <p className="text-xs text-[#f7e1d7]/75 mt-0.5 truncate">
                                {[
                                  item.shortDescription,
                                  item.store,
                                  item.sourceRecipeTitle
                                    ? `Receita: ${item.sourceRecipeTitle}`
                                    : '',
                                  `Por @${item.addedByUsername}`,
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </p>
                            </button>

                            <div className="flex items-center shrink-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteItem(item.id);
                                }}
                                aria-label={`Remover ${item.name}`}
                                className="min-w-[42px] min-h-[42px] flex items-center justify-center rounded-xl text-[#dedbd2]/65 hover:text-[#edafb8] hover:bg-[#364143] transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </div>
                          </div>

                          {/* Supermarket Grab Assignee Selector (hidden on specific user tabs) */}
                          {(assigneeFilter === 'all' || assigneeFilter === 'unassigned') && (
                            <div className="pl-[52px] pr-2 pb-1 flex items-center justify-between gap-2 flex-wrap">
                              <div
                                className="flex items-center gap-1.5 text-xs"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <UserCheck
                                  className={`w-3.5 h-3.5 ${
                                    item.assignedToUid ? 'text-[#b0c4b1]' : 'text-[#dedbd2]/50'
                                  }`}
                                  aria-hidden="true"
                                />
                                <select
                                  value={item.assignedToUid ?? ''}
                                  aria-label={`Escolher responsável para pegar ${item.name}`}
                                  onChange={(e) => {
                                    const selectedUid = e.target.value || null;
                                    const selectedMember = members.find(
                                      (m) => m.uid === selectedUid
                                    );
                                    onAssignItem(
                                      item.id,
                                      selectedUid,
                                      selectedMember?.username ?? null
                                    );
                                  }}
                                  className={`min-h-[34px] px-2.5 py-1 rounded-xl text-xs font-semibold border transition-colors focus:outline-none focus:border-[#edafb8] cursor-pointer ${
                                    isMine
                                      ? 'bg-[#b0c4b1]/20 text-[#b0c4b1] border-[#b0c4b1]/40'
                                      : item.assignedToUid
                                        ? 'bg-[#364143] text-[#f7e1d7] border-[#dedbd2]/15'
                                        : 'bg-[#364143] text-[#dedbd2]/70 border-[#dedbd2]/10'
                                  }`}
                                >
                                  <option value="">Responsável: Qualquer um</option>
                                  {members.map((member) => (
                                    <option key={member.uid} value={member.uid}>
                                      {member.uid === currentUser.uid
                                        ? `Eu (@${member.username})`
                                        : `@${member.username}`}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              {!isMine && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onAssignItem(item.id, currentUser.uid, currentUser.username);
                                  }}
                                  className="min-h-[34px] px-3 py-1 rounded-xl bg-[#364143] hover:bg-[#556466] text-xs font-bold text-[#edafb8] transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  Eu pego
                                </button>
                              )}
                            </div>
                          )}
                        </li>
                      );
                    })}
                    </ul>
                  )}
                </section>
              ))}
            </div>
          )}

          {/* Checked Items Section ("No Carrinho" at the bottom) */}
          {checkedItems.length > 0 && (
            <section
              aria-label="Itens no carrinho"
              className="rounded-3xl bg-[#364143]/90 border border-[#b0c4b1]/25 overflow-hidden"
            >
              <div className="px-4 py-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setShowCheckedSection((prev) => !prev)}
                  className="min-h-[44px] flex items-center gap-2.5 text-left cursor-pointer"
                  aria-expanded={showCheckedSection}
                >
                  <span className="w-7 h-7 rounded-xl bg-[#b0c4b1] text-[#232b2d] flex items-center justify-center">
                    <Check className="w-4 h-4 stroke-[2.75]" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-bold text-[#b0c4b1]">
                    No Carrinho ({checkedItems.length})
                  </span>
                  {showCheckedSection ? (
                    <ChevronUp className="w-4 h-4 text-[#b0c4b1]" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#b0c4b1]" aria-hidden="true" />
                  )}
                </button>

                {!confirmClearCart ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClearCart(true)}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold text-[#f7e1d7]/85 hover:bg-[#3f4b4d] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Limpar carrinho
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onClearChecked();
                        setConfirmClearCart(false);
                      }}
                      className="min-h-[38px] px-3 py-1 rounded-xl bg-[#edafb8] text-[#232b2d] text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      Confirmar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearCart(false)}
                      className="min-h-[38px] px-2.5 py-1 rounded-xl bg-[#3f4b4d] text-[#dedbd2] text-xs font-semibold cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                )}
              </div>

              {showCheckedSection && (
                <ul className="divide-y divide-[#dedbd2]/10 border-t border-[#dedbd2]/10">
                  {checkedItems.map((item) => {
                    const cat = categoryMap.get(item.categoryId);
                    return (
                      <li
                        key={item.id}
                        className="flex items-center gap-2 px-2.5 py-2 opacity-85 hover:opacity-100 transition-opacity"
                      >
                        <button
                          type="button"
                          onClick={() => onToggleCheck(item.id)}
                          aria-label={`Tirar ${item.name} do carrinho`}
                          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-2xl cursor-pointer shrink-0"
                        >
                          <span className="w-7 h-7 rounded-xl bg-[#b0c4b1] text-[#232b2d] flex items-center justify-center">
                            <Check className="w-4 h-4 stroke-[2.75]" aria-hidden="true" />
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleCheck(item.id)}
                          className="flex-1 min-w-0 text-left py-1.5 cursor-pointer"
                        >
                          <p className="text-[15px] font-semibold text-[#dedbd2]/75 line-through truncate">
                            {item.name}
                          </p>
                          <p className="text-xs text-[#b0c4b1]/90 mt-0.5 truncate">
                            {[
                              item.checkedByUsername
                                ? `No carrinho por @${item.checkedByUsername}`
                                : 'No carrinho',
                              cat?.name,
                              item.store,
                              item.shortDescription,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteItem(item.id)}
                          aria-label={`Remover ${item.name}`}
                          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#dedbd2]/55 hover:text-[#edafb8] hover:bg-[#3f4b4d] transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          )}
        </div>

        {/* Desktop Side Panel: Progress Summary & Store Breakdown */}
        <aside className="hidden lg:block lg:col-span-4 sticky top-6 space-y-4">
          <div className="rounded-3xl bg-[#3f4b4d] border border-[#dedbd2]/12 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowProgressChecked((prev) => !prev)}
              aria-expanded={showProgressChecked}
              className="w-full p-5 pb-4 space-y-4 text-left hover:bg-[#556466]/25 transition-colors cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#b0c4b1]">Resumo da compra</p>
                  <h3 className="text-xl font-bold text-[#f7e1d7] tabular-nums">
                    {pendingCount === 0 && totalCount > 0
                      ? 'Compra concluída'
                      : `${pendingCount} ${pendingCount === 1 ? 'item faltando' : 'itens faltando'}`}
                  </h3>
                </div>
                <span className="mt-1 text-[#b0c4b1] shrink-0">
                  {showProgressChecked ? (
                    <ChevronUp className="w-5 h-5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-5 h-5" aria-hidden="true" />
                  )}
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs text-[#dedbd2]/80 tabular-nums">
                  <span>No carrinho: {checkedCount}</span>
                  <span>{progressPercent}%</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#364143] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#b0c4b1] transition-all duration-200"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>
            </button>

            {showProgressChecked && renderProgressCheckedList()}

            <div className="p-5 pt-4">
              <button
                type="button"
                onClick={onOpenNewItem}
                className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-[#edafb8] hover:bg-[#f7e1d7] text-[#232b2d] text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Adicionar item faltante</span>
              </button>
            </div>
          </div>

          <div className="rounded-3xl bg-[#3f4b4d] border border-[#dedbd2]/12 p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#f7e1d7]">Por mercado</h3>
              <button
                type="button"
                onClick={onOpenStores}
                className="text-xs font-bold text-[#edafb8] hover:underline cursor-pointer"
              >
                Editar
              </button>
            </div>
            <ul className="space-y-2">
              {availableStores.map((store) => {
                const count = items.filter((i) => !i.checked && i.store === store).length;
                const isSelected = activeStore === store;
                return (
                  <li key={store}>
                    <button
                      type="button"
                      onClick={() => onSelectStore(isSelected ? 'Todos' : store)}
                      className={`w-full min-h-[44px] px-3.5 py-2 rounded-2xl flex items-center justify-between gap-2 text-sm transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#edafb8] text-[#232b2d] font-bold'
                          : 'bg-[#364143] text-[#dedbd2] hover:bg-[#556466]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <StoreIcon
                          icon={getStoreIcon(store)}
                          className={`w-4 h-4 shrink-0 ${
                            isSelected ? 'text-[#232b2d]' : 'text-[#b0c4b1]'
                          }`}
                        />
                        <span className="truncate">{store}</span>
                      </span>
                      <span className="tabular-nums text-xs font-bold shrink-0">
                        {count} {count === 1 ? 'item' : 'itens'}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
