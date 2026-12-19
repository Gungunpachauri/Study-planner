import '@fontsource-variable/baloo-2';
import '@fontsource-variable/quicksand';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './cloud/status';
import { Safe } from './components/Safe';
import { keepAppOffline } from './lib/load';
import { watchPictures } from './store/pictures';
import { followOtherTabs } from './store/tabs';
import './styles/index.css';

followOtherTabs();
watchPictures();
// Ask the browser not to clear the planner when the disk gets full.
navigator.storage?.persist?.().catch(() => {});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Safe
      fallback={
        <div className="crash">
          <h1>Oops, Mochi tripped over something</h1>
          <p>Your planner is safe. Reload to carry on.</p>
          <button className="primary lg" onClick={() => location.reload()}>Reload</button>
        </div>
      }
    >
      <App />
    </Safe>
  </StrictMode>,
);

// Offline support and "Add to Home screen" (only in the built app).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    await navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('No offline support here', e));
    keepAppOffline();
  });
}
