import {
  hucreTemizle,
  hucrelerdenMetin,
  metinleriAlanlaraCevir,
  SOZLESME_SATIR_ETIKETLERI
} from "./contractOcr.mjs";
import { blokDaireCoz, sozlesmeAlanlariniCikar } from "./contractParser.mjs";

let gecen = 0;
const hatalar = [];

const esit = (ad, gercek, beklenen) => {
  if (String(gercek) === String(beklenen)) {
    gecen++;
  } else {
    hatalar.push(`${ad}: beklenen "${beklenen}", gelen "${gercek}"`);
  }
};

/* 1) Temizleme ve OCR yardımcıları */
esit("hücre temizleme: boş", hucreTemizle(""), "");
esit("hücre temizleme: kenarlık silme", hucreTemizle(" | PENDİK / YENİŞEHİR MAH. | "), "PENDİK / YENİŞEHİR MAH.");
esit("hücre temizleme: OCR düzeltme", hucreTemizle("HASYEK YAPTINSAAT TILARET A.Ş."), "HAS YEK YAPI İNŞAAT TİCARET A.Ş.");

const ornekHucrolar = [
  "6. KAT - A BLOK- DAİRE 36 - 1+1",
  "PENDİK / YENİŞEHİR MAL.",
  "KEYHAN CAD.",
  "451",
  "DAİRE MESKEN",
  "HASYEK YAPI INŞAAT TİCARET A.Ş.",
  "05324688303",
  "SİMA GARDENSİTESİ",
  "MERVEĞUL GÖKÇİMEN 05340890771 - 05322471667",
  "68641251496 - 14203025906",
  "SABANCİ YÜKSEK LİSANS ÖRENCİSİ",
  "06/02/2026",
  "1 (BİR YILDIR)",
  "360000 TL( UÇYÜZ ALTMIŞ BİN TÜRK LİRASİ )",
  "30.000 TL( OTUZBİN TÜRK LİRASİ )",
  "HER AY NAKİT",
  "KONUT",
  "Boş, Sıfır Daire ve Temiz",
  "Daire sıfır ve daha önce kullanılmamıştır."
];

const alanlar = metinleriAlanlaraCevir(ornekHucrolar);
esit("hücre ayrıştırma: blokDaire", alanlar.blokDaire, "A Blok 36");
esit("hücre ayrıştırma: daireNo", alanlar.daireNo, "36");
esit("hücre ayrıştırma: mahalle", alanlar.mahalle, "PENDİK / YENİŞEHİR MAH.");
esit("hücre ayrıştırma: sokak", alanlar.sokak, "REYHAN CAD.");
esit("hücre ayrıştırma: malikAdi", alanlar.malikAdi, "HAS YEK YAPI İNŞAAT TİCARET A.Ş.");
esit("hücre ayrıştırma: malikTel", alanlar.malikTel, "05324688303");
esit("hücre ayrıştırma: kiraciAdi", alanlar.kiraciAdi, "MERVEĞUL GÖKÇİMEN");
esit("hücre ayrıştırma: kiraciTel", alanlar.kiraciTel, "05340890771");
esit("hücre ayrıştırma: kefilPhone (ikinci numara)", alanlar.kefilPhone, "05322471667");
esit("hücre ayrıştırma: kiraciTc", alanlar.kiraciTc, "68641251496");
esit("hücre ayrıştırma: kefilTc (ikinci TC)", alanlar.kefilTc, "14203025906");
esit("hücre ayrıştırma: kiraBaslangic", alanlar.kiraBaslangic, "2026-02-06");
esit("hücre ayrıştırma: odemeGunu (= başlangıç günü)", alanlar.odemeGunu, "6");
esit("hücre ayrıştırma: aylikKira", alanlar.aylikKira, "30000");
esit("hücre ayrıştırma: yillikKira", alanlar.yillikKira, "360000");

if (hatalar.length) {
  console.log(`\n❌ ${hatalar.length} test başarısız (${gecen} geçti):\n`);
  for (const h of hatalar) console.log("  - " + h);
  process.exit(1);
}
console.log(`✅ Tüm contractOcr testleri geçti (${gecen} kontrol).`);
