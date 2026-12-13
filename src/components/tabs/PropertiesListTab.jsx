import React from "react";
import { Building2, Pencil, Plus } from "lucide-react";
import PropertyWizardModal from "./PropertyWizardModal";

export default function PropertiesListTab({
  wizardOpen,
  wizardDraft,
  setWizardDraft,
  editingProperty,
  closeWizard,
  Modal,
  Field,
  finishWizard,
  properties,
  propertyStatusFilter,
  setPropertyStatusFilter,
  propertyStatus,
  activeContractOf,
  setSelectedPropertyId,
  setPropertyDetailTab,
  fmtMoney,
  people,
  fmtDate,
  openWizard,
}) {
const filtered = properties.filter(
  (p) =>
    propertyStatusFilter === "Tümü" ||
    propertyStatus(p.id) === propertyStatusFilter
);
return (
  <>
    <div className="hy-topbar">
      <div>
        <h1 className="hy-page-title">Mülklerim</h1>
        <p className="hy-page-sub">{properties.length} kayıtlı mülk</p>
      </div>
      <div className="hy-toolbar-right">
        <select
          value={propertyStatusFilter}
          onChange={(e) => setPropertyStatusFilter(e.target.value)}
        >
          <option>Tümü</option>
          <option>Kirada</option>
          <option>Boşta</option>
        </select>
      </div>
    </div>
    {filtered.length === 0 ? (
      <p className="hy-empty">Henüz mülk eklenmedi.</p>
    ) : (
      <div className="hy-property-grid">
        {filtered.map((p) => {
          const active = activeContractOf(p.id);
          const status = propertyStatus(p.id);
          return (
            <div
              key={p.id}
              className="hy-property-card"
              onClick={() => {
                setSelectedPropertyId(p.id);
                setPropertyDetailTab("odeme_akisi");
              }}
            >
              <div className="hy-property-img">
                {p.photos && p.photos[0] ? (
                  <img src={p.photos[0]} alt="" />
                ) : (
                  <Building2 size={30} />
                )}
                <span
                  className={
                    "hy-status-badge " +
                    (status === "Kirada" ? "good" : "neutral")
                  }
                >
                  {status}
                </span>
              </div>
              <div className="hy-property-body">
                <div className="hy-property-title">
                  {p.tasinmazNo}{" "}
                  {p.ad && <span className="muted">· {p.ad}</span>}
                </div>
                <div className="hy-property-addr">
                  {[p.ilce, p.il].filter(Boolean).join(", ") || "Adres yok"}
                </div>
                <div
                  className="hy-property-meta"
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center"
                  }}
                >
                  <span>
                    <strong>
                      {active ? fmtMoney(active.rentAmount) : "Boş"}
                    </strong>
                    {active && (
                      <div className="muted small" style={{ marginTop: 4, lineHeight: 1.5 }}>
                        {(people.find((k) => k.id === active.tenantId) || {}).name || "—"}
                        <br />
                        Başlangıç: {fmtDate(active.startDate)} · Yenileme: {fmtDate(active.endDate)}
                      </div>
                    )}
                  </span>
                  <button
                    className="hy-btn ghost sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      openWizard(p);
                    }}
                  >
                    <Pencil size={12} /> Düzenle
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    )}
    <button
      className="hy-fab"
      onClick={() => openWizard()}
      title="Mülk Ekle"
    >
      <Plus size={22} />
    </button>
    <PropertyWizardModal wizardOpen={wizardOpen} wizardDraft={wizardDraft} setWizardDraft={setWizardDraft} editingProperty={editingProperty} closeWizard={closeWizard} Modal={Modal} Field={Field} finishWizard={finishWizard} />
  </>
);
}
