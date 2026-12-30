import { api } from './client';
import type {
  Allergen,
  CatalogInputs,
  CatalogItem,
  CatalogKind,
  Category,
  CreateAllergenInput,
  CreateCategoryInput,
  CreateIngredientInput,
  CreateMeasureInput,
  Ingredient,
  Measure,
  UpdateAllergenInput,
  UpdateCategoryInput,
  UpdateIngredientInput,
  UpdateMeasureInput,
} from '@/types/catalog';

type ItemOf<K extends CatalogKind> = K extends 'categories'
  ? Category
  : K extends 'ingredients'
    ? Ingredient
    : K extends 'measures'
      ? Measure
      : Allergen;

export const catalogApi = {
  async listEnabled<K extends CatalogKind>(kind: K): Promise<ItemOf<K>[]> {
    const { data } = await api.get<ItemOf<K>[]>(`/${kind}`);
    return data;
  },
  async listAll<K extends CatalogKind>(kind: K): Promise<ItemOf<K>[]> {
    const { data } = await api.get<ItemOf<K>[]>(`/${kind}/all`);
    return data;
  },
  async create<K extends CatalogKind>(
    kind: K,
    input: CatalogInputs[K][0],
  ): Promise<ItemOf<K>> {
    const { data } = await api.post<ItemOf<K>>(`/${kind}`, input);
    return data;
  },
  async update<K extends CatalogKind>(
    kind: K,
    id: string,
    input: CatalogInputs[K][1],
  ): Promise<ItemOf<K>> {
    const { data } = await api.patch<ItemOf<K>>(`/${kind}/${id}`, input);
    return data;
  },
  async setEnabled<K extends CatalogKind>(
    kind: K,
    id: string,
    isEnabled: boolean,
  ): Promise<CatalogItem> {
    const { data } = await api.patch<CatalogItem>(
      `/${kind}/${id}/${isEnabled ? 'enable' : 'disable'}`,
    );
    return data;
  },
  async convert(
    quantity: number,
    fromMeasureId: string,
    toMeasureId: string,
  ): Promise<{ quantity: number; measureId: string }> {
    const { data } = await api.get<{ quantity: number; measureId: string }>('/measures/convert', {
      params: { quantity, fromMeasureId, toMeasureId },
    });
    return data;
  },
};

export type CatalogCreateInputs = {
  categories: CreateCategoryInput;
  ingredients: CreateIngredientInput;
  measures: CreateMeasureInput;
  allergens: CreateAllergenInput;
};

export type CatalogUpdateInputs = {
  categories: UpdateCategoryInput;
  ingredients: UpdateIngredientInput;
  measures: UpdateMeasureInput;
  allergens: UpdateAllergenInput;
};
