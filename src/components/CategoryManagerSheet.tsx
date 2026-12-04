import { Plus, Trash2, X } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { Category, CategoryIconKey, ShoppingItem } from '../types/ecart';
import { CATEGORY_ICON_OPTIONS, CategoryIcon } from './CategoryIcon';

interface CategoryManagerSheetProps {
  isOpen: boolean;
  categories: Category[];
  items: ShoppingItem[];
  onClose: () => void;
  onAddCategory: (name: string, icon: CategoryIconKey) => void;
  onDeleteCategory: (id: string) => void;
}

export function CategoryManagerSheet({
  isOpen,
  categories,
  items,
  onClose,
  onAddCategory,
  onDeleteCategory,
}: CategoryManagerSheetProps) {
  const [name, setName] = useState('');
  const [selectedIcon, setSelectedIcon] = useState<CategoryIconKey>('package');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Digite um nome para a categoria.');
      return;
    }
    if (categories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      setError('Já existe uma categoria com esse nome.');
      return;
    }
    onAddCategory(trimmed, selectedIcon);
    setName('');
    setSelectedIcon('package');
    setError('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cat-manager-title"
    >
      <div className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#3f4b4d] border border-[#dedbd2]/15 text-[#dedbd2] shadow-2xl">
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-[#dedbd2]/25 mx-auto mt-3" />

        <div className="px-5 pt-4 pb-3 border-b border-[#dedbd2]/10 flex items-center justify-between">
          <h2 id="cat-manager-title" className="text-lg font-bold text-[#f7e1d7]">
            Gerenciar categorias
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

        <div className="p-5 space-y-6">
          <form onSubmit={handleSubmit} className="space-y-3 rounded-2xl bg-[#364143] p-4">
            <label htmlFor="new-cat-name" className="block text-sm font-bold text-[#f7e1d7]">
              Criar nova categoria
            </label>
            <div className="flex gap-2">
              <input
                id="new-cat-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Ex.: Pet Shop, Temperos, Bebê..."
                className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#3f4b4d] text-[#dedbd2] placeholder:text-[#dedbd2]/45 border border-[#dedbd2]/15 focus:outline-none focus:border-[#edafb8] text-sm"
              />
              <button
                type="submit"
                className="min-h-[44px] px-4 rounded-xl bg-[#edafb8] hover:bg-[#f7e1d7] text-[#232b2d] text-sm font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Criar</span>
              </button>
            </div>
            {error && <p className="text-xs font-semibold text-[#edafb8]">{error}</p>}

            <div className="space-y-1.5 pt-1">
              <span className="text-xs text-[#dedbd2]/75">Escolha um ícone</span>
              <div className="grid grid-cols-5 gap-2">
                {CATEGORY_ICON_OPTIONS.map((opt) => {
                  const active = selectedIcon === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setSelectedIcon(opt.key)}
                      aria-label={opt.label}
                      title={opt.label}
                      className={`min-h-[44px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#edafb8] text-[#232b2d]'
                          : 'bg-[#3f4b4d] text-[#dedbd2] hover:bg-[#556466]'
                      }`}
                    >
                      <CategoryIcon icon={opt.key} className="w-5 h-5" />
                    </button>
                  );
                })}
              </div>
            </div>
          </form>

          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-[#f7e1d7]">Categorias ativas</h3>
            <ul className="divide-y divide-[#dedbd2]/10 rounded-2xl bg-[#364143] overflow-hidden">
              {categories.map((cat) => {
                const count = items.filter((item) => item.categoryId === cat.id).length;
                return (
                  <li
                    key={cat.id}
                    className="min-h-[54px] px-4 py-2 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-xl bg-[#3f4b4d] text-[#edafb8] flex items-center justify-center shrink-0">
                        <CategoryIcon icon={cat.icon} className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#dedbd2] truncate">{cat.name}</p>
                        <p className="text-xs text-[#b0c4b1] tabular-nums">
                          {count} {count === 1 ? 'item' : 'itens'}
                          {cat.isCustom ? ' · Personalizada' : ' · Padrão'}
                        </p>
                      </div>
                    </div>

                    {cat.isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteCategory(cat.id)}
                        aria-label={`Excluir categoria ${cat.name}`}
                        className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#dedbd2]/65 hover:text-[#edafb8] hover:bg-[#3f4b4d] transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
