import { create } from 'zustand';
import { cloudConfigured } from './config';

interface CloudStatus {
  /** The sync code has loaded and knows whether someone is signed in. */
  ready: boolean;
  user: { email: string } | null;
  status: 'off' | 'syncing' | 'synced' | 'error';
  error: string;
  /** Pictures still waiting to be sent or fetched. */
  pictures: number;
}

export const useCloud = create<CloudStatus>()(() => ({ ready: false, user: null, status: 'off', error: '', pictures: 0 }));

/** Firebase is big, so it loads separately and only when sync is set up. */
export const cloud = cloudConfigured ? import('./sync') : null;
cloud?.catch((e) => {
  console.error('Could not load sync', e);
  useCloud.setState({ status: 'error', error: 'offline' });
});
