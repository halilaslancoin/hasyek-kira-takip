import React from "react";
import { Check } from "lucide-react";

export default function PropertyWizardModal({
  wizardOpen,
  wizardDraft,
  setWizardDraft,
  editingProperty,
  closeWizard,
  Modal,
  Field,
  finishWizard
}) {
if (!wizardOpen || !wizardDraft) return null;
const d = wizardDraft;
const set = (patch) => setWizardDraft({ ...d, ...patch });
return (
  <Modal
    title={editingProperty ? "Mülk Bilgilerini Düzenle" : "Mülk Ekle"}
    onClose={closeWizard}
    wide
  >
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div
        style={{
          background: "#F9FAFB",
          padding: 16,
          borderRadius: 12,
          border: "1px solid var(--border)"
        }}
      >
        <h4
          style={{
            margin: "0 0 12px",
            fontSize: "14px",
            color: "var(--text)"
          }}
        >
          Mülk Tipi ve Türü
        </h4>
        <div className="hy-form-grid">
          <Field label="Mülk Tipi">
            <select
              value={d.mülkTipi}
              onChange={(e) => set({ mülkTipi: e.target.value })}
            >
              <option>Konut</option>
              <option>İş Yeri</option>
            </select>
          </Field>
          <Field label="Konut Türü">
            <select
              value={d.konutTürü}
              onChange={(e) => set({ konutTürü: e.target.value })}
            >
              <option>Daire</option>
              <option>Villa</option>
              <option>Yazlık</option>
            </select>
          </Field>
        </div>
      </div>
      <div
        style={{
          background: "#F9FAFB",
          padding: 16,
          borderRadius: 12,
          border: "1px solid var(--border)"
        }}
      >
        <h4
          style={{
            margin: "0 0 12px",
            fontSize: "14px",
            color: "var(--text)"
          }}
        >
          Temel Bilgiler
        </h4>
        <div className="hy-form-grid">
          <Field label="Taşınmaz Numarası">
            <input
              value={d.tasinmazNo}
              onChange={(e) => set({ tasinmazNo: e.target.value })}
              placeholder="Örn: hasyek.34.01"
              required
            />
          </Field>
          <Field label="Mülk Adı">
            <input
              value={d.ad}
              onChange={(e) => set({ ad: e.target.value })}
              placeholder="Örn: Ataşehir Konut Daire 12"
            />
          </Field>
        </div>
      </div>
      <div
        style={{
          background: "#F9FAFB",
          padding: 16,
          borderRadius: 12,
          border: "1px solid var(--border)"
        }}
      >
        <h4
          style={{
            margin: "0 0 12px",
            fontSize: "14px",
            color: "var(--text)"
          }}
        >
          Konum Bilgileri
        </h4>
        <div className="hy-form-grid">
          <Field label="İl">
            <input
              value={d.il}
              onChange={(e) => set({ il: e.target.value })}
              placeholder="İstanbul"
            />
          </Field>
          <Field label="İlçe">
            <input
              value={d.ilce}
              onChange={(e) => set({ ilce: e.target.value })}
              placeholder="Pendik"
            />
          </Field>
          <Field label="Mahalle">
            <input
              value={d.mahalle}
              onChange={(e) => set({ mahalle: e.target.value })}
              placeholder="Yenişehir Mah."
            />
          </Field>
          <Field label="Sokak / Cadde">
            <input
              value={d.sokak}
              onChange={(e) => set({ sokak: e.target.value })}
              placeholder="Reyhan Cad."
            />
          </Field>
          <Field label="Bina No">
            <input
              value={d.binaNo}
              onChange={(e) => set({ binaNo: e.target.value })}
              placeholder="43"
            />
          </Field>
          <Field label="Kat">
            <input
              value={d.kat}
              onChange={(e) => set({ kat: e.target.value })}
              placeholder="1"
            />
          </Field>
          <Field label="Daire Numarası">
            <input
              value={d.daireNo}
              onChange={(e) => set({ daireNo: e.target.value })}
              placeholder="12"
            />
          </Field>
        </div>
      </div>
      <div
        style={{
          background: "#F9FAFB",
          padding: 16,
          borderRadius: 12,
          border: "1px solid var(--border)"
        }}
      >
        <h4
          style={{
            margin: "0 0 12px",
            fontSize: "14px",
            color: "var(--text)"
          }}
        >
          Yapı Bilgileri
        </h4>
        <div className="hy-form-grid">
          <Field label="Brüt m²">
            <input
              type="number"
              value={d.brutM2}
              onChange={(e) => set({ brutM2: e.target.value })}
              placeholder="100"
            />
          </Field>
          <Field label="Net m²">
            <input
              type="number"
              value={d.netM2}
              onChange={(e) => set({ netM2: e.target.value })}
              placeholder="85"
            />
          </Field>
          <Field label="Bina Yaşı">
            <select
              value={d.binaYasi}
              onChange={(e) => set({ binaYasi: e.target.value })}
            >
              <option>0 (Sıfır)</option>
              <option>0-5</option>
              <option>5-10</option>
              <option>10-20</option>
              <option>20+</option>
            </select>
          </Field>
          <Field label="Oda Sayısı">
            <select
              value={d.odaSayisi}
              onChange={(e) => set({ odaSayisi: e.target.value })}
            >
              <option>1+0</option>
              <option>1+1</option>
              <option>2+1</option>
              <option>3+1</option>
              <option>4+1</option>
            </select>
          </Field>
          <Field label="Banyo Sayısı">
            <select
              value={d.banyoSayisi}
              onChange={(e) => set({ banyoSayisi: e.target.value })}
            >
              <option>1</option>
              <option>2</option>
              <option>3</option>
            </select>
          </Field>
          <Field label="Bina Kat Sayısı">
            <select
              value={d.binaKatSayisi}
              onChange={(e) => set({ binaKatSayisi: e.target.value })}
            >
              <option>1-3</option>
              <option>3-5</option>
              <option>5-10</option>
              <option>10+</option>
            </select>
          </Field>
          <Field label="Isınma Sistemi">
            <select
              value={d.isinmaSistemi}
              onChange={(e) => set({ isinmaSistemi: e.target.value })}
            >
              <option>Doğalgaz (Kombi)</option>
              <option>Merkezi</option>
              <option>Klima</option>
              <option>Yerden Isıtma</option>
            </select>
          </Field>
        </div>
      </div>
      <div
        style={{
          background: "#F9FAFB",
          padding: 16,
          borderRadius: 12,
          border: "1px solid var(--border)"
        }}
      >
        <h4
          style={{
            margin: "0 0 12px",
            fontSize: "14px",
            color: "var(--text)"
          }}
        >
          Finansal Bilgiler
        </h4>
        <div className="hy-form-grid">
          <Field label="Liste Satış Fiyatı (₺)">
            <input
              type="number"
              value={d.satisFiyati}
              onChange={(e) => set({ satisFiyati: e.target.value })}
              placeholder="5000000"
            />
          </Field>
          <Field label="Aidat (₺)">
            <input
              type="number"
              value={d.aidat}
              onChange={(e) => set({ aidat: e.target.value })}
              placeholder="1500"
            />
          </Field>
        </div>
      </div>
      <div
        style={{
          background: "#F9FAFB",
          padding: 16,
          borderRadius: 12,
          border: "1px solid var(--border)"
        }}
      >
        <h4
          style={{
            margin: "0 0 12px",
            fontSize: "14px",
            color: "var(--text)"
          }}
        >
          Malik Bilgileri
        </h4>
        <div className="hy-form-grid">
          <Field label="Malik Adı Soyadı">
            <input
              list="l-list"
              value={d.malikAdi}
              onChange={(e) => set({ malikAdi: e.target.value })}
              placeholder="HAS YEK YAPI İNŞAAT TİCARET A.Ş."
            />
          </Field>
          <datalist id="l-list">
            {(d.existingLandlords || []).map((l) => (
              <option key={l} value={l} />
            ))}
          </datalist>
          <Field label="Hisse Oranı">
            <input
              value={d.hisseOrani}
              onChange={(e) => set({ hisseOrani: e.target.value })}
              placeholder="%100"
            />
          </Field>
        </div>
      </div>
    </div>
    <div className="hy-modal-footer">
      <button
        type="button"
        className="hy-btn primary"
        onClick={finishWizard}
      >
        <Check size={15} />{" "}
        {editingProperty ? "Değişiklikleri Kaydet" : "Mülkü Kaydet"}
      </button>
    </div>
  </Modal>
);
}
