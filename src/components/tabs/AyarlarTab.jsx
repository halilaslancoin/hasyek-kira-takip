import React from "react";
import { Check, RefreshCw, Send } from "lucide-react";

export default function AyarlarTab({
  Field,
  StatusPill,
  CloudBadge,
  cloudState,
  cloudDetail,
  accountEmail,
  accountRole,
  profile,
  setProfile,
  yeniSifre,
  setYeniSifre,
  authBusy,
  handlePasswordChange,
  profilMesaji,
  uiOpacity,
  saveOpacity,
  saveProfile,
  bildirimAyarlari,
  setBildirimAyarlari,
  saveBildirimAyarlari,
  setBildirimMesaji,
  bildirimCalisiyor,
  bildirimleriSimdiCalistir,
  bildirimKayitlariniYukle,
  bildirimMesaji,
  bildirimKayitlari,
  fmtDate,
  supabase,
  STORAGE_KEYS,
  properties,
  people,
  contracts,
  payments,
  promissoryNotes,
  expenses,
  maintenance,
  documents,
  setProperties,
  setPeople,
  setContracts,
  setPayments,
  setPromissoryNotes,
  setExpenses,
  setMaintenance,
  setDocuments
}) {
return (
  <>
    <div className="hy-topbar">
      <div>
        <h1 className="hy-page-title">Ayarlar & Profil</h1>
        <p className="hy-page-sub">Sistem ayarlarını ve profili yönetin.</p>
      </div>
    </div>

    <div className="hy-panel" style={{ padding: 24, marginBottom: 20 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap"
        }}
      >
        <h3 style={{ margin: 0 }}>Hesap</h3>
        <CloudBadge state={cloudState} detail={cloudDetail} />
      </div>
      <p className="muted small" style={{ margin: "10px 0 4px" }}>
        Giriş yapılan hesap: <strong>{accountEmail || "—"}</strong> · Rol:{
        " "}
        <strong>
          {accountRole === "tenant" ? "Kiracı" : "Malik / Yönetici"}
        </strong>
      </p>
      <p className="muted small" style={{ margin: "0 0 12px" }}>
        E-posta ve şifre Supabase Auth tarafından yönetilir; uygulama şifreyi
        hiçbir yerde saklamaz. Aşağıdaki isim alanları yalnızca görünüm
        içindir.
      </p>

      <div className="hy-form-grid" style={{ maxWidth: 500 }}>
        <Field label="Ad">
          <input
            value={profile.firstName}
            onChange={(e) =>
              setProfile({ ...profile, firstName: e.target.value })
            }
          />
        </Field>
        <Field label="Soyad">
          <input
            value={profile.lastName}
            onChange={(e) =>
              setProfile({ ...profile, lastName: e.target.value })
            }
          />
        </Field>
        <Field label="Yeni Şifre">
          <input
            type="password"
            placeholder="En az 6 karakter"
            value={yeniSifre}
            onChange={(e) => setYeniSifre(e.target.value)}
          />
        </Field>
        <Field label="&nbsp;">
          <button
            className="hy-btn ghost"
            disabled={authBusy}
            onClick={handlePasswordChange}
          >
            Şifreyi Değiştir
          </button>
        </Field>
      </div>

      {profilMesaji && (
        <p
          style={{
            marginTop: 12,
            fontSize: "12.5px",
            color: profilMesaji.includes("güncellendi")
              ? "#065F46"
              : "#991B1B"
          }}
        >
          {profilMesaji}
        </p>
      )}

      <h3 style={{ marginTop: 24 }}>Arayüz Şeffaflığı (Opacity)</h3>
      <input
        type="range"
        min="0.5"
        max="1"
        step="0.05"
        value={uiOpacity}
        onChange={(e) => saveOpacity(parseFloat(e.target.value))}
        style={{ width: "100%", maxWidth: 300 }}
      />
      <span style={{ marginLeft: 10 }}>%{Math.round(uiOpacity * 100)}</span>

      <div style={{ marginTop: 20 }}>
        <button
          className="hy-btn primary"
          onClick={() => {
            saveProfile(profile);
            alert("Profil ayarları güncellendi!");
          }}
        >
          <Check size={16} /> Profili Kaydet
        </button>
      </div>
    </div>

    <div className="hy-panel" style={{ padding: 24, marginBottom: 20 }}>
      <h3 style={{ marginTop: 0 }}>Bildirimler (E-posta & WhatsApp)</h3>
      <p className="muted small" style={{ marginTop: 0 }}>
        Vadesi yaklaşan ödemeler kiracıya, gecikmiş ödemeler size bildirilir.
        Gönderim sunucuda her saat kontrol edilir ve saat gelince yapılır
        (Türkiye saati); uygulama kapalı olsa da devam eder. Buradaki ayarlar
        varsayılandır — her kiracı için Kiracılarım ekranından ayrı saat,
        kanal ve hatırlatma günü tanımlayabilirsiniz.
      </p>

      <div style={{ display: "flex", gap: 18, flexWrap: "wrap", margin: "4px 0 14px" }}>
        {[
          ["aktif", "Bildirimler açık"],
          ["kiracilaraGonder", "Kiracıya hatırlatma"],
          ["malikeGonder", "Malike gecikme bildirimi"]
        ].map(([k, l]) => (
          <label
            key={k}
            style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "13.5px" }}
          >
            <input
              type="checkbox"
              checked={bildirimAyarlari[k] === true}
              onChange={(e) =>
                setBildirimAyarlari({
                  ...bildirimAyarlari,
                  [k]: e.target.checked
                })
              }
            />
            {l}
          </label>
        ))}
      </div>

      <div style={{ display: "flex", gap: 18, flexWrap: "wrap", marginBottom: 14 }}>
        {[
          ["eposta", "Kanal: E-posta"],
          ["whatsapp", "Kanal: WhatsApp"]
        ].map(([k, l]) => (
          <label
            key={k}
            style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "13.5px" }}
          >
            <input
              type="checkbox"
              checked={bildirimAyarlari.kanallar?.[k] === true}
              onChange={(e) =>
                setBildirimAyarlari({
                  ...bildirimAyarlari,
                  kanallar: {
                    ...bildirimAyarlari.kanallar,
                    [k]: e.target.checked
                  }
                })
              }
            />
            {l}
          </label>
        ))}
      </div>

      <div className="hy-form-grid" style={{ maxWidth: 720 }}>
        <Field label="Kaç gün önce hatırlatılsın?">
          <input
            type="number"
            min="0"
            max="30"
            value={bildirimAyarlari.hatirlatmaGun}
            onChange={(e) =>
              setBildirimAyarlari({
                ...bildirimAyarlari,
                hatirlatmaGun: Number(e.target.value)
              })
            }
          />
        </Field>
        <Field label="Malik bildirim e-postası">
          <input
            type="email"
            placeholder={accountEmail || "ornek@domain.com"}
            value={bildirimAyarlari.malikEposta}
            onChange={(e) =>
              setBildirimAyarlari({
                ...bildirimAyarlari,
                malikEposta: e.target.value
              })
            }
          />
        </Field>
        <Field label="Malik WhatsApp numarası">
          <input
            placeholder="0533 380 34 39"
            value={bildirimAyarlari.malikTelefon}
            onChange={(e) =>
              setBildirimAyarlari({
                ...bildirimAyarlari,
                malikTelefon: e.target.value
              })
            }
          />
        </Field>
        <Field label="Varsayılan gönderim saati">
          <input
            type="time"
            value={bildirimAyarlari.gonderimSaati || "09:00"}
            onChange={(e) =>
              setBildirimAyarlari({
                ...bildirimAyarlari,
                gonderimSaati: e.target.value
              })
            }
          />
        </Field>
        <Field label="WhatsApp şablonu (vade)">
          <input
            value={bildirimAyarlari.sablonVade}
            onChange={(e) =>
              setBildirimAyarlari({
                ...bildirimAyarlari,
                sablonVade: e.target.value
              })
            }
          />
        </Field>
        <Field label="WhatsApp şablonu (gecikme)">
          <input
            value={bildirimAyarlari.sablonGecikme}
            onChange={(e) =>
              setBildirimAyarlari({
                ...bildirimAyarlari,
                sablonGecikme: e.target.value
              })
            }
          />
        </Field>
        <Field label="WhatsApp dil kodu">
          <input
            value={bildirimAyarlari.waDilKodu}
            onChange={(e) =>
              setBildirimAyarlari({
                ...bildirimAyarlari,
                waDilKodu: e.target.value
              })
            }
          />
        </Field>
      </div>

      <div style={{ display: "flex", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
        <button
          className="hy-btn primary"
          onClick={() => {
            saveBildirimAyarlari(bildirimAyarlari);
            setBildirimMesaji("Bildirim ayarları kaydedildi.");
          }}
        >
          <Check size={16} /> Ayarları Kaydet
        </button>
        <button
          className="hy-btn ghost"
          disabled={bildirimCalisiyor}
          onClick={bildirimleriSimdiCalistir}
        >
          <Send size={16} />{" "}
          {bildirimCalisiyor ? "Gönderiliyor…" : "Şimdi Çalıştır (test)"}
        </button>
        <button className="hy-btn ghost" onClick={bildirimKayitlariniYukle}>
          Kayıtları Yenile
        </button>
      </div>

      {bildirimMesaji && (
        <p style={{ marginTop: 12, fontSize: "12.5px", color: "#374151" }}>
          {bildirimMesaji}
        </p>
      )}

      <div
        style={{
          marginTop: 18,
          background: "#F9FAFB",
          border: "1px solid var(--border)",
          borderRadius: 12,
          padding: 14,
          fontSize: "12.5px",
          color: "#374151",
          lineHeight: 1.7
        }}
      >
        <strong>Kurulum notları</strong>
        <br />· Supabase gizli değişkenleri: <code>RESEND_API_KEY</code>,{" "}
        <code>BILDIRIM_GONDEREN</code>, <code>WHATSAPP_TOKEN</code>,{" "}
        <code>WHATSAPP_PHONE_ID</code>, <code>CRON_SECRET</code>{" "}
        (anahtarlar yalnızca sunucuda tutulur).
        <br />· WhatsApp mesajları <strong>onaylı şablon</strong> ile gider;
        vade şablonu 3 değişken alır: ad, tutar, vade tarihi. Gecikme şablonu:
        kiracı adı, tutar, gecikme günü.
        <br />· Fonksiyonu yayınlayın:{" "}
        <code>supabase functions deploy gunluk-bildirim</code> · Günlük
        zamanlayıcı: <code>supabase/bildirimler.sql</code> içindeki cron bloğu.
      </div>

      <h4 style={{ marginTop: 20, marginBottom: 8, fontSize: "13.5px" }}>
        Son Bildirimler
      </h4>
      {bildirimKayitlari.length === 0 ? (
        <p className="hy-empty">Henüz bildirim kaydı yok.</p>
      ) : (
        <table
          className="hy-table"
          style={{ width: "100%", borderCollapse: "collapse", fontSize: "12.5px" }}
        >
          <thead>
            <tr style={{ background: "#f8f9fa", textAlign: "left" }}>
              <th style={{ padding: 8 }}>Tarih</th>
              <th style={{ padding: 8 }}>Tür</th>
              <th style={{ padding: 8 }}>Kanal</th>
              <th style={{ padding: 8 }}>Alıcı</th>
              <th style={{ padding: 8 }}>Durum</th>
            </tr>
          </thead>
          <tbody>
            {bildirimKayitlari.slice(0, 20).map((k) => (
              <tr key={k.id} style={{ borderTop: "1px solid #eee" }}>
                <td style={{ padding: 8 }}>{fmtDate(k.gonderim_gun)}</td>
                <td style={{ padding: 8 }}>
                  {k.tur === "vade" ? "Vade hatırlatma" : "Gecikme"}
                </td>
                <td style={{ padding: 8 }}>
                  {k.kanal === "eposta" ? "E-posta" : "WhatsApp"}
                </td>
                <td style={{ padding: 8 }}>{k.alici || "—"}</td>
                <td style={{ padding: 8 }}>
                  <StatusPill
                    status={k.durum === "gonderildi" ? "Tamamlandı" : "Hata"}
                  />
                  {k.hata && (
                    <span className="muted small" title={k.hata}>{" "}
                      {String(k.hata).slice(0, 40)}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>

    <div className="hy-panel" style={{ padding: 24, border: "1px solid #FCA5A5", background: "#FEF2F2" }}>
      <h3 style={{ marginTop: 0, color: "#991B1B" }}>Sistem Sıfırlama (Reset)</h3>
      <p style={{ fontSize: "13.5px", color: "#7F1D1D", marginBottom: 16 }}>
        Tüm mülkleri, kiracıları, sözleşmeleri, kira ödemelerini, senetleri, giderleri, bakım kayıtlarını ve belgeleri siler. Bu işlem geri alınamaz!
      </p>
      <button
        className="hy-btn danger"
        onClick={async () => {
          if (confirm("Tüm kayıtları silmek istediğinizden emin misiniz? Bu işlem geri alınamaz!")) {
            try {
              await window.storage.set(STORAGE_KEYS.properties, JSON.stringify([]));
              await window.storage.set(STORAGE_KEYS.people, JSON.stringify([]));
              await window.storage.set(STORAGE_KEYS.contracts, JSON.stringify([]));
              await window.storage.set(STORAGE_KEYS.payments, JSON.stringify([]));
              await window.storage.set(STORAGE_KEYS.promissoryNotes, JSON.stringify([]));
              await window.storage.set(STORAGE_KEYS.expenses, JSON.stringify([]));
              await window.storage.set(STORAGE_KEYS.maintenance, JSON.stringify([]));
              await window.storage.set(STORAGE_KEYS.documents, JSON.stringify([]));
              
              setProperties([]);
              setPeople([]);
              setContracts([]);
              setPayments([]);
              setPromissoryNotes([]);
              setExpenses([]);
              setMaintenance([]);
              setDocuments([]);
              
              alert("Tüm kayıtlar silindi. Uygulama boş bir portföyle devam ediyor.");
            } catch (err) {
              console.error(err);
              alert("Sıfırlama sırasında bir hata oluştu.");
            }
          }
        }}
      >
        <RefreshCw size={16} /> Tüm Verileri ve Ayarları Sıfırla (Reset)
      </button>
    </div>
  </>
  );
}
