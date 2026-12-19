const KEY = 'sm-reloaded-at';

/**
 * For parts of the app that load when first used. If a part is missing because
 * the site was updated while the app was open, this gets the new version by
 * reloading, at most once a minute. Only use it where nothing typed can be lost.
 */
export async function loadOrRefresh<T>(load: () => Promise<T>): Promise<T> {
  try {
    return await load();
  } catch (e) {
    if (navigator.onLine && Date.now() - Number(sessionStorage.getItem(KEY) ?? 0) > 60_000) {
      sessionStorage.setItem(KEY, String(Date.now()));
      location.reload();
      return new Promise(() => {}); // the page is going away
    }
    throw e;
  }
}

/** Saves every part of the app on this device, so all of it opens offline and during updates. */
export async function keepAppOffline() {
  try {
    const list: string[] = await (await fetch('./assets.json', { cache: 'no-cache' })).json();
    const cache = await caches.open('study-manager-v1');
    const want = new Set(list.map((f) => new URL(f, location.href).href));
    const have = new Set((await cache.keys()).map((r) => r.url));
    await Promise.all([...want].filter((u) => !have.has(u)).map((u) => cache.add(u)));
    // Remove old versions, but only when this page is itself the newest one.
    const mine = document.querySelector<HTMLScriptElement>('script[type=module][src]')?.src;
    if (mine && want.has(mine)) {
      await Promise.all([...have].filter((u) => /\/assets\/[^/]+\.(js|css)$/.test(u) && !want.has(u)).map((u) => cache.delete(u)));
    }
  } catch (e) {
    console.warn('Could not save the app for offline use', e);
  }
}
