/* ============================================================================
   SENET DOCX ÜRETİCİ (örnek senet formuna birebir uyumlu)
   ============================================================================ */
import {
  Document,
  Packer,
  Paragraph,
  Table,
  TableRow,
  TableCell,
  WidthType,
  AlignmentType,
  BorderStyle,
  PageBreak,
  TextRun,
  ShadingType,
  VerticalAlign,
  TabStopType
} from "docx";
import { paraYazıyaÇevir, paraFormatı } from "./turkceYaziCevir.js";
import FileSaver from "file-saver";
const saveAs = typeof FileSaver === "function" ? FileSaver : FileSaver.saveAs;

const A4_WIDTH = 11906;   // twips (A4 genişlik)
const A4_HEIGHT = 16838;  // twips (A4 yükseklik)
const MARGIN = 720;       // ~1.27 cm kenar boşluğu
const İÇ_GENİŞLİK = A4_WIDTH - MARGIN * 2;

const AYLAR = [
  "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
  "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"
];

/** Tarihi {y, a, g} olarak çözer (ISO veya GG.AA.YYYY). */
function tarihParcala(değer) {
  if (!değer) return null;
  const s = String(değer).trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return { y: +m[1], a: +m[2], g: +m[3] };
  m = s.match(/^(\d{1,2})[.\/](\d{1,2})[.\/](\d{4})$/);
  if (m) return { y: +m[3], a: +m[2], g: +m[1] };
  return null;
}

/** GG.AA.YYYY */
function kisaTarih(değer) {
  const p = tarihParcala(değer);
  if (!p) return değer || "";
  return String(p.g).padStart(2, "0") + "." + String(p.a).padStart(2, "0") + "." + p.y;
}

/** "13 Ağustos 2026" */
function uzunTarih(değer) {
  const p = tarihParcala(değer);
  if (!p) return değer || "";
  return p.g + " " + AYLAR[p.a - 1] + " " + p.y;
}

/**
 * Tek bir tablo hücresi oluşturur.
 */
function hücreYap(metin, seçenekler = {}) {
  const {
    genişlik = 2000,
    hizalama = AlignmentType.LEFT,
    kalın = false,
    boyut = 10,
    renk = "000000",
    arkaplan = null,
    dikey = VerticalAlign.CENTER,
    kenarlık = true,
    sütunBirleştir = 1
  } = seçenekler;

  const cellProps = {
    width: { size: genişlik, type: WidthType.DXA },
    verticalAlign: dikey,
    columnSpan: sütunBirleştir,
    borders: kenarlık
      ? {
          top: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
          bottom: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
          left: { style: BorderStyle.SINGLE, size: 4, color: "000000" },
          right: { style: BorderStyle.SINGLE, size: 4, color: "000000" }
        }
      : {},
  };
  if (arkaplan) {
    cellProps.shading = { fill: arkaplan, type: ShadingType.CLEAR };
  }

  return new TableCell({
    ...cellProps,
    children: [
      new Paragraph({
        alignment: hizalama,
        spacing: { before: 30, after: 30 },
        children: [
          new TextRun({
            text: metin || "",
            bold: kalın,
            size: boyut * 2,
            color: renk
          })
        ]
      })
    ]
  });
}

/**
 * Üst başlık bandı — 5 sütun (örnek senetteki gibi).
 * Keşide Tarihi | Keşide Yeri | Ödeme Tarihi | [Para Birimi] | Senet No.
 */
function başlıkBandı(keşideTarihi, yer, ödemeTarihi, paraBirimi, tutar, senetNo) {
  const genişlikler = [1900, 1700, 1900, 3000, 1966];
  const etiketler = ["Keşide Tarihi", "Keşide Yeri", "Ödeme Tarihi", paraBirimi, "Senet No."];
  const değerler = [keşideTarihi, yer, ödemeTarihi, "#" + paraFormatı(tutar) + "#", senetNo];

  const etiketSatırı = new TableRow({
    children: etiketler.map((t, i) =>
      hücreYap(t, { genişlik: genişlikler[i], kalın: true, boyut: 8.5, hizalama: AlignmentType.CENTER })
    )
  });

  const değerSatırı = new TableRow({
    children: değerler.map((t, i) =>
      hücreYap(t, { genişlik: genişlikler[i], kalın: true, boyut: 10.5, hizalama: AlignmentType.CENTER })
    )
  });

  return [etiketSatırı, değerSatırı];
}

/**
 * Senet metni — örnek senetteki ifadeyle birebir.
 */
function senetMetni(uzunÖdemeTarihi, lehdar, tutarYazı, muacceliyet, yetkiliYer, malenNakden) {
  const muaccel = muacceliyet
    ? "diğer bonoların da muacceliyet kazanacağını, bu durumda "
    : "";

  const metin =
    "İşbu emre yazılı senet mukabilinde " +
    uzunÖdemeTarihi +
    " tarihinde " +
    lehdar +
    " veyahut emrühhavalesine yukarıda yazılı #" +
    tutarYazı +
    "# ödeyeceğim. Bedeli " +
    (malenNakden || "MALEN") +
    " ahzolunmuştur. İşbu bononun gününde ödenmemesi halinde " +
    muaccel +
    "icra masraflarını ve avukatlık ücretini ödeyeceğimi, ihtilaf halinde " +
    yetkiliYer +
    " mahkemeleri ve icra dairelerinin yetkili olduğunu şimdiden kabul ediyorum.";

  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { before: 160, after: 160, line: 260 },
    children: [
      new TextRun({ text: metin, size: 20, color: "000000" })
    ]
  });
}

/**
 * Etiket : değer biçiminde, hizalı, çerçevesiz satır.
 * Adres gibi uzun değerler değerin altına hizalı sarar.
 */
function bilgiSatırı(etiket, değer) {
  return new Paragraph({
    tabStops: [{ type: TabStopType.LEFT, position: 2700 }],
    indent: { left: 2700, hanging: 2700 },
    spacing: { before: 20, after: 20 },
    children: [
      new TextRun({ text: etiket, bold: true, size: 20 }),
      new TextRun({ text: "\t: " + (değer || ""), size: 20 })
    ]
  });
}

/**
 * Bir kişi (Borçlu / Kefil) bloğu: 3 bilgi satırı + imza alanı.
 */
function kişiBloğu(etiket, ad, tc, adres) {
  return [
    bilgiSatırı(etiket, ad),
    bilgiSatırı("T.C./Vergi No.", tc),
    bilgiSatırı("Adres", adres),
    new Paragraph({
      alignment: AlignmentType.RIGHT,
      spacing: { before: 60, after: 140 },
      children: [
        new TextRun({ text: "İmza : ..............................................", size: 20 })
      ]
    })
  ];
}

/**
 * Tek bir senetin tamamını oluşturan tablo (dış çerçeve).
 */
function tekSenetTablosu(senet, genelAyar, toplam) {
  const {
    tarih, yer, ödemeTarihi, paraBirimi, tutar, lehdar,
    borçlu, borçluTc, borçluAdres, kefiller, muacceliyet, yetkiliYer, no
  } = senet;

  const tutarYazı = paraYazıyaÇevir(tutar, paraBirimi, true);
  const [etiketSatırı, değerSatırı] = başlıkBandı(
    kisaTarih(tarih),
    yer,
    kisaTarih(ödemeTarihi),
    paraBirimi,
    tutar,
    (no || 1) + " / " + toplam
  );

  const altBlok = [
    senetMetni(uzunTarih(ödemeTarihi), lehdar, tutarYazı, muacceliyet, yetkiliYer, genelAyar.malenNakdenSecim),
    ...kişiBloğu("Borçlu", borçlu, borçluTc, borçluAdres)
  ];

  (kefiller || []).forEach((kefil) => {
    altBlok.push(...kişiBloğu("Kefil", kefil.ad, kefil.tc, kefil.adres));
  });

  return new Table({
    width: { size: İÇ_GENİŞLİK, type: WidthType.DXA },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 8, color: "000000" },
      bottom: { style: BorderStyle.SINGLE, size: 8, color: "000000" },
      left: { style: BorderStyle.SINGLE, size: 8, color: "000000" },
      right: { style: BorderStyle.SINGLE, size: 8, color: "000000" }
    },
    rows: [
      etiketSatırı,
      değerSatırı,
      new TableRow({
        children: [
          new TableCell({
            width: { size: İÇ_GENİŞLİK, type: WidthType.DXA },
            columnSpan: 5,
            borders: {},
            children: altBlok
          })
        ]
      })
    ]
  });
}

/** İki senet arasındaki kesme çizgisi. */
function kesmeÇizgisi() {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 140, after: 140 },
    border: {
      bottom: { style: BorderStyle.DASHED, size: 6, color: "999999", space: 1 }
    },
    children: [
      new TextRun({
        text: "✂  - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -",
        size: 14,
        color: "999999"
      })
    ]
  });
}

/**
 * Ana fonksiyon: Senetleri .docx belgesi olarak oluşturur.
 * Sayfa başına 2 senet, aralarında kesme çizgisi.
 */
export function createSenetDocx(senetler, genelAyar = {}) {
  const children = [];
  const toplam = senetler.length;

  senetler.forEach((senet, idx) => {
    const s = { ...genelAyar, ...senet, no: senet.no || idx + 1 };
    children.push(tekSenetTablosu(s, genelAyar, toplam));

    const sonuncu = idx === toplam - 1;
    if (!sonuncu) {
      if ((idx + 1) % 2 === 0) {
        children.push(new Paragraph({ children: [new PageBreak()] }));
      } else {
        children.push(kesmeÇizgisi());
      }
    }
  });

  return new Document({
    sections: [
      {
        properties: {
          size: { orientation: "portrait", width: A4_WIDTH, height: A4_HEIGHT },
          margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN }
        },
        children
      }
    ]
  });
}

/**
 * .docx oluşturup indirir.
 */
export function senetleriDocxOlarakİndir(senetler, genelAyar = {}, dosyaAdı = null) {
  const doc = createSenetDocx(senetler, genelAyar);

  Packer.toBlob(doc).then((blob) => {
    const tarih = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const borçluAdı = (senetler[0] && senetler[0].borçlu) || "Senet";
    const dosya = dosyaAdı || `Senetler_${borçluAdı}_${tarih}.docx`;
    saveAs(blob, dosya);
  });
}
