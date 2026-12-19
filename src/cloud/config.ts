/**
 * Your Firebase web config (Firebase console → Project settings → Your apps).
 * These values are public by design: firestore.rules is what protects the data.
 * While apiKey is empty, sync is off and the app works on this device only.
 */
export const firebaseConfig = {
  apiKey: 'AIzaSyD6Sx-OR2iJaafz8oAANXNrRfQ2tnTxepc',
  authDomain: 'study-planner-21be5.firebaseapp.com',
  projectId: 'study-planner-21be5',
  appId: '1:523246895737:web:14698ef497a211a7c28aa8',
};

/**
 * Optional, for the AI in "Tell Mochi": the reCAPTCHA Enterprise site key used by App Check.
 * It is public too. While it is empty, the built-in reader is used instead.
 */
export const recaptchaKey = '';

export const cloudConfigured = firebaseConfig.apiKey !== '' && firebaseConfig.projectId !== '';
export const aiConfigured = cloudConfigured && recaptchaKey !== '';
