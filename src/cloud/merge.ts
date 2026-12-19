/** Three-way merge between this device, the cloud, and what both agreed on last time ("base"). */

export interface Item {
  id: string;
  createdAt?: number;
  updatedAt?: number;
}
export interface RemoteItem {
  item: Item;
  /** Position in the list when it was saved, so new devices show the same order. */
  pos: number;
}
export type Base = Record<string, string>;

export interface MergeResult {
  items: Item[];
  /** False when this device already has everything. */
  changed: boolean;
  writes: RemoteItem[];
  deletes: string[];
  base: Base;
}

/** JSON with sorted keys and no undefined, so equal items always give equal text. */
export function canon(v: unknown): string {
  return JSON.stringify(v, (_k, x) =>
    x && typeof x === 'object' && !Array.isArray(x)
      ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
      : x,
  );
}

export function merge(local: Item[], base: Base, remote: Map<string, RemoteItem>): MergeResult {
  const nextBase: Base = {};
  const writes: RemoteItem[] = [];
  const deletes: string[] = [];
  const items: Item[] = [];
  let changed = false;
  const seen = new Set<string>();

  local.forEach((item, pos) => {
    const { id } = item;
    seen.add(id);
    const r = remote.get(id);
    const L = canon(item);
    const R = r && canon(r.item);
    const B = base[id] as string | undefined;

    if (L === R) {
      items.push(item);
      nextBase[id] = L;
      return;
    }
    if (!r) {
      if (L === B) {
        changed = true; // deleted on another device, untouched here
        return;
      }
    } else {
      const bothChanged = L !== B && R !== B;
      const remoteNewer = (r.item.updatedAt ?? 0) > (item.updatedAt ?? 0);
      // First time these two copies meet: trust the cloud, unless this copy is known to be newer.
      const firstMeeting = B === undefined && (item.updatedAt ?? 0) <= (r.item.updatedAt ?? 0);
      if (L === B || (bothChanged && (remoteNewer || firstMeeting))) {
        items.push(r.item);
        nextBase[id] = R!;
        changed = true;
        return;
      }
    }
    // Changed here: keep it and send it. Base moves only once the cloud confirms.
    items.push(item);
    writes.push({ item, pos });
    if (B !== undefined) nextBase[id] = B;
  });

  const incoming: RemoteItem[] = [];
  remote.forEach((r, id) => {
    if (seen.has(id)) return;
    const R = canon(r.item);
    if (base[id] === R) {
      deletes.push(id); // deleted here, untouched elsewhere
      nextBase[id] = R;
    } else {
      incoming.push(r); // new from another device (or edited there after we deleted it)
      nextBase[id] = R;
      changed = true;
    }
  });
  incoming.sort((a, b) => (a.item.createdAt ?? 0) - (b.item.createdAt ?? 0) || a.pos - b.pos);
  items.push(...incoming.map((r) => r.item));

  return { items, changed, writes, deletes, base: nextBase };
}
