import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Icon, type IconName } from './Icon';
import { control, controlTones } from './styles';

type Tone = 'neutral' | 'primary' | 'quiet' | 'warning' | 'favorite';

interface PrimaryButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'outline' | 'danger' | 'quiet';
  icon?: IconName;
  iconFilled?: boolean;
  children?: ReactNode;
}

export function PrimaryButton({
  variant = 'primary',
  icon,
  iconFilled,
  children,
  className = '',
  ...props
}: PrimaryButtonProps) {
  const appearance =
    variant === 'primary'
      ? controlTones.action
      : variant === 'danger'
        ? controlTones.warning
        : variant === 'quiet'
          ? controlTones.quiet
          : controlTones.neutral;
  return (
    <button type="button" {...props} className={`${control} ${appearance} rounded-xl px-4 py-2 ${className}`}>
      {icon && <Icon name={icon} filled={iconFilled} />}
      {children}
    </button>
  );
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: IconName;
  text: string;
  filled?: boolean;
  tone?: Tone;
  shape?: 'square' | 'circle';
}

export function IconButton({
  icon,
  text,
  filled,
  tone = 'neutral',
  shape = 'square',
  className = '',
  ...props
}: IconButtonProps) {
  const appearance =
    tone === 'primary'
      ? controlTones.action
      : tone === 'quiet'
        ? controlTones.quiet
        : tone === 'warning'
          ? controlTones.warning
          : tone === 'favorite'
            ? `${controlTones.neutral} aria-pressed:border-accent aria-pressed:bg-rose aria-pressed:text-accent enabled:aria-pressed:hover:border-accent enabled:aria-pressed:hover:bg-rose`
            : controlTones.neutral;
  return (
    <button
      type="button"
      {...props}
      aria-label={text}
      title={text}
      className={`${control} ${appearance} size-11 shrink-0 p-0 ${shape === 'circle' ? 'rounded-full' : 'rounded-xl'} ${className}`}
    >
      <Icon name={icon} filled={filled} />
    </button>
  );
}

export function BackButton({
  text,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { text: string }) {
  return (
    <button type="button" {...props} className={`${control} ${controlTones.quiet} rounded-xl px-3 py-2 ${className}`}>
      <Icon name="arrow_back" size={22} />
      {text}
    </button>
  );
}
