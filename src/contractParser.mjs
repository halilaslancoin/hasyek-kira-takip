/* -------------------------------------------------------------------------
   KİRA SÖZLEŞMESİ METİN AYRIŞTIRICI (saf fonksiyonlar)
   -------------------------------------------------------------------------
   DOM'a, PDF'e veya OCR motoruna bağlı değildir: eline düz metin alır ve
   sözleşme alanlarını çıkarır. Yazım/OCR hataları olsa dahi TC/Vergi No,
   telefon, ad-soyad/unvan, adres, tarih, kira bedeli, depozito ve IBAN
   bilgilerini yakalar.
   ------------------------------------------------------------------------- */

const OCR_RAKAM_DUZELTME = {
  O: "0",
  o: "0",
  Q: "0",
  q: "0",
  D: "0",
  I: "1",
  l: "1",
  i: "1",
  Z: "2",
  z: "2",
  S: "5",
  s: "5",
  G: "6",
  g: "6",
  B: "8",
  b: "8"
};

export const trSadelestir = (s) =>
  String(s || "")
    .replace(/[İIıi]/g, "i")
    .replace(/[Ğğ]/g, "g")
    .replace(/[Şş]/g, "s")
    .replace(/[Çç]/g, "c")
    .replace(/[Öö]/g, "o")
    .replace(/[Üü]/g, "u")
    .replace(/[Ââ]/g, "a")
    .replace(/[Îî]/g, "i")
    .replace(/[Ûû]/g, "u")
    .toLowerCase();

export const rakamNormalizeEt = (s) =>
  String(s || "").replace(/[OoQqDIliZzSsGgBb]/g, (ch) => OCR_RAKAM_DUZELTME[ch] ?? ch);

const ALAN_SIRASI = [
  // --- Taşınmaz bilgileri ---
  {
    key: "daire",
    etiketler: [
      /daire\s*numaras[il]?/,
      /daire\s*no/,
      /kat[il]?\s*[,.\-/]?\s*blok/,
      /blok\s*[-–/]?\s*daire/,
      /dairesi/
    ]
  },
  { key: "ilIlce", etiketler: [/il[il]?\s*\/\s*ilcesi?/, /il[il]?\s*ilce/] },
  { key: "adaParsel", etiketler: [/ada\s*\/?\s*parsel\s*no?/] },
  { key: "mahalle", etiketler: [/mahallesi/, /mah\.?\b/] },
  { key: "sokak", etiketler: [/cadde\s*\/\s*sokag[il]?/, /sokag[il]?/, /cadde/] },
  { key: "disKapiNo", etiketler: [/d[il]s\s*kap[il]?\s*no?/, /kap[il]\s*no?/] },
  {
    key: "cins",
    etiketler: [
      /kiralanan[in]{0,4}\s*cinsi/,
      /kiralanan\s*se[yi][il]?n\s*cinsi/,
      /cinsi/
    ]
  },

  // --- Kiraya veren (malik) ---
  {
    key: "malikAdi",
    etiketler: [
      /kiraya\s*verenin\s*ad[il]\s*soyad[il]\s*\/?\s*t\.?c\.?\s*kimlik\s*no/,
      /kiraya\s*verenin\s*ad[il]/,
      /kiraya\s*veren/,
      /kiralayan[in]{0,4}\s*ad[il]/
    ]
  },
  {
    key: "malikTel",
    etiketler: [
      /kiralayan[in]{0,4}\s*telefon\s*no/,
      /kiralayan[in]{0,4}\s*tel\.?\s*no/,
      /kiraya\s*veren[in]{0,4}\s*tel/,
      /tel\.?\s*no/
    ]
  },
  {
    key: "malikVergiNo",
    etiketler: [/kiralayan[in]{0,4}\s*vergi\s*no/, /kiraya\s*veren[in]{0,4}\s*vergi\s*no/]
  },
  {
    key: "malikAdres",
    etiketler: [
      /kiralayan[in]{0,4}\s*adresi/,
      /kiraya\s*verenin\s*ik[a]?metgah[il]/,
      /kiraya\s*verenin\s*adres/
    ]
  },

  // --- Kiracı ---
  {
    key: "kiraciAdi",
    etiketler: [
      /kirac[il]n[in]{0,3}\s*ad[il]\s*soyad[il]\s*\/?\s*t\.?c\.?\s*kimlik\s*no/,
      /kirac[il]\s*f[il]rma/,
      /kirac[il]\s*unvan[il]?/,
      /kirac[il]\b/
    ]
  },
  {
    key: "kiraciTel",
    etiketler: [
      /kirac[il]n[in]{0,3}\s*telefon\s*no/,
      /kirac[il]n[in]{0,3}\s*tel\.?\s*no/,
      /telefon\s*no/,
      /tel\.?\s*no/
    ]
  },
  {
    key: "kiraciTc",
    etiketler: [
      /kirac[il]n[in]{0,3}\s*t\.?c\.?\s*kimlik\s*\/\s*pasaport\s*no/,
      /kirac[il]n[in]{0,3}\s*t\.?c\.?\s*kimlik\s*no/,
      /kirac[il]n[in]{0,3}\s*vergi\s*no/,
      /t\.?c\.?\s*kimlik\s*no/,
      /vergi\s*no/,
      /kimlik\s*no/
    ]
  },
  {
    key: "kiraciAdres",
    etiketler: [/kirac[il]n[in]{0,3}\s*adresi/, /kirac[il]\s*adres/]
  },

  // --- Akit ve bedel ---
  {
    key: "akdinBaslangic",
    etiketler: [
      /akdin\s*baslang[il]c\s*tar[il]h[il]?/,
      /akdin\s*baslang[il]c/,
      /kiranin\s*baslang[il]c/
    ]
  },
  { key: "akdinSuresi", etiketler: [/akdin\s*suresi/, /kira\s*muddeti/] },
  {
    key: "yillikKira",
    etiketler: [
      /(?<!\d{1,2}\s)(?<!iki\s)(?<!uc\s)(?<!alti\s)yillik\s*kira\s*bedel[il]?/,
      /(?<!\d{1,2}\s)(?<!iki\s)(?<!uc\s)(?<!alti\s)yillik\s*kira/,
      /bir\s*senelik\s*kira\s*kars[il]l[il]g[il]?/,
      /bir\s*senelik\s*kira/
    ]
  },
  {
    key: "aylikKira",
    etiketler: [
      /(?<!\d{1,2}\s)(?<!alti\s)(?<!iki\s)(?<!uc\s)(?<!dort\s)(?<!bes\s)(?<!yedi\s)(?<!sekiz\s)(?<!dokuz\s)(?<!on\s)aylik\s*kira\s*bedel[il]?/,
      /(?<!\d{1,2}\s)(?<!alti\s)(?<!iki\s)(?<!uc\s)(?<!dort\s)(?<!bes\s)(?<!yedi\s)(?<!sekiz\s)(?<!dokuz\s)(?<!on\s)aylik\s*kira/,
      /bir\s*aylik\s*kira\s*kars[il]l[il]g[il]?/,
      /bir\s*aylik\s*kira/
    ]
  },
  {
    key: "odemeSekli",
    etiketler: [
      /kira\s*bedelinin\s*odeme\s*sekl[il]?/,
      /\w{0,12}\s*bedelinin\s*odeme\s*sekl[il]?/,
      /kiranin\s*ne\s*zaman\s*odenecegi/,
      /odeme\s*sekl[il]?/
    ]
  },
  {
    key: "iban",
    etiketler: [
      /kiranin\s*odenecegi\s*banka\s*ad[il]\s*ve\s*iban\s*numaras[il]?/,
      /nolu\s*iban/,
      /iban\s*numaras[il]?/,
      /iban/
    ]
  },
  {
    key: "kullanimSekli",
    etiketler: [
      /kiralanan[il]?\s*kullanim\s*sekl[il]?/,
      /kullanim\s*sekl[il]?/,
      /kiralananin\s*hangi\s*amacla\s*kullanilacag[il]?/
    ]
  },
  { key: "durum", etiketler: [/kiralanan[in]{0,4}\s*durumu/] },
  {
    key: "demirbaslar",
    etiketler: [
      /kiralananla\s*birlikte\s*tesl[il]m[\s\S]{0,120}?demirbaslar/,
      /kiralananla\s*birlikte\s*teslim/,
      /kiralananda\s*bulunan\s*demirbaslar/
    ]
  },
  {
    key: "kefil",
    etiketler: [
      /garantor\s*ve\s*musterek\s*muteselsil\s*kefilin[\s\S]{0,80}?adresi/,
      /garantor\s*ve\s*musterek\s*muteselsil\s*kefilin/,
      /muteselsil\s*borclu\s*ve\s*kefil/
    ]
  }
];

const FORM_SONU_ETIKETI = /genel\s*kosullar/;

export const OCR_BULUNAN_ANAHTARLAR = [
  "kiraciAdi",
  "kiraciTc",
  "kiraciTel",
  "aylikKira",
  "kiraBaslangic",
  "mahalle",
  "yillikKira",
  "daire",
  "blokDaire",
  "depozitoTutar"
];

const degerKirp = (metin, bas, son, { tekSatir = false } = {}) => {
  const hamSatirlar = String(metin || "").slice(bas, son).split("\n");
  const ilk = hamSatirlar.findIndex((sa) => sa.trim() !== "");
  let satirlar = ilk > 0 ? hamSatirlar.slice(ilk) : hamSatirlar;

  if (tekSatir) {
    satirlar = satirlar.length ? [satirlar[0]] : [];
  } else if (satirlar.length > 1) {
    satirlar = [
      satirlar[0],
      ...satirlar.slice(1).filter((sa) => {
        const kirp = sa.trim();
        if (!kirp) return false;
        if (kirp.startsWith("|")) return false;
        if (/\d/.test(kirp)) return true;
        return kirp.replace(/[^\p{L}\p{N}]/gu, "").length > 4;
      })
    ];
  }

  let ham = satirlar.join(" ").replace(/\|/g, " ").replace(/\s+/g, " ").trim();
  ham = ham.replace(/^[\s:.;,\-–—/|_]+/, "").trim();
  ham = ham.replace(/[\s|_]+$/, "").trim();
  ham = ham.replace(/[\s|_]+[A-ZİĞŞÇÖÜ]$/, "").trim();
  return ham.slice(0, 220);
};

export const sozlesmeSayisiniAl = (s) => {
  const m = String(s || "").match(/\d[\d.,\s]*\d|\d/);
  if (!m) return "";
  let t = m[0].replace(/\s/g, "");
  if (t.includes(",")) {
    t = t.replace(/\./g, "").replace(",", ".");
  } else {
    t = t.replace(/\.(?=\d{3}(\D|$))/g, "");
  }
  const n = Number(t);
  return Number.isFinite(n) && n > 0 ? String(Math.round(n)) : "";
};

export const sozlesmeTarihiniAl = (s) => {
  const m = String(s || "").match(/(\d{1,2})\s*[./\-]\s*(\d{1,2})\s*[./\-]\s*(\d{2,4})/);
  if (!m) return "";
  let yil = m[3];
  if (yil.length === 2) yil = "20" + yil;
  const ay = Number(m[2]);
  const gun = Number(m[1]);
  if (ay < 1 || ay > 12 || gun < 1 || gun > 31) return "";
  return `${yil}-${String(ay).padStart(2, "0")}-${String(gun).padStart(2, "0")}`;
};

export const sozlesmeTcAl = (s) => {
  const adaylar = String(s || "").match(/\b\d{10,11}\b/g) || [];
  if (!adaylar.length) return "";
  return adaylar.find((a) => !/^0?5\d{8,10}$/.test(a)) || adaylar[0];
};

export const sozlesmeIbanAl = (s) => {
  const duz = String(s || "")
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, "");
  const adaylar = duz.match(/TR[0-9A-Z]{24}/g) || [];
  if (!adaylar.length) return "";
  const rakamSayisi = (a) => (a.match(/\d/g) || []).length;
  const enIyi = adaylar.reduce(
    (x, y) => (rakamSayisi(y) > rakamSayisi(x) ? y : x),
    adaylar[0]
  );
  if (rakamSayisi(enIyi) < 20) return "";
  return (
    "TR" + enIyi.slice(2).replace(/[OQDILSBZG]/g, (c) => OCR_RAKAM_DUZELTME[c] || c)
  );
};

export const sozlesmeAdAl = (s) =>
  String(s || "")
    .replace(/\b\d+\b/g, " ")
    .replace(/[^\p{L}\s.'&-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);

const alanBul = (sade, etiketler, bas, son) => {
  let enIyi = null;
  for (const kaynak of etiketler) {
    const re = new RegExp(kaynak.source, "g");
    re.lastIndex = bas;
    const m = re.exec(sade);
    if (!m) continue;
    if (m.index >= son) continue;
    if (!enIyi || m.index < enIyi.bas) {
      enIyi = { bas: m.index, son: m.index + m[0].length };
    }
  }
  return enIyi;
};

const KIRACI_CAPA = [
  /kirac[il]n[in]{0,3}\s*ad[il]\s*soyad[il]/,
  /kirac[il]\s*f[il]rma/,
  /kirac[il]\b/
];
const TEK_SATIR_ALANLARI = new Set(["kiraciAdi", "malikAdi"]);

const bulunanAlanlariBul = (sade) => {
  const formSonu = sade.search(FORM_SONU_ETIKETI);
  const bolge = formSonu > 0 ? formSonu : sade.length;

  const kiraciCapa = alanBul(sade, KIRACI_CAPA, 0, bolge);
  const capaBas = kiraciCapa ? kiraciCapa.bas : 0;

  const bulunanlar = [];
  for (const { key, etiketler } of ALAN_SIRASI) {
    let yer;
    if (key === "malikTel") yer = alanBul(sade, etiketler, 0, capaBas);
    else if (key === "kiraciTel" || key === "kiraciTc") {
      yer = alanBul(sade, etiketler, kiraciCapa ? kiraciCapa.son : 0, bolge);
    } else yer = alanBul(sade, etiketler, 0, bolge);
    if (yer) bulunanlar.push({ key, bas: yer.bas, son: yer.son });
  }
  bulunanlar.sort((a, b) => a.bas - b.bas);
  return { bulunanlar, bolge };
};

export const bulunanEtiketler = (metin) => {
  if (!metin || !String(metin).trim()) return [];
  return bulunanAlanlariBul(trSadelestir(metin)).bulunanlar.map((a) => a.key);
};

export const blokDaireCoz = (s) => {
  const m = String(s || "").match(/([a-z])\s*[bdr]?\s*lok[^\d]{0,24}?(\d{1,4})/i);
  if (m) return { blokDaire: `${m[1].toUpperCase()} Blok ${m[2]}`, daireNo: m[2] };
  const d =
    String(s || "").match(/daire\s*[^\d]{0,8}(\d{1,4})/i) || String(s || "").match(/\d{1,4}/);
  return { blokDaire: "", daireNo: d ? d[1] || d[0] : "" };
};

const telefonAyir = (deger) => {
  const t = String(deger || "").trim();
  const ilkRakam = t.search(/\d/);
  if (ilkRakam < 0) return { ad: "", tel: "" };
  const kalan = t.slice(ilkRakam).trim();
  const telMatch = kalan.match(/^[+\d][\d\s()/\-]*/);
  const tel = telMatch ? telMatch[0].trim().replace(/\s*-\s*/g, " - ") : kalan;
  return { ad: t.slice(0, ilkRakam).trim(), tel };
};

const dosyaAdindanBlok = (dosyaAdi) =>
  String(dosyaAdi || "")
    .replace(/\.(pdf|jpe?g|png)$/i, "")
    .match(/([a-z])\s*blok\s*[^\d]{0,4}(\d{1,4})/i);

export const sozlesmeAlanlariniCikar = (metin, secenekler = {}) => {
  if (!metin || !String(metin).trim()) return {};
  const sade = trSadelestir(metin);
  const { bulunanlar, bolge } = bulunanAlanlariBul(sade);

  const ham = {};
  bulunanlar.forEach((alan, i) => {
    let bitis = bolge;
    for (let j = i + 1; j < bulunanlar.length; j++) {
      if (bulunanlar[j].bas >= alan.son) {
        bitis = bulunanlar[j].bas;
        break;
      }
    }
    ham[alan.key] = degerKirp(metin, alan.son, bitis, {
      tekSatir: TEK_SATIR_ALANLARI.has(alan.key)
    });
  });

  const depozitoAylik = (sade.match(/depozito\s*olarak\s*(\d+)\s*ayl[i]?k/) || [])[1] || "";
  const depozitoTutarHam =
    (sade.match(/(\d[\d.,]{2,})\s*[^\n]{0,50}?depozito/) || [])[1] || "";
  const odemeGunuMetni =
    sade.match(/her\s*ay[i]?n\s*(\d{1,2})(?:\s*[-–]\s*(\d{1,2}))?\s*\.?\s*gun/) ||
    sade.match(/her\s*ay[i]?n\s*(\d{1,2})/);
  const odemeGunu = odemeGunuMetni
    ? odemeGunuMetni[2]
      ? `${odemeGunuMetni[1]}-${odemeGunuMetni[2]}`
      : odemeGunuMetni[1]
    : "";

  const daireHam = ham.daire || "";
  const daireCozum = blokDaireCoz(daireHam);
  const dosyaBlok = dosyaAdindanBlok(secenekler.dosyaAdi);
  const malikTel = telefonAyir(ham.malikTel);
  const kiraciTel = telefonAyir(ham.kiraciTel);

  const kiraciAdi = sozlesmeAdAl([ham.kiraciAdi, kiraciTel.ad].filter(Boolean).join(" "));
  const kiraciTc =
    sozlesmeTcAl(ham.kiraciTc) ||
    sozlesmeTcAl(ham.kiraciAdi) ||
    sozlesmeTcAl(ham.kefil);

  const sonuc = {
    daire: daireHam,
    daireNo: daireCozum.blokDaire
      ? daireCozum.daireNo
      : dosyaBlok
      ? dosyaBlok[2]
      : daireCozum.daireNo,
    blokDaire:
      daireCozum.blokDaire ||
      (dosyaBlok ? `${dosyaBlok[1].toUpperCase()} Blok ${dosyaBlok[2]}` : ""),
    mahalle: ham.mahalle || "",
    ilIlce: ham.ilIlce || ham.mahalle || "",
    adaParsel: ham.adaParsel || "",
    sokak: ham.sokak || "",
    disKapiNo: (ham.disKapiNo || "").replace(/\D/g, "") || ham.disKapiNo || "",
    cins: ham.cins || "",
    malikAdi: sozlesmeAdAl([ham.malikAdi, malikTel.ad].filter(Boolean).join(" ")),
    malikTel: malikTel.tel,
    malikVergiNo: rakamNormalizeEt(ham.malikVergiNo || "").replace(/\D/g, ""),
    malikAdres: ham.malikAdres || "",
    kiraciAdi,
    kiraciTel: kiraciTel.tel,
    kiraciTc,
    kiraciAdres: ham.kiraciAdres || "",
    kiraBaslangic: sozlesmeTarihiniAl(ham.akdinBaslangic),
    akdinSuresi: ham.akdinSuresi || "",
    aylikKira: sozlesmeSayisiniAl(ham.aylikKira),
    yillikKira: sozlesmeSayisiniAl(ham.yillikKira),
    odemeSekli: ham.odemeSekli || "",
    odemeGunu,
    kullanimSekli: ham.kullanimSekli || "",
    durum: ham.durum || "",
    demirbaslar: ham.demirbaslar || "",
    kefil: ham.kefil || "",
    iban: sozlesmeIbanAl(metin) || sozlesmeIbanAl(ham.iban),
    depozitoAylik,
    depozitoTutar: sozlesmeSayisiniAl(depozitoTutarHam)
  };

  sonuc.kiraBedeli = sonuc.aylikKira || sonuc.yillikKira;
  return sonuc;
};

/**
 * Ayrıştırılan sözleşme alanlarını form state'ine eşler.
 * Bulunamayan alanları mevcut form değerinde tutar veya boş bırakır;
 * hiçbir zaman bugünün tarihini otomatik atamaz.
 */
export const formaDonustur = (veri, mevcutForm = {}) => {
  const v = veri || {};
  const adresBirlestir = [v.mahalle, v.sokak, v.disKapiNo ? `No:${v.disKapiNo}` : ""]
    .filter(Boolean)
    .join(" / ");

  return {
    ...mevcutForm,
    tasinmazNo: v.blokDaire || mevcutForm.tasinmazNo || "",
    mulkDetay:
      [v.daire, v.cins, v.durum].filter(Boolean).join(" - ") || mevcutForm.mulkDetay || "",
    ilIlceMahalle: v.ilIlce || v.mahalle || mevcutForm.ilIlceMahalle || "",
    kirayaVeren: v.malikAdi || mevcutForm.kirayaVeren || "",
    kiraciAdSoyad: v.kiraciAdi || mevcutForm.kiraciAdSoyad || "",
    kiraciTelefon: v.kiraciTel || mevcutForm.kiraciTelefon || "",
    kiraciTcNo: v.kiraciTc || mevcutForm.kiraciTcNo || "",
    kiraciAdres: v.kiraciAdres || adresBirlestir || mevcutForm.kiraciAdres || "",
    aylikKiraBedeli: v.aylikKira || v.kiraBedeli || mevcutForm.aylikKiraBedeli || "",
    yillikKiraBedeli: v.yillikKira || mevcutForm.yillikKiraBedeli || "",
    akdinBaslangicTarihi: v.kiraBaslangic || mevcutForm.akdinBaslangicTarihi || "",
    akdinSuresi: v.akdinSuresi || mevcutForm.akdinSuresi || "",
    depozito: v.depozitoTutar || mevcutForm.depozito || "",
    odemeSekli: v.odemeSekli || mevcutForm.odemeSekli || "",
    iban: v.iban || mevcutForm.iban || ""
  };
};

export const metinTemizle = (metin) =>
  String(metin || "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();