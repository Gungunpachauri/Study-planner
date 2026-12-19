import { Cloud, LogOut, RefreshCw, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { cloudConfigured } from '../../cloud/config';
import { cloud, useCloud } from '../../cloud/status';

const ERRORS: Record<string, string> = {
  'permission-denied': 'The cloud refused access. Check that the Firestore rules are published, then reload.',
  'resource-exhausted': 'Today’s free cloud limit is used up. Sync continues tomorrow.',
  'auth/unauthorized-domain': 'This web address is not allowed yet. Add it in Firebase → Authentication → Settings → Authorized domains.',
  'auth/operation-not-allowed': 'Google sign-in is not switched on in Firebase → Authentication.',
  'auth/popup-blocked': 'Your browser blocked the sign-in window. Allow pop-ups for this page and try again.',
  offline: 'Could not load sync. Check your internet, then reload.',
};

export function SyncCard() {
  const { ready, user, status, error, pictures } = useCloud();
  const [signInError, setSignInError] = useState('');
  const code = signInError || error;

  const signIn = async () => {
    setSignInError('');
    try {
      await (await cloud)?.signIn();
    } catch (e) {
      const c = (e as { code?: string }).code ?? 'unknown';
      if (c !== 'auth/popup-closed-by-user' && c !== 'auth/cancelled-popup-request') setSignInError(c);
    }
  };

  return (
    <section className="card data-row">
      <span className="badge mint"><Cloud size={20} strokeWidth={2.4} /></span>
      <div className="grow">
        <h3>Phone & laptop sync</h3>
        <p className="muted">
          {!cloudConfigured
            ? 'Not set up yet. See “Cloud sync” in the README.'
            : !user
              ? 'Sign in with the same Google account on each device to share one planner.'
              : `${user.email} · ${status === 'synced' ? (pictures ? `Synced, ${pictures} picture${pictures === 1 ? '' : 's'} still waiting` : 'Everything is synced') : status === 'error' ? 'Sync stopped' : 'Syncing…'}`}
        </p>
        {code && (
          <p className="sync-error"><TriangleAlert size={15} /> {ERRORS[code] ?? `Something went wrong (${code}). Reload to try again.`}</p>
        )}
      </div>
      {cloudConfigured &&
        (user ? (
          <div className="row wrap">
            {status === 'error' && <button onClick={() => location.reload()}><RefreshCw size={16} /> Reload</button>}
            <button onClick={async () => (await cloud)?.signOutCloud()}><LogOut size={16} /> Sign out</button>
          </div>
        ) : (
          <button className="primary" onClick={signIn} disabled={!ready}>Sign in with Google</button>
        ))}
    </section>
  );
}
