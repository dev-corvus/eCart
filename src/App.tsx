import { onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { Loader2, Plus, ShoppingBag, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { AuthScreen } from './components/AuthScreen';
import { BottomNav } from './components/BottomNav';
import { CategoryManagerSheet } from './components/CategoryManagerSheet';
import { CrowAssistant } from './components/CrowAssistant';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FriendsView } from './components/FriendsView';
import { ItemFormSheet } from './components/ItemFormSheet';
import { ProfileView } from './components/ProfileView';
import { RecipeFormSheet } from './components/RecipeFormSheet';
import { RecipesView } from './components/RecipesView';
import { ShoppingListView } from './components/ShoppingListView';
import { StoreManagerSheet } from './components/StoreManagerSheet';
import { Toast, ToastMessage } from './components/Toast';
import { DEFAULT_CATEGORIES, DEFAULT_STORE_PLACES } from './data/defaults';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  acceptMarketFriendInvite,
  addCategoryToSpace,
  addFriendToSpace,
  assignItemInSpace,
  changeUserEmail,
  changeUserPassword,
  clearCheckedItemsInSpace,
  createItemInSpace,
  createSharedSpace,
  deleteCategoryFromSpace,
  deleteItemFromSpace,
  deleteMarketFriendship,
  deleteRecipeFromSpace,
  deleteSharedSpace,
  ensureUserHasSpace,
  getUserProfile,
  linkPasswordToGoogleAccount,
  removeMemberFromSpace,
  saveRecipeInSpace,
  sendMarketFriendInvite,
  sendResetPasswordEmail,
  syncUserEmailIfChanged,
  toggleArchiveSharedSpace,
  toggleItemCheckedInSpace,
  updateItemDetailsInSpace,
  updateRecipeIngredientsInSpace,
  updateUserDietTags,
  updateUserPhoto,
  updateUserStores,
  updateUserUsername,
} from './services/ecartService';
import {
  AppTab,
  Category,
  CategoryIconKey,
  Friendship,
  Recipe,
  RecipeIngredient,
  ShoppingItem,
  ShoppingSpace,
  SpaceMember,
  UserProfile,
} from './types/ecart';

function ECartWorkspace() {
  const [authLoading, setAuthLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [pendingGoogleUser, setPendingGoogleUser] = useState<{
    uid: string;
    email: string;
    suggestedName: string;
  } | null>(null);

  const [activeTab, setActiveTab] = useState<AppTab>('lista');
  const [friendships, setFriendships] = useState<Friendship[]>([]);
  const [spaces, setSpaces] = useState<ShoppingSpace[]>([]);
  const [activeSpaceId, setActiveSpaceId] = useState<string>('');

  const [members, setMembers] = useState<SpaceMember[]>([]);
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);

  const [activeStoreFilter, setActiveStoreFilter] = useState<string>('Todos');

  // Modals / Bottom Sheets
  const [itemSheetOpen, setItemSheetOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ShoppingItem | null>(null);
  const [itemDefaults, setItemDefaults] = useState<{
    categoryId: string | null;
    store: string | null;
    assigneeUid: string | null;
    blankUnselected: boolean;
  }>({
    categoryId: null,
    store: null,
    assigneeUid: null,
    blankUnselected: false,
  });
  const [categorySheetOpen, setCategorySheetOpen] = useState(false);
  const [storeSheetOpen, setStoreSheetOpen] = useState(false);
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

  // 1. Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setCurrentUser(null);
        setPendingGoogleUser(null);
        setFriendships([]);
        setSpaces([]);
        setActiveSpaceId('');
        setItems([]);
        setRecipes([]);
        setMembers([]);
        setAuthLoading(false);
        return;
      }

      try {
        const profile = await getUserProfile(fbUser.uid);
        if (profile) {
          const syncedProfile = await syncUserEmailIfChanged(profile, fbUser.email);
          await ensureUserHasSpace(syncedProfile);
          setCurrentUser(syncedProfile);
          setPendingGoogleUser(null);
        } else {
          const suggested = (
            fbUser.displayName ||
            fbUser.email?.split('@')[0] ||
            'usuario'
          )
            .replace(/[^a-zA-Z0-9_.]/g, '_')
            .slice(0, 24);
          setPendingGoogleUser({
            uid: fbUser.uid,
            email: fbUser.email ?? '',
            suggestedName: suggested.length >= 2 ? suggested : 'usuario_ecart',
          });
        }
      } catch (err) {
        console.error('Auth profile load error:', err);
      } finally {
        setAuthLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // 2. Friendships & Spaces Listeners (only when authenticated & profiled)
  useEffect(() => {
    if (!currentUser) return;

    const fQuery = query(
      collection(db, 'friendships'),
      where('participants', 'array-contains', currentUser.uid)
    );
    const unsubFriends = onSnapshot(
      fQuery,
      (snap) => {
        const list: Friendship[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            participants: (data.participants as string[]) ?? [],
            requesterId: String(data.requesterId ?? ''),
            requesterUsername: String(data.requesterUsername ?? ''),
            recipientId: String(data.recipientId ?? ''),
            recipientUsername: String(data.recipientUsername ?? ''),
            status: data.status === 'accepted' ? 'accepted' : 'pending',
          };
        });
        setFriendships(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'friendships')
    );

    const sQuery = query(
      collection(db, 'spaces'),
      where('memberIds', 'array-contains', currentUser.uid)
    );
    const unsubSpaces = onSnapshot(
      sQuery,
      (snap) => {
        const list: ShoppingSpace[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name ?? 'Lista'),
            ownerId: String(data.ownerId ?? ''),
            memberIds: (data.memberIds as string[]) ?? [],
            archived: Boolean(data.archived),
          };
        });
        setSpaces(list);
        setActiveSpaceId((prev) => {
          if (prev && list.some((s) => s.id === prev)) return prev;
          return list.find((s) => !s.archived)?.id ?? list[0]?.id ?? '';
        });
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'spaces')
    );

    return () => {
      unsubFriends();
      unsubSpaces();
    };
  }, [currentUser]);

  const activeSpace = useMemo(
    () =>
      spaces.find((s) => s.id === activeSpaceId) ??
      spaces.find((s) => !s.archived) ??
      spaces[0] ??
      null,
    [spaces, activeSpaceId]
  );

  // 3. Active Space Subcollections Listeners
  useEffect(() => {
    if (!currentUser || !activeSpace) {
      setMembers([]);
      setCategories(DEFAULT_CATEGORIES);
      setItems([]);
      setRecipes([]);
      return;
    }
    const spaceId = activeSpace.id;

    const unsubMembers = onSnapshot(
      query(
        collection(db, 'spaces', spaceId, 'members'),
        where('memberIds', 'array-contains', currentUser.uid)
      ),
      (snap) => {
        setMembers(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              uid: String(data.uid),
              username: String(data.username),
              role: data.role === 'owner' ? 'owner' : 'member',
              memberIds: (data.memberIds as string[]) ?? [],
            };
          })
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `spaces/${spaceId}/members`)
    );

    const unsubCategories = onSnapshot(
      query(
        collection(db, 'spaces', spaceId, 'categories'),
        where('memberIds', 'array-contains', currentUser.uid)
      ),
      (snap) => {
        const loaded: Category[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name),
            icon: (data.icon as CategoryIconKey) || 'package',
            isCustom: Boolean(data.isCustom),
            memberIds: (data.memberIds as string[]) ?? [],
          };
        });
        // Sort default order first, then custom alphabetically
        loaded.sort((a, b) => {
          if (Boolean(a.isCustom) !== Boolean(b.isCustom)) {
            return a.isCustom ? 1 : -1;
          }
          return a.name.localeCompare(b.name, 'pt-BR');
        });
        setCategories(loaded.length > 0 ? loaded : DEFAULT_CATEGORIES);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `spaces/${spaceId}/categories`)
    );

    const unsubItems = onSnapshot(
      query(
        collection(db, 'spaces', spaceId, 'items'),
        where('memberIds', 'array-contains', currentUser.uid)
      ),
      (snap) => {
        const loaded: ShoppingItem[] = snap.docs.map((d) => {
          const data = d.data();
          const ts = data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now();
          return {
            id: d.id,
            name: String(data.name ?? ''),
            shortDescription: String(data.shortDescription ?? ''),
            store: String(data.store ?? 'Mercado'),
            categoryId: String(data.categoryId ?? 'cat-outros'),
            checked: Boolean(data.checked),
            checkedByUid: data.checkedByUid ? String(data.checkedByUid) : null,
            checkedByUsername: data.checkedByUsername ? String(data.checkedByUsername) : null,
            assignedToUid: data.assignedToUid ? String(data.assignedToUid) : null,
            assignedToUsername: data.assignedToUsername
              ? String(data.assignedToUsername)
              : null,
            addedByUid: String(data.addedByUid ?? ''),
            addedByUsername: String(data.addedByUsername ?? ''),
            sourceRecipeTitle: String(data.sourceRecipeTitle ?? ''),
            memberIds: (data.memberIds as string[]) ?? [],
            createdAt: ts,
          };
        });
        loaded.sort((a, b) => b.createdAt - a.createdAt);
        setItems(loaded);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `spaces/${spaceId}/items`)
    );

    const unsubRecipes = onSnapshot(
      query(
        collection(db, 'spaces', spaceId, 'recipes'),
        where('memberIds', 'array-contains', currentUser.uid)
      ),
      (snap) => {
        const loaded: Recipe[] = snap.docs.map((d) => {
          const data = d.data();
          const ts = data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now();
          return {
            id: d.id,
            title: String(data.title ?? ''),
            notes: String(data.notes ?? ''),
            ingredients: (data.ingredients as RecipeIngredient[]) ?? [],
            createdByUid: data.createdByUid ? String(data.createdByUid) : undefined,
            createdByUsername: data.createdByUsername
              ? String(data.createdByUsername)
              : undefined,
            memberIds: (data.memberIds as string[]) ?? [],
            createdAt: ts,
          };
        });
        loaded.sort((a, b) => b.createdAt - a.createdAt);
        setRecipes(loaded);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `spaces/${spaceId}/recipes`)
    );

    return () => {
      unsubMembers();
      unsubCategories();
      unsubItems();
      unsubRecipes();
    };
  }, [currentUser, activeSpace]);

  const userStorePlaces = useMemo(
    () => currentUser?.customStores ?? DEFAULT_STORE_PLACES,
    [currentUser?.customStores]
  );

  const availableStores = useMemo(() => {
    const storeSet = new Set<string>(userStorePlaces.map((s) => s.name));
    items.forEach((item) => {
      if (item.store.trim()) storeSet.add(item.store.trim());
    });
    return Array.from(storeSet);
  }, [userStorePlaces, items]);

  const pendingItemsCount = useMemo(
    () => items.filter((item) => !item.checked).length,
    [items]
  );

  const pendingFriendInvitesCount = useMemo(
    () =>
      currentUser
        ? friendships.filter(
            (f) => f.status === 'pending' && f.recipientId === currentUser.uid
          ).length
        : 0,
    [friendships, currentUser]
  );

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#4a5759] text-[#dedbd2] flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-[#edafb8] animate-spin" aria-hidden="true" />
          <p className="text-sm font-semibold text-[#f7e1d7]">Carregando eCart...</p>
        </div>
      </div>
    );
  }

  if (!currentUser || pendingGoogleUser) {
    return (
      <AuthScreen
        pendingGoogleUser={pendingGoogleUser}
        onProfileReady={(profile) => {
          setPendingGoogleUser(null);
          setCurrentUser(profile);
        }}
      />
    );
  }

  const handleSaveItem = async (data: {
    id?: string;
    name: string;
    shortDescription: string;
    store: string;
    categoryId: string;
    assignedToUid: string | null;
    assignedToUsername: string | null;
  }) => {
    if (!activeSpace) return;

    if (data.id) {
      await updateItemDetailsInSpace(activeSpace.id, data.id, {
        name: data.name,
        shortDescription: data.shortDescription,
        store: data.store,
        categoryId: data.categoryId,
      });
      showToast('Item atualizado');
    } else {
      await createItemInSpace(activeSpace, currentUser, {
        name: data.name,
        shortDescription: data.shortDescription,
        store: data.store,
        categoryId: data.categoryId,
        assignedToUid: data.assignedToUid,
        assignedToUsername: data.assignedToUsername,
      });
      showToast(`${data.name} adicionado à lista`);
    }
  };

  const handleToggleCheck = async (id: string) => {
    if (!activeSpace) return;
    const target = items.find((i) => i.id === id);
    if (!target) return;

    const nextChecked = !target.checked;
    await toggleItemCheckedInSpace(activeSpace.id, id, nextChecked, currentUser);

    if (nextChecked) {
      showToast(`${target.name} colocado no carrinho`, 'Desfazer', () => {
        void toggleItemCheckedInSpace(activeSpace.id, id, false, currentUser);
      });
    }
  };

  const handleAssignItem = async (
    itemId: string,
    uid: string | null,
    username: string | null
  ) => {
    if (!activeSpace) return;
    await assignItemInSpace(activeSpace.id, itemId, uid, username);
    showToast(username ? `Atribuído a @${username}` : 'Responsável removido');
  };

  const handleDeleteItem = async (id: string) => {
    if (!activeSpace) return;
    const removed = items.find((i) => i.id === id);
    await deleteItemFromSpace(activeSpace.id, id);
    if (removed) {
      showToast(`${removed.name} removido`);
    }
  };

  const handleClearChecked = async () => {
    if (!activeSpace) return;
    const toClear = items
      .filter(
        (i) => i.checked && (activeStoreFilter === 'Todos' || i.store === activeStoreFilter)
      )
      .map((i) => i.id);

    await clearCheckedItemsInSpace(activeSpace.id, toClear);
    showToast(
      `${toClear.length} ${
        toClear.length === 1 ? 'item comprado removido' : 'itens comprados removidos'
      }`
    );
  };

  const handleAddCategory = async (
    name: string,
    icon: CategoryIconKey = 'package'
  ): Promise<Category> => {
    if (!activeSpace) {
      return { id: 'cat-outros', name, icon, isCustom: true };
    }
    const existing = categories.find((c) => c.name.toLowerCase() === name.toLowerCase());
    if (existing) return existing;

    const newId = await addCategoryToSpace(activeSpace, name, icon);
    showToast(`Categoria "${name}" criada`);
    return { id: newId, name, icon, isCustom: true };
  };

  const handleDeleteCategory = async (id: string) => {
    if (!activeSpace) return;
    await deleteCategoryFromSpace(activeSpace.id, id);
    showToast('Categoria removida');
  };

  const handleToggleIngredientMissing = async (recipeId: string, ingredientId: string) => {
    if (!activeSpace) return;
    const recipe = recipes.find((r) => r.id === recipeId);
    if (!recipe) return;

    const nextIngredients = recipe.ingredients.map((ing) => {
      if (ing.id !== ingredientId) return ing;
      const nextMissing = !ing.isMissing;
      return {
        ...ing,
        isMissing: nextMissing,
        addedToList: nextMissing ? ing.addedToList : false,
      };
    });

    await updateRecipeIngredientsInSpace(activeSpace.id, recipeId, nextIngredients);
  };

  const handleSendMissingToList = async (recipeId: string, store: string) => {
    if (!activeSpace) return;
    const recipe = recipes.find((r) => r.id === recipeId);
    if (!recipe) return;

    const missingToSend = recipe.ingredients.filter((ing) => ing.isMissing && !ing.addedToList);
    if (missingToSend.length === 0) return;

    await Promise.all(
      missingToSend.map((ing) =>
        createItemInSpace(activeSpace, currentUser, {
          name: ing.name,
          shortDescription: ing.quantity,
          store,
          categoryId: ing.categoryId,
          assignedToUid: null,
          assignedToUsername: null,
          sourceRecipeTitle: recipe.title,
        })
      )
    );

    const nextIngredients = recipe.ingredients.map((ing) =>
      ing.isMissing ? { ...ing, addedToList: true } : ing
    );
    await updateRecipeIngredientsInSpace(activeSpace.id, recipeId, nextIngredients);

    showToast(
      `${missingToSend.length} ${
        missingToSend.length === 1 ? 'ingrediente enviado' : 'ingredientes enviados'
      } para a Lista`,
      'Ver Lista',
      () => setActiveTab('lista')
    );
  };

  const handleSaveRecipe = async (data: {
    id?: string;
    title: string;
    notes: string;
    ingredients: RecipeIngredient[];
  }) => {
    if (!activeSpace) return;
    await saveRecipeInSpace(activeSpace, currentUser, data);
    showToast(data.id ? 'Receita atualizada' : `Receita "${data.title}" salva`);
  };

  const handleDeleteRecipe = async (recipeId: string) => {
    if (!activeSpace) return;
    await deleteRecipeFromSpace(activeSpace.id, recipeId);
    showToast('Receita removida');
  };

  const handleOpenQuickAdd = () => {
    if (activeTab === 'receitas') {
      setEditingRecipe(null);
      setRecipeSheetOpen(true);
    } else {
      setEditingItem(null);
      setItemDefaults({
        categoryId: null,
        store: null,
        assigneeUid: null,
        blankUnselected: false,
      });
      setItemSheetOpen(true);
    }
  };

  return (
    <div className="min-h-screen bg-[#4a5759] text-[#dedbd2] flex flex-col">
      {/* Top Header */}
      <header className="border-b border-[#dedbd2]/12 bg-[#4a5759]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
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
            <button
              type="button"
              onClick={() => setActiveTab('amigos')}
              className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'amigos'
                  ? 'border-[#edafb8] text-[#f7e1d7]'
                  : 'border-transparent text-[#dedbd2]/70 hover:text-[#f7e1d7]'
              }`}
            >
              Amigos de Mercado
              {pendingFriendInvitesCount > 0 ? ` (${pendingFriendInvitesCount})` : ''}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('perfil')}
              className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'perfil'
                  ? 'border-[#edafb8] text-[#f7e1d7]'
                  : 'border-transparent text-[#dedbd2]/70 hover:text-[#f7e1d7]'
              }`}
            >
              Perfil
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('perfil')}
              aria-label="Abrir perfil"
              className="hidden md:inline-flex items-center gap-2 py-1 px-2 rounded-2xl hover:bg-[#3f4b4d] transition-colors cursor-pointer"
            >
              {currentUser.photoDataUrl ? (
                <img
                  src={currentUser.photoDataUrl}
                  alt={`Foto de @${currentUser.username}`}
                  className="w-7 h-7 rounded-full object-cover border border-[#edafb8]/50"
                />
              ) : null}
              <span className="text-xs font-semibold text-[#b0c4b1] whitespace-nowrap">
                @{currentUser.username}
              </span>
            </button>

            <button
              type="button"
              onClick={handleOpenQuickAdd}
              className="inline-flex min-h-[40px] md:min-h-[42px] px-3.5 md:px-4 py-2 rounded-2xl bg-[#edafb8] hover:bg-[#f7e1d7] text-[#232b2d] text-xs font-bold items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{activeTab === 'receitas' ? 'Nova receita' : 'Novo item'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Active Shared Space Context Strip */}
      {activeSpace && activeTab !== 'amigos' && activeTab !== 'perfil' && (
        <div className="border-b border-[#dedbd2]/10 bg-[#3f4b4d]/55">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 min-w-0">
              <Users className="w-4 h-4 text-[#b0c4b1] shrink-0" aria-hidden="true" />
              <label htmlFor="active-space-select" className="text-xs font-semibold text-[#dedbd2]/75 shrink-0">
                Lista ativa:
              </label>
              <select
                id="active-space-select"
                value={activeSpace.id}
                onChange={(e) => setActiveSpaceId(e.target.value)}
                className="min-h-[36px] px-3 py-1 rounded-xl bg-[#364143] text-[#f7e1d7] border border-[#dedbd2]/15 text-xs font-bold focus:outline-none focus:border-[#edafb8] cursor-pointer"
              >
                {spaces
                  .filter((sp) => !sp.archived || sp.id === activeSpace.id)
                  .map((sp) => (
                    <option key={sp.id} value={sp.id}>
                      {sp.name}
                      {sp.archived ? ' (Arquivada)' : ''} ({sp.memberIds.length}{' '}
                      {sp.memberIds.length === 1 ? 'pessoa' : 'pessoas'})
                    </option>
                  ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('amigos')}
              className="text-xs font-bold text-[#edafb8] hover:underline cursor-pointer py-1"
            >
              {activeSpace.memberIds.length > 1
                ? `${activeSpace.memberIds.length} pessoas comprando juntas`
                : 'Convidar Amigos de Mercado'}
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-28 md:pb-12">
        {activeTab === 'lista' && (
          <ShoppingListView
            currentUser={currentUser}
            members={members}
            items={items}
            categories={categories}
            storePlaces={userStorePlaces}
            availableStores={availableStores}
            activeStore={activeStoreFilter}
            onSelectStore={setActiveStoreFilter}
            onToggleCheck={(id) => void handleToggleCheck(id)}
            onAssignItem={(id, uid, uname) => void handleAssignItem(id, uid, uname)}
            onEditItem={(item) => {
              setEditingItem(item);
              setItemSheetOpen(true);
            }}
            onDeleteItem={(id) => void handleDeleteItem(id)}
            onClearChecked={() => void handleClearChecked()}
            onOpenNewItem={() => {
              setEditingItem(null);
              setItemDefaults({
                categoryId: null,
                store: null,
                assigneeUid: null,
                blankUnselected: false,
              });
              setItemSheetOpen(true);
            }}
            onOpenNewItemForCategory={(categoryId, store, assigneeUid) => {
              setEditingItem(null);
              setItemDefaults({
                categoryId,
                store,
                assigneeUid,
                blankUnselected: true,
              });
              setItemSheetOpen(true);
            }}
            onQuickAddCatalogItem={async (data) => {
              if (!activeSpace) return;
              await createItemInSpace(activeSpace, currentUser, {
                name: data.name,
                shortDescription: '',
                store: data.store?.trim() || 'Mercado',
                categoryId: data.categoryId,
                assignedToUid: data.assigneeUid,
                assignedToUsername: data.assigneeUsername,
              });
              const catName =
                categories.find((c) => c.id === data.categoryId)?.name ?? 'Lista';
              showToast(`${data.name} adicionado em ${catName}`);
            }}
            onOpenCategories={() => setCategorySheetOpen(true)}
            onOpenStores={() => setStoreSheetOpen(true)}
          />
        )}

        {activeTab === 'receitas' && (
          <RecipesView
            recipes={recipes}
            categories={categories}
            stores={availableStores}
            onToggleIngredientMissing={(rid, iid) =>
              void handleToggleIngredientMissing(rid, iid)
            }
            onSendMissingToList={(rid, store) => void handleSendMissingToList(rid, store)}
            onOpenNewRecipe={() => {
              setEditingRecipe(null);
              setRecipeSheetOpen(true);
            }}
            onEditRecipe={(recipe) => {
              setEditingRecipe(recipe);
              setRecipeSheetOpen(true);
            }}
            onDeleteRecipe={(rid) => void handleDeleteRecipe(rid)}
          />
        )}

        {activeTab === 'amigos' && (
          <FriendsView
            currentUser={currentUser}
            friendships={friendships}
            spaces={spaces}
            activeSpace={activeSpace}
            activeSpaceMembers={members}
            onSelectSpace={(id) => {
              setActiveSpaceId(id);
              setActiveTab('lista');
            }}
            onCreateSpace={async (name) => {
              const id = await createSharedSpace(currentUser, name);
              setActiveSpaceId(id);
              showToast(`Lista "${name}" criada`);
            }}
            onToggleArchiveSpace={async (spaceId, archived) => {
              await toggleArchiveSharedSpace(spaceId, archived);
              if (archived && activeSpaceId === spaceId) {
                const next = spaces.find((s) => s.id !== spaceId && !s.archived);
                if (next) setActiveSpaceId(next.id);
              }
              showToast(archived ? 'Lista arquivada' : 'Lista restaurada');
            }}
            onDeleteSpace={async (spaceId) => {
              await deleteSharedSpace(spaceId, currentUser.uid);
              if (activeSpaceId === spaceId) {
                const next =
                  spaces.find((s) => s.id !== spaceId && !s.archived) ??
                  spaces.find((s) => s.id !== spaceId);
                setActiveSpaceId(next?.id ?? '');
              }
              showToast('Lista excluída');
            }}
            onSendFriendInvite={async (identifier) => {
              const invitedUsername = await sendMarketFriendInvite(currentUser, identifier);
              showToast(`Convite enviado para @${invitedUsername}`);
            }}
            onAcceptInvite={async (friendshipId) => {
              await acceptMarketFriendInvite(friendshipId);
              showToast('Novo Amigo de Mercado adicionado!');
            }}
            onRemoveFriendship={async (friendshipId) => {
              await deleteMarketFriendship(friendshipId);
              showToast('Conexão removida');
            }}
            onAddFriendToActiveSpace={async (friendUid, friendUsername) => {
              if (!activeSpace) return;
              await addFriendToSpace(activeSpace, currentUser.uid, friendUid, friendUsername);
              showToast(`@${friendUsername} adicionado em "${activeSpace.name}"`);
            }}
            onRemoveMemberFromActiveSpace={async (memberUid) => {
              if (!activeSpace) return;
              await removeMemberFromSpace(activeSpace, currentUser.uid, memberUid);
              showToast('Participante removido da lista');
            }}
            onSignOut={async () => {
              await signOut(auth);
            }}
          />
        )}

        {activeTab === 'perfil' && (
          <ProfileView
            currentUser={currentUser}
            storePlaces={userStorePlaces}
            spacesCount={spaces.length}
            friendsCount={friendships.filter((f) => f.status === 'accepted').length}
            onOpenStores={() => setStoreSheetOpen(true)}
            onUpdatePhoto={async (photoDataUrl) => {
              await updateUserPhoto(currentUser.uid, photoDataUrl);
              setCurrentUser((prev) => (prev ? { ...prev, photoDataUrl } : prev));
              showToast(photoDataUrl ? 'Foto de perfil atualizada' : 'Foto removida');
            }}
            onUpdateDietTags={async (tags) => {
              const saved = await updateUserDietTags(currentUser.uid, tags);
              setCurrentUser((prev) => (prev ? { ...prev, dietTags: saved } : prev));
              showToast('Preferências alimentares salvas');
            }}
            onUpdateUsername={async (rawUsername) => {
              const updated = await updateUserUsername(currentUser, rawUsername, spaces);
              setCurrentUser(updated);
              showToast(`Usuário alterado para @${updated.username}`);
            }}
            onChangeEmail={async (newEmail, password) => {
              const result = await changeUserEmail(currentUser, newEmail, password);
              if (result.status === 'updated') {
                setCurrentUser((prev) => (prev ? { ...prev, email: result.email } : prev));
                showToast('E-mail atualizado com sucesso');
              } else {
                showToast('Link de confirmação enviado para o novo e-mail');
              }
              return result;
            }}
            onChangePassword={async (curPw, newPw) => {
              await changeUserPassword(currentUser, curPw, newPw);
              showToast('Senha atualizada com sucesso');
            }}
            onCreatePassword={async (newPw) => {
              await linkPasswordToGoogleAccount(currentUser.email, newPw);
              showToast('Senha criada com sucesso');
            }}
            onSendPasswordReset={async () => {
              await sendResetPasswordEmail(currentUser.email);
              showToast('Link de senha enviado para o seu e-mail');
            }}
            onSignOut={async () => {
              await signOut(auth);
            }}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Bar */}
      <BottomNav
        activeTab={activeTab}
        pendingItemsCount={pendingItemsCount}
        pendingFriendInvitesCount={pendingFriendInvitesCount}
        userPhoto={currentUser.photoDataUrl}
        onSelectTab={setActiveTab}
      />

      {/* Sheets & Modals */}
      <ItemFormSheet
        isOpen={itemSheetOpen}
        editingItem={editingItem}
        categories={categories}
        storePlaces={userStorePlaces}
        stores={availableStores}
        members={members}
        currentUser={currentUser}
        defaultStore={
          itemDefaults.blankUnselected ? itemDefaults.store : activeStoreFilter
        }
        defaultCategoryId={itemDefaults.categoryId}
        defaultAssigneeUid={itemDefaults.assigneeUid}
        blankUnselected={itemDefaults.blankUnselected}
        onClose={() => {
          setItemSheetOpen(false);
          setEditingItem(null);
          setItemDefaults({
            categoryId: null,
            store: null,
            assigneeUid: null,
            blankUnselected: false,
          });
        }}
        onSave={handleSaveItem}
        onQuickCreateCategory={(catName) => handleAddCategory(catName, 'package')}
        onOpenStores={() => setStoreSheetOpen(true)}
      />

      <CategoryManagerSheet
        isOpen={categorySheetOpen}
        categories={categories}
        items={items}
        onClose={() => setCategorySheetOpen(false)}
        onAddCategory={(name, icon) => void handleAddCategory(name, icon)}
        onDeleteCategory={(id) => void handleDeleteCategory(id)}
      />

      <StoreManagerSheet
        isOpen={storeSheetOpen}
        stores={userStorePlaces}
        onClose={() => setStoreSheetOpen(false)}
        onSaveStores={async (nextStores) => {
          const saved = await updateUserStores(currentUser.uid, nextStores);
          setCurrentUser((prev) => (prev ? { ...prev, customStores: saved } : prev));
          showToast('Locais de compra atualizados');
        }}
      />

      <RecipeFormSheet
        isOpen={recipeSheetOpen}
        editingRecipe={editingRecipe}
        categories={categories}
        onClose={() => {
          setRecipeSheetOpen(false);
          setEditingRecipe(null);
        }}
        onSave={(data) => void handleSaveRecipe(data)}
      />

      <CrowAssistant items={items} recipes={recipes} dietTags={currentUser.dietTags} />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ECartWorkspace />
    </ErrorBoundary>
  );
}
