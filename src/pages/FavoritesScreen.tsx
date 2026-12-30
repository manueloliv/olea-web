import { useNavigate } from 'react-router-dom';
import { EmptyState, RecipeGrid } from '@/components';
import { useRecipes } from '@/hooks/useRecipes';
import { copy } from '@/i18n/copy';
import { useThemeStore } from '@/store/theme';

export function FavoritesScreen() {
  const t = copy[useThemeStore((state) => state.lang)];
  const navigate = useNavigate();
  const { recipes, toggleFavorite } = useRecipes();
  const favorites = recipes.filter((item) => item.isFavorite);

  return favorites.length ? (
    <RecipeGrid
      recipes={favorites}
      t={t}
      onSave={(recipe) => void toggleFavorite(recipe)}
      onOpen={(recipe) => navigate(`/recetas/${recipe.id}`)}
      onReset={() => navigate('/buscar')}
    />
  ) : (
    <EmptyState icon="favorite" title={t.noFavorites} />
  );
}
