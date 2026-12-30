import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from './Icon';
import { field, primary, secondary } from './styles';

export function Modal({
  title,
  message,
  link,
  confirmLabel,
  cancelLabel,
  copyLabel,
  onConfirm,
  onClose,
  children,
}: {
  title: string;
  message?: string;
  link?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  copyLabel?: string;
  onConfirm?: () => void | Promise<void>;
  onClose: () => void;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const element = ref.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="olea-modal-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[min(92vw,430px)] rounded-3xl border border-soft-line bg-paper p-6 text-ink shadow-xl backdrop:bg-black/55"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 id="olea-modal-title" className="font-display text-2xl font-semibold">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="grid size-9 shrink-0 place-items-center rounded-full text-muted hover:bg-sage"
        >
          <Icon name="close" size={18} />
        </button>
      </div>
      {message && <p className="mt-3 text-sm leading-relaxed text-muted">{message}</p>}
      {link && (
        <div className="mt-3 flex gap-2">
          <input
            value={link}
            readOnly
            onFocus={(event) => event.target.select()}
            className={field}
          />
          {copyLabel && (
            <button
              type="button"
              className={secondary}
              onClick={() => {
                void navigator.clipboard?.writeText(link);
                setCopied(true);
              }}
            >
              <Icon name="share" size={17} />
              {copied ? '✓' : copyLabel}
            </button>
          )}
        </div>
      )}
      {children}
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        {onConfirm && (
          <button type="button" onClick={onClose} className={secondary}>
            {cancelLabel ?? 'Cancelar'}
          </button>
        )}
        <button
          type="button"
          autoFocus={!onConfirm}
          className={primary}
          onClick={() => {
            if (onConfirm) void onConfirm();
            else onClose();
          }}
        >
          {confirmLabel ?? 'Entendido'}
        </button>
      </div>
    </dialog>
  );
}
