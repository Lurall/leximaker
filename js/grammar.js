// Interactive Language Grammar & Reading Guides (DE · EN · RU)
// Gives learners instant Cyrillic reading, German gender suffix rules, and English CEFR cues.

export const GRAMMAR_GUIDES = {
  de: {
    title: 'ALMANCA HIZLI REHBER (ARTİKEL & HALLER)',
    subtitle: 'Renk kodlama kuralı: Mavi = der (eril) · Pembe = die (dişil) · Yeşil = das (nötr)',
    sections: [
      {
        heading: 'ARTİKEL EK KISAYOLLARI (%90 İSABET)',
        rows: [
          ['der (Mavi)', '-er, -ig, -ling, -ismus, -or (günler, aylar, mevsimler)'],
          ['die (Pembe)', '-ung, -heit, -keit, -schaft, -tion, -tät, -ie (çoğulların hepsi)'],
          ['das (Yeşil)', '-chen, -lein, -ment, -um, -nis, fiilden türeme isimler (das Essen)'],
        ],
      },
      {
        heading: '4 HAL TABLOSU (KASUS)',
        rows: [
          ['Nominativ (Kim?)', 'der · die · das · die (çoğul)'],
          ['Akkusativ (Kimi?)', 'den · die · das · die (sadece der → den değişir!)'],
          ['Dativ (Kime?)', 'dem · der · dem · den (+n)'],
          ['Genitiv (Kimin?)', 'des (+s) · der · des (+s) · der'],
        ],
      },
      {
        heading: 'ÖZEL HARFLER & OKUNUŞ',
        rows: [
          ['ä / ö / ü / ß', 'ä = açık e · ö = ö · ü = ü · ß = sert çift s (ss)'],
          ['ei vs ie', 'ei = "ay" (Zeit → zayt) · ie = uzun "i" (Liebe → libe)'],
          ['sch / ch / sp', 'sch = "ş" · sp/st başta = "şp/şt" (Stadt → ştat)'],
        ],
      },
    ],
  },
  ru: {
    title: 'RUSÇA KİRİL ALFABESİ & OKUMA REHBERİ',
    subtitle: '33 Kiril harfinin Türkçe okunuşu — 2 dakikada her kelimeyi okuyabilirsin',
    cyrillic: [
      ['А а', 'a'], ['Б б', 'b'], ['В в', 'v'], ['Г г', 'g'], ['Д д', 'd'], ['Е е', 'ye'],
      ['Ё ё', 'yo'], ['Ж ж', 'j'], ['З з', 'z'], ['И и', 'i'], ['Й й', 'y'], ['К к', 'k'],
      ['Л л', 'l'], ['М м', 'm'], ['Н н', 'n'], ['О о', 'o / a*'], ['П п', 'p'], ['Р р', 'r'],
      ['С с', 's'], ['Т т', 't'], ['У у', 'u'], ['Ф ф', 'f'], ['Х х', 'h'], ['Ц ц', 'ts'],
      ['Ч ч', 'ç'], ['Ш ш', 'ş'], ['Щ щ', 'şç'], ['Ъ ъ', 'sert'], ['Ы ы', 'ı'], ['Ь ь', 'yumuşak'],
      ['Э э', 'e'], ['Ю ю', 'yu'], ['Я я', 'ya'],
    ],
    sections: [
      {
        heading: 'ALTIN OKUMA KURALLARI',
        rows: [
          ['Vurgusuz О', 'Vurgu üzerinde değilse "a" gibi okunur (хорошо → haraşo).'],
          ['В, Н, Р, С, У', 'Latin harfine benzer ama farklıdır: В=v, Н=n, Р=r, С=s, У=u!'],
          ['Ь (Yumuşatma)', 'Önceki ünsüzü ince/yumuşak okutur (день → den’).'],
        ],
      },
    ],
  },
  en: {
    title: 'İNGİLİZCE A1 → C2 SEVİYE & KALIPLAR',
    subtitle: 'Günlük İngilizceden C2 akademik/edebi ustalığa geçiş haritası',
    sections: [
      {
        heading: 'CEFR SEVİYE FARKLARI',
        rows: [
          ['A1 – A2', 'Temel fiiller ve günlük isimler (good, big, fast, make).'],
          ['B1 – B2', 'Nüanslı fiiller ve bağlaçlar (achieve, although, resilient).'],
          ['C1 – C2', 'Keskin tek kelimelik ifade gücü (ubiquitous, equanimity, obfuscate).'],
        ],
      },
      {
        heading: 'TELAFFUZ TUZAKLARI',
        rows: [
          ['th (θ / ð)', 'Dil ucu dişler arasında hafif üfleme (think / this).'],
          ['Sessiz Harfler', 'kn- (know → no), wr- (write → rayt), -mb (climb → klaym).'],
          ['Vurgu Değişimi', 'İsimde ilk hece, fiilde ikinci hece (REcord vs reCORD).'],
        ],
      },
    ],
  },
};
