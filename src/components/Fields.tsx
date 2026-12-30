import { forwardRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { label } from './styles';

export function TextField({
  label: labelText,
  hint,
  error,
  className = '',
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label?: string; hint?: string; error?: string }) {
  return (
    <label className={`${label} ${className}`}>
      {labelText && <span>{labelText}</span>}
      <input
        {...props}
        className={`min-h-11 w-full rounded-xl border bg-paper px-3 py-2.5 text-sm text-ink placeholder:text-muted ${
          error ? 'border-accent' : 'border-line'
        }`}
      />
      {hint && <span className="text-xs font-normal text-muted">{hint}</span>}
      {error && <span role="alert" className="text-xs font-medium text-accent">{error}</span>}
    </label>
  );
}

export const TextareaField = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; error?: string }
>(function TextareaField({ label: labelText, error, className = '', ...props }, ref) {
  return (
    <label className={`${label} ${className}`}>
      {labelText && <span>{labelText}</span>}
      <textarea
        {...props}
        ref={ref}
        className={`w-full rounded-xl border bg-paper px-3 py-2.5 text-sm text-ink placeholder:text-muted ${
          error ? 'border-accent' : 'border-line'
        }`}
      />
      {error && <span role="alert" className="text-xs font-medium text-accent">{error}</span>}
    </label>
  );
});

export function SelectField({
  label: labelText,
  error,
  className = '',
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label?: string; error?: string; children: ReactNode }) {
  return (
    <label className={`${label} ${className}`}>
      {labelText && <span>{labelText}</span>}
      <select
        {...props}
        className={`min-h-11 w-full rounded-xl border bg-paper px-3 py-2.5 text-sm text-ink ${
          error ? 'border-accent' : 'border-line'
        }`}
      >
        {children}
      </select>
      {error && <span role="alert" className="text-xs font-medium text-accent">{error}</span>}
    </label>
  );
}

export function Chip({ children, tone = 'sage' }: { children: ReactNode; tone?: 'sage' | 'rose' | 'beige' }) {
  const tones = { sage: 'bg-sage', rose: 'bg-rose', beige: 'bg-beige' };
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${tones[tone]}`}>
      {children}
    </span>
  );
}
