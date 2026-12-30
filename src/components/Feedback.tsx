import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';
import { heading, panel } from './styles';

export function EmptyState({
  icon = 'search_off',
  title,
  children,
}: {
  icon?: IconName;
  title: string;
  children?: ReactNode;
}) {
  return (
    <section className={`${panel} grid justify-items-center gap-3 px-5 py-12 text-center`}>
      <span className="grid size-12 place-items-center rounded-full bg-sage">
        <Icon name={icon} />
      </span>
      <h2 className="font-display text-2xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export function ScreenHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className={heading}>{title}</h1>
        {subtitle && <p className="mt-2 text-sm text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
