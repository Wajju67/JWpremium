export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyC9les7pN_Dg5vtfAI9EPpFlXRvaXNixQg',
  authDomain: 'jwpremium-67b0b.firebaseapp.com',
  projectId: 'jwpremium-67b0b',
  storageBucket: 'jwpremium-67b0b.firebasestorage.app',
  messagingSenderId: '1038230632025',
  appId: '1:1038230632025:web:4e5db96302c54da1032348',
  measurementId: 'G-H60B38KZG5',
};

export function isFirebaseConfigured(): boolean {
  return (
    Boolean(FIREBASE_CONFIG.apiKey) &&
    !FIREBASE_CONFIG.apiKey.startsWith('PASTE_YOUR_') &&
    Boolean(FIREBASE_CONFIG.projectId)
  );
}
