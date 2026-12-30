import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { copy, type Lang, type Text } from '@/i18n/copy';
import { useAuthStore } from '@/store/auth';
import { useThemeStore } from '@/store/theme';
import { Branch } from './Branch';
import { IconButton } from './Buttons';
import { Icon, type IconName } from './Icon';
import { navControl, primary } from './styles';

interface NavItem {
  to: string;
  label: keyof Text;
  icon: IconName;
}

const navItems: NavItem[] = [
  { to: '/', label: 'home', icon: 'home' },
  { to: '/buscar', label: 'search', icon: 'search' },
  { to: '/favoritos', label: 'favorites', icon: 'favorite' },
  { to: '/perfil', label: 'profile', icon: 'person' },
];

export function MainLayout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const theme = useThemeStore((state) => state.theme);
  const lang = useThemeStore((state) => state.lang);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const setLang = useThemeStore((state) => state.setLang);
  const user = useAuthStore((state) => state.user);
  const [offline, setOffline] = useState(!navigator.onLine);

  const t = copy[lang];

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    const online = () => setOffline(false);
    const lost = () => setOffline(true);
    window.addEventListener('online', online);
    window.addEventListener('offline', lost);
    return () => {
      window.removeEventListener('online', online);
      window.removeEventListener('offline', lost);
    };
  }, []);

  const isAuth = pathname.startsWith('/auth/');
  const isShared = pathname.startsWith('/compartida/');
  const isCookMode = pathname.endsWith('/cocinar');
  if (isAuth || isShared || isCookMode) return <>{children}</>;

  const pageTitle =
    pathname === '/'
      ? t.home
      : pathname.startsWith('/buscar')
        ? t.search
        : pathname.startsWith('/favoritos')
          ? t.favorites
          : pathname.startsWith('/perfil')
            ? t.profile
            : pathname.startsWith('/recetas/nueva')
              ? t.new
              : pathname.startsWith('/recetas/deshabilitadas')
                ? t.archive
                : pathname.startsWith('/admin')
                  ? t.admin
                  : t.collection;

  const newRecipe = () => navigate(user ? '/recetas/nueva' : '/auth/login');
  const otherLang: Lang = lang === 'es' ? 'pt' : 'es';

  return (
    <div className="flex min-h-dvh flex-col">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[220px] flex-col border-r border-soft-line bg-paper p-4 md:flex xl:w-[244px] xl:p-5">
        <Link to="/" className="flex items-center gap-2.5 px-2 py-3 no-underline">
          <span className="grid size-11 place-items-center rounded-2xl bg-olive text-on-olive">
            <Branch className="w-7" />
          </span>
          <span className="flex flex-col leading-tight">
            <strong className="font-display text-2xl font-semibold tracking-[-0.04em]">OLEA</strong>
            <small className="text-[10px] font-medium tracking-[0.04em] text-muted">{t.brand}</small>
          </span>
        </Link>

        <nav aria-label={t.menu} className="mt-6 grid gap-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              aria-label={String(t[item.label])}
              title={String(t[item.label])}
              className={navControl}
            >
              {({ isActive }) => (
                <span className="flex w-full items-center justify-between gap-3 px-3">
                  <span className="flex items-center gap-3">
                    <Icon
                      name={item.icon}
                      filled={item.icon === 'favorite' && isActive}
                      size={21}
                    />
                    {String(t[item.label])}
                  </span>
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="mt-6 border-t border-soft-line pt-4">
          <p className="px-3 pb-2 text-[11px] font-semibold tracking-[0.14em] text-muted uppercase">
            {t.collection}
          </p>
          <NavLink to="/recetas/deshabilitadas" className={navControl}>
            <span className="flex items-center gap-3 px-3">
              <Icon name="inventory_2" size={20} />
              {t.archive}
            </span>
          </NavLink>
          {user?.role === 'admin' && (
            <NavLink to="/admin" className={navControl}>
              <span className="flex items-center gap-3 px-3">
                <Icon name="settings" size={20} />
                {t.admin}
              </span>
            </NavLink>
          )}
        </div>

        <button type="button" onClick={newRecipe} className={`${primary} mt-auto w-full`}>
          <Icon name="add" />
          {t.new}
        </button>
      </aside>

      <div className="flex min-h-dvh flex-1 flex-col md:pl-[220px] xl:pl-[244px]">
        <header className="mx-auto flex w-full max-w-[1180px] items-center justify-between gap-3 px-4 pt-4 pb-2 sm:px-8 sm:pt-7">
          <div className="flex items-center gap-2.5 md:hidden">
            <span className="grid size-9 place-items-center rounded-xl bg-olive text-on-olive">
              <Branch className="w-6" />
            </span>
            <strong className="font-display text-lg font-semibold tracking-[-0.04em]">OLEA</strong>
          </div>
          <h1 className="hidden font-display text-[1.7rem] font-semibold tracking-[-0.035em] md:block">
            {pageTitle}
          </h1>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setLang(otherLang)}
              className="inline-flex h-11 min-w-11 cursor-pointer items-center justify-center rounded-xl border border-line bg-paper text-xs font-semibold uppercase transition-colors hover:bg-sage"
              aria-label={`${t.language}: ${otherLang.toUpperCase()}`}
              title={`${t.language}: ${otherLang.toUpperCase()}`}
            >
              {otherLang}
            </button>
            <IconButton
              icon={theme === 'dark' ? 'light_mode' : 'dark_mode'}
              tone="neutral"
              text={t.theme}
              onClick={toggleTheme}
            />
            <IconButton
              icon="add"
              tone="primary"
              text={t.new}
              onClick={newRecipe}
              className="md:hidden"
            />
          </div>
        </header>

        {offline && (
          <div
            role="status"
            className="mx-auto mt-2 flex w-full max-w-[1180px] items-center gap-2 px-4 text-xs font-medium text-accent sm:px-8"
          >
            <Icon name="lock" size={16} />
            {t.offline}
          </div>
        )}

        <main className="mx-auto w-full max-w-[1180px] flex-1 px-4 pt-2 pb-24 sm:px-8 md:pb-10">
          {children}
        </main>
      </div>

      <nav
        aria-label={t.menu}
        className="fixed inset-x-0 bottom-0 z-30 grid h-16 grid-cols-4 border-t border-soft-line bg-paper/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            aria-label={String(t[item.label])}
            className="grid cursor-pointer place-items-center gap-0.5 text-[10px] font-medium text-muted aria-[current=page]:text-ink aria-[current=page]:font-semibold"
          >
            {({ isActive }) => (
              <>
                <Icon name={item.icon} filled={item.icon === 'favorite' && isActive} size={22} />
                {String(t[item.label])}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
