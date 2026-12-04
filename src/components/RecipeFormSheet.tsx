import { Check, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { Category, Recipe, RecipeIngredient } from '../types/ecart';

interface RecipeFormSheetProps {
  isOpen: boolean;
  editingRecipe: Recipe | null;
  categories: Category[];
  onClose: () => void;
  onSave: (data: {
    id?: string;
    title: string;
    notes: string;
    ingredients: RecipeIngredient[];
  }) => void;
}

export function RecipeFormSheet({
  isOpen,
  editingRecipe,
  categories,
  onClose,
  onSave,
}: RecipeFormSheetProps) {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>([]);

  const [newIngName, setNewIngName] = useState('');
  const [newIngQty, setNewIngQty] = useState('');
  const [newIngCategory, setNewIngCategory] = useState(categories[0]?.id ?? 'cat-alimentos');
  const [newIngMissing, setNewIngMissing] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingRecipe) {
      setTitle(editingRecipe.title);
      setNotes(editingRecipe.notes);
      setIngredients(editingRecipe.ingredients);
    } else {
      setTitle('');
      setNotes('');
      setIngredients([]);
    }
    setNewIngName('');
    setNewIngQty('');
    setNewIngCategory(categories[0]?.id ?? 'cat-alimentos');
    setNewIngMissing(true);
    setError('');
  }, [isOpen, editingRecipe, categories]);

  if (!isOpen) return null;

  const handleAddIngredient = () => {
    const trimmed = newIngName.trim();
    if (!trimmed) return;

    const item: RecipeIngredient = {
      id: `ing-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      quantity: newIngQty.trim(),
      categoryId: newIngCategory,
      isMissing: newIngMissing,
      addedToList: false,
    };

    setIngredients((prev) => [...prev, item]);
    setNewIngName('');
    setNewIngQty('');
    setNewIngMissing(true);
    if (error) setError('');
  };

  const toggleDraftIngredientMissing = (id: string) => {
    setIngredients((prev) =>
      prev.map((ing) =>
        ing.id === id
          ? { ...ing, isMissing: !ing.isMissing, addedToList: false }
          : ing
      )
    );
  };

  const removeDraftIngredient = (id: string) => {
    setIngredients((prev) => prev.filter((ing) => ing.id !== id));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Informe o nome da receita.');
      return;
    }

    let finalIngredients = [...ingredients];
    if (newIngName.trim()) {
      finalIngredients.push({
        id: `ing-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: newIngName.trim(),
        quantity: newIngQty.trim(),
        categoryId: newIngCategory,
        isMissing: newIngMissing,
        addedToList: false,
      });
    }

    if (finalIngredients.length === 0) {
      setError('Adicione pelo menos um ingrediente à receita.');
      return;
    }

    onSave({
      id: editingRecipe?.id,
      title: title.trim(),
      notes: notes.trim(),
      ingredients: finalIngredients,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recipe-sheet-title"
    >
      <div className="w-full sm:max-w-xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#3f4b4d] border border-[#dedbd2]/15 text-[#dedbd2] shadow-2xl">
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-[#dedbd2]/25 mx-auto mt-3" />

        <div className="px-5 pt-4 pb-3 border-b border-[#dedbd2]/10 flex items-center justify-between">
          <h2 id="recipe-sheet-title" className="text-lg font-bold text-[#f7e1d7]">
            {editingRecipe ? 'Editar receita' : 'Nova receita'}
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label htmlFor="recipe-title" className="block text-sm font-semibold text-[#f7e1d7]">
                Nome da receita
              </label>
              <input
                id="recipe-title"
                type="text"
                autoFocus
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Ex.: Strogonoff de frango"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-2xl bg-[#364143] text-[#dedbd2] placeholder:text-[#dedbd2]/45 border border-[#dedbd2]/15 focus:outline-none focus:border-[#edafb8] text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="recipe-notes" className="block text-sm font-semibold text-[#f7e1d7]">
                Notas rápidas (opcional)
              </label>
              <input
                id="recipe-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex.: 4 porções · 30 min"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-2xl bg-[#364143] text-[#dedbd2] placeholder:text-[#dedbd2]/45 border border-[#dedbd2]/15 focus:outline-none focus:border-[#edafb8] text-sm"
              />
            </div>
          </div>

          {/* Add Ingredient Subform */}
          <div className="rounded-2xl bg-[#364143] p-4 space-y-3 border border-[#dedbd2]/10">
            <h3 className="text-sm font-bold text-[#f7e1d7]">Adicionar ingrediente</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={newIngName}
                onChange={(e) => setNewIngName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddIngredient();
                  }
                }}
                placeholder="Ingrediente (ex.: Creme de leite)"
                aria-label="Nome do ingrediente"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#3f4b4d] text-[#dedbd2] placeholder:text-[#dedbd2]/45 border border-[#dedbd2]/12 focus:outline-none focus:border-[#edafb8] text-sm"
              />
              <input
                type="text"
                value={newIngQty}
                onChange={(e) => setNewIngQty(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddIngredient();
                  }
                }}
                placeholder="Quantidade (ex.: 2 caixinhas)"
                aria-label="Quantidade do ingrediente"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#3f4b4d] text-[#dedbd2] placeholder:text-[#dedbd2]/45 border border-[#dedbd2]/12 focus:outline-none focus:border-[#edafb8] text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={newIngCategory}
                onChange={(e) => setNewIngCategory(e.target.value)}
                aria-label="Categoria do ingrediente"
                className="min-h-[42px] px-3 py-1.5 rounded-xl bg-[#3f4b4d] text-[#dedbd2] border border-[#dedbd2]/12 text-xs font-semibold focus:outline-none focus:border-[#edafb8]"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setNewIngMissing((prev) => !prev)}
                className={`min-h-[42px] px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  newIngMissing
                    ? 'bg-[#edafb8] text-[#232b2d]'
                    : 'bg-[#3f4b4d] text-[#b0c4b1] border border-[#b0c4b1]/35'
                }`}
              >
                {newIngMissing ? (
                  <>
                    <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Falta em casa</span>
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Já tenho em casa</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleAddIngredient}
                className="ml-auto min-h-[42px] px-4 py-1.5 rounded-xl bg-[#f7e1d7] hover:bg-[#edafb8] text-[#232b2d] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Incluir</span>
              </button>
            </div>
          </div>

          {/* Added Ingredients Preview */}
          {ingredients.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[#f7e1d7]">
                  Ingredientes ({ingredients.length})
                </span>
                <span className="text-xs text-[#b0c4b1]">Toque para alternar status</span>
              </div>
              <ul className="divide-y divide-[#dedbd2]/10 rounded-2xl bg-[#364143] overflow-hidden">
                {ingredients.map((ing) => (
                  <li
                    key={ing.id}
                    className="min-h-[50px] px-3 py-1.5 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => toggleDraftIngredientMissing(ing.id)}
                      className="flex-1 min-w-0 flex items-center gap-2.5 text-left py-1 cursor-pointer"
                    >
                      <span
                        className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                          ing.isMissing
                            ? 'bg-[#edafb8] text-[#232b2d]'
                            : 'bg-[#3f4b4d] text-[#b0c4b1]'
                        }`}
                      >
                        {ing.isMissing ? (
                          <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#dedbd2] truncate">{ing.name}</p>
                        <p className="text-xs text-[#dedbd2]/70 truncate">
                          {[
                            ing.quantity,
                            ing.isMissing ? 'Falta em casa' : 'Tenho em casa',
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => removeDraftIngredient(ing.id)}
                      aria-label={`Remover ${ing.name}`}
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#dedbd2]/65 hover:text-[#edafb8] cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {error && <p className="text-xs font-semibold text-[#edafb8]">{error}</p>}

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
              className="flex-[2] min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#edafb8] hover:bg-[#f7e1d7] text-[#232b2d] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>{editingRecipe ? 'Salvar receita' : 'Salvar receita'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
