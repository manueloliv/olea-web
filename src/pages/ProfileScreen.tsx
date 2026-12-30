import { useNavigate } from 'react-router-dom';
import { getApiMessage } from '@/api/errors';
import { authApi } from '@/api/auth';
import { Branch, Icon, PrimaryButton, panel, useNotice } from '@/components';
import { copy } from '@/i18n/copy';
import { useAuthStore } from '@/store/auth';
import { useThemeStore } from '@/store/theme';

export function ProfileScreen() {
  const t = copy[useThemeStore((state) => state.lang)];
  const user = useAuthStore((state) => state.user);
  const refreshToken = useAuthStore((state) => state.refreshToken);
  const clearTokens = useAuthStore((state) => state.clearTokens);
  const navigate = useNavigate();
  const { notify } = useNotice();

  const logout = async () => {
    try {
      if (refreshToken) await authApi.logout(refreshToken);
    } catch (error) {
      notify({ title: t.error, message: getApiMessage(error) });
    } finally {
      clearTokens();
      navigate('/auth/login', { replace: true });
    }
  };

  return (
    <div className="mx-auto grid max-w-2xl gap-5">
      <section className={`${panel} flex items-center gap-4 p-6`}>
        <span className="grid size-16 place-items-center rounded-2xl bg-olive text-on-olive">
          <Branch className="w-10" />
        </span>
        <div className="min-w-0">
          <h2 className="font-display text-2xl font-semibold">{t.account}</h2>
          <p className="truncate text-sm text-muted">{user?.email ?? '—'}</p>
          {user?.role === 'admin' && (
            <span className="mt-2 inline-flex rounded-full bg-rose px-2.5 py-0.5 text-xs font-semibold text-accent">
              {t.admin}
            </span>
          )}
        </div>
      </section>
      <section className={`${panel} grid gap-3 p-5`}>
        {user?.role === 'admin' && (
          <PrimaryButton variant="outline" icon="settings" onClick={() => navigate('/admin')}>
            {t.admin}
          </PrimaryButton>
        )}
        <PrimaryButton variant="outline" icon="inventory_2" onClick={() => navigate('/recetas/deshabilitadas')}>
          {t.archive}
        </PrimaryButton>
        <PrimaryButton variant="danger" icon="logout" onClick={() => void logout()}>
          {t.logout}
        </PrimaryButton>
      </section>
      <p className="flex items-center gap-2 text-xs text-muted">
        <Icon name="lock" size={15} />
        OLEA · {t.brand}
      </p>
    </div>
  );
}
