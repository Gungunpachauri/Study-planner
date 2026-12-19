import { isPictureId, picturesIn, shrinkPicture } from '../lib/pictures';
import { prepareSticker } from '../lib/stickers';
import type { Data } from '../logic/types';
import { useStore } from './store';

/**
 * Pictures live in the browser's database, apart from the notes: a note only
 * holds a picture's id. That keeps saving and syncing notes quick.
 */
export interface Picture {
  id: string;
  blob: Blob;
  createdAt: number;
  /** The account whose cloud has a copy. */
  cloud?: string;
}
interface Trash {
  id: string;
  since: number;
}

/** Unused pictures are kept this long, for Undo and for other devices that are offline. */
const KEEP_MS = 7 * 24 * 3600_000;

let opening: Promise<IDBDatabase> | undefined;
const database = () =>
  (opening ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('study-manager-pictures', 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore('pictures', { keyPath: 'id' });
      req.result.createObjectStore('trash', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      opening = undefined;
      reject(req.error);
    };
  }));

/** Finishes only when the browser has really saved it. */
async function db<T>(store: 'pictures' | 'trash', mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await database();
  return new Promise((resolve, reject) => {
    const tx = d.transaction(store, mode);
    const req = work(tx.objectStore(store));
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = tx.onerror = () => reject(tx.error ?? req.error);
  });
}

export const getPicture = (id: string) => db<Picture | undefined>('pictures', 'readonly', (s) => s.get(id));
export const savedIds = async () => new Set((await db('pictures', 'readonly', (s) => s.getAllKeys())) as string[]);
export const putPicture = async (p: Picture) => {
  await db('pictures', 'readwrite', (s) => s.put(p));
  waiting.get(p.id)?.forEach((done) => done());
  waiting.delete(p.id);
};
const toTrash = (id: string, since: number) => db('trash', 'readwrite', (s) => s.put({ id, since }));

/** Every picture in use: in notes, and as stickers. */
const idsIn = (d: Pick<Data, 'notes' | 'settings'>) =>
  new Set([...d.notes.flatMap((n) => picturesIn(n.doc)), ...Object.values(d.settings.stickers ?? {}).filter(isPictureId)]);
export const usedIds = () => idsIn(useStore.getState());

/** Shrinks and saves a new picture. Returns its id. */
export const addPicture = async (file: Blob) => save(await shrinkPicture(file));

/** Saves a new sticker; GIFs keep moving. Returns its id. */
export const addSticker = async (file: Blob) => save(await prepareSticker(file));

async function save(blob: Blob): Promise<string> {
  const id = crypto.randomUUID();
  await putPicture({ id, blob, createdAt: Date.now() });
  await toTrash(id, Date.now()); // taken out again once something uses it
  return id;
}

/** Set by cloud sync: fetches a picture that is not on this device. */
let fetcher: ((id: string) => Promise<void>) | undefined;
export const setPictureFetcher = (f?: (id: string) => Promise<void>) => {
  fetcher = f;
  if (f) waiting.forEach((_, id) => f(id).catch(() => {}));
};

const waiting = new Map<string, Set<() => void>>();
const urls = new Map<string, string>();

/** Shows a picture in an <img>, now or as soon as it arrives. Returns a function that stops waiting. */
export function showPicture(img: HTMLImageElement, id: string): () => void {
  let stopped = false;
  const show = async (last = false) => {
    let url = urls.get(id);
    if (!url) {
      const p = await getPicture(id).catch(() => undefined);
      if (p) urls.set(id, (url = urls.get(id) ?? URL.createObjectURL(p.blob)));
    }
    if (stopped) return;
    if (url) {
      img.src = url;
      img.classList.remove('missing');
      return;
    }
    img.alt = 'Picture not on this device yet';
    img.classList.add('missing');
    if (last) return;
    if (!waiting.has(id)) waiting.set(id, new Set());
    waiting.get(id)!.add(again);
    fetcher?.(id).catch(() => {});
  };
  const again = () => void show(true);
  if (isPictureId(id)) show();
  return () => {
    stopped = true;
    waiting.get(id)?.delete(again);
  };
}

/** Deletes pictures nothing has used for a week. `removeFromCloud` deletes the synced copy. */
export async function cleanUp(removeFromCloud?: (id: string) => Promise<void>) {
  const used = usedIds();
  for (const { id, since } of (await db('trash', 'readonly', (s) => s.getAll())) as Trash[]) {
    if (used.has(id)) {
      await db('trash', 'readwrite', (s) => s.delete(id));
      continue;
    }
    if (Date.now() - since < KEEP_MS) continue;
    if (removeFromCloud) await removeFromCloud(id);
    else if ((await getPicture(id))?.cloud) continue; // wait until signed in, so the synced copy goes too
    await db('pictures', 'readwrite', (s) => s.delete(id));
    await db('trash', 'readwrite', (s) => s.delete(id));
  }
}

/** For "Delete all": nothing is kept for a week. */
export async function deleteAllPictures() {
  for (const id of new Set([...(await savedIds()), ...usedIds()])) await toTrash(id, 0);
}

/** Notices pictures that are no longer used, on this device or through sync. */
export function watchPictures() {
  useStore.subscribe((s, prev) => {
    if (s.notes === prev.notes && s.settings.stickers === prev.settings.stickers) return;
    const now = usedIds();
    idsIn(prev).forEach((id) => {
      if (!now.has(id)) {
        // "Delete all" marks them first; keep that earlier time.
        db<Trash | undefined>('trash', 'readonly', (t) => t.get(id))
          .then((t) => {
            if (!t) return toTrash(id, Date.now());
          })
          .catch((e) => console.warn('Could not mark an unused picture', e));
      }
    });
  });
  cleanUp().catch((e) => console.warn('Could not clean up pictures', e));
}

const toDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });

/** The pictures in use, as text for a backup file. `missing` are not on this device. */
export async function exportPictures(): Promise<{ pictures: Record<string, string>; missing: number }> {
  const pictures: Record<string, string> = {};
  let missing = 0;
  for (const id of usedIds()) {
    const p = await getPicture(id);
    if (p) pictures[id] = await toDataUrl(p.blob);
    else missing++;
  }
  return { pictures, missing };
}

export async function importPictures(pictures: unknown) {
  for (const [id, data] of Object.entries((pictures ?? {}) as Record<string, unknown>)) {
    if (!isPictureId(id) || typeof data !== 'string' || !/^data:image\/(webp|jpeg|png|gif);base64,/.test(data)) continue;
    await putPicture({ id, blob: await (await fetch(data)).blob(), createdAt: Date.now() });
  }
}
