/* ============================================================================
   Türkçe Sayı - Yazı Çevirici (Senet için)
   ============================================================================ */

const BİRLER = ["", "Bir", "İki", "Üç", "Dört", "Beş", "Altı", "Yedi", "Sekiz", "Dokuz"];
const ONLAR = ["", "On", "Yirmi", "Otuz", "Kırk", "Elli", "Altmış", "Yetmiş", "Seksen", "Doksan"];
const YÜZLER = ["", "Yüz", "İki Yüz", "Üç Yüz", "Dört Yüz", "Beş Yüz", "Altı Yüz", "Yedi Yüz", "Sekiz Yüz", "Dokuz Yüz"];
const BÜYÜKLER = ["", "Bin", "Milyon", "Milyar", "Trilyon"];

/**
 * 3'lü grupları Türkçe yazıya çevirir.
 * Örn: 123 -> "Yüz Ibirmi Üç"
 */
function üçlüGrupla(sayı) {
  const yüz = Math.floor(sayı / 100);
  const onlar = Math.floor((sayı % 100) / 10);
  const birler = sayı % 10;
  let yazı = "";
  if (yüz > 0) {
    yazı += YÜZLER[yüz] + " ";
  }
  if (onlar > 0) {
    yazı += ONLAR[onlar] + " ";
  }
  if (birler > 0) {
    yazı += BİRLER[birler] + " ";
  }
  return yazı.trim();
}

/**
 * Tam kısım Türkçe yazıya çevirir.
 * Örn: 1234567 -> "Bir Milyon İki Yüz Otuz Dört Bin Beş Yüz Altmış Yedi"
 */
function tamKısımYazıyaÇevir(sayı) {
  if (sayı === 0) return "Sıfır";
  const gruplar = [];
  let geçici = sayı;
  while (geçici > 0) {
    gruplar.push(geçici % 1000);
    geçici = Math.floor(geçici / 1000);
  }
  let sonuç = "";
  for (let i = gruplar.length - 1; i >= 0; i--) {
    const grup = üçlüGrupla(gruplar[i]);
    if (grup !== "") {
      if (i === 1 && gruplar[i] === 1) {
        sonuç += "Bin ";
      } else if (i > 0) {
        sonuç += grup + " " + BÜYÜKLER[i] + " ";
      } else {
        sonuç += grup + " ";
      }
    }
  }
  return sonuç.trim();
}

/**
 * Para tutarını Türkçe yazıya çevirir.
 * Örn: 1234.56 -> "Bin İki Yüz Otuz Dört Türk Lirası Elli Beş Kuruş"
 * Örn: 1000 -> "Bin Türk Lirası"
 */
export function paraYazıyaÇevir(tutar, paraBirimi = "Türk Lirası", kompakt = false) {
  const n = Number(tutar) || 0;
  const tamKısım = Math.floor(n);
  const kuruşKısmı = Math.round((n - tamKısım) * 100);

  let tamYazı = tamKısımYazıyaÇevir(tamKısım);
  if (kompakt) tamYazı = tamYazı.replace(/\s+/g, "");
  let sonuç = "";

  if (tamYazı === "Sıfır") {
    sonuç = "";
  } else {
    sonuç = tamYazı + " " + paraBirimi;
  }

  if (kuruşKısmı > 0) {
    let kuruşYazı = tamKısımYazıyaÇevir(kuruşKısmı);
    if (kompakt) kuruşYazı = kuruşYazı.replace(/\s+/g, "");
    if (sonuç) {
      sonuç += " " + kuruşYazı + " Kuruş";
    } else {
      sonuç = kuruşYazı + " Kuruş";
    }
  }

  if (!sonuç) sonuç = "Sıfır " + paraBirimi;
  return sonuç;
}

export function paraFormatı(tutar) {
  const n = Number(tutar) || 0;
  return n.toLocaleString("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}
