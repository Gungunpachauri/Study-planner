/**
 * Your Firebase web config (Firebase console → Project settings → Your apps).
 * These values are public by design: firestore.rules is what protects the data.
 * While apiKey is empty, sync is off and the app works on this device only.
 */
export const firebaseConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  appId: '',
};

export const cloudConfigured = firebaseConfig.apiKey !== '' && firebaseConfig.projectId !== '';
