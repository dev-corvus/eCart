export type AppTab = 'lista' | 'receitas' | 'amigos' | 'perfil';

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

export type StoreIconKey =
  | 'store'
  | 'cart'
  | 'warehouse'
  | 'leaf'
  | 'pill'
  | 'croissant'
  | 'beef'
  | 'coffee'
  | 'wine'
  | 'paw'
  | 'home'
  | 'globe';

export interface StorePlace {
  id: string;
  name: string;
  icon: StoreIconKey;
}

export interface UserProfile {
  uid: string;
  username: string;
  usernameLower: string;
  email: string;
  photoDataUrl?: string | null;
  dietTags?: string[];
  customStores?: StorePlace[];
}

export interface Friendship {
  id: string;
  participants: string[];
  requesterId: string;
  requesterUsername: string;
  recipientId: string;
  recipientUsername: string;
  status: 'pending' | 'accepted';
}

export interface ShoppingSpace {
  id: string;
  name: string;
  ownerId: string;
  memberIds: string[];
  archived?: boolean;
}

export interface SpaceMember {
  uid: string;
  username: string;
  role: 'owner' | 'member';
  memberIds: string[];
}

export interface Category {
  id: string;
  name: string;
  icon: CategoryIconKey;
  isCustom?: boolean;
  memberIds?: string[];
}

export interface ShoppingItem {
  id: string;
  name: string;
  shortDescription: string;
  store: string;
  categoryId: string;
  checked: boolean;
  checkedByUid: string | null;
  checkedByUsername: string | null;
  assignedToUid: string | null;
  assignedToUsername: string | null;
  addedByUid: string;
  addedByUsername: string;
  sourceRecipeTitle: string;
  memberIds?: string[];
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
  createdByUid?: string;
  createdByUsername?: string;
  memberIds?: string[];
  createdAt: number;
}
