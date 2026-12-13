import React from "react";
import { RefreshCw, Send, Users } from "lucide-react";

export default function BildirimlerTab({
  people,
  todayStr,
  bildirimKayitlari,
  bildirimAyarlari,
  bildirimKayitlariniYukle,
  setTopluDraft,
  BOS_TOPLU,
  setTopluModal,
  bildirimCalisiyor,
  bildirimleriSimdiCalistir,
  bildirimMesaji,
  etkinBildirimAyarlari,
  kiracininBildirimDurumu,
  contracts,
  payments,
  fmtDate,
  setTab,
}) {
const kiracilar = people.filter((p) => p.role === "Kiracı");
const yayinda = kiracilar.filter((k) => k.tenantShare?.email);
const bugun = typeof todayStr === "function" ? todayStr() : new Date().toISOString().slice(0, 10);
const bugunKayitlar = bildirimKayitlari.filter(
  (k) => String(k.gonderim_gun || "").slice(0, 10) === bugun
);
const bugunGonderilen = bugunKayitlar.filter(
  (k) => k.durum === "gonderildi"
).length;
const bugunHata = bugunKayitlar.length - bugunGonderilen;

const sonBildirim = (tenant) => {
  const eposta = (tenant.tenantShare?.email || tenant.email || "").toLowerCase();
  if (!eposta) return null;
  return (
    bildirimKayitlari.find(
      (k) =>
        String(k.alici || "").toLowerCase() === eposta ||
        String(k.tenant_email || "").toLowerCase() === eposta
    ) || null
  );
};

const kartlar = [
  {
    baslik: "Yayındaki kiracı",
    deger: `${yayinda.length} / ${kiracilar.length}`,
    renk: yayinda.length > 0 ? "#065F46" : "#6B7280"
  },
  { baslik: "Bugün gönderilen", deger: String(bugunGonderilen), renk: "#065F46" },
  {
    baslik: "Bugün hata",
    deger: String(bugunHata),
    renk: bugunHata > 0 ? "#991B1B" : "#6B7280"
  },
  {
    baslik: "Bildirimler",
    deger: bildirimAyarlari.aktif ? "Açık" : "Kapalı",
    renk: bildirimAyarlari.aktif ? "#065F46" : "#991B1B"
  }
];

return (
  <>
    <div className="hy-topbar">
      <div>
        <h1 className="hy-page-title">Bildirim Doğrulama</h1>
        <p className="hy-page-sub">
          Her kiracı için geçerli saat, kanallar ve son gönderim durumu
        </p>
      </div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button className="hy-btn ghost" onClick={bildirimKayitlariniYukle}>
          <RefreshCw size={16} /> Yenile
        </button>
        <button
          className="hy-btn ghost"
          onClick={() => {
            setTopluDraft({ ...BOS_TOPLU });
            setTopluModal(true);
          }}
        >
          <Users size={16} /> Toplu Düzenle
        </button>
        <button
          className="hy-btn primary"
          disabled={bildirimCalisiyor}
          onClick={bildirimleriSimdiCalistir}
        >
          <Send size={16} />{" "}
          {bildirimCalisiyor ? "Gönderiliyor…" : "Şimdi Çalıştır"}
        </button>
      </div>
    </div>

    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
        gap: 16,
        marginBottom: 20
      }}
    >
      {kartlar.map((k) => (
        <div key={k.baslik} className="hy-panel" style={{ padding: 18 }}>
          <div className="muted small">{k.baslik}</div>
          <div
            style={{
              fontSize: "22px",
              fontWeight: 700,
              color: k.renk,
              marginTop: 6
            }}
          >
            {k.deger}
          </div>
        </div>
      ))}
    </div>

    {bildirimMesaji && (
      <p
        style={{
          fontSize: "12.5px",
          color: "#374151",
          background: "#F9FAFB",
          border: "1px solid var(--border)",
          borderRadius: 10,
          padding: "10px 12px"
        }}
      >
        {bildirimMesaji}
      </p>
    )}

    {kiracilar.length === 0 ? (
      <p className="hy-empty">Kayıtlı kiracı yok.</p>
    ) : (
      <div className="hy-panel" style={{ padding: 0, overflow: "auto" }}>
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            textAlign: "left",
            fontSize: "13px"
          }}
        >
          <thead>
            <tr style={{ background: "#f8f9fa" }}>
              <th style={{ padding: 12 }}>Kiracı</th>
              <th style={{ padding: 12 }}>Yayın</th>
              <th style={{ padding: 12 }}>Geçerli Ayar</th>
              <th style={{ padding: 12 }}>Kanallar</th>
              <th style={{ padding: 12 }}>Bekleyen Bildirim</th>
              <th style={{ padding: 12 }}>Son Gönderim</th>
              <th style={{ padding: 12 }}>İşlem</th>
            </tr>
          </thead>
          <tbody>
            {kiracilar.map((k) => {
              const e = etkinBildirimAyarlari(k, bildirimAyarlari);
              const durum = kiracininBildirimDurumu(
                k,
                contracts,
                payments,
                e
              );
              const son = sonBildirim(k);
              return (
                <tr key={k.id} style={{ borderTop: "1px solid #eee" }}>
                  <td style={{ padding: 12 }}>
                    <div style={{ fontWeight: 600 }}>{k.name}</div>
                    <div className="muted small">
                      {k.tenantShare?.email || k.email || "e-posta yok"}
                    </div>
                  </td>
                  <td style={{ padding: 12 }}>
                    {k.tenantShare?.email ? (
                      <span className="hy-pill-badge good">Yayında</span>
                    ) : (
                      <span className="hy-pill-badge neutral">Kapalı</span>
                    )}
                  </td>
                  <td style={{ padding: 12 }}>
                    <div>
                      {e.gun} gün önce{" "}
                      {e.kaynak.gun === "özel" && (
                        <span className="muted small">(özel)</span>
                      )}
                    </div>
                    <div className="muted small">
                      saat {e.saat}
                      {e.kaynak.saat === "özel" ? " (özel)" : " (genel)"}
                    </div>
                  </td>
                  <td style={{ padding: 12 }}>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <span
                        className={
                          "hy-pill-badge " + (e.eposta ? "good" : "neutral")
                        }
                      >
                        E-posta
                      </span>
                      <span
                        className={
                          "hy-pill-badge " + (e.whatsapp ? "good" : "neutral")
                        }
                      >
                        WhatsApp
                      </span>
                    </div>
                    <div className="muted small" style={{ marginTop: 4 }}>
                      {e.kiracilara && e.malike
                        ? "Kiracı + malik"
                        : e.kiracilara
                        ? "Yalnızca kiracı"
                        : e.malike
                        ? "Yalnızca malik"
                        : "Kimseye gönderilmiyor"}
                    </div>
                  </td>
                  <td style={{ padding: 12 }}>
                    <span
                      className={
                        "hy-pill-badge " +
                        (durum.tur === "gecikme"
                          ? "bad"
                          : durum.tur === "vade"
                          ? "warn"
                          : "neutral")
                      }
                    >
                      {durum.metin}
                    </span>
                  </td>
                  <td style={{ padding: 12 }}>
                    {son ? (
                      <div>
                        <div>{fmtDate(son.gonderim_gun)}</div>
                        <div className="muted small">
                          {son.tur === "vade" ? "Vade hatırlatma" : "Gecikme"} ·{" "}
                          {son.kanal === "eposta" ? "E-posta" : "WhatsApp"} ·{" "}
                          {son.durum === "gonderildi" ? "gönderildi" : "hata"}
                        </div>
                      </div>
                    ) : (
                      <span className="muted small">Kayıt yok</span>
                    )}
                  </td>
                  <td style={{ padding: 12 }}>
                    <button
                      className="hy-btn ghost sm"
                      onClick={() => {
                        setTab("kiracilar");
                        setTenantDetailTab("bilgiler");
                        setSelectedTenantId(k.id);
                      }}
                    >
                      Düzenle
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    )}
  </>
);
}
