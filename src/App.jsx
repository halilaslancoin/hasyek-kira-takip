import { createClient } from "@supabase/supabase-js";
import { useState, useEffect, useMemo, useRef } from "react";
import {
  Lock,
  LockOpen,
  Home,
  Store,
  Users,
  Wrench,
  Menu as MenuIcon,
  Bell,
  Plus,
  Trash2,
  X,
  Check,
  ArrowLeft,
  FileText,
  Building2,
  Banknote,
  Download,
  Pencil,
  ArrowRight,
  MoreHorizontal,
  Settings,
  Printer,
  Receipt,
  Landmark,
  Calculator,
  RefreshCw,
  Upload,
  FileCheck,
  Bot,
  Send,
  UserPlus,
  LayoutDashboard
} from "lucide-react";
import * as pdfjsLib from "pdfjs-dist";
const workerUrl = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url);
pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl.href;

import {
  trSadelestir,
  sozlesmeAlanlariniCikar,
  bulunanEtiketler,
  OCR_BULUNAN_ANAHTARLAR
} from "./contractParser.mjs";
import { taranmisSozlesmeyiOku } from "./contractOcr.mjs";
import { xlsxSatirlariniOku } from "./xlsxLite.mjs";
import {
  metindenHareketlerAyrintili,
  satirlardanHareketlerAyrintili,
  eslesmeleriBul
} from "./statementParser.mjs";

import { kiraTakvimi, vadeTarihi, SENET_SAYISI, KIRA_AYI } from "./leaseSchedule.mjs";
import SenetPage from "./SenetPage";
import SenetModal from "./SenetModal";
import DaireListesiTab from "./components/DaireListesiTab";
import BakimTab from "./components/tabs/BakimTab";
import MenuTab from "./components/tabs/MenuTab";
import TenantsTab from "./components/tabs/TenantsTab";
import PropertyDetailTab from "./components/tabs/PropertyDetailTab";
import PropertiesListTab from "./components/tabs/PropertiesListTab";
import OzetTab from "./components/tabs/OzetTab";
import BildirimlerTab from "./components/tabs/BildirimlerTab";
import OdemelerMuhasebeTab from "./components/tabs/OdemelerMuhasebeTab";
import BankaTab from "./components/tabs/BankaTab";
import AyarlarTab from "./components/tabs/AyarlarTab";
import MuhasebeEntegrasyonuTab from "./components/tabs/MuhasebeEntegrasyonuTab";
import KontratKayitTab from "./components/tabs/KontratKayitTab";
import TopluBildirimModal from "./components/TopluBildirimModal";

const isoTarih = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;

/* -------------------------------------------------------------------------
   KİRA SÖZLEŞMESİ OKUMA (metin katmanı + Tesseract OCR yedeği)
   -------------------------------------------------------------------------
   İki aşamalı çalışır:
   1) PDF'de gömülü metin katmanı varsa doğrudan okunur (hızlı ve hatasız).
   2) Metin katmanı yoksa (taranmış / fotoğrafla çekilmiş PDF) sayfalar
      canvas'a çizilip Tesseract ile Türkçe OCR yapılır.
   Alan çıkarımı saf ve test edilebilir olması için contractParser.mjs içindedir.
------------------------------------------------------------------------- */

const OCR_DILI = "tur+eng"; // Sayı ve IBAN için İngilizce de devrede
const OCR_MAKS_SAYFA = 4;   // Sözleşme formu ilk sayfalarda yer alır
const OCR_OLCEK = 2;        // 2x render OCR doğruluğunu belirgin artırır

const pdfSayfaMetni = async (pdf) => {
  let metin = "";
  for (let i = 1; i <= pdf.numPages; i++) {
    const sayfa = await pdf.getPage(i);
    const icerik = await sayfa.getTextContent();
    metin += icerik.items.map((it) => it.str).join(" ") + "\n";
  }
  return metin;
};

const pdfSayfaGoruntusu = async (pdf, sayfaNo, olcek) => {
  const sayfa = await pdf.getPage(sayfaNo);
  const viewport = sayfa.getViewport({ scale: olcek });
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await sayfa.render({ canvasContext: ctx, viewport }).promise;
  return canvas;
};

// Tesseract motoru ağırdır; yalnızca gerçekten gerektiğinde (taranmış belge)
// yüklenir ve dosyalar arasında yeniden kullanılır.
let ocrWorkerPromise = null;
let ocrIlerlemeGeriCagri = null;
let ocrAktifSayfa = null;

const ocrWorkerAl = async (ilerleme) => {
  ocrIlerlemeGeriCagri = ilerleme || null;
  if (!ocrWorkerPromise) {
    ocrWorkerPromise = (async () => {
      const { createWorker } = await import("tesseract.js");
      return createWorker(OCR_DILI, 1, {
        logger: (m) => {
          if (!ocrIlerlemeGeriCagri) return;
          if (m.status === "recognizing text") {
            const oran = typeof m.progress === "number" ? m.progress : 0;
            const genel = ocrAktifSayfa
              ? (ocrAktifSayfa.i - 1 + oran) / ocrAktifSayfa.toplam
              : oran;
            ocrIlerlemeGeriCagri(genel, `Sayfa ${ocrAktifSayfa?.i || 1}/${ocrAktifSayfa?.toplam || 1} okunuyor`);
          } else if (typeof m.progress === "number" && m.progress < 1) {
            ocrIlerlemeGeriCagri(m.progress * 0.09, "OCR motoru hazırlanıyor");
          }
        }
      });
    })().catch((e) => {
      ocrWorkerPromise = null;
      throw e;
    });
  }
  return ocrWorkerPromise;
};

const sozlesmeMetniniAl = async (dosya, ilerleme) => {
  if (dosya.type && dosya.type.startsWith("image/")) {
    const worker = await ocrWorkerAl(ilerleme);
    ocrAktifSayfa = { i: 1, toplam: 1 };
    const { data } = await worker.recognize(dosya);
    ocrAktifSayfa = null;
    return { metin: (data && data.text) || "", kaynak: "ocr", sayfaSayisi: 1 };
  }

  const veri = new Uint8Array(await dosya.arrayBuffer());
  const pdf = await pdfjsLib.getDocument({ data: veri }).promise;
  let metin = await pdfSayfaMetni(pdf);

  if (trSadelestir(metin).replace(/\s/g, "").length >= 200) {
    return { metin, kaynak: "metin", sayfaSayisi: pdf.numPages };
  }

  // Metin katmanı yok: taranmış belge, sayfaları OCR'dan geçir.
  const toplam = Math.min(pdf.numPages, OCR_MAKS_SAYFA);
  let worker;
  try {
    worker = await ocrWorkerAl(ilerleme);
  } catch (e) {
    throw new Error(
      "OCR motoru yüklenemedi (internet bağlantısı gerekir): " +
        (e && e.message ? e.message : String(e))
    );
  }
  let ocrMetni = "";
  for (let i = 1; i <= toplam; i++) {
    ocrAktifSayfa = { i, toplam };
    if (ilerleme) ilerleme((i - 1) / toplam, `Sayfa ${i}/${toplam} taranıyor`);
    const canvas = await pdfSayfaGoruntusu(pdf, i, OCR_OLCEK);
    try {
      const { data } = await worker.recognize(canvas);
      ocrMetni += ((data && data.text) || "") + "\n";
    } finally {
      canvas.width = 0;
      canvas.height = 0;
    }
  }
  ocrAktifSayfa = null;
  return { metin: `${metin}\n${ocrMetni}`.trim(), kaynak: "ocr", sayfaSayisi: pdf.numPages };
};

// NOT: Supabase Dashboard -> Project Settings -> API kısmından aldığınız yeni anon key'inizi buraya girin.
const SUPABASE_URL = "https://bsajwcplambqjhitwkew.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJzYWp3Y3BsYW1icWpoaXR3a2V3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODg3MjA5ODMsImV4cCI6MjEwNDI5Njk4M30.aoovr1RejbazLcSq7UPDWoK4zR-mGrVfmMiZSnubUaQ";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// --- Oturum kapsamı ---------------------------------------------------------
// Veri her zaman giriş yapan kullanıcının kimliğine bağlıdır: bulutta
// user_data tablosunda user_id, yerelde ise anahtara eklenen kullanıcı önekiyle
// ayrılır. Oturum yokken kimsenin hesabına yazılmaz.
let sessionUserId = null;
const setSessionUser = (id) => {
  sessionUserId = id || null;
};

const localKeyFor = (key) =>
  `${sessionUserId ? "u:" + sessionUserId : "anon"}:${key}`;

const hataMetni = (err) =>
  (err && (err.message || err.error_description || err.details)) ||
  String(err || "bilinmeyen hata");

// Bulut durumu değişince arayüze haber ver ("bulut bağlı" / "yerel mod").
let cloudListener = () => {};
const onCloudStatus = (fn) => {
  cloudListener = fn;
};
const reportCloud = (state, detail) => {
  try {
    cloudListener(state, detail || "");
  } catch (e) {
    /* dinleyici yoksa sessizce geç */
  }
};

/* --- Yerel depolama güvenliği --------------------------------------------
   Tarayıcının localStorage alanı ~5 MB ile sınırlıdır. Alan dolduğunda
   setItem "QuotaExceededError" fırlatır. Bu hata buluta kaydı ENGellememeli
   (yoksa kullanıcı "kaydettim" sanır, sayfa yenilenince veri kaybolur) ve
   sessizce yutulmamalıdır.                                                     */

// Bundan büyük değerler yalnızca bulutta tutulur; yerel alanı tıkamaz.
const YEREL_MAKS_KARAKTER = 150000;

let depolamaListener = () => {};
let depolamaKayipUyarildi = false;
const onDepolamaDurumu = (fn) => {
  depolamaListener = fn;
};
const reportDepolama = (durum, detay) => {
  try {
    depolamaListener(durum, detay || "");
  } catch (e) {
    /* dinleyici yoksa sessizce geç */
  }
};

// Buluta gönderilememiş anahtarların listesi. Bulut kopyası eskimiş olacağı
// için bu anahtarlarda yerel kopya tercih edilir; aksi hâlde kayıt kaybolur.
const PENDING_SYNC_KEY = "hasyek:__bekleyen__";

const bekleyenOku = () => {
  try {
    const l = JSON.parse(localStorage.getItem(PENDING_SYNC_KEY) || "[]");
    return Array.isArray(l) ? l : [];
  } catch (e) {
    return [];
  }
};
const bekleyenYaz = (liste) => {
  try {
    localStorage.setItem(PENDING_SYNC_KEY, JSON.stringify(liste));
  } catch (e) {
    /* liste yazılamazsa yalnızca tercih mantığı devre dışı kalır */
  }
};
const bekleyenEkle = (key) => {
  const liste = bekleyenOku();
  if (!liste.includes(key)) bekleyenYaz([...liste, key]);
};
const bekleyenCikar = (key) => {
  const liste = bekleyenOku();
  if (liste.includes(key)) bekleyenYaz(liste.filter((k) => k !== key));
};
// Kota dolunca yer açar: başka oturumlara ait kopyaları ve bu oturumda bulutla
// eşitlenmiş (bekleyen olmayan) kopyaları siler. Bekleyen kayıtlara ve henüz
// göç edilmemiş eski (öneksiz) anahtarlara dokunmaz.
function yerelAlanAc(korunan) {
  const bekleyen = new Set(bekleyenOku());
  const oneki = `${sessionUserId ? "u:" + sessionUserId : "anon"}:`;
  const silinecek = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k || k === korunan || k === PENDING_SYNC_KEY) continue;
    const baskaOturum = /^(u:|anon:)/.test(k) && !k.startsWith(oneki);
    const bulutlaEsit =
      !!sessionUserId &&
      k.startsWith(oneki) &&
      !bekleyen.has(k.slice(oneki.length));
    if (baskaOturum || bulutlaEsit) silinecek.push(k);
  }
  silinecek.forEach((k) => {
    try {
      localStorage.removeItem(k);
    } catch (e) {
      /* yoksay */
    }
  });
  return silinecek.length;
}
// Yerel anahtarı yazmayı dener ve asla hata fırlatmaz.
// Kota doluysa eski (öneksiz) kopyaları temizleyip bir kez daha dener.
function yerelYaz(anahtar, value) {
  if (typeof value === "string" && value.length > YEREL_MAKS_KARAKTER) {
    try {
      localStorage.removeItem(anahtar);
    } catch (e) {
      /* yoksay */
    }
    return { tamam: false, neden: "buyuk" };
  }
  try {
    localStorage.setItem(anahtar, value);
    return { tamam: true };
  } catch (e) {
    try {
      yerelAlanAc(anahtar);
      localStorage.setItem(anahtar, value);
      return { tamam: true, temizlendi: true };
    } catch (e2) {
      return { tamam: false, neden: "kota" };
    }
  }
}

// Yerel (önekli) kopyayı bulutla senkron tutan ince katman.
if (typeof window !== "undefined") {
  window.storage = {
    async get(key) {
      let yerel = null;
      try {
        yerel = localStorage.getItem(localKeyFor(key));
      } catch (e) {
        yerel = null;
      }
      if (!sessionUserId) return { key, value: yerel, cloud: false };
      const bekliyor = bekleyenOku().includes(key);
      try {
        const { data, error } = await supabase
          .from("user_data")
          .select("value")
          .eq("user_id", sessionUserId)
          .eq("key", key)
          .maybeSingle();
        if (error) throw error;
        reportCloud("ok");
        if (!data) return { key, value: yerel, cloud: false };
        // Yerel değişiklik buluta ulaşamadıysa bulut kopyası eskidir.
        if (bekliyor && yerel !== null) {
          return { key, value: yerel, cloud: false, bekleyen: true };
        }
        return { key, value: data.value, cloud: true };
      } catch (e) {
        reportCloud("error", hataMetni(e));
        return { key, value: yerel, cloud: false };
      }
    },
    async set(key, value) {
      // Yerel kopya dolu olabilir; buluta kayıt her hâlükârda denenir.
      const yerel = yerelYaz(localKeyFor(key), value);
      const yerelNot = yerel.tamam
        ? ""
        : `"${key}" yerel kopyası yazılamadı (${yerel.neden}).`;

      if (!sessionUserId) {
        // Oturum yoksa bulut da yok: yerel yazma başarısızsa kayıt yapılamamıştır.
        if (!yerel.tamam) {
          reportDepolama("kayip", yerelNot);
        }
        return { key, value, cloud: false, local: yerel.tamam };
      }
      try {
        const { error } = await supabase.from("user_data").upsert({
          user_id: sessionUserId,
          key,
          value,
          updated_at: new Date().toISOString()
        });
        if (error) throw error;
        reportCloud("ok");
        bekleyenCikar(key);
        // "buyuk" bilinçli bir tercihtir (değer yalnızca bulutta tutulur),
        // yalnızca gerçek kota hatasında kullanıcı uyarılır.
        if (!yerel.tamam && yerel.neden === "kota") {
          reportDepolama("yerelDolu", yerelNot);
        }
        return { key, value, cloud: true, local: yerel.tamam };
      } catch (e) {
        reportCloud("error", hataMetni(e));
        if (yerel.tamam) {
          // Yerelde güvende; buluta ulaşınca gönderilmek üzere işaretle.
          bekleyenEkle(key);
        } else {
          // Hem yerel hem bulut başarısız: veri kaybı riski var, açıkça bildir.
          reportDepolama("kayip", `"${key}" kaydedilemedi: ${hataMetni(e)}`);
        }
        return { key, value, cloud: false, local: yerel.tamam };
      }
    },
    async delete(key) {
      bekleyenCikar(key);
      try {
        localStorage.removeItem(localKeyFor(key));
      } catch (e) {
        /* yerel silme başarısız olsa da buluttan silinmeyi dene */
      }
      if (!sessionUserId) return { key, deleted: true, cloud: false };
      try {
        const { error } = await supabase
          .from("user_data")
          .delete()
          .eq("user_id", sessionUserId)
          .eq("key", key);
        if (error) throw error;
        reportCloud("ok");
        return { key, deleted: true, cloud: true };
      } catch (e) {
        reportCloud("error", hataMetni(e));
        return { key, deleted: true, cloud: false };
      }
    },
    async list(prefix) {
      if (!sessionUserId) return { keys: [] };
      try {
        const { data, error } = await supabase
          .from("user_data")
          .select("key")
          .eq("user_id", sessionUserId);
        if (error) throw error;
        reportCloud("ok");
        return {
          keys: (data || [])
            .map((d) => d.key)
            .filter((k) => !prefix || k.startsWith(prefix))
        };
      } catch (e) {
        reportCloud("error", hataMetni(e));
        return { keys: [] };
      }
    }
  };
}

// Supabase'in İngilizce hata mesajlarını kullanıcıya Türkçe gösteriyoruz.
const turkceAuthHatasi = (mesaj) => {
  const m = (mesaj || "").toLowerCase();
  if (m.includes("invalid login credentials")) return "E-posta veya şifre hatalı.";
  if (m.includes("email not confirmed"))
    return "E-postanızı doğrulamanız gerekiyor. Gelen kutunuzdaki bağlantıya tıklayın.";
  if (m.includes("user already registered")) return "Bu e-posta ile zaten bir hesap var. Giriş yapmayı deneyin.";
  if (m.includes("password should be at least")) return "Şifre en az 6 karakter olmalı.";
  if (m.includes("unable to validate email") || m.includes("invalid email"))
    return "Geçerli bir e-posta adresi girin.";
  if (m.includes("rate limit") || m.includes("for security purposes"))
    return "Çok fazla deneme yapıldı. Lütfen biraz sonra tekrar deneyin.";
  if (m.includes("failed to fetch") || m.includes("network"))
    return "Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.";
  return mesaj || "Beklenmeyen bir hata oluştu.";
};

const uid = () =>
  window.crypto && window.crypto.randomUUID
    ? window.crypto.randomUUID()
    : "id-" + Date.now() + "-" + Math.random().toString(16).slice(2);

const fmtMoney = (n) => {
  const v = Number(n) || 0;
  return v.toLocaleString("tr-TR", { maximumFractionDigits: 0 }) + " ₺";
};
const fmtDate = (d) => {
  if (!d) return "—";
  const dt = new Date(d);
  if (isNaN(dt)) return "—";
  return dt.toLocaleDateString("tr-TR");
};
const fmtDateTime = (d) => {
  if (!d) return "—";
  const dt = new Date(d);
  if (isNaN(dt)) return "—";
  return dt.toLocaleString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
};
const daysUntil = (d) => {
  if (!d) return null;
  const dt = new Date(d);
  if (isNaN(dt)) return null;
  const today = new Date();
  dt.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  return Math.round((dt - today) / 86400000);
};

const initials = (name) =>
  (name || "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("") || "?";

const STORAGE_KEYS = {
  properties: "hasyek:properties",
  people: "hasyek:people",
  contracts: "hasyek:contracts",
  payments: "hasyek:payments",
  expenses: "hasyek:expenses",
  maintenance: "hasyek:maintenance",
  profile: "hasyek:profile",
  promissoryNotes: "hasyek:promissoryNotes",
  bankIntegrations: "hasyek:bankIntegrations",
  accountingIntegration: "hasyek:accountingIntegration",
  bankStatements: "hasyek:bankStatements",
  opacity: "hasyek:opacity",
  documents: "hasyek:documents",
  notifications: "hasyek:bildirimAyarlari"
};

// Sunucudaki gunluk-bildirim fonksiyonu bu anahtarın değerini okur.
const DEFAULT_BILDIRIM_AYARLARI = {
  aktif: true,
  hatirlatmaGun: 3,
  kanallar: { eposta: true, whatsapp: false },
  kiracilaraGonder: true,
  malikeGonder: true,
  malikEposta: "",
  malikTelefon: "",
  gonderimSaati: "09:00",
  sablonVade: "kira_vade_hatirlatma",
  sablonGecikme: "kira_gecikme",
  waDilKodu: "tr"
};

// Örnek/demo kayıtlar kaldırıldı: uygulama boş bir portföyle başlar.
// Aşağıdaki kimlikler eski sürümlerin demo verisine ait; ilk yüklemede ayıklanır.
const LEGACY_SEED_IDS = new Set([
  "prop-1",
  "prop-2",
  "p-1",
  "p-2",
  "c-1",
  "c-2",
  "pay-1",
  "pay-2",
  "pay-3",
  "pay-4",
  "pay-5",
  "pay-6",
  "pay-7",
  "pay-8",
  "n-1",
  "n-2",
  "n-3",
  "bs1",
  "b1"
]);
const dropLegacySeed = (value) =>
  Array.isArray(value)
    ? value.filter((item) => !LEGACY_SEED_IDS.has(item && item.id))
    : value;

function paymentStatus(p) {
  if (p.paidAmount && Number(p.paidAmount) >= Number(p.amount)) return "Ödendi";
  if (p.paidAmount && Number(p.paidAmount) > 0) return "Kısmi";
  const d = daysUntil(p.dueDate);
  if (d !== null && d < 0) return "Gecikti";
  return "Bekliyor";
}

function Field({ label, children, span }) {
  return (
    <label className={"hy-field" + (span ? " span-2" : "")}>
      <span>{label}</span>
      {children}
    </label>
  );
}

function StatusPill({ status }) {
  const map = {
    Kirada: "good",
    Aktif: "good",
    Ödendi: "good",
    Tamamlandı: "good",
    Boşta: "neutral",
    Bekliyor: "neutral",
    Açık: "neutral",
    "Sona Erdi": "neutral",
    Kısmi: "warn",
    Gecikti: "bad",
    Feshedildi: "bad",
    Alındı: "good",
    Eksik: "bad",
    Tamamlanmadı: "warn",
    "Ödendi (Senet)": "good",
    "Ödenmedi (Senet)": "neutral"
  };
  return (
    <span className={"hy-pill-badge " + (map[status] || "neutral")}>
      {status}
    </span>
  );
}

// Kiracı bazlı bildirim ayarlarını sadeleştirir; boş alanlar genel ayara düşer.
const tenantBildirimAyarlari = (tenant) => {
  const b = (tenant && tenant.bildirim) || {};
  const temiz = {};
  if (b.hatirlatmaGun !== "" && b.hatirlatmaGun !== null && b.hatirlatmaGun !== undefined) {
    const n = Number(b.hatirlatmaGun);
    if (Number.isFinite(n) && n >= 0) temiz.hatirlatmaGun = n;
  }
  if (typeof b.eposta === "boolean") temiz.eposta = b.eposta;
  if (typeof b.whatsapp === "boolean") temiz.whatsapp = b.whatsapp;
  if (typeof b.kiracilaraGonder === "boolean")
    temiz.kiracilaraGonder = b.kiracilaraGonder;
  if (typeof b.malikeGonder === "boolean") temiz.malikeGonder = b.malikeGonder;
  if (
    typeof b.gonderimSaati === "string" &&
    /^[0-9]{1,2}:[0-9]{2}$/.test(b.gonderimSaati)
  ) {
    temiz.gonderimSaati = b.gonderimSaati;
  }
  return temiz;
};

// Kiracı özel ayarı + genel ayar birleşimi (tek doğruluk kaynağı).
// Sunucudaki fonksiyon da aynı önceliği uygular: özel ayar varsa o, yoksa genel.
const etkinBildirimAyarlariVeri = (ozel, genel) => {
  const o = ozel || {};
  const g = genel || {};
  const genelKanallar = g.kanallar || {};
  return {
    gun: o.hatirlatmaGun !== undefined ? o.hatirlatmaGun : g.hatirlatmaGun,
    saat: o.gonderimSaati || g.gonderimSaati || "09:00",
    eposta: o.eposta === undefined ? genelKanallar.eposta !== false : o.eposta === true,
    whatsapp:
      o.whatsapp === undefined ? genelKanallar.whatsapp === true : o.whatsapp === true,
    kiracilara:
      o.kiracilaraGonder === undefined
        ? g.kiracilaraGonder !== false
        : o.kiracilaraGonder !== false,
    malike:
      o.malikeGonder === undefined
        ? g.malikeGonder !== false
        : o.malikeGonder !== false,
    kaynak: {
      gun: o.hatirlatmaGun !== undefined ? "özel" : "genel",
      saat: o.gonderimSaati ? "özel" : "genel",
      eposta: o.eposta !== undefined ? "özel" : "genel",
      whatsapp: o.whatsapp !== undefined ? "özel" : "genel"
    }
  };
};

const etkinBildirimAyarlari = (tenant, genel) =>
  etkinBildirimAyarlariVeri(tenantBildirimAyarlari(tenant), genel);

// Tek satırlık okunur özet (kaydedilmemiş taslakla birlikte).
const bildirimOzeti = (tenant, draft, genel) => {
  const b = { ...tenantBildirimAyarlari(tenant), ...(draft || {}) };
  const e = etkinBildirimAyarlariVeri(b, genel);
  return [
    `${e.gun} gün önce`,
    `saat ${e.saat}`,
    `e-posta ${e.eposta ? "açık" : "kapalı"}`,
    `WhatsApp ${e.whatsapp ? "açık" : "kapalı"}`
  ].join(" · ");
};

// Kiracının bekleyen bildirim durumu: hangi bildirim, kime gidecek?
const kiracininBildirimDurumu = (tenant, contracts, payments, ayar) => {
  const hatirlatmaGun = ayar && ayar.gun !== undefined ? ayar.gun : 3;
  const kiracilaraGonderilir = !ayar || ayar.kiracilara !== false;
  const malikeGonderilir = !ayar || ayar.malike !== false;
  const sozlesme =
    contracts.find((c) => c.tenantId === tenant.id && c.status === "Aktif") ||
    contracts.find((c) => c.tenantId === tenant.id);
  if (!sozlesme) return { tur: "yok", metin: "Sözleşme yok" };

  let yaklasan = 0;
  let gecikmis = 0;
  payments
    .filter((p) => p.contractId === sozlesme.id)
    .forEach((p) => {
      const tutar = Number(p.amount) || 0;
      const odenen = Number(p.paidAmount) || 0;
      if (tutar > 0 && odenen >= tutar) return; // ödenmiş
      const fark = daysUntil(p.dueDate);
      if (fark === null) return;
      if (fark < 0) gecikmis += 1;
      else if (fark <= hatirlatmaGun) yaklasan += 1;
    });

  if (gecikmis > 0)
    return {
      tur: "gecikme",
      metin: `${gecikmis} gecikmiş ödeme · ${
        malikeGonderilir ? "malike gider" : "kimseye gönderilmiyor"
      }`
    };
  if (yaklasan > 0)
    return {
      tur: "vade",
      metin: `${yaklasan} ödeme ${hatirlatmaGun} gün içinde · ${
        kiracilaraGonderilir ? "kiracıya gider" : "kimseye gönderilmiyor"
      }`
    };
  return { tur: "yok", metin: "Bekleyen bildirim yok" };
};

// Toplu düzenlemede dört durum: dokunma / genel / açık / kapalı.
const BOS_TOPLU = {
  secilenler: [],
  gunMod: "degistirme",
  gun: "",
  saatMod: "degistirme",
  saat: "09:00",
  eposta: "degistirme",
  whatsapp: "degistirme",
  kiracilaraGonder: "degistirme",
  malikeGonder: "degistirme"
};

function TopluSecim({ label, value, onChange, acik, kapali }) {
  return (
    <label className="hy-field">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="degistirme">Değiştirme</option>
        <option value="genel">Genel ayarı kullan</option>
        <option value="acik">{acik || "Açık"}</option>
        <option value="kapali">{kapali || "Kapalı"}</option>
      </select>
    </label>
  );
}

// Üç durumlu seçim: genel ayarı kullan / açık / kapalı.
function UcDurum({ label, value, onChange, acik, kapali }) {
  return (
    <label className="hy-field">
      <span>{label}</span>
      <select
        value={value === true ? "acik" : value === false ? "kapali" : "genel"}
        onChange={(e) =>
          onChange(e.target.value === "genel" ? null : e.target.value === "acik")
        }
      >
        <option value="genel">Genel ayarı kullan</option>
        <option value="acik">{acik || "Açık"}</option>
        <option value="kapali">{kapali || "Kapalı"}</option>
      </select>
    </label>
  );
}

// Bulut bağlantı durumu göstergesi: "Bulut bağlı" / "Yerel mod".
function CloudBadge({ state, detail }) {
  const map = {
    ok: { text: "Bulut bağlı", bg: "#ECFDF5", color: "#065F46", border: "#A7F3D0" },
    error: { text: "Yerel mod · bulut hatası", bg: "#FEF3C7", color: "#92400E", border: "#FDE68A" },
    local: { text: "Yerel mod", bg: "#F3F4F6", color: "#374151", border: "#E5E7EB" }
  };
  const s = map[state] || map.local;
  return (
    <span
      title={
        state === "error" && detail
          ? `Bulut hatası: ${detail}`
          : detail || "Veriler bu cihazda ve bulutta senkron tutulur."
      }
      style={{
        background: s.bg,
        color: s.color,
        border: `1px solid ${s.border}`,
        borderRadius: 999,
        padding: "4px 10px",
        fontSize: "11.5px",
        fontWeight: 700,
        whiteSpace: "nowrap"
      }}
    >
      {s.text}
    </span>
  );
}

function Modal({ title, onClose, children, wide }) {
  return (
    <div className="hy-modal-backdrop" onClick={onClose}>
      <div
        className={"hy-modal" + (wide ? " wide" : "")}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="hy-modal-head">
          <h3>{title}</h3>
          <button className="hy-modal-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="hy-modal-body">{children}</div>
      </div>
    </div>
  );
}

export default function App() {
  const todayStr = () => new Date().toISOString().slice(0, 10);
  const [loaded, setLoaded] = useState(false);
  const [properties, setProperties] = useState([]);
  const [pdfQueue, setPdfQueue] = useState([]);
  const [filter, setFilter] = useState("tum");
  const [contractScanForm, setContractScanForm] = useState({
    tasinmazNo: "", propertyAd: "", ilce: "", landlordName: "HAS YEK YAPI İNŞAAT TİCARET A.Ş.",
    tenantName: "", tenantPhone: "", tenantTc: "", tenantAddress: "", rentAmount: "", startDate: "",
    odemeGunu: "", deposit: "", docUrl: null,
    landlordPhone: "", iban: "", leaseDuration: "", paymentMethod: "",
    daireTipi: "",               // selected apartment type code (e.g. "2+1-DUBLEKS-A")
    netM2: "",                  // net m² (auto-filled when type selected)
    brütM2: ""                  // brüt m² (auto-filled when type selected)
  });
  // En son başlatılan sözleşme: "Borçlandır"/"Senet oluştur" düğmeleri form
  // doldurulmadan da bu sözleşme üzerinde çalışabilsin.
  const [sonSozlesmeId, setSonSozlesmeId] = useState(null);
  const [people, setPeople] = useState([]);
    // Birden fazla kayıt art arda yazılırken en güncel liste burada tutulur.
  const peopleRef = useRef([]);
  useEffect(() => {
    peopleRef.current = people;
  }, [people]);
  const [contracts, setContracts] = useState([]);
  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [maintenance, setMaintenance] = useState([]);
  const [promissoryNotes, setPromissoryNotes] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [bankStatements, setBankStatements] = useState([]);
  const [yuklenenEkstre, setYuklenenEkstre] = useState(null);
  const [islemDurumu, setIslemDurumu] = useState("");
  const [ekstreIsleniyor, setEkstreIsleniyor] = useState(false);
  // Tutarı/açıklaması çözülemeyen satırlar: sessizce kaybolmasınlar, çünkü
  // ödenmiş bir taksiti ödenmemiş gibi gösterebilirler (bkz. ekstreYukle).
  const [ekstreOkunamayanlar, setEkstreOkunamayanlar] = useState([]);
  const [bankIntegrations, setBankIntegrations] = useState([]);
  const [accountingData, setAccountingData] = useState({
    product: "Logo Yazılım",
    firmaUnvani: "HAS YEK YAPI İNŞAAT TİCARET A.Ş.",
    vergiDairesi: "Pendik V.D.",
    vkn: "4580392817",
    sehir: "İstanbul",
    ilce: "Pendik",
    adres: "Yenişehir Mah. Reyhan Cad. No:43",
    connected: true
  });
  // Profil hesaba bağlıdır; PIN/şifre burada tutulmaz (Supabase Auth yönetir).
  const [profile, setProfile] = useState({
    firstName: "",
    lastName: "",
    email: ""
  });
  const [uiOpacity, setUiOpacity] = useState(0.95);

  // --- Kimlik doğrulama (Supabase Auth) -----------------------------------
  const [authReady, setAuthReady] = useState(false);
  const [session, setSession] = useState(null);
  const [screen, setScreen] = useState("login"); // login | signup
  const [authError, setAuthError] = useState("");
  const [infoMessage, setInfoMessage] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  const [signupName, setSignupName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupPhone, setSignupPhone] = useState("");
  const [signupRole, setSignupRole] = useState("owner"); // owner | tenant

  const [accountRole, setAccountRole] = useState("owner");
  const [cloudState, setCloudState] = useState("local"); // local | ok | error
  const [cloudDetail, setCloudDetail] = useState("");
  // Kaydın yazılamadığı durumlar: { durum: "kayip" | "yerelDolu", detay }
  const [depolamaUyari, setDepolamaUyari] = useState(null);
  const [tenantView, setTenantView] = useState([]);
  const [yeniSifre, setYeniSifre] = useState("");
  const [profilMesaji, setProfilMesaji] = useState("");
  const [bildirimAyarlari, setBildirimAyarlari] = useState(
    DEFAULT_BILDIRIM_AYARLARI
  );
  const [bildirimKayitlari, setBildirimKayitlari] = useState([]);
  const [kiraciBildirimleri, setKiraciBildirimleri] = useState([]);
  const [bildirimMesaji, setBildirimMesaji] = useState("");
  const [bildirimCalisiyor, setBildirimCalisiyor] = useState(false);
  const accountEmail = session?.user?.email || "";

  const [tab, setTab] = useState("ozet");
  const [senetModalOpen, setSenetModalOpen] = useState(false);
  const [seçiliKiracı, setSeçiliKiracı] = useState(null);
  const [paymentFilterTab, setPaymentFilterTab] = useState("Tümü");
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [sidebarLocked, setSidebarLocked] = useState(true);
  const [sidebarHovered, setSidebarHovered] = useState(false);
  const isSidebarCollapsed = !sidebarLocked && !sidebarHovered;

  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiQuery, setAiQuery] = useState("");
  const [aiChatHistory, setAiChatHistory] = useState([
    {
      role: "assistant",
      content:
        "Merhaba Halil İbrahim Bey! Ben HasYek Yapay Zeka Asistanınızım. Portföyünüzdeki kiraları, senetleri, yaklaşan vadeleri ve doluluk oranlarını analiz edebilirim. Size nasıl yardımcı olabilirim?"
    }
  ]);
  
  const extractSözleşmeVerileri = async (dosya, ilerleme) => {
    const { metin, kaynak, sayfaSayisi } = await sozlesmeMetniniAl(dosya, ilerleme);
    const alanlar = sozlesmeAlanlariniCikar(metin, { dosyaAdi: dosya.name });
    const doluAlan = OCR_BULUNAN_ANAHTARLAR.filter((k) => alanlar[k]);
    if (doluAlan.length === 0) {
      const taninan = bulunanEtiketler(metin).length;
      throw new Error(
        taninan === 0
          ? "Belge kira sözleşmesi şablonuna benzemiyor: form başlıklarından hiçbiri tanınamadı.\n\n" +
            (kaynak === "ocr"
              ? "Tarama çok soluk veya eğik olabilir; belgeyi düz ve net biçimde yeniden tarayın."
              : "Yanlış dosya seçilmiş olabilir.")
          : `Belgenin şablonu tanındı (${taninan} başlık) ancak alan değerleri okunamadı. ` +
            "Bölümlerin boş bırakılmadığından emin olun."
      );
    }
    return { ...alanlar, kaynak, sayfaSayisi, doluAlan };
  };

  // Bir kuyruk kaydının ilerleme/sonuç alanlarını güncelleyen ortak yardımcı.
  const kuyrukGuncelle = (id, degisiklik) =>
    setPdfQueue((prev) => prev.map((q) => (q.id === id ? { ...q, ...degisiklik } : q)));

  const dosyayiIsle = async (item) => {
    // OCR motoru ilk kullanımda dil verisini indirir; varsa yüzdeyi göster.
    const ilerleme = (oran, mesaj) => {
      const yuzde = typeof oran === "number" ? Math.round(oran * 100) : null;
      kuyrukGuncelle(item.id, {
        progress: yuzde,
        progressText: yuzde !== null && yuzde > 0 ? `${mesaj} (%${yuzde})` : mesaj
      });
    };
    try {
      const veriler = await extractSözleşmeVerileri(item.file, ilerleme);
      kuyrukGuncelle(item.id, {
        status: "Tamamlandı",
        tenant: veriler.kiraciAdi || "(Kiracı adı okunamadı)",
        error: null,
        extractedData: veriler,
        rawText: (veriler.metin || "").slice(0, 20000),
        progress: 100,
        progressText: veriler.kaynak === "ocr" ? "OCR ile okundu" : "Metin katmanından okundu"
      });
    } catch (hata) {
      kuyrukGuncelle(item.id, {
        status: "Hata",
        tenant: "",
        progress: null,
        progressText: null,
        error: hata && hata.message ? hata.message : "Belge işlenirken hata oluştu."
      });
    }
  };

  const handleFileUpload = async (files) => {
    const newItems = Array.from(files).map((file, idx) => ({
      id: Date.now() + idx,
      name: file.name,
      size: `${Math.round(file.size / 1024)} KB`,
      status: "İşleniyor",
      tenant: "",
      error: null,
      extractedData: null,
      rawText: null,
      progress: null,
      progressText: "Belge hazırlanıyor...",
      file: file
    }));
    setPdfQueue((prev) => [...prev, ...newItems]);
    // Dosyalar sırayla işlenir; OCR ağır olduğu için paralel çalıştırmıyoruz.
    for (const item of newItems) {
      await dosyayiIsle(item);
    }
  };

  const handleClearQueue = () => {
    if (confirm("Kuyruktaki tüm kayıtları temizlemek istediğinize emin misiniz?")) {
      setPdfQueue([]);
    }
  };

  const handleDeleteQueueItem = (id) => {
    const item = pdfQueue.find((q) => q.id === id);
    if (!item) return;
    if (confirm(`"${item.name}" kuyruktan kaldırılsın mı?`)) {
      setPdfQueue((prev) => prev.filter((q) => q.id !== id));
    }
  };

  const handleRetry = async (id) => {
    const item = pdfQueue.find((q) => q.id === id);
    if (!item || !item.file) return;
    kuyrukGuncelle(id, {
      status: "İşleniyor",
      error: null,
      extractedData: null,
      rawText: null,
      progress: null,
      progressText: "Belge hazırlanıyor..."
    });
    await dosyayiIsle(item);
  };

  // Formdaki taşınmazın aktif sözleşmesini, yoksa en son başlatılan sözleşmeyi bulur.
  const formSozlesmesi = (contractId) => {
    if (contractId) return contracts.find((c) => c.id === contractId) || null;
    const anahtar = trSadelestir(contractScanForm.tasinmazNo || "").trim();
    const mulk = anahtar
      ? properties.find((p) => trSadelestir(p.tasinmazNo || "").trim() === anahtar)
      : null;
    const aktif = mulk ? contracts.find((c) => c.propertyId === mulk.id && c.status === "Aktif") : null;
    return aktif || contracts.find((c) => c.id === sonSozlesmeId) || null;
  };

  // Sözleşme için eksik taksitleri ve senetleri üretir; var olanı tekrarlamaz,
  // böylece düğmeye birden fazla basmak kayıt çoğaltmaz. Takvim hesabı
  // src/leaseSchedule.mjs içinde (testli) tutulur.
  const borcVeSenetOlustur = (sozlesme, secenekler = {}) => {
    const { borc = true, senet = true } = secenekler;
    if (!sozlesme) return { taksit: 0, senet: 0 };
    const kira = Number(sozlesme.rentAmount) || 0;
    if (!kira) return { taksit: 0, senet: 0 };

    const baslangic = sozlesme.startDate ? new Date(sozlesme.startDate) : new Date();
    const mevcutTaksitler = payments.filter((p) => p.contractId === sozlesme.id);
    const mevcutSenetler = promissoryNotes.filter((n) => n.contractId === sozlesme.id);
    const mulk = properties.find((p) => p.id === sozlesme.propertyId);
    const kisi = people.find((p) => p.id === sozlesme.tenantId);

    const takvim = kiraTakvimi({
      baslangic,
      odemeGunu: sozlesme.paymentDay,
      kira,
      mevcutVadeler: mevcutTaksitler.map((p) => p.dueDate),
      senetSayisi: Number(sozlesme.senetSayisi) || SENET_SAYISI,
      senetBaslangicNo: mevcutSenetler.length + 1
    });

    // Takvimdeki her ay için kayıt üretilir; senet, aynı vadeli taksite bağlanır.
    const yeniTaksitler = (borc ? takvim.taksitler : []).map((t) => ({
      id: uid(),
      contractId: sozlesme.id,
      amount: t.amount,
      dueDate: t.dueDate,
      paidAmount: 0,
      paidDate: null,
      tur: t.tur
    }));
    const vadeTaksit = new Map(yeniTaksitler.map((t) => [t.dueDate, t.id]));
    const yeniSenetler = (senet ? takvim.senetler : []).map((s) => ({
      id: uid(),
      contractId: sozlesme.id,
      tenantId: sozlesme.tenantId,
      tenantName: (kisi && kisi.name) || "Kiracı",
      propertyId: sozlesme.propertyId,
      mulkAdi: (mulk && (mulk.tasinmazNo || mulk.ad)) || "",
      senetNo: s.senetNo,
      dueDate: s.dueDate,
      amount: s.amount,
      status: "Ödenmedi (Senet)",
      // Senet, aynı vadeli taksitle eşleştirilir (varsa eski kayıtla da).
      paymentId:
        vadeTaksit.get(s.dueDate) ||
        ((mevcutTaksitler.find((p) => p.dueDate === s.dueDate) || {}).id || "")
    }));

    if (yeniTaksitler.length) {
      persist(STORAGE_KEYS.payments, [...payments, ...yeniTaksitler], setPayments);
    }
    if (yeniSenetler.length) {
      saveNotes([...yeniSenetler, ...promissoryNotes]);
    }
    return { taksit: yeniTaksitler.length, senet: yeniSenetler.length };
  };

  // Sözleşmeyi başlatır: mülk + kiracı + sözleşme kaydı, ardından 12 aylık borç
  // (1 peşin + 11 senetli taksit) ve 11 senet.
  const handleActionStartContract = () => {
    if (!contractScanForm.tasinmazNo || !contractScanForm.tenantName) {
      alert("Lütfen taşınmaz numarası ve kiracı adını doldurun!");
      return false;
    }
    const kira = Number(contractScanForm.rentAmount) || 0;
    if (!kira) {
      alert("Aylık kira bedeli girilmeden sözleşme borçlandırılamaz.");
      return false;
    }
    const ayniMulk = properties.find(
      (p) =>
        trSadelestir(p.tasinmazNo || "").trim() === trSadelestir(contractScanForm.tasinmazNo).trim()
    );
    const varOlan = ayniMulk
      ? contracts.find((c) => c.propertyId === ayniMulk.id && c.status === "Aktif")
      : null;
    if (varOlan) {
      alert(
        `"${contractScanForm.tasinmazNo}" için zaten aktif bir sözleşme var.\n\n` +
          "Aynı taşınmazı iki kez borçlandırmamak için önce mevcut sözleşmeyi sonlandırın."
      );
      return false;
    }

    const newPropertyId = uid();
    const newTenantId = uid();

    const newProp = {
      id: newPropertyId,
      tasinmazNo: contractScanForm.tasinmazNo,
      ad: contractScanForm.propertyAd || "Yeni Mülk",
      ilce: contractScanForm.ilce || "Merkez",
      landlordName: contractScanForm.landlordName || "",
      durum: "Dolu",
      kiraBedeli: kira,
      tenantName: contractScanForm.tenantName
    };
    saveProperty(newProp);

    const newTen = {
      id: newTenantId,
      name: contractScanForm.tenantName,
      phone: contractScanForm.tenantPhone,
      tc: contractScanForm.tenantTc,
      address: contractScanForm.tenantAddress,
      propertyId: newPropertyId,
      rentAmount: kira,
      role: "Kiracı"
    };
    savePerson(newTen);

    const baslangic = contractScanForm.startDate ? new Date(contractScanForm.startDate) : new Date();
    const odemeGunu =
      Number((String(contractScanForm.odemeGunu || "").match(/\d{1,2}/) || [])[0]) || baslangic.getDate();

    const sozlesme = {
      id: uid(),
      propertyId: newPropertyId,
      tenantId: newTenantId,
      startDate: isoTarih(baslangic),
      endDate: vadeTarihi(baslangic, KIRA_AYI, baslangic.getDate()),
      rentAmount: kira,
      paymentDay: odemeGunu,
      senetSayisi: SENET_SAYISI,
      deposit: Number(contractScanForm.deposit) || 0,
      landlordPhone: contractScanForm.landlordPhone || "",
      iban: contractScanForm.iban || "",
      leaseDuration: contractScanForm.leaseDuration || "",
      paymentMethod: contractScanForm.paymentMethod || "",
      status: "Aktif",
      createdAt: new Date().toISOString()
    };
    saveContract(sozlesme);
    setSonSozlesmeId(sozlesme.id);

    const sonuc = borcVeSenetOlustur(sozlesme);

    alert(
      "Sözleşme başlatıldı ve kaydedildi.\n\n" +
        `• Mülk: ${contractScanForm.tasinmazNo}\n` +
        `• Kiracı: ${contractScanForm.tenantName}\n` +
        `• Aylık kira: ${fmtMoney(kira)}\n` +
        `• Borç: ${sonuc.taksit} ay (1 peşin + ${SENET_SAYISI - 1} taksit)\n` +
        `• Senet: ${sonuc.senet} adet (ilk ay peşin, senet düzenlenmez)\n\n` +
        "Bekleyen taksit ve senetleri Ödemeler & Muhasebe ile Senet Yönetimi bölümünden takip edebilirsiniz."
    );
    return sozlesme.id;
  };

  // Yalnızca eksik borçları tamamlar (sözleşmeyi yeniden oluşturmaz).
  const handleActionAutoDebit = (contractId) => {
    const sozlesme = formSozlesmesi(contractId);
    if (!sozlesme) {
      alert("Borçlandırma bir sözleşmeye bağlanır. Önce sözleşmeyi başlatın.");
      return false;
    }
    const sonuc = borcVeSenetOlustur(sozlesme, { senet: false });
    alert(
      sonuc.taksit
        ? `${sonuc.taksit} adet eksik taksit borcu oluşturuldu.`
        : "Eksik taksit yok; borçlandırma güncel."
    );
    return true;
  };

  // Yalnızca eksik senetleri tamamlar.
  const handleActionCreateNotes = (contractId) => {
    const sozlesme = formSozlesmesi(contractId);
    if (!sozlesme) {
      alert("Senet takibi bir sözleşmeye bağlanır. Önce sözleşmeyi başlatın.");
      return false;
    }
    const sonuc = borcVeSenetOlustur(sozlesme, { borc: false });
    alert(
      sonuc.senet
        ? `${sonuc.senet} adet senet oluşturuldu.`
        : "Eksik senet yok; senet listesi güncel."
    );
    return true;
  };
  
  const handleTransferToForm = (item) => {
    const d = item?.extractedData;
    if (!d) {
      alert("Bu dosyadan okunmuş veri bulunmuyor. Önce belgeyi tarayın.");
      return;
    }

    // Taşınmaz numarası zorunlu olduğu için sırasıyla: "C Blok 27" gibi
    // blok+daire, ada/parsel.daire, yoksa dosya adı ("C blok 27.pdf").
    const daire = d.daireNo ? `Daire ${d.daireNo}` : "";
    const tasinmazNo =
      d.blokDaire ||
      [d.adaParsel, d.daireNo].filter(Boolean).join(".") ||
      (item.name || "").replace(/\.(pdf|jpe?g|png)$/i, "").trim();

    setContractScanForm({
      tasinmazNo,
      propertyAd: [d.cins, daire].filter(Boolean).join(" · ") || "Sözleşmeden Taranan Mülk",
      ilce: d.ilIlce || d.mahalle || "",
      landlordName: d.malikAdi || contractScanForm.landlordName || "",
      tenantName: d.kiraciAdi || "",
      tenantPhone: (d.kiraciTel || "").split(/[-/]/)[0].trim(),
      tenantTc: d.kiraciTc || "",
      tenantAddress: d.kiraciAdres || "",
      rentAmount: d.kiraBedeli || d.aylikKira || "",
      startDate: d.kiraBaslangic || new Date().toISOString().split("T")[0],
      odemeGunu: d.odemeGunu || "",
      deposit: d.depozitoTutar || "",
      docUrl: null,
      landlordPhone: d.malikTel || "",
      iban: d.iban || "",
      leaseDuration: d.akdinSuresi || "",
      paymentMethod: d.odemeSekli || ""
    });
    window.scrollTo({ top: 0, behavior: "smooth" });

    const eksik = [];
    if (!d.kiraciAdi) eksik.push("kiracı adı");
    if (!d.kiraciTc) eksik.push("T.C. kimlik no");
    if (!d.aylikKira) eksik.push("aylık kira bedeli");
    if (!d.kiraBaslangic) eksik.push("akdin başlangıç tarihi");
    if (!d.kiraciAdres) eksik.push("kiracı adresi");

    const ozet = [
      d.kiraciAdi && `Kiracı: ${d.kiraciAdi}`,
      d.kiraciTc && `T.C.: ${d.kiraciTc}`,
      d.aylikKira && `Aylık kira: ${d.aylikKira} ₺`,
      d.yillikKira && `Yıllık kira: ${d.yillikKira} ₺`,
      d.kiraBaslangic && `Başlangıç: ${d.kiraBaslangic}`,
      d.iban && `IBAN: ${d.iban}`,
      d.depozitoTutar && `Depozito: ${d.depozitoTutar} ₺`,
      d.odemeGunu && `Ödeme günü: her ayın ${d.odemeGunu}. günü`
    ]
      .filter(Boolean)
      .join("\n");

    alert(
      `"${item.name}" dosyasından okunan veriler forma aktarıldı.\n\n${ozet}` +
        (eksik.length ? `\n\nOkunamayan alanları elle tamamlayın: ${eksik.join(", ")}.` : "") +
        (d.kaynak === "ocr"
          ? "\n\n(Kaynak: OCR — taranmış belge. Tutar ve numaraları kontrol edin.)"
          : "\n\n(Kaynak: PDF metin katmanı)")
    );
  };

  // --- Oturum ve hesap yönetimi -------------------------------------------
  // Bulut durumunu depolama katmanından arayüze taşır.
  useEffect(() => {
    onCloudStatus((state, detail) => {
      setCloudState(state);
      setCloudDetail(detail);
    });
    onDepolamaDurumu((durum, detay) => {
      setDepolamaUyari({ durum, detay });
    });
  }, []);

  const loadAccountRole = async (user) => {
    try {
      const { data } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();
      if (data?.role === "owner" || data?.role === "tenant") return data.role;
    } catch (e) {
      /* profil tablosu kurulmadıysa metaveriye düşülür */
    }
    const meta = user?.user_metadata?.role;
    if (meta === "owner" || meta === "tenant") return meta;
    return "owner";
  };

  // Kiracı yalnızca kendi e-postasına yayınlanmış kaydı görür; süzme RLS'te.
  const loadTenantView = async () => {
    try {
      const { data, error } = await supabase
        .from("tenant_access")
        .select("*")
        .order("updated_at", { ascending: false });
      if (error) throw error;
      reportCloud("ok");
      setTenantView(data || []);
    } catch (e) {
      reportCloud("error", hataMetni(e));
      setTenantView([]);
    }
  };

  // Eski sürüm tek bir paylaşılan yerel alan kullanıyordu (hasyek:*). İlk girişte
  // bu kayıtları kullanıcının kendi alanına taşıyoruz ki başka hesap devralmasın.
  const migrateLegacyLocalData = async () => {
    // Eski kayıtlar kullanıcının alanına taşınır. Yerel alan dolu olabileceği
    // için taşıma buluta da yapılır ve hiçbir adım oturum akışını bozmaz.
    const tasinacak = [];
    for (const key of Object.values(STORAGE_KEYS)) {
      let eski = null;
      try {
        eski = localStorage.getItem(key);
      } catch (e) {
        eski = null;
      }
      if (eski === null) continue;
      try {
        if (localStorage.getItem(localKeyFor(key)) === null) {
          yerelYaz(localKeyFor(key), eski);
        }
      } catch (e) {
        /* yerel kopya yazılamadı; değer elimizde, buluta gönderilecek */
      }
      tasinacak.push({ key, deger: eski });
      try {
        localStorage.removeItem(key);
      } catch (e) {
        /* yoksay */
      }
    }
    for (const { key, deger } of tasinacak) {
      try {
        await window.storage.set(key, deger);
      } catch (e) {
        /* bulut yoksa yerel kopya yeterli */
      }
    }
    return tasinacak.map((t) => t.key);
  };

  const applySession = async (s) => {
    setSessionUser(s.user.id);
    setSession(s);
    const rol = await loadAccountRole(s.user);
    setAccountRole(rol);
    if (rol === "owner") await migrateLegacyLocalData();
    else await loadTenantView();
  };

  // Açılışta mevcut oturumu geri yükle, sonra değişiklikleri dinle.
  useEffect(() => {
    let alive = true;
    let abonelik = null;
    (async () => {
      let data = null;
      try {
        const result = await supabase.auth.getSession();
        data = result?.data;
        if (alive && data?.session) await applySession(data.session);
      } catch (e) {
        reportCloud("error", hataMetni(e));
      }
      if (!alive) return;
      setAuthReady(!!data?.session);
      const res = supabase.auth.onAuthStateChange(async (evt, s) => {
        if (!alive) return;
        if (evt === "SIGNED_OUT" || !s) {
          setSessionUser(null);
          setSession(null);
          setAccountRole("owner");
          setTenantView([]);
          return;
        }
        await applySession(s);
      });
      abonelik = res?.data?.subscription || null;
    })();
    return () => {
      alive = false;
      try {
        abonelik?.unsubscribe();
      } catch (e) {
        /* yok say */
      }
    };
  }, []);

  const handleLogin = async () => {
    setAuthError("");
    setInfoMessage("");
    if (!loginEmail.trim() || !loginPassword) {
      setAuthError("E-posta ve şifrenizi girin.");
      return;
    }
    setAuthBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: loginEmail.trim(),
        password: loginPassword
      });
      if (error) {
        setAuthError(turkceAuthHatasi(error.message));
        return;
      }
      setLoginPassword("");
    } catch (e) {
      setAuthError(turkceAuthHatasi(hataMetni(e)));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignup = async () => {
    setAuthError("");
    setInfoMessage("");
    if (!signupName.trim() || !signupEmail.trim() || !signupPassword) {
      setAuthError("Ad soyad, e-posta ve şifre zorunludur.");
      return;
    }
    if (signupPassword.length < 6) {
      setAuthError("Şifre en az 6 karakter olmalı.");
      return;
    }
    setAuthBusy(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: signupEmail.trim(),
        password: signupPassword,
        options: {
          data: {
            full_name: signupName.trim(),
            phone: signupPhone.trim(),
            role: signupRole
          }
        }
      });
      if (error) {
        setAuthError(turkceAuthHatasi(error.message));
        return;
      }
      if (data?.user) {
        try {
          // Rolün kalıcı kaydı; şema kurulmadıysa user_metadata'da kalır.
          await supabase.from("profiles").upsert({
            id: data.user.id,
            role: signupRole,
            full_name: signupName.trim(),
            phone: signupPhone.trim()
          });
        } catch (e) {
          /* yok say */
        }
      }
      setSignupPassword("");
      if (!data?.session) {
        setInfoMessage(
          `Hesabınız oluşturuldu. Giriş yapabilmek için ${signupEmail.trim()} adresine gelen doğrulama bağlantısına tıklayın.`
        );
        setLoginEmail(signupEmail.trim());
        setScreen("login");
      }
    } catch (e) {
      setAuthError(turkceAuthHatasi(hataMetni(e)));
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePasswordReset = async () => {
    setAuthError("");
    setInfoMessage("");
    if (!loginEmail.trim()) {
      setAuthError("Şifre sıfırlama için önce e-posta adresinizi girin.");
      return;
    }
    setAuthBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        loginEmail.trim()
      );
      if (error) {
        setAuthError(turkceAuthHatasi(error.message));
        return;
      }
      setInfoMessage(
        `Şifre sıfırlama bağlantısı ${loginEmail.trim()} adresine gönderildi. Bağlantıya tıklayıp yeni şifrenizi belirleyin.`
      );
    } catch (e) {
      setAuthError(turkceAuthHatasi(hataMetni(e)));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      /* yerel oturumu yine de kapatıyoruz */
    }
    setSessionUser(null);
    setSession(null);
    setAccountRole("owner");
    setTenantView([]);
    setScreen("login");
    setLoginPassword("");
    setAuthError("");
    setInfoMessage("");
  };

  const handlePasswordChange = async () => {
    setProfilMesaji("");
    if (yeniSifre.length < 6) {
      setProfilMesaji("Yeni şifre en az 6 karakter olmalı.");
      return;
    }
    setAuthBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: yeniSifre });
      if (error) {
        setProfilMesaji(turkceAuthHatasi(error.message));
        return;
      }
      setYeniSifre("");
      setProfilMesaji("Şifreniz güncellendi.");
    } catch (e) {
      setProfilMesaji(turkceAuthHatasi(hataMetni(e)));
    } finally {
      setAuthBusy(false);
    }
  };

  // Buluta gönderilememiş (bekleyen) kayıtları tekrar dener. Başarılı olanlar
  // listeden çıkar; olmayanlar bir sonraki açılışta yeniden denenir.
  const bekleyenleriGonder = async () => {
    for (const key of bekleyenOku()) {
      let deger = null;
      try {
        deger = localStorage.getItem(localKeyFor(key));
      } catch (e) {
        deger = null;
      }
      if (deger === null) {
        bekleyenCikar(key);
        continue;
      }
      try {
        const sonuc = await window.storage.set(key, deger);
        if (!sonuc || sonuc.cloud) bekleyenCikar(key);
      } catch (e) {
        /* bir sonraki açılışta tekrar denenir */
      }
    }
  };

  // Veriler yalnızca oturum bilindikten sonra, o kullanıcının alanından yüklenir.
  useEffect(() => {
    if (!session) {
      setLoaded(true);
      return;
    }
    if (!authReady) return;
    let alive = true;
    (async () => {
      const load = async (key, setter, fallback) => {
        try {
          const res = await window.storage.get(key);
          if (alive) {
            if (res && res.value) {
              const parsed = JSON.parse(res.value);
              setter(dropLegacySeed(parsed));
            } else {
              setter(fallback);
            }
          }
        } catch (e) {
          if (alive) setter(fallback);
        }
      };
      await Promise.all([
        load(STORAGE_KEYS.properties, setProperties, []),
        load(STORAGE_KEYS.people, setPeople, []),
        load(STORAGE_KEYS.contracts, setContracts, []),
        load(STORAGE_KEYS.payments, setPayments, []),
        load(STORAGE_KEYS.expenses, setExpenses, []),
        load(STORAGE_KEYS.maintenance, setMaintenance, []),
        load(STORAGE_KEYS.promissoryNotes, setPromissoryNotes, []),
        load(STORAGE_KEYS.documents, setDocuments, []),
        load(STORAGE_KEYS.bankStatements, setBankStatements, []),
        load(STORAGE_KEYS.bankIntegrations, setBankIntegrations, []),
        load(STORAGE_KEYS.accountingIntegration, setAccountingData, {
          product: "Logo Yazılım",
          firmaUnvani: "HAS YEK YAPI İNŞAAT TİCARET A.Ş.",
          vergiDairesi: "Pendik V.D.",
          vkn: "4580392817",
          sehir: "İstanbul",
          ilce: "Pendik",
          adres: "Yenişehir Mah. Reyhan Cad. No:43",
          connected: true
        }),
        load(STORAGE_KEYS.profile, setProfile, {
          firstName: "",
          lastName: "",
          email: session?.user?.email || ""
        }),
        load(STORAGE_KEYS.opacity, setUiOpacity, 0.95),
        load(
          STORAGE_KEYS.notifications,
          setBildirimAyarlari,
          DEFAULT_BILDIRIM_AYARLARI
        )
      ]);
      if (alive) setLoaded(true);
      // Bir önceki oturumda buluta gönderilememiş kayıtlar varsa şimdi gönder.
      await bekleyenleriGonder();
    })();
    return () => {
      alive = false;
    };
  }, [authReady, session?.user?.id]);

  // Hesap e-postası ve adı, profilde eksikse oturum bilgisinden tamamlanır.
  useEffect(() => {
    if (!loaded || !session) return;
    const eposta = session.user.email || "";
    const metaAd = (session.user.user_metadata?.full_name || "").trim();
    setProfile((p) => {
      if (p.email === eposta && (p.firstName || !metaAd)) return p;
      const next = { ...p, email: eposta || p.email };
      if (!next.firstName && metaAd) {
        const [ilk, ...kalan] = metaAd.split(" ");
        next.firstName = ilk;
        next.lastName = kalan.join(" ");
      }
      return next;
    });
  }, [loaded, session?.user?.id]);

  // Kayıt hiçbir yere yazılamadığında kullanıcıyı uyarır (oturumda bir kez
  // sesli uyarı, her zaman görünür bildirim şeridi).
  const kayitHatasiniBildir = (key, mesaj) => {
    setDepolamaUyari({ durum: "kayip", detay: mesaj });
    if (depolamaKayipUyarildi) return;
    depolamaKayipUyarildi = true;
    alert(
      "Bilgiler kaydedilemedi!\n\n" +
        mesaj +
        "\n\nBu durum genellikle tarayıcının yerel alanının (localStorage) dolmasından " +
        "kaynaklanır. Üstte çıkan \"Yerel kopyaları temizle\" düğmesiyle alanı boşaltıp " +
        "tekrar deneyebilirsiniz. Verilerinizin asıl kopyası bulutta olduğu için silinmez."
    );
  };

  // Yerel kopyaları siler ve veriyi buluttan yeniden yükler.
  const yerelKopyalariTemizle = () => {
    if (
      !confirm(
        "Bu cihazdaki yerel kopyalar temizlenecek ve veriler buluttan yeniden yüklenecek.\n\n" +
          "İnternet bağlantınızın açık olduğundan emin olun. Devam edilsin mi?"
      )
    ) {
      return;
    }
    for (const k of Object.values(STORAGE_KEYS)) {
      try {
        localStorage.removeItem(k);
      } catch (e) {
        /* yoksay */
      }
      if (!bekleyenOku().includes(k)) {
        try {
          localStorage.removeItem(localKeyFor(k));
        } catch (e) {
          /* yoksay */
        }
      }
    }
    depolamaKayipUyarildi = false;
    setDepolamaUyari(null);
    window.location.reload();
  };

  const persist = async (key, value, setter) => {
    setter(value);
    try {
      const sonuc = await window.storage.set(key, JSON.stringify(value));
      // Hiçbir yere yazılamadıysa kullanıcı bunu bilmeli: aksi hâlde kaybeder.
      if (sonuc && sonuc.cloud === false && sonuc.local === false) {
        kayitHatasiniBildir(key, `"${key}" ne bu cihaza ne buluta kaydedilebildi.`);
      }
    } catch (e) {
      console.error("Kayıt hatasi:", key, e);
      kayitHatasiniBildir(key, hataMetni(e));
    }
  };
  const upsert = (list, item) => {
    const idx = list.findIndex((x) => x.id === item.id);
    if (idx === -1) return [...list, item];
    const copy = [...list];
    copy[idx] = item;
    return copy;
  };
  const removeById = (list, id) => list.filter((x) => x.id !== id);

  const saveProperty = (p) =>
    persist(STORAGE_KEYS.properties, upsert(properties, p), setProperties);
  // Mülkü, sözleşmelerini ve onlara bağlı taksit/senetleri ile birlikte siler;
  // geride sahipsiz borç kaydı kalmaz. Kiracı kişi kayıtları korunur.
  const deletePropertyCompletely = (id) => {
    const sozlesmeIdleri = new Set(
      contracts.filter((c) => c.propertyId === id).map((c) => c.id)
    );
    persist(
      STORAGE_KEYS.properties,
      removeById(properties, id),
      setProperties
    );
    if (sozlesmeIdleri.size) {
      persist(
        STORAGE_KEYS.contracts,
        contracts.filter((c) => !sozlesmeIdleri.has(c.id)),
        setContracts
      );
      persist(
        STORAGE_KEYS.payments,
        payments.filter((p) => !sozlesmeIdleri.has(p.contractId)),
        setPayments
      );
      persist(
        STORAGE_KEYS.promissoryNotes,
        promissoryNotes.filter((n) => !sozlesmeIdleri.has(n.contractId)),
        setPromissoryNotes
      );
    }
    setSelectedPropertyId(null);
  };

  // Taksiti ödendi işaretler: ödenen tutar, ödeme tarihi ve bağlı senet güncellenir.
  // Kalan borç ayrı tutulmaz; taksitlerden hesaplandığı için kendiliğinden düşer.
  const taksitiOdendiIsaretle = (paymentId) => {
    const t = payments.find((x) => x.id === paymentId);
    if (!t) return;
    const tarih = isoTarih(new Date());
    persist(
      STORAGE_KEYS.payments,
      payments.map((x) =>
        x.id === paymentId ? { ...x, paidAmount: Number(x.amount) || 0, paidDate: tarih } : x
      ),
      setPayments
    );
    if (promissoryNotes.some((n) => n.paymentId === paymentId)) {
      persist(
        STORAGE_KEYS.promissoryNotes,
        promissoryNotes.map((n) =>
          n.paymentId === paymentId ? { ...n, status: "Ödendi (Senet)" } : n
        ),
        setPromissoryNotes
      );
    }
  };
  const savePerson = (p) => {
    const sonraki = upsert(peopleRef.current, p);
    peopleRef.current = sonraki;
    persist(STORAGE_KEYS.people, sonraki, setPeople);
  };

  // Kiracının kendi hesabından göreceği veri paketi: aktif sözleşme + o
  // sözleşmeye bağlı ödemeler. Hem elle hem otomatik yayında aynı kaynak.
  const buildTenantAccessPayload = (tenant, eposta) => {
    const sozlesme =
      contracts.find((c) => c.tenantId === tenant.id && c.status === "Aktif") ||
      contracts.find((c) => c.tenantId === tenant.id);
    const odemeler = payments
      .filter((p) => sozlesme && p.contractId === sozlesme.id)
      .map((p) => ({
        id: p.id,
        dueDate: p.dueDate,
        amount: p.amount,
        paidAmount: p.paidAmount || 0,
        paidDate: p.paidDate || null
      }));

    return {
      owner_id: session?.user?.id || null,
      tenant_email: eposta,
      tenant_name: tenant.name || "",
      tenant_phone: (tenant.phone || "").trim(),
      bildirim_ayarlari: tenantBildirimAyarlari(tenant),
      property_label: sozlesme
        ? propertyDisplayName(properties.find((x) => x.id === sozlesme.propertyId))
        : "",
      rent_amount: Number(sozlesme?.rentAmount || tenant.rentAmount || 0),
      start_date: sozlesme?.startDate || null,
      end_date: sozlesme?.endDate || null,
      payments: odemeler,
      updated_at: new Date().toISOString()
    };
  };

  // Yalnızca anlamlı alanlardan imza üretir; aynı veri ikinci kez yazılmaz.
  const tenantAccessSignature = (kayit) =>
    JSON.stringify({
      email: kayit.tenant_email,
      name: kayit.tenant_name,
      property: kayit.property_label,
      rent: kayit.rent_amount,
      start: kayit.start_date,
      end: kayit.end_date,
      payments: kayit.payments,
      bildirim: kayit.bildirim_ayarlari || {}
    });

  // Kaydı Supabase'e yayınlar/günceller. Kiracı bu satırı yalnızca e-postası
  // eşleştiği için okuyabilir (RLS). sessiz=true iken bildirim göstermez.
  const publishTenantAccess = async (tenant, eposta, opts = {}) => {
    const sessiz = opts.silent === true;
    const temizEposta = (eposta || "").trim().toLowerCase();
    if (!temizEposta) {
      if (!sessiz) alert("Önce kiracının e-posta adresini girin.");
      return false;
    }
    if (!session?.user?.id) {
      if (!sessiz) alert("Bu işlem için oturum açmanız gerekiyor.");
      return false;
    }

    const kayit = buildTenantAccessPayload(tenant, temizEposta);
    const imza = tenantAccessSignature(kayit);
    // E-posta değişmişse eski adrese yayınlanmış satır ortada kalmamalı.
    const eskiEposta = (tenant.tenantShare?.email || "").trim().toLowerCase();

    try {
      const { data: mevcut, error: aramaHatasi } = await supabase
        .from("tenant_access")
        .select("id")
        .eq("owner_id", session.user.id)
        .eq("tenant_email", temizEposta)
        .maybeSingle();
      if (aramaHatasi) throw aramaHatasi;

      if (mevcut?.id) {
        const { error } = await supabase
          .from("tenant_access")
          .update(kayit)
          .eq("id", mevcut.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("tenant_access").insert(kayit);
        if (error) throw error;
      }

      if (eskiEposta && eskiEposta !== temizEposta) {
        try {
          await supabase
            .from("tenant_access")
            .delete()
            .eq("owner_id", session.user.id)
            .eq("tenant_email", eskiEposta);
        } catch (e) {
          /* eski satır silinemese de yeni yayın geçerlidir */
        }
      }

      reportCloud("ok");
      // İmzayı sakla: sonraki değişiklikte tazelenmesi gerektiğini anlarız.
      const guncel = peopleRef.current.find((x) => x.id === tenant.id) || tenant;
      savePerson({
        ...guncel,
        email: temizEposta,
        tenantShare: {
          email: temizEposta,
          publishedAt: new Date().toISOString(),
          signature: imza
        }
      });
      if (!sessiz) {
        alert(
          `${tenant.name} için ${kayit.payments.length} ödeme kaydı kiracı girişine açıldı.`
        );
      }
      return true;
    } catch (e) {
      reportCloud("error", hataMetni(e));
      if (!sessiz) {
        alert(
          "Kayıt yayınlanamadı: " +
            hataMetni(e) +
            "\n\nSupabase tarafında supabase/schema.sql dosyasının çalıştırıldığından emin olun."
        );
      }
      return false;
    }
  };

  // Yayını kapatır: satırı siler ve kiracıdaki yayın işaretini kaldırır.
  const unpublishTenantAccess = async (tenant) => {
    const eposta = (tenant.tenantShare?.email || tenant.email || "")
      .trim()
      .toLowerCase();
    if (!session?.user?.id || !eposta) return;
    try {
      const { error } = await supabase
        .from("tenant_access")
        .delete()
        .eq("owner_id", session.user.id)
        .eq("tenant_email", eposta);
      if (error) throw error;
      reportCloud("ok");
      const kalan = {
        ...(peopleRef.current.find((x) => x.id === tenant.id) || tenant)
      };
      delete kalan.tenantShare;
      savePerson(kalan);
      alert(`${tenant.name} için kiracı girişi kapatıldı.`);
    } catch (e) {
      reportCloud("error", hataMetni(e));
      alert("Yayın kapatılamadı: " + hataMetni(e));
    }
  };

  // Otomatik tazeleme: yayınlanmış kiracıların kaydı, sözleşme veya ödeme
  // değiştiğinde kendiliğinden güncellenir. Aynı veri için tekrar yazmaz.
  useEffect(() => {
    if (!loaded || !session?.user?.id || accountRole !== "owner") return;
    if (cloudState === "error") return; // bulut çalışmıyorsa boşuna denemeyelim

    // Hedef e-posta kiracı kaydındaki güncel adrestir; yayın işareti yalnızca
    // son yayınlanan adresi taşır.
    const bekleyenler = people
      .filter((k) => k.role === "Kiracı" && k.tenantShare)
      .map((k) => ({
        kiraci: k,
        eposta: (k.email || k.tenantShare.email || "").trim().toLowerCase(),
        eskiEposta: (k.tenantShare.email || "").trim().toLowerCase()
      }))
      .filter(({ kiraci, eposta, eskiEposta }) => {
        if (!eposta) return false;
        if (eskiEposta !== eposta) return true;
        const kayit = buildTenantAccessPayload(kiraci, eposta);
        return tenantAccessSignature(kayit) !== kiraci.tenantShare.signature;
      });
    if (bekleyenler.length === 0) return;

    const zamanlayici = setTimeout(() => {
      bekleyenler.forEach(({ kiraci, eposta }) =>
        publishTenantAccess(kiraci, eposta, { silent: true })
      );
    }, 1200);
    return () => clearTimeout(zamanlayici);
  }, [
    loaded,
    session?.user?.id,
    accountRole,
    cloudState,
    people,
    contracts,
    payments,
    properties
  ]);
  // --- Bildirimler ---------------------------------------------------------
  const saveBildirimAyarlari = (yeni) =>
    persist(STORAGE_KEYS.notifications, yeni, setBildirimAyarlari);

  // Kiracı ayarında "genel ayarı kullan" seçilirse alan tamamen silinir.
  const tenantBildirimGuncelle = (anahtar, deger) => {
    setTenantBildirimDraft((onceki) => {
      const yeni = { ...onceki };
      if (deger === null || deger === undefined || deger === "") {
        delete yeni[anahtar];
      } else {
        yeni[anahtar] = deger;
      }
      return yeni;
    });
  };

  const bildirimKayitlariniYukle = async () => {
    if (!session?.user?.id) return;
    try {
      const { data, error } = await supabase
        .from("bildirim_kayitlari")
        .select("id,tur,kanal,alici,durum,hata,gonderim_gun,created_at")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      setBildirimKayitlari(data || []);
    } catch (e) {
      setBildirimKayitlari([]);
    }
  };

  // Sunucudaki günlük fonksiyonu elde çalıştırır (test / anında gönderim).
  const bildirimleriSimdiCalistir = async () => {
    setBildirimMesaji("");
    setBildirimCalisiyor(true);
    try {
      const { data, error } = await supabase.functions.invoke(
        "gunluk-bildirim",
        { body: { zorla: true } }
      );
      if (error) throw error;
      const ozet = data || {};
      if (ozet.hata && !ozet.gonderilen) {
        setBildirimMesaji(String(ozet.hata));
      } else {
        const ilkHata =
          Array.isArray(ozet.ayrinti) && ozet.ayrinti.length > 0
            ? " İlk hata: " + (ozet.ayrinti[0].hata || "")
            : "";
        setBildirimMesaji(
          `${ozet.gonderilen || 0} bildirim gönderildi, ${ozet.atlanan || 0} atlandı` +
            (ozet.hata ? `, ${ozet.hata} hata.` : ".") +
            ilkHata
        );
      }
      await bildirimKayitlariniYukle();
    } catch (e) {
      setBildirimMesaji(
        "Çalıştırılamadı: " +
          hataMetni(e) +
          " · Fonksiyon kurulu mu? (supabase functions deploy gunluk-bildirim)"
      );
    } finally {
      setBildirimCalisiyor(false);
    }
  };

  useEffect(() => {
    if (!loaded || !session?.user?.id || accountRole !== "owner") return;
    bildirimKayitlariniYukle();
  }, [loaded, session?.user?.id, accountRole]);

  // Kiracı panelindeki bildirim geçmişi. Sunucu tarafı süzme RLS'te: kiracı
  // yalnızca kendi e-postasına gönderilen kayıtları okuyabilir, malike giden
  // gecikme bildirimleri görünmez (alici_tur = 'malik').
  const kiraciBildirimleriniYukle = async () => {
    if (!session?.user?.id) return;
    try {
      const { data, error } = await supabase
        .from("bildirim_kayitlari")
        .select("id,tur,kanal,durum,hata,gonderim_gun,created_at,payment_id")
        .eq("alici_tur", "kiraci")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      setKiraciBildirimleri(
        (data || []).filter((k) => !k.alici_tur || k.alici_tur === "kiraci")
      );
    } catch (e) {
      setKiraciBildirimleri([]);
    }
  };

  useEffect(() => {
    if (!loaded || !session?.user?.id || accountRole !== "tenant") return;
    kiraciBildirimleriniYukle();
  }, [loaded, session?.user?.id, accountRole]);

  const deleteTenantCompletely = (id) => {
    persist(STORAGE_KEYS.people, removeById(people, id), setPeople);
    setSelectedTenantId(null);
  };
  // Sözleşmeyi, ona bağlı taksit ve senetlerle birlikte siler. Kiracı ve mülk kalır.
  const deleteContractCascade = (id) => {
    persist(STORAGE_KEYS.contracts, removeById(contracts, id), setContracts);
    persist(
      STORAGE_KEYS.payments,
      payments.filter((p) => p.contractId !== id),
      setPayments
    );
    saveNotes(promissoryNotes.filter((n) => n.contractId !== id));
    if (sonSozlesmeId === id) setSonSozlesmeId(null);
  };
  const saveContract = (c) =>
    persist(STORAGE_KEYS.contracts, upsert(contracts, c), setContracts);
  const saveMaintenance = (m) =>
    persist(STORAGE_KEYS.maintenance, upsert(maintenance, m), setMaintenance);
  const deleteMaintenance = (id) =>
    persist(
      STORAGE_KEYS.maintenance,
      removeById(maintenance, id),
      setMaintenance
    );
  const saveProfile = (p) => persist(STORAGE_KEYS.profile, p, setProfile);
  const saveNotes = (notes) =>
    persist(STORAGE_KEYS.promissoryNotes, notes, setPromissoryNotes);
  const saveDocuments = (docs) =>
    persist(STORAGE_KEYS.documents, docs, setDocuments);
  const saveBankStatements = (st) =>
    persist(STORAGE_KEYS.bankStatements, st, setBankStatements);
  const saveOpacity = (val) =>
    persist(STORAGE_KEYS.opacity, val, setUiOpacity);
    const sistemiSifirla = async () => {
    if (
      !confirm(
        "Tüm kayıtları silmek istediğinizden emin misiniz? Bu işlem geri alınamaz!"
      )
    ) {
      return;
    }
    try {
      const bos = JSON.stringify([]);
      const listeAnahtarlari = [
        STORAGE_KEYS.properties,
        STORAGE_KEYS.people,
        STORAGE_KEYS.contracts,
        STORAGE_KEYS.payments,
        STORAGE_KEYS.promissoryNotes,
        STORAGE_KEYS.expenses,
        STORAGE_KEYS.maintenance,
        STORAGE_KEYS.documents,
        STORAGE_KEYS.bankStatements,
        STORAGE_KEYS.bankIntegrations
      ];
      for (const k of listeAnahtarlari) {
        await window.storage.set(k, bos);
      }
      await window.storage.set(
        STORAGE_KEYS.notifications,
        JSON.stringify(DEFAULT_BILDIRIM_AYARLARI)
      );

      // Kiracılara yayınlanmış kayıtlar da silinmeli; yoksa kiracı paneli
      // eski sözleşme ve ödemeleri göstermeye devam eder.
      let yayinNotu = "";
      if (session?.user?.id) {
        const { error } = await supabase
          .from("tenant_access")
          .delete()
          .eq("owner_id", session.user.id);
        if (error) {
          yayinNotu =
            "\n\nUyarı: Kiracı girişi kayıtları silinemedi (" +
            hataMetni(error) +
            "). Kiracılar eski verileri görmeye devam edebilir.";
        }
      }

      setProperties([]);
      setPeople([]);
      setContracts([]);
      setPayments([]);
      setPromissoryNotes([]);
      setExpenses([]);
      setMaintenance([]);
      setDocuments([]);
      setBankStatements([]);
      setBankIntegrations([]);
      setBildirimAyarlari(DEFAULT_BILDIRIM_AYARLARI);
      setSonSozlesmeId(null);
      setYuklenenEkstre(null);
      setEkstreOkunamayanlar([]);
      setIslemDurumu("");
      bekleyenYaz([]);

      alert(
        "Tüm kayıtlar silindi. Uygulama boş bir portföyle devam ediyor." +
          yayinNotu
      );
    } catch (err) {
      console.error(err);
      alert("Sıfırlama sırasında bir hata oluştu: " + hataMetni(err));
    }
  };

  const propertyDisplayName = (p) =>
    p ? `${p.tasinmazNo || ""} ${p.ad ? "· " + p.ad : ""}` : "—";
  const propertyName = (id) =>
    propertyDisplayName(properties.find((x) => x.id === id));
  const activeContractOf = (propertyId) => {
    const today = new Date();
    return contracts.find(
      (c) =>
        c.propertyId === propertyId &&
        c.status === "Aktif" &&
        new Date(c.startDate) <= today &&
        (!c.endDate || new Date(c.endDate) >= today)
    );
  };
  const propertyStatus = (propertyId) =>
    activeContractOf(propertyId) ? "Kirada" : "Boşta";

  const thisMonthDue = useMemo(() => {
    const now = new Date();
    return payments
      .filter((p) => {
        const d = new Date(p.dueDate);
        return (
          d.getMonth() === now.getMonth() &&
          d.getFullYear() === now.getFullYear()
        );
      })
      .reduce((s, p) => s + (Number(p.amount) || 0), 0);
  }, [payments]);

  const thisMonthCollected = useMemo(() => {
    const now = new Date();
    return payments
      .filter(
        (p) =>
          p.paidDate &&
          new Date(p.paidDate).getMonth() === now.getMonth() &&
          new Date(p.paidDate).getFullYear() === now.getFullYear()
      )
      .reduce((s, p) => s + (Number(p.paidAmount) || 0), 0);
  }, [payments]);

  const notifications = useMemo(() => {
    const list = [];
    payments.forEach((p) => {
      const d = daysUntil(p.dueDate);
      const st = paymentStatus(p);
      if (st === "Gecikti") {
        list.push({
          type: "bad",
          text: `Gecikmiş kira ödemesi var (${fmtMoney(p.amount)})`
        });
      } else if (d !== null && d >= 0 && d <= 5) {
        list.push({
          type: "warn",
          text: `Vadesi yaklaşan ödeme var (${d} gün kaldı, ${fmtMoney(
            p.amount
          )})`
        });
      }
    });
    contracts.forEach((c) => {
      const d = daysUntil(c.endDate);
      if (d !== null && d >= 0 && d <= 30) {
        list.push({
          type: "warn",
          text: `${propertyName(c.propertyId)} sözleşmesinin bitmesine ${d} gün kaldı!`
        });
      }
    });
    promissoryNotes.forEach((n) => {
      if (n.status === "Eksik") {
        list.push({
          type: "bad",
          text: `Eksik Senet Uyarısı: ${n.tenantName} için ${n.senetNo} nolu senet henüz alınmadı!`
        });
      }
    });
    return list;
  }, [payments, contracts, properties, promissoryNotes]);

  // Günlük açılış uyarısı: gecikmiş, bugün vadeli ve süresi dolmak üzere olanlar.
  const gunlukUyari = useMemo(() => {
    const satir = (c) => {
      const sozlesme = contracts.find((x) => x.id === c);
      const mulk = sozlesme && properties.find((m) => m.id === sozlesme.propertyId);
      const kisi = sozlesme && people.find((k) => k.id === sozlesme.tenantId);
      return {
        mulk: mulk ? mulk.tasinmazNo : "—",
        kiraci: kisi ? kisi.name : "—"
      };
    };
    const gecikmis = [];
    const bugun = [];
    payments.forEach((p) => {
      const st = paymentStatus(p);
      if (st === "Ödendi") return;
      const d = daysUntil(p.dueDate);
      if (st === "Gecikti") gecikmis.push({ ...satir(p.contractId), tutar: p.amount, vade: p.dueDate });
      else if (d === 0) bugun.push({ ...satir(p.contractId), tutar: p.amount, vade: p.dueDate });
    });
    const yenileme = contracts
      .filter((c) => c.status === "Aktif")
      .map((c) => ({ ...satir(c.id), bitis: c.endDate, kalan: daysUntil(c.endDate) }))
      .filter((r) => r.kalan !== null && r.kalan >= 0 && r.kalan <= 30);
    return { gecikmis, bugun, yenileme };
  }, [payments, contracts, properties, people]);
  const gunlukUyariSayisi =
    gunlukUyari.gecikmis.length + gunlukUyari.bugun.length + gunlukUyari.yenileme.length;
  const [gunlukUyariAcik, setGunlukUyariAcik] = useState(false);
  const gunlukUyariKontrolEdildi = useRef(false);
  useEffect(() => {
    if (!loaded || !session?.user?.id || accountRole !== "owner") return;
    if (gunlukUyariKontrolEdildi.current) return;
    gunlukUyariKontrolEdildi.current = true;
    const anahtar = `hasyek:gunluk-uyari:${session.user.id}`;
    const bugun = isoTarih(new Date());
    try {
      if (localStorage.getItem(anahtar) === bugun) return;
    } catch (e) {}
    if (gunlukUyariSayisi > 0) {
      setGunlukUyariAcik(true);
      try {
        localStorage.setItem(anahtar, bugun);
      } catch (e) {}
    }
  }, [loaded, session?.user?.id, accountRole, gunlukUyariSayisi]);

  const NAV = [
    { id: "ozet", label: "Özet", icon: Home },
    { id: "mulkler", label: "Mülklerim", icon: Building2 },
    {
      id: "kontrat_kayit",
      label: "Kontrat ile Otomatik Kayıt",
      icon: FileText
    },
    { id: "senetler", label: "Senet Yönetimi", icon: Receipt },
    { id: "kiracilar", label: "Kiracılarım", icon: Users },
    { id: "daire_listesi", label: "Daire Listesi", icon: LayoutDashboard },
    { id: "bildirimler", label: "Bildirim Doğrulama", icon: Bell },
    {
      id: "muhasebe_entegrasyonu",
      label: "Muhasebe Entegrasyonu",
      icon: Calculator
    },
    { id: "bakim", label: "Bakım & Onarım", icon: Wrench },
    { id: "muhasebe", label: "Ödemeler & Muhasebe", icon: Banknote },
    { id: "banka", label: "Banka Entegrasyonu", icon: Landmark },
    { id: "ayarlar", label: "Ayarlar", icon: Settings },
    { id: "menu", label: "Menü", icon: MenuIcon }
  ];

  const goTab = (id) => {
    setTab(id);
    if (id === "mulkler") setSelectedPropertyId(null);
    if (id === "kiracilar") setSelectedTenantId(null);
  };

  const [selectedPropertyId, setSelectedPropertyId] = useState(null);
  const [propertyDetailTab, setPropertyDetailTab] = useState("odeme_akisi");
  const [propertyStatusFilter, setPropertyStatusFilter] = useState("Tümü");
  const [propMenuOpen, setPropMenuOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [addPaymentModalOpen, setAddPaymentModalOpen] = useState(false);

  const [paymentForm, setPaymentForm] = useState({
    kdvLi: false,
    kdvDurumu: "KDV Dahil",
    kdvOrani: "20",
    tutar: "30000",
    donemAy: "Eylül",
    donemYil: "2026",
    durum: "Ödendi",
    odenenTutar: "30000"
  });

  const [selectedTenantId, setSelectedTenantId] = useState(null);
  const [tenantSubTab, setTenantSubTab] = useState("aktif");
  const [tenantDetailTab, setTenantDetailTab] = useState("borclar");
  const [tenantEditModalOpen, setTenantEditModalOpen] = useState(false);
  const [tenantEditDraft, setTenantEditDraft] = useState(null);
  const [tenantEmailDraft, setTenantEmailDraft] = useState("");
  const [tenantBildirimDraft, setTenantBildirimDraft] = useState({});
  const [topluModal, setTopluModal] = useState(false);
  const [topluDraft, setTopluDraft] = useState(() => ({ ...BOS_TOPLU }));

  // Seçili kayıt silinmişse seçimi render dışında temizle.
  useEffect(() => {
    if (!loaded) return;
    if (selectedPropertyId && !properties.some((x) => x.id === selectedPropertyId)) {
      setSelectedPropertyId(null);
    }
    if (selectedTenantId && !people.some((x) => x.id === selectedTenantId)) {
      setSelectedTenantId(null);
    }
  }, [loaded, selectedPropertyId, selectedTenantId, properties, people]);
  useEffect(() => {
    const t = people.find((p) => p.id === selectedTenantId);
    setTenantEmailDraft(t?.email || "");
    setTenantBildirimDraft(t?.bildirim ? { ...t.bildirim } : {});
  }, [selectedTenantId, people]);

  // Seçilen kiracılara toplu bildirim ayarı uygular (tek yazma işlemi).
  const topluBildirimUygula = () => {
    if (topluDraft.secilenler.length === 0) {
      alert("Önce en az bir kiracı seçin.");
      return;
    }
    if (topluDraft.gunMod === "deger" && topluDraft.gun === "") {
      alert("Hatırlatma için bir gün sayısı girin (0 = vade günü).");
      return;
    }
    if (topluDraft.saatMod === "deger" && !topluDraft.saat) {
      alert("Gönderim saati için bir saat seçin.");
      return;
    }

    const uygula = (mevcut) => {
      const yeni = { ...(mevcut || {}) };
      const degerVeyaSil = (mod, anahtar, deger) => {
        if (mod === "genel") delete yeni[anahtar];
        else if (mod === "deger") yeni[anahtar] = deger;
      };
      const bayrak = (mod, anahtar) => {
        if (mod === "genel") delete yeni[anahtar];
        else if (mod === "acik") yeni[anahtar] = true;
        else if (mod === "kapali") yeni[anahtar] = false;
      };
      degerVeyaSil(topluDraft.gunMod, "hatirlatmaGun", Number(topluDraft.gun));
      degerVeyaSil(topluDraft.saatMod, "gonderimSaati", topluDraft.saat);
      bayrak(topluDraft.eposta, "eposta");
      bayrak(topluDraft.whatsapp, "whatsapp");
      bayrak(topluDraft.kiracilaraGonder, "kiracilaraGonder");
      bayrak(topluDraft.malikeGonder, "malikeGonder");
      return yeni;
    };

    const yayinVar = people.some(
      (k) => topluDraft.secilenler.includes(k.id) && k.tenantShare
    );
    const yeniListe = people.map((k) => {
      if (!topluDraft.secilenler.includes(k.id)) return k;
      const b = uygula(k.bildirim);
      if (Object.keys(b).length === 0) {
        const kopya = { ...k };
        delete kopya.bildirim;
        return kopya;
      }
      return { ...k, bildirim: b };
    });

    persist(STORAGE_KEYS.people, yeniListe, setPeople);
    const sayi = topluDraft.secilenler.length;
    setTopluModal(false);
    setTopluDraft({ ...BOS_TOPLU });
    alert(
      `${sayi} kiracının bildirim ayarları güncellendi.` +
        (yayinVar
          ? " Yayındaki kiracıların sunucu kayıtları birkaç saniye içinde kendiliğinden güncellenir."
          : "")
    );
  };

  const [wizardOpen, setWizardOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState(null);
  const [wizardDraft, setWizardDraft] = useState(null);
  
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [printNoteData, setPrintNoteData] = useState({
    kesideTarihi: todayStr(),
    kesideYeri: "İSTANBUL",
    odemeTarihi: todayStr(),
    tutar: "33000",
    senetNo: "1/12",
    borcluAdi: "",
    borcluTc: "",
    borcluAdres: ""
  });
  const [acctSubTab, setAcctSubTab] = useState("tablo");
  const [settingsSubTab, setSettingsSubTab] = useState("hesap");

  const [docModalOpen, setDocModalOpen] = useState(false);
  const [docForm, setDocForm] = useState({
    title: "",
    type: "Tahliye Taahhütnamesi",
    url: ""
  });

  const downloadExcelReport = (period) => {
    let csvContent = "data:text/csv;charset=utf-8,\uFEFF";
    csvContent += `Tür,Tarih,Açıklama,Tutar\n`;
    payments.forEach((p) => {
      if (p.paidDate)
        csvContent += `Kira Geliri,${p.paidDate},Kira Ödemesi,${
          p.paidAmount || p.amount
        }\n`;
    });
    expenses.forEach((e) => {
      csvContent += `Gider,${e.date},${e.category || "Genel"},-${e.amount}\n`;
    });
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `HasYek_Muhasebe_${period}_Raporu.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleAiAsk = () => {
    if (!aiQuery.trim()) return;
    const q = aiQuery.trim();
    const newHistory = [...aiChatHistory, { role: "user", content: q }];
    setAiChatHistory(newHistory);
    setAiQuery("");

    setTimeout(() => {
      let reply = "";
      const lowerQ = q.toLowerCase();
      if (lowerQ.includes("kira") || lowerQ.includes("tahsilat")) {
        reply = `Toplam ${properties.length} mülkünüz bulunuyor. Bu ay toplam ${fmtMoney(
          thisMonthCollected
        )} tahsilat gerçekleşti, ${fmtMoney(
          thisMonthDue
        )} beklenen ödeme var.`;
      } else if (lowerQ.includes("senet") || lowerQ.includes("borç")) {
        const missing = promissoryNotes.filter((n) => n.status === "Eksik").length;
        reply = `Sistemde toplam ${promissoryNotes.length} senet takip ediliyor. Eksik veya alınmayan ${missing} adet senet bulunuyor.`;
      } else if (lowerQ.includes("kiracı")) {
        const activeTenants = people.filter((p) => p.role === "Kiracı");
        reply = `Aktif olarak kayıtlı ${activeTenants.length} kiracınız bulunuyor (Örn: ${activeTenants
          .map((t) => t.name)
          .join(", ")}).`;
      } else {
        reply = `HasYek AI Asistanı olarak portföyünüzü inceledim. Mülkleriniz, kiralarınız ve senetleriniz güvende. Spesifik olarak bir mülk veya kiracı hakkında bilgi almak ister misiniz?`;
      }
      setAiChatHistory([...newHistory, { role: "assistant", content: reply }]);
    }, 600);
  };

  if (!loaded) {
    return (
      <div className="hy-app">
        <p className="hy-empty" style={{ margin: "auto" }}>
          Yükleniyor…
        </p>
      </div>
    );
  }

  if (!session && screen !== "signup") {
    return (
      <div className="hy-app" style={{ opacity: uiOpacity }}>
        <div className="hy-new-login-container">
          <div className="hy-new-login-box">
            <div className="hy-new-login-brand">
              <img
                src="/img_9421.png"
                alt="HasYek Insaat Logo"
                style={{
                  width: 210,
                  height: "auto",
                  objectFit: "contain",
                  marginBottom: 15
                }}
              />
            </div>

            <h3
              style={{
                margin: "0 0 6px",
                fontSize: "20px",
                fontWeight: "700",
                color: "#111827",
                textAlign: "center"
              }}
            >
              Giriş Yap
            </h3>
            <p
              style={{
                margin: "0 0 24px",
                fontSize: "13.5px",
                color: "#6B7280",
                textAlign: "center"
              }}
            >
              HasYek Yönetim Paneline Hoş Geldiniz
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 14, width: "100%" }}>
              <input
                type="email"
                placeholder="E-posta adresiniz"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                style={{
                  padding: "12px 14px",
                  borderRadius: 10,
                  border: "1px solid #E5E7EB",
                  outline: "none",
                  fontSize: "13.5px"
                }}
              />
              <input
                type="password"
                placeholder="Şifreniz"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !authBusy) handleLogin();
                }}
                style={{
                  padding: "12px 14px",
                  borderRadius: 10,
                  border: "1px solid #E5E7EB",
                  outline: "none",
                  fontSize: "13.5px"
                }}
              />

              {infoMessage && (
                <div
                  style={{
                    background: "#ECFDF5",
                    color: "#065F46",
                    padding: "10px 12px",
                    borderRadius: 10,
                    fontSize: "12.5px",
                    textAlign: "left"
                  }}
                >
                  {infoMessage}
                </div>
              )}

              {authError && (
                <div
                  style={{
                    background: "#FEF2F2",
                    color: "#991B1B",
                    padding: "10px 12px",
                    borderRadius: 10,
                    fontSize: "12.5px",
                    textAlign: "left"
                  }}
                >
                  {authError}
                </div>
              )}

              <button
                className="hy-new-login-btn primary"
                disabled={authBusy}
                style={{ opacity: authBusy ? 0.7 : 1 }}
                onClick={handleLogin}
              >
                {authBusy ? "Giriş yapılıyor…" : "E-Posta ile Giriş Yap ›"}
              </button>

              <button
                type="button"
                disabled={authBusy}
                onClick={handlePasswordReset}
                style={{
                  background: "none",
                  border: "none",
                  color: "#6B7280",
                  fontSize: "12.5px",
                  cursor: "pointer",
                  padding: 0,
                  textDecoration: "underline"
                }}
              >
                Şifremi unuttum
              </button>

              <p
                style={{
                  fontSize: "12px",
                  color: "#6B7280",
                  textAlign: "center",
                  margin: 0,
                  lineHeight: 1.5
                }}
              >
                Kiracılar da aynı ekrandan giriş yapar; hesapları, kayıt olurken
                seçtikleri e-posta ve şifreyle çalışır.
              </p>

              <div style={{ textAlign: "center", marginTop: 8 }}>
                <span style={{ fontSize: "13px", color: "#6B7280" }}>Hesabınız yok mu? </span>
                <button
                  type="button"
                  style={{
                    background: "none",
                    border: "none",
                    color: "#E53935",
                    fontSize: "13px",
                    fontWeight: "650",
                    cursor: "pointer",
                    padding: 0
                  }}
                  onClick={() => {
                    setAuthError("");
                    setInfoMessage("");
                    setScreen("signup");
                  }}
                >
                  Üye Ol
                </button>
              </div>
            </div>
          </div>
        </div>

        <style>{`
          .hy-new-login-container {
            position: relative;
            width: 100vw;
            height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            background-image: url('/img_9419.jpg');
            background-size: cover;
            background-position: center;
          }
          .hy-new-login-container::before {
            content: '';
            position: absolute;
            top: 0; left: 0; right: 0; bottom: 0;
            background: rgba(0, 0, 0, 0.35);
            backdrop-filter: blur(3px);
            z-index: 1;
          }
          .hy-new-login-box {
            position: relative;
            z-index: 2;
            background: rgba(255, 255, 255, 0.92);
            border: 1px solid rgba(255, 255, 255, 0.6);
            border-radius: 20px;
            padding: 40px;
            width: 100%;
            max-width: 420px;
            box-shadow: 0 20px 40px rgba(0,0,0,0.25);
            display: flex;
            flex-direction: column;
            align-items: center;
          }
          .hy-new-login-brand {
            display: flex;
            justify-content: center;
          }
          .hy-new-login-btn {
            width: 100%;
            border-radius: 12px;
            padding: 12px 20px;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s;
            border: none;
            text-align: center;
          }
          .hy-new-login-btn.primary {
            background: #E53935;
            color: #fff;
            box-shadow: 0 4px 12px rgba(229,57,53,0.3);
          }
          .hy-new-login-btn.primary:hover {
            background: #C62828;
          }
          .hy-new-login-btn.secondary {
            background: #F3F4F6;
            color: #111827;
            border: 1px solid #E5E7EB;
          }
          .hy-new-login-btn.secondary:hover {
            background: #E5E7EB;
          }
        `}</style>
      </div>
    );
  }

  if (!session && screen === "signup") {
    return (
      <div className="hy-app" style={{ opacity: uiOpacity }}>
        <div className="hy-new-login-container">
          <div className="hy-new-login-box">
            <div className="hy-new-login-brand">
              <img
                src="/img_9421.png"
                alt="HasYek Insaat Logo"
                style={{
                  width: 180,
                  height: "auto",
                  objectFit: "contain",
                  marginBottom: 15
                }}
              />
            </div>

            <h3
              style={{
                margin: "0 0 6px",
                fontSize: "20px",
                fontWeight: "700",
                color: "#111827",
                textAlign: "center"
              }}
            >
              Yeni Hesap Oluştur
            </h3>
            <p
              style={{
                margin: "0 0 24px",
                fontSize: "13.5px",
                color: "#6B7280",
                textAlign: "center"
              }}
            >
              HasYek Yönetim Paneline Kayıt Olun
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 14, width: "100%" }}>
              <input
                type="text"
                placeholder="Ad Soyad"
                value={signupName}
                onChange={(e) => setSignupName(e.target.value)}
                style={{
                  padding: "12px 14px",
                  borderRadius: 10,
                  border: "1px solid #E5E7EB",
                  outline: "none",
                  fontSize: "13.5px"
                }}
              />
              <input
                type="email"
                placeholder="E-posta adresiniz"
                value={signupEmail}
                onChange={(e) => setSignupEmail(e.target.value)}
                style={{
                  padding: "12px 14px",
                  borderRadius: 10,
                  border: "1px solid #E5E7EB",
                  outline: "none",
                  fontSize: "13.5px"
                }}
              />
              <input
                type="text"
                placeholder="Telefon Numarası"
                value={signupPhone}
                onChange={(e) => setSignupPhone(e.target.value)}
                style={{
                  padding: "12px 14px",
                  borderRadius: 10,
                  border: "1px solid #E5E7EB",
                  outline: "none",
                  fontSize: "13.5px"
                }}
              />
              <input
                type="password"
                placeholder="Şifreniz"
                value={signupPassword}
                onChange={(e) => setSignupPassword(e.target.value)}
                style={{
                  padding: "12px 14px",
                  borderRadius: 10,
                  border: "1px solid #E5E7EB",
                  outline: "none",
                  fontSize: "13.5px"
                }}
              />

              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <span style={{ fontSize: "13px", color: "#374151", fontWeight: 600 }}>
                  Hesap türü
                </span>
                <div style={{ display: "flex", gap: 8 }}>
                  {[
                    { id: "owner", label: "Malik / Yönetici" },
                    { id: "tenant", label: "Kiracı" }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSignupRole(opt.id)}
                      style={{
                        flex: 1,
                        padding: "10px 12px",
                        borderRadius: 10,
                        cursor: "pointer",
                        fontSize: "12.5px",
                        fontWeight: 600,
                        background: signupRole === opt.id ? "#E53935" : "#F3F4F6",
                        color: signupRole === opt.id ? "#fff" : "#374151",
                        border: "1px solid " + (signupRole === opt.id ? "#E53935" : "#E5E7EB")
                      }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <span style={{ fontSize: "11.5px", color: "#6B7280", lineHeight: 1.5 }}>
                  Kiracı hesapları yalnızca malikin kendileri için yayınladığı
                  sözleşme ve ödeme bilgilerini görür.
                </span>
              </div>

              {authError && (
                <div
                  style={{
                    background: "#FEF2F2",
                    color: "#991B1B",
                    padding: "10px 12px",
                    borderRadius: 10,
                    fontSize: "12.5px",
                    textAlign: "left"
                  }}
                >
                  {authError}
                </div>
              )}

              <button
                className="hy-new-login-btn primary"
                disabled={authBusy}
                style={{ opacity: authBusy ? 0.7 : 1 }}
                onClick={handleSignup}
              >
                {authBusy ? "Kayıt oluşturuluyor…" : "Kayıt Ol ve Devam Et ›"}
              </button>

              <div style={{ textAlign: "center", marginTop: 8 }}>
                <button
                  type="button"
                  style={{
                    background: "none",
                    border: "none",
                    color: "#6B7280",
                    fontSize: "13px",
                    cursor: "pointer",
                    padding: 0
                  }}
                  onClick={() => {
                    setAuthError("");
                    setScreen("login");
                  }}
                >
                  ‹ Geri Dön / Giriş Yap
                </button>
              </div>
            </div>
          </div>
        </div>

        <style>{`
          .hy-new-login-container {
            position: relative;
            width: 100vw;
            height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            background-image: url('/img_9419.jpg');
            background-size: cover;
            background-position: center;
          }
          .hy-new-login-container::before {
            content: '';
            position: absolute;
            top: 0; left: 0; right: 0; bottom: 0;
            background: rgba(0, 0, 0, 0.35);
            backdrop-filter: blur(3px);
            z-index: 1;
          }
          .hy-new-login-box {
            position: relative;
            z-index: 2;
            background: rgba(255, 255, 255, 0.92);
            border: 1px solid rgba(255, 255, 255, 0.6);
            border-radius: 20px;
            padding: 40px;
            width: 100%;
            max-width: 420px;
            box-shadow: 0 20px 40px rgba(0,0,0,0.25);
            display: flex;
            flex-direction: column;
            align-items: center;
          }
          .hy-new-login-brand {
            display: flex;
            justify-content: center;
          }
          .hy-new-login-btn {
            width: 100%;
            border-radius: 12px;
            padding: 12px 20px;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s;
            border: none;
            text-align: center;
          }
          .hy-new-login-btn.primary {
            background: #E53935;
            color: #fff;
            box-shadow: 0 4px 12px rgba(229,57,53,0.3);
          }
          .hy-new-login-btn.primary:hover {
            background: #C62828;
          }
        `}</style>
      </div>
    );
  }

  if (accountRole === "tenant") {
    // Bildirim kaydını ilgili ödeme vadesiyle eşleştirmek için sözlük.
    const odemeVadeleri = {};
    tenantView.forEach((kayit) =>
      (kayit.payments || []).forEach((p) => {
        if (p && p.id) odemeVadeleri[p.id] = p.dueDate;
      })
    );

    return (
      <div className="hy-app" style={{ padding: 30, opacity: uiOpacity }}>
        <div style={{ width: "100%", maxWidth: 900, margin: "0 auto" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 20,
              gap: 12,
              flexWrap: "wrap"
            }}
          >
            <div>
              <h2 style={{ margin: 0 }}>
                Hoş Geldiniz{profile.firstName ? ", " + profile.firstName : ""}
              </h2>
              <p className="muted small" style={{ margin: "4px 0 0" }}>
                {accountEmail} · Kiracı Paneli (Salt Okunur)
              </p>
            </div>
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <CloudBadge state={cloudState} detail={cloudDetail} />
              <button className="hy-btn ghost sm" onClick={handleLogout}>
                Çıkış Yap
              </button>
            </div>
          </div>

          {tenantView.length === 0 ? (
            <div className="hy-panel">
              <p className="hy-empty">
                Henüz sizin için yayınlanmış bir kayıt yok. Malik / yönetici,
                kiracı kaydınızda bu e-posta adresini tanımlayıp "Kiracı
                Girişine Aç" demelidir.
              </p>
            </div>
          ) : (
            tenantView.map((kayit) => (
              <div key={kayit.id} className="hy-panel" style={{ marginBottom: 16 }}>
                <h3 className="hy-h3" style={{ marginTop: 0 }}>
                  {kayit.property_label || "Mülk bilgisi"}
                </h3>
                <p style={{ margin: "4px 0" }}>
                  <strong>Aylık Kira:</strong> {fmtMoney(kayit.rent_amount)}
                </p>
                <p style={{ margin: "4px 0" }}>
                  <strong>Sözleşme:</strong> {fmtDate(kayit.start_date)} –{" "}
                  {fmtDate(kayit.end_date)}
                </p>
                <p className="muted small" style={{ margin: "4px 0 12px" }}>
                  Son güncelleme: {fmtDate(kayit.updated_at)}
                </p>

                <h4 style={{ margin: "0 0 8px", fontSize: "13.5px" }}>
                  Ödeme Planı
                </h4>
                {(kayit.payments || []).length === 0 ? (
                  <p className="hy-empty">Ödeme kaydı yayınlanmamış.</p>
                ) : (
                  <table
                    className="hy-table"
                    style={{
                      width: "100%",
                      background: "#fff",
                      borderCollapse: "collapse",
                      borderRadius: 8,
                      overflow: "hidden"
                    }}
                  >
                    <thead>
                      <tr style={{ background: "#f8f9fa", textAlign: "left" }}>
                        <th style={{ padding: 10 }}>Vade Tarihi</th>
                        <th style={{ padding: 10 }}>Tutar</th>
                        <th style={{ padding: 10 }}>Ödenen</th>
                        <th style={{ padding: 10 }}>Ödeme Tarihi</th>
                        <th style={{ padding: 10 }}>Durum</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(kayit.payments || []).map((p, i) => (
                        <tr
                          key={p.id || i}
                          style={{ borderTop: "1px solid #eee" }}
                        >
                          <td style={{ padding: 10 }}>{fmtDate(p.dueDate)}</td>
                          <td style={{ padding: 10 }}>{fmtMoney(p.amount)}</td>
                          <td style={{ padding: 10 }}>
                            {p.paidAmount ? fmtMoney(p.paidAmount) : "—"}
                          </td>
                          <td style={{ padding: 10 }}>
                            {p.paidDate ? fmtDate(p.paidDate) : "—"}
                          </td>
                          <td style={{ padding: 10 }}>
                            <StatusPill status={paymentStatus(p)} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            ))
          )}

          <div className="hy-panel" style={{ marginTop: 16 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                flexWrap: "wrap"
              }}
            >
              <div>
                <h3 className="hy-h3" style={{ margin: 0 }}>Bildirimler</h3>
                <p className="muted small" style={{ margin: "4px 0 0" }}>
                  Size gönderilen kira hatırlatmaları
                  {kiraciBildirimleri.length > 0
                    ? ` · ${kiraciBildirimleri.length} kayıt`
                    : ""}
                </p>
              </div>
              <button
                className="hy-btn ghost sm"
                onClick={kiraciBildirimleriniYukle}
              >
                <RefreshCw size={16} /> Yenile
              </button>
            </div>

            <div style={{ marginTop: 12 }}>
              {kiraciBildirimleri.length === 0 ? (
                <p className="hy-empty">
                  Henüz size gönderilmiş bir bildirim yok. Vade yaklaştığında
                  hatırlatma burada listelenir.
                </p>
              ) : (
                <table
                  className="hy-table"
                  style={{
                    width: "100%",
                    background: "#fff",
                    borderCollapse: "collapse",
                    borderRadius: 8,
                    overflow: "hidden"
                  }}
                >
                  <thead>
                    <tr style={{ background: "#f8f9fa", textAlign: "left" }}>
                      <th style={{ padding: 10 }}>Tarih</th>
                      <th style={{ padding: 10 }}>Konu</th>
                      <th style={{ padding: 10 }}>Kanal</th>
                      <th style={{ padding: 10 }}>Durum</th>
                    </tr>
                  </thead>
                  <tbody>
                    {kiraciBildirimleri.map((k) => {
                      const vade = odemeVadeleri[k.payment_id];
                      const gonderildi = k.durum === "gonderildi";
                      return (
                        <tr
                          key={k.id}
                          style={{ borderTop: "1px solid #eee" }}
                        >
                          <td style={{ padding: 10 }}>
                            {fmtDateTime(k.created_at || k.gonderim_gun)}
                          </td>
                          <td style={{ padding: 10 }}>
                            {k.tur === "gecikme"
                              ? "Gecikme bildirimi"
                              : "Kira hatırlatması"}
                            {vade ? (
                              <span className="muted small">
                                {" "}
                                · Vade {fmtDate(vade)}
                              </span>
                            ) : null}
                          </td>
                          <td style={{ padding: 10 }}>
                            {k.kanal === "whatsapp" ? "WhatsApp" : "E-posta"}
                          </td>
                          <td style={{ padding: 10 }}>
                            <span
                              style={{
                                display: "inline-block",
                                padding: "3px 8px",
                                borderRadius: 999,
                                fontSize: "12px",
                                fontWeight: 600,
                                background: gonderildi ? "#D1FAE5" : "#FEE2E2",
                                color: gonderildi ? "#065F46" : "#991B1B"
                              }}
                            >
                              {gonderildi ? "Gönderildi" : "Gönderilemedi"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  function openWizard(propToEdit = null) {
    const existingLandlords = [
      ...new Set(properties.map((p) => p.malikAdi).filter(Boolean))
    ];
    if (propToEdit) {
      setEditingProperty(propToEdit);
      setWizardDraft({ ...propToEdit, existingLandlords });
    } else {
      setEditingProperty(null);
      setWizardDraft({
        id: uid(),
        mülkTipi: "Konut",
        konutTürü: "Daire",
        tasinmazNo: "",
        ad: "",
        il: "",
        ilce: "",
        mahalle: "",
        sokak: "",
        binaNo: "",
        kat: "",
        daireNo: "",
        brutM2: "",
        netM2: "",
        binaYasi: "0-5",
        odaSayisi: "2+1",
        banyoSayisi: "1",
        binaKatSayisi: "3-5",
        isinmaSistemi: "Doğalgaz (Kombi)",
        satisFiyati: "",
        aidat: "",
        malikAdi: "HAS YEK YAPI İNŞAAT TİCARET A.Ş.",
        hisseOrani: "%100",
        asansör: "Var",
        otopark: "Kapalı",
        balkon: "Var",
        esyali: "Hayır",
        internet: "Fiber",
        manzara: "Şehir",
        hayvanDostu: "Hayır",
        photos: ["", "", "", "", "", ""],
        existingLandlords
      });
    }
    setWizardOpen(true);
  }
  function closeWizard() {
    setWizardOpen(false);
    setWizardDraft(null);
    setEditingProperty(null);
  }

  function finishWizard() {
    if (!wizardDraft.tasinmazNo) {
      alert("Lütfen taşınmaz numarasını giriniz.");
      return;
    }
    saveProperty(wizardDraft);
    closeWizard();
  }

  
    return (
      <>
        <div className="hy-topbar">
          <div>
            
          </div>
          <button
            className="hy-btn primary"
            onClick={() => downloadExcelReport("Genel")}
          >
            <Download size={16} /> Rapor İndir (CSV)
          </button>
        </div>

        <div className="hy-panel" style={{ padding: 24 }}>
          <h3>Kira Ödemeleri ve Gider Özeti</h3>
          <p className="muted small" style={{ marginBottom: 16 }}>
            Geçmiş dönem ve aktif ay ödeme durumları listelenmektedir.
          </p>

          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: "13.5px"
            }}
          >
            <thead>
              <tr style={{ background: "#f8f9fa", textAlign: "left" }}>
                <th style={{ padding: 12 }}>Vade Tarihi</th>
                <th style={{ padding: 12 }}>Tutar</th>
                <th style={{ padding: 12 }}>Ödenen</th>
                <th style={{ padding: 12 }}>Ödeme Tarihi</th>
                <th style={{ padding: 12 }}>Durum</th>
              </tr>
            </thead>
            <tbody>
              {payments.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ padding: 20, textAlign: "center" }}>
                    Ödeme kaydı bulunamadı.
                  </td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p.id} style={{ borderBottom: "1px solid #eee" }}>
                    <td style={{ padding: 12 }}>{fmtDate(p.dueDate)}</td>
                    <td style={{ padding: 12, fontWeight: "600" }}>
                      {fmtMoney(p.amount)}
                    </td>
                    <td style={{ padding: 12 }}>
                      {p.paidAmount ? fmtMoney(p.paidAmount) : "—"}
                    </td>
                    <td style={{ padding: 12 }}>
                      {p.paidDate ? fmtDate(p.paidDate) : "—"}
                    </td>
                    <td style={{ padding: 12 }}>
                      <StatusPill status={paymentStatus(p)} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </>
    );

  /* -------------------------------------------------- BANKA EKSTRESİ ----
     Ekstre dosyası okunur (Excel / PDF / taranmış görüntü / CSV / HTML),
     hareketler çıkarılır ve bekleyen taksit-senetlerle eşleştirilir. Kesin
     eşleşmeler otomatik kapatılır; yalnızca tutarı uyuşanlar onay için
     listelenir. HTML dosyaları ayrıştırıcıda TABLO olarak okunur; böylece
     Tarih / Fiş No / Açıklama / Tutar / Bakiye ayrı ayrı çıkar. */
  const ekstreHareketleriniOku = async (file) => {
    const ad = (file.name || "").toLowerCase();
    if (ad.endsWith(".xlsx")) {
      const matris = await xlsxSatirlariniOku(await file.arrayBuffer());
      return satirlardanHareketlerAyrintili(matris);
    }
    if (ad.endsWith(".xls")) {
      throw new Error("Eski .xls biçimi okunamıyor; dosyayı .xlsx olarak kaydedip tekrar deneyin.");
    }
    if (ad.endsWith(".csv") || ad.endsWith(".txt")) {
      return metindenHareketlerAyrintili(await file.text());
    }
    if (ad.endsWith(".html") || ad.endsWith(".htm")) {
      // Etiketler BURADA silinmez: ayrıştırıcı HTML'i tablo (satır/hücre) olarak
      // okur. Silinseydi Tarih/Fiş No/Tutar/Bakiye tek satıra düşer ve hepsi
      // "açıklama" olurdu.
      return metindenHareketlerAyrintili(await file.text());
    }
    const { metin } = await sozlesmeMetniniAl(file, (oran, mesaj) =>
      setIslemDurumu(mesaj ? `${mesaj}...` : "Belge okunuyor...")
    );
    return metindenHareketlerAyrintili(metin);
  };

  // Eşleşen hareketleri kayıtlara işler: taksit ödendi, senet alındı olur.
  // Bir senet taksitle bağlıysa ikisi birlikte kapanır.
  const eslesmeleriIsle = (uygulanacak, mevcutTaksitler, mevcutSenetler) => {
    let taksitler = mevcutTaksitler;
    let senetler = mevcutSenetler;
    for (const u of uygulanacak) {
      const tarih = u.tarih || isoTarih(new Date());
      if (u.tur === "odeme") {
        taksitler = taksitler.map((p) =>
          p.id === u.id ? { ...p, paidAmount: Number(p.amount) || 0, paidDate: tarih } : p
        );
        senetler = senetler.map((n) =>
          n.paymentId === u.id ? { ...n, status: "Ödendi (Senet)" } : n
        );
      } else if (u.tur === "senet") {
        const senet = senetler.find((n) => n.id === u.id);
        senetler = senetler.map((n) => (n.id === u.id ? { ...n, status: "Ödendi (Senet)" } : n));
        if (senet && senet.paymentId) {
          taksitler = taksitler.map((p) =>
            p.id === senet.paymentId
              ? { ...p, paidAmount: Number(p.amount) || 0, paidDate: tarih }
              : p
          );
        }
      }
    }
    return { taksitler, senetler };
  };

  const ekstreYukle = async (file) => {
    if (!file) return;
    setYuklenenEkstre(file.name);
    setEkstreIsleniyor(true);
    setIslemDurumu(`"${file.name}" okunuyor...`);
    setEkstreOkunamayanlar([]);
    try {
      const { hareketler, atlananlar } = await ekstreHareketleriniOku(file);
      setEkstreOkunamayanlar(atlananlar || []);
      if (!hareketler.length) {
        setIslemDurumu(
          atlananlar && atlananlar.length
            ? `Dosyadan hesap hareketi okunamadı; ${atlananlar.length} satır çözümlenemedi. Aşağıdaki satırları kontrol edin.`
            : "Dosyadan hesap hareketi okunamadı. Tarih ve tutar kolonlarının dolu olduğundan emin olun."
        );
        return;
      }

      const oneriler = eslesmeleriBul(hareketler, {
        people,
        properties,
        contracts,
        payments,
        notes: promissoryNotes
      });

      const uygulanacak = [];
      const kayitlar = oneriler.map((o) => {
        const kesin = o.guven === "kesin" && o.hedef;
        if (kesin) {
          uygulanacak.push({ tur: o.hedef.tur, id: o.hedef.id, tarih: o.hareket.tarih });
        }
        return {
          id: uid(),
          date: o.hareket.tarih || "",
          description: o.hareket.aciklama || "",
          amount: o.hareket.tutar || 0,
          direction: o.hareket.yon,
          guven: o.guven,
          oneri: o.hedef ? { tur: o.hedef.tur, id: o.hedef.id, etiket: o.hedef.etiket } : null,
          nedenler: o.nedenler || [],
          matched: !!kesin,
          matchLabel: kesin ? o.hedef.etiket : "",
          appliedAt: kesin ? new Date().toISOString() : null,
          kaynak: file.name
        };
      });

      if (uygulanacak.length) {
        const { taksitler, senetler } = eslesmeleriIsle(uygulanacak, payments, promissoryNotes);
        persist(STORAGE_KEYS.payments, taksitler, setPayments);
        saveNotes(senetler);
      }
      saveBankStatements([...kayitlar, ...bankStatements]);

      const kesinSayisi = kayitlar.filter((k) => k.matched).length;
      const bekleyenSayisi = kayitlar.filter((k) => !k.matched && k.oneri).length;
      const okunamayanSayisi = (atlananlar || []).length;
      setIslemDurumu(
        `${kayitlar.length} hareket okundu · ${kesinSayisi} otomatik kapatıldı · ` +
          `${bekleyenSayisi} hareket onay bekliyor · ` +
          `${kayitlar.length - kesinSayisi - bekleyenSayisi} eşleşmedi` +
          (okunamayanSayisi ? ` · ${okunamayanSayisi} satır okunamadı (aşağıda)` : "") +
          "."
      );
    } catch (e) {
      setIslemDurumu("Ekstre okunamadı: " + (e && e.message ? e.message : String(e)));
    } finally {
      setEkstreIsleniyor(false);
    }
  };

  // Onay bekleyen tek bir öneriyi kapatır.
  const ekstreOnerisiniUygula = (kayit) => {
    if (!kayit || !kayit.oneri) return;
    const { taksitler, senetler } = eslesmeleriIsle(
      [{ tur: kayit.oneri.tur, id: kayit.oneri.id, tarih: kayit.date }],
      payments,
      promissoryNotes
    );
    persist(STORAGE_KEYS.payments, taksitler, setPayments);
    saveNotes(senetler);
    saveBankStatements(
      bankStatements.map((k) =>
        k.id === kayit.id
          ? { ...k, matched: true, matchLabel: kayit.oneri.etiket, appliedAt: new Date().toISOString() }
          : k
      )
    );
    setIslemDurumu(`Hareket, "${kayit.oneri.etiket}" ile eşleştirilip ödendi olarak işaretlendi.`);
  };

  const bekleyenOnerileriUygula = () => {
    const bekleyenler = bankStatements.filter((k) => !k.matched && k.oneri);
    if (!bekleyenler.length) {
      setIslemDurumu("Onay bekleyen eşleşme yok.");
      return;
    }
    if (!confirm(`${bekleyenler.length} hareket ödendi olarak işaretlenecek. Devam edilsin mi?`)) return;
    const { taksitler, senetler } = eslesmeleriIsle(
      bekleyenler.map((k) => ({ tur: k.oneri.tur, id: k.oneri.id, tarih: k.date })),
      payments,
      promissoryNotes
    );
    persist(STORAGE_KEYS.payments, taksitler, setPayments);
    saveNotes(senetler);
    saveBankStatements(
      bankStatements.map((k) =>
        !k.matched && k.oneri
          ? { ...k, matched: true, matchLabel: k.oneri.etiket, appliedAt: new Date().toISOString() }
          : k
      )
    );
    setIslemDurumu(`${bekleyenler.length} hareket ödendi olarak işaretlendi.`);
  };

  const ekstreGecmisiTemizle = () => {
    if (!confirm("Yüklenen ekstre hareketleri listeden kaldırılacak. Ödeme kayıtları korunur. Devam edilsin mi?")) {
      return;
    }
    saveBankStatements([]);
    setYuklenenEkstre(null);
    setIslemDurumu("");
    setEkstreOkunamayanlar([]);
  };

  // Bildirim doğrulama ekranı: her kiracının geçerli ayarı ve son gönderimi.

  return (
    <div className="hy-app" style={{ opacity: uiOpacity }}>
      <aside className="hy-sidebar fixed inset-y-0 left-0 z-50 flex flex-col bg-white border-r border-slate-200 transition-all duration-300 ease-in-out md:static md:translate-x-0 ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'}" style={{ width: isSidebarCollapsed ? 80 : 260, minWidth: isSidebarCollapsed ? 80 : 260 }} onMouseEnter={!sidebarLocked ? () => setSidebarHovered(true) : null} onMouseLeave={!sidebarLocked ? () => setSidebarHovered(false) : null}>
        <div className="hy-sidebar-brand flex items-center">
          <img
            src="/img_9421.png"
            alt="HasYek Insaat Logo"
            style={{
              width: isSidebarCollapsed ? 32 : 180,
              height: "auto",
              objectFit: "contain"
            }}
          />
          <button
            className="hover:rounded-md hover:bg-slate-100 py-2 px-3 text-sm font-medium hidden md:flex items-center gap-2"
            onClick={() => {
              setSidebarLocked((prev) => !prev);
              setSidebarHovered(false);
            }}
          >
            {sidebarLocked ? <Lock size={16} /> : <LockOpen size={16} />}
            {sidebarLocked ? "Kilit" : "Aç"}
          </button>
        </div>
        <nav className="hy-nav">
          {NAV.filter((n) => n.id !== "menu").map((n) => {
            const Icon = n.icon;
            const active = tab === n.id;
            const navClass = `hy-nav-item ${active ? " active" : ""}`;
            const navStyle = active ? { backgroundColor: "#4070f4", color: "white" } : {};
            return (
              <button
                key={n.id}
                className={navClass}
                style={navStyle}
                onClick={() => {
                  goTab(n.id);
                  setMobileSidebarOpen(false);
                }}
              >
                {isSidebarCollapsed ? (
                  <Icon size={18} />
                ) : (
                  <>
                    <Icon size={18} />
                    <span>{n.label}</span>
                  </>
                )}
              </button>
            );
          })}
        </nav>
      </aside>

      <main className={isSidebarCollapsed ? "hy-main pb-24 md:pl-20 flex-1 min-w-0 w-full transition-all duration-300 ease-in-out" : "hy-main pb-24 md:pl-64 flex-1 min-w-0 w-full transition-all duration-300 ease-in-out"}>
        {depolamaUyari && (
          <div
            style={{
              background: depolamaUyari.durum === "kayip" ? "#FEF2F2" : "#FFFBEB",
              border: `1px solid ${depolamaUyari.durum === "kayip" ? "#FCA5A5" : "#FDE68A"}`,
              color: depolamaUyari.durum === "kayip" ? "#991B1B" : "#92400E",
              borderRadius: 12,
              padding: "12px 16px",
              marginBottom: 16,
              fontSize: 13,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 16
            }}
          >
            <div>
              <strong>
                {depolamaUyari.durum === "kayip"
                  ? "Kayıt yapılamadı!"
                  : "Bu cihazın yerel alanı doldu"}
              </strong>
              <div style={{ marginTop: 4 }}>
                {depolamaUyari.durum === "kayip"
                  ? "Son değişikliklerinizi kaydedemedik. Aşağıdaki düğmeyle yerel kopyaları temizleyip yeniden deneyin."
                  : "Veriler buluta kaydedilmeye devam ediyor; yalnızca bu cihazdaki kopya güncellenemiyor."}
              </div>
              {depolamaUyari.detay && (
                <div style={{ marginTop: 4, fontSize: 11.5, opacity: 0.85 }}>
                  {depolamaUyari.detay}
                </div>
              )}
            </div>
            <button
              className="hy-btn ghost sm"
              style={{ whiteSpace: "nowrap" }}
              onClick={yerelKopyalariTemizle}
            >
              Yerel kopyaları temizle
            </button>
          </div>
        )}

        {tab === "ozet" && <OzetTab promissoryNotes={promissoryNotes} payments={payments} paymentStatus={paymentStatus} paymentFilterTab={paymentFilterTab} setPaymentFilterTab={setPaymentFilterTab} setAiModalOpen={setAiModalOpen} notifOpen={notifOpen} setNotifOpen={setNotifOpen} notifications={notifications} initials={initials} profile={profile} CloudBadge={CloudBadge} cloudState={cloudState} cloudDetail={cloudDetail} handleLogout={handleLogout} goTab={goTab} fmtMoney={fmtMoney} thisMonthCollected={thisMonthCollected} thisMonthDue={thisMonthDue} properties={properties} people={people} fmtDate={fmtDate} StatusPill={StatusPill} taksitiOdendiIsaretle={taksitiOdendiIsaretle} aiModalOpen={aiModalOpen} Modal={Modal} aiChatHistory={aiChatHistory} aiQuery={aiQuery} setAiQuery={setAiQuery} handleAiAsk={handleAiAsk} />}
        {tab === "mulkler" &&
          (selectedPropertyId ? <PropertyDetailTab selectedPropertyId={selectedPropertyId} setSelectedPropertyId={setSelectedPropertyId} properties={properties} people={people} payments={payments} promissoryNotes={promissoryNotes} documents={documents} paymentStatus={paymentStatus} fmtMoney={fmtMoney} fmtDate={fmtDate} todayStr={todayStr} uid={uid} openWizard={openWizard} deletePropertyCompletely={deletePropertyCompletely} initials={initials} propertyDetailTab={propertyDetailTab} setPropertyDetailTab={setPropertyDetailTab} setAddPaymentModalOpen={setAddPaymentModalOpen} StatusPill={StatusPill} taksitiOdendiIsaretle={taksitiOdendiIsaretle} saveNotes={saveNotes} setDocModalOpen={setDocModalOpen} saveDocuments={saveDocuments} Modal={Modal} Field={Field} docModalOpen={docModalOpen} docForm={docForm} setDocForm={setDocForm} addPaymentModalOpen={addPaymentModalOpen} paymentForm={paymentForm} setPaymentForm={setPaymentForm} /> : <PropertiesListTab wizardOpen={wizardOpen} wizardDraft={wizardDraft} setWizardDraft={setWizardDraft} editingProperty={editingProperty} closeWizard={closeWizard} Modal={Modal} Field={Field} finishWizard={finishWizard} properties={properties} propertyStatusFilter={propertyStatusFilter} setPropertyStatusFilter={setPropertyStatusFilter} propertyStatus={propertyStatus} activeContractOf={activeContractOf} setSelectedPropertyId={setSelectedPropertyId} setPropertyDetailTab={setPropertyDetailTab} fmtMoney={fmtMoney} people={people} fmtDate={fmtDate} openWizard={openWizard} />)}
        {tab === "kontrat_kayit" && <KontratKayitTab Field={Field} pdfQueue={pdfQueue} filter={filter} setFilter={setFilter} contractScanForm={contractScanForm} setContractScanForm={setContractScanForm} KIRA_AYI={KIRA_AYI} SENET_SAYISI={SENET_SAYISI} handleActionStartContract={handleActionStartContract} handleActionAutoDebit={handleActionAutoDebit} handleActionCreateNotes={handleActionCreateNotes} handleFileUpload={handleFileUpload} handleClearQueue={handleClearQueue} handleRetry={handleRetry} handleTransferToForm={handleTransferToForm} handleDeleteQueueItem={handleDeleteQueueItem} />}
        {tab === "senetler" && <SenetPage properties={properties} people={people} saveNotes={saveNotes} removeById={removeById} promissoryNotes={promissoryNotes} setPromissoryNotes={setPromissoryNotes} uid={uid} todayStr={todayStr} fmtMoney={fmtMoney} fmtDate={fmtDate} />}
        {tab === "kiracilar" && <TenantsTab selectedTenantId={selectedTenantId} setSelectedTenantId={setSelectedTenantId} people={people} properties={properties} payments={payments} promissoryNotes={promissoryNotes} paymentStatus={paymentStatus} daysUntil={daysUntil} fmtMoney={fmtMoney} fmtDate={fmtDate} setTenantEditDraft={setTenantEditDraft} setTenantEditModalOpen={setTenantEditModalOpen} deleteTenantCompletely={deleteTenantCompletely} deleteContractCascade={deleteContractCascade} setSelectedPropertyId={setSelectedPropertyId} setTab={setTab} tenantDetailTab={tenantDetailTab} setTenantDetailTab={setTenantDetailTab} StatusPill={StatusPill} saveNotes={saveNotes} Field={Field} tenantEmailDraft={tenantEmailDraft} setTenantEmailDraft={setTenantEmailDraft} publishTenantAccess={publishTenantAccess} unpublishTenantAccess={unpublishTenantAccess} bildirimAyarlari={bildirimAyarlari} tenantBildirimDraft={tenantBildirimDraft} tenantBildirimGuncelle={tenantBildirimGuncelle} UcDurum={UcDurum} bildirimOzeti={bildirimOzeti} savePerson={savePerson} setTenantBildirimDraft={setTenantBildirimDraft} setTopluDraft={setTopluDraft} BOS_TOPLU={BOS_TOPLU} setTopluModal={setTopluModal} tenantSubTab={tenantSubTab} setTenantSubTab={setTenantSubTab} initials={initials} />}
        {tab === "bildirimler" && <BildirimlerTab people={people} payments={payments} bildirimAyarlari={bildirimAyarlari} bildirimKayitlari={bildirimKayitlari} bildirimCalisiyor={bildirimCalisiyor} bildirimMesaji={bildirimMesaji} bildirimKayitlariniYukle={bildirimKayitlariniYukle} bildirimleriSimdiCalistir={bildirimleriSimdiCalistir} etkinBildirimAyarlari={etkinBildirimAyarlari} kiracininBildirimDurumu={kiracininBildirimDurumu} tenantBildirimAyarlari={tenantBildirimAyarlari} fmtDateTime={fmtDateTime} setTab={setTab} setSettingsSubTab={setSettingsSubTab} setSelectedTenantId={setSelectedTenantId} setTenantDetailTab={setTenantDetailTab} setTopluDraft={setTopluDraft} setTopluModal={setTopluModal} />}
        {tab === "muhasebe_entegrasyonu" && <MuhasebeEntegrasyonuTab Field={Field} accountingData={accountingData} setAccountingData={setAccountingData} persist={persist} STORAGE_KEYS={STORAGE_KEYS} downloadExcelReport={downloadExcelReport} />}
        {tab === "bakim" && <BakimTab properties={properties} maintenance={maintenance} setMaintenance={setMaintenance} />}
        {tab === "muhasebe" && <OdemelerMuhasebeTab payments={payments} downloadExcelReport={downloadExcelReport} fmtMoney={fmtMoney} fmtDate={fmtDate} StatusPill={StatusPill} paymentStatus={paymentStatus} />}
        {tab === "banka" && <BankaTab bankIntegrations={bankIntegrations} bankStatements={bankStatements} ekstreIsleniyor={ekstreIsleniyor} islemDurumu={islemDurumu} ekstreOkunamayanlar={ekstreOkunamayanlar} bekleyenOnerileriUygula={bekleyenOnerileriUygula} ekstreYukle={ekstreYukle} ekstreOnerisiniUygula={ekstreOnerisiniUygula} ekstreGecmisiTemizle={ekstreGecmisiTemizle} fmtDate={fmtDate} fmtMoney={fmtMoney} StatusPill={StatusPill} />}
        {tab === "ayarlar" && <AyarlarTab Field={Field} StatusPill={StatusPill} CloudBadge={CloudBadge} cloudState={cloudState} cloudDetail={cloudDetail} accountEmail={accountEmail} accountRole={accountRole} profile={profile} setProfile={setProfile} yeniSifre={yeniSifre} setYeniSifre={setYeniSifre} authBusy={authBusy} handlePasswordChange={handlePasswordChange} profilMesaji={profilMesaji} uiOpacity={uiOpacity} saveOpacity={saveOpacity} saveProfile={saveProfile} bildirimAyarlari={bildirimAyarlari} setBildirimAyarlari={setBildirimAyarlari} saveBildirimAyarlari={saveBildirimAyarlari} setBildirimMesaji={setBildirimMesaji} bildirimCalisiyor={bildirimCalisiyor} bildirimleriSimdiCalistir={bildirimleriSimdiCalistir} bildirimKayitlariniYukle={bildirimKayitlariniYukle} bildirimMesaji={bildirimMesaji} bildirimKayitlari={bildirimKayitlari} fmtDate={fmtDate} supabase={supabase} STORAGE_KEYS={STORAGE_KEYS} properties={properties} people={people} payments={payments} promissoryNotes={promissoryNotes} expenses={expenses} maintenance={maintenance} documents={documents} setProperties={setProperties} setPeople={setPeople} setContracts={setContracts} setPayments={setPayments} setPromissoryNotes={setPromissoryNotes} setExpenses={setExpenses} setMaintenance={setMaintenance} setDocuments={setDocuments} />}
        {tab === "menu" && <MenuTab NAV={NAV} goTab={goTab} />}
        {tab === "daire_listesi" && <DaireListesiTab properties={properties} people={people} setProperties={setProperties} />}
      </main>

      {<TopluBildirimModal Modal={Modal} Field={Field} TopluSecim={TopluSecim} topluModal={topluModal} setTopluModal={setTopluModal} people={people} topluDraft={topluDraft} setTopluDraft={setTopluDraft} BOS_TOPLU={BOS_TOPLU} topluBildirimUygula={topluBildirimUygula} />}

      {gunlukUyariAcik && (
        <Modal title="Günaydın: bugünkü takip listesi" onClose={() => setGunlukUyariAcik(false)}>
          {[
            ["Gecikmiş ödemeler", gunlukUyari.gecikmis, "#B91C1C", (r) => `${r.mulk} · ${r.kiraci}: ${fmtMoney(r.tutar)} (vade ${fmtDate(r.vade)})`],
            ["Bugün vadesi gelenler", gunlukUyari.bugun, "#1D4ED8", (r) => `${r.mulk} · ${r.kiraci}: ${fmtMoney(r.tutar)}`],
            ["30 gün içinde sözleşmesi bitenler", gunlukUyari.yenileme, "#C2410C", (r) => `${r.mulk} · ${r.kiraci}: ${fmtDate(r.bitis)} (${r.kalan} gün kaldı)`]
          ]
            .filter(([, liste]) => liste.length > 0)
            .map(([baslik, liste, renk, metin]) => (
              <div key={baslik} style={{ marginBottom: 14 }}>
                <strong style={{ color: renk }}>{baslik} ({liste.length})</strong>
                <ul style={{ margin: "6px 0 0", paddingLeft: 18, fontSize: 13, lineHeight: 1.6 }}>
                  {liste.map((r, i) => (
                    <li key={i}>{metin(r)}</li>
                  ))}
                </ul>
              </div>
            ))}
          <button className="hy-btn primary" onClick={() => setGunlukUyariAcik(false)}>
            Tamam
          </button>
        </Modal>
      )}

      <style>{`
        :root {
          --primary: #E53935;
          --primary-hover: #C62828;
          --bg: #F3F4F6;
          --card-bg: #FFFFFF;
          --border: #E5E7EB;
          --text: #111827;
          --text-soft: #6B7280;
          --success: #10B981;
          --warning: #F59E0B;
          --danger: #EF4444;
        }

        * { box-sizing: border-box; }
        body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background: var(--bg); color: var(--text); }

        .hy-app { display: flex; min-height: 100vh; position: relative; width: 100%; }
        .hy-sidebar { width: 260px; min-width: 260px; background: #fff; border-right: 1px solid var(--border); display: flex; flex-direction: column; padding: 20px 0; position: sticky; top: 0; height: 100vh; overflow-y: auto; flex-shrink: 0; z-index: 10; }
        .hy-sidebar-brand { padding: 0 20px 20px; border-bottom: 1px solid var(--border); margin-bottom: 10px; }
        .hy-nav { display: flex; flex-direction: column; gap: 4px; padding: 0 10px; }
        .hy-nav-item { display: flex; align-items: center; gap: 12px; padding: 10px 14px; border-radius: 10px; border: none; background: transparent; color: var(--text-soft); font-size: 13.5px; font-weight: 500; cursor: pointer; text-align: left; width: 100%; transition: all 0.15s; }
        .hy-nav-item:hover { background: #F9FAFB; color: var(--text); }
        .hy-nav-item.active { background: #FEE2E2; color: var(--primary); font-weight: 600; }

        .hy-main { flex: 1; padding: 28px 36px; overflow-y: auto; min-width: 0; }
        .hy-topbar { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; }
        .hy-page-title { margin: 0; font-size: 24px; font-weight: 700; }
        .hy-page-sub { margin: 4px 0 0; color: var(--text-soft); font-size: 13.5px; }

        .hy-panel { background: var(--card-bg); border: 1px solid var(--border); border-radius: 16px; padding: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.02); }
        .hy-form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px; }
        .hy-field { display: flex; flex-direction: column; gap: 6px; font-size: 12.5px; font-weight: 600; color: var(--text-soft); }
        .hy-field.span-2 { grid-column: span 2; }
        .hy-field input, .hy-field select { padding: 9px 12px; border-radius: 8px; border: 1px solid var(--border); outline: none; font-size: 13.5px; color: var(--text); background: #fff; }

        .hy-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 10px 16px; border-radius: 10px; font-size: 13.5px; font-weight: 600; cursor: pointer; border: 1px solid transparent; transition: all 0.15s; }
        .hy-btn.primary { background: var(--primary); color: #fff; }
        .hy-btn.primary:hover { background: var(--primary-hover); }
        .hy-btn.ghost { background: transparent; border-color: var(--border); color: var(--text); }
        .hy-btn.ghost:hover { background: #F9FAFB; }
        .hy-btn.danger { background: #FEE2E2; color: var(--danger); border-color: #FCA5A5; }
        .hy-btn.sm { padding: 6px 12px; font-size: 12.5px; border-radius: 8px; }

        .hy-pill-badge { display: inline-block; padding: 3px 8px; border-radius: 6px; font-size: 11.5px; font-weight: 600; }
        .hy-pill-badge.good { background: #D1FAE5; color: #065F46; }
        .hy-pill-badge.neutral { background: #F3F4F6; color: #374151; }
        .hy-pill-badge.warn { background: #FEF3C7; color: #92400E; }
        .hy-pill-badge.bad { background: #FEE2E2; color: #991B1B; }

        .hy-property-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 20px; }
        .hy-property-card { background: #fff; border: 1px solid var(--border); border-radius: 16px; overflow: hidden; cursor: pointer; transition: all 0.2s; }
        .hy-property-card:hover { transform: translateY(-2px); box-shadow: 0 10px 20px rgba(0,0,0,0.05); }
        .hy-property-img { height: 150px; background: #F3F4F6; position: relative; display: flex; align-items: center; justify-content: center; color: var(--text-soft); }
        .hy-property-img img { width: 100%; height: 100%; object-fit: cover; }
        .hy-status-badge { position: absolute; top: 10px; right: 10px; padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: 700; }
        .hy-status-badge.good { background: #10B981; color: #fff; }
        .hy-status-badge.neutral { background: #6B7280; color: #fff; }
        .hy-property-body { padding: 16px; }
        .hy-property-title { font-size: 15px; font-weight: 700; margin-bottom: 4px; }
        .hy-property-addr { font-size: 12.5px; color: var(--text-soft); margin-bottom: 12px; }

        .hy-fab { position: fixed; bottom: 30px; right: 30px; width: 52px; height: 52px; border-radius: 50%; background: var(--primary); color: #fff; border: none; box-shadow: 0 8px 20px rgba(229,57,53,0.4); display: flex; align-items: center; justify-content: center; cursor: pointer; z-index: 40; }

        .hy-modal-backdrop { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.4); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 100; padding: 20px; }
        .hy-modal { background: #fff; border-radius: 20px; width: 100%; max-width: 540px; max-height: 90vh; overflow-y: auto; padding: 24px; box-shadow: 0 20px 40px rgba(0,0,0,0.2); }
        .hy-modal.wide { max-width: 800px; }
        .hy-modal-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; border-bottom: 1px solid var(--border); padding-bottom: 12px; }
        .hy-modal-head h3 { margin: 0; font-size: 18px; }
        .hy-modal-close { background: none; border: none; cursor: pointer; color: var(--text-soft); }
        .hy-modal-footer { margin-top: 24px; display: flex; justify-content: flex-end; gap: 10px; border-top: 1px solid var(--border); padding-top: 16px; }

        .hy-tabs2 { display: flex; gap: 8px; overflow-x: auto; }
        .hy-tab2 { padding: 12px 16px; background: none; border: none; border-bottom: 2px solid transparent; font-size: 13.5px; font-weight: 600; color: var(--text-soft); cursor: pointer; white-space: nowrap; }
        .hy-tab2.active { color: var(--primary); border-bottom-color: var(--primary); }

        .hy-avatar { width: 36px; height: 36px; border-radius: 50%; background: #E53935; color: #fff; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 12px; }
        .hy-back-link { background: none; border: none; color: var(--text-soft); font-size: 13px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 6px; padding: 0; margin-bottom: 12px; }
        .hy-bell-wrap { position: relative; }
        .hy-bell { width: 36px; height: 36px; border-radius: 50%; background: #fff; border: 1px solid var(--border); display: flex; align-items: center; justify-content: center; cursor: pointer; position: relative; }
        .hy-notif-badge { position: absolute; top: -2px; right: -2px; background: var(--primary); color: #fff; font-size: 10px; font-weight: 700; width: 16px; height: 16px; border-radius: 50%; display: flex; align-items: center; justify-content: center; }
        .hy-notif-panel { position: absolute; right: 0; top: 44px; width: 300px; background: #fff; border: 1px solid var(--border); border-radius: 12px; padding: 12px; box-shadow: 0 10px 25px rgba(0,0,0,0.1); z-index: 50; }
        .hy-notif-item { padding: 8px 10px; border-radius: 8px; font-size: 12px; margin-bottom: 6px; }
        .hy-notif-item.bad { background: #FEE2E2; color: #991B1B; }
        .hy-notif-item.warn { background: #FEF3C7; color: #92400E; }
        .hy-empty { color: var(--text-soft); font-size: 13.5px; text-align: center; padding: 20px 0; }
        .muted { color: var(--text-soft); }
        .muted.small { font-size: 12px; }

        @media print {
          body * { visibility: hidden; }
          #printable-senet, #printable-senet * { visibility: visible; }
          #printable-senet { position: absolute; left: 0; top: 0; width: 100%; border: none !important; }
        }
      `}</style>
      {senetModalOpen && seçiliKiracı && (
        <SenetModal
          kiracı={seçiliKiracı}
          onClose={() => setSenetModalOpen(false)}
          onYazdır={() => {}}
        />
      )}
    </div>
    )
}
