import { useBuddy } from './buddy';
import { useStore } from './store';

/**
 * The planner can be open in several tabs. When one saves, the others take over
 * its data, so an older tab can never write old data over newer changes.
 */
export function followOtherTabs() {
  window.addEventListener('storage', (e) => {
    if (!e.newValue) return; // removed, not changed
    if (e.key === useStore.persist.getOptions().name) useStore.persist.rehydrate();
    if (e.key === useBuddy.persist.getOptions().name) useBuddy.persist.rehydrate();
  });
}
