import { useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Branch, Icon, PhotoCarousel, PrimaryButton, RecipeGrid, eyebrow, panel } from '@/components';
import { useRecipes } from '@/hooks/useRecipes';
import { copy } from '@/i18n/copy';
import { getFeatured } from '@/store/extras';
import { useThemeStore } from '@/store/theme';

export function HomeScreen() {
  const t = copy[useThemeStore((state) => state.lang)];
  const navigate = useNavigate();
  const { recipes, loading, toggleFavorite } = useRecipes();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');

  const categories = useMemo(
    () => Array.from(new Set(recipes.map((item) => item.category?.name).filter(Boolean))),
    [recipes],
  );

  const featured = useMemo(() => {
    const marked = getFeatured();
    const match = recipes.find((item) => item.id === marked);
    if (match) return match;
    return recipes.find((item) => item.isFavorite) ?? recipes[0];
  }, [recipes]);

  const visible = useMemo(() => {
    const list = category
      ? recipes.filter((item) => item.category?.name === category)
      : recipes;
    return list.filter((item) => item.id !== featured?.id).slice(0, 6);
  }, [category, featured?.id, recipes]);

  const search = (event: FormEvent) => {
    event.preventDefault();
    const text = query.trim();
    navigate(text ? `/buscar?q=${encodeURIComponent(text)}` : '/buscar');
  };

  return (
    <div className="grid gap-8">
      <section className="grid items-center gap-6 md:grid-cols-[1fr_minmax(0,0.85fr)]">
        <div className="grid justify-items-start gap-4">
          <span className={`${eyebrow} text-accent`}>{t.welcome}</span>
          <h2 className="font-display text-4xl leading-[1.08] font-semibold tracking-[-0.04em] sm:text-5xl">
            {t.headline}
          </h2>
          <p className="max-w-lg text-sm leading-relaxed text-muted sm:text-base">{t.intro}</p>
          <form onSubmit={search} className="flex w-full max-w-lg items-center gap-2">
            <label className="relative flex-1">
              <span className="sr-only">{t.search}</span>
              <Icon name="search" size={19} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t.placeholder}
                className="min-h-12 w-full rounded-xl border border-line bg-paper pr-3 pl-11 text-sm text-ink placeholder:text-muted"
              />
            </label>
            <PrimaryButton type="submit" icon="arrow_forward" className="min-h-12 px-4">
              {t.search}
            </PrimaryButton>
          </form>
        </div>
        <div className={`${panel} flex items-center justify-center p-8 text-muted`}>
          <Branch className="w-36 sm:w-44" />
        </div>
      </section>

      {featured && (
        <section className="grid gap-3">
          <div className="flex items-baseline justify-between gap-3">
            <span className={`${eyebrow} text-muted`}>{t.featured}</span>
            <button
              type="button"
              onClick={() => navigate(`/recetas/${featured.id}`)}
              className="text-sm font-semibold text-accent hover:underline"
            >
              {t.see}
            </button>
          </div>
          <article className={`${panel} grid overflow-hidden md:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)]`}>
            <PhotoCarousel photos={featured.photos} t={t} className="aspect-[1.6] h-full md:aspect-auto" priority />
            <div className="flex flex-col justify-center gap-4 p-6 sm:p-8">
              {featured.category?.name && (
                <span className="inline-flex w-fit rounded-full bg-sage px-3 py-1 text-xs font-semibold">
                  {featured.category.name}
                </span>
              )}
              <h3 className="font-display text-3xl leading-[1.12] font-semibold tracking-[-0.035em] sm:text-4xl">
                {featured.name}
              </h3>
              {featured.description && (
                <p className="line-clamp-3 text-sm leading-relaxed text-muted">{featured.description}</p>
              )}
              <div>
                <PrimaryButton
                  icon="arrow_forward"
                  onClick={() => navigate(`/recetas/${featured.id}`)}
                >
                  {t.see}
                </PrimaryButton>
              </div>
            </div>
          </article>
        </section>
      )}

      <section className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-semibold tracking-[-0.03em]">{t.recipes}</h2>
          {recipes.length > 6 && (
            <button
              type="button"
              onClick={() => navigate('/buscar')}
              className="text-sm font-semibold text-accent hover:underline"
            >
              {t.all} ({recipes.length})
            </button>
          )}
        </div>
        {categories.length > 1 && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={!category}
              onClick={() => setCategory('')}
              className="rounded-full border border-line bg-paper px-3.5 py-1.5 text-xs font-semibold aria-pressed:border-olive aria-pressed:bg-olive aria-pressed:text-on-olive"
            >
              {t.all}
            </button>
            {categories.map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={category === name}
                onClick={() => setCategory(name)}
                className="rounded-full border border-line bg-paper px-3.5 py-1.5 text-xs font-semibold aria-pressed:border-olive aria-pressed:bg-olive aria-pressed:text-on-olive"
              >
                {name}
              </button>
            ))}
          </div>
        )}
        {loading && !recipes.length ? (
          <p className="text-sm text-muted">{t.loading}</p>
        ) : (
          <RecipeGrid
            recipes={visible}
            t={t}
            onSave={(recipe) => void toggleFavorite(recipe)}
            onOpen={(recipe) => navigate(`/recetas/${recipe.id}`)}
            onReset={() => setCategory('')}
          />
        )}
        {loading && recipes.length > 0 && <p className="text-xs text-muted">{t.loading}</p>}
      </section>
    </div>
  );
}
