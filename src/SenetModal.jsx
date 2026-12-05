/* ============================================================================
   SENET HAZIRLA MODAL (.docx)
   ============================================================================ */
import { useState, useMemo } from "react";
import { Plus, Trash2, FileText, Download, X, Check, Calendar } from "lucide-react";
import { senetleriDocxOlarakİndir } from "./senetDocxGenerator.js";
import { paraYazıyaÇevir, paraFormatı } from "./turkceYaziCevir.js";
import { APARTMENT_TYPES_MAP } from "./constants/apartmentTypes";

const PARA_BİRIMLERİ = ["Türk Lirası", "ABD Doları", "Euro", "İngiliz Sterlini"];
const MALEN_NAKDEN = ["MALEN", "NAKDEN", "KİRA BEDELİ"];

export default function SenetModal({
  kiracı,
  onClose,
  onYazdır,
  properties
}) {
  // Get apartment type info from properties if available
  const kiracıProperty = properties.find((p) => p.tenantName === kiracı?.name || p.id === kiracı?.id);
  const daireTipi = kiracıProperty?.daireTipi || "";
  const daireTipiAdı = daireTipi ? APARTMENT_TYPES_MAP[daireTipi]?.name || daireTipi : "";
  const netM2 = kiracıProperty?.netM2 || "";
  const brütM2 = kiracıProperty?.brütM2 || "";
  // Get room divisions for the property
  const odaListesi = daireTipi ? Object.values(APARTMENT_TYPES_MAP[daireTipi]?.rooms || []).map(r => `${r.name}: ${r.m2} m²`).join(", ") : "";

  const [form, setForm] = useState({
    lehdar: "HAS YEK YAPI İNŞAAT TİCARET A.Ş.",
    kesideTarihi: new Date().toISOString().slice(0, 10),
    kesideYeri: "İSTANBUL",
    yetkiliYer: "İSTANBUL",
    ciroEdilemez: false,
    muacceliyet: false,
    malenNakden: true,
    malenNakdenSecim: "KİRA BEDELİ",
    borçlu: kiracı?.name || "",
    borçluTc: kiracı?.tc || "",
    borçluAdres: kiracı?.address || "",
    kefiller: [],
    senetler: []
  });

  const [senetSira, setSenetSira] = useState(1);

  const ekleSenetSatırı = () => {
    const yeni = {
      id: Date.now() + senetSira,
      vadeTarihi: form.kesideTarihi,
      meblağ: "",
      paraBirimi: "Türk Lirası"
    };
    setForm({ ...form, senetler: [...form.senetler, yeni] });
    setSenetSira(senetSira + 1);
  };

  const silSenetSatırı = (id) => {
    setForm({ ...form, senetler: form.senetler.filter((s) => s.id !== id) });
  };

  const güncelleSenet = (id, alan, değer) => {
    setForm({
      ...form,
      senetler: form.senetler.map((s) =>
        s.id === id ? { ...s, [alan]: değer } : s
      )
    });
  };

  const ekleKefil = () => {
    setForm({ ...form, kefiller: [...form.kefiller, { ad: "", tc: "", adres: "" }] });
  };

  const silKefil = (idx) => {
    setForm({ ...form, kefiller: form.kefiller.filter((_, i) => i !== idx) });
  };

  const docxOlarakİndir = () => {
    if (!form.borçlu) {
      alert("Borçlu adı zorunludur.");
      return;
    }
    if (form.senetler.length === 0) {
      alert("En az bir senet satırı ekleyin.");
      return;
    }

    const genelAyar = {
      lehdar: form.lehdar,
      yer: form.kesideYeri,
      yetkiliYer: form.yetkiliYer,
      ciroEdilemez: form.ciroEdilemez,
      muacceliyet: form.muacceliyet,
      malenNakden: form.malenNakden,
      malenNakdenSecim: form.malenNakdenSecim,
      paraBirimi: form.paraBirimi || "Türk Lirası"
    };

    const senetler = form.senetler.map((s, i) => ({
      no: i + 1,
      tarih: form.kesideTarihi,
      yer: form.kesideYeri,
      ödemeTarihi: s.vadeTarihi,
      paraBirimi: s.paraBirimi || "Türk Lirası",
      tutar: s.meblağ || 0,
      lehdar: form.lehdar,
      borçlu: form.borçlu,
      borçluTc: form.borçluTc,
      borçluAdres: form.borçluAdres,
      kefiller: form.kefiller,
      muacceliyet: form.muacceliyet,
      yetkiliYer: form.yetkiliYer
    }));

    senetleriDocxOlarakİndir(senetler, genelAyar);
    onYazdır?.();
  };

  const tarihBiçim = (iso) => {
    if (!iso) return "";
    const d = new Date(iso + "T00:00:00");
    return d.toLocaleDateString("tr-TR");
  };

  const toplamMeblağ = form.senetler.reduce((s, x) => s + (Number(x.meblağ) || 0), 0);

  return (
    <div className="hy-modal-backdrop" onClick={onClose}>
      <div className="hy-modal" style={{ maxWidth: "900px", maxHeight: "90vh", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
        <div className="hy-modal-head">
          <h3>Senet Hazırla (.docx)</h3>
          <button className="hy-modal-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="hy-modal-body" style={{ padding: 0 }}>
          <div style={{ padding: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h4 style={{ margin: 0, fontSize: 15 }}>{kiracı?.name || "Yeni Senet"}</h4>
              <button
                className="hy-btn hy-btn-primary hy-btn-sm"
                onClick={docxOlarakİndir}
              >
                <Download size={14} /> DOCX İndir
              </button>
            </div>

            {/* Temel Bilgiler */}
            <div style={{ border: "1px solid var(--line)", borderRadius: 8, padding: 14, marginBottom: 16, background: "#F9FAFB" }}>
              <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 10, color: "#E53935" }}>Temel Bilgiler</div>
              <div className="hy-form" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1px))" }}>
                <Field label="Lehdar (Alacaklı)">
                  <input
                    value={form.lehdar}
                    onChange={(e) => setForm({ ...form, lehdar: e.target.value })}
                  />
                </Field>
                <Field label="Keşide Tarihi">
                  <input
                    type="date"
                    value={form.kesideTarihi}
                    onChange={(e) => setForm({ ...form, kesideTarihi: e.target.value })}
                  />
                </Field>
                <Field label="Keşide Yeri">
                  <input
                    value={form.kesideYeri}
                    onChange={(e) => setForm({ ...form, kesideYeri: e.target.value })}
                  />
                </Field>
                <Field label="Yetkili Yer">
                  <input
                    value={form.yetkiliYer}
                    onChange={(e) => setForm({ ...form, yetkiliYer: e.target.value })}
                  />
                </Field>
                <Field label="Para Birimi">
                  <select
                    value={form.paraBirimi || "Türk Lirası"}
                    onChange={(e) => setForm({ ...form, paraBirimi: e.target.value })}
                  >
                    {PARA_BİRIMLERİ.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </Field>
              </div>
              <div style={{ marginTop: 10, fontSize: 12, color: "#6B7280", display: "flex", gap: 16, flexWrap: "wrap" }}>
                <label style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={form.ciroEdilemez === true}
                    onChange={(e) => setForm({ ...form, ciroEdilemez: e.target.checked })}
                  />
                  Ciro Edilemez Kaydı (Nama Yazılı)
                </label>
                <label style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={form.muacceliyet === true}
                    onChange={(e) => setForm({ ...form, muacceliyet: e.target.checked })}
                  />
                  Muacceliyet Kaydı
                </label>
                <label style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={form.malenNakden === true}
                    onChange={(e) => setForm({ ...form, malenNakden: e.target.checked })}
                  />
                  Malen/Nakden Kaydı
                </label>
                <select
                  value={form.malenNakdenSecim || "MALEN"}
                  onChange={(e) => setForm({ ...form, malenNakdenSecim: e.target.value })}
                  style={{ fontSize: 12, padding: 4, border: "1px solid var(--line)", borderRadius: 4 }}
                >
                  {MALEN_NAKDEN.map((o) => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Kesideden (Borçlu/Kefil) */}
            <div style={{ border: "1px solid var(--line)", borderRadius: 8, padding: 14, marginBottom: 16 }}>
              <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 10, color: "#E53935" }}>Kesideden (Borçlu / Kefil)</div>
              <div className="hy-form" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1px))", marginBottom: 10 }}>
                <Field label="Borçlu Adı Soyadı">
                  <input
                    value={form.borçlu}
                    onChange={(e) => setForm({ ...form, borçlu: e.target.value })}
                  />
                </Field>
                <Field label="T.C. / Vergi No">
                  <input
                    value={form.borçluTc}
                    onChange={(e) => setForm({ ...form, borçluTc: e.target.value })}
                  />
                </Field>
                <Field label="Adres">
                  <input
                    value={form.borçluAdres}
                    onChange={(e) => setForm({ ...form, borçluAdres: e.target.value })}
                  />
                </Field>
              </div>
              <div style={{ marginBottom: 10 }}>
                <button
                  className="hy-btn hy-btn-ghost hy-btn-sm"
                  onClick={ekleKefil}
                  style={{ fontSize: 12 }}
                >
                  <Plus size={14} /> Kefil / Aval Veren Ekle
                </button>
              </div>
              {form.kefiller.map((k, i) => (
                <div key={i} style={{ display: "flex", gap: 8, marginBottom: 8, alignItems: "center" }}>
                  <input
                    value={k.ad || ""}
                    onChange={(e) => {
                      const yeni = [...form.kefiller];
                      yeni[i].ad = e.target.value;
                      setForm({ ...form, kefiller: yeni });
                    }}
                    placeholder="Kefil Adı Soyadı"
                    style={{ flex: 1, padding: 6, border: "1px solid var(--line)", borderRadius: 4 }}
                  />
                  <input
                    value={k.tc || ""}
                    onChange={(e) => {
                      const yeni = [...form.kefiller];
                      yeni[i].tc = e.target.value;
                      setForm({ ...form, kefiller: yeni });
                    }}
                    placeholder="T.C. No"
                    style={{ flex: 1, padding: 6, border: "1px solid var(--line)", borderRadius: 4 }}
                  />
                  <input
                    value={k.adres || ""}
                    onChange={(e) => {
                      const yeni = [...form.kefiller];
                      yeni[i].adres = e.target.value;
                      setForm({ ...form, kefiller: yeni });
                    }}
                    placeholder="Adres"
                    style={{ flex: 1, padding: 6, border: "1px solid var(--line)", borderRadius: 4 }}
                  />
                  <button
                    className="hy-btn hy-btn-danger hy-btn-sm"
                    onClick={() => silKefil(i)}
                    style={{ padding: "4px 8px", fontSize: 11 }}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>

            {/* Senetler Tablosu */}
            <div style={{ border: "1px solid var(--line)", borderRadius: 8, padding: 14, marginBottom: 16 }}>
              <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 10, color: "#E53935" }}>Senetler / Ardışık Vadelar</div>
              <div className="hy-form" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1px))", marginBottom: 10 }}>
                <Field label="Başlangıç Vade Tarihi">
                  <input
                    type="date"
                    value={form.kesideTarihi}
                    onChange={(e) => setForm({ ...form, kesideTarihi: e.target.value })}
                  />
                </Field>
                <Field label="Meblağ (₺)">
                  <input
                    type="number"
                    value={form.senetler[0]?.meblağ || ""}
                    onChange={(e) => {
                      const yeni = [...form.senetler];
                      if (yeni[0]) yeni[0].meblağ = e.target.value;
                      setForm({ ...form, senetler: yeni });
                    }}
                  />
                </Field>
                <Field label="Kaç Adet Senet">
                  <input
                    type="number"
                    min="1"
                    value={form.senetler.length || 1}
                    onChange={(e) => {
                      const adet = Math.max(1, parseInt(e.target.value) || 1);
                      const mevcut = form.senetler.length;
                      if (adet > mevcut) {
                        // Ardışık aylar üret
                        const sonTarih = form.senetler[mevcut - 1]?.vadeTarihi || form.kesideTarihi;
                        const eklenen = [];
                        let tarih = new Date(sonTarih + "T00:00:00");
                        for (let i = 1; i <= adet - mevcut; i++) {
                          tarih.setMonth(tarih.getMonth() + 1);
                          eklenen.push({
                            id: Date.now() + i,
                            vadeTarihi: tarih.toISOString().slice(0, 10),
                            meblağ: form.senetler[0]?.meblağ || "",
                            paraBirimi: form.paraBirimi || "Türk Lirası"
                          });
                        }
                        setForm({ ...form, senetler: [...form.senetler, ...eklenen] });
                      } else if (adet < mevcut) {
                        setForm({ ...form, senetler: form.senetler.slice(0, adet) });
                      }
                    }}
                  />
                </Field>
                <button
                  className="hy-btn hy-btn-ghost hy-btn-sm"
                  onClick={ekleSenetSatırı}
                  style={{ marginTop: 4 }}
                >
                  <Plus size={14} /> Tek Satır Ekle
                </button>
              </div>
              <div style={{ overflowX: "auto" }}>
                <table className="hy-table" style={{ marginTop: 8 }}>
                  <thead>
                    <tr>
                      <th style={{ width: 50 }}>No.</th>
                      <th style={{ width: 130 }}>Vade Tarihi</th>
                      <th style={{ width: 130 }}>Meblağ (₺)</th>
                      <th style={{ width: 140 }}>Para Birimi</th>
                      <th style={{ width: 80 }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {form.senetler.map((s, i) => (
                      <tr key={s.id} style={{ borderBottom: "1px solid #eee" }}>
                        <td style={{ padding: 8 }}>{i + 1}</td>
                        <td style={{ padding: 8 }}>
                          <input
                            type="date"
                            value={s.vadeTarihi}
                            onChange={(e) => güncelleSenet(s.id, "vadeTarihi", e.target.value)}
                            style={{ width: "100%", padding: 4, border: "1px solid var(--line)", borderRadius: 4 }}
                          />
                        </td>
                        <td style={{ padding: 8 }}>
                          <input
                            type="number"
                            value={s.meblağ || ""}
                            onChange={(e) => güncelleSenet(s.id, "meblağ", e.target.value)}
                            style={{ width: "100%", padding: 4, border: "1px solid var(--line)", borderRadius: 4 }}
                          />
                        </td>
                        <td style={{ padding: 8 }}>
                          <select
                            value={s.paraBirimi || "Türk Lirası"}
                            onChange={(e) => güncelleSenet(s.id, "paraBirimi", e.target.value)}
                            style={{ width: "100%", padding: 4, border: "1px solid var(--line)", borderRadius: 4, fontSize: 12 }}
                          >
                            {PARA_BİRIMLERİ.map((p) => (
                              <option key={p} value={p}>{p}</option>
                            ))}
                          </select>
                        </td>
                        <td style={{ padding: 8, textAlign: "center" }}>
                          <button
                            className="hy-btn hy-btn-danger hy-btn-sm"
                            onClick={() => silSenetSatırı(s.id)}
                            style={{ padding: "3px 6px", fontSize: 11 }}
                          >
                            <Trash2 size={12} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div style={{ marginTop: 10, fontSize: 12, color: "#6B7280", fontWeight: 600 }}>
                Toplam: {paraFormatı(toplamMeblağ)} {form.paraBirimi || "Türk Lirası"}
              </div>
            </div>

            {/* Önizleme Metni */}
            <div style={{ border: "1px solid var(--line)", borderRadius: 8, padding: 14, background: "#F3F4F6", marginBottom: 16 }}>
              <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8, color: "#6B7280" }}>Önizleme (İlk Senet)</div>
              {form.senetler.length > 0 && (
                <div style={{ fontSize: 11, lineHeight: 1.6, whiteSpace: "pre-wrap", fontFamily: "monospace" }}>
                  {"İşbu emre yazılı senet mukabilinde "}
                  {tarihBiçim(form.senetler[0].vadeTarihi)}
                  {" tarihinde "}
                  {form.lehdar}
                  {" veyahut emrühhavalesine yukarıda yazılı "}
                  {"#"}
                  {paraYazıyaÇevir(form.senetler[0].meblağ || 0, form.paraBirimi || "Türk Lirası", true)}
                  {"# ödeyeceğim. Bedeli "}
                  {form.malenNakdenSecim || "MALEN"}
                  {" ahzolunmuştur. İşbu bononun gününde ödenmemesi halinde "}
                  {form.muacceliyet ? "diğer bonoların da muacceliyet kazanacağını, bu durumda " : ""}
                  {"icra masraflarını ve avukatlık ücretini ödeyeceğimi, ihtilaf halinde "}
                  {form.yetkiliYer}
                  {" mahkemeleri ve icra dairelerinin yetkili olduğunu şimdiden kabul ediyorum."}
                </div>
              )}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
              <button className="hy-btn hy-btn-ghost hy-btn-sm" onClick={onClose}>
                Kapat
              </button>
              <button
                className="hy-btn hy-btn-primary hy-btn-sm"
                onClick={docxOlarakİndir}
              >
                <Download size={14} /> DOCX Olarak İndir
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="hy-field">
      <span>{label}</span>
      {children}
    </label>
  );
}
