# LEXIMAKER — Minecraft Temalı Yenileme & Anti-Slop Denetim Kaydı (`AUDIT.md`)

**Tarih:** 2026-12-31  
**Proje:** `C:\XD\leximaker` · `https://github.com/Lurall/leximaker` · `https://lurall.github.io/leximaker/`  
**Tamamlanan Denetim & İterasyon Turları:** 6 Tur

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

---

## Sıradaki 3 Somut İyileştirme Fikri (İleriki Turlar İçin)
1. Kalan 12 Rusça C2 örnek cümle MP3’ünü tamamlayarak gömülü Neural ses arşivini `708/720` → **`720/720`** (%100) yapmak.
2. Google Chrome remote debugging (`chrome://inspect/#remote-debugging`) açıldığında canlı masaüstü + mobil (`390×844`) ekran görüntülü piksel hizalama denetimi yapmak.
3. Oyunculara özel **Minecraft Özel Skin / Pelerin Önizleme Kartı** ve `C1–C2` için ek deyim/kalıp desteleri (`360 → 540` kelime) eklemek.

### Tek Komutluk Devam Promptu
> `C:\XD\leximaker\AUDIT.md` dosyasını oku; sıradaki 3 iyileştirmeyi (720/720 MP3 tamamlama, canlı Chrome masaüstü+mobil görsel QA ve 540 kelime genişlemesi) sırayla uygulayıp yeni checkpoint ile GitHub Pages'e gönder.
