import { getApp, getApps, initializeApp } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Bazı Firebase sürümlerinin TypeScript tanımı bu React Native
// fonksiyonlarını göstermiyor, bu yüzden tipini kendimiz yazıyoruz.
type ReactNativeAuthExports = {
  getReactNativePersistence?: (storage: typeof AsyncStorage) => FirebaseAuth.Persistence;
  reactNativeLocalPersistence?: FirebaseAuth.Persistence;
};

function createAuth(): FirebaseAuth.Auth {
  const rn = FirebaseAuth as unknown as ReactNativeAuthExports;
  // Oturum bilgisini telefonda saklar, uygulama kapanınca çıkış yapılmaz
  const persistence =
    rn.reactNativeLocalPersistence ?? rn.getReactNativePersistence?.(AsyncStorage);
  try {
    return persistence
      ? FirebaseAuth.initializeAuth(app, { persistence })
      : FirebaseAuth.getAuth(app);
  } catch {
    // Kod yenilenirken auth zaten başlatılmış olur
    return FirebaseAuth.getAuth(app);
  }
}

export const auth = createAuth();
export const db = getFirestore(app);
