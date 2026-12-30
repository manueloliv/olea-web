export const UNIT_TYPES = ['weight', 'volume', 'unit'] as const;
export type UnitType = (typeof UNIT_TYPES)[number];

export interface CatalogItem {
  id: string;
  name: string;
  isEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Measure extends CatalogItem {
  abbreviation: string;
  description?: string | null;
  unitType: UnitType;
  baseFactor: number;
}

export interface Category extends CatalogItem {
  description?: string | null;
}

export interface Ingredient extends CatalogItem {}

export interface Allergen extends CatalogItem {
  emoji: string;
}

export type CatalogKind = 'categories' | 'ingredients' | 'measures' | 'allergens';

export type CreateMeasureInput = {
  name: string;
  abbreviation: string;
  description?: string;
  unitType: UnitType;
  baseFactor: number;
};
export type UpdateMeasureInput = Partial<CreateMeasureInput>;

export type CreateCategoryInput = { name: string; description?: string };
export type UpdateCategoryInput = Partial<CreateCategoryInput>;

export type CreateIngredientInput = { name: string };
export type UpdateIngredientInput = Partial<CreateIngredientInput>;

export type CreateAllergenInput = { name: string; emoji: string };
export type UpdateAllergenInput = Partial<CreateAllergenInput>;

export type CatalogInputs = {
  categories: [CreateCategoryInput, UpdateCategoryInput];
  ingredients: [CreateIngredientInput, UpdateIngredientInput];
  measures: [CreateMeasureInput, UpdateMeasureInput];
  allergens: [CreateAllergenInput, UpdateAllergenInput];
};
