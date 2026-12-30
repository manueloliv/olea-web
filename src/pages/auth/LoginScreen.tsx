import { Link, useNavigate } from 'react-router-dom';
import { useState, type FormEvent, type ReactNode } from 'react';
import { authApi } from '@/api/auth';
import { getApiMessage } from '@/api/errors';
import { Branch, Icon, IconButton, PrimaryButton, TextField, panel, useNotice } from '@/components';
import { copy } from '@/i18n/copy';
import { useAuthStore } from '@/store/auth';
import { useThemeStore } from '@/store/theme';
import { loginSchema, registerSchema } from '@/validation/auth';
import { validateForm } from '@/validation/errors';

function AuthShell({ children }: { children: ReactNode }) {
  const theme = useThemeStore((state) => state.theme);
  const lang = useThemeStore((state) => state.lang);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const setLang = useThemeStore((state) => state.setLang);
  const t = copy[lang];
  const otherLang = lang === 'es' ? 'pt' : 'es';

  return (
    <div className="grid min-h-dvh place-items-center px-4 py-10">
      <div className={`${panel} w-full max-w-[440px] p-6 sm:p-8`}>
        <div className="flex items-start justify-between gap-3">
          <Link to="/" className="flex items-center gap-2.5 no-underline">
            <span className="grid size-11 place-items-center rounded-2xl bg-olive text-on-olive">
              <Branch className="w-7" />
            </span>
            <span className="flex flex-col leading-tight">
              <strong className="font-display text-2xl font-semibold tracking-[-0.04em]">OLEA</strong>
              <small className="text-[10px] font-medium text-muted">{t.brand}</small>
            </span>
          </Link>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setLang(otherLang)}
              className="inline-flex size-11 cursor-pointer items-center justify-center rounded-xl border border-line bg-paper text-xs font-semibold uppercase hover:bg-sage"
              aria-label={t.language}
            >
              {otherLang}
            </button>
            <IconButton
              icon={theme === 'dark' ? 'light_mode' : 'dark_mode'}
              tone="neutral"
              text={t.theme}
              onClick={toggleTheme}
            />
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}

export function LoginScreen() {
  const t = copy[useThemeStore((state) => state.lang)];
  const navigate = useNavigate();
  const setTokens = useAuthStore((state) => state.setTokens);
  const { notify } = useNotice();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const validationErrors = await validateForm(loginSchema, { email, password });
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length) return;
    setBusy(true);
    try {
      setTokens(await authApi.login(email.trim(), password));
      navigate('/', { replace: true });
    } catch (error) {
      notify({ title: t.error, message: getApiMessage(error) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <form noValidate onSubmit={submit} className="mt-7 grid gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-[-0.035em]">{t.login}</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">{t.accountBody}</p>
        </div>
        <TextField
          label={t.email}
          type="email"
          autoComplete="email"
          value={email}
          error={errors.email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <TextField
          label={t.password}
          type="password"
          autoComplete="current-password"
          value={password}
          error={errors.password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Link
          to="/auth/olvide-password"
          className="justify-self-start text-sm font-medium text-accent hover:underline"
        >
          {t.forgotPassword}
        </Link>
        <PrimaryButton type="submit" disabled={busy} icon="login" className="w-full">
          {busy ? t.loading : t.login}
        </PrimaryButton>
        <p className="text-center text-sm text-muted">
          {t.signup}
          <Link to="/auth/registro" className="ml-1.5 font-semibold text-ink hover:underline">
            {t.signup}
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}

export function RegisterScreen() {
  const t = copy[useThemeStore((state) => state.lang)];
  const navigate = useNavigate();
  const setTokens = useAuthStore((state) => state.setTokens);
  const { notify } = useNotice();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const validationErrors = await validateForm(registerSchema, { email, password, confirmPassword });
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length) return;
    setBusy(true);
    try {
      setTokens(await authApi.register(email.trim(), password));
      navigate('/', { replace: true });
    } catch (error) {
      notify({ title: t.error, message: getApiMessage(error) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <form noValidate onSubmit={submit} className="mt-7 grid gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-[-0.035em]">{t.signup}</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">{t.accountBody}</p>
        </div>
        <TextField
          label={t.email}
          type="email"
          autoComplete="email"
          value={email}
          error={errors.email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <TextField
          label={t.password}
          type="password"
          autoComplete="new-password"
          value={password}
          error={errors.password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <TextField
          label={t.confirmPassword}
          type="password"
          autoComplete="new-password"
          value={confirmPassword}
          error={errors.confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
        />
        <PrimaryButton type="submit" disabled={busy} className="w-full">
          {busy ? t.loading : t.signup}
        </PrimaryButton>
        <p className="text-center text-sm text-muted">
          <Link to="/auth/login" className="inline-flex items-center gap-1 font-semibold text-ink hover:underline">
            <Icon name="arrow_back" size={16} />
            {t.login}
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
