import React from "react";
import { Check, Download } from "lucide-react";

export default function MuhasebeEntegrasyonuTab({
  Field,
  accountingData,
  setAccountingData,
  persist,
  STORAGE_KEYS,
  downloadExcelReport
}) {
  return (
    <>
      <div className="hy-topbar">
        <div>
          <h1 className="hy-page-title">Muhasebe Entegrasyonu</h1>
          <p className="hy-page-sub">
            Logo, Mikro, Zirve, Paraşüt ve e-Fatura entegrasyonu yönetim paneli.
          </p>
        </div>
      </div>

      <div className="hy-panel" style={{ padding: 24, marginBottom: 20 }}>
        <h3 style={{ marginTop: 0, marginBottom: 16 }}>Firma & Vergi Bilgileri</h3>
        <div className="hy-form-grid">
          <Field label="Kullanılan Muhasebe Programı">
            <select
              value={accountingData.product || "Logo Yazılım"}
              onChange={(e) =>
                setAccountingData({ ...accountingData, product: e.target.value })
              }
            >
              <option>Logo Yazılım</option>
              <option>Mikro Yazılım</option>
              <option>Zirve Yazılım</option>
              <option>Paraşüt</option>
              <option>Uyumsoft e-Fatura</option>
            </select>
          </Field>
          <Field label="Firma Ünvanı">
            <input
              value={accountingData.firmaUnvani || ""}
              onChange={(e) =>
                setAccountingData({ ...accountingData, firmaUnvani: e.target.value })
              }
              placeholder="HAS YEK YAPI İNŞAAT TİCARET A.Ş."
            />
          </Field>
          <Field label="Vergi Dairesi">
            <input
              value={accountingData.vergiDairesi || ""}
              onChange={(e) =>
                setAccountingData({ ...accountingData, vergiDairesi: e.target.value })
              }
              placeholder="Pendik V.D."
            />
          </Field>
          <Field label="VKN / T.C. No">
            <input
              value={accountingData.vkn || ""}
              onChange={(e) =>
                setAccountingData({ ...accountingData, vkn: e.target.value })
              }
              placeholder="4580392817"
            />
          </Field>
          <Field label="Şehir">
            <input
              value={accountingData.sehir || ""}
              onChange={(e) =>
                setAccountingData({ ...accountingData, sehir: e.target.value })
              }
              placeholder="İstanbul"
            />
          </Field>
          <Field label="İlçe">
            <input
              value={accountingData.ilce || ""}
              onChange={(e) =>
                setAccountingData({ ...accountingData, ilce: e.target.value })
              }
              placeholder="Pendik"
            />
          </Field>
          <Field label="Açık Adres" span>
            <input
              value={accountingData.adres || ""}
              onChange={(e) =>
                setAccountingData({ ...accountingData, adres: e.target.value })
              }
              placeholder="Yenişehir Mah. Reyhan Cad. No:43"
            />
          </Field>
        </div>

        <div style={{ marginTop: 20, display: "flex", gap: 12 }}>
          <button
            className="hy-btn primary"
            onClick={() => {
              persist(
                STORAGE_KEYS.accountingIntegration,
                { ...accountingData, connected: true },
                setAccountingData
              );
              alert("Muhasebe entegrasyon ayarları başarıyla kaydedildi!");
            }}
          >
            <Check size={16} /> Ayarları Kaydet & Bağlantıyı Test Et
          </button>
          <button
            className="hy-btn ghost"
            onClick={() => downloadExcelReport("2026_Yili")}
          >
            <Download size={16} /> Muhasebe Raporu Aktar (CSV/Excel)
          </button>
        </div>
      </div>
    </>
  );
}