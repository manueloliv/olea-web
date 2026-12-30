import { Link } from 'react-router-dom';
import { Branch, Icon, panel, type IconName } from '@/components';
import { copy } from '@/i18n/copy';
import { useThemeStore } from '@/store/theme';

const sections: {
  to: string;
  key: 'categories' | 'ingredients' | 'measures' | 'allergen';
  icon: IconName;
}[] = [
  { to: '/admin/categorias', key: 'categories', icon: 'grid_view' },
  { to: '/admin/ingredientes', key: 'ingredients', icon: 'lunch_dining' },
  { to: '/admin/medidas', key: 'measures', icon: 'swap_horiz' },
  { to: '/admin/alergenos', key: 'allergen', icon: 'eco' },
];

export function AdminScreen() {
  const t = copy[useThemeStore((state) => state.lang)];
  const names = {
    categories: t.categories,
    ingredients: t.ingredients,
    measures: t.measures,
    allergen: `${t.allergen}s`,
  };

  return (
    <div className="grid gap-6">
      <header className="flex items-center gap-4">
        <span className="grid size-14 place-items-center rounded-2xl bg-olive text-on-olive">
          <Branch className="w-9" />
        </span>
        <div>
          <h2 className="font-display text-3xl font-semibold tracking-[-0.035em]">{t.admin}</h2>
        </div>
      </header>
      <div className="grid gap-4 sm:grid-cols-2">
        {sections.map((section) => (
          <Link
            key={section.to}
            to={section.to}
            className={`${panel} flex items-center gap-4 p-5 no-underline transition hover:border-line hover:bg-sage`}
          >
            <span className="grid size-12 place-items-center rounded-xl bg-sage">
              <Icon name={section.icon} />
            </span>
            <span className="flex-1 font-display text-xl font-semibold text-ink">{names[section.key]}</span>
            <Icon name="arrow_forward" className="text-muted" />
          </Link>
        ))}
      </div>
    </div>
  );
}
