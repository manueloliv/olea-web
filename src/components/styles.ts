export const field =
  'min-h-11 w-full rounded-xl border border-line bg-paper px-3 py-2.5 text-sm text-ink placeholder:text-muted';
export const panel = 'rounded-[22px] border border-soft-line bg-paper';
export const control =
  'inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 border text-center text-sm leading-snug font-semibold transition-colors focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-55';
const neutral =
  'border-line bg-paper text-ink enabled:hover:border-ink enabled:hover:bg-sage enabled:active:bg-beige';
const action =
  'border-transparent bg-clay text-on-clay enabled:hover:bg-clay-hover enabled:active:bg-clay-hover';
const quiet = 'border-transparent text-ink enabled:hover:bg-sage enabled:active:bg-beige';
const warning =
  'border-soft-line bg-paper text-accent enabled:hover:border-accent enabled:hover:bg-rose enabled:active:bg-rose';

export const secondary = `${control} ${neutral} rounded-xl px-4 py-2`;
export const primary = `${control} ${action} rounded-xl px-4 py-2`;
export const tertiary = `${control} ${quiet} rounded-xl px-3 py-2`;
export const danger = `${control} ${warning} rounded-xl px-4 py-2`;
export const navControl =
  'flex min-h-12 cursor-pointer items-center rounded-xl border border-transparent text-sm leading-snug font-medium transition-colors hover:bg-sage active:bg-beige aria-[current=page]:border-soft-line aria-[current=page]:bg-sage aria-[current=page]:font-semibold';
export const filterControl = `${control} ${neutral} shrink-0 whitespace-nowrap rounded-full px-3.5 aria-pressed:border-olive aria-pressed:bg-olive aria-pressed:text-on-olive enabled:aria-pressed:hover:border-olive enabled:aria-pressed:hover:bg-olive`;
export const label = 'grid min-w-0 gap-2 text-sm font-semibold';
export const eyebrow = 'text-xs font-semibold tracking-[0.19em] uppercase';
export const heading = 'font-display text-3xl font-semibold tracking-[-0.035em] sm:text-[2.6rem] leading-[1.12]';
export const controlTones = { neutral, action, quiet, warning };
