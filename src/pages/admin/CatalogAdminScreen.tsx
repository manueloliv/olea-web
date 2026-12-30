import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { catalogApi } from '@/api/catalog';
import { getApiMessage } from '@/api/errors';
import {
  BackButton,
  IconButton,
  PrimaryButton,
  ScreenHeader,
  SelectField,
  TextField,
  panel,
  useNotice,
} from '@/components';
import { copy } from '@/i18n/copy';
import { useCatalogStore } from '@/store/catalog';
import { useThemeStore } from '@/store/theme';
import type { CatalogKind, UnitType } from '@/types/catalog';
import { UNIT_TYPES } from '@/types/catalog';
import {
  allergenSchema,
  categorySchema,
  ingredientSchema,
  measureSchema,
} from '@/validation/catalog';
import { validateForm } from '@/validation/errors';

const schemas = {
  categories: categorySchema,
  ingredients: ingredientSchema,
  measures: measureSchema,
  allergens: allergenSchema,
} as const;

type AnyItem = {
  id: string;
  name: string;
  isEnabled: boolean;
  description?: string | null;
  abbreviation?: string;
  unitType?: UnitType;
  baseFactor?: number;
  emoji?: string;
};

export function CatalogAdminScreen({ kind }: { kind: CatalogKind }) {
  const t = copy[useThemeStore((state) => state.lang)];
  const navigate = useNavigate();
  const { notify } = useNotice();
  const store = useCatalogStore();
  const items = store[kind] as AnyItem[];
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [abbreviation, setAbbreviation] = useState('');
  const [unitType, setUnitType] = useState<UnitType>('weight');
  const [baseFactor, setBaseFactor] = useState('1');
  const [emoji, setEmoji] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const title =
    kind === 'categories'
      ? t.categories
      : kind === 'ingredients'
        ? t.ingredients
        : kind === 'measures'
          ? t.measures
          : `${t.allergen}s`;

  useEffect(() => {
    setLoading(true);
    useCatalogStore
      .getState()
      .load(true)
      .catch((err) => notify({ title: t.error, message: getApiMessage(err) }))
      .finally(() => setLoading(false));
  }, [kind, notify, t.error]);

  const reset = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setAbbreviation('');
    setUnitType('weight');
    setBaseFactor('1');
    setEmoji('');
    setErrors({});
  };

  const startEdit = (item: AnyItem) => {
    setEditingId(item.id);
    setName(item.name);
    setDescription(item.description ?? '');
    setAbbreviation(item.abbreviation ?? '');
    setUnitType(item.unitType ?? 'weight');
    setBaseFactor(item.baseFactor != null ? String(item.baseFactor) : '1');
    setEmoji(item.emoji ?? '');
    setErrors({});
  };

  const buildPayload = () => {
    if (kind === 'categories') return { name: name.trim(), description: description.trim() || undefined };
    if (kind === 'ingredients') return { name: name.trim() };
    if (kind === 'allergens') return { name: name.trim(), emoji: emoji.trim() };
    return {
      name: name.trim(),
      abbreviation: abbreviation.trim(),
      description: description.trim() || undefined,
      unitType,
      baseFactor: Number(baseFactor),
    };
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const payload = buildPayload();
    const validationErrors = await validateForm(schemas[kind], payload as never);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length) return;
    setBusy(true);
    try {
      if (editingId) await catalogApi.update(kind, editingId, payload as never);
      else await catalogApi.create(kind, payload as never);
      await store.load(true);
      reset();
    } catch (err) {
      notify({ title: t.error, message: getApiMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (item: AnyItem) => {
    try {
      await catalogApi.setEnabled(kind, item.id, !item.isEnabled);
      await store.load(true);
    } catch (err) {
      notify({ title: t.error, message: getApiMessage(err) });
    }
  };

  return (
    <div className="grid gap-5">
      <ScreenHeader
        title={title}
        action={<BackButton text={t.back} onClick={() => navigate('/admin')} />}
      />

      <form noValidate onSubmit={submit} className={`${panel} grid gap-4 p-5`}>
        <h2 className="font-display text-xl font-semibold">{editingId ? t.editItem : t.add}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label={t.name} value={name} error={errors.name} onChange={(e) => setName(e.target.value)} />
          {kind === 'categories' && (
            <TextField
              label={t.description}
              value={description}
              error={errors.description}
              onChange={(e) => setDescription(e.target.value)}
            />
          )}
          {kind === 'allergens' && (
            <TextField label={t.emoji} value={emoji} error={errors.emoji} onChange={(e) => setEmoji(e.target.value)} />
          )}
          {kind === 'measures' && (
            <>
              <TextField
                label={t.abbreviation}
                value={abbreviation}
                error={errors.abbreviation}
                onChange={(e) => setAbbreviation(e.target.value)}
              />
              <TextField
                label={t.description}
                value={description}
                error={errors.description}
                onChange={(e) => setDescription(e.target.value)}
              />
              <SelectField
                label={t.unitType}
                value={unitType}
                error={errors.unitType}
                onChange={(e) => setUnitType(e.target.value as UnitType)}
              >
                {UNIT_TYPES.map((value) => (
                  <option key={value} value={value}>
                    {value === 'weight' ? t.unitTypeWeight : value === 'volume' ? t.unitTypeVolume : t.unitTypeUnit}
                  </option>
                ))}
              </SelectField>
              <TextField
                label={t.baseFactor}
                type="number"
                step="any"
                min={0.000001}
                value={baseFactor}
                error={errors.baseFactor}
                onChange={(e) => setBaseFactor(e.target.value)}
              />
            </>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <PrimaryButton type="submit" disabled={busy} icon="save">
            {busy ? t.loading : t.save}
          </PrimaryButton>
          {editingId && (
            <PrimaryButton variant="outline" onClick={reset}>
              {t.cancel}
            </PrimaryButton>
          )}
        </div>
      </form>

      <section className={`${panel} overflow-hidden`}>
        <div className="border-b border-soft-line px-5 py-3 text-sm font-semibold text-muted">
          {loading ? t.loading : `${items.length}`}
        </div>
        <ul className="divide-y divide-soft-line">
          {items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-medium">
                  {item.emoji ? `${item.emoji} ` : ''}
                  {item.name}
                  {item.abbreviation ? <span className="text-muted"> ({item.abbreviation})</span> : null}
                </p>
                {item.description && <p className="text-xs text-muted">{item.description}</p>}
                {kind === 'measures' && (
                  <p className="text-xs text-muted">
                    {item.unitType} · base {item.baseFactor}
                  </p>
                )}
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  item.isEnabled ? 'bg-sage text-ink' : 'bg-rose text-accent'
                }`}
              >
                {item.isEnabled ? t.enabled : t.disabled}
              </span>
              <IconButton icon="edit" text={`${t.editItem}: ${item.name}`} onClick={() => startEdit(item)} />
              <PrimaryButton
                variant="outline"
                onClick={() => void toggle(item)}
                className="min-h-9 px-3 py-1.5 text-xs"
              >
                {item.isEnabled ? t.disable : t.enable}
              </PrimaryButton>
            </li>
          ))}
          {!items.length && !loading && <li className="px-5 py-8 text-center text-sm text-muted">{t.empty}</li>}
        </ul>
      </section>
    </div>
  );
}
