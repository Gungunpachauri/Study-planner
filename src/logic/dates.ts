const pad = (n: number) => String(n).padStart(2, '0');

export function toStr(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromStr(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export const todayStr = () => toStr(new Date());

export function addDays(s: string, n: number): string {
  const d = fromStr(s);
  d.setDate(d.getDate() + n);
  return toStr(d);
}

/** Which weekday a week begins on (0 = Sunday … 6 = Saturday). Set from settings. */
let weekStartDay = 1;
export function setWeekStartDay(n: number) {
  weekStartDay = ((n % 7) + 7) % 7;
}

/** First day of the week containing s. */
export function weekStartOf(s: string): string {
  const d = fromStr(s);
  const offset = (d.getDay() - weekStartDay + 7) % 7;
  d.setDate(d.getDate() - offset);
  return toStr(d);
}

export function weekDays(ws: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(ws, i));
}

export function inWeek(s: string | null, ws: string): boolean {
  return !!s && s >= ws && s <= addDays(ws, 6);
}

export function fmtDay(s: string, opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }) {
  return fromStr(s).toLocaleDateString(undefined, opts);
}

export function fmtWeek(ws: string): string {
  const end = addDays(ws, 6);
  const o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' };
  return `${fmtDay(ws, o)} – ${fmtDay(end, o)}`;
}

export function greeting(d = new Date()): string {
  const h = d.getHours();
  if (h < 5) return 'Burning the midnight oil';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  if (h < 22) return 'Good evening';
  return 'Late night study';
}

export function fmtClock(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
}

export function fmtMin(m: number): string {
  const h = Math.floor(m / 60);
  const r = Math.round(m % 60);
  if (!h) return `${r}m`;
  return r ? `${h}h ${r}m` : `${h}h`;
}
