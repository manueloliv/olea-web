import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { Modal } from './Modal';

export interface Notice {
  title: string;
  message?: string;
  link?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  copyLabel?: string;
  onConfirm?: () => void | Promise<void>;
}

interface NoticeContextValue {
  notify: (notice: Notice | null) => void;
}

const NoticeContext = createContext<NoticeContextValue>({ notify: () => undefined });

export function useNotice() {
  return useContext(NoticeContext);
}

export function NoticeProvider({ children }: { children: ReactNode }) {
  const [notice, setNotice] = useState<Notice | null>(null);
  const notify = useCallback((value: Notice | null) => setNotice(value), []);

  return (
    <NoticeContext.Provider value={{ notify }}>
      {children}
      {notice && (
        <Modal
          key={notice.title + (notice.message ?? '')}
          title={notice.title}
          message={notice.message}
          link={notice.link}
          confirmLabel={notice.confirmLabel}
          cancelLabel={notice.cancelLabel}
          copyLabel={notice.copyLabel}
          onConfirm={notice.onConfirm}
          onClose={() => notify(null)}
        />
      )}
    </NoticeContext.Provider>
  );
}
