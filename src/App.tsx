import { Plus, ShoppingBag } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { CategoryManagerSheet } from './components/CategoryManagerSheet';
import { ItemFormSheet } from './components/ItemFormSheet';
import { RecipeFormSheet } from './components/RecipeFormSheet';
import { RecipesView } from './components/RecipesView';
import { ShoppingListView } from './components/ShoppingListView';
import { Toast, ToastMessage } from './components/Toast';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_STORES,
  INITIAL_ITEMS,
  INITIAL_RECIPES,
} from './data/defaults';
import { useLocalStorage } from './hooks/useLocalStorage';
import {
  AppTab,
  Category,
  CategoryIconKey,
  Recipe,
  RecipeIngredient,
  ShoppingItem,
} from './types/ecart';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('lista');
  const [items, setItems] = useLocalStorage<ShoppingItem[]>('ecart_items_v1', INITIAL_ITEMS);
  const [categories, setCategories] = useLocalStorage<Category[]>(
    'ecart_categories_v1',
    DEFAULT_CATEGORIES
  );
  const [recipes, setRecipes] = useLocalStorage<Recipe[]>('ecart_recipes_v1', INITIAL_RECIPES);
  const [customStores, setCustomStores] = useLocalStorage<string[]>(
    'ecart_stores_v1',
    DEFAULT_STORES
  );

  const [activeStoreFilter, setActiveStoreFilter] = useState<string>('Todos');

  // Modals / Bottom Sheets
  const [itemSheetOpen, setItemSheetOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ShoppingItem | null>(null);
  const [categorySheetOpen, setCategorySheetOpen] = useState(false);
  const [recipeSheetOpen, setRecipeSheetOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);

  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (text: string, actionLabel?: string, onAction?: () => void) => {
    setToast({ id: Date.now(), text, actionLabel, onAction });
  };

  // Merge stored markets + any market typed in existing items
  const availableStores = useMemo(() => {
    const storeSet = new Set<string>(customStores);
    items.forEach((item) => {
      if (item.store.trim()) storeSet.add(item.store.trim());
    });
    return Array.from(storeSet);
  }, [customStores, items]);

  const pendingItemsCount = useMemo(
    () => items.filter((item) => !item.checked).length,
    [items]
  );

  const missingIngredientsCount = useMemo(
    () =>
      recipes.reduce(
        (acc, recipe) =>
          acc + recipe.ingredients.filter((ing) => ing.isMissing && !ing.addedToList).length,
        0
      ),
    [recipes]
  );

  const handleSaveItem = (data: {
    id?: string;
    name: string;
    shortDescription: string;
    store: string;
    categoryId: string;
  }) => {
    if (
      data.store &&
      !customStores.some((s) => s.toLowerCase() === data.store.toLowerCase())
    ) {
      setCustomStores((prev) => [...prev, data.store]);
    }

    if (data.id) {
      setItems((prev) =>
        prev.map((item) =>
          item.id === data.id
            ? {
                ...item,
                name: data.name,
                shortDescription: data.shortDescription,
                store: data.store,
                categoryId: data.categoryId,
              }
            : item
        )
      );
      showToast('Item atualizado');
    } else {
      const newItem: ShoppingItem = {
        id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: data.name,
        shortDescription: data.shortDescription,
        store: data.store,
        categoryId: data.categoryId,
        checked: false,
        createdAt: Date.now(),
      };
      setItems((prev) => [newItem, ...prev]);
      showToast(`${data.name} adicionado à lista`);
    }
  };

  const handleToggleCheck = (id: string) => {
    const target = items.find((i) => i.id === id);
    if (!target) return;

    const nextChecked = !target.checked;
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, checked: nextChecked } : item))
    );

    if (nextChecked) {
      showToast(`${target.name} colocado no carrinho`, 'Desfazer', () => {
        setItems((prev) =>
          prev.map((item) => (item.id === id ? { ...item, checked: false } : item))
        );
      });
    }
  };

  const handleDeleteItem = (id: string) => {
    const removed = items.find((i) => i.id === id);
    setItems((prev) => prev.filter((item) => item.id !== id));
    if (removed) {
      showToast(`${removed.name} removido`, 'Desfazer', () => {
        setItems((prev) => [removed, ...prev]);
      });
    }
  };

  const handleClearChecked = () => {
    const removedCount = items.filter(
      (i) => i.checked && (activeStoreFilter === 'Todos' || i.store === activeStoreFilter)
    ).length;

    setItems((prev) =>
      prev.filter(
        (i) => !(i.checked && (activeStoreFilter === 'Todos' || i.store === activeStoreFilter))
      )
    );
    showToast(
      `${removedCount} ${removedCount === 1 ? 'item comprado removido' : 'itens comprados removidos'}`
    );
  };

  const handleAddCategory = (name: string, icon: CategoryIconKey = 'package'): Category => {
    const existing = categories.find((c) => c.name.toLowerCase() === name.toLowerCase());
    if (existing) return existing;

    const created: Category = {
      id: `cat-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name,
      icon,
      isCustom: true,
    };
    setCategories((prev) => [...prev, created]);
    showToast(`Categoria "${name}" criada`);
    return created;
  };

  const handleDeleteCategory = (id: string) => {
    const fallbackId = categories.find((c) => c.id === 'cat-outros')?.id ?? categories[0]?.id ?? 'cat-alimentos';
    setItems((prev) =>
      prev.map((item) => (item.categoryId === id ? { ...item, categoryId: fallbackId } : item))
    );
    setRecipes((prev) =>
      prev.map((recipe) => ({
        ...recipe,
        ingredients: recipe.ingredients.map((ing) =>
          ing.categoryId === id ? { ...ing, categoryId: fallbackId } : ing
        ),
      }))
    );
    setCategories((prev) => prev.filter((c) => c.id !== id));
    showToast('Categoria removida');
  };

  const handleToggleIngredientMissing = (recipeId: string, ingredientId: string) => {
    setRecipes((prev) =>
      prev.map((recipe) => {
        if (recipe.id !== recipeId) return recipe;
        return {
          ...recipe,
          ingredients: recipe.ingredients.map((ing) => {
            if (ing.id !== ingredientId) return ing;
            const nextMissing = !ing.isMissing;
            return {
              ...ing,
              isMissing: nextMissing,
              addedToList: nextMissing ? ing.addedToList : false,
            };
          }),
        };
      })
    );
  };

  const handleSendMissingToList = (recipeId: string, store: string) => {
    const recipe = recipes.find((r) => r.id === recipeId);
    if (!recipe) return;

    const missingToSend = recipe.ingredients.filter((ing) => ing.isMissing && !ing.addedToList);
    if (missingToSend.length === 0) return;

    const newItems: ShoppingItem[] = missingToSend.map((ing, idx) => ({
      id: `item-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
      name: ing.name,
      shortDescription: ing.quantity,
      store,
      categoryId: ing.categoryId,
      checked: false,
      sourceRecipeTitle: recipe.title,
      createdAt: Date.now() + idx,
    }));

    setItems((prev) => [...newItems, ...prev]);

    setRecipes((prev) =>
      prev.map((r) => {
        if (r.id !== recipeId) return r;
        return {
          ...r,
          ingredients: r.ingredients.map((ing) =>
            ing.isMissing ? { ...ing, addedToList: true } : ing
          ),
        };
      })
    );

    showToast(
      `${missingToSend.length} ${
        missingToSend.length === 1 ? 'ingrediente enviado' : 'ingredientes enviados'
      } para a Lista`,
      'Ver Lista',
      () => setActiveTab('lista')
    );
  };

  const handleSaveRecipe = (data: {
    id?: string;
    title: string;
    notes: string;
    ingredients: RecipeIngredient[];
  }) => {
    if (data.id) {
      setRecipes((prev) =>
        prev.map((r) =>
          r.id === data.id
            ? {
                ...r,
                title: data.title,
                notes: data.notes,
                ingredients: data.ingredients,
              }
            : r
        )
      );
      showToast('Receita atualizada');
    } else {
      const created: Recipe = {
        id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        title: data.title,
        notes: data.notes,
        ingredients: data.ingredients,
        createdAt: Date.now(),
      };
      setRecipes((prev) => [created, ...prev]);
      showToast(`Receita "${data.title}" salva`);
    }
  };

  const handleDeleteRecipe = (recipeId: string) => {
    setRecipes((prev) => prev.filter((r) => r.id !== recipeId));
    showToast('Receita removida');
  };

  const handleOpenQuickAdd = () => {
    if (activeTab === 'lista') {
      setEditingItem(null);
      setItemSheetOpen(true);
    } else {
      setEditingRecipe(null);
      setRecipeSheetOpen(true);
    }
  };

  return (
    <div className="min-h-screen bg-[#4a5759] text-[#dedbd2] flex flex-col">
      {/* Top Header: Scrolls naturally on mobile to preserve 15% sticky viewport cap; 3-zone layout on desktop */}
      <header className="border-b border-[#dedbd2]/12 bg-[#4a5759]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('lista');
            }}
            className="inline-flex items-center gap-2.5 text-2xl font-display font-bold tracking-tight text-[#f7e1d7] whitespace-nowrap shrink-0"
          >
            <span className="w-9 h-9 rounded-2xl bg-[#edafb8] text-[#232b2d] flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" aria-hidden="true" />
            </span>
            <span>eCart</span>
          </a>

          <nav
            aria-label="Navegação desktop"
            className="hidden md:flex items-center gap-6 text-sm font-bold"
          >
            <button
              type="button"
              onClick={() => setActiveTab('lista')}
              className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'lista'
                  ? 'border-[#edafb8] text-[#f7e1d7]'
                  : 'border-transparent text-[#dedbd2]/70 hover:text-[#f7e1d7]'
              }`}
            >
              Lista de compras
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('receitas')}
              className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'receitas'
                  ? 'border-[#edafb8] text-[#f7e1d7]'
                  : 'border-transparent text-[#dedbd2]/70 hover:text-[#f7e1d7]'
              }`}
            >
              Receitas
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <span className="md:hidden text-xs font-semibold text-[#b0c4b1] tabular-nums whitespace-nowrap">
              {activeTab === 'lista'
                ? `${pendingItemsCount} pendentes`
                : `${recipes.length} receitas`}
            </span>

            <button
              type="button"
              onClick={handleOpenQuickAdd}
              className="hidden md:inline-flex min-h-[42px] px-4 py-2 rounded-2xl bg-[#edafb8] hover:bg-[#f7e1d7] text-[#232b2d] text-xs font-bold items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{activeTab === 'lista' ? 'Novo item' : 'Nova receita'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-28 md:pb-12">
        {activeTab === 'lista' ? (
          <ShoppingListView
            items={items}
            categories={categories}
            availableStores={availableStores}
            activeStore={activeStoreFilter}
            onSelectStore={setActiveStoreFilter}
            onToggleCheck={handleToggleCheck}
            onEditItem={(item) => {
              setEditingItem(item);
              setItemSheetOpen(true);
            }}
            onDeleteItem={handleDeleteItem}
            onClearChecked={handleClearChecked}
            onOpenNewItem={() => {
              setEditingItem(null);
              setItemSheetOpen(true);
            }}
            onOpenCategories={() => setCategorySheetOpen(true)}
          />
        ) : (
          <RecipesView
            recipes={recipes}
            categories={categories}
            stores={availableStores}
            onToggleIngredientMissing={handleToggleIngredientMissing}
            onSendMissingToList={handleSendMissingToList}
            onOpenNewRecipe={() => {
              setEditingRecipe(null);
              setRecipeSheetOpen(true);
            }}
            onEditRecipe={(recipe) => {
              setEditingRecipe(recipe);
              setRecipeSheetOpen(true);
            }}
            onDeleteRecipe={handleDeleteRecipe}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Bar */}
      <BottomNav
        activeTab={activeTab}
        pendingItemsCount={pendingItemsCount}
        missingIngredientsCount={missingIngredientsCount}
        onSelectTab={setActiveTab}
        onQuickAdd={handleOpenQuickAdd}
      />

      {/* Sheets & Modals */}
      <ItemFormSheet
        isOpen={itemSheetOpen}
        editingItem={editingItem}
        categories={categories}
        stores={availableStores}
        defaultStore={activeStoreFilter}
        onClose={() => {
          setItemSheetOpen(false);
          setEditingItem(null);
        }}
        onSave={handleSaveItem}
        onQuickCreateCategory={(catName) => handleAddCategory(catName, 'package')}
      />

      <CategoryManagerSheet
        isOpen={categorySheetOpen}
        categories={categories}
        items={items}
        onClose={() => setCategorySheetOpen(false)}
        onAddCategory={handleAddCategory}
        onDeleteCategory={handleDeleteCategory}
      />

      <RecipeFormSheet
        isOpen={recipeSheetOpen}
        editingRecipe={editingRecipe}
        categories={categories}
        onClose={() => {
          setRecipeSheetOpen(false);
          setEditingRecipe(null);
        }}
        onSave={handleSaveRecipe}
      />

      {/* Feedback Toast */}
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
