import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getApiMessage } from '@/api/errors';
import { recipesApi } from '@/api/recipes';
import { Branch, Chip, Icon, PhotoCarousel, RichText, eyebrow, panel } from '@/components';
import { copy } from '@/i18n/copy';
import { useThemeStore } from '@/store/theme';
import type { PublicRecipe } from '@/types/recipe';
import { formatAmount, formatTimer, totalTime } from '@/utils/format';

export function SharedRecipeScreen() {
  const { token = '' } = useParams();
  const t = copy[useThemeStore((state) => state.lang)];
  const [recipe, setRecipe] = useState<PublicRecipe | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    recipesApi
      .findPublic(token)
      .then((data) => {
        setRecipe(data);
        setError(null);
      })
      .catch((err) => setError(getApiMessage(err)));
  }, [token]);

  return (
    <div className="min-h-dvh px-4 py-8">
      <header className="mx-auto mb-6 flex max-w-3xl items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2.5 no-underline">
          <span className="grid size-11 place-items-center rounded-2xl bg-olive text-on-olive">
            <Branch className="w-7" />
          </span>
          <strong className="font-display text-2xl font-semibold tracking-[-0.04em]">OLEA</strong>
        </Link>
        <span className="text-xs font-semibold tracking-[0.15em] text-muted uppercase">
          {t.share}
        </span>
      </header>

      {error ? (
        <div className={`${panel} mx-auto max-w-3xl p-8 text-center text-sm text-accent`}>{error}</div>
      ) : !recipe ? (
        <p className="text-center text-sm text-muted">{t.loading}</p>
      ) : (
        <article className="mx-auto grid max-w-3xl gap-6">
          <PhotoCarousel photos={recipe.photos} t={t} className="aspect-[1.7] rounded-[22px]" priority />
          <header className="grid gap-3">
            {recipe.category?.name && <Chip>{recipe.category.name}</Chip>}
            <h1 className="font-display text-4xl leading-[1.08] font-semibold tracking-[-0.04em] sm:text-5xl">
              {recipe.name}
            </h1>
            {recipe.description && <p className="text-base leading-relaxed text-muted">{recipe.description}</p>}
            <p className="inline-flex items-center gap-1.5 text-sm text-muted">
              <Icon name="timer" size={17} />
              {t.totalTime}: {totalTime(recipe)} min · {t.servings}: {recipe.servings}
            </p>
          </header>
          <section className={`${panel} grid gap-4 p-5 sm:p-6`}>
            <h2 className="font-display text-2xl font-semibold">{t.ingredients}</h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {recipe.ingredients
                .slice()
                .sort((a, b) => a.order - b.order)
                .map((item) => (
                  <li key={item.id} className="flex items-baseline gap-2 rounded-xl bg-cream px-3 py-2 text-sm">
                    <span className="font-semibold tabular-nums">
                      {formatAmount(item.quantity)} {item.measure?.abbreviation ?? ''}
                    </span>
                    <span className="min-w-0 flex-1">{item.ingredient?.name ?? item.freeTextName}</span>
                    {item.allergens.map((allergen) => (
                      <span key={allergen.id} title={allergen.name}>
                        {allergen.emoji}
                      </span>
                    ))}
                  </li>
                ))}
            </ul>
          </section>
          <section className="grid gap-4">
            <h2 className="font-display text-2xl font-semibold">{t.steps}</h2>
            {recipe.steps
              .slice()
              .sort((a, b) => a.order - b.order)
              .map((step, index) => (
                <div key={step.id} className={`${panel} p-5`}>
                  <p className={`${eyebrow} text-accent`}>
                    {t.step} {index + 1}
                  </p>
                  <p className="mt-2 leading-relaxed">
                    <RichText text={step.content} />
                  </p>
                  {step.timerSeconds ? (
                    <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-muted">
                      <Icon name="timer" size={16} />
                      {formatTimer(step.timerSeconds)}
                    </p>
                  ) : null}
                </div>
              ))}
          </section>
          {recipe.videoUrl && (
            <a
              href={recipe.videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-medium text-accent hover:underline"
            >
              <Icon name="play_circle" size={18} className="mr-1 inline" />
              {t.video}
            </a>
          )}
        </article>
      )}
    </div>
  );
}
