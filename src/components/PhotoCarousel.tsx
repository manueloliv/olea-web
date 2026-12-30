import { useEffect, useRef, useState } from 'react';
import type { RecipePhoto } from '@/types/recipe';
import { photoDataUrl } from '@/utils/photo';
import { Branch } from './Branch';
import { IconButton } from './Buttons';
import type { Text } from '@/i18n/copy';

export function PhotoCarousel({
  photos,
  t,
  className = '',
  priority = false,
}: {
  photos: RecipePhoto[];
  t: Text;
  className?: string;
  priority?: boolean;
}) {
  const [index, setIndex] = useState(0);
  const swipeStart = useRef<number | null>(null);
  const count = photos.length;
  const select = (next: number) => {
    if (count) setIndex((next + count) % count);
  };

  useEffect(() => {
    if (index >= count) setIndex(0);
  }, [count, index]);

  const photo = photos[index];

  return (
    <div className="w-full">
      <div
        onTouchStart={(event) => {
          swipeStart.current = event.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(event) => {
          const end = event.changedTouches[0]?.clientX;
          if (swipeStart.current != null && end != null && Math.abs(swipeStart.current - end) > 42) {
            select(index + (end < swipeStart.current ? 1 : -1));
          }
          swipeStart.current = null;
        }}
        onMouseDown={(event) => {
          swipeStart.current = event.clientX;
        }}
        onMouseUp={(event) => {
          if (swipeStart.current != null && Math.abs(swipeStart.current - event.clientX) > 42) {
            select(index + (event.clientX < swipeStart.current ? 1 : -1));
          }
          swipeStart.current = null;
        }}
        className="relative"
      >
        <div className={`relative isolate overflow-hidden bg-sage ${className}`}>
          {photo ? (
            <img
              src={photoDataUrl(photo.base64Data, photo.extension)}
              alt={`${t.photos} ${index + 1}`}
              loading={priority ? 'eager' : 'lazy'}
              className="absolute inset-0 size-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 grid place-items-center text-muted">
              <Branch className="w-[28%] max-w-24" />
            </div>
          )}
        </div>
        {count > 1 && (
          <>
            <IconButton
              icon="chevron_left"
              shape="circle"
              text={t.previous}
              onClick={() => select(index - 1)}
              className="absolute top-1/2 left-2 -translate-y-1/2 shadow-sm"
            />
            <IconButton
              icon="chevron_right"
              shape="circle"
              text={t.next}
              onClick={() => select(index + 1)}
              className="absolute top-1/2 right-2 -translate-y-1/2 shadow-sm"
            />
          </>
        )}
      </div>
      {count > 1 && (
        <div className="flex justify-center" role="group" aria-label={t.photos}>
          {photos.map((item, position) => (
            <button
              key={item.id}
              type="button"
              className="grid size-11 cursor-pointer place-items-center rounded-full"
              aria-label={`${t.photos} ${position + 1}/${count}`}
              aria-pressed={index === position}
              onClick={() => select(position)}
            >
              <span
                className={`size-2.5 rounded-full border border-line ${position === index ? 'bg-olive' : 'bg-sage'}`}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
