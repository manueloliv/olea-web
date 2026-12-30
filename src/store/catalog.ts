import { create } from 'zustand';
import { catalogApi } from '@/api/catalog';
import type { Allergen, Category, Ingredient, Measure } from '@/types/catalog';
import { useAuthStore } from './auth';

interface CatalogState {
  categories: Category[];
  ingredients: Ingredient[];
  measures: Measure[];
  allergens: Allergen[];
  loaded: boolean;
  load: (force?: boolean) => Promise<void>;
}

export const useCatalogStore = create<CatalogState>((set, get) => ({
  categories: [],
  ingredients: [],
  measures: [],
  allergens: [],
  loaded: false,
  load: async (force = false) => {
    if (get().loaded && !force) return;
    const admin = useAuthStore.getState().user?.role === 'admin';
    const [categories, ingredients, measures, allergens] = await Promise.all([
      admin ? catalogApi.listAll('categories') : catalogApi.listEnabled('categories'),
      admin ? catalogApi.listAll('ingredients') : catalogApi.listEnabled('ingredients'),
      admin ? catalogApi.listAll('measures') : catalogApi.listEnabled('measures'),
      admin ? catalogApi.listAll('allergens') : catalogApi.listEnabled('allergens'),
    ]);
    set({ categories, ingredients, measures, allergens, loaded: true });
  },
}));
