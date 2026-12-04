export type AppTab = 'lista' | 'receitas';

export type CategoryIconKey =
  | 'utensils'
  | 'apple'
  | 'croissant'
  | 'cup'
  | 'sparkles'
  | 'spray'
  | 'snowflake'
  | 'paw'
  | 'baby'
  | 'package';

export interface Category {
  id: string;
  name: string;
  icon: CategoryIconKey;
  isCustom?: boolean;
}

export interface ShoppingItem {
  id: string;
  name: string;
  shortDescription: string;
  store: string;
  categoryId: string;
  checked: boolean;
  sourceRecipeTitle?: string;
  createdAt: number;
}

export interface RecipeIngredient {
  id: string;
  name: string;
  quantity: string;
  categoryId: string;
  isMissing: boolean;
  addedToList: boolean;
}

export interface Recipe {
  id: string;
  title: string;
  notes: string;
  ingredients: RecipeIngredient[];
  createdAt: number;
}
