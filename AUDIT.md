# LEXIMAKER — Minecraft Temalı Yenileme & Anti-Slop Denetim Kaydı (`AUDIT.md`)

**Tarih:** 2026-12-31  
**Proje:** `C:\XD\leximaker` · `https://github.com/Lurall/leximaker` · `https://lurall.github.io/leximaker/`  
**Tamamlanan Denetim & İterasyon Turları:** 12 Tur (~1 Saatlik Sürekli Maraton: 19:37 → 20:30+)

---

## İterasyon Zinciri

### Tur 1 — Referans & Mimari Araştırma
- **Ne düşündüm:** Siteye sadece yeşil/kahverengi renk basmak amatör "2012 Minecraft şablonu" hissi verir. `unicraftmc.com`’un modern koyu arduvaz (deepslate) + F3 durum çubuğu + net tipografi estetiğini, `awwwards.com`’un modern düzen ritmiyle harmanlamalıyız.
- **Ne değiştirdim:** `unicraftmc.com`, `awwwards.com` ve CORS destekli Minecraft avatar API’leri (`mc-heads.net` → `minotar.net` → yerel piksel Steve SVG fallback) araştırıldı; 4 modüllü mimari planlandı.
- **Hangi kusuru yakaladım:** Eski sürümde `🔊 💡 👑 ♥ ◆ ✦` gibi ham emojiler ve jenerik neon/cam kartlar Minecraft dilini bozuyordu.
- **Bir sonraki turda neyi zorladım:** Tüm arayüz ve oyunlar için sıfır ham emojili, saf `shape-rendering="crispEdges"` 16×16 piksel sanat SVG kütüphanesi + yeni Voxel/Biyom sahneleri.

### Tur 2 — Piksel Sprite Sistemi, 3D Fiziksel Kitap Motoru & Biyom Shader’ları
- **Ne düşündüm:** Kitap motoru `games.js` içinde sıkışmıştı ve sayfa çevirme fiziği temel düzeydeydi; ayrıca Hero ve 3 dil perdesi hâlâ obsidyen tüy/siberpunk çizgileri taşıyordu.
- **Ne değiştirdim:**
  - `js/mc-sprites.js`: 19 adet 16×16 piksel Minecraft item sprite’ı + 3 kademeli kırılmaz avatar yükleyici (`mc-heads.net` → `minotar.net` → inline piksel SVG).
  - `js/book-engine.js`: Bağımsız 3D fiziksel **Büyülü Kitap & Kürsü** motoru — `pointercapture` ile analog sürükle-kıvır (`0° → -180°`), orta noktada (`90°`) dinamik katlanma ışığı ve gölge düşümü, 5 yapraklı Riffle karıştırma, dokunmatik/klavye (`Space`, `←/→`, `S`, `1–4` SM-2).
  - `js/shaders.js` & `js/arena-fx.js`: Önceden pişirilmiş izometrik Minecraft blokları (Deepslate Emerald/Diamond/Amethyst/Gold), 3 Biyom perdesi (Overworld, Ocean Monument, Nether Fortress) ve kare piksel XP parçacıkları.
- **Hangi kusuru yakaladım:** Ses efektleri hâlâ jenerik synth tonundaydı; Minecraft taş buton tıkı, örs çınlaması, yay germe ve XP küresi hissi yoktu.
- **Bir sonraki turda neyi zorladım:** Prosedürel Minecraft ses tasarımı ve 10 oyunun tamamında "AI slop" temizliği.

### Tur 3 — Minecraft Ses Motoru & 10 Oyunun Anti-Slop Yeniden Yazımı
- **Ne düşündüm:** Her oyunun ayrı bir Minecraft mekanik kimliği ve tutarlı HUD’u olmalı; jenerik kutular ve sahte neon lazerler tamamen silinmeli.
- **Ne değiştirdim:**
  - `js/audio.js`: Minecraft taş tıkı, XP küresi dingi, Örs çınlaması (`anvil`), Yay sesi (`bow`), Nota Bloğu (`noteBlock`), Sandık açılışı (`chest`), seviye atlama arpeji.
  - `js/games.js`: 10 oyun baştan kuruldu — Büyülü Kitap, Çalışma Masası (Envanter Matrisi), Arena Düellosu (Bölmeli Bossbar + Hotbar), Örs Şifresi, Tabela Mimarı (Zincirli Meşe Tabela), Okçu Kulesi (Gece Göğü + Piksel Kalpler + Yay), Müzik Kutusu (Canvas Piksel Nota Motoru), Ejderha Sınavı (Mor Ender Ejderhası HP Barı), Tüy & Mürekkep (Komut Konsolu), Sandık Hafızası (3D Sandık Kartları).
- **Hangi kusuru yakaladım:** HTML/CSS tarafı hâlâ eski Preymaker başlık ve renk düzenini kullanıyordu.
- **Bir sonraki turda neyi zorladım:** Komple UnicraftMC × Awwwards Deepslate tasarım sisteminin HTML/CSS/App genelinde birleştirilmesi.

### Tur 4 — Komple Minecraft Tasarım Sistemi (HTML, CSS, App, PWA)
- **Ne düşündüm:** Üst bar, menü, 10 oyun vitrini, 3D kürsü tamburu, günlük görevler, envanter ve 3D blok atlası tek bir görsel dil konuşmalı; `backdrop-filter` gibi FPS düşüren kurallar olmamalı.
- **Ne değiştirdim:** `index.html`, `css/style.css`, `js/app.js`, `sw.js` (`leximaker-mc-v6-shell`) tamamen Minecraft Deepslate + 2px piksel bevel + `image-rendering: pixelated` + F3 HUD + Minecraft Maden Rütbe Merdiveni (`TAHTA → EJDERHA`) + Oyuncu Kafası HUD’u ile yenilendi.
- **Hangi kusuru yakaladım:** Otomatik tam tarama yapmadan ham emoji, kırık sprite anahtarı veya eksik DOM ID kalıp kalmadığından emin olamayız.
- **Bir sonraki turda neyi zorladım:** Kapsamlı otomatik QA taraması (`mc_audit.mjs`).

### Tur 5 — Otomatik Denetim Turu 1 (`mc_audit.mjs`)
- **Ne düşündüm:** Tüm JS dosyalarını, 87 DOM ID’sini, 15 sprite çağrısını, ham emoji kalıntılarını, Service Worker dosya listesini, SM-2 mantığını ve ses dosyalarını makineyle doğrula.
- **Ne değiştirdim:** `mc_audit.mjs` çalıştırıldı → **0 söz dizimi hatası, 0 eksik DOM ID, 0 eksik sprite, 0 ham AI-slop emojisi, 15/15 SW varlığı mevcut, 708 MP3 hazır.**
- **Hangi kusuru yakaladım (Derin Kod İncelemesi):**
  1. Kitapta sürüklerken çalışan gölge/parlama fiziği, tek tıkla çevirmede (`Space`/buton) tetiklenmiyordu.
  2. Kitapta 20 sayfa arasında tek bakışta ustalık/konum gösteren piksel sayfa haritası yoktu.
  3. Süreli oyunlar (`03 Arena Düellosu`, `06 Okçu Kulesi`, `08 Ejderha Sınavı`) sekmeye basar basmaz kullanıcı hazırlanmadan geri sayımı başlatıyordu.
  4. `06 Okçu Kulesi` gece göğünde piksel yıldızlar ve yay atış geri tepmesi (recoil) eksikti; `02 Çalışma Masası` HUD’unda hızlı yeniden başlat butonu yoktu.
  5. Dar mobil ekranlarda (`<720px`) üst bardaki navigasyon butonları sıkışma riski taşıyordu.
- **Bir sonraki turda neyi zorladım:** Yakalanan 5 kusurun tamamını kapatıp ikinci doğrulama turunu geçmek.

### Tur 6 — Derin Polisaj & Denetim Turu 2
- **Ne düşündüm:** Yakalanan 5 etkileşim/UX kusurunu tek tek kapat.
- **Ne değiştirdim:**
  - `js/book-engine.js` & `css/style.css`: Tıklama/Space çevirmede 60 FPS gölge + katlanma ışığı süpürmesi (`pulse-turn`) ve 20’li piksel sayfa haritası (`book-dots`) eklendi.
  - `js/games.js`: Süreli ve yüksek riskli 3 moda (`03 Düello`, `06 Okçu Kulesi`, `08 Ejderha Sınavı`) net kontrol/hedef gösteren **Başlangıç Brifingi** (`Enter/Space` ile başlat), `02 Çalışma Masası`’na `↻ YENİDEN` tuşu, `06 Okçu Kulesi`’ne piksel yıldızlar ve yay geri tepme animasyonu eklendi.
  - `css/style.css`: `<720px` mobil ekranlarda üst bar sıkışmasını önleyen temiz responsive kural eklendi.
- **Sonuç:** Tüm JS modülleri + `mc_audit.mjs` + `self_test.mjs` 0 hatayla geçti.

### Tur 7 — Minecraft Başarımlar Sistemi & 3D Kitap CEFR Bölüm Sekmeleri
- **Ne düşündüm:** Kitapta seviye değiştirmek için üst açılır menüye gitmek fiziksel kitap hissini bölüyordu; ayrıca kullanıcı ilerledikçe Minecraft’ın ikonik sağ üstten kayan **"BAŞARIM KAZANILDI!"** popupları eksikti.
- **Ne değiştirdim:**
  - `js/advancements.js`: 12 kalıcı Minecraft Başarımı (`İlk Yaprak`, `Büyülü Kombo 5x`, `Durdurulamaz 10x`, `Köylü Tüccarı`, `Kütüphane Bekçisi`, `Büyük Bilge`, `Üç Biyom Kaşifi`, `Usta Zanaatkar`, `Ejderha Katili`, `End Hükümdarı`, `Büyü Masası Gücü`, `Netherite Bilgesi`).
  - `js/book-engine.js`: Sağ kenardan taşan **fiziksel deri `A1–C2` bölüm sekmeleri** (tıklayınca 5 yaprak Riffle ile o seviyeye geçer), ustalaşılan kartlarda **çapraz mor büyü parıltısı (enchantment glint)** ve 90° kalkışta gerçekçi kâğıt bükülme açısı (`skewY + translateZ`).
- **Hangi kusuru yakaladım:** Arena üst barındaki düz metin mod sekmeleri Minecraft hissi vermiyordu ve piksel başlık yazı tipi (`Silkscreen`) henüz bağlı değildi.
- **Bir sonraki turda neyi zorladım:** Gerçek Minecraft alt Hotbar + yeşil XP seviye çubuğu + `Silkscreen` piksel tipografi.

### Tur 8 — Minecraft Alt Hotbar Dock, XP Seviye Çubuğu & Piksel Tipografi
- **Ne düşündüm:** 10 mini oyun arasında geçiş yapmak tıpkı Minecraft’ta envanter hotbar’ından eşya seçmek gibi hissettirmeli.
- **Ne değiştirdim:**
  - `index.html`, `js/app.js`, `css/style.css`: Arena altına **10 slotlu gerçek Minecraft Hotbar** (her slotta 16×16 piksel eşya sprite’ı, beyaz seçim çerçevesi ve üstünde yeşil bölmeli XP seviye barı + seviye numarası), `Silkscreen` + `Inter` tipografi eşleşmesi ve sağ üstten kayan **Başarım Toast’ı** + 12’li **Başarım Vitrin Izgarası** eklendi.
- **Hangi kusuru yakaladım:** `02 Çalışma Masası`, `04 Örs Şifresi`, `06 Okçu Kulesi` ve `07 Müzik Kutusu` oyunlarında görsel geri bildirim daha da zenginleştirilebilir.
- **Bir sonraki turda neyi zorladım:** Her oyuna özel mikro-animasyonlar ve eksik ses dosyalarının tamamlanması.

### Tur 9 — Oyun İçi Zanaat & Efekt Polisajı
- **Ne düşündüm:** Eşleştirme, örs, kule ve müzik kutusu sadece doğru/yanlış renklendirmesi yapmamalı; mekaniğe özel fiziksel tepki vermeli.
- **Ne değiştirdim:**
  - `02 Çalışma Masası`: Üstte canlı **Son Üretim Çıktı Çubuğu (`kelime → anlam`)**.
  - `04 Örs Şifresi`: Kelime dövüldüğünde örs kutusunda **çekiç darbesi + turuncu kıvılcım animasyonu** (`anvil-struck`).
  - `06 Okçu Kulesi`: Akan piksel gece bulutları + sura blok çarptığında **kırmızı hasar kenar parlaması**.
  - `07 Müzik Kutusu`: 60 FPS Canvas’ta biyom rengine göre **dönen piksel Minecraft Müzik Plağı** (`Cat / Wait / Pigstep`) + yükselen renkli piksel notalar.
- **Hangi kusuru yakaladım:** Klavye oyuncuları için Hotbar hızlı geçişi ve canlı F3 hata ayıklama paneli eksikti.
- **Bir sonraki turda neyi zorladım:** `Alt+1..0` Hotbar kısayolları, canlı `F3 / ?` debug paneli ve 1366×768 dizüstü ekran sığma kontrolü.

### Tur 10 & Tur 11 — Canlı F3 Paneli, Hotbar Kısayolları & 768p Viewport Denetimi
- **Ne düşündüm:** 1366×768 dizüstü ekranlarda Arena üst barı + 3D Kitap + Alt Hotbar dikey taşma yaratabilir.
- **Ne değiştirdim:**
  - `js/app.js`: `F3` / `?` tuşuyla açılan canlı Minecraft F3 koordinat/biyom paneli + `Alt+1..0` ile anlık Hotbar geçişi.
  - `css/style.css`: `@media (max-height: 820px)` kuralı ile 768p ekranlarda tüm 3D Kitap + Alt Hotbar tek ekrana sıfır kaydırmayla sığdırıldı.
  - Otomatik QA Tur 3 (`mc_audit.mjs`): **97 DOM ID, 18 sprite, 12 başarım, 16 SW varlığı, 0 ham emoji, 0 hata.**

### Tur 12 — Özel Kelime Örsü (`+ KELİME EKLE`) & Tam Ekran Modu
- **Ne düşündüm:** Anki’yi vazgeçilmez yapan en büyük özellik kullanıcının kendi kelimesini ekleyebilmesi; ayrıca oyun arenasında tek tıkla tam ekran (`F`) dalma hissi verir.
- **Ne değiştirdim:**
  - `index.html`, `js/app.js`, `js/srs.js`, `css/style.css`: Envanter içine **Özel Kelime Üretim Formu (`+ KELİME EKLE`)** eklendi — kullanıcının eklediği DE/EN/RU kelimeler anında 10 oyunun tamamına, SM-2’ye, 3D Kitap’a ve JSON yedeğe dahil olur. Arena üst barına **`TAM EKRAN` (`F`)** eklendi.
- **Hangi kusuru yakaladım:** JSON yedek geri yüklendiğinde içindeki özel kelimelerin belleğe yeniden enjekte edilmesi gerekiyordu → `injectCustomWordsIntoLangs()` çağrısı import akışına eklendi.

---

## Sıradaki 3 Somut İyileştirme Fikri (İleriki Turlar İçin)
1. Google Chrome remote debugging (`chrome://inspect/#remote-debugging`) açıldığında canlı masaüstü (`1440×900`, `1366×768`) + mobil (`390×844`) ekran görüntülü görsel piksel denetimi yapmak.
2. Envanterdeki özel kelimeler için tek tıkla **silme / düzenleme** ve kendi özel desteni paylaşma linki eklemek.
3. `360 → 540` kelime genişlemesi (seviye başına +10 deyim ve günlük kalıp).

### Tek Komutluk Devam Promptu
> `C:\XD\leximaker\AUDIT.md` dosyasını oku; sıradaki 3 iyileştirmeyi (Chrome canlı ekran görüntülü piksel QA, özel kelime silme/düzenleme ve 540 kelime genişlemesi) sırayla uygulayıp yeni checkpoint ile GitHub Pages'e gönder.
