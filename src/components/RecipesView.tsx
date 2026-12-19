import {
  Check,
  ChefHat,
  Pencil,
  Plus,
  Send,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { Category, Recipe } from '../types/ecart';

interface RecipesViewProps {
  recipes: Recipe[];
  categories: Category[];
  stores: string[];
  onToggleIngredientMissing: (recipeId: string, ingredientId: string) => void;
  onSendMissingToList: (recipeId: string, store: string) => void;
  onOpenNewRecipe: () => void;
  onEditRecipe: (recipe: Recipe) => void;
  onDeleteRecipe: (recipeId: string) => void;
}

export function RecipesView({
  recipes,
  categories,
  stores,
  onToggleIngredientMissing,
  onSendMissingToList,
  onOpenNewRecipe,
  onEditRecipe,
  onDeleteRecipe,
}: RecipesViewProps) {
  const [selectedStores, setSelectedStores] = useState<Record<string, string>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const getStoreForRecipe = (recipeId: string) =>
    selectedStores[recipeId] ?? stores[0] ?? 'Mercado Central';

  const getCategoryName = (categoryId: string) =>
    categories.find((c) => c.id === categoryId)?.name ?? 'Alimentos';

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <h2 className="text-xl font-bold text-[#f7e1d7]">Receitas compartilhadas</h2>
          <p className="text-sm text-[#dedbd2]/80">
            Contribua com receitas, marque os ingredientes que faltam em casa e envie para a lista.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenNewRecipe}
          className="min-h-[44px] px-5 py-2 rounded-2xl bg-[#edafb8] hover:bg-[#f7e1d7] text-[#232b2d] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Nova receita</span>
        </button>
      </div>

      {/* Empty State */}
      {recipes.length === 0 && (
        <div className="rounded-3xl bg-[#3f4b4d] border border-[#dedbd2]/12 p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#364143] text-[#edafb8] flex items-center justify-center mx-auto">
            <ChefHat className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1 max-w-sm mx-auto">
            <h3 className="text-lg font-bold text-[#f7e1d7]">Nenhuma receita anotada ainda</h3>
            <p className="text-sm text-[#dedbd2]/80">
              Cadastre uma receita para que você e seus amigos marquem o que falta comprar.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenNewRecipe}
            className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-[#edafb8] hover:bg-[#f7e1d7] text-[#232b2d] text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Adicionar primeira receita</span>
          </button>
        </div>
      )}

      {/* Recipe Cards Grid */}
      {recipes.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {recipes.map((recipe) => {
            const missingIngredients = recipe.ingredients.filter((ing) => ing.isMissing);
            const missingNotAdded = missingIngredients.filter((ing) => !ing.addedToList);
            const targetStore = getStoreForRecipe(recipe.id);
            const isConfirmingDelete = confirmDeleteId === recipe.id;

            return (
              <article
                key={recipe.id}
                className="rounded-3xl bg-[#3f4b4d] border border-[#dedbd2]/12 overflow-hidden flex flex-col"
              >
                {/* Card Header */}
                <header className="px-5 py-4 border-b border-[#dedbd2]/10 flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-0.5">
                    <h3 className="text-lg font-bold text-[#f7e1d7] leading-snug">
                      {recipe.title}
                    </h3>
                    <p className="text-xs text-[#b0c4b1] tabular-nums">
                      {[
                        recipe.createdByUsername ? `Por @${recipe.createdByUsername}` : '',
                        recipe.notes,
                        `${recipe.ingredients.length} ${
                          recipe.ingredients.length === 1 ? 'ingrediente' : 'ingredientes'
                        }`,
                        missingIngredients.length > 0
                          ? `${missingIngredients.length} faltando em casa`
                          : 'Tudo disponível em casa',
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>

                  <div className="flex items-center shrink-0">
                    <button
                      type="button"
                      onClick={() => onEditRecipe(recipe)}
                      aria-label={`Editar receita ${recipe.title}`}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#dedbd2]/70 hover:text-[#f7e1d7] hover:bg-[#364143] transition-colors cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" aria-hidden="true" />
                    </button>
                    {!isConfirmingDelete ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(recipe.id)}
                        aria-label={`Excluir receita ${recipe.title}`}
                        className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#dedbd2]/70 hover:text-[#edafb8] hover:bg-[#364143] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    ) : (
                      <div className="flex items-center gap-1 pl-1">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteRecipe(recipe.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[38px] px-3 rounded-xl bg-[#edafb8] text-[#232b2d] text-xs font-bold cursor-pointer"
                        >
                          Excluir
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[38px] px-2.5 rounded-xl bg-[#364143] text-[#dedbd2] text-xs font-semibold cursor-pointer"
                        >
                          Não
                        </button>
                      </div>
                    )}
                  </div>
                </header>

                {/* Ingredient Checklist */}
                <div className="px-3 py-2">
                  <p className="px-2 py-1.5 text-xs font-semibold text-[#f7e1d7]/75">
                    Toque nos ingredientes para marcar o que falta comprar:
                  </p>
                  <ul className="divide-y divide-[#dedbd2]/10">
                    {recipe.ingredients.map((ing) => (
                      <li key={ing.id}>
                        <button
                          type="button"
                          onClick={() => onToggleIngredientMissing(recipe.id, ing.id)}
                          className="w-full min-h-[52px] px-2 py-2 flex items-center gap-3 text-left rounded-2xl hover:bg-[#556466]/35 transition-colors cursor-pointer"
                        >
                          <span
                            className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                              ing.isMissing
                                ? 'bg-[#edafb8] text-[#232b2d]'
                                : 'bg-[#364143] border border-[#b0c4b1]/50 text-[#b0c4b1]'
                            }`}
                          >
                            {ing.isMissing ? (
                              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                            ) : (
                              <Check className="w-4 h-4" aria-hidden="true" />
                            )}
                          </span>

                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-[#dedbd2] truncate">
                              {ing.name}
                            </p>
                            <p className="text-xs text-[#dedbd2]/70 truncate">
                              {[ing.quantity, getCategoryName(ing.categoryId)]
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                          </div>

                          <span
                            className={`text-xs font-bold shrink-0 whitespace-nowrap ${
                              ing.isMissing
                                ? ing.addedToList
                                  ? 'text-[#b0c4b1]'
                                  : 'text-[#edafb8]'
                                : 'text-[#b0c4b1]/75'
                            }`}
                          >
                            {ing.isMissing
                              ? ing.addedToList
                                ? 'Na lista'
                                : 'Falta em casa'
                              : 'Tenho'}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Send Missing Ingredients Footer */}
                {missingIngredients.length > 0 && (
                  <footer className="mt-auto px-5 py-4 bg-[#364143]/75 border-t border-[#dedbd2]/10 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <label
                        htmlFor={`store-select-${recipe.id}`}
                        className="text-xs font-semibold text-[#f7e1d7]/85 shrink-0"
                      >
                        Comprar em:
                      </label>
                      <select
                        id={`store-select-${recipe.id}`}
                        value={targetStore}
                        onChange={(e) =>
                          setSelectedStores((prev) => ({
                            ...prev,
                            [recipe.id]: e.target.value,
                          }))
                        }
                        className="min-h-[40px] flex-1 max-w-[220px] px-3 py-1.5 rounded-xl bg-[#3f4b4d] text-[#dedbd2] border border-[#dedbd2]/15 text-xs font-semibold focus:outline-none focus:border-[#edafb8]"
                      >
                        {stores.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSendMissingToList(recipe.id, targetStore)}
                      disabled={missingNotAdded.length === 0}
                      className={`w-full min-h-[46px] px-4 py-2.5 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
                        missingNotAdded.length > 0
                          ? 'bg-[#edafb8] hover:bg-[#f7e1d7] text-[#232b2d] cursor-pointer'
                          : 'bg-[#3f4b4d] text-[#b0c4b1] cursor-default border border-[#b0c4b1]/25'
                      }`}
                    >
                      {missingNotAdded.length > 0 ? (
                        <>
                          <Send className="w-4 h-4" aria-hidden="true" />
                          <span>
                            Enviar {missingNotAdded.length}{' '}
                            {missingNotAdded.length === 1 ? 'faltante' : 'faltantes'} para a Lista
                          </span>
                        </>
                      ) : (
                        <>
                          <Check className="w-4 h-4" aria-hidden="true" />
                          <span>Ingredientes faltantes já enviados à Lista</span>
                        </>
                      )}
                    </button>
                  </footer>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
