import { ReactNode, useEffect, useRef, useState } from 'react';
import { CheckIcon, TrashIcon } from './Icons';

const REVEAL = 128;
const OPEN_THRESHOLD = 48;

/**
 * Swipe a row left to reveal Done and Delete. Also works from the keyboard:
 * focus the row and press the left arrow to open, right arrow or Escape to close.
 */
export function SwipeRow({
  children,
  onDone,
  onDelete,
  name,
}: {
  children: ReactNode;
  onDone: () => void;
  onDelete: () => void;
  name: string;
}) {
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ x: number; y: number; base: number; locked: boolean } | null>(null);
  const moved = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const open = offset <= -REVEAL / 2;

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOffset(0);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('.swipe-actions')) return;
    start.current = { x: e.clientX, y: e.clientY, base: offset, locked: false };
    moved.current = false;
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const s = start.current;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (!s.locked) {
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) {
        start.current = null;
        return;
      }
      if (Math.abs(dx) > 6) {
        s.locked = true;
        setDragging(true);
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      } else return;
    }
    moved.current = true;
    setOffset(Math.max(-REVEAL, Math.min(0, s.base + dx)));
  };
  const onPointerUp = () => {
    if (!start.current) return;
    start.current = null;
    setDragging(false);
    setOffset((o) => (o <= -OPEN_THRESHOLD ? -REVEAL : 0));
  };

  return (
    <div className="swipe" ref={rootRef}>
      <div className="swipe-actions" aria-hidden={!open}>
        <button type="button" className="swipe-action done" tabIndex={open ? 0 : -1} aria-label={`Mark done: ${name}`} onClick={() => { setOffset(0); onDone(); }}>
          <CheckIcon size={22} />
          <span>Done</span>
        </button>
        <button type="button" className="swipe-action delete" tabIndex={open ? 0 : -1} aria-label={`Delete: ${name}`} onClick={() => { setOffset(0); onDelete(); }}>
          <TrashIcon size={22} />
          <span>Delete</span>
        </button>
      </div>
      <div
        className={`swipe-content ${dragging ? 'dragging' : ''}`}
        style={{ transform: `translateX(${offset}px)` }}
        tabIndex={0}
        role="group"
        aria-label={`${name}. Swipe left for actions.`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClickCapture={(e) => {
          if (moved.current) {
            e.stopPropagation();
            moved.current = false;
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') setOffset(-REVEAL);
          if (e.key === 'ArrowRight' || e.key === 'Escape') setOffset(0);
        }}
      >
        {children}
      </div>
    </div>
  );
}
