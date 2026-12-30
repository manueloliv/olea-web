import { useCallback, useEffect, useState } from 'react';
import { getApiMessage } from '@/api/errors';
import { recipesApi } from '@/api/recipes';
import { useNotice } from '@/components';
import { useAuthStore } from '@/store/auth';
import { useRecipesCache } from '@/store/recipesCache';
import type { Recipe } from '@/types/recipe';

export function useRecipes() {
  const token = useAuthStore((state) => state.accessToken);
  const cached = useRecipesCache((state) => state.items);
  const { notify } = useNotice();
  const [recipes, setRecipes] = useState<Recipe[]>(cached);
  const [loading, setLoading] = useState(Boolean(token));
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!token) {
      setRecipes(useRecipesCache.getState().items);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const list = await recipesApi.findMine();
      setRecipes(list);
      useRecipesCache.getState().setItems(list);
      setError(null);
    } catch (err) {
      setError(getApiMessage(err));
      setRecipes(useRecipesCache.getState().items);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const toggleFavorite = useCallback(
    async (recipe: Recipe) => {
      if (!token) return;
      const previous = recipes;
      setRecipes((current) =>
        current.map((item) =>
          item.id === recipe.id ? { ...item, isFavorite: !item.isFavorite } : item,
        ),
      );
      try {
        const updated = await recipesApi.toggleFavorite(recipe.id);
        setRecipes((current) =>
          current.map((item) => (item.id === updated.id ? updated : item)),
        );
      } catch (err) {
        setRecipes(previous);
        notify({ title: 'OLEA', message: getApiMessage(err) });
      }
    },
    [notify, recipes, token],
  );

  return { recipes, loading, error, reload, toggleFavorite };
}
