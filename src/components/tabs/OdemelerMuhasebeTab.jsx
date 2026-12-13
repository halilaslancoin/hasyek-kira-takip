import React from "react";
import { Download } from "lucide-react";
const OdemelerMuhasebeTab = ({ payments, downloadExcelReport, fmtMoney, fmtDate, StatusPill, paymentStatus }) => {
  return (
    <>
      <div className="hy-topbar">
        <div>
          <h1 className="hy-page-title">Ödemeler & Gider Takibi</h1>
          <p className="hy-page-sub">
            Tüm gelir ve gider hareketlerinin finansal takibi.
          </p>
        </div>
        <div className="hy-topbar-right">
          <button
            className="hy-btn primary"
            onClick={() => downloadExcelReport("Genel")}
          >
            <Download size={16} /> Rapor İndir (CSV)
          </button>
        </div>
      </div>

      <div className="hy-panel" style={{ padding: 24 }}>
        <h3>Kira Ödemeleri ve Gider Özeti</h3>
        <p className="muted small" style={{ marginBottom: 16 }}>
          Geçmiş dönem ve aktif ay ödeme durumları listelenmektedir.
        </p>

        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            fontSize: "13.5px"
          }}
        >
          <thead>
            <tr style={{ background: "#f8f9fa", textAlign: "left" }}>
              <th style={{ padding: 12 }}>Vade Tarihi</th>
              <th style={{ padding: 12 }}>Tutar</th>
              <th style={{ padding: 12 }}>Ödenen</th>
              <th style={{ padding: 12 }}>Ödeme Tarihi</th>
              <th style={{ padding: 12 }}>Durum</th>
            </tr>
          </thead>
          <tbody>
            {payments.length === 0 ? (
              <tr>
                <td colSpan="5" style={{ padding: 20, textAlign: "center" }}>
                  Ödeme kaydı bulunamadı.
                </td>
              </tr>
            ) : (
              payments.map((p) => (
                <tr key={p.id} style={{ borderBottom: "1px solid #eee" }}>
                  <td style={{ padding: 12 }}>{fmtDate(p.dueDate)}</td>
                  <td style={{ padding: 12, fontWeight: "600" }}>
                    {fmtMoney(p.amount)}
                  </td>
                  <td style={{ padding: 12 }}>
                    {p.paidAmount ? fmtMoney(p.paidAmount) : "—"}
                  </td>
                  <td style={{ padding: 12 }}>
                    {p.paidDate ? fmtDate(p.paidDate) : "—"}
                  </td>
                  <td style={{ padding: 12 }}>
                    <StatusPill status={paymentStatus(p)} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  );
};

export default OdemelerMuhasebeTab;