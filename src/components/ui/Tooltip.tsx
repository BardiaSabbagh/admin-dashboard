import { cloneElement, useId, useRef, useState, type ReactElement } from 'react';
import { createPortal } from 'react-dom';

export interface TooltipProps {
  content: string;
  side?: 'right' | 'top' | 'bottom';
  disabled?: boolean;
  children: ReactElement<{
    onMouseEnter?: React.MouseEventHandler;
    onMouseLeave?: React.MouseEventHandler;
    onFocus?: React.FocusEventHandler;
    onBlur?: React.FocusEventHandler;
    'aria-describedby'?: string;
  }>;
}

/** Lightweight tooltip rendered in a portal (so it is never clipped by scroll containers). */
export function Tooltip({ content, side = 'top', disabled, children }: TooltipProps) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const id = useId();
  const anchor = useRef<HTMLElement | null>(null);

  if (disabled) return children;

  const show = (e: React.SyntheticEvent) => {
    const el = e.currentTarget as HTMLElement;
    anchor.current = el;
    const r = el.getBoundingClientRect();
    if (side === 'right') setPos({ x: r.right + 8, y: r.top + r.height / 2 });
    else if (side === 'bottom') setPos({ x: r.left + r.width / 2, y: r.bottom + 8 });
    else setPos({ x: r.left + r.width / 2, y: r.top - 8 });
  };
  const hide = () => setPos(null);

  const transform =
    side === 'right' ? 'translate(0, -50%)' : side === 'bottom' ? 'translate(-50%, 0)' : 'translate(-50%, -100%)';

  return (
    <>
      {cloneElement(children, {
        onMouseEnter: show,
        onMouseLeave: hide,
        onFocus: show,
        onBlur: hide,
        'aria-describedby': pos ? id : undefined,
      })}
      {pos &&
        createPortal(
          <div
            id={id}
            role="tooltip"
            style={{ left: pos.x, top: pos.y, transform }}
            className="pointer-events-none fixed z-[70] animate-fade-in whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-xs font-medium text-white shadow-pop dark:bg-slate-700"
          >
            {content}
          </div>,
          document.body,
        )}
    </>
  );
}
