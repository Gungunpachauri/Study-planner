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

/**
 * Optional, for the AI in "Tell Mochi": the reCAPTCHA Enterprise site key used by App Check.
 * It is public too. While it is empty, the built-in reader is used instead.
 */
export const recaptchaKey = '';

export const cloudConfigured = firebaseConfig.apiKey !== '' && firebaseConfig.projectId !== '';
export const aiConfigured = cloudConfigured && recaptchaKey !== '';
