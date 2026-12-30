import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getApiMessage } from '@/api/errors';
import { recipesApi } from '@/api/recipes';
import { BackButton, EmptyState, IconButton, PrimaryButton, ScreenHeader, panel, useNotice } from '@/components';
import { copy } from '@/i18n/copy';
import { useThemeStore } from '@/store/theme';
import type { Recipe } from '@/types/recipe';

export function ArchiveScreen() {
  const t = copy[useThemeStore((state) => state.lang)];
  const navigate = useNavigate();
  const { notify } = useNotice();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setRecipes(await recipesApi.findDisabled());
      setError(null);
    } catch (err) {
      setError(getApiMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const restore = (recipe: Recipe) => {
    notify({
      title: t.restore,
      message: t.restoreBody,
      confirmLabel: t.restore,
      onConfirm: async () => {
        try {
          const updated = await recipesApi.setEnabled(recipe.id, true);
          setRecipes((current) => current.filter((item) => item.id !== updated.id));
        } catch (err) {
          notify({ title: t.error, message: getApiMessage(err) });
        }
      },
    });
  };

  return (
    <div className="grid gap-5">
      <ScreenHeader title={t.archive} subtitle={t.archiveBody} action={<BackButton text={t.back} onClick={() => navigate('/')} />} />
      {error && (
        <div className={`${panel} flex items-center justify-between gap-3 p-4 text-sm text-accent`}>
          <span>{error}</span>
          <PrimaryButton onClick={() => void load()}>{t.retry}</PrimaryButton>
        </div>
      )}
      {loading ? (
        <p className="text-sm text-muted">{t.loading}</p>
      ) : recipes.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {recipes.map((recipe) => (
            <article key={recipe.id} className={`${panel} grid gap-3 p-4`}>
              <h2 className="font-display text-xl font-semibold">{recipe.name}</h2>
              <p className="line-clamp-2 text-sm text-muted">{recipe.description}</p>
              <div className="flex flex-wrap gap-2">
                <IconButton icon="settings_backup_restore" text={`${t.restore}: ${recipe.name}`} onClick={() => restore(recipe)} />
                <PrimaryButton variant="outline" onClick={() => navigate(`/recetas/${recipe.id}`)}>
                  {t.see}
                </PrimaryButton>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState icon="inventory_2" title={t.noArchive} />
      )}
    </div>
  );
}
