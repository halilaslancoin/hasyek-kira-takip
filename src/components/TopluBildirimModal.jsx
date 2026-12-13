import React from "react";
import { Check } from "lucide-react";

export default function TopluBildirimModal({
  Modal,
  Field,
  TopluSecim,
  topluModal,
  setTopluModal,
  people,
  topluDraft,
  setTopluDraft,
  BOS_TOPLU,
  topluBildirimUygula
}) {
  if (!topluModal) return null;
  const kiracilar = people.filter((p) => p.role === "Kiracı");
  const secili = topluDraft.secilenler.length;
  const guncelle = (yama) => setTopluDraft({ ...topluDraft, ...yama });

  return (
    <Modal
      title="Toplu Bildirim Ayarları"
      onClose={() => setTopluModal(false)}
      wide
    >
      <p className="muted small" style={{ marginTop: 0 }}>
        Seçtiğiniz kiracılara aynı ayarları tek seferde uygular. "Değiştirme"
        bıraktığınız alanlar mevcut değerinde kalır; "Genel ayarı kullan"
        seçerseniz o kiracıdaki özel ayar silinip Ayarlar'daki genel değere
        döner.
      </p>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 10,
          flexWrap: "wrap",
          marginBottom: 8
        }}
      >
        <strong style={{ fontSize: "13.5px" }}>
          Kiracılar ({secili}/{kiracilar.length} seçili)
        </strong>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            className="hy-btn ghost sm"
            onClick={() =>
              guncelle({ secilenler: kiracilar.map((k) => k.id) })
            }
          >
            Tümünü Seç
          </button>
          <button
            className="hy-btn ghost sm"
            onClick={() => guncelle({ secilenler: [] })}
          >
            Seçimi Temizle
          </button>
        </div>
      </div>

      {kiracilar.length === 0 ? (
        <p className="hy-empty">Kayıtlı kiracı yok.</p>
      ) : (
        <div
          style={{
            maxHeight: 220,
            overflowY: "auto",
            border: "1px solid var(--border)",
            borderRadius: 10,
            padding: 6
          }}
        >
          {kiracilar.map((k) => (
            <label
              key={k.id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "7px 8px",
                fontSize: "13px",
                borderBottom: "1px solid #f3f4f6"
              }}
            >
              <input
                type="checkbox"
                checked={topluDraft.secilenler.includes(k.id)}
                onChange={(e) =>
                  guncelle({
                    secilenler: e.target.checked
                      ? [...topluDraft.secilenler, k.id]
                      : topluDraft.secilenler.filter((id) => id !== k.id)
                  })
                }
              />
              <span style={{ fontWeight: 600 }}>{k.name}</span>
              <span className="muted small">{k.email || "e-posta yok"}</span>
              {k.tenantShare?.email && (
                <span className="hy-pill-badge good">Yayında</span>
              )}
            </label>
          ))}
        </div>
      )}

      <h4 style={{ margin: "18px 0 10px", fontSize: "13.5px" }}>
        Uygulanacak ayarlar
      </h4>
      <div className="hy-form-grid">
        <Field label="Hatırlatma (gün önce)">
          <div style={{ display: "flex", gap: 8 }}>
            <select
              value={topluDraft.gunMod}
              onChange={(e) => guncelle({ gunMod: e.target.value })}
              style={{ flex: 1 }}
            >
              <option value="degistirme">Değiştirme</option>
              <option value="genel">Genel ayarı kullan</option>
              <option value="deger">Şu değeri ata</option>
            </select>
            {topluDraft.gunMod === "deger" && (
              <input
                type="number"
                min="0"
                max="30"
                style={{ maxWidth: 90 }}
                value={topluDraft.gun}
                onChange={(e) => guncelle({ gun: e.target.value })}
              />
            )}
          </div>
        </Field>
        <Field label="Gönderim saati (Türkiye)">
          <div style={{ display: "flex", gap: 8 }}>
            <select
              value={topluDraft.saatMod}
              onChange={(e) => guncelle({ saatMod: e.target.value })}
              style={{ flex: 1 }}
            >
              <option value="degistirme">Değiştirme</option>
              <option value="genel">Genel ayarı kullan</option>
              <option value="deger">Şu değeri ata</option>
            </select>
            {topluDraft.saatMod === "deger" && (
              <input
                type="time"
                style={{ maxWidth: 130 }}
                value={topluDraft.saat}
                onChange={(e) => guncelle({ saat: e.target.value })}
              />
            )}
          </div>
        </Field>
        <TopluSecim
          label="E-posta kanalı"
          value={topluDraft.eposta}
          onChange={(v) => guncelle({ eposta: v })}
        />
        <TopluSecim
          label="WhatsApp kanalı"
          value={topluDraft.whatsapp}
          onChange={(v) => guncelle({ whatsapp: v })}
        />
        <TopluSecim
          label="Kiracıya hatırlatma"
          value={topluDraft.kiracilaraGonder}
          onChange={(v) => guncelle({ kiracilaraGonder: v })}
          acik="Gönderilsin"
          kapali="Gönderilmesin"
        />
        <TopluSecim
          label="Malike gecikme bildirimi"
          value={topluDraft.malikeGonder}
          onChange={(v) => guncelle({ malikeGonder: v })}
          acik="Gönderilsin"
          kapali="Gönderilmesin"
        />
      </div>

      <div className="hy-modal-footer">
        <button
          className="hy-btn ghost"
          onClick={() => setTopluDraft({ ...BOS_TOPLU })}
        >
          Sıfırla
        </button>
        <button
          className="hy-btn ghost"
          onClick={() => setTopluModal(false)}
        >
          Kapat
        </button>
        <button className="hy-btn primary" onClick={topluBildirimUygula}>
          <Check size={16} /> {secili} Kiracıya Uygula
        </button>
      </div>
    </Modal>
  );
}