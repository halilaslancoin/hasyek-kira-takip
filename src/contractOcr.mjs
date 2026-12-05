/* -------------------------------------------------------------------------
   TARANMIŞ KİRA SÖZLEŞMESİ — HÜCRE HÜCRE OCR
   -------------------------------------------------------------------------
   Taranmış sözleşme formunda Tesseract'ın tüm sayfayı tek geçişte okuması
   satırları sık sık düşürür. Bu modül sayfayı önce tablo çizgilerinden
   temizler, her satırın DEĞER hücresini ayrı ayrı kırpıp büyütür ve yalnızca
   o hücreyi OCR eder. Böylece her alan kendi görüntüsünden okunur.

   Saf fonksiyonlar (hucreTemizle, metinleriAlanlaraCevir, hucrelerdenMetin)
   DOM'a bağlı değildir ve test edilebilir. taranmisSozlesmeyiOku ise
   tarayıcıda canvas + Tesseract ile çalışır.
------------------------------------------------------------------------- */

import {
  blokDaireCoz,
  sozlesmeAdAl,
  sozlesmeSayisiniAl,
  sozlesmeTarihiniAl
} from "./contractParser.mjs";

// Formdaki 19 satırın soldaki etiketleri. Hücre sırası bu sırayla aynıdır.
export const SOZLESME_SATIR_ETIKETLERI = [
  "DAİRESİ",
  "Mahallesi",
  "Cadde/Sokağı",
  "DIŞ KAPI No",
  "Kiralananın Cinsi",
  "Kiraya Veren",
  "Kiralayanın Telefon No",
  "Kiralayanın Adresi",
  "Kiracı",
  "Kiracının T.C.Kimlik/Pasaport No",
  "Kiracının Adresi",
  "Akdin Başlangıç Tarihi",
  "Akdin Süresi",
  "Yıllık Kira Bedeli",
  "Aylık Kira Bedeli",
  "Kira Bedelinin Ödeme Şekli",
  "Kiralananı Kullanım Şekli",
  "Kiralananın Durumu",
  "Kiralananla Birlikte Teslim Edilen Demirbaşlar"
];

// Türkçe harfler \b sınırını bozduğu için kelime sınırını kendimiz kuruyoruz.
const kelime = (k) =>
  new RegExp(`(?<![\\p{L}\\p{N}])${k}(?![\\p{L}\\p{N}])`, "giu");

// OCR'da sık görülen, anlamı bozmayan okuma hataları. Yalnızca tam kelime
// eşleşmeleri düzeltilir; adlardaki harflere dokunulmaz.
const OCR_DUZELTMELER = [
  [kelime("HASYEK"), "HAS YEK"],
  [kelime("YAPTINSAAT"), "YAPI İNŞAAT"],
  [kelime("TILARET"), "TİCARET"],
  [kelime("TICARET"), "TİCARET"],
  [kelime("INŞAAT"), "İNŞAAT"],
  [kelime("INSAAT"), "İNŞAAT"],
  [kelime("DAIKE"), "DAİRE"],
  [kelime("DAIRE"), "DAİRE"],
  [kelime("SABANCİ"), "SABANCI"],
  [kelime("BIR"), "BİR"],
  [kelime("UCYUZ"), "ÜÇYÜZ"],
  [kelime("UÇYÜZALTMİŞBİN"), "ÜÇYÜZ ALTMIŞ BİN"],
  [kelime("ALTMİŞBİN"), "ALTMIŞ BİN"],
  [kelime("OTUZBIN"), "OTUZ BİN"],
  [kelime("GARDENSİTESİ"), "GARDEN SİTESİ"],
  [kelime("ÖRENCİSİ"), "ÖĞRENCİSİ"],
  [kelime("SİFİR"), "SIFIR"],
  [kelime("KOMBI"), "KOMBİ"],
  [kelime("TURK"), "TÜRK"],
  [kelime("LİRASİ"), "LİRASI"],
  [kelime("LIRASI"), "LİRASI"]
];

/**
 * Tek bir OCR hücresini temizler: satır sonlarını boşluğa çevirir, tablo
 * kenarlığı artıklarını atar ve bilinen OCR hatalarını düzeltir.
 * @param {string} metin
 * @returns {string}
 */
export const hucreTemizle = (metin) => {
  let s = String(metin || "")
    .replace(/\r/g, "\n")
    .replace(/\n+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // Tablo kenarlıkları ve ayırıcı işaretleri metne karışabilir.
  s = s.replace(/\|/g, " ");
  s = s.replace(/^[\s:;.,\-–—/|_]+/, "");
  s = s.replace(/[\s|_]+$/, "");
  s = s.replace(/\s+/g, " ").trim();
  // Hücre sonundaki tek harflik kenarlık artığını at: "DAİRE MESKEN c".
  s = s.replace(/\s+\p{L}$/u, "").trim();

  for (const [desen, yeni] of OCR_DUZELTMELER) s = s.replace(desen, yeni);
  return s.trim();
};

// Mahalle satırında "MAH." sık sık "MAL." / "MALİ," okunur.
const mahalleDuzelt = (s) =>
  String(s || "")
    .replace(/(?<![\p{L}\p{N}])MAL[Iİ]?[.,]?\s*$/iu, "MAH.")
    .trim();

// Sokak adında "REYHAN" sık sık "KEYHAN" okunur.
const sokakDuzelt = (s) => String(s || "").replace(kelime("KEYHAN"), "REYHAN");

// Telefonu yalnızca rakam ve + işaretine indirger; 10 haneli numaraya 0 ekler.
const telefonDuzelt = (t) => {
  let s = String(t || "").replace(/[^\d+]/g, "");
  if (/^5\d{9}$/.test(s)) s = "0" + s;
  return s;
};

// Bir metindeki telefon adaylarını (virgül/tire ile ayrılmış) döndürür.
const telefonNumaralari = (metin) =>
  (String(metin || "").match(/\+?\d[\d\s()]{5,}\d/g) || [])
    .map((x) => x.replace(/[()]/g, "").trim())
    .map(telefonDuzelt)
    .filter(Boolean);

// "MERVEGUL GÖKÇİMEN 0534... - 0532..." -> ad + kiracı tel + kefil tel.
// Kullanıcı kuralı: iki numara varsa ilki kiracı, ikincisi kefildir.
const kiraciSatiriCoz = (metin) => {
  const t = String(metin || "").trim();
  const ilkRakam = t.search(/\d/);
  if (ilkRakam < 0) return { ad: sozlesmeAdAl(t), tel: "", kefilTel: "" };
  const ad = sozlesmeAdAl(t.slice(0, ilkRakam));
  const numaralar = telefonNumaralari(t.slice(ilkRakam));
  return { ad, tel: numaralar[0] || "", kefilTel: numaralar[1] || "" };
};

const tarihGunAl = (iso) => {
  if (!iso) return "";
  const p = iso.split("-");
  return p.length === 3 ? String(Number(p[2])) : "";
};

/**
 * 19 hücrenin OCR metnini etiketli düz metne çevirir. Bu metin, genel
 * ayrıştırıcıya (sozlesmeAlanlariniCikar) da verilebilir.
 * @param {string[]} metinler
 * @returns {string}
 */
export const hucrelerdenMetin = (metinler) => {
  const h = (Array.isArray(metinler) ? metinler : []).map(hucreTemizle);
  const satirlar = [];
  for (let i = 0; i < SOZLESME_SATIR_ETIKETLERI.length; i++) {
    const etiket = SOZLESME_SATIR_ETIKETLERI[i];
    const deger = h[i] || "";
    // Kiracı satırında ad ve telefon aynı hücrededir; ayrı satırlara böl ki
    // ayrıştırıcı telefonu addan ayırabilsin.
    if (i === 8) {
      const k = kiraciSatiriCoz(deger);
      satirlar.push(`${etiket}: ${k.ad}`);
      const teller = [k.tel, k.kefilTel].filter(Boolean);
      if (teller.length) satirlar.push(`Tel. No: ${teller.join(" - ")}`);
      continue;
    }
    satirlar.push(`${etiket}: ${deger}`);
  }
  return satirlar.join("\n");
};

/**
 * 19 hücrenin OCR metnini doğrudan form alanlarına çevirir.
 * @param {string[]} metinler
 * @returns {object} sozlesmeAlanlariniCikar ile aynı anahtarları taşır
 */
export const metinleriAlanlaraCevir = (metinler) => {
  const h = (Array.isArray(metinler) ? metinler : []).map(hucreTemizle);
  const al = (i) => h[i] || "";

  const daire = al(0);
  const daireCozum = blokDaireCoz(daire);
  const kiracı = kiraciSatiriCoz(al(8));
  const tcAdaylari = al(9).match(/\b\d{10,11}\b/g) || [];
  const disKapi = (al(3).match(/\d{1,4}/) || [""])[0];

  const kiraBaslangic = sozlesmeTarihiniAl(al(11));
  const odemeGunu = kiraBaslangic ? String(Number(kiraBaslangic.slice(8, 10))) : "";

  const sonuc = {
    // Taşınmaz
    daire,
    daireNo: daireCozum.daireNo,
    blokDaire: daireCozum.blokDaire,
    mahalle: mahalleDuzelt(al(1)),
    ilIlce: mahalleDuzelt(al(1)),
    adaParsel: "",
    sokak: sokakDuzelt(al(2)),
    disKapiNo: disKapi || al(3),
    cins: al(4),
    // Kiraya veren
    malikAdi: hucreTemizle(al(5)),
    malikTel: telefonNumaralari(al(6))[0] || "",
    malikVergiNo: "",
    malikAdres: al(7),
    // Kiracı
    kiraciAdi: kiracı.ad,
    kiraciTel: kiracı.tel,
    kiraciTc: tcAdaylari[0] || "",
    kiraciAdres: al(10),
    // Kefil (sözleşmede ayrı ad satırı yok; ad elle girilir)
    kefilName: "",
    kefilPhone: kiracı.kefilTel,
    kefilTc: tcAdaylari[1] || "",
    // Akit ve bedel
    kiraBaslangic,
    akdinSuresi: al(12),
    aylikKira: sozlesmeSayisiniAl(al(14)),
    yillikKira: sozlesmeSayisiniAl(al(13)),
    odemeSekli: al(15),
    // Ödeme günü = akdin başlangıç günü (kullanıcı kuralı)
    odemeGunu,
    kullanimSekli: al(16),
    durum: al(17),
    demirbaslar: al(18),
    kefil: "",
    // Bu formda bulunmayan, genel ayrıştırıcıyla uyumlu anahtarlar
    iban: "",
    depozitoAylik: "",
    depozitoTutar: ""
  };
  sonuc.kiraBedeli = sonuc.aylikKira || sonuc.yillikKira;
  return sonuc;
};

/* =========================================================================
   GÖRÜNTÜ İŞLEME + OCR (yalnızca tarayıcıda çalışır)
   ========================================================================= */

const CIZGI_ESIK = 245;

const kosular = (dizi, esik) => {
  const sonuc = [];
  let bas = -1;
  for (let i = 0; i < dizi.length; i++) {
    if (dizi[i] >= esik) {
      if (bas < 0) bas = i;
    } else if (bas >= 0) {
      sonuc.push([bas, i - 1]);
      bas = -1;
    }
  }
  if (bas >= 0) sonuc.push([bas, dizi.length - 1]);
  return sonuc;
};

const birlestir = (bolgeler, bosluk) => {
  const sonuc = [];
  for (const r of bolgeler) {
    const son = sonuc[sonuc.length - 1];
    if (son && r[0] - son[1] <= bosluk) son[1] = r[1];
    else sonuc.push([r[0], r[1]]);
  }
  return sonuc;
};

// Uzun koyu çalışmaları siler: tablo çizgileri uzun, harfler kısadır.
const cizgileriSil = (d, cw, ch, yatayEsik, dikeyEsik) => {
  // Yatay
  for (let y = 0; y < ch; y++) {
    const taban = y * cw;
    let x = 0;
    while (x < cw) {
      if (d[taban + x] < 205) {
        let son = x;
        while (son + 1 < cw && d[taban + son + 1] < 205) son++;
        if (son - x + 1 >= yatayEsik) {
          for (let k = x; k <= son; k++) d[taban + k] = 255;
        }
        x = son + 1;
      } else {
        x++;
      }
    }
  }
  // Dikey
  for (let x = 0; x < cw; x++) {
    let y = 0;
    while (y < ch) {
      if (d[y * cw + x] < 205) {
        let son = y;
        while (son + 1 < ch && d[(son + 1) * cw + x] < 205) son++;
        if (son - y + 1 >= dikeyEsik) {
          for (let k = y; k <= son; k++) d[k * cw + x] = 255;
        }
        y = son + 1;
      } else {
        y++;
      }
    }
  }
};

const bboxBul = (d, cw, ch, esik) => {
  let sol = cw,
    sag = -1,
    ust = ch,
    alt = -1;
  for (let y = 0; y < ch; y++) {
    const taban = y * cw;
    for (let x = 0; x < cw; x++) {
      if (d[taban + x] < esik) {
        if (x < sol) sol = x;
        if (x > sag) sag = x;
        if (y < ust) ust = y;
        if (y > alt) alt = y;
      }
    }
  }
  return sag < 0 ? null : { sol, sag, ust, alt };
};

const satirlariSec = (cizgiler, hedef = 20) => {
  const l = cizgiler.map((c) => [c[0], c[1]]);
  while (l.length > hedef) {
    let enIyi = -1;
    let enKucuk = Infinity;
    for (let i = 1; i < l.length - 1; i++) {
      const onceki = l[i][0] - l[i - 1][1];
      const sonraki = l[i + 1][0] - l[i][1];
      const m = Math.min(onceki, sonraki);
      if (m < enKucuk) {
        enKucuk = m;
        enIyi = i;
      }
    }
    if (enIyi < 0) break;
    l.splice(enIyi, 1);
  }
  return l.length >= hedef ? l : null;
};

// Gri tondaki tek bir hücreyi beyaz tuvale 2x ölçekle çizer.
const hucreTuvaleCiz = (hucre, cw, ch, bbox, kenar, olcek) => {
  const bw = bbox.sag - bbox.sol + 1;
  const bh = bbox.alt - bbox.ust + 1;
  const yeniW = Math.round((bw + kenar * 2) * olcek);
  const yeniH = Math.round((bh + kenar * 2) * olcek);

  const kucuk = document.createElement("canvas");
  kucuk.width = bw;
  kucuk.height = bh;
  const kctx = kucuk.getContext("2d");
  const img = kctx.createImageData(bw, bh);
  for (let y = 0; y < bh; y++) {
    const kaynak = (bbox.ust + y) * cw + bbox.sol;
    const hedef = y * bw * 4;
    for (let x = 0; x < bw; x++) {
      const v = hucre[kaynak + x];
      const j = hedef + x * 4;
      img.data[j] = v;
      img.data[j + 1] = v;
      img.data[j + 2] = v;
      img.data[j + 3] = 255;
    }
  }
  kctx.putImageData(img, 0, 0);

  const tuval = document.createElement("canvas");
  tuval.width = yeniW;
  tuval.height = yeniH;
  const tctx = tuval.getContext("2d");
  tctx.fillStyle = "#ffffff";
  tctx.fillRect(0, 0, yeniW, yeniH);
  tctx.imageSmoothingEnabled = true;
  tctx.imageSmoothingQuality = "high";
  tctx.drawImage(
    kucuk,
    0,
    0,
    bw,
    bh,
    Math.round(kenar * olcek),
    Math.round(kenar * olcek),
    Math.round(bw * olcek),
    Math.round(bh * olcek)
  );
  kucuk.width = 0;
  kucuk.height = 0;
  return tuval;
};

/**
 * Taranmış bir sözleşme sayfasını hücre hücre okur.
 * @param {HTMLCanvasElement} kaynak Sayfa görüntüsü (beyaz zeminli canvas)
 * @param {import("tesseract.js").Worker} worker Hazır Tesseract worker
 * @param {(oran:number, mesaj:string)=>void} [ilerleme]
 * @returns {Promise<{metinler:string[], metin:string, alanlar:object}|null>}
 *   Tablo bulunamazsa null döner (çağıran tam sayfa OCR'a düşebilir).
 */
export const taranmisSozlesmeyiOku = async (kaynak, worker, ilerleme) => {
  const w = kaynak.width;
  const h = kaynak.height;
  if (!w || !h) return null;

  const ctx = kaynak.getContext("2d", { willReadFrequently: true });
  const veri = ctx.getImageData(0, 0, w, h).data;

  // Gri tonlama
  const gri = new Uint8Array(w * h);
  for (let i = 0, j = 0; i < gri.length; i++, j += 4) {
    gri[i] = (veri[j] * 299 + veri[j + 1] * 587 + veri[j + 2] * 114) / 1000;
  }

  if (ilerleme) ilerleme(0.08, "Tablo çizgileri aranıyor");

  // Yatay çizgiler: değer sütununun sağ tarafındaki dar şeritten.
  const sx0 = Math.floor(w * 0.82);
  const sx1 = Math.floor(w * 0.86);
  const satirKoyu = new Int32Array(h);
  for (let y = 0; y < h; y++) {
    const taban = y * w;
    let c = 0;
    for (let x = sx0; x < sx1; x++) if (gri[taban + x] < CIZGI_ESIK) c++;
    satirKoyu[y] = c;
  }
  const seritGen = Math.max(1, sx1 - sx0);
  const yCizgileri = birlestir(
    kosular(satirKoyu, Math.floor(seritGen * 0.85)),
    6
  );
  if (yCizgileri.length < 5) return null;

  const tabloUst = yCizgileri[0][0];
  const tabloAlt = yCizgileri[yCizgileri.length - 1][1];
  const tabloYuk = tabloAlt - tabloUst + 1;

  // Dikey çizgiler: tablo yüksekliği boyunca koyu sütunlar.
  const kolonKoyu = new Int32Array(w);
  for (let x = 0; x < w; x++) {
    let c = 0;
    for (let y = tabloUst; y <= tabloAlt; y++) if (gri[y * w + x] < CIZGI_ESIK) c++;
    kolonKoyu[x] = c;
  }
  const xCizgileri = birlestir(
    kosular(kolonKoyu, Math.floor(tabloYuk * 0.4)),
    8
  );
  const sagCizgi = xCizgileri.length
    ? xCizgileri[xCizgileri.length - 1][0]
    : Math.floor(w * 0.87);

  const secilenSatirlar = satirlariSec(yCizgileri, 20);
  if (!secilenSatirlar) return null;

  // Tablo çizgilerini temizlenmiş kopya (bbox ve kırpma için).
  const temiz = new Uint8Array(gri);
  cizgileriSil(
    temiz,
    w,
    h,
    Math.max(60, Math.round(w * 0.0231)),
    Math.round(h * 0.3)
  );

  const cizgiY = (cizgi, x) => {
    const ya = Math.max(0, cizgi[0] - 22);
    const yb = Math.min(h - 1, cizgi[1] + 22);
    let enKoyu = 255;
    let enY = Math.floor((cizgi[0] + cizgi[1]) / 2);
    for (let y = ya; y <= yb; y++) {
      const v = gri[y * w + x];
      if (v < enKoyu) {
        enKoyu = v;
        enY = y;
      }
    }
    return enY;
  };

  const kenar = 50;
  const olcek = 2;
  const x1 = sagCizgi - 8;
  const aramaXa = Math.floor(w * 0.25);
  const aramaXb = Math.floor(w * 0.55);
  const metinler = [];

  for (let i = 0; i < secilenSatirlar.length - 1; i++) {
    let ust = secilenSatirlar[i][1] + 8;
    let alt = secilenSatirlar[i + 1][0] - 8;
    if (alt - ust <= 10) {
      metinler.push("");
      continue;
    }
    const chIlk = alt - ust + 1;

    // Satır bazında dikey ayırıcı (hafif eğiklikte global izdüşüm kaybolur).
    let ayiriciX = -1;
    let ayiriciSay = 0;
    for (let x = aramaXa; x < aramaXb; x++) {
      let c = 0;
      for (let y = ust; y <= alt; y++) if (gri[y * w + x] < 230) c++;
      if (c > ayiriciSay) {
        ayiriciSay = c;
        ayiriciX = x;
      }
    }
    const ayirici =
      ayiriciSay > Math.floor(chIlk * 0.45)
        ? ayiriciX
        : Math.floor(w * 0.365);
    const x0 = ayirici + 10;
    if (x1 - x0 <= 10) {
      metinler.push("");
      continue;
    }
    const cw = x1 - x0;
    const xOrta = Math.floor((x0 + x1) / 2);

    // Satır sınırlarını değer sütunundaki çizgi konumuna göre hassaslaştır.
    ust = cizgiY(secilenSatirlar[i], xOrta) + 8;
    alt = cizgiY(secilenSatirlar[i + 1], xOrta) - 8;
    if (alt - ust <= 10) {
      metinler.push("");
      continue;
    }
    const ch = alt - ust + 1;

    // Değer hücresini temiz görüntüden al.
    const hucre = new Uint8Array(cw * ch);
    for (let y = 0; y < ch; y++) {
      const kaynakBas = (ust + y) * w + x0;
      hucre.set(temiz.subarray(kaynakBas, kaynakBas + cw), y * cw);
    }
    // Hücre içinde kalan kısa çizgi artıklarını da temizle.
    cizgileriSil(
      hucre,
      cw,
      ch,
      Math.max(50, Math.round(cw * 0.08)),
      Math.round(ch * 0.55)
    );

    const bbox = bboxBul(hucre, cw, ch, 160);
    if (!bbox) {
      metinler.push("");
      continue;
    }
    const tuval = hucreTuvaleCiz(hucre, cw, ch, bbox, kenar, olcek);
    try {
      const psm = i === 8 || i === 18 ? 6 : 7;
      await worker.setParameters({
        tessedit_pageseg_mode: psm,
        preserve_interword_spaces: "0"
      });
      if (ilerleme) {
        ilerleme(
          0.12 + (0.84 * i) / metinler.length ||
            0.12 + (0.84 * i) / 19,
          `Hücre ${i + 1}/${secilenSatirlar.length - 1} okunuyor`
        );
      }
      const { data } = await worker.recognize(tuval);
      metinler.push(hucreTemizle((data && data.text) || ""));
    } finally {
      tuval.width = 0;
      tuval.height = 0;
    }
  }

  if (ilerleme) ilerleme(0.98, "Alanlar eşleştiriliyor");
  const alanlar = metinleriAlanlaraCevir(metinler);
  return { metinler, metin: hucrelerdenMetin(metinler), alanlar };
};
