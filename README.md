# Bütçe Takip

**Öğrenci:** Emirhan Topsakal — 250408034

**Ders:** BGP 201 Mobil Programlama — Dönem Projesi

## Projenin amacı

Gelir ve giderleri kategorilere göre kaydetmek, aylık bütçe limitlerini takip etmek ve finansal durumu grafiklerle incelemek için geliştirilmiş bir mobil uygulamadır.

## Özellikler

- E-posta ve şifreyle kayıt olma, giriş yapma ve güvenli oturumu sürdürme
- Gelir/gider işlemi ekleme, düzenleme, silme ve silinen işlemi geri alma
- İşlemleri not, kategori ve işlem türüne göre arama/filtreleme
- Kategori bazında aylık limit belirleme ve limit aşımını görüntüleme
- Gelir ve gider özetleri ile grafikler
- USD, EUR ve GBP için güncel kur bilgisi
- Sistem, açık ve koyu tema
- Firestore gerçek zamanlı senkronizasyonu, çevrimdışı değişiklik kuyruğu ve yeniden bağlantıda otomatik eşitleme

## Kullanılan teknolojiler

- React Native, Expo SDK 58 ve TypeScript
- React Navigation (Stack ve Bottom Tabs)
- Firebase Authentication ve Cloud Firestore
- Frankfurter API
- AsyncStorage, date-fns ve react-native-gifted-charts
- Expo Network (bağlantı durumunu izleme)

## Kurulum

1. Depoyu klonlayıp proje klasörüne geçin.
2. Bağımlılıkları yükleyin:

   ```sh
   npm ci
   ```

3. `.env.example` dosyasını `.env` olarak kopyalayın ve Firebase Web uygulamanızın değerlerini girin. `.env` dosyasını depoya eklemeyin.
4. Firebase Console'da **Authentication > Sign-in method** bölümünden **Email/Password** yöntemini etkinleştirin.
5. Firestore veritabanı oluşturun ve kökteki `firestore.rules` kurallarını Firebase Console üzerinden yayınlayın. CLI kullanıyorsanız `firebase login` sonrasında `npx firebase-tools deploy --only firestore:rules` komutunu çalıştırın.
6. Uygulamayı başlatın:

   ```sh
   npx expo start
   ```

## Firebase veri modeli

Her kullanıcının verileri kendi UID'si altında saklanır:

- `users/{uid}/transactions/{transactionId}`
- `users/{uid}/categories/{categoryId}`
- `users/{uid}/budgets/{categoryId}`
- `users/{uid}/metadata/schema`

Firestore kuralları yalnızca oturum açmış kullanıcının kendi UID'sine ait verilere erişmesine izin verir. İlk açılışta uygulama, eski `budgets/{uid}` dokümanını veya eski cihaz önbelleğini yeni koleksiyon yapısına taşır. Taşıma tamamlanınca eski Firestore dokümanı kaldırılır.

Çevrimdışı ekleme, düzenleme ve silme işlemleri kullanıcıya özel cihaz kuyruğuna yazılır. Bağlantı yeniden kurulduğunda kuyruk sırayla Firestore'a gönderilir; uygulama yeniden başlatılsa da bekleyen işlemler korunur. Eşitleme hatası ana ekranda bildirilir ve bağlantı geldikten sonra yeniden denenir.

## Dönem projesi gereksinimleri

- Beş sekmeli ekran ve ek Stack ekranları
- Stack ve Tab navigasyonu
- Context API ile paylaşılan uygulama durumu
- Doğrulamalı kimlik doğrulama ve işlem formları
- Harici REST API'den kur bilgisi
- Dinamik arama ve filtreleme içeren `SectionList`
- Firebase Authentication ve Firestore üzerinde kullanıcıya özel veri işlemleri

## Ekran görüntüleri ve demo

Uygulamadan alınan [giriş](./docs/screenshots/01-login.png), [kayıt](./docs/screenshots/02-register.png), [özet](./docs/screenshots/03-summary.png), [işlemler](./docs/screenshots/04-transactions.png), [bütçe](./docs/screenshots/05-budget.png) ve [rapor](./docs/screenshots/06-reports.png) ekranları `docs/screenshots/` klasöründedir. Tüm ekran görüntüleri Android emülatöründen alınmıştır; mockup değildir.

Demo akışı: kayıt/giriş → ana ekran özeti → gelir/gider ekleme → işlem arama/filtreleme → kategori bütçe limiti → grafikler → tema ve döviz ekranı.

2–3 dakikalık demo videosunu `docs/demo.mp4` konumuna ekleyin. Bu çalışma kopyasında video henüz bulunmuyor.

## Kontroller

```sh
npm run lint
npm test -- --runInBand
npx tsc --noEmit
```

## Yapay zekâ kullanım beyanı

Üretken yapay zekâdan uygulama geliştirme sürecinde hata ayıklama, kod inceleme ve dokümantasyon desteği almak için yararlanılmıştır. Uygulamanın son kontrolü, testlerin çalıştırılması ve teslim sorumluluğu proje yazarına aittir.
