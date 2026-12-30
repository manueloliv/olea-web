import type { Text } from '@/i18n/copy';
import { Icon } from './Icon';
import { IconButton } from './Buttons';

export function DurationPicker({
  minutes,
  seconds,
  onChange,
  t,
}: {
  minutes: number;
  seconds: number;
  onChange: (minutes: number, seconds: number) => void;
  t: Text;
}) {
  return (
    <div className="grid max-w-72 grid-cols-2 gap-3">
      <label className="grid gap-2 text-sm font-semibold">
        {t.minutes}
        <input
          type="number"
          min={0}
          max={1440}
          value={minutes}
          onChange={(event) =>
            onChange(Math.max(0, Math.min(1440, event.target.valueAsNumber || 0)), seconds)
          }
          className="min-h-11 w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm"
        />
      </label>
      <label className="grid gap-2 text-sm font-semibold">
        {t.seconds}
        <input
          type="number"
          min={0}
          max={59}
          value={seconds}
          onChange={(event) =>
            onChange(minutes, Math.max(0, Math.min(59, event.target.valueAsNumber || 0)))
          }
          className="min-h-11 w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm"
        />
      </label>
    </div>
  );
}

export function ServingsPicker({
  servings,
  onChange,
  t,
}: {
  servings: number;
  onChange: (servings: number) => void;
  t: Text;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-sm font-medium">{t.servings}</span>
      <div className="inline-flex items-center rounded-xl border border-line bg-paper">
        <IconButton
          icon="remove"
          tone="quiet"
          text={`- ${t.servings}`}
          disabled={servings <= 1}
          onClick={() => onChange(Math.max(1, servings - 1))}
        />
        <output aria-live="polite" className="min-w-7 text-center text-sm font-semibold tabular-nums">
          {servings}
        </output>
        <IconButton
          icon="add"
          tone="quiet"
          text={`+ ${t.servings}`}
          disabled={servings >= 100}
          onClick={() => onChange(Math.min(100, servings + 1))}
        />
      </div>
      <Icon name="restaurant" size={18} className="text-muted" />
    </div>
  );
}
