import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icon';
import { field, secondary } from './styles';

export function ShareDialog({
  title,
  message,
  url,
  recipeName,
  shareText,
  labels,
  onClose,
}: {
  title: string;
  message: string;
  url: string;
  recipeName: string;
  shareText: string;
  labels: { close: string; copy: string; copied: string; whatsapp: string; gmail: string; other: string };
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState(false);
  const canShare = typeof navigator.share === 'function';
  const text = `${shareText}: ${recipeName}`;

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const area = document.createElement('textarea');
      area.value = url;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    setCopied(true);
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="olea-share-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[min(92vw,430px)] rounded-3xl border border-soft-line bg-paper p-6 text-ink shadow-xl backdrop:bg-black/55"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 id="olea-share-title" className="font-display text-2xl font-semibold">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={labels.close}
          className="grid size-9 shrink-0 place-items-center rounded-full text-muted hover:bg-sage"
        >
          <Icon name="close" size={18} />
        </button>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted">{message}</p>
      <div className="mt-3 flex items-center gap-2">
        <input value={url} readOnly onFocus={(event) => event.target.select()} className={field} />
        <button
          type="button"
          onClick={() => void copyLink()}
          aria-label={labels.copy}
          title={copied ? labels.copied : labels.copy}
          className="grid size-11 shrink-0 place-items-center rounded-xl border border-line bg-paper text-ink transition-colors hover:bg-sage"
        >
          <Icon name={copied ? 'check' : 'content_copy'} size={20} />
        </button>
      </div>
      {copied && <p className="mt-2 text-xs font-medium text-muted">{labels.copied}</p>}
      <div className="mt-4 grid gap-2">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={`${secondary} justify-center no-underline`}
        >
          {labels.whatsapp}
        </a>
        <a
          href={`https://mail.google.com/mail/?view=cm&fs=1&su=${encodeURIComponent(recipeName)}&body=${encodeURIComponent(`${text}\n${url}`)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={`${secondary} justify-center no-underline`}
        >
          {labels.gmail}
        </a>
        {canShare && (
          <button
            type="button"
            className={`${secondary} justify-center`}
            onClick={() => void navigator.share({ title: recipeName, text, url }).catch(() => undefined)}
          >
            {labels.other}
          </button>
        )}
      </div>
    </dialog>
  );
}
