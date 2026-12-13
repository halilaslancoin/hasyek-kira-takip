import { useState } from "react";
import { Plus, X } from "lucide-react";

function Field({ label, children }) {
  return (
    <label className="hy-field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div className="hy-modal-backdrop" onClick={onClose}>
      <div className="hy-modal" onClick={(e) => e.stopPropagation()}>
        <div className="hy-modal-head">
          <h3>{title}</h3>
          <button type="button" className="hy-modal-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="hy-modal-body">{children}</div>
      </div>
    </div>
  );
}

export default function BakimTab({
  properties = [],
  maintenance = [],
  onSaveMaintenance,
  onDeleteMaintenance,
  propertyDisplayName
}) {
  const [maintModalOpen, setMaintModalOpen] = useState(false);
  const [maintForm, setMaintForm] = useState({
    propertyId: "",
    category: "",
    service: "",
    description: "",
    technicianPhone: ""
  });

  const getPropertyLabel = (propertyId) => {
    const prop = properties.find((p) => p.id === propertyId);
    if (!prop) return "—";
    if (typeof propertyDisplayName === "function") return propertyDisplayName(prop);
    return `${prop.tasinmazNo || ""} ${prop.ad ? "· " + prop.ad : ""}`.trim() || "—";
  };

  const handleCreate = () => {
    if (!maintForm.propertyId) {
      alert("Lütfen mülk seçiniz!");
      return;
    }
    const record = {
      id:
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `mnt-${Date.now()}`,
      ...maintForm,
      date: new Date().toISOString().slice(0, 10)
    };
    if (typeof onSaveMaintenance === "function") {
      onSaveMaintenance(record);
    }
    setMaintModalOpen(false);
    setMaintForm({
      propertyId: "",
      category: "",
      service: "",
      description: "",
      technicianPhone: ""
    });
  };

  return (
    <>
      <div className="hy-topbar">
        <div>
          <h1 className="hy-page-title">Bakım & Onarım Yönetimi</h1>
          <p className="hy-page-sub">
            Mülklere ait arıza, tadilat ve teknik bakım talepleri.
          </p>
        </div>
        <button
          type="button"
          className="hy-btn primary"
          onClick={() => setMaintModalOpen(true)}
        >
          <Plus size={16} /> Yeni Bakım Talebi
        </button>
      </div>

      <div className="hy-panel" style={{ padding: 24 }}>
        {maintenance.length === 0 ? (
          <p className="hy-empty">Kayıtlı bakım veya onarım talebi yok.</p>
        ) : (
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: "13.5px"
            }}
          >
            <thead>
              <tr style={{ background: "#f8f9fa", textAlign: "left" }}>
                <th style={{ padding: 12 }}>Mülk</th>
                <th style={{ padding: 12 }}>Kategori</th>
                <th style={{ padding: 12 }}>Açıklama</th>
                <th style={{ padding: 12 }}>Teknisyen Tel</th>
                <th style={{ padding: 12, textAlign: "right" }}>İşlem</th>
              </tr>
            </thead>
            <tbody>
              {maintenance.map((m) => (
                <tr key={m.id} style={{ borderBottom: "1px solid #eee" }}>
                  <td style={{ padding: 12, fontWeight: 600 }}>
                    {getPropertyLabel(m.propertyId)}
                  </td>
                  <td style={{ padding: 12 }}>{m.category || "—"}</td>
                  <td style={{ padding: 12 }}>{m.description || "—"}</td>
                  <td style={{ padding: 12 }}>{m.technicianPhone || "—"}</td>
                  <td style={{ padding: 12, textAlign: "right" }}>
                    <button
                      type="button"
                      className="hy-btn danger sm"
                      onClick={() =>
                        typeof onDeleteMaintenance === "function" &&
                        onDeleteMaintenance(m.id)
                      }
                    >
                      Sil
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {maintModalOpen && (
        <Modal
          title="Yeni Bakım & Onarım Kaydı"
          onClose={() => setMaintModalOpen(false)}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <Field label="Mülk Seçin">
              <select
                value={maintForm.propertyId}
                onChange={(e) =>
                  setMaintForm({ ...maintForm, propertyId: e.target.value })
                }
              >
                <option value="">Mülk Seçin...</option>
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {getPropertyLabel(p.id)}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Bakım / Arıza Kategorisi">
              <select
                value={maintForm.category}
                onChange={(e) =>
                  setMaintForm({ ...maintForm, category: e.target.value })
                }
              >
                <option value="">Seçiniz...</option>
                <option>Tesisat / Su</option>
                <option>Elektrik / Aydınlatma</option>
                <option>Kombi / Isınma</option>
                <option>Boya / Badana</option>
                <option>Asansör / Ortak Alan</option>
                <option>Diğer</option>
              </select>
            </Field>

            <Field label="Açıklama">
              <input
                value={maintForm.description}
                onChange={(e) =>
                  setMaintForm({ ...maintForm, description: e.target.value })
                }
                placeholder="Arıza veya işlem detayları..."
              />
            </Field>

            <Field label="Teknisyen / Usta Telefonu">
              <input
                value={maintForm.technicianPhone}
                onChange={(e) =>
                  setMaintForm({
                    ...maintForm,
                    technicianPhone: e.target.value
                  })
                }
                placeholder="05..."
              />
            </Field>

            <div
              className="hy-modal-footer"
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginTop: 10
              }}
            >
              <button
                type="button"
                className="hy-btn ghost"
                onClick={() => setMaintModalOpen(false)}
              >
                İptal
              </button>
              <button
                type="button"
                className="hy-btn primary"
                onClick={handleCreate}
              >
                Kaydet
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}