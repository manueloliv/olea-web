import type { Text } from '@/i18n/copy';
import type { Recipe } from '@/types/recipe';
import { getDifficulty } from '@/store/extras';
import { totalTime } from '@/utils/format';
import { photoDataUrl } from '@/utils/photo';
import { Branch } from './Branch';
import { IconButton } from './Buttons';
import { Icon } from './Icon';
import { panel } from './styles';

export function Meta({ recipe, t }: { recipe: Recipe; t: Text }) {
  const difficulty = getDifficulty(recipe.id);
  return (
    <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
      <span className="inline-flex items-center gap-1.5">
        <Icon name="schedule" size={16} />
        {totalTime(recipe)} min
      </span>
      {difficulty && (
        <span className="inline-flex items-center gap-1.5">
          <Icon name="signal_cellular_alt" size={16} />
          {t[difficulty]}
        </span>
      )}
    </span>
  );
}

export function RecipeCard({
  recipe,
  t,
  saved,
  onSave,
  onOpen,
}: {
  recipe: Recipe;
  t: Text;
  saved: boolean;
  onSave: () => void;
  onOpen: () => void;
}) {
  const cat = recipe.category?.name ?? '';
  const photo = recipe.photos[0];
  const title = recipe.name;

  return (
    <article className={`${panel} relative shadow-[0_2px_4px_#29281b0a] transition hover:border-line`}>
      <button
        type="button"
        onClick={onOpen}
        className="group grid h-full w-full cursor-pointer grid-cols-[30%_1fr] overflow-hidden rounded-[21px] text-left md:block"
      >
        <div className="relative isolate h-full min-h-32 overflow-hidden bg-sage md:aspect-[1.72] md:h-auto">
          {photo ? (
            <img
              src={photoDataUrl(photo.base64Data, photo.extension)}
              alt={title}
              loading="lazy"
              className="absolute inset-0 size-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 grid place-items-center text-muted">
              <Branch className="w-[28%] max-w-16" />
            </div>
          )}
        </div>
        <div className="min-w-0 py-3 pr-11 pl-3 md:p-4">
          {cat && (
            <span
              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                cat === 'Cenas' || cat === 'Jantares' ? 'bg-rose' : 'bg-sage'
              }`}
            >
              {cat}
            </span>
          )}
          <h3 className="mt-1.5 font-display text-lg leading-[1.23] font-semibold tracking-[-0.026em] group-hover:underline group-hover:underline-offset-4 md:text-[23px]">
            {title}
          </h3>
          <p className="mt-2 hidden text-sm leading-relaxed text-muted md:line-clamp-2 md:min-h-10">
            {recipe.description}
          </p>
          <div className="mt-2 md:mt-3 md:border-t md:border-soft-line md:pt-3">
            <Meta recipe={recipe} t={t} />
          </div>
        </div>
      </button>
      <IconButton
        icon="favorite"
        tone="favorite"
        shape="circle"
        text={`${t.favorites}: ${title}`}
        aria-pressed={saved}
        filled={saved}
        onClick={onSave}
        className="absolute top-1.5 right-1.5 shadow-sm md:top-2.5 md:right-2.5"
      />
    </article>
  );
}

export function RecipeGrid({
  recipes,
  t,
  empty,
  onSave,
  onOpen,
  onReset,
}: {
  recipes: Recipe[];
  t: Text;
  empty?: string;
  onSave: (recipe: Recipe) => void;
  onOpen: (recipe: Recipe) => void;
  onReset: () => void;
}) {
  if (!recipes.length) {
    return (
      <section className={`${panel} grid justify-items-center gap-3 px-5 py-12 text-center`}>
        <span className="grid size-12 place-items-center rounded-full bg-sage">
          <Icon name="search_off" />
        </span>
        <h2 className="font-display text-2xl font-semibold">{empty ?? t.empty}</h2>
        <p className="text-sm text-muted">{t.emptyBody}</p>
        <button type="button" onClick={onReset} className="rounded-xl border border-line bg-paper px-4 py-2 text-sm font-semibold">
          {t.reset}
        </button>
      </section>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 xl:gap-5">
      {recipes.map((recipe) => (
        <RecipeCard
          key={recipe.id}
          recipe={recipe}
          t={t}
          saved={recipe.isFavorite}
          onSave={() => onSave(recipe)}
          onOpen={() => onOpen(recipe)}
        />
      ))}
    </div>
  );
}
