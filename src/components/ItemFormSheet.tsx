import { FolderPlus, Pencil, Plus, X } from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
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

interface ItemFormSheetProps {
  isOpen: boolean;
  editingItem: ShoppingItem | null;
  categories: Category[];
  storePlaces: StorePlace[];
  stores: string[];
  members: SpaceMember[];
  currentUser: UserProfile;
  defaultStore?: string | null;
  defaultCategoryId?: string | null;
  defaultAssigneeUid?: string | null;
  blankUnselected?: boolean;
  onClose: () => void;
  onSave: (data: {
    id?: string;
    name: string;
    shortDescription: string;
    store: string;
    categoryId: string;
    assignedToUid: string | null;
    assignedToUsername: string | null;
  }) => Promise<void> | void;
  onQuickCreateCategory: (name: string) => Promise<Category>;
  onOpenStores: () => void;
}

export function ItemFormSheet({
  isOpen,
  editingItem,
  categories,
  storePlaces,
  stores,
  members,
  currentUser,
  defaultStore,
  defaultCategoryId,
  defaultAssigneeUid,
  blankUnselected = false,
  onClose,
  onSave,
  onQuickCreateCategory,
  onOpenStores,
}: ItemFormSheetProps) {
  const [name, setName] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [store, setStore] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? 'cat-alimentos');
  const [assignedToUid, setAssignedToUid] = useState<string>('');
  const [showNewCategoryInput, setShowNewCategoryInput] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingItem) {
      setName(editingItem.name);
      setShortDescription(editingItem.shortDescription);
      setStore(editingItem.store);
      setCategoryId(editingItem.categoryId);
      setAssignedToUid(editingItem.assignedToUid ?? '');
    } else {
      setName('');
      setShortDescription('');
      const hasSpecificStore = Boolean(defaultStore && defaultStore !== 'Todos');
      setStore(
        hasSpecificStore
          ? String(defaultStore)
          : blankUnselected
            ? ''
            : stores[0] ?? 'Mercado'
      );
      setCategoryId(defaultCategoryId || categories[0]?.id || 'cat-alimentos');
      setAssignedToUid(defaultAssigneeUid ?? '');
    }
    setShowNewCategoryInput(false);
    setNewCategoryName('');
    setError('');
    setSaving(false);
  }, [
    isOpen,
    editingItem,
    defaultStore,
    defaultCategoryId,
    defaultAssigneeUid,
    blankUnselected,
    stores,
    categories,
  ]);

  const catalogSuggestions = useMemo(() => {
    if (editingItem) return [];
    return searchBrazilianCatalog(name, 6);
  }, [name, editingItem]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Informe o nome do produto.');
      return;
    }

    const assignedMember =
      members.find((m) => m.uid === assignedToUid) ??
      (assignedToUid === currentUser.uid
        ? { uid: currentUser.uid, username: currentUser.username }
        : undefined);
    setSaving(true);
    try {
      await onSave({
        id: editingItem?.id,
        name: name.trim(),
        shortDescription: shortDescription.trim(),
        store: store.trim() || 'Mercado',
        categoryId,
        assignedToUid: assignedMember ? assignedMember.uid : null,
        assignedToUsername: assignedMember ? assignedMember.username : null,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleCreateInlineCategory = async () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    const created = await onQuickCreateCategory(trimmed);
    setCategoryId(created.id);
    setNewCategoryName('');
    setShowNewCategoryInput(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="item-sheet-title"
    >
      <div className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#3f4b4d] border border-[#dedbd2]/15 text-[#dedbd2] shadow-2xl">
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-[#dedbd2]/25 mx-auto mt-3" />

        <div className="px-5 pt-4 pb-3 border-b border-[#dedbd2]/10 flex items-center justify-between">
          <h2 id="item-sheet-title" className="text-lg font-bold text-[#f7e1d7]">
            {editingItem ? 'Editar item' : 'Adicionar item faltante'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-2xl text-[#dedbd2]/75 hover:text-[#f7e1d7] hover:bg-[#364143] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          <div className="space-y-1.5">
            <label htmlFor="item-name" className="block text-sm font-semibold text-[#f7e1d7]">
              Produto que falta em casa
            </label>
            <input
              id="item-name"
              type="text"
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="Ex.: Banana prata, Feijão carioca, Sabão em pó..."
              className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-[#364143] text-[#dedbd2] placeholder:text-[#dedbd2]/45 border border-[#dedbd2]/15 focus:outline-none focus:border-[#edafb8] text-base"
            />
            {catalogSuggestions.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {catalogSuggestions.map((suggestion) => {
                  const targetCatId = resolveCatalogCategoryId(suggestion, categories);
                  const catName =
                    categories.find((c) => c.id === targetCatId)?.name ?? 'Outros';
                  return (
                    <button
                      key={suggestion.name}
                      type="button"
                      onClick={() => {
                        setName(suggestion.name);
                        if (!defaultCategoryId) {
                          setCategoryId(targetCatId);
                        }
                        if (error) setError('');
                      }}
                      className="min-h-[34px] px-3 py-1 rounded-xl bg-[#364143] hover:bg-[#556466] border border-[#dedbd2]/12 text-xs text-[#f7e1d7] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <span className="font-semibold">{suggestion.name}</span>
                      <span className="text-[#b0c4b1]">{catName}</span>
                    </button>
                  );
                })}
              </div>
            )}
            {error && <p className="text-xs font-semibold text-[#edafb8]">{error}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="item-desc" className="block text-sm font-semibold text-[#f7e1d7]">
              Descrição curta (opcional)
            </label>
            <input
              id="item-desc"
              type="text"
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder="Ex.: 2 caixas, sem lactose, marca preferida"
              className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-[#364143] text-[#dedbd2] placeholder:text-[#dedbd2]/45 border border-[#dedbd2]/15 focus:outline-none focus:border-[#edafb8] text-sm"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="item-store" className="block text-sm font-semibold text-[#f7e1d7]">
                Onde pretende comprar
              </label>
              <button
                type="button"
                onClick={onOpenStores}
                className="text-xs font-bold text-[#edafb8] hover:text-[#f7e1d7] inline-flex items-center gap-1 py-1 px-2 cursor-pointer"
              >
                <Pencil className="w-3 h-3" aria-hidden="true" />
                <span>Personalizar</span>
              </button>
            </div>
            <input
              id="item-store"
              type="text"
              value={store}
              onChange={(e) => setStore(e.target.value)}
              placeholder="Digite ou escolha um mercado"
              className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-[#364143] text-[#dedbd2] placeholder:text-[#dedbd2]/45 border border-[#dedbd2]/15 focus:outline-none focus:border-[#edafb8] text-sm"
            />
            <div className="flex flex-wrap gap-2 pt-1">
              {stores.map((s) => {
                const selected = store.trim().toLowerCase() === s.toLowerCase();
                const iconKey: StoreIconKey =
                  storePlaces.find((p) => p.name.toLowerCase() === s.toLowerCase())?.icon ?? 'store';
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStore(s)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#edafb8] text-[#232b2d]'
                        : 'bg-[#364143] text-[#dedbd2] hover:bg-[#556466]'
                    }`}
                  >
                    <StoreIcon
                      icon={iconKey}
                      className={`w-3.5 h-3.5 shrink-0 ${
                        selected ? 'text-[#232b2d]' : 'text-[#b0c4b1]'
                      }`}
                    />
                    <span>{s}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Assignee Selection */}
          {!editingItem && (
            <div className="space-y-1.5">
              <label htmlFor="item-assignee" className="block text-sm font-semibold text-[#f7e1d7]">
                Quem vai pegar no mercado? (opcional)
              </label>
              <select
                id="item-assignee"
                value={assignedToUid}
                onChange={(e) => setAssignedToUid(e.target.value)}
                className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-[#364143] text-[#dedbd2] border border-[#dedbd2]/15 focus:outline-none focus:border-[#edafb8] text-sm font-semibold"
              >
                <option value="">Qualquer pessoa</option>
                {members.map((member) => (
                  <option key={member.uid} value={member.uid}>
                    {member.uid === currentUser.uid
                      ? `Eu (@${member.username})`
                      : `@${member.username}`}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#f7e1d7]">Categoria</span>
              <button
                type="button"
                onClick={() => setShowNewCategoryInput((prev) => !prev)}
                className="text-xs font-bold text-[#edafb8] hover:text-[#f7e1d7] inline-flex items-center gap-1 py-1 px-2 cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Nova categoria</span>
              </button>
            </div>

            {showNewCategoryInput && (
              <div className="flex items-center gap-2 p-2.5 rounded-2xl bg-[#364143] border border-[#edafb8]/40">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Nome da nova categoria..."
                  className="flex-1 min-h-[40px] px-3 py-1.5 rounded-xl bg-[#3f4b4d] text-[#dedbd2] text-sm focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void handleCreateInlineCategory()}
                  className="min-h-[40px] px-3.5 rounded-xl bg-[#edafb8] text-[#232b2d] text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  Criar
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {categories.map((cat) => {
                const selected = categoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryId(cat.id)}
                    className={`min-h-[44px] px-3 py-2 rounded-2xl text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer text-left ${
                      selected
                        ? 'bg-[#edafb8] text-[#232b2d]'
                        : 'bg-[#364143] text-[#dedbd2] hover:bg-[#556466]'
                    }`}
                  >
                    <CategoryIcon icon={cat.icon} className="w-4 h-4 shrink-0" />
                    <span className="truncate">{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[48px] px-4 py-2.5 rounded-2xl bg-[#364143] hover:bg-[#556466] text-[#dedbd2] text-sm font-semibold transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-[2] min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#edafb8] hover:bg-[#f7e1d7] text-[#232b2d] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{editingItem ? 'Salvar alterações' : 'Adicionar à lista'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
