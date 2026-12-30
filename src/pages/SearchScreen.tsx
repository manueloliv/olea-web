import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getApiMessage } from '@/api/errors';
import { recipesApi } from '@/api/recipes';
import { Icon, RecipeGrid, field, filterControl, panel } from '@/components';
import { useRecipes } from '@/hooks/useRecipes';
import { copy } from '@/i18n/copy';
import { useCatalogStore } from '@/store/catalog';
import { useThemeStore } from '@/store/theme';
import type { Recipe } from '@/types/recipe';

export function SearchScreen() {
  const t = copy[useThemeStore((state) => state.lang)];
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { recipes, toggleFavorite } = useRecipes();
  const categories = useCatalogStore((state) => state.categories);
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [ingredient, setIngredient] = useState(params.get('ingredient') ?? '');
  const [categoryId, setCategoryId] = useState(params.get('categoryId') ?? '');
  const [maxPrep, setMaxPrep] = useState(params.get('maxPrep') ?? '');
  const [favoritesOnly, setFavoritesOnly] = useState(params.get('favoritesOnly') === 'true');
  const [results, setResults] = useState<Recipe[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const active = Boolean(query || ingredient || categoryId || maxPrep || favoritesOnly);

  useEffect(() => {
    if (!active) {
      setResults(null);
      setError(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const filters: Record<string, string> = {};
    if (query.trim()) filters.query = query.trim();
    if (ingredient.trim()) filters.ingredient = ingredient.trim();
    if (categoryId) filters.categoryId = categoryId;
    if (maxPrep) filters.maxPrepTimeMinutes = maxPrep;
    if (favoritesOnly) filters.favoritesOnly = 'true';
    setParams(filters, { replace: true });
    recipesApi
      .search({
        query: filters.query,
        ingredient: filters.ingredient,
        categoryId,
        maxPrepTimeMinutes: maxPrep ? Number(maxPrep) : undefined,
        favoritesOnly: favoritesOnly || undefined,
      })
      .then((list) => {
        if (!cancelled) {
          setResults(list);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(getApiMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [active, categoryId, favoritesOnly, ingredient, maxPrep, query, setParams]);

  const reset = () => {
    setQuery('');
    setIngredient('');
    setCategoryId('');
    setMaxPrep('');
    setFavoritesOnly(false);
    setParams({}, { replace: true });
    setResults(null);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
  };

  const list = results ?? (favoritesOnly ? recipes.filter((item) => item.isFavorite) : recipes);
  const filteredLocally = results
    ? list
    : list.filter((item) => {
        const q = query.trim().toLowerCase();
        const ing = ingredient.trim().toLowerCase();
        return (
          (!q || item.name.toLowerCase().includes(q)) &&
          (!ing ||
            item.ingredients.some(
              (entry) =>
                (entry.ingredient?.name ?? entry.freeTextName ?? '').toLowerCase().includes(ing),
            )) &&
          (!categoryId || item.categoryId === categoryId) &&
          (!maxPrep || (item.prepTimeMinutes ?? Infinity) <= Number(maxPrep))
        );
      });

  return (
    <div className="grid gap-5">
      <form onSubmit={submit} className={`${panel} grid gap-4 p-4 sm:p-5`}>
        <label className="relative block">
          <span className="sr-only">{t.search}</span>
          <Icon name="search" size={19} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t.placeholder}
            className={`${field} pl-11`}
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="grid gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
            {t.ingredient}
            <input
              value={ingredient}
              onChange={(event) => setIngredient(event.target.value)}
              placeholder={t.ingredient}
              className={field}
            />
          </label>
          <label className="grid gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
            {t.category}
            <select
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
              className={field}
            >
              <option value="">{t.all}</option>
              {categories.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
            {t.maxTime}
            <input
              type="number"
              min={0}
              max={1440}
              value={maxPrep}
              onChange={(event) => setMaxPrep(event.target.value)}
              className={field}
            />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={favoritesOnly}
            onClick={() => setFavoritesOnly((current) => !current)}
            className={filterControl}
          >
            <Icon name="favorite" filled={favoritesOnly} size={17} />
            {t.favoritesOnly}
          </button>
          {active && (
            <button type="button" onClick={reset} className="rounded-xl px-3 py-2 text-sm font-semibold text-muted hover:bg-sage">
              {t.reset}
            </button>
          )}
        </div>
      </form>

      {error && (
        <p role="alert" className="text-sm font-medium text-accent">
          {error} · {t.offline}
        </p>
      )}
      {loading && <p className="text-sm text-muted">{t.loading}</p>}
      <RecipeGrid
        recipes={active ? filteredLocally : recipes}
        t={t}
        onSave={(recipe) => void toggleFavorite(recipe)}
        onOpen={(recipe) => navigate(`/recetas/${recipe.id}`)}
        onReset={reset}
      />
    </div>
  );
}
