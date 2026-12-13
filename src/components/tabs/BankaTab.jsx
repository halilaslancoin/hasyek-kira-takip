import React from "react";
import { Check } from "lucide-react";

export default function BankaTab({
  bankIntegrations,
  bankStatements,
  ekstreIsleniyor,
  islemDurumu,
  ekstreOkunamayanlar,
  bekleyenOnerileriUygula,
  ekstreYukle,
  ekstreOnerisiniUygula,
  ekstreGecmisiTemizle,
  fmtDate,
  fmtMoney,
  StatusPill
}) {
  return (
    <>
      <div className="hy-topbar">
        <div>
          <h1 className="hy-page-title">Banka Entegrasyonu & Ekstre Eşleştirme</h1>
          <p className="hy-page-sub">
            Banka hesap hareketlerini otomatik çekip kiracı ödemeleri ile eşleştirin.
          </p>
        </div>
      </div>

      <div className="hy-panel" style={{ padding: 24, marginBottom: 20 }}>
        <h3 style={{ marginTop: 0 }}>Bağlı Banka Hesapları</h3>
        {bankIntegrations.length === 0 && (
          <div className="hy-empty">Henüz bağlı banka hesabı yok.</div>
        )}
        {bankIntegrations.map((b) => (
          <div
            key={b.id}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: 14,
              background: "#F9FAFB",
              borderRadius: 10,
              border: "1px solid var(--border)",
              marginBottom: 10
            }}
          >
            <div>
              <strong>{b.bankName}</strong>
              <div style={{ fontSize: "12.5px", color: "var(--text-soft)" }}>
                IBAN: {b.iban}
              </div>
            </div>
            <StatusPill status={b.status} />
          </div>
        ))}
      </div>

      <div className="hy-panel" style={{ padding: 24 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap"
          }}
        >
          <h3 style={{ margin: 0 }}>Banka Ekstresi Yükle / Eşleştir</h3>
          {bankStatements.some((k) => !k.matched && k.oneri) && (
            <button className="hy-btn primary" onClick={bekleyenOnerileriUygula}>
              <Check size={16} /> Onay Bekleyenleri İşle
            </button>
          )}
        </div>
        <p className="muted small">
          Excel (.xlsx), CSV/TXT, HTML, PDF ekstre veya taranmış görüntü
          yükleyebilirsiniz. HTML ekstreler tablo olarak okunur; Tarih, Fiş No,
          Açıklama, Tutar ve Bakiye ayrı ayrı çıkarılır. Açıklamasında kiracı adı
          ya da taşınmaz numarası geçen ve tutarı bekleyen bir taksitle birebir
          uyuşan hareketler otomatik kapatılır; yalnızca tutarı uyuşanlar
          onayınıza sunulur.
        </p>
        <input
          type="file"
          accept=".csv,.xlsx,.txt,.html,.htm,application/pdf,image/*"
          disabled={ekstreIsleniyor}
          onChange={(e) => {
            const file = e.target.files && e.target.files[0];
            e.target.value = "";
            if (file) ekstreYukle(file);
          }}
          style={{ marginBottom: 12 }}
        />

        {islemDurumu && (
          <div
            style={{
              background: ekstreIsleniyor ? "#EFF6FF" : "#ECFDF5",
              color: ekstreIsleniyor ? "#1D4ED8" : "#065F46",
              padding: 12,
              borderRadius: 8,
              marginBottom: 16
            }}
          >
            {ekstreIsleniyor ? "Belge okunuyor: " : ""}
            {islemDurumu}
          </div>
        )}

        {ekstreOkunamayanlar.length > 0 && (
          <div
            style={{
              background: "#FFFBEB",
              color: "#92400E",
              border: "1px solid #FDE68A",
              padding: 12,
              borderRadius: 8,
              marginBottom: 16,
              fontSize: "12.5px"
            }}
          >
            <strong>
              {ekstreOkunamayanlar.length} satır okunamadı; bu satırlar için ödeme kaydı
              oluşturulmadı.
            </strong>
            <div style={{ marginTop: 6 }}>
              Bir ödeme yukarıdaki listede yoksa buraya bakın: gerçek bir tahsilat bu
              satırlardan biriyse ödemeyi elle işaretleyin.
            </div>
            <ul style={{ margin: "8px 0 0 18px", padding: 0, lineHeight: 1.6 }}>
              {ekstreOkunamayanlar.slice(0, 8).map((s, i) => (
                <li key={i}>
                  <span style={{ color: "#B45309" }}>[{s.neden}]</span> {s.satir}
                </li>
              ))}
            </ul>
            {ekstreOkunamayanlar.length > 8 && (
              <div style={{ marginTop: 4 }}>
                … ve {ekstreOkunamayanlar.length - 8} satır daha.
              </div>
            )}
          </div>
        )}

        <h4 style={{ marginTop: 20 }}>Son Banka Hareketleri</h4>
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            fontSize: "13px"
          }}
        >
          <thead>
            <tr style={{ background: "#f8f9fa", textAlign: "left" }}>
              <th style={{ padding: 10 }}>Tarih</th>
              <th style={{ padding: 10 }}>Açıklama</th>
              <th style={{ padding: 10 }}>Tutar</th>
              <th style={{ padding: 10 }}>Eşleşme</th>
              <th style={{ padding: 10 }}>İşlem</th>
            </tr>
          </thead>
          <tbody>
            {bankStatements.length === 0 && (
              <tr>
                <td colSpan={5} className="hy-empty">
                  Henüz banka hareketi yok. Ekstre dosyası yüklediğinizde hareketler burada listelenir.
                </td>
              </tr>
            )}
            {bankStatements.map((st) => (
              <tr key={st.id} style={{ borderBottom: "1px solid #eee" }}>
                <td style={{ padding: 10 }}>{st.date ? fmtDate(st.date) : "—"}</td>
                <td style={{ padding: 10 }}>
                  {st.description}
                  {st.nedenler && st.nedenler.length > 0 && (
                    <div
                      className="muted small"
                      style={{ marginTop: 4, lineHeight: 1.45, fontWeight: "400" }}
                    >
                      {st.nedenler.join(" ")}
                    </div>
                  )}
                </td>
                <td
                  style={{
                    padding: 10,
                    fontWeight: "600",
                    color: st.direction === "cikis" ? "var(--danger)" : "inherit"
                  }}
                >
                  {st.direction === "cikis" ? "-" : ""}
                  {fmtMoney(st.amount)}
                </td>
                <td style={{ padding: 10 }}>
                  {st.matched ? (
                    <>
                      <StatusPill status="Ödendi" />
                      <div className="muted small" style={{ marginTop: 4 }}>
                        {st.matchLabel}
                      </div>
                    </>
                  ) : st.oneri ? (
                    <StatusPill status="Bekliyor" />
                  ) : (
                    <StatusPill status="Eşleşmedi" />
                  )}
                </td>
                <td style={{ padding: 10 }}>
                  {!st.matched && st.oneri && (
                    <button
                      className="hy-btn ghost sm"
                      onClick={() => ekstreOnerisiniUygula(st)}
                    >
                      Ödendi işaretle
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {bankStatements.length > 0 && (
          <div style={{ marginTop: 16 }}>
            <button className="hy-btn ghost sm" onClick={ekstreGecmisiTemizle}>
              Ekstre Listesini Temizle
            </button>
          </div>
        )}
      </div>
    </>
  );
}