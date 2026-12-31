import { useEffect, useRef, useState } from 'react';
import type { Text } from '@/i18n/copy';
import { formatTimer, timerMinutes, timerSecondsPart } from '@/utils/format';
import { playAlarm, stopAlarm, unlockAudio } from '@/utils/sound';
import { Icon } from './Icon';
import { panel, primary, secondary } from './styles';

export function Timer({
  initial,
  t,
  onDone,
}: {
  initial: number;
  t: Text;
  onDone: () => void;
}) {
  const [duration, setDuration] = useState(initial || 60);
  const [left, setLeft] = useState(initial || 60);
  const [deadline, setDeadline] = useState<number | null>(null);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  useEffect(() => () => stopAlarm(), []);

  useEffect(() => {
    if (!deadline) return;
    const tick = () => {
      const remain = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setLeft(remain);
      if (!remain) {
        setDeadline(null);
        playAlarm();
        done.current();
      }
    };
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [deadline]);

  const setPart = (min: number, sec: number) => {
    const total = min * 60 + sec;
    setDuration(total);
    setLeft(total);
  };

  return (
    <section className={`${panel} mt-6 p-4 text-center sm:p-6`}>
      <h3 className="flex items-center justify-center gap-2 font-display text-xl font-semibold">
        <Icon name="timer" />
        {t.timer}
      </h3>
      <div className="my-3 text-5xl font-semibold tracking-tight tabular-nums" role="timer">
        {formatTimer(left)}
      </div>
      {!initial && (
        <div className="mx-auto mb-3 grid max-w-56 grid-cols-2 gap-2 text-sm">
          <label>
            {t.minutes}
            <input
              type="number"
              min={0}
              max={1440}
              disabled={!!deadline}
              value={timerMinutes(duration)}
              onChange={(event) =>
                setPart(Math.max(0, Math.min(1440, Number(event.target.value) || 0)), duration % 60)
              }
              className="mt-1 min-h-11 w-full rounded-xl border border-line bg-paper px-2 text-center"
            />
          </label>
          <label>
            {t.seconds}
            <input
              type="number"
              min={0}
              max={59}
              disabled={!!deadline}
              value={timerSecondsPart(duration)}
              onChange={(event) =>
                setPart(
                  Math.floor(duration / 60),
                  Math.max(0, Math.min(59, Number(event.target.value) || 0)),
                )
              }
              className="mt-1 min-h-11 w-full rounded-xl border border-line bg-paper px-2 text-center"
            />
          </label>
        </div>
      )}
      <div className="flex justify-center gap-2">
        <button
          type="button"
          disabled={!duration}
          onClick={() => {
            if (deadline) {
              stopAlarm();
              setDeadline(null);
            } else {
              unlockAudio();
              setLeft(left || duration);
              setDeadline(Date.now() + (left || duration) * 1000);
            }
          }}
          className={primary}
        >
          <Icon name={deadline ? 'pause' : 'play_arrow'} />
          {deadline ? t.pause : t.start}
        </button>
        <button
          type="button"
          onClick={() => {
            stopAlarm();
            setDeadline(null);
            setLeft(duration);
          }}
          className={secondary}
        >
          <Icon name="restart_alt" />
          {t.restart}
        </button>
      </div>
    </section>
  );
}
