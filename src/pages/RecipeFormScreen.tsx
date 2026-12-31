import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getApiMessage } from '@/api/errors';
import { recipesApi } from '@/api/recipes';
import {
  BackButton,
  DurationPicker,
  Icon,
  IconButton,
  PrimaryButton,
  SelectField,
  TextareaField,
  TextField,
  panel,
  useNotice,
} from '@/components';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { copy } from '@/i18n/copy';
import { useCatalogStore } from '@/store/catalog';
import { getDifficulty, getFeatured, setDifficulty as saveDifficulty, setFeatured } from '@/store/extras';
import { useThemeStore } from '@/store/theme';
import type {
  CreateRecipePayload,
  Difficulty,
  PreparationStepInput,
  Recipe,
  RecipeIngredientInput,
  RecipePhotoInput,
} from '@/types/recipe';
import { photoDataUrl, fileToPhotoInput, MAX_PHOTOS } from '@/utils/photo';
import { timerMinutes, timerSecondsPart } from '@/utils/format';
import { wrapSelection } from '@/utils/richText';
import { recipeSchema } from '@/validation/recipe';
import { validateForm } from '@/validation/errors';

interface PhotoRow extends RecipePhotoInput {
  key: string;
}

interface IngredientRow extends RecipeIngredientInput {
  key: string;
  allergenIds: string[];
}

interface StepRow {
  key: string;
  content: string;
  minutes: number;
  seconds: number;
  referencedIngredientIndexes: number[];
}

const key = () => Math.random().toString(36).slice(2);

export function RecipeFormScreen() {
  const { recipeId } = useParams();
  const editing = Boolean(recipeId);
  const navigate = useNavigate();
  const lang = useThemeStore((state) => state.lang);
  const t = copy[lang];
  const { notify } = useNotice();
  const catalog = useCatalogStore();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [prepTime, setPrepTime] = useState('');
  const [cookTime, setCookTime] = useState('');
  const [servings, setServings] = useState('4');
  const [videoUrl, setVideoUrl] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [featured, setFeaturedLocal] = useState(false);
  const [photos, setPhotos] = useState<PhotoRow[]>([]);
  const [ingredients, setIngredients] = useState<IngredientRow[]>([
    { key: key(), quantity: 1, measureId: '', allergenIds: [], freeTextName: '' },
  ]);
  const [steps, setSteps] = useState<StepRow[]>([
    { key: key(), content: '', minutes: 0, seconds: 0, referencedIngredientIndexes: [] },
  ]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(editing);
  const [busy, setBusy] = useState(false);
  const [listeningRowKey, setListeningRowKey] = useState<string | null>(null);
  const stepRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});
  const listeningRowRef = useRef<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void catalog.load();
  }, []);

  useEffect(() => {
    if (!recipeId) return;
    let cancelled = false;
    recipesApi
      .findOne(recipeId)
      .then((recipe: Recipe) => {
        if (cancelled) return;
        const orderedIngredients = recipe.ingredients.slice().sort((a, b) => a.order - b.order);
        const orderedSteps = recipe.steps.slice().sort((a, b) => a.order - b.order);
        setName(recipe.name);
        setDescription(recipe.description ?? '');
        setCategoryId(recipe.categoryId);
        setPrepTime(recipe.prepTimeMinutes != null ? String(recipe.prepTimeMinutes) : '');
        setCookTime(recipe.cookTimeMinutes != null ? String(recipe.cookTimeMinutes) : '');
        setServings(String(recipe.servings));
        setVideoUrl(recipe.videoUrl ?? '');
        setDifficulty(getDifficulty(recipe.id) ?? 'medium');
        setFeaturedLocal(getFeatured() === recipe.id);
        setPhotos(
          recipe.photos
            .slice()
            .sort((a, b) => a.order - b.order)
            .map((photo) => ({ ...photo, key: photo.id })),
        );
        setIngredients(
          orderedIngredients.map((item) => ({
            key: item.id,
            ingredientId: item.ingredientId ?? undefined,
            freeTextName: item.freeTextName ?? undefined,
            quantity: Number(item.quantity),
            measureId: item.measureId,
            allergenIds: item.allergens.map((allergen) => allergen.id),
            order: item.order,
          })),
        );
        setSteps(
          orderedSteps.map((step) => ({
            key: step.id,
            content: step.content,
            minutes: timerMinutes(step.timerSeconds ?? 0),
            seconds: timerSecondsPart(step.timerSeconds ?? 0),
            referencedIngredientIndexes: (step.referencedIngredients ?? [])
              .map((ref) => orderedIngredients.findIndex((item) => item.id === ref.id))
              .filter((index) => index >= 0),
            order: step.order,
          })),
        );
        setLoading(false);
      })
      .catch((err) => {
        if (!cancelled) {
          setLoading(false);
          notify({ title: t.error, message: getApiMessage(err) });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [recipeId]);

  useEffect(() => {
    if (!ingredients[0]?.measureId && catalog.measures[0]) {
      const first = catalog.measures[0].id;
      setIngredients((current) => current.map((item) => ({ ...item, measureId: item.measureId || first })));
    }
  }, [catalog.measures, ingredients]);

  const addPhotos = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (!files.length) return;
    if (photos.length + files.length > MAX_PHOTOS) {
      notify({ title: t.photos, message: t.maxPhotos });
      return;
    }
    try {
      const converted = await Promise.all(
        files.map((file, index) => fileToPhotoInput(file, photos.length + index)),
      );
      setPhotos((current) => [
        ...current,
        ...converted.map((photo) => ({ ...photo, key: key() })),
      ]);
    } catch (err) {
      notify({ title: t.photos, message: err instanceof Error ? err.message : String(err) });
    }
  };

  const move = <T,>(list: T[], from: number, to: number): T[] => {
    if (to < 0 || to >= list.length) return list;
    const copyList = [...list];
    const [item] = copyList.splice(from, 1);
    copyList.splice(to, 0, item);
    return copyList;
  };

  const toggleAllergen = (rowKey: string, allergenId: string) => {
    setIngredients((current) =>
      current.map((item) =>
        item.key === rowKey
          ? {
              ...item,
              allergenIds: item.allergenIds.includes(allergenId)
                ? item.allergenIds.filter((id) => id !== allergenId)
                : [...item.allergenIds, allergenId],
            }
          : item,
      ),
    );
  };

  const formatSelection = (rowKey: string, marker: string) => {
    const element = stepRefs.current[rowKey];
    if (!element) return;
    const { text, selectionStart, selectionEnd } = wrapSelection(
      element.value,
      element.selectionStart,
      element.selectionEnd,
      marker,
    );
    setSteps((current) => current.map((row) => (row.key === rowKey ? { ...row, content: text } : row)));
    requestAnimationFrame(() => {
      element.focus();
      element.setSelectionRange(selectionStart, selectionEnd);
    });
  };

  const appendTranscript = (rowKey: string, transcript: string) => {
    const element = stepRefs.current[rowKey];
    const active = element !== null && document.activeElement === element;
    setSteps((current) =>
      current.map((row) => {
        if (row.key !== rowKey) return row;
        const start = active && element ? Math.min(element.selectionStart, row.content.length) : row.content.length;
        const end = active && element ? Math.min(element.selectionEnd, row.content.length) : row.content.length;
        const prefix = start > 0 && !/\s$/.test(row.content.slice(0, start)) ? ' ' : '';
        const insertion = `${prefix}${transcript}`;
        const content = `${row.content.slice(0, start)}${insertion}${row.content.slice(end)}`.slice(0, 4000);
        requestAnimationFrame(() => {
          element?.focus();
          const caret = Math.min(start + insertion.length, content.length);
          element?.setSelectionRange(caret, caret);
        });
        return { ...row, content };
      }),
    );
  };

  const speech = useSpeechRecognition({
    lang: lang === 'pt' ? 'pt-BR' : 'es-ES',
    onText: (text) => {
      if (listeningRowRef.current) appendTranscript(listeningRowRef.current, text);
    },
    onError: () => notify({ title: t.dictate, message: t.dictateError }),
  });

  const toggleDictation = (rowKey: string) => {
    if (speech.listening && listeningRowKey === rowKey) {
      listeningRowRef.current = null;
      setListeningRowKey(null);
      speech.stop();
      return;
    }
    if (speech.listening) speech.stop();
    listeningRowRef.current = rowKey;
    setListeningRowKey(rowKey);
    stepRefs.current[rowKey]?.focus();
    speech.start();
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const payload: CreateRecipePayload = {
      name: name.trim(),
      description: description.trim() || undefined,
      categoryId,
      prepTimeMinutes: prepTime ? Number(prepTime) : undefined,
      cookTimeMinutes: cookTime ? Number(cookTime) : undefined,
      servings: Number(servings) || 4,
      videoUrl: videoUrl.trim() || undefined,
      photos: photos.map((photo) => ({
        base64Data: photo.base64Data,
        extension: photo.extension,
        sizeBytes: photo.sizeBytes,
        order: photo.order ?? 0,
      })),
      ingredients: ingredients.map((row, order) => ({
        ingredientId: row.ingredientId || undefined,
        freeTextName: row.freeTextName?.trim() || undefined,
        quantity: Number(row.quantity),
        measureId: row.measureId,
        allergenIds: row.allergenIds,
        order,
      })),
      steps: steps.map((row, order): PreparationStepInput => ({
        content: row.content.trim(),
        timerSeconds: row.minutes * 60 + row.seconds || undefined,
        order,
        referencedIngredientIndexes: row.referencedIngredientIndexes,
      })),
    };
    const validationErrors = await validateForm(recipeSchema, payload);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length) {
      notify({ title: t.required, message: Object.values(validationErrors)[0] });
      return;
    }
    setBusy(true);
    try {
      const saved = editing && recipeId
        ? await recipesApi.update(recipeId, payload)
        : await recipesApi.create(payload);
      saveDifficulty(saved.id, difficulty);
      if (featured) setFeatured(saved.id);
      notify({
        title: t.saved,
        onConfirm: () => navigate(`/recetas/${saved.id}`, { replace: true }),
        confirmLabel: t.see,
      });
    } catch (err) {
      notify({ title: t.error, message: getApiMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <p className="text-sm text-muted">{t.loading}</p>;

  return (
    <form noValidate onSubmit={submit} className="mx-auto grid max-w-4xl gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <BackButton text={t.back} onClick={() => navigate(-1)} />
        <PrimaryButton type="submit" disabled={busy} icon="save">
          {busy ? t.loading : t.save}
        </PrimaryButton>
      </div>

      <section className={`${panel} grid gap-4 p-5 sm:p-6`}>
        <h2 className="font-display text-2xl font-semibold">{t.details}</h2>
        <TextField label={t.name} value={name} error={errors.name} onChange={(e) => setName(e.target.value)} />
        <TextareaField
          label={t.description}
          rows={3}
          value={description}
          error={errors.description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SelectField
            label={t.category}
            value={categoryId}
            error={errors.categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            <option value="">{t.none}</option>
            {catalog.categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </SelectField>
          <TextField
            label={t.prepTime}
            type="number"
            min={0}
            max={1440}
            value={prepTime}
            onChange={(e) => setPrepTime(e.target.value)}
          />
          <TextField
            label={t.cookTime}
            type="number"
            min={0}
            max={1440}
            value={cookTime}
            onChange={(e) => setCookTime(e.target.value)}
          />
          <TextField
            label={t.servings}
            type="number"
            min={1}
            max={100}
            value={servings}
            onChange={(e) => setServings(e.target.value)}
          />
        </div>
        <TextField
          label={t.linkVideo}
          type="url"
          value={videoUrl}
          error={errors.videoUrl}
          onChange={(e) => setVideoUrl(e.target.value)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label={t.difficulty}
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as Difficulty)}
          >
            <option value="easy">{t.easy}</option>
            <option value="medium">{t.medium}</option>
            <option value="advanced">{t.advanced}</option>
          </SelectField>
          <label className="flex cursor-pointer items-end gap-3 pb-3 text-sm font-semibold">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeaturedLocal(e.target.checked)}
              className="size-5 accent-[#a34834]"
            />
            {t.featuredAction}
          </label>
        </div>
      </section>

      <section className={`${panel} grid gap-4 p-5 sm:p-6`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-2xl font-semibold">{t.photos}</h2>
          <span className="text-xs text-muted">
            {photos.length}/{MAX_PHOTOS}
          </span>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          hidden
          onChange={(e) => void addPhotos(e)}
        />
        <div className="flex flex-wrap gap-3">
          {photos.map((photo, index) => (
            <div key={photo.key} className="relative h-28 w-36 overflow-hidden rounded-xl border border-soft-line">
              <img
                src={photoDataUrl(photo.base64Data, photo.extension)}
                alt={`${t.photos} ${index + 1}`}
                className="size-full object-cover"
              />
              <button
                type="button"
                aria-label={`${t.remove} ${index + 1}`}
                onClick={() =>
                  setPhotos((current) => current.filter((item) => item.key !== photo.key))
                }
                className="absolute top-1 right-1 grid size-8 place-items-center rounded-full bg-clay text-on-clay"
              >
                <Icon name="close" size={16} />
              </button>
            </div>
          ))}
          {photos.length < MAX_PHOTOS && (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="grid h-28 w-36 cursor-pointer place-items-center gap-1 rounded-xl border border-dashed border-line text-sm font-semibold text-muted hover:bg-sage"
            >
              <Icon name="upload" />
              {t.addPhoto}
            </button>
          )}
        </div>
      </section>

      <section className={`${panel} grid gap-4 p-5 sm:p-6`}>
        <h2 className="font-display text-2xl font-semibold">{t.ingredients}</h2>
        <div className="grid gap-4">
          {ingredients.map((row, index) => (
            <div key={row.key} className="grid gap-3 rounded-2xl border border-soft-line bg-cream p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold tracking-wide text-muted uppercase">
                  {t.ingredient} {index + 1}
                </span>
                <div className="flex gap-1">
                  <IconButton
                    icon="arrow_upward"
                    tone="quiet"
                    text={`${t.previous} ${index + 1}`}
                    disabled={index === 0}
                    onClick={() => setIngredients((current) => move(current, index, index - 1))}
                  />
                  <IconButton
                    icon="arrow_downward"
                    tone="quiet"
                    text={`${t.next} ${index + 1}`}
                    disabled={index === ingredients.length - 1}
                    onClick={() => setIngredients((current) => move(current, index, index + 1))}
                  />
                  <IconButton
                    icon="delete"
                    tone="quiet"
                    text={`${t.remove} ${index + 1}`}
                    disabled={ingredients.length === 1}
                    onClick={() => setIngredients((current) => current.filter((item) => item.key !== row.key))}
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <SelectField
                  label={t.ingredient}
                  value={row.ingredientId ?? ''}
                  onChange={(e) =>
                    setIngredients((current) =>
                      current.map((item) =>
                        item.key === row.key
                          ? { ...item, ingredientId: e.target.value || undefined, freeTextName: undefined }
                          : item,
                      ),
                    )
                  }
                >
                  <option value="">{t.freeText}</option>
                  {catalog.ingredients.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </SelectField>
                {!row.ingredientId && (
                  <TextField
                    label={t.name}
                    value={row.freeTextName ?? ''}
                    onChange={(e) =>
                      setIngredients((current) =>
                        current.map((item) =>
                          item.key === row.key ? { ...item, freeTextName: e.target.value } : item,
                        ),
                      )
                    }
                  />
                )}
                <TextField
                  label={t.quantity}
                  type="number"
                  step="any"
                  min={0.001}
                  value={Number.isFinite(row.quantity) ? row.quantity : ''}
                  onChange={(e) =>
                    setIngredients((current) =>
                      current.map((item) =>
                        item.key === row.key
                          ? { ...item, quantity: e.target.valueAsNumber }
                          : item,
                      ),
                    )
                  }
                />
                <SelectField
                  label={t.measure}
                  value={row.measureId}
                  onChange={(e) =>
                    setIngredients((current) =>
                      current.map((item) =>
                        item.key === row.key ? { ...item, measureId: e.target.value } : item,
                      ),
                    )
                  }
                >
                  <option value="">{t.none}</option>
                  {catalog.measures.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} ({item.abbreviation})
                    </option>
                  ))}
                </SelectField>
              </div>
              {catalog.allergens.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {catalog.allergens.map((allergen) => {
                    const checked = row.allergenIds.includes(allergen.id);
                    return (
                      <button
                        key={allergen.id}
                        type="button"
                        aria-pressed={checked}
                        onClick={() => toggleAllergen(row.key, allergen.id)}
                        className="rounded-full border border-line bg-paper px-3 py-1 text-xs font-semibold aria-pressed:border-accent aria-pressed:bg-rose"
                      >
                        {allergen.emoji} {allergen.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="flex justify-center">
          <PrimaryButton
            variant="outline"
            icon="add"
            onClick={() =>
              setIngredients((current) => [
                ...current,
                {
                  key: key(),
                  quantity: 1,
                  measureId: catalog.measures[0]?.id ?? '',
                  allergenIds: [],
                  freeTextName: '',
                },
              ])
            }
          >
            {t.add}
          </PrimaryButton>
        </div>
      </section>

      <section className={`${panel} grid gap-4 p-5 sm:p-6`}>
        <h2 className="font-display text-2xl font-semibold">{t.steps}</h2>
        <div className="grid gap-4">
          {steps.map((row, index) => (
            <div key={row.key} className="grid gap-3 rounded-2xl border border-soft-line bg-cream p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold tracking-wide text-muted uppercase">
                  {t.step} {index + 1}
                </span>
                <div className="flex gap-1">
                  <IconButton
                    icon="arrow_upward"
                    tone="quiet"
                    text={`${t.previous} ${index + 1}`}
                    disabled={index === 0}
                    onClick={() => setSteps((current) => move(current, index, index - 1))}
                  />
                  <IconButton
                    icon="arrow_downward"
                    tone="quiet"
                    text={`${t.next} ${index + 1}`}
                    disabled={index === steps.length - 1}
                    onClick={() => setSteps((current) => move(current, index, index + 1))}
                  />
                  <IconButton
                    icon="delete"
                    tone="quiet"
                    text={`${t.remove} ${index + 1}`}
                    disabled={steps.length === 1}
                    onClick={() => setSteps((current) => current.filter((item) => item.key !== row.key))}
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-1">
                <button type="button" onClick={() => formatSelection(row.key, '**')} className="rounded-lg border border-line bg-paper px-2.5 py-1 text-xs font-semibold">
                  <Icon name="format_bold" size={16} className="inline" /> {t.bold}
                </button>
                <button type="button" onClick={() => formatSelection(row.key, '*')} className="rounded-lg border border-line bg-paper px-2.5 py-1 text-xs font-semibold">
                  <Icon name="format_italic" size={16} className="inline" /> {t.italic}
                </button>
                <button type="button" onClick={() => formatSelection(row.key, '~~')} className="rounded-lg border border-line bg-paper px-2.5 py-1 text-xs font-semibold">
                  <Icon name="format_strikethrough" size={16} className="inline" /> {t.strikethrough}
                </button>
                <button
                  type="button"
                  onClick={() => toggleDictation(row.key)}
                  disabled={!speech.supported}
                  aria-pressed={speech.listening && listeningRowKey === row.key}
                  title={speech.supported ? t.dictate : t.dictateUnsupported}
                  className="rounded-lg border border-line bg-paper px-2.5 py-1 text-xs font-semibold aria-pressed:border-olive aria-pressed:bg-olive aria-pressed:text-on-olive disabled:opacity-55"
                >
                  <Icon
                    name={speech.listening && listeningRowKey === row.key ? 'mic_off' : 'mic'}
                    size={16}
                    className="inline"
                  />{' '}
                  {speech.listening && listeningRowKey === row.key ? t.dictating : t.dictate}
                </button>
                {!speech.supported && (
                  <span className="self-center text-xs text-muted">{t.dictateUnsupported}</span>
                )}
              </div>
              <TextareaField
                rows={4}
                value={row.content}
                onChange={(e) =>
                  setSteps((current) =>
                    current.map((item) => (item.key === row.key ? { ...item, content: e.target.value } : item)),
                  )
                }
                ref={(element) => {
                  stepRefs.current[row.key] = element;
                }}
              />
              <DurationPicker
                minutes={row.minutes}
                seconds={row.seconds}
                t={t}
                onChange={(minutes, seconds) =>
                  setSteps((current) =>
                    current.map((item) => (item.key === row.key ? { ...item, minutes, seconds } : item)),
                  )
                }
              />
              {ingredients.length > 0 && (
                <div className="grid gap-2">
                  <span className="text-xs font-semibold text-muted">{t.referencedIngredients}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {ingredients.map((item, itemIndex) => {
                      const checked = row.referencedIngredientIndexes.includes(itemIndex);
                      return (
                        <button
                          key={item.key}
                          type="button"
                          aria-pressed={checked}
                          onClick={() =>
                            setSteps((current) =>
                              current.map((step) =>
                                step.key === row.key
                                  ? {
                                      ...step,
                                      referencedIngredientIndexes: checked
                                        ? step.referencedIngredientIndexes.filter((i) => i !== itemIndex)
                                        : [...step.referencedIngredientIndexes, itemIndex],
                                    }
                                  : step,
                              ),
                            )
                          }
                          className="rounded-full border border-line bg-paper px-2.5 py-1 text-xs font-medium aria-pressed:border-olive aria-pressed:bg-olive aria-pressed:text-on-olive"
                        >
                          {catalog.ingredients.find((candidate) => candidate.id === item.ingredientId)?.name ??
                            item.freeTextName ??
                            `${t.ingredient} ${itemIndex + 1}`}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="flex justify-center">
          <PrimaryButton
            variant="outline"
            icon="add"
            onClick={() =>
              setSteps((current) => [
                ...current,
                {
                  key: key(),
                  content: '',
                  minutes: 0,
                  seconds: 0,
                  referencedIngredientIndexes: [],
                },
              ])
            }
          >
            {t.add}
          </PrimaryButton>
        </div>
      </section>

      <div className="flex justify-end gap-2">
        <PrimaryButton variant="outline" onClick={() => navigate(-1)}>
          {t.cancel}
        </PrimaryButton>
        <PrimaryButton type="submit" disabled={busy} icon="save">
          {busy ? t.loading : t.save}
        </PrimaryButton>
      </div>
    </form>
  );
}
