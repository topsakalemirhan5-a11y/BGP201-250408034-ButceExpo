export const MAX_AMOUNT = 10000000;
export const MAX_NOTE_LENGTH = 60;

// "125,50" veya "125.50" yazısını sayıya çevirir
export function parseAmount(text: string): number {
  return Number(text.trim().replace(',', '.'));
}

// Hata varsa Türkçe mesaj, yoksa null döndürür
export function validateAmount(text: string): string | null {
  const trimmed = text.trim();
  if (trimmed === '') {
    return 'Tutar girmelisin.';
  }
  if (!/^\d+([.,]\d+)?$/.test(trimmed)) {
    return 'Geçerli bir sayı gir (örnek: 125,50).';
  }
  if (/[.,]\d{3,}$/.test(trimmed)) {
    return 'En fazla 2 ondalık basamak girebilirsin.';
  }
  const value = parseAmount(trimmed);
  if (value <= 0) {
    return 'Tutar sıfırdan büyük olmalı.';
  }
  if (value > MAX_AMOUNT) {
    return 'Tutar çok büyük.';
  }
  return null;
}

export function validateNote(text: string): string | null {
  if (text.trim().length > MAX_NOTE_LENGTH) {
    return `Not en fazla ${MAX_NOTE_LENGTH} karakter olabilir.`;
  }
  return null;
}

export function validateCategory(categoryId: string, validIds: string[]): string | null {
  if (!categoryId || !validIds.includes(categoryId)) {
    return 'Bir kategori seçmelisin.';
  }
  return null;
}

export function validateName(text: string): string | null {
  const trimmed = text.trim();
  if (trimmed.length < 2) {
    return 'Ad en az 2 karakter olmalı.';
  }
  if (trimmed.length > 40) {
    return 'Ad en fazla 40 karakter olabilir.';
  }
  return null;
}

export function validateEmail(text: string): string | null {
  const trimmed = text.trim();
  if (trimmed === '') {
    return 'E-posta girmelisin.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return 'Geçerli bir e-posta gir.';
  }
  return null;
}

export function validatePassword(text: string): string | null {
  if (text === '') {
    return 'Şifre girmelisin.';
  }
  if (text.length < 6) {
    return 'Şifre en az 6 karakter olmalı.';
  }
  return null;
}

export function validatePasswordConfirm(password: string, confirm: string): string | null {
  if (confirm !== password) {
    return 'Şifreler aynı değil.';
  }
  return null;
}
