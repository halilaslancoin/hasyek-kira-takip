import React from "react";
import { Check, FileText, Receipt, Trash2, Upload } from "lucide-react";

export default function KontratKayitTab({
  Field,
  pdfQueue,
  filter,
  setFilter,
  contractScanForm,
  setContractScanForm,
  KIRA_AYI,
  SENET_SAYISI,
  handleActionStartContract,
  handleActionAutoDebit,
  handleActionCreateNotes,
  handleFileUpload,
  handleClearQueue,
  handleRetry,
  handleTransferToForm,
  handleDeleteQueueItem
}) {
  const filteredQueue = pdfQueue.filter((item) => {
    if (filter === "islenen") return item.status === "İşleniyor" || item.status === "Bekliyor";
    if (filter === "hata") return item.status === "Tamamlandı" || item.status === "Hata";
    return true;
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <div className="hy-panel">
        <h2 style={{ marginTop: 0 }}>Kira Kontratı Otomatik Kayıt & Manuel Giriş</h2>
        <p className="muted">
          Kontrat belgesini yükleyin ve mülk, kiracı, otomatik borçlandırma veya senet takibi işlemlerini ayrı ayrı veya toplu yönetin.
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginTop: 16 }}>
          <div className="hy-form-grid">
            <Field label="Taşınmaz Numarası">
              <input
                value={contractScanForm.tasinmazNo}
                onChange={(e) => setContractScanForm({ ...contractScanForm, tasinmazNo: e.target.value })}
                placeholder="hasyek.34.12"
              />
            </Field>
            <Field label="Mülk Adı / Detayı">
              <input
                value={contractScanForm.propertyAd}
                onChange={(e) => setContractScanForm({ ...contractScanForm, propertyAd: e.target.value })}
                placeholder="Daire 12"
              />
            </Field>
            <Field label="İl / İlçe / Mahalle">
              <input
                value={contractScanForm.ilce}
                onChange={(e) => setContractScanForm({ ...contractScanForm, ilce: e.target.value })}
                placeholder="Pendik/Yenişehir"
              />
            </Field>
            <Field label="Kiraya Veren (Malik)">
              <input
                value={contractScanForm.landlordName}
                onChange={(e) => setContractScanForm({ ...contractScanForm, landlordName: e.target.value })}
                placeholder="HAS YEK YAPI..."
              />
            </Field>
            <Field label="Kiracı Adı Soyadı">
              <input
                value={contractScanForm.tenantName}
                onChange={(e) => setContractScanForm({ ...contractScanForm, tenantName: e.target.value })}
                placeholder="Örn: Ahmet Yılmaz"
              />
            </Field>
            <Field label="Kiracı Telefon">
              <input
                value={contractScanForm.tenantPhone}
                onChange={(e) => setContractScanForm({ ...contractScanForm, tenantPhone: e.target.value })}
                placeholder="05..."
              />
            </Field>
            <Field label="Kiracı T.C. Kimlik No">
              <input
                value={contractScanForm.tenantTc}
                onChange={(e) => setContractScanForm({ ...contractScanForm, tenantTc: e.target.value })}
                placeholder="99..."
              />
            </Field>
            <Field label="Kiracı Adresi">
              <input
                value={contractScanForm.tenantAddress}
                onChange={(e) => setContractScanForm({ ...contractScanForm, tenantAddress: e.target.value })}
                placeholder="Adres"
              />
            </Field>
            <Field label="Aylık Kira Bedeli (₺)">
              <input
                type="number"
                value={contractScanForm.rentAmount}
                onChange={(e) => setContractScanForm({ ...contractScanForm, rentAmount: e.target.value })}
              />
            </Field>
            <Field label="Akdin Başlangıç Tarihi">
              <input
                type="date"
                value={contractScanForm.startDate}
                onChange={(e) => setContractScanForm({ ...contractScanForm, startDate: e.target.value })}
              />
            </Field>
            <Field label="Kiranın Ödeneceği Gün (ayın kaçı)">
              <input
                type="number"
                min="1"
                max="28"
                value={contractScanForm.odemeGunu}
                onChange={(e) => setContractScanForm({ ...contractScanForm, odemeGunu: e.target.value })}
                placeholder="10"
              />
            </Field>
            <Field label="Depozito (₺)">
              <input
                type="number"
                value={contractScanForm.deposit}
                onChange={(e) => setContractScanForm({ ...contractScanForm, deposit: e.target.value })}
                placeholder="30000"
              />
            </Field>
            <Field label="Kiraya Verenin Telefonu">
              <input
                value={contractScanForm.landlordPhone}
                onChange={(e) => setContractScanForm({ ...contractScanForm, landlordPhone: e.target.value })}
              />
            </Field>
            <Field label="Akdin Süresi">
              <input
                value={contractScanForm.leaseDuration}
                onChange={(e) => setContractScanForm({ ...contractScanForm, leaseDuration: e.target.value })}
                placeholder="1 Yıl"
              />
            </Field>
            <Field label="Ödeme Şekli">
              <input
                value={contractScanForm.paymentMethod}
                onChange={(e) => setContractScanForm({ ...contractScanForm, paymentMethod: e.target.value })}
              />
            </Field>
            <Field label="IBAN">
              <input
                value={contractScanForm.iban}
                onChange={(e) => setContractScanForm({ ...contractScanForm, iban: e.target.value })}
                placeholder="TR00 0000 0000 0000 0000 0000 00"
              />
            </Field>

            <div className="span-2" style={{ marginTop: 10, display: "flex", flexWrap: "wrap", gap: 10 }}>
              <button className="hy-btn primary" onClick={() => handleActionStartContract()}>
                <Check size={16} /> Sözleşmeyi Başlat & Borçlandır
              </button>

              <button
                className="hy-btn"
                style={{ background: "#2563EB", borderColor: "#2563EB", color: "#fff" }}
                onClick={() => handleActionAutoDebit()}
              >
                <FileText size={16} /> Eksik Borçları Tamamla
              </button>

              <button
                className="hy-btn"
                style={{ background: "#059669", borderColor: "#059669", color: "#fff" }}
                onClick={() => handleActionCreateNotes()}
              >
                <Receipt size={16} /> Eksik Senetleri Oluştur
              </button>
            </div>
            <p className="muted small span-2" style={{ margin: 0 }}>
              "Sözleşmeyi Başlat" tek adımda mülk, kiracı ve sözleşme kaydını oluşturur;
              ardından {KIRA_AYI} aylık borcu (ilk ay peşin + {SENET_SAYISI} adet senetli taksit)
              ve {SENET_SAYISI} senedi otomatik üretir. Diğer iki düğme yalnızca eksik kayıtları
              tamamlar, var olanı çoğaltmaz.
            </p>
          </div>

          <div style={{ background: "#f8f9fa", padding: 14, borderRadius: 12, border: "1px dashed var(--border)" }}>
            <h4 style={{ marginTop: 0 }}>Kontrat PDF / Fotoğraf Yükle</h4>
            <p className="muted small">Kontrat belgesini yükleyin ve sağ alanda ön izleyin.</p>
            <input
              type="file"
              accept="image/*,.pdf"
              onChange={(e) => {
                const file = e.target.files[0];
                if (file) {
                  const url = URL.createObjectURL(file);
                  setContractScanForm({ ...contractScanForm, docUrl: url });
                }
              }}
              style={{ marginBottom: 10 }}
            />

            {contractScanForm.docUrl ? (
              <div style={{ height: 300, background: "#fff", borderRadius: 8, overflow: "hidden", border: "1px solid var(--border)" }}>
                <img
                  src={contractScanForm.docUrl}
                  alt="Kontrat Ön İzleme"
                  style={{ width: "100%", height: "100%", objectFit: "contain" }}
                />
              </div>
            ) : (
              <div style={{ height: 260, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-soft)" }}>
                Ön izleme için kontrat dosyası seçin
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="hy-panel">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
          <div>
            <h2 style={{ margin: "0 0 4px" }}>Kira Kontratı PDF Otomasyonu (Yapay Zeka & OCR)</h2>
            <p className="muted" style={{ margin: 0 }}>
              Bir veya birden fazla kira sözleşmesi PDF'i yükleyin. Sistem sırayla OCR/AI ile tarayarak mülk, kiracı, borçlandırma ve senet akışını otomatik tamamlar.
            </p>
          </div>
          <label className="hy-btn primary" style={{ cursor: "pointer" }}>
            <Upload size={16} /> Kontrat PDF Yükle (Çoklu)
            <input
              type="file"
              multiple
              accept=".pdf,image/*"
              style={{ display: "none" }}
              onChange={(e) => {
                if (e.target.files) handleFileUpload(e.target.files);
              }}
            />
          </label>
        </div>

        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.files) handleFileUpload(e.dataTransfer.files);
          }}
          style={{
            border: "2px dashed var(--border)",
            borderRadius: 16,
            padding: 30,
            textAlign: "center",
            background: "#F9FAFB",
            marginBottom: 24,
            cursor: "pointer"
          }}
        >
          <Upload size={32} color="var(--text-soft)" style={{ marginBottom: 10 }} />
          <div style={{ fontWeight: "650", fontSize: "15px", marginBottom: 4 }}>
            Kira Kontratı PDF'lerini Buraya Sürükleyin veya Dosya Seçin
          </div>
          <div className="muted small">
            Birden fazla PDF veya fotoğraf seçebilirsiniz · Taranmış belgeler OCR ile okunur · Sırayla otomatik işlenir
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div style={{ display: "flex", gap: 8 }}>
            {[
              ["tum", `Tümü (${pdfQueue.length})`],
              ["islenen", `İşlenen (${pdfQueue.filter((i) => i.status === "İşleniyor" || i.status === "Bekliyor").length})`],
              ["hata", `Tamamlanan / Hata (${pdfQueue.filter((i) => i.status === "Tamamlandı" || i.status === "Hata").length})`]
            ].map(([k, l]) => (
              <button
                key={k}
                className="hy-btn ghost sm"
                style={{
                  background: filter === k ? "#FEF2F2" : "#fff",
                  color: filter === k ? "var(--primary)" : "var(--text)",
                  borderColor: filter === k ? "var(--primary)" : "var(--border)"
                }}
                onClick={() => setFilter(k)}
              >
                {l}
              </button>
            ))}
          </div>
          <button className="hy-btn ghost sm" onClick={handleClearQueue}>
            Kuyruğu Temizle
          </button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          {filteredQueue.length === 0 ? (
            <div className="hy-empty" style={{ gridColumn: "span 2" }}>
              Kuyrukta gösterilecek dosya bulunmuyor.
            </div>
          ) : (
            filteredQueue.map((item) => (
              <div
                key={item.id}
                style={{
                  background: "#fff",
                  border: `1px solid ${item.status === "Hata" ? "#FCA5A5" : "var(--border)"}`,
                  borderRadius: 14,
                  padding: 16
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <strong style={{ fontSize: "14px" }}>{item.name}</strong>
                  <span className={`hy-pill-badge ${item.status === "Tamamlandı" ? "good" : item.status === "Hata" ? "bad" : "warn"}`}>
                    {item.status}
                  </span>
                </div>
                <div className="muted small" style={{ marginBottom: 8 }}>
                  {item.size || "1024 KB"} {item.tenant ? `· Kiracı: ${item.tenant}` : ""}
                  {item.extractedData
                    ? item.extractedData.kaynak === "ocr"
                      ? " · OCR ile okundu"
                      : " · Metin katmanından okundu"
                    : ""}
                </div>

                {item.extractedData && (
                  <div className="muted small" style={{ marginBottom: 8, lineHeight: 1.6 }}>
                    {item.extractedData.blokDaire ? `${item.extractedData.blokDaire} · ` : ""}
                    {item.extractedData.aylikKira ? `Kira: ${item.extractedData.aylikKira} ₺ · ` : ""}
                    {item.extractedData.kiraBaslangic ? `Başlangıç: ${item.extractedData.kiraBaslangic} · ` : ""}
                    {item.extractedData.kiraciTc ? `T.C.: ${item.extractedData.kiraciTc}` : ""}
                  </div>
                )}

                {item.error && (
                  <div style={{ background: "#FEF2F2", border: "1px solid #FEE2E2", color: "#991B1B", padding: 8, borderRadius: 8, fontSize: "11.5px", marginBottom: 10 }}>
                    {item.error}
                  </div>
                )}

                {item.rawText && (
                  <details style={{ marginBottom: 10 }}>
                    <summary className="muted small" style={{ cursor: "pointer" }}>
                      Belgeden okunan metni göster
                    </summary>
                    <pre
                      style={{
                        maxHeight: 200,
                        overflow: "auto",
                        fontSize: 10.5,
                        lineHeight: 1.5,
                        background: "#F9FAFB",
                        border: "1px solid var(--border)",
                        borderRadius: 8,
                        padding: 8,
                        marginTop: 6,
                        whiteSpace: "pre-wrap",
                        wordBreak: "break-word"
                      }}
                    >
                      {item.rawText}
                    </pre>
                  </details>
                )}

                <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                  {item.status === "Hata" && (
                    <button
                      className="hy-btn ghost sm"
                      style={{ color: "var(--primary)", borderColor: "var(--primary)" }}
                      onClick={() => handleRetry(item.id)}
                    >
                      Tekrar Dene
                    </button>
                  )}
                  {item.status === "Tamamlandı" && (
                    <button
                      className="hy-btn primary sm"
                      onClick={() => handleTransferToForm(item)}
                    >
                      Formu Doldur & Sözleşmeyi Başlat
                    </button>
                  )}
                  {item.status === "İşleniyor" && (
                    <span className="muted small" style={{ fontStyle: "italic" }}>
                      {item.progressText || "Belge taranıyor..."}
                    </span>
                  )}
                  <button
                    className="hy-btn danger sm"
                    style={{ marginLeft: "auto" }}
                    onClick={() => handleDeleteQueueItem(item.id)}
                  >
                    <Trash2 size={14} /> Sil
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}