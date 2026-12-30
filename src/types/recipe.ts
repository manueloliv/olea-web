import type { Allergen, Category, Ingredient, Measure } from './catalog';

export interface RecipePhoto {
  id: string;
  base64Data: string;
  extension: string;
  sizeBytes: number;
  order: number;
}

export interface RecipeIngredient {
  id: string;
  ingredientId?: string | null;
  ingredient?: Ingredient | null;
  freeTextName?: string | null;
  quantity: number;
  measureId: string;
  measure: Measure;
  allergens: Allergen[];
  order: number;
}

export interface PreparationStep {
  id: string;
  order: number;
  content: string;
  timerSeconds?: number | null;
  referencedIngredients?: RecipeIngredient[];
}

export interface Recipe {
  id: string;
  name: string;
  description?: string | null;
  categoryId: string;
  category: Category;
  ownerId: string;
  prepTimeMinutes?: number | null;
  cookTimeMinutes?: number | null;
  servings: number;
  videoUrl?: string | null;
  isFavorite: boolean;
  isEnabled: boolean;
  shareToken?: string | null;
  photos: RecipePhoto[];
  ingredients: RecipeIngredient[];
  steps: PreparationStep[];
  createdAt: string;
  updatedAt: string;
}

export type PublicRecipe = Omit<Recipe, 'ownerId' | 'isFavorite' | 'shareToken'>;

export interface RecipePhotoInput {
  base64Data: string;
  extension: string;
  sizeBytes: number;
  order?: number;
}

export interface RecipeIngredientInput {
  ingredientId?: string;
  freeTextName?: string;
  quantity: number;
  measureId: string;
  allergenIds?: string[];
  order?: number;
}

export interface PreparationStepInput {
  content: string;
  timerSeconds?: number;
  order: number;
  referencedIngredientIndexes?: number[];
}

export interface CreateRecipePayload {
  name: string;
  description?: string;
  categoryId: string;
  prepTimeMinutes?: number;
  cookTimeMinutes?: number;
  servings?: number;
  videoUrl?: string;
  photos?: RecipePhotoInput[];
  ingredients: RecipeIngredientInput[];
  steps: PreparationStepInput[];
}

export type UpdateRecipePayload = Partial<CreateRecipePayload>;

export interface SearchRecipeParams {
  query?: string;
  categoryId?: string;
  ingredient?: string;
  maxPrepTimeMinutes?: number;
  favoritesOnly?: boolean;
  page?: number;
  limit?: number;
}

export type Difficulty = 'easy' | 'medium' | 'advanced';

export interface RecipeExtras {
  difficulty?: Difficulty;
  featured?: boolean;
}
