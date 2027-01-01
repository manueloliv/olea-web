import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { catalogApi } from '@/api/catalog';
import { getApiMessage } from '@/api/errors';
import { recipesApi } from '@/api/recipes';
import {
  BackButton,
  Branch,
  Chip,
  Icon,
  IconButton,
  PhotoCarousel,
  PrimaryButton,
  RichText,
  ServingsPicker,
  Timer,
  eyebrow,
  panel,
  useNotice,
} from '@/components';
import { ShareDialog } from '@/components/ShareDialog';
import { copy } from '@/i18n/copy';
import { useAuthStore } from '@/store/auth';
import { useCatalogStore } from '@/store/catalog';
import { getDifficulty } from '@/store/extras';
import { useThemeStore } from '@/store/theme';
import type { Recipe } from '@/types/recipe';
import { formatAmount, formatTimer, totalTime } from '@/utils/format';

export function RecipeDetailScreen() {
  const { recipeId = '' } = useParams();
  const navigate = useNavigate();
  const t = copy[useThemeStore((state) => state.lang)];
  const user = useAuthStore((state) => state.user);
  const measures = useCatalogStore((state) => state.measures);
  const { notify } = useNotice();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [equivalences, setEquivalences] = useState<Record<number, string> | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    recipesApi
      .findOne(recipeId)
      .then((data) => {
        if (!cancelled) {
          setRecipe(data);
          setEquivalences(null);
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
  }, [recipeId]);

  const canEdit = Boolean(recipe && (recipe.ownerId === user?.id || user?.role === 'admin'));

  const difficulty = useMemo(() => getDifficulty(recipeId), [recipeId]);

  const toggleFavorite = async () => {
    if (!recipe) return;
    const before = recipe;
    setRecipe({ ...recipe, isFavorite: !recipe.isFavorite });
    try {
      setRecipe(await recipesApi.toggleFavorite(recipe.id));
    } catch (err) {
      setRecipe(before);
      notify({ title: t.error, message: getApiMessage(err) });
    }
  };

  const setEnabled = (isEnabled: boolean) => {
    if (!recipe) return;
    notify({
      title: isEnabled ? t.restore : t.disable,
      message: isEnabled ? t.restoreBody : t.disableBody,
      confirmLabel: isEnabled ? t.restore : t.disable,
      onConfirm: async () => {
        try {
          const updated = await recipesApi.setEnabled(recipe.id, isEnabled);
          setRecipe(updated);
        } catch (err) {
          notify({ title: t.error, message: getApiMessage(err) });
        }
      },
    });
  };

  const share = async () => {
    if (!recipe) return;
    try {
      const { shareToken } = recipe.shareToken
        ? { shareToken: recipe.shareToken }
        : await recipesApi.createShareLink(recipe.id);
      setRecipe((current) => (current ? { ...current, shareToken } : current));
      setShareUrl(`${window.location.origin}${import.meta.env.BASE_URL}compartida/${shareToken}`);
    } catch (err) {
      notify({ title: t.error, message: getApiMessage(err) });
    }
  };

  const changeServings = async (servings: number) => {
    if (!recipe || servings === recipe.servings) return;
    try {
      setRecipe(await recipesApi.scale(recipe.id, servings));
    } catch (err) {
      notify({ title: t.error, message: getApiMessage(err) });
    }
  };

  const convertUnits = async () => {
    if (!recipe) return;
    if (equivalences) {
      setEquivalences(null);
      return;
    }
    const targets = new Map<string, string>();
    for (const measure of measures) {
      const abbr = measure.abbreviation.toLowerCase();
      if (measure.unitType === 'weight' && (abbr === 'oz' || abbr === 'g')) {
        targets.set(measure.unitType === 'weight' && abbr === 'oz' ? 'oz' : 'g', measure.id);
      }
      if (measure.unitType === 'volume' && (abbr === 'taza' || abbr === 'ml')) {
        targets.set(abbr === 'taza' ? 'taza' : 'ml', measure.id);
      }
    }
    const result: Record<number, string> = {};
    await Promise.all(
      recipe.ingredients
        .slice()
        .sort((a, b) => a.order - b.order)
        .map(async (item, index) => {
        const type = item.measure?.unitType;
        const currentAbbr = item.measure?.abbreviation.toLowerCase();
        const want = type === 'weight' ? (currentAbbr === 'g' ? 'oz' : 'g') : null;
        const wantVolume = type === 'volume' ? (currentAbbr === 'ml' ? 'taza' : 'ml') : null;
        const targetKey = want ?? wantVolume;
        const targetId = targetKey ? targets.get(targetKey) : undefined;
        if (!targetId || targetId === item.measureId) return;
        try {
          const converted = await catalogApi.convert(item.quantity, item.measureId, targetId);
          const target = measures.find((m) => m.id === converted.measureId);
          result[index] = `${formatAmount(converted.quantity)} ${target?.abbreviation ?? targetKey ?? ''}`;
        } catch {
          return;
        }
      }),
    );
    setEquivalences(result);
  };

  const exportPdf = async () => {
    if (!recipe) return;
    try {
      await recipesApi.exportPdf(recipe.id, recipe.name);
      notify({ title: t.pdf, message: t.pdfReady });
    } catch (err) {
      notify({ title: t.error, message: getApiMessage(err) });
    }
  };

  if (loading) return <p className="text-sm text-muted">{t.loading}</p>;
  if (error || !recipe) {
    return (
      <div className={`${panel} grid justify-items-center gap-3 p-8 text-center`}>
        <Branch className="w-20 text-muted" />
        <p className="text-sm text-accent">{error ?? t.error}</p>
        <BackButton text={t.back} onClick={() => navigate('/')} />
      </div>
    );
  }

  return (
    <article className="mx-auto grid max-w-4xl gap-6">
      {shareUrl && (
        <ShareDialog
          title={t.share}
          message={t.shareBody}
          url={shareUrl}
          recipeName={recipe.name}
          shareText={t.shareText}
          labels={{
            close: t.close,
            copy: t.copy,
            copied: t.shareCopied,
            whatsapp: t.shareWhatsapp,
            gmail: t.shareGmail,
            other: t.shareOther,
          }}
          onClose={() => setShareUrl(null)}
        />
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <BackButton text={t.back} onClick={() => navigate('/')} />
        <div className="flex flex-wrap items-center gap-2">
          <IconButton
            icon="favorite"
            tone="favorite"
            shape="circle"
            text={t.favorites}
            filled={recipe.isFavorite}
            aria-pressed={recipe.isFavorite}
            onClick={() => void toggleFavorite()}
          />
          {canEdit && (
            <>
              <IconButton icon="edit" text={t.edit} onClick={() => navigate(`/recetas/${recipe.id}/editar`)} />
              <IconButton
                icon={recipe.isEnabled ? 'delete' : 'settings_backup_restore'}
                text={recipe.isEnabled ? t.disable : t.restore}
                onClick={() => setEnabled(!recipe.isEnabled)}
              />
            </>
          )}
        </div>
      </div>

      {!recipe.isEnabled && (
        <p className="rounded-xl border border-accent/40 bg-rose px-4 py-2 text-sm font-semibold text-accent">
          {t.disabled}
        </p>
      )}

      <PhotoCarousel photos={recipe.photos} t={t} className="aspect-[1.7] rounded-[22px]" priority />

      <header className="grid gap-3">
        {recipe.category?.name && <Chip>{recipe.category.name}</Chip>}
        <h1 className="font-display text-4xl leading-[1.08] font-semibold tracking-[-0.04em] sm:text-5xl">
          {recipe.name}
        </h1>
        {recipe.description && <p className="max-w-2xl text-base leading-relaxed text-muted">{recipe.description}</p>}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
          {recipe.prepTimeMinutes != null && (
            <span className="inline-flex items-center gap-1.5">
              <Icon name="schedule" size={17} />
              {t.prepTime.replace(' (min)', '')}: {recipe.prepTimeMinutes} min
            </span>
          )}
          {recipe.cookTimeMinutes != null && (
            <span className="inline-flex items-center gap-1.5">
              <Icon name="local_cafe" size={17} />
              {t.cookTime.replace(' (min)', '')}: {recipe.cookTimeMinutes} min
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
            <Icon name="timer" size={17} />
            {t.totalTime}: {totalTime(recipe)} min
          </span>
          {difficulty && <Chip tone="beige">{t[difficulty]}</Chip>}
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <PrimaryButton icon="skillet" onClick={() => navigate(`/recetas/${recipe.id}/cocinar`)}>
          {t.cook}
        </PrimaryButton>
        {canEdit && (
          <PrimaryButton variant="outline" icon="share" onClick={() => void share()}>
            {t.share}
          </PrimaryButton>
        )}
        <PrimaryButton variant="outline" icon="picture_as_pdf" onClick={() => void exportPdf()}>
          {t.pdf}
        </PrimaryButton>
      </div>

      <section className={`${panel} grid gap-4 p-5 sm:p-6`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <ServingsPicker servings={recipe.servings} onChange={(value) => void changeServings(value)} t={t} />
          <button type="button" onClick={() => void convertUnits()} className="text-sm font-semibold text-accent hover:underline">
            <Icon name="swap_horiz" size={17} className="mr-1 inline" />
            {equivalences ? t.metric : t.convert}
          </button>
        </div>
        <h2 className="font-display text-2xl font-semibold">{t.ingredients}</h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {recipe.ingredients
            .slice()
            .sort((a, b) => a.order - b.order)
            .map((item, index) => (
              <li
                key={item.id}
                className="flex items-baseline gap-2 rounded-xl border border-soft-line bg-cream px-3 py-2 text-sm"
              >
                <span className="font-semibold tabular-nums">
                  {formatAmount(item.quantity)} {item.measure?.abbreviation ?? ''}
                </span>
                <span className="min-w-0 flex-1">
                  {item.ingredient?.name ?? item.freeTextName}
                  {equivalences?.[index] && (
                    <span className="ml-2 text-xs text-muted">≈ {equivalences[index]}</span>
                  )}
                </span>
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
              {step.referencedIngredients && step.referencedIngredients.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {step.referencedIngredients.map((item) => (
                    <Chip key={item.id} tone="beige">
                      {item.ingredient?.name ?? item.freeTextName}
                    </Chip>
                  ))}
                </div>
              )}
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
        <section className={`${panel} grid gap-3 p-5`}>
          <h2 className="font-display text-2xl font-semibold">
            <Icon name="play_circle" size={22} className="mr-2 inline" />
            {t.video}
          </h2>
          <a
            href={recipe.videoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="break-all text-sm font-medium text-accent hover:underline"
          >
            {recipe.videoUrl}
          </a>
        </section>
      )}
    </article>
  );
}

export function CookModeScreen() {
  const { recipeId = '' } = useParams();
  const navigate = useNavigate();
  const t = copy[useThemeStore((state) => state.lang)];
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [alert, setAlert] = useState(false);

  useEffect(() => {
    recipesApi
      .findOne(recipeId)
      .then(setRecipe)
      .catch((err) => setError(getApiMessage(err)));
  }, [recipeId]);

  if (error || !recipe) return <p className="text-sm text-accent">{error ?? t.loading}</p>;
  const steps = recipe.steps.slice().sort((a, b) => a.order - b.order);
  const step = steps[stepIndex];

  return (
    <div className="mx-auto grid max-w-2xl gap-5">
      <div className="flex items-center justify-between gap-3">
        <BackButton text={t.back} onClick={() => navigate(`/recetas/${recipe.id}`)} />
        <span className="text-sm font-semibold text-muted">
          {stepIndex + 1} / {steps.length}
        </span>
      </div>
      <h1 className="font-display text-3xl font-semibold">{recipe.name}</h1>
      {step ? (
        <section className={`${panel} grid gap-5 p-6`}>
          <p className={`${eyebrow} text-accent`}>
            {t.step} {stepIndex + 1}
          </p>
          <p className="text-lg leading-relaxed">
            <RichText text={step.content} />
          </p>
          {step.referencedIngredients && step.referencedIngredients.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {step.referencedIngredients.map((item) => (
                <Chip key={item.id} tone="beige">
                  {item.ingredient?.name ?? item.freeTextName}
                </Chip>
              ))}
            </div>
          )}
          {step.timerSeconds ? (
            <Timer
              key={step.id}
              initial={step.timerSeconds}
              t={t}
              onDone={() => {
                setAlert(true);
                notifyDone();
              }}
            />
          ) : (
            <Timer key={step.id} initial={0} t={t} onDone={notifyDone} />
          )}
          <div className="flex justify-between gap-2">
            <PrimaryButton
              variant="outline"
              icon="arrow_back"
              disabled={stepIndex === 0}
              onClick={() => {
                setStepIndex((current) => Math.max(0, current - 1));
                setAlert(false);
              }}
            >
              {t.previous}
            </PrimaryButton>
            <PrimaryButton
              icon={stepIndex === steps.length - 1 ? 'check' : 'arrow_forward'}
              onClick={() => {
                if (stepIndex === steps.length - 1) navigate(`/recetas/${recipe.id}`);
                else {
                  setStepIndex((current) => current + 1);
                  setAlert(false);
                }
              }}
            >
              {stepIndex === steps.length - 1 ? t.finish : t.next}
            </PrimaryButton>
          </div>
          {alert && <p role="alert" className="text-sm font-semibold text-accent">{t.done}</p>}
        </section>
      ) : (
        <p className="text-sm text-muted">{t.error}</p>
      )}
    </div>
  );

  function notifyDone() {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('OLEA', { body: t.done });
    }
    setAlert(true);
  }
}
