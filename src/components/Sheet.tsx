import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { CloseIcon } from './Icons';

/**
 * Slide-up panel over a dimmed screen. Closes from the X button, the scrim, or Escape.
 * `leading` sits at the left of the top bar (for example an Edit link).
 */
export function Sheet({
  label,
  onClose,
  leading,
  children,
}: {
  label: string;
  onClose: () => void;
  leading?: ReactNode;
  children: ReactNode;
}) {
  const [shown, setShown] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(true));
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      cancelAnimationFrame(id);
      document.body.style.overflow = previous;
    };
  }, []);

  const close = useCallback(() => {
    setShown(false);
    window.setTimeout(onClose, 220);
  }, [onClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close]);

  return (
    <div className={`sheet-root ${shown ? 'open' : ''}`}>
      <div className="sheet-scrim" onClick={close} />
      <div className="sheet" role="dialog" aria-modal="true" aria-label={label}>
        <div className="sheet-bar">
          <span className="sheet-grabber" aria-hidden="true" />
          <div className="sheet-leading">{leading}</div>
          <button ref={closeRef} type="button" className="icon-button" aria-label="Close" onClick={close}>
            <CloseIcon size={24} />
          </button>
        </div>
        <div className="sheet-content">{children}</div>
      </div>
    </div>
  );
}
