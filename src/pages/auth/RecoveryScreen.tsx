import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useState, type FormEvent } from 'react';
import { authApi } from '@/api/auth';
import { getApiMessage } from '@/api/errors';
import { Branch, Icon, PrimaryButton, TextField, panel, useNotice } from '@/components';
import { copy } from '@/i18n/copy';
import { useThemeStore } from '@/store/theme';
import { forgotPasswordSchema, resetPasswordSchema } from '@/validation/auth';
import { validateForm } from '@/validation/errors';

export function ForgotPasswordScreen() {
  const t = copy[useThemeStore((state) => state.lang)];
  const navigate = useNavigate();
  const { notify } = useNotice();
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const validationErrors = await validateForm(forgotPasswordSchema, { email });
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length) return;
    setBusy(true);
    try {
      await authApi.forgotPassword(email.trim());
      notify({
        title: t.sendCode,
        message: t.codeSent,
        onConfirm: () => navigate(`/auth/resetear-password?email=${encodeURIComponent(email.trim())}`),
        confirmLabel: t.next,
      });
    } catch (error) {
      notify({ title: t.error, message: getApiMessage(error) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-dvh place-items-center px-4 py-10">
      <div className={`${panel} w-full max-w-[440px] p-6 sm:p-8`}>
        <Link to="/" className="flex items-center gap-2.5 no-underline">
          <span className="grid size-11 place-items-center rounded-2xl bg-olive text-on-olive">
            <Branch className="w-7" />
          </span>
          <strong className="font-display text-2xl font-semibold tracking-[-0.04em]">OLEA</strong>
        </Link>
        <form noValidate onSubmit={submit} className="mt-7 grid gap-4">
          <h1 className="font-display text-3xl font-semibold tracking-[-0.035em]">
            {t.forgotPassword}
          </h1>
          <TextField
            label={t.email}
            type="email"
            autoComplete="email"
            value={email}
            error={errors.email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <PrimaryButton type="submit" disabled={busy} className="w-full">
            {busy ? t.loading : t.sendCode}
          </PrimaryButton>
          <Link to="/auth/login" className="inline-flex items-center gap-1 text-sm font-semibold text-ink">
            <Icon name="arrow_back" size={16} />
            {t.login}
          </Link>
        </form>
      </div>
    </div>
  );
}

export function ResetPasswordScreen() {
  const t = copy[useThemeStore((state) => state.lang)];
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { notify } = useNotice();
  const [email, setEmail] = useState(params.get('email') ?? '');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const values = { email, code, newPassword, confirmPassword };
    const validationErrors = await validateForm(resetPasswordSchema, values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length) return;
    setBusy(true);
    try {
      await authApi.resetPassword({
        ...values,
        email: email.trim(),
        code: code.trim(),
      });
      notify({
        title: t.done,
        message: t.passwordResetDone,
        onConfirm: () => navigate('/auth/login', { replace: true }),
      });
    } catch (error) {
      notify({ title: t.error, message: getApiMessage(error) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-dvh place-items-center px-4 py-10">
      <div className={`${panel} w-full max-w-[440px] p-6 sm:p-8`}>
        <Link to="/" className="flex items-center gap-2.5 no-underline">
          <span className="grid size-11 place-items-center rounded-2xl bg-olive text-on-olive">
            <Branch className="w-7" />
          </span>
          <strong className="font-display text-2xl font-semibold tracking-[-0.04em]">OLEA</strong>
        </Link>
        <form noValidate onSubmit={submit} className="mt-7 grid gap-4">
          <h1 className="font-display text-3xl font-semibold tracking-[-0.035em]">
            {t.resetPassword}
          </h1>
          <TextField
            label={t.email}
            type="email"
            autoComplete="email"
            value={email}
            error={errors.email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <TextField
            label={t.resetCode}
            inputMode="numeric"
            maxLength={6}
            value={code}
            error={errors.code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))}
          />
          <TextField
            label={t.newPassword}
            type="password"
            autoComplete="new-password"
            value={newPassword}
            error={errors.newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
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
            {busy ? t.loading : t.save}
          </PrimaryButton>
        </form>
      </div>
    </div>
  );
}
