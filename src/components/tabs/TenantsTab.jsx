import React from "react";
import { ArrowLeft, ArrowRight, Check, FileText, Pencil, Send, Trash2, Users } from "lucide-react";

export default function TenantsTab({
  selectedTenantId,
  setSelectedTenantId,
  people,
  contracts,
  properties,
  payments,
  promissoryNotes,
  paymentStatus,
  daysUntil,
  fmtMoney,
  fmtDate,
  setTenantEditDraft,
  setTenantEditModalOpen,

  setSenetModalOpen,
  deleteTenantCompletely,
  deleteContractCascade,
  setSelectedPropertyId,
  setTab,
  tenantDetailTab,
  setTenantDetailTab,
  StatusPill,
  saveNotes,
  Field,
  tenantEmailDraft,
  setTenantEmailDraft,
  publishTenantAccess,
  unpublishTenantAccess,
  bildirimAyarlari,
  tenantBildirimDraft,
  tenantBildirimGuncelle,
  UcDurum,
  bildirimOzeti,
  savePerson,
  setTenantBildirimDraft,
  setTopluDraft,
  BOS_TOPLU,
  setTopluModal,
  tenantSubTab,
  setTenantSubTab,
  initials
}) {
if (selectedTenantId) {
  const tenant = people.find((t) => t.id === selectedTenantId);
  if (!tenant) return null;
  const tenantContracts = contracts.filter(
    (c) => c.tenantId === tenant.id
  );
  const prop = tenantContracts[0]
    ? properties.find((pr) => pr.id === tenantContracts[0].propertyId)
    : null;
  const tenantPayments = payments.filter((pt) =>
    tenantContracts.some((c) => c.id === pt.contractId)
  );
  const totalDebt = tenantPayments
    .filter((pt) => paymentStatus(pt) === "Gecikti")
    .reduce((s, x) => s + Number(x.amount), 0);
  const rentAmount = tenantContracts[0]
    ? tenantContracts[0].rentAmount
    : 0;
  const remDays =
    tenantContracts[0] && tenantContracts[0].endDate
      ? daysUntil(tenantContracts[0].endDate)
      : null;
  const remMonths = remDays !== null ? Math.round(remDays / 30) : 11;

  return (
    <>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 16
        }}
      >
        <button
          className="hy-back-link"
          onClick={() => setSelectedTenantId(null)}
        >
          <ArrowLeft size={15} /> Kiracılara Dön
        </button>
        <div style={{ display: "flex", gap: 10 }}>
          <button
            className="hy-btn ghost sm"
            onClick={() => {
              setTenantEditDraft(tenant);
              setTenantEditModalOpen(true);
            }}
          >
            <Pencil size={14} /> Düzenle
          </button>
          <button
            className="hy-btn primary sm"
            onClick={() => {
(tenant);
              setSenetModalOpen(true);
            }}
          >
            <FileText size={14} /> Senet Hazırla (.docx)
          </button>
          <button
            className="hy-btn danger sm"
            onClick={() => {
              if (
                confirm("Bu kiracıyı silmek istediğinizden emin misiniz?")
              ) {
                deleteTenantCompletely(tenant.id);
              }
            }}
          >
            <Trash2 size={14} /> Sil
          </button>
          {tenantContracts.map((c) => (
            <button
              key={c.id}
              className="hy-btn danger sm"
              onClick={() => {
                if (
                  confirm(
                    `${c.startDate || ""} tarihli sözleşme, taksit ve senetleriyle birlikte silinsin mi? Bu işlem geri alınamaz.`
                  )
                ) {
                  deleteContractCascade(c.id);
                }
              }}
            >
              <Trash2 size={14} /> Sözleşmeyi Sil
              {tenantContracts.length > 1 ? ` (${c.startDate || ""})` : ""}
            </button>
          ))}
          {prop && (
            <button
              className="hy-btn ghost sm"
              onClick={() => {
                setSelectedPropertyId(prop.id);
                setTab("mulkler");
              }}
            >
              Mülke Git <ArrowRight size={14} />
            </button>
          )}
        </div>
      </div>

      <div className="hy-topbar" style={{ marginBottom: 16 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <h1 className="hy-page-title" style={{ margin: 0 }}>
              {tenant.name}
            </h1>
            <span
              className="hy-pill-badge good"
              style={{ padding: "4px 10px", fontSize: "12px" }}
            >
              Aktif Kiracı
            </span>
          </div>
          <p className="hy-page-sub" style={{ marginTop: 4 }}>
            {prop
              ? `${prop.tasinmazNo} · ${[prop.ilce, prop.il]
                  .filter(Boolean)
                  .join(", ")}`
              : "Mülk atanmamış"}
          </p>
        </div>
      </div>

      <div
        style={{
          background: "#fff",
          border: "1px solid var(--border)",
          borderRadius: 16,
          padding: 20,
          marginBottom: 20,
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: 16
        }}
      >
        <div
          style={{
            background: "#F9FAFB",
            padding: 14,
            borderRadius: 12,
            border: "1px solid var(--border)"
          }}
        >
          <span className="muted small">Toplam Borç</span>
          <div
            style={{
              fontSize: "20px",
              fontWeight: "700",
              marginTop: 4,
              color: totalDebt > 0 ? "#C62828" : "inherit"
            }}
          >
            {fmtMoney(totalDebt)}
          </div>
        </div>
        <div
          style={{
            background: "#F9FAFB",
            padding: 14,
            borderRadius: 12,
            border: "1px solid var(--border)"
          }}
        >
          <span className="muted small">Güncel Kira Bedeli</span>
          <div style={{ fontSize: "20px", fontWeight: "700", marginTop: 4 }}>
            {fmtMoney(rentAmount)}
          </div>
        </div>
        <div
          style={{
            background: "#F9FAFB",
            padding: 14,
            borderRadius: 14,
            border: "1px solid var(--border)"
          }}
        >
          <span className="muted small">Sözleşme Bitişine Kalan Süre</span>
          <div style={{ fontSize: "20px", fontWeight: "700", marginTop: 4 }}>
            {remMonths > 0
              ? `${remMonths} ay`
              : `${Math.max(0, remDays)} gün`}
          </div>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          gap: 20,
          borderBottom: "1px solid var(--border)",
          marginBottom: 20,
          paddingBottom: 2
        }}
      >
        {[
          ["borclar", "Borçlar"],
          ["senetler", "Senetler"],
          ["bilgiler", "Kiracı Bilgileri"]
        ].map(([k, l]) => (
          <button
            key={k}
            onClick={() => setTenantDetailTab(k)}
            style={{
              background: "none",
              border: "none",
              padding: "8px 4px",
              fontSize: "14px",
              fontWeight: tenantDetailTab === k ? "700" : "500",
              color:
                tenantDetailTab === k
                  ? "var(--text)"
                  : "var(--text-soft)",
              borderBottom:
                tenantDetailTab === k
                  ? "2px solid var(--primary)"
                  : "2px solid transparent",
              cursor: "pointer"
            }}
          >
            {l}
          </button>
        ))}
      </div>

      {tenantDetailTab === "borclar" && (
        <div className="hy-panel" style={{ padding: 24 }}>
          <h3 style={{ margin: "0 0 16px", fontSize: "16px" }}>
            Borç Kalemleri
          </h3>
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
                <th style={{ padding: "10px 12px" }}>Borç Türü</th>
                <th style={{ padding: "10px 12px" }}>Vade Tarihi</th>
                <th style={{ padding: "10px 12px" }}>Durum</th>
                <th style={{ padding: "10px 12px", textAlign: "right" }}>
                  Tutar
                </th>
              </tr>
            </thead>
            <tbody>
              {tenantPayments.length === 0 ? (
                <tr>
                  <td
                    colSpan="4"
                    style={{
                      padding: "20px",
                      textAlign: "center",
                      color: "var(--text-soft)"
                    }}
                  >
                    Borç kaydı bulunmuyor.
                  </td>
                </tr>
              ) : (
                tenantPayments.map((pt) => (
                  <tr
                    key={pt.id}
                    style={{ borderBottom: "1px solid #F3F4F6" }}
                  >
                    <td style={{ padding: "12px", fontWeight: "600" }}>
                      Kira
                    </td>
                    <td style={{ padding: "12px" }}>
                      {fmtDate(pt.dueDate)}
                    </td>
                    <td style={{ padding: "12px" }}>
                      <StatusPill status={paymentStatus(pt)} />
                    </td>
                    <td
                      style={{
                        padding: "12px",
                        textAlign: "right",
                        fontWeight: "600"
                      }}
                    >
                      {fmtMoney(pt.amount)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tenantDetailTab === "senetler" && (
        <div className="hy-panel" style={{ padding: 24 }}>
          <h3>Kiracıya Ait Senetler</h3>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              marginTop: 12,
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
                <th style={{ padding: 10 }}>Vade</th>
                <th style={{ padding: 10 }}>Tutar</th>
                <th style={{ padding: 10 }}>Ödeme Durumu</th>
              </tr>
            </thead>
            <tbody>
              {promissoryNotes.filter((n) => n.tenantId === tenant.id)
                .length === 0 ? (
                <tr>
                  <td colSpan="4" style={{ padding: 16, textAlign: "center" }}>
                    Senet kaydı bulunamadı.
                  </td>
                </tr>
              ) : (
                promissoryNotes
                  .filter((n) => n.tenantId === tenant.id)
                  .map((n) => (
                    <tr
                      key={n.id}
                      style={{ borderBottom: "1px solid #eee" }}
                    >
                      <td style={{ padding: 10 }}>{n.senetNo}</td>
                      <td style={{ padding: 10 }}>{fmtDate(n.dueDate)}</td>
                      <td style={{ padding: 10 }}>{fmtMoney(n.amount)}</td>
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
                          style={{ padding: "2px 6px", fontSize: "12px" }}
                        >
                          <option value="Ödendi (Senet)">Ödendi</option>
                          <option value="Ödenmedi (Senet)">Ödenmedi</option>
                        </select>
                      </td>
                    </tr>
                  ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tenantDetailTab === "bilgiler" && (
        <div className="hy-panel" style={{ padding: 24 }}>
          <h3>Kiracı İletişim Bilgileri</h3>
          <p>
            <strong>Ad Soyad:</strong> {tenant.name}
          </p>
          <p>
            <strong>Telefon:</strong> {tenant.phone || "—"}
          </p>
          <p>
            <strong>T.C. Kimlik No:</strong> {tenant.tc || "—"}
          </p>
          <p>
            <strong>Adres:</strong> {tenant.address || "—"}
          </p>

          <h3 style={{ marginTop: 24 }}>Kiracı Girişi</h3>
          <p className="muted small" style={{ marginTop: 0 }}>
            Kiracı, kendi hesabıyla giriş yaptığında yalnızca burada
            yayınladığınız sözleşme ve ödeme kayıtlarını görür. Kiracının
            hesap e-postası aşağıdaki adresle aynı olmalıdır.
          </p>
          <div
            className="hy-form-grid"
            style={{ maxWidth: 520, alignItems: "end" }}
          >
            <Field label="Kiracı E-Posta">
              <input
                type="email"
                placeholder="kiraci@ornek.com"
                value={tenantEmailDraft}
                onChange={(e) => setTenantEmailDraft(e.target.value)}
              />
            </Field>
            <Field label="&nbsp;">
              <button
                className="hy-btn primary"
                onClick={() => publishTenantAccess(tenant, tenantEmailDraft)}
              >
                <Send size={16} /> Kiracı Girişine Aç
              </button>
            </Field>
          </div>
          {tenant.tenantShare?.publishedAt && (
            <div
              style={{
                marginTop: 14,
                display: "flex",
                gap: 12,
                alignItems: "center",
                flexWrap: "wrap"
              }}
            >
              <span className="hy-pill-badge good">Yayında</span>
              <span className="muted small">
                Son güncelleme: {fmtDate(tenant.tenantShare.publishedAt)} ·{" "}
                {tenant.tenantShare.email}
              </span>
              <button
                className="hy-btn ghost sm"
                onClick={() => unpublishTenantAccess(tenant)}
              >
                Kiracı Girişini Kapat
              </button>
            </div>
          )}
          <p className="muted small" style={{ marginTop: 10 }}>
            Yayın açıkken kiracının kaydı, sözleşme veya ödeme
            bilgilerindeki her değişiklikte kendiliğinden güncellenir.
          </p>

          <h3 style={{ marginTop: 24 }}>Bildirim Ayarları (bu kiracı)</h3>
          <p className="muted small" style={{ marginTop: 0 }}>
            Boş bırakılan alanlar Ayarlar'daki genel bildirim ayarını
            kullanır. Kaydettiğinizde, yayın açıksa sunucudaki kiracı kaydı da
            kendiliğinden güncellenir.
          </p>
          <div className="hy-form-grid" style={{ maxWidth: 640 }}>
            <Field label="Hatırlatma (gün önce)">
              <input
                type="number"
                min="0"
                max="30"
                placeholder={String(bildirimAyarlari.hatirlatmaGun)}
                value={
                  tenantBildirimDraft.hatirlatmaGun === undefined
                    ? ""
                    : tenantBildirimDraft.hatirlatmaGun
                }
                onChange={(e) =>
                  tenantBildirimGuncelle("hatirlatmaGun", e.target.value)
                }
              />
            </Field>
            <Field label="Gönderim saati (Türkiye)">
              <input
                type="time"
                value={tenantBildirimDraft.gonderimSaati || ""}
                onChange={(e) =>
                  tenantBildirimGuncelle("gonderimSaati", e.target.value)
                }
              />
            </Field>
            <UcDurum
              label="E-posta kanalı"
              value={tenantBildirimDraft.eposta}
              onChange={(v) => tenantBildirimGuncelle("eposta", v)}
            />
            <UcDurum
              label="WhatsApp kanalı"
              value={tenantBildirimDraft.whatsapp}
              onChange={(v) => tenantBildirimGuncelle("whatsapp", v)}
            />
            <UcDurum
              label="Kiracıya hatırlatma"
              value={tenantBildirimDraft.kiracilaraGonder}
              onChange={(v) => tenantBildirimGuncelle("kiracilaraGonder", v)}
              acik="Gönderilsin"
              kapali="Gönderilmesin"
            />
            <UcDurum
              label="Malike gecikme bildirimi"
              value={tenantBildirimDraft.malikeGonder}
              onChange={(v) => tenantBildirimGuncelle("malikeGonder", v)}
              acik="Gönderilsin"
              kapali="Gönderilmesin"
            />
          </div>
          <p className="muted small" style={{ marginTop: 10 }}>
            {bildirimOzeti(tenant, tenantBildirimDraft, bildirimAyarlari)}
          </p>
          <div style={{ display: "flex", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
            <button
              className="hy-btn primary"
              onClick={() => {
                savePerson({ ...tenant, bildirim: tenantBildirimDraft });
                alert(
                  "Bu kiracının bildirim ayarları kaydedildi." +
                    (tenant.tenantShare
                      ? " Yayın birkaç saniye içinde kendiliğinden güncellenir."
                      : "")
                );
              }}
            >
              <Check size={16} /> Bu Kiracıyı Kaydet
            </button>
            <button
              className="hy-btn ghost"
              onClick={() => setTenantBildirimDraft({})}
            >
              Genel Ayarlara Dön
            </button>
          </div>
        </div>
      )}
    </>
  );
}

const tenants = people.filter((p) => p.role === "Kiracı");
return (
  <>
    <div className="hy-topbar">
      <div>
        <h1 className="hy-page-title">Kiracılarım</h1>
        <p className="hy-page-sub">{tenants.length} kayıtlı kiracı</p>
      </div>
      <button
        className="hy-btn ghost"
        onClick={() => {
          setTopluDraft({ ...BOS_TOPLU });
          setTopluModal(true);
        }}
      >
        <Users size={16} /> Toplu Bildirim Ayarları
      </button>
    </div>

    <div
      style={{
        display: "flex",
        gap: 20,
        borderBottom: "1px solid var(--border)",
        marginBottom: 20,
        paddingBottom: 2
      }}
    >
      {[
        ["aktif", "Aktif Kiracılar"],
        ["eski", "Eski Kiracılar"]
      ].map(([k, l]) => (
        <button
          key={k}
          onClick={() => setTenantSubTab(k)}
          style={{
            background: "none",
            border: "none",
            padding: "8px 4px",
            fontSize: "14.5px",
            fontWeight: tenantSubTab === k ? "700" : "500",
            color:
              tenantSubTab === k ? "var(--text)" : "var(--text-soft)",
            borderBottom:
              tenantSubTab === k
                ? "2px solid var(--primary)"
                : "2px solid transparent",
            cursor: "pointer"
          }}
        >
          {l}
        </button>
      ))}
    </div>

    {tenants.length === 0 ? (
      <p className="hy-empty">Kayıtlı kiracı yok.</p>
    ) : (
      <div
        className="hy-panel"
        style={{ padding: 0, overflow: "hidden" }}
      >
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
                borderBottom: "1px solid var(--border)",
                background: "#F9FAFB"
              }}
            >
              <th style={{ padding: "12px 16px" }}>Kiracı</th>
              <th style={{ padding: "12px 16px" }}>Mülk</th>
              <th style={{ padding: "12px 16px" }}>Sözleşme & Süre</th>
              <th style={{ padding: "12px 16px" }}>Kira Tutarı</th>
              <th style={{ padding: "12px 16px" }}>Toplam Borç</th>
              <th style={{ padding: "12px 16px", textAlign: "right" }}>
                İşlem
              </th>
            </tr>
          </thead>
          <tbody>
            {tenants.map((t) => {
              const tCont = (Array.isArray(contracts) ? contracts : []).find((c) => c.tenantId === t.id);
              const prop = tCont
                  ? (Array.isArray(properties) ? properties : []).find((pr) => pr.id === tCont.propertyId)
                : null;
              const tPay = tCont
                  ? (Array.isArray(payments) ? payments : []).filter((pt) => pt.contractId === tCont.id)
                : [];
              const debt = tPay
                .filter((pt) => paymentStatus(pt) === "Gecikti")
                .reduce((s, x) => s + Number(x.amount), 0);
              const remDays =
                tCont && tCont.endDate ? daysUntil(tCont.endDate) : null;
              const remMonths =
                remDays !== null ? Math.round(remDays / 30) : 11;
              return (
                <tr
                  key={t.id}
                  style={{
                    borderBottom: "1px solid #F3F4F6",
                    cursor: "pointer"
                  }}
                  onClick={() => setSelectedTenantId(t.id)}
                >
                  <td
                    style={{
                      padding: "14px 16px",
                      display: "flex",
                      alignItems: "center",
                      gap: 12
                    }}
                  >
                    <div className="hy-avatar">{initials(t.name)}</div>
                    <div>
                      <strong>{t.name}</strong>
                      <br />
                      <span className="muted small">
                        {t.phone || "Telefon yok"}
                      </span>
                    </div>
                  </td>
                  <td style={{ padding: "14px 16px", fontWeight: "600" }}>
                    {prop ? prop.tasinmazNo : "—"}
                  </td>
                  <td style={{ padding: "14px 16px" }}>
                    {tCont
                      ? `${fmtDate(tCont.startDate)} – ${fmtDate(
                          tCont.endDate
                        )}`
                      : "—"}
                    <br />
                    <span className="muted small">
                      {remMonths > 0
                        ? `${remMonths} ay`
                        : `${Math.max(0, remDays)} gün`}{" "}
                      kaldı
                    </span>
                  </td>
                  <td style={{ padding: "14px 16px", fontWeight: "600" }}>
                    {tCont ? fmtMoney(tCont.rentAmount) : "—"}
                  </td>
                  <td
                    style={{
                      padding: "14px 16px",
                      fontWeight: "600",
                      color: debt > 0 ? "#C62828" : "inherit"
                    }}
                  >
                    {fmtMoney(debt)}
                  </td>
                  <td style={{ padding: "14px 16px", textAlign: "right" }}>
                    <div
                      style={{
                        display: "flex",
                        gap: 6,
                        justifyContent: "flex-end"
                      }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        className="hy-btn ghost sm"
                        title="Düzenle"
                        onClick={() => {
                          setTenantEditDraft(t);
                          setTenantEditModalOpen(true);
                          setSelectedTenantId(t.id);
                        }}
                      >
                        <Pencil size={12} />
                      </button>
                      <button
                        className="hy-btn danger sm"
                        title="Sil"
                        onClick={() => {
                          if (
                            confirm(
                              "Bu kiracıyı silmek istediğinizden emin misiniz?"
                            )
                          ) {
                            deleteTenantCompletely(t.id);
                          }
                        }}
                      >
                        <Trash2 size={12} />
                      </button>
                      <button
                        className="hy-btn primary sm"
                        onClick={() => setSelectedTenantId(t.id)}
                      >
                        Detaya Git
                      </button>
                    </div>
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
