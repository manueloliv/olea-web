import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Recipe } from '@/types/recipe';

interface RecipesCacheState {
  items: Recipe[];
  setItems: (items: Recipe[]) => void;
  clear: () => void;
}

export const useRecipesCache = create<RecipesCacheState>()(
  persist(
    (set) => ({
      items: [],
      setItems: (items) => set({ items }),
      clear: () => set({ items: [] }),
    }),
    { name: 'olea-recipes-cache' },
  ),
);
