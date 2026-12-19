import { Bytes, deleteDoc, doc, type Firestore, getDocFromServer, setDoc } from 'firebase/firestore';
import { cleanUp, getPicture, putPicture, savedIds, setPictureFetcher, usedIds } from '../store/pictures';
import { useCloud } from './status';

/** A cloud document holds at most 1 MB, so a big GIF is sent in pieces. */
const PIECE = 700_000;
const MAX_PIECES = 10;

/** Copies pictures to and from the cloud, each as its own document (plus pieces for big ones). */
export function syncPictures(db: Firestore, uid: string) {
  const ref = (id: string) => doc(db, 'users', uid, 'pictures', id);
  const pieceRef = (id: string, n: number) => doc(db, 'users', uid, 'pictures', id, 'pieces', String(n));
  const remove = async (id: string) => {
    const size = (await getPicture(id))?.blob.size;
    // Not on this device: the cloud knows how many pieces there are.
    const pieces = size ? Math.ceil(size / PIECE) - 1 : Number((await getDocFromServer(ref(id))).data()?.pieces ?? 0);
    for (let n = 1; n <= Math.min(pieces, MAX_PIECES); n++) await deleteDoc(pieceRef(id, n));
    await deleteDoc(ref(id));
  };
  const fetching = new Map<string, Promise<void>>();
  let stopped = false;
  let busy = false;
  let again = false;
  let retry: ReturnType<typeof setTimeout> | undefined;
  let tries = 0;

  /** Sends new pictures. Called before their note is sent, so other devices never wait for long. */
  async function send() {
    const here = await savedIds();
    for (const id of usedIds()) {
      const p = here.has(id) ? await getPicture(id) : undefined;
      if (stopped || !p || p.cloud === uid) continue;
      const bytes = new Uint8Array(await p.blob.arrayBuffer());
      const piece = (n: number) => Bytes.fromUint8Array(bytes.slice(n * PIECE, (n + 1) * PIECE));
      const pieces = Math.ceil(bytes.length / PIECE) - 1;
      for (let n = 1; n <= pieces; n++) await setDoc(pieceRef(id, n), { data: piece(n) });
      // The first piece goes last: once another device can see it, the rest is there too.
      await setDoc(ref(id), { data: piece(0), type: p.blob.type, createdAt: p.createdAt, ...(pieces > 0 && { pieces }) });
      await putPicture({ ...p, cloud: uid });
    }
  }

  function get(id: string): Promise<void> {
    if (!fetching.has(id)) {
      const job = (async () => {
        const snap = await getDocFromServer(ref(id));
        const d = snap.data();
        if (!d) throw new Error('This picture is not in the cloud yet');
        if (!/^image\/(webp|jpeg|png|gif)$/.test(d.type)) throw new Error('Not a picture');
        const parts = [new Uint8Array((d.data as Bytes).toUint8Array())];
        for (let n = 1; n <= Math.min(d.pieces ?? 0, MAX_PIECES); n++) {
          const more = (await getDocFromServer(pieceRef(id, n))).data();
          if (!more) throw new Error('Part of this picture is missing');
          parts.push(new Uint8Array((more.data as Bytes).toUint8Array()));
        }
        await putPicture({ id, blob: new Blob(parts, { type: d.type }), createdAt: d.createdAt, cloud: uid });
      })().finally(() => fetching.delete(id));
      fetching.set(id, job);
    }
    return fetching.get(id)!;
  }

  /** Sends, fetches and cleans up. Runs after the notes are in step. */
  async function run() {
    if (busy) {
      again = true;
      return;
    }
    busy = true;
    clearTimeout(retry);
    let left = 0;
    try {
      await send();
      const here = await savedIds();
      for (const id of usedIds()) {
        if (stopped) return;
        if (!here.has(id)) await get(id).catch(() => left++);
      }
      await cleanUp(remove);
    } catch (e) {
      console.warn('Pictures are not synced yet', e);
      left++;
    } finally {
      busy = false;
    }
    if (stopped) return;
    useCloud.setState({ pictures: left });
    if (again) {
      again = false;
      run();
    } else if (left) {
      retry = setTimeout(run, Math.min(300_000, 5000 * 2 ** tries++));
    } else {
      tries = 0;
    }
  }

  const online = () => {
    tries = 0;
    run();
  };
  window.addEventListener('online', online);
  setPictureFetcher(get);
  return {
    send,
    run,
    stop() {
      stopped = true;
      clearTimeout(retry);
      window.removeEventListener('online', online);
      setPictureFetcher(undefined);
      useCloud.setState({ pictures: 0 });
    },
  };
}
