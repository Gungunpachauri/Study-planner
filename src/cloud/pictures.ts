import { Bytes, deleteDoc, doc, type Firestore, getDocFromServer, setDoc } from 'firebase/firestore';
import { cleanUp, getPicture, putPicture, savedIds, setPictureFetcher, usedIds } from '../store/pictures';
import { useCloud } from './status';

/** Copies the pictures in notes to and from the cloud, each as its own document. */
export function syncPictures(db: Firestore, uid: string) {
  const ref = (id: string) => doc(db, 'users', uid, 'pictures', id);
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
      await setDoc(ref(id), { data: Bytes.fromUint8Array(new Uint8Array(await p.blob.arrayBuffer())), type: p.blob.type, createdAt: p.createdAt });
      await putPicture({ ...p, cloud: uid });
    }
  }

  function get(id: string): Promise<void> {
    if (!fetching.has(id)) {
      const job = (async () => {
        const snap = await getDocFromServer(ref(id));
        const d = snap.data();
        if (!d) throw new Error('This picture is not in the cloud yet');
        if (!/^image\/(webp|jpeg|png)$/.test(d.type)) throw new Error('Not a picture');
        const bytes = (d.data as Bytes).toUint8Array();
        await putPicture({ id, blob: new Blob([new Uint8Array(bytes)], { type: d.type }), createdAt: d.createdAt, cloud: uid });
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
      await cleanUp((id) => deleteDoc(ref(id)));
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
