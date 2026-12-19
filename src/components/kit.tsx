import { Heart, type LucideIcon, X } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CONFIDENCE } from '../logic/types';
import { useToasts } from '../store/toast';
import { Mochi } from './Mochi';

/** A ticking clock for live timers. */
export function useNow(ms = 1000): number {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

/** Open dialogs, newest last: Escape closes only the top one. */
const openSheets: symbol[] = [];

export function Sheet({ title, onClose, children, wide }: { title: ReactNode; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const [me] = useState(() => Symbol());
  useEffect(() => {
    openSheets.push(me);
    return () => void openSheets.splice(openSheets.indexOf(me), 1);
  }, [me]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && openSheets.at(-1) === me && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, me]);
  // Rendered at the top of the page, so a card it was opened from can never squash or clip it.
  return createPortal(
    <div className="backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()} onClick={(e) => e.stopPropagation()}>
      <div className={`sheet ${wide ? 'wide' : ''}`} role="dialog">
        <div className="sheet-head">
          <h3>{title}</h3>
          <button className="ghost round" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function Ring({
  pct,
  color = 'var(--pink-d)',
  size = 64,
  stroke = 7,
  children,
}: {
  pct: number;
  color?: string;
  size?: number;
  stroke?: number;
  children?: ReactNode;
}) {
  const r = size / 2 - stroke / 2 - 1;
  const c = 2 * Math.PI * r;
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--track)" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.max(0, Math.min(1, pct)))}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset .6s cubic-bezier(.2,.8,.2,1)' }}
        />
      </svg>
      <div className="ring-label">{children ?? `${Math.round(pct * 100)}%`}</div>
    </div>
  );
}

export function Bar({ pct, color = 'var(--pink)', thin }: { pct: number; color?: string; thin?: boolean }) {
  return (
    <div className={`bar ${thin ? 'thin' : ''}`}>
      <div style={{ width: `${Math.max(0, Math.min(100, pct * 100))}%`, background: color }} />
    </div>
  );
}

export function Seg<T extends string | number>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="seg">
      {options.map((o) => (
        <button key={String(o.value)} type="button" className={o.value === value ? 'on' : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Confidence as hearts. With onChange it's a picker; without, a small row of hearts. */
export function Hearts({ value, onChange, labels }: { value: number | null; onChange?: (n: number) => void; labels?: boolean }) {
  if (!onChange) {
    if (!value) return <span className="rate-chip">Rate</span>;
    return (
      <span className="hearts" title={`${CONFIDENCE[value]} (${value}/5)`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Heart key={n} size={13} strokeWidth={2.4} className={n <= value ? 'on' : ''} />
        ))}
      </span>
    );
  }
  return (
    <div className="heart-pick">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" className={value != null && n <= value ? 'on' : ''} onClick={() => onChange(n)} title={CONFIDENCE[n]}>
          <Heart size={26} strokeWidth={2.2} />
          {labels && <small>{CONFIDENCE[n]}</small>}
        </button>
      ))}
    </div>
  );
}

export function Empty({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-art">
        <Mochi mood="think" size={96} spot="empty" playful />
        <span className="empty-badge"><Icon size={18} strokeWidth={2.6} /></span>
      </div>
      <h3>{title}</h3>
      {children}
    </div>
  );
}

export function Toasts() {
  const toasts = useToasts((s) => s.toasts);
  const dismiss = useToasts((s) => s.dismiss);
  return (
    <div className="toasts">
      {toasts.map((t) => (
        <div key={t.id} className="toast">
          {t.icon && <span className="toast-icon"><t.icon size={16} strokeWidth={2.6} /></span>}
          <span>{t.text}</span>
          {t.action && (
            <button
              className="link"
              onClick={() => {
                t.action!.run();
                dismiss(t.id);
              }}
            >
              {t.action.label}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
