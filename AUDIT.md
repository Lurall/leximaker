# LEXIMAKER — Minecraft Temalı Yenileme & Anti-Slop Denetim Kaydı (`AUDIT.md`)

**Tarih:** 2026-12-31  
**Proje:** `C:\XD\leximaker` · `https://github.com/Lurall/leximaker` · `https://lurall.github.io/leximaker/`  
**Tamamlanan Denetim & İterasyon Turları:** 18 Tur (~1+ Saatlik Kesintisiz Maraton: 19:37 → 20:52)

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

### Tur 13 — Prosedürel 3D İzometrik Büyü Mabedi (Hero) & C418 Pentatonik Müzik Motoru
- **Ne düşündüm:** Hero sahnesi hâlâ yalnızca süzülen maden bloklarından oluşuyordu; ayrıca Minecraft’ın sakin atmosferini tamamlayan isteğe bağlı bir arka plan müziği yoktu.
- **Ne değiştirdim:**
  - `js/shaders.js`: Hero sahnesi **3D İzometrik Büyü Mabedi**’ne dönüştürüldü — Meşe Kitaplık çemberi, merkezi Obsidyen Büyü Masası, üstünde süzülen açık Büyülü Kitap ve kitaplardan masaya doğru akan Galaktik Alfabe rünleri (0 harici görsel, önceden pişirilmiş offscreen sprite + aura ile 0 byte/frame GC baskısı).
  - `js/audio.js`, `index.html`, `js/app.js`: Üst bara `MÜZİK: KAPALI/AÇIK` düğmesiyle açılan **0-byte C418 ilhamlı prosedürel pentatonik piyano/pad motoru** (`toggleAmbient()`) eklendi.
- **Hangi kusuru yakaladım:** Hero’daki mor büyü halesi her karede `createRadialGradient` oluşturuyordu; ayrıca `MÜZİK` açıldığında genel `SES` kapalıysa sessiz kalıyordu → hale offscreen canvas’a tek seferde pişirildi ve `toggleAmbient()` gerekirse sesi otomatik açacak şekilde düzeltildi.
- **Bir sonraki turda neyi zorladım:** Kelime hazinesini `360 → 540` benzersiz kelimeye genişletip sıfır kopya ve %100 Neural ses garantisi sağlamak.

### Tur 14 — 360 → 540 Kelime Genişlemesi & Çapraz Seviye Kopya Temizliği
- **Ne düşündüm:** Her dilde seviye başına 20 kelime yetmiyor; 30 kelimeye çıkarıp toplamda 540 kelimeye (DE 180 · EN 180 · RU 180) ulaşmalıyız.
- **Ne değiştirdim:** `data/de-extra.js`, `data/en-extra.js`, `data/ru-extra.js` (+180 kelime) oluşturuldu, `js/app.js` başlangıcında birleştirildi ve `sw.js` (`leximaker-mc-v8-shell`) önbelleğine eklendi.
- **Hangi kusuru yakaladım (Otomatik `check_540.mjs` Tarayıcısı):** İlk genişletmede EN (15) ve RU (23) tarafında — hatta orijinal temel dosyalardaki 3 kelimede (`en-c2-14`, `ru-b2-20`, `ru-c1-4`) — çapraz seviye kopyaları ve 2 küçük Rusça yazım hatası yakalandı. Tamamı taze, kopyasız kelimelerle değiştirildi → **540/540 benzersiz kelime, 0 kopya, 0 cloze regex kaçırması.**
- **Bir sonraki turda neyi zorladım:** Fiziksel kitap yığını derinliği, favori yıldızlama/deste sistemi ve CEFR Dünya Haritası.

### Tur 15 — Dinamik Kitap Sayfa Yığını, Favori Deste Sistemi & Görsel CEFR Dünya Haritası
- **Ne düşündüm:** Gerçek bir kitapta ilerledikçe sol sayfa yığını kalınlaşıp sağ yığın incelir; ayrıca öğrencinin yıldızladığı zor kelimeleri 10 oyunun tamamında ayrı deste olarak çalışabilmesi gerekir.
- **Ne değiştirdim:**
  - `js/book-engine.js`, `css/style.css`: Okuma konumuna göre genişleyen **dinamik sol/sağ parşömen sayfa yığını** (`codex-paper-edges-left`), **`FAVORİLE` düğmesi (`#book-fav`)** ve 30 noktalı haritada altın favori göstergesi (`.book-dot.is-fav`) eklendi.
  - `index.html`, `js/app.js`, `js/srs.js`: Arena üst barına **`FAV` deste filtresi** (yıldızlanan kelimelerle 10 oyunun tamamını oynama), Envanter’e **`★ FAVORİ` filtresi** ve kullanıcı eklediği özel kelimeler için **silme (`✕`) düğmesi**, 3D Kürsü altına tıklanabilir **Görsel CEFR Dünya Haritası (`A1 TAHTA → C2 NETHERITE`)** eklendi.
- **Hangi kusuru yakaladım:** `.codex-page` üzerindeki `overflow: hidden` kuralı yeni sol sayfa yığınını kesiyordu; ayrıca 3D Kürsü tekerlekle döndürüldüğünde Dünya Haritası’ndaki aktif sarı vurgu senkronize olmuyordu → `.codex-left { overflow: visible; }` ve `updateDrumTransforms()` içine harita senkronu eklendi.
- **Bir sonraki turda neyi zorladım:** 4 oyunda derin mekanik yükseltmeler + 16 Başarım sistemi.

### Tur 16 — Oyun Mekaniği Yükseltmeleri (Kişisel Rekorlar, Altın Elma, End Kristalleri, Atla) & 16 Başarım
- **Ne düşündüm:** Çalışma Masası’nda süre rekoru, Okçu Kulesi’nde duraklatma ve can kurtaran nadir blok, Ejderha Sınavı’nda End Kristalleri, Tüy & Mürekkep’te takılmayı önleyen Atla düğmesi oyunu gerçek oyun seviyesine çıkarır.
- **Ne değiştirdim:**
  - `js/games.js`:
    - `02 Çalışma Masası`: Kalıcı kişisel en iyi süre (`REKOR` + `★ YENİ KİŞİSEL REKOR`).
    - `06 Okçu Kulesi`: Duraklatma (`P` / düğme), Kule Rekoru ve can `< 3` iken %25 olasılıkla düşen **Altın Elma (`+1 CAN`)** bloğu.
    - `08 Ejderha Sınavı`: Bossbar üzerinde her 3 isabette bir kırılan **4 End Kristali**.
    - `09 Tüy & Mürekkep`: Doğruyu gösterip seslendiren **`ATLA →`** düğmesi.
  - `js/advancements.js`: Başarım sayısı `12 → 16`’ya çıkarıldı (`Örs Ustası`, `Elmas Koleksiyoncu`, `Hızlı Zanaatkar`, `Kule Efsanesi`).
- **Hangi kusuru yakaladım:** `games.js` içinde `_startDragonBossWithBrief` metodu iki kez tanımlanmıştı ve Altın Elma etiketinde ham `✦` sembolü kullanılmıştı → mükerrer metot silindi ve `✦` yerine 16×16 piksel `sprite('heart')` kondu.
- **Bir sonraki turda neyi zorladım:** 540 kelimenin tamamı için Neural MP3 sentezi ve tüm proje dosyalarında son sistem denetimi.

### Tur 17 & Tur 18 — 1080 Neural MP3 Sentezi, Derin Kod Denetimi & Canlı Yayın
- **Ne düşündüm:** Yeni eklenen 180 kelimenin (ve düzeltilen 3 temel kelimenin) tamamı da diğerleri gibi yerel Neural MP3 ile konuşmalı; ayrıca `manifest.json`, `arena-fx.js`, bildirim konumları ve 768p yerleşimi tek tek elden geçirilmeli.
- **Ne değiştirdim:**
  - `audio/`: Yeni 180 kelime + 180 örnek cümle + güncellenen 3 temel kelime için Microsoft Neural MP3’ler (`KatjaNeural`, `AriaNeural`, `SvetlanaNeural`/`DmitryNeural`) üretildi.
  - `manifest.json`: Eski Preymaker başlığı ve `#060608` renkleri Minecraft Edition + `#0b0e12` olarak güncellendi.
  - `js/arena-fx.js`: `setAccentHex()` büyük/küçük harf uyuşmazlığı (`#f59e0b` vs `#F59E0B`) düzeltilerek biyom bazlı Arena şok dalgası renkleri aktif edildi.
  - `css/style.css`: `.callout-toast` alt Minecraft Hotbar’ının üstüne (`bottom: 112px`) taşınarak çakışma giderildi; `1366×768` ve `<960px` mobil yerleşim kuralları sıkılaştırıldı.
  - `js/app.js`: F3 Profil kartlarına favori sayısı, Kule rekoru ve Çalışma Masası en iyi süresi eklendi.
- **Sonuç (`mc_audit.mjs` + `self_test.mjs`):** 111 DOM ID, 18 sprite, 16 başarım, 19 SW varlığı, 540 benzersiz kelime, 0 kopya, 0 ham emoji, 0 cloze regex kaçırması, 0 sözdizimi hatası.

### Tur 19 & Tur 20 — Gerçek Minecraft Asset Entegrasyonu, Canlı Bossbar’lar & 6 Katmanlı Kılıç Haritası
- **Ne düşündüm:** `assets/minecraft/` altındaki gerçek piksel dokuları (`textures/gui`, `textures/block`, `textures/item`) ve gerçek Minecraft `.ogg` seslerini zorla sıkıştırmadan, yalnızca estetikle %100 uyuşan seçkin varlıkları (`~120 KB`, `.gitignore` ile ham paket şişkinliğinden arındırılmış) piksel-keskin (`image-rendering: pixelated`) biçimde entegre edelim.
- **Ne değiştirdim:**
  - `css/style.css` & `js/games.js`: Gerçek `options_background.png` (Deepslate paneller/menü/harita), `widget/button.png` & `button_highlighted.png`, `hud/experience_bar_*.png`, `hud/hotbar_selection.png` (`::after` dış çerçeveyle sıfır etiket kırpılması), `toast/advancement.png` ve 4 gerçek başarım çerçevesi (`task/goal/challenge`), `boss_bar/pink_*.png` (Ender Ejderhası baş barı, `clip-path` ile sıfır esneme) ve `boss_bar/red_*.png` (Arena Düellosu Pillager Raid barı), `block/dark_oak_planks.png` (Tabela Mimarı & Sandık Hafızası).
  - `js/mc-sprites.js` & `js/app.js`: Gerçek 16×16 piksel item PNG’leri (`wooden/stone/iron/golden/diamond/netherite_sword.png`, `compass_00.png`, `experience_bottle.png`, `netherite_ingot.png`, `trident.png`, `spectral_arrow.png`, 9×9 `heart/full.png` & `container.png`); CEFR Dünya Haritası’na 6 gerçek maden kılıcı eklendi.
  - `js/audio.js`: Gerçek `random/click.ogg`, `block/open.ogg` ve `mob/endermen/portal.ogg` WebAudio `AudioBuffer` önbelleği + sıfır gecikmeli prosedürel fallback.
  - `sw.js` (`leximaker-mc-v13-shell`) & `.gitignore`: Yalnızca aktif 36 gerçek asset git’e ve offline PWA önbelleğine eklendi.
- **Headless Edge QA (1440×900 · 1366×768 · 390×844 Mobil):** 0 konsol hatası, 0 404/kırık görsel, 0 yatay taşma, aktif hotbar etiket kırpılması ve mobil hero okunabilirliği yakalanıp giderildi.

### Tur 21 & Tur 22 — Base64 URL Deste Paylaşım Linki & Yerel 2P Bölünmüş Ekran Arena Düellosu
- **Ne düşündüm:** `AUDIT.md`’deki sıradaki 2 yüksek etkili özelliği sıfır sunucu gereksinimiyle (tamamen yerel + offline PWA uyumlu) ekleyelim.
- **Ne değiştirdim:**
  - `index.html`, `js/app.js`: Envanter başlığına **`↗ PAYLAŞ`** düğmesi eklendi — favori ve özel kelimeleri UTF-8 güvenli Base64URL (`#deck=...`) bağlantısına kodlar; link açıldığında otomatik doğrulanıp kullanıcı envanterine birleştirilir (`history.replaceState` ile URL temizlenir).
  - `js/games.js`, `css/style.css`: `03 · Arena Düellosu` brifingine **`2P YEREL DÜELLO (1–4 vs 7–0) →`** eklendi — aynı klavyede **Oyuncu 1 (Elmas · `1–4`)** vs **Oyuncu 2 (Altın · `7–0`)** bölünmüş ekran kapışması, yanlış cevapta 900ms anti-spam kilitlenme ve 768p tek ekran sığma garantisi.
- **Headless Edge QA:** Base64 URL içe aktarma döngüsü (`#deck=...` → `localStorage` + `FAV 1` + özel kelime), 2P düello 1440×900 / 1366×768 / 390×844 ekran görüntüleri 0 hatayla doğrulandı.

### Tur 23 & Tur 24 — Öğrenme Gücü (0.75x Pitch-Koruma, DE Artikel Refleksi, Hata Avı) & Tam Red-Team QA
- **Ne düşündüm:** Telaffuz yavaşlatıldığında Neural MP3’lerin ses tonu bozulmamalı, Almanca yazma pratiğinde artikel (`der/die/das`) refleksi doğrudan çalıştırılmalı ve tüm proje bozuk `localStorage` + hatalı URL + spam tıklama stres testinden 0 hatayla geçmeli.
- **Ne değiştirdim:**
  - `js/audio.js`, `js/app.js`: `0.75x / 1.0x` tam oran + `audio.preservesPitch = true` ile doğal yavaşlatılmış Neural MP3 + aktif yeşil vurgu; Ana Sayfa Görev Panosuna **`HATA AVI (N) →`** hızlı başlatma ve zayıf kelime iyileştirme bildirimi.
  - `js/games.js`: `09 · Tüy & Mürekkep`’e renk kodlu tek tık **`der` · `die` · `das`** taş tuşları ve yalnızca yanlış artikel girildiğinde pedagojik `ARTİKEL DİKKAT!` uyarısı; `07 · Müzik Kutusu` Canvas’ındaki son Unicode `♪/♫` glifleri saf piksel `fillRect` nota parçacıklarına çevrildi.
  - `sw.js` (`leximaker-mc-v14-shell`): Tüm 57 PWA varlığı diskte doğrulandı.
- **Red-Team QA Sonucu:** 57/57 SW varlığı mevcut, 0 söz dizimi hatası, 0 `backdrop-filter`, 0 ham emoji/kırık glif, bozuk `localStorage` + bozuk `#deck=` kurtarma başarılı, 10 mod spam tıklama + 1440p/768p/390p mobil 0 konsol hatası, 0 404, 0 taşma.

### Tur 25, Tur 26 & Tur 27 — Biyom Dokuları, 10’lu Başarım Bento’su, 3D Atlas Derinlik Filtresi & Yağmur/Köylü Ses Motoru
- **Ne düşündüm:** Görsel QA’da henüz taranmamış Biyom perdeleri, 10’lu Bento vitrini, 3D Blok Atlası ve mobil 390px Kiril klavyesini inceleyip gerçek Minecraft dokusu + ses derinliği ekleyelim.
- **Ne değiştirdim:**
  - `css/style.css`: Biyom perdelerine gerçek `stone.png` (Overworld) ve `nether.png` (Nether Fortress) dokuları + `widget/button.png` CEFR seviye tuşları; 10’lu Bento kartlarına Deepslate dokusu ve hover’da altınlaşan gerçek `task_frame_unobtained/obtained.png` başarım çerçeveleri; `<560px` mobilde `Tüy & Mürekkep` formunu tam genişlikte dikey hizalama.
  - `js/arena-fx.js`: 540 kelimelik 3D Blok Atlası’na dinamik ön-yarımküre derinlik elemesi (`labelZ = 0.55`) ve yumuşak opaklık geçişi eklenerek kenar metin yığılması giderildi.
  - `js/games.js`: `09 · Tüy & Mürekkep` sanal Kiril/Almanca klavyesine tek elle silme için **`⌫ SİL`** taş tuşu eklendi.
  - `js/audio.js`, `js/app.js`, `sw.js` (`leximaker-mc-v15-shell`), `.gitignore`: Üst bar müzik düğmesi 3 moda (`KAPALI → C418 → YAĞMUR`) çıkarıldı (`ambient/weather/rain1.ogg` döngüsü), günlük görev tamamlanınca gerçek Köylü sesi (`mob/villager/idle1.ogg`) ve Örs’te piston darbesi (`tile/piston/out.ogg`) eklendi.
- **Headless Edge QA:** 9 ekran görüntüsü (Biyomlar, Bento, 3D Atlas, Çalışma Masası, Örs, Müzik Kutusu, 390px Kiril/Çalışma Masası) 0 konsol hatası, 0 404 ve 0 yatay taşmayla doğrulandı.

### Tur 28 & Tur 29 — Hata Avı Düzeltmesi, Kaçırılan Kelime Özeti, Ocean Prizmarin Dokusu & F3 Kısayolları
- **Ne düşündüm:** Ana sayfadaki `HATA AVI` düğmesinin `deckFilter` akışını hatasız bağlayalım, Arena Düellosu ve Ejderha Sınavı bitişinde kaçırılan kelimeleri doğrudan listeleyip tek tıkla Hata Avı’na gönderelim ve Ocean Monument perdesine prizmarin taş dokusu ekleyelim.
- **Ne değiştim:**
  - `js/app.js`: `openArena(lang, level, mode, filter)` ile `HATA AVI` düğmesindeki `deckMode` hatası giderildi; `onPracticeWeak` callback’i eklendi; F3 paneline `FAV`/`ZAYIF` sayacı ve `7–0 (2P)`/`F` kısayolları eklendi.
  - `js/games.js`, `css/style.css`: `03 · Arena Düellosu` ve `08 · Ejderha Sınavı` sonuç ekranlarına **Kaçırılan Kelimeler Özeti** + **`HATA AVINA BAŞLA →`** eklendi; Ocean Monument (`.biome-en`) perdesine prizmarin taş dokusu eklendi.
  - `sw.js` (`leximaker-mc-v16-shell`): 61/61 PWA varlığı, 0 statik sorun, 0 konsol hatası, 0 404 ve 0 taşmayla Red-Team QA geçti.

### Tur 30 & Tur 31 — Mobil 3D Kitap Çevirme & Modal Katman (`z-index`) P0 Düzeltmeleri + Sesli Kiril Tablosu
- **Ne yakaladım (Headless Edge Görsel QA):**
  1. `<960px` mobilde 3D Kitap tek sütuna düştüğünde `.codex-leaf` sol kenardan (`left center`) dönerek arka yüzü ekranın solundan dışarı fırlatıyordu.
  2. `.search-modal` (`z-index: 860`) ve `.f3-overlay` (`z-index: 840`), Arena modalının (`z-index: 880`) altında kalıyordu; Arena içinden `REHBER` veya `F3` açıldığında görünmüyordu.
- **Ne değiştirdim:**
  - `css/style.css`: `<960px` mobilde `.codex-leaf { transform-origin: center center; }` + `.codex-underpage { display: none; }` ile arka yüz yerinde döner; `.search-modal` (`z-index: 910`) ve `.f3-overlay` (`z-index: 940`) Arena üstüne çıkarıldı.
  - `js/app.js`, `css/style.css`: Rusça Rehber’deki 33 Kiril harfi tıklanınca sesli okunan etkileşimli Kiril ses tahtasına dönüştürüldü; rehber kapanışına gerçek `block/close.ogg` bağlandı.
  - `sw.js` (`leximaker-mc-v17-shell`): Tüm 61 varlık doğrulandı; 390px mobil kitap arka yüzü ve 1440p/390p Kiril rehberi ekran görüntüleriyle 0 hatada onaylandı.

### Tur 32 & Tur 33 — Örs Şifresi Tam Klavye Desteği & Okçu Kulesi Taş Sur + Uçan Spektral Ok
- **Ne düşündüm:** `04 · Örs Şifresi` masaüstünde yalnızca fareyle harf tıklamaya zorluyordu; ayrıca `06 · Okçu Kulesi` sur duvarı ve atış efekti gerçek Minecraft taş dokusu + uçan `spectral_arrow.png` okuyla çok daha canlı hissettirebilir.
- **Ne değiştirdim:**
  - `js/games.js`: `04 · Örs Şifresi`’ne tam fiziksel klavye yazımı + `Backspace` geri alma eklendi; `06 · Okçu Kulesi` `fireArrow()` içine hedefe dönüp uçan gerçek piksel `spectral_arrow.png` mermisi eklendi.
  - `css/style.css`: `.mc-parapet` gerçek `stone.png` taş duvar dokusuna yükseltildi.
  - `sw.js` (`leximaker-mc-v18-shell`): 61/61 PWA varlığı ve tam Red-Team QA 0 hatayla geçti.

### Tur 34 — 4 Sınav/Quiz Modunda Birleşik Kaçırılan Kelime Özeti, Tabela `Space` Ses Tekrarı & Sandık Hafızası Ses/Reset
- **Ne yakaladım:** `05 · Tabela Mimarı` ve `07 · Müzik Kutusu` yanlış cevap dalında `missedWords` tanımlanmamıştı; ayrıca `10 · Sandık Hafızası` kart çevirince seslendirmiyor ve kapanırken gerçek sandık kapanma sesi çalmıyordu.
- **Ne değiştirdim:**
  - `js/games.js`: `05 · Tabela Mimarı` ve `07 · Müzik Kutusu` sonuç ekranlarına **Kaçırılan Kelimeler Özeti** + **`HATA AVINA BAŞLA →`** eklendi (`ReferenceError` tamamen giderildi); Tabela’ya `Space` ile cümle dinleme kısayolu eklendi; `10 · Sandık Hafızası`’na hedef dil kartında otomatik Neural telaffuz, eşleşmeyen sandıkta gerçek `block/close.ogg` kapanış sesi ve HUD’a `↻ YENİDEN` düğmesi eklendi.
  - `sw.js` (`leximaker-mc-v19-shell`): 61/61 varlık + Red-Team QA 0 hatayla geçti.

### Tur 35, Tur 36 & Tur 37 — Büyülü Kitap Kısayolları/Ustalık Sayacı, Çalışma Masası `+30 XP` Pop & Erişilebilirlik (`:focus-visible` / Reduced Motion)
- **Ne düşündüm:** Klavye oyuncuları Büyülü Kitap’ta fareye dokunmadan cümle dinleyebilmeli (`E`), favorileyebilmeli (`V`) ve karıştırabilmeli (`R`); Çalışma Masası eşleşmede orta noktadan `+30 XP` yükselmeli; tüm arayüzde altın `:focus-visible` odağı ve `prefers-reduced-motion` desteği olmalı.
- **Ne değiştirdim:**
  - `js/book-engine.js`: `E` (örnek cümle ses), `V` (favori), `R` (5 yapraklı karıştırma) kısayolları + kürsü üst barında canlı `USTA X/30` sayacı eklendi.
  - `js/games.js`: `02 · Çalışma Masası` zümrüt bağının orta noktasından yükselen `+30 XP` pop animasyonu eklendi.
  - `css/style.css`: Altın piksel `:focus-visible` odak çerçevesi + `@media (prefers-reduced-motion: reduce)` kuralı eklendi.
  - `sw.js` (`leximaker-mc-v20-shell`): 61/61 varlık doğrulandı.

### Tur 38 — Kalıcı Ses & Telaffuz Hızı Tercihleri + 540 Kelime / 1080 MP3 Bütünlük Denetimi
- **Ne düşündüm:** Kullanıcının seçtiği `0.75x` yavaş telaffuz ve `SES: AÇIK/KAPALI` tercihi sayfa yenilendiğinde kaybolmamalı; ayrıca 540 kelime ve 1080 MP3 dosyasının tamamı sıfır eksiksiz doğrulanmalı.
- **Ne değiştirdim:**
  - `js/srs.js`, `js/app.js`: `state.prefs` (`soundEnabled`, `speechRate`) kalıcı olarak `localStorage`’a kaydedilip açılışta geri yükleniyor.
  - Veri & Ses Bütünlüğü: **540/540 benzersiz ID (0 kopya)** ve **1080/1080 Neural MP3 (0 eksik kelime/cümle sesi)** doğrulandı.
  - `sw.js` (`leximaker-mc-v21-shell`): 61/61 PWA varlığı + Red-Team QA 0 hatada.

### Tur 39 & Tur 40 — Mobil 390px Kitap Arka Yüzü SM-2 Sığdırma & `/` Hızlı Sözlük Kısayolu
- **Ne düşündüm:** 390×844 mobil ekranda 3D Kitap çevrildiğinde arka yüzdeki 4 SM-2 butonu da kaydırmasız görünmeli; ayrıca ana sayfada `/` tuşuyla 540 kelimelik Büyülü Sözlük anında açılmalı.
- **Ne değiştirdim:**
  - `css/style.css`: `<960px` mobilde `.codex-hardcover`, `.codex-left`, `.codex-marginalia`, `.codex-back` ve `.codex-quote` dikey ritmi sıkılaştırılarak 4 SM-2 butonu tek bakışta görünür hale getirildi.
  - `js/app.js`: Ana sayfada `/` hızlı sözlük kısayolu eklendi.
  - `sw.js` (`leximaker-mc-v22-shell`): 61/61 varlık doğrulandı.

### Tur 41 & Tur 42 — Mobil Duraklatma Menüsü Tam Araç Erişimi & PWA İkonu
- **Ne yakaladım (Headless Edge 390px Menü QA):** `<720px` mobilde üst bar butonları (`SÖZLÜK`, `ENVANTER`, `ATLAS`, `MÜZİK`, `SES`) gizlendiği için Duraklatma Menüsü’nde bu araçlara doğrudan erişim eksikti.
- **Ne değiştirdim:**
  - `index.html`, `js/app.js`: Duraklatma Menüsü (`#overlay-menu`) içine 2 sütunlu 8’li araç ızgarası (`Büyülü Sözlük`, `Envanter & Paylaş`, `3D Blok Atlası`, `3D Seviye Kürsüsü`, `Müzik: C418 / Yağmur`, `Ses: Aç / Kapat`, `Nick Değiştir`, `İlerlemeyi Sıfırla`) eklendi.
  - `manifest.json`: PWA kurulum ikonu olarak yerel `diamond_sword.png` eklendi.
  - `sw.js` (`leximaker-mc-v23-shell`): 61/61 varlık + Red-Team QA 0 hatada.

### Tur 43, Tur 44 & Tur 45 — %100 Gerçek Minecraft PNG Kuralı, `<select>` Beyaz Ok Temizliği & MOD 06: MOB KUŞATMASI (Survival Arena)
- **Ne düşündüm:** Tüm el yapımı SVG ve Canvas görsellerini silip yalnızca `assets/minecraft/` içindeki gerçek PNG’leri kullanalım; çirkin beyaz sistem `<select>` oklarını tamamen kaldıralım; Mod 06’yı yaklaşan gerçek Minecraft mobları + Büyülü Yay + Trident/TNT/Yemek ganimetleriyle tam bir **MOB KUŞATMASI** Survival Arenasına çevirelim.
- **Ne değiştirdim:**
  - `js/mc-sprites.js`: Tüm el yapımı SVG sprite’ları silindi; 10 Hotbar ikonu + tüm buton/kalp/mob/ganimet ikonları %100 gerçek `assets/minecraft/` PNG’lerine (`ef.png`, `cartography_table_top.png`, `diamond_sword.png`, `iron_pickaxe.png`, `oak_sign.png`, `bow.png`, `mg.png`, `ender_dragon_spawn_egg.png`, `debug_stick.png`, `chest.png`, `book.png` okları) bağlandı.
  - `css/style.css`: Tüm `<select>` açılır menülerde `appearance: none; color-scheme: dark;` + Minecraft taş buton dokusu + özel yeşil/altın piksel ok ile beyaz sistem kutusu tamamen kaldırıldı; Arena üst barındaki tüm HUD çipleri (`REHBER`, `FAV`, `SM-2`, `ZAYIF`, `DİL→TR`, `1.0x`, `TAM EKRAN`, `SERİ`, `XP`) gerçek `widget/button.png` taş butonlara dönüştürüldü; Tabela Mimarı gerçek `break/oak_sign.png` dokusuna geçirildi.
  - `js/shaders.js`: Hero sahnesindeki tüm el yapımı 3D kitaplık/masa çizimleri silinip gerçek `ef.png`, `cartography_table_top.png` ve yörüngede dönen 10 gerçek Minecraft eşya PNG’sine çevrildi (`imageSmoothingEnabled = false`).
  - `js/games.js`, `js/audio.js`, `index.html`, `js/app.js`, `js/advancements.js`: Mod 06 komple **MOB KUŞATMASI** oldu — merkezdeki oyuncu + gerçek animasyonlu Büyülü Yay (`bow.png` → `bow_pulling_2.png`), 4 kenardan yaklaşan 7 gerçek Minecraft mobu (Zombi, İskelet, Örümcek, Creeper, Pillager, Enderman, Blaze), komboyla büyüyen yay gücü (`GÜÇ I → BÜYÜLÜ II → ALEVLİ III`), tıklanabilir + kısayollu (`T/B/H`) **Trident Yıldırımı**, **TNT Patlaması** ve **Altın Havuç (+1 Can)** ganimetleri + gerçek `endermen/hit1.ogg`, `death.ogg`, TNT ve yıldırım sesleri.
  - `.gitignore` & `sw.js` (`leximaker-mc-v24-shell`): Tüm 90 aktif varlık git’e ve PWA önbelleğine alındı.

### Tur 46 — Headless Edge Piksel QA Düzeltmeleri (`trident.png`, `book.png` Ok Kırpma & Mobil `<select>`)
- **Ne yakaladım (Headless Edge 1440px & 390px Piksel QA):** `optifine/cit/items/11ch/trident.png` 16×256 dikey animasyon şeridi olduğu için 16×16 kutuda eziliyordu; `book.png` sayfa okunda sağdan 2px fazlalık vardı; 390px mobilde `<select>` oku metne yakındı.
- **Ne değiştirdim:**
  - `js/mc-sprites.js`, `.gitignore`, `sw.js` (`leximaker-mc-v25-shell`): Tek kare 16×16 `textures/item/trident.png` bağlandı, `book.png` ok kırpması `18×11px` yapıldı, mobil `.mc-select` `padding-right: 24px` ile ferahlatıldı.

### Tur 47 & Tur 48 — Sıfır Prosedürel Görsel Temizliği + MOB KUŞATMASI Hedeflenen Yay & Wither Boss Dalgası
- **Ne düşündüm:** Kalan tüm prosedürel/el yapımı görselleri (favicon SVG, `.brand-cube` CSS karesi, `shaders.js` `createVoxelSprite` biyom küpleri, 07 Müzik Kutusu kahverengi Canvas kutusu) gerçek Minecraft PNG’lerine geçirelim; Mob Kuşatması’na her moba benzersiz kelime, hedefe gerçek zamanlı dönen Büyülü Yay ve her yeni dalgada 2 canlı **WITHER BOSS** (garantili Trident/TNT düşüren) ekleyelim.
- **Ne değiştirdim:**
  - `index.html`, `css/style.css`: Favicon ve `.brand-cube` gerçek `ef.png` büyülü kitap PNG’sine geçti; Hero metnindeki son "Okçu Kulesi" ifadesi "Mob Kuşatması" olarak güncellendi; 390px mobilde `.callout-toast` şıkları örtmeyecek şekilde üst banda taşındı.
  - `js/shaders.js`: `createVoxelSprite` tamamen silindi (-109 satır); 3 Biyom Perdesi (`DE/EN/RU`) %100 gerçek Minecraft PNG’leriyle (`golden_carrot.png`, `ef.png`, `trident.png`, `diamond_sword.png`, `netherite_sword.png`, `ender_dragon_spawn_egg.png`) çiziliyor.
  - `js/games.js`, `js/mc-sprites.js`: 07 Müzik Kutusu gerçek `dark_oak_planks.png` + `mg.png` dokularına geçti; Mob Kuşatması’nda benzersiz aktif mob kelimeleri, hedefe dönen Büyülü Yay (`rotate(aimDeg)`), her yeni dalgada 2 HP’li **WITHER BOSS** (`wither_spawn_egg.png`) ve garantili silah ganimeti eklendi.
  - `.gitignore`, `sw.js` (`leximaker-mc-v26-shell`): Kullanılmayan `11ch/trident.png` çıkarıldı, `wither_spawn_egg.png` eklendi (91/91 varlık, 0 kırık PNG, 0 404, 0 konsol hatası, 0 taşma doğrulandı).

### Tur 49 & Tur 50 — 10 Mini Oyun + Modal Tam Piksel QA & Karanlık Minecraft Scrollbar Cilası
- **Ne yakaladım (Headless Edge 1440px & 390px Tüm Modlar & Modallar QA):** 10 mini oyunun tamamı (`01–10` + `03B 2P Düello`) 0 kırık PNG, 0 SVG, 0 404 ve 0 taşma ile geçti; ancak Envanter ve Büyülü Sözlük modallarının sağ kenarında varsayılan parlak beyaz Windows kaydırma çubuğu (scrollbar) koyu Deepslate panel üzerinde sırıtıyordu.
- **Ne değiştirdim:**
  - `css/style.css`: `html { color-scheme: dark; scrollbar-color: #3a4659 #0d1117; scrollbar-width: thin; }` ve özel koyu Minecraft taş `::-webkit-scrollbar` (hover zümrüt) stilleri eklendi — tüm beyaz sistem kaydırma çubukları tamamen kaldırıldı.
  - `sw.js` (`leximaker-mc-v27-shell`): Önbellek sürümü güncellendi; Red-Team QA + Tam Oynanış + Tüm Modlar QA 0 hatayla geçti.

### Tur 51 — Stüdyo Hero Yeniden Tasarımı, Gerçek Su Altı Ocean Monument Biyomu & 3D Büyülü Kitap Sayfa Çevirme + Dolu Sağ Sayfa
- **Ne düşündüm:** `C:\XD\Minecraft Site` (`3d-trim-forge`) referansıyla Ana Sayfa (Hero) boş siyah ekrandan çıkarılıp yaşayan 320×180 piksel-sanat Minecraft Overworld dünyasına dönüştürülsün; Biyom 02 (Ocean Monument) gri taş yerine gerçek su altı okyanus derinliği, ışık huzmeleri, Prizmarin tapınak, Sea Lantern, yosun, tropik balık, mercan ve kabarcıklarla kurulsun (Nether aynen korunsun); 3D Büyülü Kitap’ta sonraki/önceki sayfa geçişlerine fiziksel 3D sayfa çevirme animasyonu + ses eklensin ve çevrilen sağ sayfa asla boş kalmasın.
- **Ne değiştirdim:**
  - `js/shaders.js`, `css/style.css`: `3d-trim-forge` ilhamlı 320×180 nearest-neighbor yaşayan Minecraft Overworld (bloklu Ay, yıldızlar, bulutlar, dağlar, fenerli köy, meşaleler + üst solda başlıkla çakışmayan Büyülü Kitap kürsüsü ve 4 simetrik eşya) Hero’ya kuruldu; Hero sol/sağ bilgi kartları Deepslate çerçeveyle güçlendirildi. Biyom 01 Overworld sıcak gün batımı köyüne, Biyom 02 Ocean Monument gerçek su altı okyanus sahnesine (gri `stone.png` tamamen kaldırıldı) geçirildi; Biyom 03 Nether (`nether.png`) aynen korundu.
  - `js/book-engine.js`, `css/style.css`: `SONRAKİ YAPRAK →` / `← ÖNCEKİ YAPRAK` / `← →` / sayfa noktalarında gerçek 3D parşömen sayfa çevirme animasyonu (`.codex-turn-sheet.turn-next` / `turn-prev`) + `sfx.pageFlip()` eklendi. Çevrilmiş durumda sağ sayfa (`.codex-underpage.is-revealed`) dolu ve etkileşimli bir çalışma kartına dönüştürüldü (Örnek Cümle + Türkçe çeviri + `CÜMLEYİ DİNLE (E)` + SM-2 Durum/Tekrar/Kategori kutuları + `SONRAKİ` butonu); mobilde (390×844) arka yüz tek ekrana tam sığıyor.
  - `sw.js` (`leximaker-mc-v28-shell`): Headless Edge QA (`1440×900` + `390×844`) 0 konsol hatası, 0 404, 0 kırık PNG ve 0 taşmayla doğrulandı.

### Tur 52 — Lobi, 3D Blok Atlası, 1366×768 Laptop & 390×844 Mobil Hero Sıralama Cilası
- **Ne yakaladım (Headless Edge 390px Mobil Hero QA):** 390×844 mobil ekranda `.hero-left-meta` üstte kaldığı için ana `"Üç Biyom. On Zanaat. A1'den C2'ye."` başlığı ekranın alt kısmına itiliyordu.
- **Ne değiştirdim:**
  - `css/style.css`: `<960px` mobilde `.hero-right-headline { order: -1; }` ile ana başlık ve istatistik kartı en üste alındı, `.hero-left-meta` kompaktlaştırıldı.
  - `sw.js` (`leximaker-mc-v29-shell`): 1440px, 1366px ve 390px mobil QA 0 hatada doğrulandı.

---

## Sıradaki 3 Somut İyileştirme Fikri (İleriki Turlar İçin)
1. Tüm 10 mini oyunun (özellikle `02 Çalışma Masası`, `04 Örs Şifresi`, `05 Tabela Mimarı`, `08 Ejderha Sınavı`, `09 Tüy & Mürekkep`, `10 Sandık Hafızası` ve `03B 2P Düello`) 1440×900, 1366×768 ve 390×844 mobil ekranlarında tam piksel QA denetimi.
2. Envanter, Büyülü Sözlük, 3D Blok Atlası ve Dilbilgisi Rehberi modallarında mobil dokunmatik ergonomi ve karanlık Minecraft doku kontrastı denetimi.
3. Red-Team dayanıklılık testi (bozuk localStorage, spam tıklama, offline PWA, 60–144 FPS) ve final GitHub Pages doğrulaması.

### Tek Komutluk Devam Promptu
> `C:\XD\leximaker\AUDIT.md` dosyasını oku; sıradaki 3 iyileştirmeyi (canlı ekran görüntülü piksel QA, Base64 favori/özel deste paylaşım linki ve 2 oyunculu yerel düello modu) sırayla uygulayıp yeni checkpoint ile GitHub Pages'e gönder.
