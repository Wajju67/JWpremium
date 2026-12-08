/**
 * J&W FIREBASE CONFIGURATION
 * ==========================
 * Connected to Firebase project: jwpremium-67b0b
 */

window.JW_FIREBASE_CONFIG = {
  apiKey: 'AIzaSyC9les7pN_Dg5vtfAI9EPpFlXRvaXNixQg',
  authDomain: 'jwpremium-67b0b.firebaseapp.com',
  projectId: 'jwpremium-67b0b',
  storageBucket: 'jwpremium-67b0b.firebasestorage.app',
  messagingSenderId: '1038230632025',
  appId: '1:1038230632025:web:4e5db96302c54da1032348',
  measurementId: 'G-H60B38KZG5',
};

window.isJWFirebaseConfigured = function isJWFirebaseConfigured() {
  const cfg = window.JW_FIREBASE_CONFIG;
  if (!cfg || typeof cfg !== 'object') return false;
  const required = ['apiKey', 'authDomain', 'projectId', 'appId'];
  return required.every((key) => {
    const val = String(cfg[key] || '').trim();
    return val.length > 0 && !val.startsWith('PASTE_YOUR_');
  });
};
