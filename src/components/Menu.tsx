import { MoreHorizontal } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';

/** A small pop-up menu that closes when you click elsewhere. */
export function Menu({ children, label = 'More' }: { children: (close: () => void) => ReactNode; label?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', off);
    return () => document.removeEventListener('mousedown', off);
  }, [open]);
  return (
    <div className="menu-wrap" ref={ref}>
      <button className="ghost round sm" onClick={() => setOpen(!open)} aria-label={label}>
        <MoreHorizontal size={16} />
      </button>
      {open && <div className="menu">{children(() => setOpen(false))}</div>}
    </div>
  );
}
