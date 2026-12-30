# LEXIMAKER — Kinetic Language Arena (DE · EN · RU)

Preymaker esintili karanlık obsidyen arayüzde, **%100 saf kodla** (sıfır dış paket, sıfır görsel/video indirmesi) üretilmiş **Almanca, İngilizce ve Rusça (A1 → C2)** interaktif kelime ve kart oyunu arenası.

## Özellikler
- **Sıfır Bağımlılık (0 MB paket):** Saf HTML5, CSS3, ES6 Modülleri, prosedürel Canvas 2D obsidyen tüy/dalga motoru ve Web Audio API prosedürel ses motoru.
- **360 Seçkin Kelime (A1 → C2):** Almanca (artikelli), İngilizce (fonetik ipuçlu) ve Rusça (Kiril + Latin okunuşlu) her dilde 6 CEFR seviyesi × 20 kelime.
- **4 İnteraktif Mini Oyun:**
  1. **3D Kitap Kartı:** Gerçek 3D sayfa çevirme animasyonu, kağıt hışırtısı sesi ve Web Speech API sesli telaffuz.
  2. **Eşleştirme Arenası:** Süreli Türkçe ↔ hedef dil kart matrisi ve kombo çarpanı.
  3. **Hızlı Düello:** 7.5 saniyelik refleks barı + `1-4` klavye kısayolları.
  4. **Harf Kırıcı:** Ekrandan tıklamalı Kiril / Almanca umlaut destekli anagram bulmacası.
- **Preymaker UI İmzaları:** Manyetik takip eden özel imleç (`KEŞFET` / `OYNA`), üst üste binen tam ekran dil perdeleri, 3D dikey silindirik seviye tamburu (`A1 → C2`) ve bıçak/perde sayfa geçişleri.
- **GitHub Pages Hazır:** Derleme adımı gerektirmez; repoyu GitHub’a yükleyip Pages’i açmak yeterlidir.

## Yerelde Çalıştırma
ES modülleri için klasörde basit bir yerel sunucu açın:
```bash
py -3 -m http.server 8090
```
Tarayıcıda `http://127.0.0.1:8090` adresini açın.
