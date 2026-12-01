// Giriş yapmamış kullanıcının gördüğü ekranlar
export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

// Giriş yapmış kullanıcı: sekmelerin üstüne açılan ekranlar ve parametreleri
export type RootStackParamList = {
  Tabs: undefined;
  TransactionForm: { transactionId: string };
  Rates: undefined;
};

// Alt sekmeler
export type TabParamList = {
  Ozet: undefined;
  Islemler: undefined;
  Butce: undefined;
  Grafik: undefined;
  Ayarlar: undefined;
};
