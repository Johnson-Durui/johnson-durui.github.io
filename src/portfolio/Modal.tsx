import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import type { Locale } from '../types/site';

interface Props {
  label: string;
  locale: Locale;
  close: () => void;
  children: ReactNode;
  className?: string;
}

export function Modal({ label, locale, close, children, className = '' }: Props) {
  const element = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = element.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={element} className={'viewer ' + className} aria-label={label} onCancel={close}
      onClick={event => { if (event.currentTarget === event.target) close(); }}>
      <div className="viewer-body">
        <button className="dismiss" type="button" aria-label={locale === 'zh' ? '关闭' : 'Close'} onClick={close}>
          <X size={22} strokeWidth={1.7} />
        </button>
        {children}
      </div>
    </dialog>
  );
}
