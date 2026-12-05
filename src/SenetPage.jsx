import { useState } from "react";
import { Plus, Trash2, Check, FileText } from "lucide-react";
import SenetModal from "./SenetModal";

export default function SenetPage({
  properties = [],
  people = [],
  saveNotes,
  removeById,
  promissoryNotes = [],
  setPromissoryNotes,
  uid,
  todayStr,
  fmtMoney,
  fmtDate,
}) {
  const [senetModalOpen, setSenetModalOpen] = useState(false);
  const [seciliSenet, setSeciliSenet] = useState(null);
  const [aktifGrup, setAktifGrup] = useState("tum");

  const openSenetModal = (senet = null) => {
    setSeciliSenet(senet || null);
    setSenetModalOpen(true);
  };

  const deleteSenet = (id) => {
    if (!confirm("Senet silinsin mi?")) return;
    setPromissoryNotes((prev) =>
      typeof removeById === "function"
        ? removeById(prev, id)
        : prev.filter((item) => item.id !== id)
    );
  };

  const markPaid = (id) => {
    setPromissoryNotes((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status: "Ödendi (Senet)" } : item
      )
    );
  };

  const grupListesi = [
    { label: "Tüm Senetler", value: "tum" },
    ...Array.from(
      new Map(
        promissoryNotes
          .filter((sn) => sn.propertyId)
          .map((sn) => {
            const prop = properties.find((p) => p.id === sn.propertyId);
            const katNo = prop?.blokDaire || prop?.tasinmazNo || "Bilinmeyen";
            const label = prop?.ad ? `${katNo} (${prop.ad})` : katNo;
            return [sn.propertyId, { label, value: sn.propertyId }];
          })
      ).values()
    ),
  ];

  const gorunenSenetler = (
    aktifGrup === "tum"
      ? promissoryNotes
      : promissoryNotes.filter((sn) => sn.propertyId === aktifGrup)
  ).slice().sort((a, b) => new Date(a.dueDate || 0).getTime() - new Date(b.dueDate || 0).getTime());

  const toplamMeblag = gorunenSenetler.reduce(
    (sum, n) => sum + (Number(n.amount) || 0),
    0
  );

  return (
    <div>
      <div className="hy-page-header">
        <div>
          <h1>Senet Yönetimi (SenetMatik)</h1>
          <p className="subtitle">
            SenetMatik uyumlu senet programı — borçlu/kefil bilgileri, senet listesi ve .docx yazdırma.
          </p>
        </div>
        <div className="hy-actions">
          <button
            className="hy-btn hy-btn-primary"
            onClick={() => openSenetModal(null)}
          >
            <Plus size={16} /> Yeni Senet Hazırla
          </button>
        </div>
      </div>

      <div className="hy-card" style={{ marginBottom: 16 }}>
        <div
          className="hy-grid"
          style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}
        >
          <div className="hy-card" style={{ padding: 12 }}>
            <div style={{ fontSize: 12, color: "#6B7280" }}>Gösterilen Senet</div>
            <div className="value" style={{ fontSize: 20 }}>
              {gorunenSenetler.length}
            </div>
          </div>
          <div className="hy-card" style={{ padding: 12 }}>
            <div style={{ fontSize: 12, color: "#6B7280" }}>Toplam Meblağ</div>
            <div className="value" style={{ fontSize: 20 }}>
              {fmtMoney(toplamMeblag)}
            </div>
          </div>
        </div>
      </div>

      {promissoryNotes.length === 0 && (
        <div className="hy-empty">
          Senet kaydı bulunamadı. &ldquo;Yeni Senet Hazırla&rdquo; ile başlayabilirsiniz.
        </div>
      )}

      {promissoryNotes.length > 0 && (
        <div style={{ marginBottom: 24 }}>
          <div
            style={{
              fontSize: 13,
              fontWeight: 700,
              color: "#1F2937",
              marginBottom: 12,
            }}
          >
            <span>Mülk Bazlı Senet Grupları</span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 12,
            }}
          >
            {grupListesi.map((gruplama) => {
              const deger = gruplama.value;
              const baslik = gruplama.label;
              const seciliMi = aktifGrup === deger;

              const mulkSenetleri = (
                deger === "tum"
                  ? promissoryNotes
                  : promissoryNotes.filter((sn) => sn.propertyId === deger)
              )
                .slice()
                .sort(
                  (a, b) =>
                    new Date(a.dueDate || 0).getTime() -
                    new Date(b.dueDate || 0).getTime()
                );

              return (
                <div
                  key={deger}
                  onClick={() => setAktifGrup(deger)}
                  style={{
                    background: seciliMi ? "#EFF6FF" : "#F9FAFB",
                    border: seciliMi ? "1px solid #2563EB" : "1px solid #E5E7EB",
                    borderRadius: 8,
                    padding: 12,
                    cursor: "pointer",
                  }}
                >
                  <div style={{ fontSize: 12, fontWeight: 600, color: "#111827" }}>
                    {baslik}
                  </div>
                  <div style={{ fontSize: 11, color: "#6B7280", marginTop: 4 }}>
                    {mulkSenetleri.length} senet
                  </div>

                  <div
                    style={{
                      paddingTop: 8,
                      borderTop: "1px solid #E5E7EB",
                      marginTop: 8,
                    }}
                  >
                    {mulkSenetleri.map((senet) => (
                      <div
                        key={senet.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "flex-start",
                          gap: 8,
                          padding: "4px 0",
                          fontSize: 11,
                        }}
                      >
                        <span style={{ flex: 1 }}>
                          {senet.dueDate ? fmtDate(senet.dueDate) : "—"} -{" "}
                          {fmtMoney(senet.amount || 0)}
                        </span>
                        <span style={{ whiteSpace: "nowrap" }}>
                          {senet.status === "Ödendi (Senet)" ? "Ödendi" : "Açık"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
        {gorunenSenetler.map((senet) => (
          <div
            key={senet.id}
            className="hy-card"
            style={{
              width: 340,
              padding: 16,
              border: "1px solid var(--line)",
              borderRadius: 8,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                marginBottom: 10,
              }}
            >
              <h3 style={{ margin: 0, fontSize: 15 }}>
                {senet.borcluAdi || "Borçlu"}
              </h3>
              <StatusPill status={senet.status || "Ödenmedi (Senet)"} />
            </div>

            <div
              style={{
                marginBottom: 10,
                fontSize: 12,
                color: "#6B7280",
                lineHeight: 1.6,
              }}
            >
              <div>
                <strong>Lehdar:</strong> {senet.lehderAdi || "—"}
              </div>
              <div>
                <strong>Keşide Tarihi:</strong>{" "}
                {senet.kesideTarihi ? fmtDate(senet.kesideTarihi) : "—"}
              </div>
              <div>
                <strong>Keşide Yeri:</strong> {senet.kesideYeri || "—"}
              </div>
              <div>
                <strong>Yetkili Yer:</strong> {senet.yetkiliYer || "—"}
              </div>
              <div>
                <strong>Vade:</strong> {senet.dueDate ? fmtDate(senet.dueDate) : "—"}
              </div>
              <div>
                <strong>Meblağ:</strong> {fmtMoney(senet.amount || 0)}
              </div>
              <div>
                <strong>Para Birimi:</strong> {senet.paraBirimi || "Türk Lirası"}
              </div>
            </div>

            <div
              style={{
                borderTop: "1px solid var(--line)",
                paddingTop: 10,
                marginTop: 10,
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6 }}>
                {senet.borcluTc
                  ? `Borçlu T.C.: ${senet.borcluTc}`
                  : `Borçlu Adres: ${senet.borcluAdres || "—"}`}
              </div>
              {senet.kefilAdi && (
                <div style={{ fontSize: 12, marginTop: 4, color: "#6B7280" }}>
                  Kefil: {senet.kefilAdi} ({senet.kefilTc || "—"})
                </div>
              )}
            </div>

            <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
              <button
                className="hy-btn hy-btn-primary hy-btn-sm"
                onClick={() => openSenetModal(senet)}
              >
                <FileText size={14} /> Düzenle / DOCX
              </button>
              <button
                className="hy-btn hy-btn-ghost hy-btn-sm"
                onClick={() => markPaid(senet.id)}
              >
                <Check size={14} /> Ödendi İşaretle
              </button>
              <button
                className="hy-btn hy-btn-danger hy-btn-sm"
                onClick={() => deleteSenet(senet.id)}
              >
                <Trash2 size={14} /> Sil
              </button>
            </div>
          </div>
        ))}
      </div>

      {senetModalOpen && (
        <SenetModal
          kiracı={{
            name: seciliSenet?.borcluAdi || "",
            tc: seciliSenet?.borcluTc || "",
            address: seciliSenet?.borcluAdres || "",
          }}
          mevcutSenet={seciliSenet}
          onClose={() => setSenetModalOpen(false)}
          onYazdır={() => setSenetModalOpen(false)}
          properties={properties}
          people={people}
          saveNotes={saveNotes}
          removeById={removeById}
          setPromissoryNotes={setPromissoryNotes}
          uid={uid}
          todayStr={todayStr}
          fmtMoney={fmtMoney}
          fmtDate={fmtDate}
        />
      )}
    </div>
  );
}

function StatusPill({ status }) {
  const map = {
    Ödendi: "good",
    Aktif: "good",
    "Ödendi (Senet)": "good",
    Gecikti: "bad",
    Bekliyor: "neutral",
    "Ödenmedi (Senet)": "neutral",
    Eksik: "bad",
    Tamamlanmadı: "warn",
  };
  const cls =
    {
      good: "hy-pill-good",
      warn: "hy-pill-warn",
      bad: "hy-pill-bad",
      neutral: "hy-pill-neutral",
    }[map[status] || "neutral"];

  return <span className={"hy-pill " + cls}>{status}</span>;
}