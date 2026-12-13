import React from "react";
import { Bell, Bot, Check, Receipt, Send } from "lucide-react";

export default function OzetTab({
  promissoryNotes,
  payments,
  paymentStatus,
  paymentFilterTab,
  setPaymentFilterTab,
  setAiModalOpen,
  notifOpen,
  setNotifOpen,
  notifications,
  initials,
  profile,
  CloudBadge,
  cloudState,
  cloudDetail,
  handleLogout,
  goTab,
  fmtMoney,
  thisMonthCollected,
  thisMonthDue,
  contracts,
  properties,
  people,
  fmtDate,
  StatusPill,
  taksitiOdendiIsaretle,
  aiModalOpen,
  Modal,
  aiChatHistory,
  aiQuery,
  setAiQuery,
  handleAiAsk
}) {
const missingNotesCount = promissoryNotes.filter(
  (n) => n.status === "Eksik"
).length;
const filteredPayments = payments.filter((p) => {
  const st = paymentStatus(p);
  if (paymentFilterTab === "Tümü") return true;
  if (paymentFilterTab === "Ödendi" && st === "Ödendi") return true;
  if (paymentFilterTab === "Gecikmiş" && st === "Gecikti") return true;
  if (paymentFilterTab === "Bekleyen" && st === "Bekliyor") return true;
  if (paymentFilterTab === "Kısmi" && st === "Kısmi") return true;
  return false;
});

const countOdendi = payments.filter(
  (p) => paymentStatus(p) === "Ödendi"
).length;
const countGecikmis = payments.filter(
  (p) => paymentStatus(p) === "Gecikti"
).length;
const countBekleyen = payments.filter(
  (p) => paymentStatus(p) === "Bekliyor"
).length;
const countKismi = payments.filter(
  (p) => paymentStatus(p) === "Kısmi"
).length;
    const buAydaMi = (d) => {
  const x = new Date(d);
  const n = new Date();
  return (
    !isNaN(x) &&
    x.getMonth() === n.getMonth() &&
    x.getFullYear() === n.getFullYear()
  );
};
const buAyOdemeler = payments.filter((p) => buAydaMi(p.dueDate));
const buAyOdenen = buAyOdemeler.filter(
  (p) => paymentStatus(p) === "Ödendi"
).length;
const buAyOdenmemis = buAyOdemeler.length - buAyOdenen;

return (
  <>
    <div
      className="hy-topbar"
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center"
      }}
    >
      <div>
        <h1 className="hy-page-title">Özet</h1>
      </div>
        
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <button
          className="hy-btn primary sm"
          style={{
            background: "#7C3AED",
            borderColor: "#7C3AED",
            display: "flex",
            alignItems: "center",
            gap: 6
          }}
          onClick={() => setAiModalOpen(true)}
        >
          <Bot size={16} /> HasYek AI Asistan
        </button>

        <div className="hy-bell-wrap">
          <div className="hy-bell" onClick={() => setNotifOpen(!notifOpen)}>
            <Bell size={20} />
            {notifications.length > 0 && (
              <span className="hy-notif-badge">{notifications.length}</span>
            )}
          </div>
          {notifOpen && (
            <div className="hy-notif-panel">
              <h4 style={{ margin: "0 0 8px", fontSize: "13px" }}>
                Bildirimler & Uyarılar
              </h4>
              {notifications.length === 0 ? (
                <p className="hy-empty">Yeni bildirim yok.</p>
              ) : (
                notifications.map((n, i) => (
                  <div key={i} className={"hy-notif-item " + n.type}>
                    {n.text}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
        <div
          style={{
            background: "#fff",
            border: "1px solid var(--border)",
            padding: "6px 14px",
            borderRadius: 99,
            display: "flex",
            alignItems: "center",
            gap: 8,
            fontSize: "13px"
          }}
        >
          <div
            style={{
              width: 24,
              height: 24,
              borderRadius: "50%",
              background: "#E53935",
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "11px",
              fontWeight: "700"
            }}
          >
            {initials(profile.firstName + " " + profile.lastName)}
          </div>
          <span>
            <strong>
              {profile.firstName} {profile.lastName}
            </strong>{" "}
            · Mülk Sahibi
          </span>
        </div>
        <CloudBadge state={cloudState} detail={cloudDetail} />
        <button className="hy-btn ghost sm" onClick={handleLogout}>
          Çıkış Yap
        </button>
      </div>
    </div>

    {missingNotesCount > 0 && (
      <div
        style={{
          background: "#FEE2E2",
          border: "1px solid #F87171",
          borderRadius: 12,
          padding: "14px 18px",
          marginBottom: 24,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between"
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            color: "#991B1B"
          }}
        >
          <Receipt size={20} />
          <div>
            <strong>Dikkat: Alınmamış / Eksik Senetler Var!</strong>
            <div style={{ fontSize: "12.5px" }}>
              Sistemde takibi yapılan {missingNotesCount} adet senet henüz
              teslim alınmadı veya taranmadı.
            </div>
          </div>
        </div>
        <button
          className="hy-btn primary sm"
          style={{ background: "#991B1B" }}
          onClick={() => goTab("senetler")}
        >
          Senetleri İncele
        </button>
      </div>
    )}

    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
        gap: 16,
        marginBottom: 28
      }}
    >
      <div
        style={{
          background: "#10B981",
          color: "#fff",
          borderRadius: 16,
          padding: 20,
          boxShadow: "0 4px 12px rgba(16,185,129,0.15)"
        }}
      >
        <span style={{ fontSize: "13px", opacity: 0.9 }}>
          Gerçekleşen Ödemeler
        </span>
        <div style={{ fontSize: "12px", opacity: 0.8, marginTop: 4 }}>
          Bu ay
        </div>
        <div
          style={{ fontSize: "26px", fontWeight: "700", marginTop: 12 }}
        >
          {fmtMoney(thisMonthCollected)}
        </div>
      </div>
      <div
        style={{
          background: "#F59E0B",
          color: "#fff",
          borderRadius: 16,
          padding: 20,
          boxShadow: "0 4px 12px rgba(245,158,11,0.15)"
        }}
      >
        <span style={{ fontSize: "13px", opacity: 0.9 }}>
          Gelecek Ödemeler
        </span>
        <div style={{ fontSize: "12px", opacity: 0.8, marginTop: 4 }}>
          Bu ay
        </div>
        <div
          style={{ fontSize: "26px", fontWeight: "700", marginTop: 12 }}
        >
          {fmtMoney(thisMonthDue)}
        </div>
      </div>
      <div
        style={{
          background: "#FFFFFF",
          border: "1px solid var(--border)",
          borderRadius: 16,
          padding: 20
        }}
      >
        <span style={{ fontSize: "13px", color: "var(--text-soft)" }}>
          Ödenen Kiralar
        </span>
        <div
          style={{
            fontSize: "12px",
            color: "var(--text-soft)",
            marginTop: 4
          }}
        >
          Bu ay
        </div>
        <div
          style={{
            fontSize: "26px",
            fontWeight: "700",
            color: "var(--text)",
            marginTop: 12
          }}
        >
          {buAyOdenen}
        </div>
      </div>
      <div
        style={{
          background: "#EF4444",
          color: "#fff",
          borderRadius: 16,
          padding: 20,
          boxShadow: "0 4px 12px rgba(239,68,68,0.15)"
        }}
      >
        <span style={{ fontSize: "13px", opacity: 0.9 }}>
          Ödenmemiş Kiralar
        </span>
        <div style={{ fontSize: "12px", opacity: 0.8, marginTop: 4 }}>
          Bu ay
        </div>
        <div
          style={{ fontSize: "26px", fontWeight: "700", marginTop: 12 }}
        >
          {buAyOdenmemis}
        </div>
      </div>
    </div>

    <div className="hy-panel" style={{ padding: 24, marginBottom: 28 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 16
        }}
      >
        <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "700" }}>
          Kira Ödeme Akışı
        </h3>
      </div>
      <div
        style={{
          display: "flex",
          gap: 16,
          borderBottom: "1px solid var(--border)",
          paddingBottom: 12,
          marginBottom: 16
        }}
      >
        {[
          ["Tümü", `Tümü (${payments.length})`],
          ["Ödendi", `Ödendi (${countOdendi})`],
          ["Gecikmiş", `Gecikmiş (${countGecikmis})`],
          ["Bekleyen", `Bekleyen (${countBekleyen})`],
          ["Kısmi", `Kısmi Ödenenler (${countKismi})`]
        ].map(([k, l]) => (
          <button
            key={k}
            onClick={() => setPaymentFilterTab(k)}
            style={{
              background: "none",
              border: "none",
              padding: "4px 0",
              fontSize: "13.5px",
              fontWeight: paymentFilterTab === k ? "700" : "500",
              color:
                paymentFilterTab === k
                  ? "var(--text)"
                  : "var(--text-soft)",
              borderBottom:
                paymentFilterTab === k
                  ? "2px solid var(--primary)"
                  : "2px solid transparent",
              cursor: "pointer"
            }}
          >
            {l}
          </button>
        ))}
      </div>
      <div style={{ overflowX: "auto" }}>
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
              <th style={{ padding: "12px" }}>Durum</th>
              <th style={{ padding: "12px" }}>Mülk</th>
              <th style={{ padding: "12px" }}>Kiracı</th>
              <th style={{ padding: "12px" }}>Kira Dönemi</th>
              <th style={{ padding: "12px" }}>Ödeme tarihi</th>
              <th style={{ padding: "12px", textAlign: "right" }}>Tutar</th>
              <th style={{ padding: "12px" }}></th>
            </tr>
          </thead>
          <tbody>
            {filteredPayments.length === 0 ? (
              <tr>
                <td
                  colSpan="7"
                  style={{
                    padding: "30px",
                    textAlign: "center",
                    color: "var(--text-soft)"
                  }}
                >
                  Seçilen filtrede kira ödeme kaydı bulunmuyor.
                </td>
              </tr>
            ) : (
              filteredPayments.map((p) => {
                const contract = (Array.isArray(contracts) ? contracts : []).find(
                  (c) => c.id === p.contractId
                );
                const prop = (Array.isArray(properties) ? properties : []).find(
                  (pr) => pr.id === (contract ? contract.propertyId : "")
                );
                const tenant = (Array.isArray(people) ? people : []).find(
                  (t) => t.id === (contract ? contract.tenantId : "")
                );
                const st = paymentStatus(p);
                return (
                  <tr
                    key={p.id}
                    style={{ borderBottom: "1px solid #F3F4F6" }}
                  >
                    <td style={{ padding: "12px" }}>
                      <StatusPill status={st} />
                    </td>
                    <td style={{ padding: "12px", fontWeight: "600" }}>
                      {prop ? prop.tasinmazNo : "—"}
                    </td>
                    <td style={{ padding: "12px" }}>
                      {tenant ? tenant.name : "—"}
                    </td>
                    <td
                      style={{
                        padding: "12px",
                        color: "var(--text-soft)"
                      }}
                    >
                      {fmtDate(p.dueDate)}
                    </td>
                    <td style={{ padding: "12px" }}>
                      {p.paidDate ? fmtDate(p.paidDate) : "—"}
                    </td>
                    <td
                      style={{
                        padding: "12px",
                        textAlign: "right",
                        fontWeight: "600"
                      }}
                    >
                      {fmtMoney(p.amount)}
                    </td>
                    <td style={{ padding: "12px", textAlign: "right" }}>
                      {st !== "Ödendi" && (
                        <button
                          className="hy-btn ghost sm"
                          onClick={() => taksitiOdendiIsaretle(p.id)}
                        >
                          <Check size={12} /> Ödendi
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>

    {aiModalOpen && (
      <Modal
        title="HasYek Yapay Zeka Akıllı Asistanı"
        onClose={() => setAiModalOpen(false)}
        wide
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            height: 400,
            justifyContent: "space-between"
          }}
        >
          <div
            style={{
              flex: 1,
              overflowY: "auto",
              padding: 10,
              display: "flex",
              flexDirection: "column",
              gap: 12,
              background: "#F9FAFB",
              borderRadius: 12,
              border: "1px solid var(--border)",
              marginBottom: 16
            }}
          >
            {aiChatHistory.map((msg, idx) => (
              <div
                key={idx}
                style={{
                  alignSelf:
                    msg.role === "user" ? "flex-end" : "flex-start",
                  background: msg.role === "user" ? "#E53935" : "#fff",
                  color: msg.role === "user" ? "#fff" : "#111827",
                  padding: "10px 14px",
                  borderRadius: 12,
                  maxWidth: "80%",
                  fontSize: "13.5px",
                  border:
                    msg.role === "assistant"
                      ? "1px solid var(--border)"
                      : "none",
                  boxShadow: "0 2px 4px rgba(0,0,0,0.03)"
                }}
              >
                {msg.content}
              </div>
            ))}
          </div>

          <div style={{ display: "flex", gap: 10 }}>
            <input
              style={{
                flex: 1,
                padding: "12px 16px",
                borderRadius: 10,
                border: "1px solid var(--border)",
                outline: "none",
                fontSize: "13.5px"
              }}
              placeholder="Örn: Bu ay ne kadar tahsilat yaptık? / Eksik senetler kimde?"
              value={aiQuery}
              onChange={(e) => setAiQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleAiAsk();
              }}
            />
            <button
              className="hy-btn primary"
              style={{ background: "#7C3AED", borderColor: "#7C3AED" }}
              onClick={handleAiAsk}
            >
              <Send size={16} /> Gönder
            </button>
          </div>
        </div>
      </Modal>
    )}
  </>
);
}
