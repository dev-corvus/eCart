import { Category, Recipe, ShoppingItem, StorePlace } from '../types/ecart';

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat-alimentos', name: 'Alimentos', icon: 'utensils', isCustom: false },
  { id: 'cat-hortifruti', name: 'Hortifrúti', icon: 'apple', isCustom: false },
  { id: 'cat-padaria', name: 'Padaria & Frios', icon: 'croissant', isCustom: false },
  { id: 'cat-bebidas', name: 'Bebidas', icon: 'cup', isCustom: false },
  { id: 'cat-higiene', name: 'Higiene', icon: 'sparkles', isCustom: false },
  { id: 'cat-limpeza', name: 'Limpeza', icon: 'spray', isCustom: false },
  { id: 'cat-congelados', name: 'Congelados', icon: 'snowflake', isCustom: false },
  { id: 'cat-outros', name: 'Outros', icon: 'package', isCustom: false },
];

export const DEFAULT_STORE_PLACES: StorePlace[] = [
  { id: 'store-mercado', name: 'Mercado Central', icon: 'cart' },
  { id: 'store-atacadao', name: 'Atacadão', icon: 'warehouse' },
  { id: 'store-sacolao', name: 'Sacolão', icon: 'leaf' },
  { id: 'store-farmacia', name: 'Farmácia', icon: 'pill' },
  { id: 'store-padaria', name: 'Padaria', icon: 'croissant' },
];

export const DEFAULT_STORES: string[] = DEFAULT_STORE_PLACES.map((s) => s.name);

export function buildStarterItems(uid: string, username: string): Omit<ShoppingItem, 'createdAt'>[] {
  return [
    {
      id: 'item-starter-1',
      name: 'Café torrado e moído',
      shortDescription: 'Pacote 500g tradicional',
      store: 'Mercado Central',
      categoryId: 'cat-alimentos',
      checked: false,
      checkedByUid: null,
      checkedByUsername: null,
      assignedToUid: null,
      assignedToUsername: null,
      addedByUid: uid,
      addedByUsername: username,
      sourceRecipeTitle: '',
    },
    {
      id: 'item-starter-2',
      name: 'Tomate italiano',
      shortDescription: '6 unidades maduras',
      store: 'Sacolão',
      categoryId: 'cat-hortifruti',
      checked: false,
      checkedByUid: null,
      checkedByUsername: null,
      assignedToUid: uid,
      assignedToUsername: username,
      addedByUid: uid,
      addedByUsername: username,
      sourceRecipeTitle: '',
    },
    {
      id: 'item-starter-3',
      name: 'Sabonete líquido',
      shortDescription: 'Refil suave 500ml',
      store: 'Farmácia',
      categoryId: 'cat-higiene',
      checked: false,
      checkedByUid: null,
      checkedByUsername: null,
      assignedToUid: null,
      assignedToUsername: null,
      addedByUid: uid,
      addedByUsername: username,
      sourceRecipeTitle: '',
    },
  ];
}

export function buildStarterRecipes(uid: string, username: string): Omit<Recipe, 'createdAt'>[] {
  return [
    {
      id: 'rec-starter-1',
      title: 'Bolo de Cenoura Fofinho',
      notes: '8 fatias · Lanche da tarde',
      createdByUid: uid,
      createdByUsername: username,
      ingredients: [
        {
          id: 'ing-1',
          name: 'Cenoura média',
          quantity: '3 unidades',
          categoryId: 'cat-hortifruti',
          isMissing: true,
          addedToList: false,
        },
        {
          id: 'ing-2',
          name: 'Ovos',
          quantity: '4 unidades',
          categoryId: 'cat-alimentos',
          isMissing: false,
          addedToList: false,
        },
        {
          id: 'ing-3',
          name: 'Chocolate em pó 50%',
          quantity: '1 caixa pequena',
          categoryId: 'cat-alimentos',
          isMissing: true,
          addedToList: false,
        },
        {
          id: 'ing-4',
          name: 'Creme de leite',
          quantity: '1 caixinha 200g',
          categoryId: 'cat-alimentos',
          isMissing: true,
          addedToList: false,
        },
      ],
    },
  ];
}
