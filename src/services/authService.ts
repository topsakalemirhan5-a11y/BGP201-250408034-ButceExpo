import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { FirebaseError } from 'firebase/app';
import { auth } from './firebase';

// Firebase hata kodlarını Türkçe mesaja çevirir
export function getAuthErrorMessage(error: unknown): string {
  console.log('Auth hatası:', error);
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'auth/invalid-email':
        return 'E-posta adresi geçersiz.';
      case 'auth/email-already-in-use':
        return 'Bu e-posta ile zaten bir hesap var.';
      case 'auth/weak-password':
        return 'Şifre en az 6 karakter olmalı.';
      case 'auth/invalid-credential':
      case 'auth/user-not-found':
      case 'auth/wrong-password':
        return 'E-posta veya şifre hatalı.';
      case 'auth/too-many-requests':
        return 'Çok fazla deneme yapıldı. Biraz bekleyip tekrar dene.';
      case 'auth/network-request-failed':
        return 'İnternet bağlantını kontrol et.';
      default:
        return `Bir hata oluştu (${error.code}). Tekrar dene.`;
    }
  }
  if (error instanceof Error) {
    return `Bir hata oluştu: ${error.message}`;
  }
  return 'Bir hata oluştu. Tekrar dene.';
}

export async function registerUser(name: string, email: string, password: string): Promise<User> {
  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  await updateProfile(credential.user, { displayName: name.trim() });
  return credential.user;
}

export async function loginUser(email: string, password: string): Promise<User> {
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  return credential.user;
}

export function logoutUser(): Promise<void> {
  return signOut(auth);
}
