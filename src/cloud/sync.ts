import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { collection, doc, initializeFirestore, onSnapshot, writeBatch } from 'firebase/firestore';
import type { Data } from '../logic/types';
import { useStore } from '../store/store';
import { app } from './firebase';
import { canon, merge, type Base, type Item, type RemoteItem } from './merge';
import { syncPictures } from './pictures';
import { useCloud } from './status';

const COLS = ['subjects', 'topics', 'tasks', 'goals', 'problems', 'notes', 'settings'] as const;
type Col = (typeof COLS)[number];
const BASE_KEY = 'study-manager-sync';
/** Firestore allows 500 changes per batch. */
const BATCH = 400;

const auth = getAuth(app);
const db = initializeFirestore(app, { ignoreUndefinedProperties: true });

export async function signIn() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  await signInWithPopup(auth, provider);
}
export const signOutCloud = () => signOut(auth);

function readLocal(data: Data, col: Col): Item[] {
  return col === 'settings' ? [{ id: 'main', ...data.settings }] : data[col];
}

function loadBase(uid: string): Record<string, Base> {
  try {
    const saved = JSON.parse(localStorage.getItem(BASE_KEY) ?? 'null');
    if (saved?.uid === uid) return saved.base;
  } catch {
    // Unreadable: treat this device as new. Merging then only ever adds.
  }
  return {};
}

/** Keeps the store and one account's cloud copy in step. Returns a function that stops it. */
function startSync(uid: string): () => void {
  const base = loadBase(uid);
  const remote = {} as Record<Col, Map<string, RemoteItem>>;
  const seq = Object.fromEntries(COLS.map((c) => [c, 0])) as Record<Col, number>;
  const setStatus = (status: 'syncing' | 'synced' | 'error', error = '') => {
    if (!stopped) useCloud.setState({ status, error });
  };
  const pictures = syncPictures(db, uid);
  let stopped = false;
  let sending = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const ready = () => COLS.every((c) => remote[c]);
  const saveBase = () => {
    try {
      localStorage.setItem(BASE_KEY, JSON.stringify({ uid, base }));
    } catch (e) {
      console.warn('Could not save sync state', e);
    }
  };
  const schedule = (ms: number) => {
    clearTimeout(timer);
    timer = setTimeout(run, ms);
  };

  async function run() {
    // Wait for the full cloud copy first, and for one send to finish before the next.
    if (stopped || sending || !ready()) return;
    const data = useStore.getState();
    const patch: Record<string, unknown> = {};
    const ops: { col: Col; id: string; value?: RemoteItem }[] = [];

    for (const col of COLS) {
      const m = merge(readLocal(data, col), base[col] ?? {}, remote[col]);
      base[col] = m.base;
      if (m.changed) {
        if (col === 'settings') {
          const { id: _id, ...settings } = m.items[0] ?? { id: 'main' };
          // Cleared first, so a choice that is gone from the cloud does not come back from here.
          patch.settings = { ...data.settings, stickers: undefined, palette: undefined, buddyName: undefined, ...settings };
        } else {
          // Problems and notes are listed newest first.
          patch[col] =
            col === 'problems' || col === 'notes' ? [...m.items].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)) : m.items;
        }
      }
      m.writes.forEach((w) => ops.push({ col, id: w.item.id, value: w }));
      m.deletes.forEach((id) => ops.push({ col, id }));
    }
    if (Object.keys(patch).length) useStore.setState(patch as Partial<Data>);
    saveBase();

    if (!ops.length) {
      setStatus('synced');
      pictures.run();
      return;
    }
    sending = true;
    setStatus('syncing');
    // A picture that fails is tried again later; it must not hold back the notes.
    if (ops.some((o) => o.col === 'notes' || o.col === 'settings')) await pictures.send().catch((e) => console.warn('Picture not sent yet', e));
    if (stopped) return;
    try {
      for (let i = 0; i < ops.length; i += BATCH) {
        const part = ops.slice(i, i + BATCH);
        const before = { ...seq };
        const batch = writeBatch(db);
        for (const { col, id, value } of part) {
          const ref = doc(db, 'users', uid, col, id);
          if (value) batch.set(ref, value);
          else batch.delete(ref);
        }
        await batch.commit();
        if (stopped) return;
        for (const { col, id, value } of part) {
          // If a newer cloud copy already came in, it includes this change.
          const current = seq[col] === before[col];
          if (value) {
            base[col][id] = canon(value.item);
            if (current) remote[col].set(id, value);
          } else {
            delete base[col][id];
            if (current) remote[col].delete(id);
          }
        }
        saveBase();
      }
      sending = false;
      schedule(0); // picks up anything that changed meanwhile
    } catch (e) {
      sending = false;
      fail(e);
    }
  }

  function fail(e: unknown) {
    console.error('Sync failed', e);
    setStatus('error', (e as { code?: string }).code ?? 'unknown');
  }

  setStatus('syncing');
  const offs = COLS.map((col) =>
    onSnapshot(
      collection(db, 'users', uid, col),
      { includeMetadataChanges: true },
      (snap) => {
        if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return; // only what the server confirmed
        remote[col] = new Map(snap.docs.map((d) => [d.id, d.data() as RemoteItem]));
        seq[col]++;
        schedule(50);
      },
      fail,
    ),
  );
  const offStore = useStore.subscribe((s, prev) => {
    if (COLS.some((c) => s[c] !== prev[c])) schedule(1200);
  });

  return () => {
    stopped = true;
    pictures.stop();
    clearTimeout(timer);
    offs.forEach((off) => off());
    offStore();
  };
}

let stop: (() => void) | undefined;
onAuthStateChanged(auth, (user) => {
  stop?.();
  stop = undefined;
  useCloud.setState({ user: user ? { email: user.email ?? 'Signed in' } : null, status: 'off', error: '', ready: true });
  if (user) stop = startSync(user.uid);
});
