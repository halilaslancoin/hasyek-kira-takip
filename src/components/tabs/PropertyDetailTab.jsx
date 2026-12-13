import React from "react";
import { ArrowLeft, Check, FileCheck, FileText, Pencil, Plus, Trash2, Upload } from "lucide-react";

export default function PropertyDetailTab({
  selectedPropertyId,
  setSelectedPropertyId,
  properties,
  people,
  payments,
  promissoryNotes,
  documents,
  paymentStatus,
  fmtMoney,
  fmtDate,
  todayStr,
  uid,
  openWizard,
  deletePropertyCompletely,
  initials,
  propertyDetailTab,
  setPropertyDetailTab,
  setAddPaymentModalOpen,
  StatusPill,
  taksitiOdendiIsaretle,
  saveNotes,
  setDocModalOpen,
  saveDocuments,
  Modal,
  Field,
  docModalOpen,
  docForm,
  setDocForm,
  addPaymentModalOpen,
  paymentForm,
  setPaymentForm,
}) {
const p = properties.find((x) => x.id === selectedPropertyId);
if (!p) return null;

const activeContract = activeContractOf(p.id);
const tenant = activeContract
  ? people.find((t) => t.id === activeContract.tenantId)
  : null;
const propPayments = activeContract
  ? payments.filter((pt) => pt.contractId === activeContract.id)
  : [];
const propNotes = promissoryNotes.filter(
  (n) => tenant && n.tenantId === tenant.id
);
const propDocs = documents.filter((d) => d.propertyId === p.id);

const totalDebt = propPayments
  .filter((pt) => paymentStatus(pt) === "Gecikti")
  .reduce((s, x) => s + Number(x.amount), 0);
const overdueCount = propPayments.filter(
  (pt) => paymentStatus(pt) === "Gecikti"
).length;

return (
  <>
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 16,
        position: "relative"
      }}
    >
      <button
        className="hy-back-link"
        onClick={() => setSelectedPropertyId(null)}
      >
        <ArrowLeft size={15} /> Mülklerime Dön
      </button>

      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <button
          className="hy-btn ghost sm"
          style={{
            padding: "6px 10px",
            borderRadius: 8,
            background: "#fff",
            border: "1px solid var(--border)"
          }}
          onClick={() => setPropMenuOpen(!propMenuOpen)}
        >
          <MoreHorizontal size={18} />
        </button>

        {propMenuOpen && (
          <div
            style={{
              position: "absolute",
              right: 0,
              top: 40,
              background: "#fff",
              border: "1px solid var(--border)",
              borderRadius: 12,
              boxShadow: "0 10px 25px rgba(0,0,0,0.1)",
              zIndex: 50,
              width: 160,
              padding: 6
            }}
          >
            <button
              style={{
                width: "100%",
                textAlign: "left",
                background: "none",
                border: "none",
                padding: "8px 12px",
                fontSize: "13px",
                cursor: "pointer",
                borderRadius: 6
              }}
              onClick={() => {
                setPropMenuOpen(false);
                alert("Talep iletildi.");
              }}
            >
              Talep ilet
            </button>
            <button
              style={{
                width: "100%",
                textAlign: "left",
                background: "none",
                border: "none",
                padding: "8px 12px",
                fontSize: "13px",
                cursor: "pointer",
                borderRadius: 6
              }}
              onClick={() => {
                setPropMenuOpen(false);
                openWizard(p);
              }}
            >
              Mülküyü düzenle
            </button>
            <button
              style={{
                width: "100%",
                textAlign: "left",
                background: "none",
                border: "none",
                padding: "8px 12px",
                fontSize: "13px",
                cursor: "pointer",
                borderRadius: 6,
                color: "#C62828",
                fontWeight: "600"
              }}
              onClick={() => {
                setPropMenuOpen(false);
                setDeleteConfirmOpen(true);
              }}
            >
              Mülkü sil
            </button>
          </div>
        )}
      </div>
    </div>

    {deleteConfirmOpen && (
      <div
        className="hy-modal-backdrop"
        onClick={() => setDeleteConfirmOpen(false)}
      >
        <div
          className="hy-modal"
          onClick={(e) => e.stopPropagation()}
          style={{ maxWidth: 420, padding: 24, textAlign: "center" }}
        >
          <h3 style={{ margin: "0 0 10px", fontSize: "18px" }}>
            Mülkü silmek istediğinizden emin misiniz?
          </h3>
          <p
            className="muted"
            style={{ fontSize: "13.5px", marginBottom: 24 }}
          >
            Bu işlem geri alınamaz. Mülke ait tüm veriler kalıcı olarak
            silinecek.
          </p>
          <div
            style={{
              display: "flex",
              gap: 10,
              justifyContent: "center"
            }}
          >
            <button
              className="hy-btn ghost"
              onClick={() => setDeleteConfirmOpen(false)}
            >
              Vazgeç
            </button>
            <button
              className="hy-btn primary"
              style={{ background: "#C62828", borderColor: "#C62828" }}
              onClick={() => {
                deletePropertyCompletely(p.id);
                setDeleteConfirmOpen(false);
              }}
            >
              Sil
            </button>
          </div>
        </div>
      </div>
    )}

    <div
      style={{
        background: "#fff",
        border: "1px solid var(--border)",
        borderRadius: 16,
        padding: 20,
        marginBottom: 20,
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
        gap: 16,
        alignItems: "center"
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: "50%",
            background: "#E5E7EB",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: "700",
            fontSize: "16px",
            color: "#374151"
          }}
        >
          {initials(tenant ? tenant.name : "Yok")}
        </div>
        <div>
          <h4 style={{ margin: "0 0 2px", fontSize: "15px" }}>
            {tenant ? tenant.name : "Kiracı Yok"}
          </h4>
          <span className="muted small">
            {tenant ? "Aktif kiracı" : "Boş Mülk"}
          </span>
        </div>
      </div>

      <div
        style={{
          background: "#F9FAFB",
          padding: 12,
          borderRadius: 12,
          border: "1px solid var(--border)"
        }}
      >
        <div style={{ fontSize: "18px", fontWeight: "700" }}>
          {activeContract ? fmtMoney(activeContract.rentAmount) : "—"}
        </div>
        <div
          style={{
            fontSize: "11.5px",
            color: "var(--success)",
            display: "flex",
            alignItems: "center",
            gap: 4,
            marginTop: 2
          }}
        >
          Ödendi <Check size={12} />
        </div>
      </div>

      <div
        style={{
          background: "#F9FAFB",
          padding: 12,
          borderRadius: 12,
          border: "1px solid var(--border)"
        }}
      >
        <div style={{ fontSize: "13px", fontWeight: "600" }}>
          {activeContract ? fmtDate(activeContract.startDate) : "—"}
        </div>
        <div className="muted small">Başlangıç</div>
        <div style={{ fontSize: "13px", fontWeight: "600", marginTop: 6 }}>
          {activeContract ? fmtDate(activeContract.endDate) : "—"}
        </div>
        <div className="muted small">Yenileme / bitiş</div>
      </div>

      <div
        style={{
          background: "#F9FAFB",
          padding: 12,
          borderRadius: 12,
          border: "1px solid var(--border)"
        }}
      >
        <div style={{ fontSize: "18px", fontWeight: "700" }}>
          {overdueCount} Dönem
        </div>
        <div className="muted small" style={{ marginTop: 6 }}>
          Geciken kira sayısı
        </div>
      </div>

      <div
        style={{
          background: "#F9FAFB",
          padding: 12,
          borderRadius: 12,
          border: "1px solid var(--border)"
        }}
      >
        <div
          style={{
            fontSize: "18px",
            fontWeight: "700",
            color: totalDebt > 0 ? "#C62828" : "inherit"
          }}
        >
          {fmtMoney(totalDebt)}
        </div>
        <div className="muted small" style={{ marginTop: 6 }}>
          Kiracı borcu
        </div>
      </div>
    </div>

    <div
      className="hy-tabs2"
      style={{
        background: "#fff",
        padding: "0 10px",
        borderRadius: 12,
        border: "1px solid var(--border)",
        marginBottom: 20
      }}
    >
      {[
        ["odeme_akisi", "Ödeme akışı"],
        ["detaylar", "Mülk detayları"],
        ["sozlesme", "Kira sözleşmesi bilgileri"],
        ["senetler", "Senetler Takibi"],
        ["belgeler", "Belgeler"]
      ].map(([k, l]) => (
        <button
          key={k}
          className={
            "hy-tab2" + (propertyDetailTab === k ? " active" : "")
          }
          onClick={() => setPropertyDetailTab(k)}
        >
          {l}
        </button>
      ))}
    </div>

    {propertyDetailTab === "odeme_akisi" && (
      <div className="hy-panel" style={{ padding: 24 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 16
          }}
        >
          <h3 style={{ margin: 0, fontSize: "18px" }}>Kira ödeme akışı</h3>
          <button
            className="hy-btn primary sm"
            onClick={() => setAddPaymentModalOpen(true)}
          >
            <Plus size={14} /> Geçmiş ödeme ekle +
          </button>
        </div>

        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            textAlign: "left",
            fontSize: "13.5px"
          }}
        >
          <thead>
            <tr
              style={{
                color: "var(--text-soft)",
                borderBottom: "1px solid var(--border)"
              }}
            >
              <th style={{ padding: "10px 12px" }}>Durum</th>
              <th style={{ padding: "10px 12px" }}>Kira dönemi</th>
              <th style={{ padding: "10px 12px" }}>Ödeme tarihi</th>
              <th style={{ padding: "10px 12px" }}>Kiracı</th>
              <th style={{ padding: "10px 12px" }}>Tutar</th>
              <th style={{ padding: "10px 12px", textAlign: "right" }}>
                Ödenen
              </th>
              <th style={{ padding: "10px 12px" }}></th>
            </tr>
          </thead>
          <tbody>
            {propPayments.length === 0 ? (
              <tr>
                <td
                  colSpan="7"
                  style={{
                    padding: "20px",
                    textAlign: "center",
                    color: "var(--text-soft)"
                  }}
                >
                  Bu mülke ait ödeme akışı kaydı bulunamadı.
                </td>
              </tr>
            ) : (
              propPayments.map((pt) => (
                <tr
                  key={pt.id}
                  style={{ borderBottom: "1px solid #F3F4F6" }}
                >
                  <td style={{ padding: "12px" }}>
                    <StatusPill status={paymentStatus(pt)} />
                  </td>
                  <td style={{ padding: "12px" }}>{fmtDate(pt.dueDate)}</td>
                  <td style={{ padding: "12px" }}>
                    {fmtDate(pt.paidDate)}
                  </td>
                  <td style={{ padding: "12px" }}>
                    {tenant ? tenant.name : "—"}
                  </td>
                  <td style={{ padding: "12px" }}>{fmtMoney(pt.amount)}</td>
                  <td
                    style={{
                      padding: "12px",
                      textAlign: "right",
                      fontWeight: "600"
                    }}
                  >
                    {fmtMoney(pt.paidAmount || 0)}
                  </td>
                  <td style={{ padding: "12px", textAlign: "right" }}>
                    {paymentStatus(pt) !== "Ödendi" && (
                      <button
                        className="hy-btn ghost sm"
                        onClick={() => taksitiOdendiIsaretle(pt.id)}
                      >
                        <Check size={12} /> Ödendi
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    )}

    {propertyDetailTab === "detaylar" && (
      <div className="hy-panel" style={{ padding: 24 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 16
          }}
        >
          <h3 style={{ margin: 0, fontSize: "18px" }}>
            Mülk Detayları & Bilgileri
          </h3>
          <button
            className="hy-btn primary sm"
            onClick={() => openWizard(p)}
          >
            <Pencil size={14} /> Mülkü Düzenle
          </button>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 16,
            marginBottom: 24,
            fontSize: "13.5px"
          }}
        >
          <div
            style={{
              background: "#F9FAFB",
              padding: 16,
              borderRadius: 12,
              border: "1px solid var(--border)",
              display: "flex",
              flexDirection: "column",
              gap: 8
            }}
          >
            <div>
              <strong>Taşınmaz No:</strong> {p.tasinmazNo || "—"}
            </div>
            <div>
              <strong>Mülk Adı:</strong> {p.ad || "—"}
            </div>
            <div>
              <strong>Mülk Tipi / Türü:</strong> {p.mülkTipi || "Konut"} /{" "}
              {p.konutTürü || "Daire"}
            </div>
            <div>
              <strong>Adres:</strong>{" "}
              {[p.sokak, p.mahalle, p.ilce, p.il]
                .filter(Boolean)
                .join(", ") || "—"}
            </div>
            <div>
              <strong>Bina / Kat / Daire:</strong> No: {p.binaNo || "—"},
              Kat: {p.kat || "—"}, Daire: {p.daireNo || "—"}
            </div>
          </div>

          <div
            style={{
              background: "#F9FAFB",
              padding: 16,
              borderRadius: 12,
              border: "1px solid var(--border)",
              display: "flex",
              flexDirection: "column",
              gap: 8
            }}
          >
            <div>
              <strong>Brüt / Net m²:</strong>{" "}
              {p.brutM2 ? p.brutM2 + " m²" : "—"} /{" "}
              {p.netM2 ? p.netM2 + " m²" : "—"}
            </div>
            <div>
              <strong>Oda / Banyo:</strong> {p.odaSayisi || "2+1"} /{" "}
              {p.banyoSayisi || "1"}
            </div>
            <div>
              <strong>Bina Yaşı & Katı:</strong> {p.binaYasi || "0-5"} yaş,{" "}
              {p.binaKatSayisi || "3-5"} katlı bina
            </div>
            <div>
              <strong>Isınma:</strong> {p.isinmaSistemi || "Doğalgaz"}
            </div>
            <div>
              <strong>Satış Fiyatı / Aidat:</strong>{" "}
              {p.satisFiyati ? fmtMoney(p.satisFiyati) : "—"} /{" "}
              {p.aidat ? fmtMoney(p.aidat) : "—"}
            </div>
          </div>
        </div>

        <h4 style={{ margin: "0 0 12px", fontSize: "15px" }}>
          Mülk Fotoğrafları
        </h4>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))",
            gap: 12
          }}
        >
          {(p.photos || []).filter(Boolean).length === 0 ? (
            <p className="muted small" style={{ gridColumn: "span 3" }}>
              Bu mülke ait fotoğraf eklenmemiş.
            </p>
          ) : (
            (p.photos || [])
              .filter(Boolean)
              .map((url, idx) => (
                <div
                  key={idx}
                  style={{
                    height: 110,
                    borderRadius: 8,
                    overflow: "hidden",
                    border: "1px solid var(--border)",
                    background: "#f1f1f1"
                  }}
                >
                  <img
                    src={url}
                    alt={`Mülk Foto ${idx + 1}`}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover"
                    }}
                  />
                </div>
              ))
          )}
        </div>
      </div>
    )}

    {propertyDetailTab === "sozlesme" && (
      <div className="hy-panel" style={{ padding: 24 }}>
        <h3 style={{ margin: "0 0 16px", fontSize: "18px" }}>
          Kira Sözleşmesi Bilgileri & İlk Sayfa Önizlemesi
        </h3>
        {activeContract ? (
          <div
            style={{ display: "flex", flexDirection: "column", gap: 20 }}
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 16,
                fontSize: "13.5px",
                background: "#F9FAFB",
                padding: 16,
                borderRadius: 12,
                border: "1px solid var(--border)"
              }}
            >
              <div>
                <strong>Kiracı:</strong> {tenant ? tenant.name : "—"}
              </div>
              <div>
                <strong>Aylık Kira:</strong>{" "}
                {fmtMoney(activeContract.rentAmount)}
              </div>
              <div>
                <strong>Başlangıç Tarihi:</strong>{" "}
                {fmtDate(activeContract.startDate)}
              </div>
              <div>
                <strong>Bitiş Tarihi:</strong>{" "}
                {fmtDate(activeContract.endDate)}
              </div>
            </div>

            <div>
              <h4 style={{ margin: "0 0 10px", fontSize: "15px" }}>
                Sözleşme İlk Sayfa / Belge Önizlemesi
              </h4>
              {p.photos && p.photos[0] ? (
                <div
                  style={{
                    maxWidth: 500,
                    height: 350,
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                    overflow: "hidden",
                    background: "#fff"
                  }}
                >
                  <img
                    src={p.photos[0]}
                    alt="Sözleşme İlk Sayfa"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "contain"
                    }}
                  />
                </div>
              ) : (
                <div
                  style={{
                    padding: 30,
                    background: "#f8f9fa",
                    borderRadius: 8,
                    textAlign: "center",
                    color: "var(--text-soft)"
                  }}
                >
                  Sözleşme ilk sayfasına ait görsel bulunmuyor. Kontrat
                  yükleme ekranından görsel ekleyebilirsiniz.
                </div>
              )}
            </div>
          </div>
        ) : (
          <p className="muted">
            Bu mülke ait aktif kira sözleşmesi bulunmuyor.
          </p>
        )}
      </div>
    )}

    {propertyDetailTab === "senetler" && (
      <div className="hy-panel" style={{ padding: 24 }}>
        <h3>Mülke Ait Senetler Takibi</h3>
        <p className="muted small" style={{ marginBottom: 16 }}>
          Bu mülkte oturan kiracıya ait senetlerin listesi.
        </p>
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            fontSize: "13px"
          }}
        >
          <thead>
            <tr
              style={{
                background: "#f8f9fa",
                textAlign: "left",
                color: "var(--text-soft)"
              }}
            >
              <th style={{ padding: 10 }}>Senet No</th>
              <th style={{ padding: 10 }}>Vade Tarihi</th>
              <th style={{ padding: 10 }}>Tutar</th>
              <th style={{ padding: 10 }}>Ödeme Durumu</th>
            </tr>
          </thead>
          <tbody>
            {propNotes.length === 0 ? (
              <tr>
                <td
                  colSpan="4"
                  style={{
                    padding: 20,
                    textAlign: "center",
                    color: "var(--text-soft)"
                  }}
                >
                  Bu mülke ve kiracıya ait senet kaydı bulunmuyor.
                </td>
              </tr>
            ) : (
              propNotes.map((n) => (
                <tr key={n.id} style={{ borderBottom: "1px solid #eee" }}>
                  <td style={{ padding: 10, fontWeight: "600" }}>
                    {n.senetNo}
                  </td>
                  <td style={{ padding: 10 }}>{fmtDate(n.dueDate)}</td>
                  <td style={{ padding: 10, fontWeight: "600" }}>
                    {fmtMoney(n.amount)}
                  </td>
                  <td style={{ padding: 10 }}>
                    <select
                      value={n.status || "Ödenmedi (Senet)"}
                      onChange={(e) => {
                        const newStatus = e.target.value;
                        const updated = promissoryNotes.map((item) =>
                          item.id === n.id
                            ? { ...item, status: newStatus }
                            : item
                        );
                        saveNotes(updated);
                      }}
                      style={{
                        padding: "4px 8px",
                        fontSize: "12px",
                        borderRadius: 6,
                        fontWeight: "600"
                      }}
                    >
                      <option value="Ödendi (Senet)">Ödendi</option>
                      <option value="Ödenmedi (Senet)">Ödenmedi</option>
                      <option value="Eksik">Eksik</option>
                    </select>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    )}

    {propertyDetailTab === "belgeler" && (
      <div className="hy-panel" style={{ padding: 24 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 16
          }}
        >
          <div>
            <h3 style={{ margin: "0 0 4px", fontSize: "18px" }}>
              Kiracı Belgeleri & Tahliye Taahhütnamesi
            </h3>
            <p className="muted small" style={{ margin: 0 }}>
              Kiracıya imzalatılan tahliye taahhütnamesi, protokol veya
              diğer evrakları yükleyin ve görüntüleyin.
            </p>
          </div>
          <button
            className="hy-btn primary"
            onClick={() => setDocModalOpen(true)}
          >
            <Upload size={15} /> Yeni Belge Ekle +
          </button>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
            gap: 16,
            marginTop: 16
          }}
        >
          {propDocs.length === 0 ? (
            <p className="muted" style={{ gridColumn: "span 2" }}>
              Henüz yüklenmiş belge bulunmuyor. Sağ üstteki butondan belge
              ekleyebilirsiniz.
            </p>
          ) : (
            propDocs.map((doc) => (
              <div
                key={doc.id}
                style={{
                  background: "#F9FAFB",
                  border: "1px solid var(--border)",
                  borderRadius: 12,
                  padding: 16,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: 10
                }}
              >
                <div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      marginBottom: 6
                    }}
                  >
                    <FileCheck size={18} color="#E53935" />
                    <strong style={{ fontSize: "14px" }}>
                      {doc.title}
                    </strong>
                  </div>
                  <span className="muted small">Tür: {doc.type}</span>
                </div>

                {doc.url && (
                  <div
                    style={{
                      height: 120,
                      background: "#fff",
                      borderRadius: 8,
                      overflow: "hidden",
                      border: "1px solid var(--border)"
                    }}
                  >
                    <img
                      src={doc.url}
                      alt={doc.title}
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover"
                      }}
                    />
                  </div>
                )}

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginTop: 6
                  }}
                >
                  <span className="muted small">
                    {fmtDate(doc.date || todayStr())}
                  </span>
                  <button
                    className="hy-btn danger sm"
                    onClick={() => {
                      const filtered = documents.filter(
                        (d) => d.id !== doc.id
                      );
                      saveDocuments(filtered);
                    }}
                  >
                    Sil
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    )}

    {docModalOpen && (
      <Modal
        title="Kiracı Belgesi / Tahliye Taahhütnamesi Ekle"
        onClose={() => setDocModalOpen(false)}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <Field label="Belge Başlığı *">
            <input
              placeholder="Örn: 2026 Tahliye Taahhütnamesi"
              value={docForm.title}
              onChange={(e) =>
                setDocForm({ ...docForm, title: e.target.value })
              }
            />
          </Field>

          <Field label="Belge Türü *">
            <select
              value={docForm.type}
              onChange={(e) =>
                setDocForm({ ...docForm, type: e.target.value })
              }
            >
              <option>Tahliye Taahhütnamesi</option>
              <option>Kira Sözleşmesi Ek Protokolü</option>
              <option>Demirbaş Listesi</option>
              <option>Kimlik Fotokopisi</option>
              <option>Diğer Evrak</option>
            </select>
          </Field>

          <Field label="Belge Dosyası / Görseli (Dosya seç)">
            <input
              type="file"
              accept="image/*,.pdf"
              onChange={(e) => {
                const file = e.target.files[0];
                if (file) {
                  const url = URL.createObjectURL(file);
                  setDocForm({ ...docForm, url });
                }
              }}
            />
          </Field>

          {docForm.url && (
            <div
              style={{
                height: 140,
                background: "#f1f1f1",
                borderRadius: 8,
                overflow: "hidden"
              }}
            >
              <img
                src={docForm.url}
                alt="Önizleme"
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "contain"
                }}
              />
            </div>
          )}
        </div>

        <div
          className="hy-modal-footer"
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: 20
          }}
        >
          <button
            className="hy-btn ghost"
            onClick={() => setDocModalOpen(false)}
          >
            İptal
          </button>
          <button
            className="hy-btn primary"
            onClick={() => {
              if (!docForm.title) {
                alert("Lütfen belge başlığı giriniz!");
                return;
              }
              const newDoc = {
                id: uid(),
                propertyId: p.id,
                title: docForm.title,
                type: docForm.type,
                url: docForm.url || "",
                date: todayStr()
              };
              saveDocuments([...documents, newDoc]);
              setDocModalOpen(false);
              setDocForm({
                title: "",
                type: "Tahliye Taahhütnamesi",
                url: ""
              });
              alert("Belge başarıyla eklendi!");
            }}
          >
            Belgeyi Kaydet
          </button>
        </div>
      </Modal>
    )}

    {addPaymentModalOpen && (
      <Modal
        title="Geçmiş Ödeme Ekle"
        onClose={() => setAddPaymentModalOpen(false)}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <input
              type="checkbox"
              id="kdvCheck"
              checked={paymentForm.kdvLi}
              onChange={(e) =>
                setPaymentForm({ ...paymentForm, kdvLi: e.target.checked })
              }
            />
            <label
              htmlFor="kdvCheck"
              style={{
                fontSize: "13.5px",
                fontWeight: "600",
                cursor: "pointer"
              }}
            >
              KDV'li Kiralama
            </label>
          </div>

          {paymentForm.kdvLi && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 12,
                background: "#F9FAFB",
                padding: 12,
                borderRadius: 10,
                border: "1px solid var(--border)"
              }}
            >
              <Field label="KDV Durumu*">
                <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
                  <label
                    style={{
                      fontSize: "12px",
                      display: "flex",
                      alignItems: "center",
                      gap: 4
                    }}
                  >
                    <input type="radio" name="kdv" defaultChecked /> KDV
                    Dahil
                  </label>
                  <label
                    style={{
                      fontSize: "12px",
                      display: "flex",
                      alignItems: "center",
                      gap: 4
                    }}
                  >
                    <input type="radio" name="kdv" /> KDV Hariç
                  </label>
                </div>
              </Field>
              <Field label="KDV Oranı (%)*">
                <input
                  type="number"
                  value={paymentForm.kdvOrani}
                  onChange={(e) =>
                    setPaymentForm({
                      ...paymentForm,
                      kdvOrani: e.target.value
                    })
                  }
                />
              </Field>
            </div>
          )}

          <Field label="Aylık Kira Bedeli*">
            <input
              type="number"
              value={paymentForm.tutar}
              onChange={(e) =>
                setPaymentForm({
                  ...paymentForm,
                  tutar: e.target.value,
                  odenenTutar:
                    paymentForm.durum === "Ödendi"
                      ? e.target.value
                      : paymentForm.odenenTutar
                })
              }
            />
          </Field>

          <div className="hy-form-grid">
            <Field label="Dönem Ay*">
              <select
                value={paymentForm.donemAy}
                onChange={(e) =>
                  setPaymentForm({
                    ...paymentForm,
                    donemAy: e.target.value
                  })
                }
              >
                {[
                  "Ocak",
                  "Şubat",
                  "Mart",
                  "Nisan",
                  "Mayıs",
                  "Haziran",
                  "Temmuz",
                  "Ağustos",
                  "Eylül",
                  "Ekim",
                  "Kasım",
                  "Aralık"
                ].map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </Field>
            <Field label="Dönem Yıl*">
              <select
                value={paymentForm.donemYil}
                onChange={(e) =>
                  setPaymentForm({
                    ...paymentForm,
                    donemYil: e.target.value
                  })
                }
              >
                {["2025", "2026", "2027"].map((y) => (
                  <option key={y}>{y}</option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="Ödeme Durumu*">
            <select
              value={paymentForm.durum}
              onChange={(e) => {
                const st = e.target.value;
                setPaymentForm({
                  ...paymentForm,
                  durum: st,
                  odenenTutar: st === "Ödendi" ? paymentForm.tutar : "0"
                });
              }}
            >
              <option value="Ödendi">Ödendi</option>
              <option value="Ödenmedi">Ödenmedi</option>
            </select>
          </Field>

          {paymentForm.durum === "Ödendi" && (
            <Field label="Ödenen Tutar (₺)*">
              <input
                type="number"
                value={paymentForm.odenenTutar}
                onChange={(e) =>
                  setPaymentForm({
                    ...paymentForm,
                    odenenTutar: e.target.value
                  })
                }
                placeholder="30000"
              />
            </Field>
          )}
        </div>

        <div
          className="hy-modal-footer"
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: 20
          }}
        >
          <button
            className="hy-btn ghost"
            onClick={() => setAddPaymentModalOpen(false)}
          >
            ‹ İptal
          </button>
          <button
            className="hy-btn primary"
            onClick={() => {
              if (!activeContract) {
                alert("Aktif sözleşme bulunamadı!");
                return;
              }
              const monthNames = [
                "Ocak",
                "Şubat",
                "Mart",
                "Nisan",
                "Mayıs",
                "Haziran",
                "Temmuz",
                "Ağustos",
                "Eylül",
                "Ekim",
                "Kasım",
                "Aralık"
              ];
              const mIdx = monthNames.indexOf(paymentForm.donemAy);
              const yearNum = Number(paymentForm.donemYil);

              const targetDate = new Date(
                yearNum,
                mIdx >= 0 ? mIdx : 0,
                1,
                12,
                0,
                0
              );
              const targetDateStr = targetDate.toISOString().slice(0, 10);

              const isPaid = paymentForm.durum === "Ödendi";
              const paidVal = isPaid
                ? Number(paymentForm.odenenTutar) ||
                  Number(paymentForm.tutar)
                : 0;

              const newP = {
                id: uid(),
                contractId: activeContract.id,
                amount: paymentForm.tutar,
                dueDate: targetDateStr,
                paidAmount: paidVal,
                paidDate: isPaid ? targetDateStr : null
              };
              persist(
                STORAGE_KEYS.payments,
                [...payments, newP],
                setPayments
              );
              setAddPaymentModalOpen(false);
              alert("Ödeme başarıyla ilgili döneme kaydedildi!");
            }}
          >
            Ekle ›
          </button>
        </div>
      </Modal>
    )}
  </>
);
}
