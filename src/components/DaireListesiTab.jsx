import React, { useState, useMemo } from "react";
import { getApartmentType } from "../constants/apartmentTypes";

// --- Yerel Yardımcı Fonksiyonlar ---
const fmtDate = (d) => {
  if (!d) return "—";
  const dt = new Date(d);
  return Number.isNaN(dt.getTime()) ? "—" : dt.toLocaleDateString("tr-TR");
};

const daysUntil = (d) => {
  if (!d) return null;
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return null;
  const today = new Date();
  dt.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  return Math.round((dt - today) / 86400000);
};

const fmtMoney = (n) => {
  const num = Number(n) || 0;
  return num > 0
    ? num.toLocaleString("tr-TR", { maximumFractionDigits: 0 }) + " ₺"
    : "—";
};

const initials = (name) =>
  (name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("") || "—";

// --- Alan Okuyucular (Mevcut yapı ile uyumlu) ---
const getBlockName = (prop) =>
  prop?.block || prop?.blok || prop?.building || "Genel";

const getUnitLabel = (prop) =>
  prop?.unitNo || prop?.daireNo || prop?.unit_code || prop?.no || prop?.name || prop?.id || "Daire";

const getStatusLabel = (prop) =>
  prop?.status ||
  prop?.durum ||
  (prop?.tenantId || prop?.kiraciId ? "Kiracılı" : "Boş");

const getRentAmount = (prop) =>
  Number(prop?.rent || prop?.kiraBedeli || prop?.monthlyRent || 0);

const getEndDate = (prop) =>
  prop?.contractEnd || prop?.bitisTarihi || prop?.endDate || null;

const isOccupiedStatus = (statusLabel) => {
  const s = (statusLabel || "").toLowerCase();
  return s.includes("kiracı") || s.includes("dolu") || s.includes("occupied");
};

// --- Stil Sabitleri ---
const styles = {
  container: {
    display: "flex",
    flexDirection: "column",
    gap: "18px",
    fontFamily:
      'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    color: "#0f172a",
  },
  kpiGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
    gap: "14px",
  },
  kpiCard: {
    backgroundColor: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    padding: "16px",
    boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04)",
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },
  kpiHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "8px",
  },
  kpiTitle: {
    fontSize: "12px",
    fontWeight: 600,
    color: "#64748b",
    textTransform: "uppercase",
    letterSpacing: "0.04em",
  },
  kpiBadgeIcon: {
    width: "30px",
    height: "30px",
    borderRadius: "8px",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "14px",
    fontWeight: 700,
  },
  kpiValue: {
    fontSize: "24px",
    fontWeight: 700,
    color: "#0f172a",
    lineHeight: 1.2,
  },
  kpiSub: {
    fontSize: "12px",
    color: "#64748b",
    display: "flex",
    alignItems: "center",
    gap: "6px",
  },
  toolbar: {
    backgroundColor: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    padding: "12px 14px",
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "10px",
    boxShadow: "0 1px 2px rgba(15, 23, 42, 0.03)",
  },
  filterGroup: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: "10px",
    flex: "1 1 auto",
  },
  select: {
    padding: "9px 12px",
    borderRadius: "8px",
    border: "1px solid #cbd5e1",
    backgroundColor: "#f8fafc",
    color: "#1e293b",
    fontSize: "13px",
    fontWeight: 500,
    cursor: "pointer",
    outline: "none",
  },
  searchInput: {
    padding: "9px 12px",
    borderRadius: "8px",
    border: "1px solid #cbd5e1",
    backgroundColor: "#ffffff",
    color: "#0f172a",
    fontSize: "13px",
    minWidth: "230px",
    flex: "1 1 230px",
    maxWidth: "340px",
    outline: "none",
  },
  resetBtn: {
    padding: "8px 12px",
    borderRadius: "8px",
    border: "1px solid #e2e8f0",
    backgroundColor: "#f1f5f9",
    color: "#334155",
    fontSize: "12px",
    fontWeight: 600,
    cursor: "pointer",
  },
  resultCount: {
    fontSize: "12px",
    color: "#64748b",
    fontWeight: 500,
  },
  tableWrapper: {
    backgroundColor: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    overflowX: "auto",
    boxShadow: "0 1px 3px rgba(15, 23, 42, 0.04)",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    textAlign: "left",
    fontSize: "13.5px",
  },
  th: {
    padding: "12px 14px",
    fontSize: "11.5px",
    fontWeight: 700,
    color: "#475569",
    textTransform: "uppercase",
    letterSpacing: "0.04em",
    backgroundColor: "#f8fafc",
    borderBottom: "1px solid #e2e8f0",
    whiteSpace: "nowrap",
  },
  td: {
    padding: "12px 14px",
    borderBottom: "1px solid #f1f5f9",
    verticalAlign: "middle",
    color: "#1e293b",
  },
  avatar: {
    width: "30px",
    height: "30px",
    borderRadius: "9999px",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "11px",
    fontWeight: 700,
    flexShrink: 0,
  },
  deleteBtn: {
    padding: "6px 10px",
    borderRadius: "7px",
    border: "1px solid #fecaca",
    backgroundColor: "#fff5f5",
    color: "#b91c1c",
    fontSize: "12px",
    fontWeight: 600,
    cursor: "pointer",
    whiteSpace: "nowrap",
  },
  confirmDeleteBtn: {
    padding: "6px 10px",
    borderRadius: "7px",
    border: "1px solid #dc2626",
    backgroundColor: "#dc2626",
    color: "#ffffff",
    fontSize: "12px",
    fontWeight: 600,
    cursor: "pointer",
    whiteSpace: "nowrap",
  },
  cancelBtn: {
    padding: "6px 8px",
    borderRadius: "7px",
    border: "1px solid #cbd5e1",
    backgroundColor: "#ffffff",
    color: "#475569",
    fontSize: "12px",
    fontWeight: 500,
    cursor: "pointer",
    marginLeft: "6px",
  },
};

export default function DaireListesiTab({
  properties = [],
  people = [],
  contracts = [],
  setProperties,
}) {
  // --- State ---
  const [blokFiltre, setBlokFiltre] = useState("Tümü");
  const [durumFiltre, setDurumFiltre] = useState("Tümü");
  const [tipFiltre, setTipFiltre] = useState("Tümü");
  const [arama, setArama] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  // --- Lookup Maps ---
  const peopleById = useMemo(() => {
    const map = new Map();
    (people || []).forEach((p) => {
      if (p?.id != null) map.set(String(p.id), p);
    });
    return map;
  }, [people]);

  const activeContractByPropId = useMemo(() => {
    const map = new Map();
    (contracts || []).forEach((c) => {
      const propId = c?.propertyId ?? c?.daireId ?? c?.unitId;
      if (propId != null && !map.has(String(propId))) {
        map.set(String(propId), c);
      }
    });
    return map;
  }, [contracts]);

  // --- Derived Options ---
  const bloklar = useMemo(() => {
    const set = new Set(["Tümü"]);
    (properties || []).forEach((p) => set.add(getBlockName(p)));
    return Array.from(set);
  }, [properties]);

  const durumlar = useMemo(() => {
    const set = new Set(["Tümü"]);
    (properties || []).forEach((p) => set.add(getStatusLabel(p)));
    return Array.from(set);
  }, [properties]);

  const daireTipleri = useMemo(() => {
    const set = new Set(["Tümü"]);
    (properties || []).forEach((p) => {
      const t = getApartmentType(p?.apartmentType);
      if (t) set.add(t.name);
    });
    return Array.from(set);
  }, [properties]);

  // --- Filtered List ---
  const filteredProperties = useMemo(() => {
    const q = arama.trim().toLowerCase();
    return (properties || []).filter((p) => {
      const blok = getBlockName(p);
      const durum = getStatusLabel(p);
      const t = getApartmentType(p?.apartmentType);
      const tipAd = t ? t.name : "";

      if (blokFiltre !== "Tümü" && blok !== blokFiltre) return false;
      if (durumFiltre !== "Tümü" && durum !== durumFiltre) return false;
      if (tipFiltre !== "Tümü" && tipAd !== tipFiltre) return false;

      if (!q) return true;

      const tenantId =
        p?.tenantId ??
        p?.kiraciId ??
        activeContractByPropId.get(String(p?.id))?.tenantId;
      const person = peopleById.get(String(tenantId));
      const tenantName = person?.name || person?.adSoyad || "";
      const searchable =
        `${getUnitLabel(p)} ${blok} ${durum} ${tenantName} ${tipAd}`.toLowerCase();
      return searchable.includes(q);
    });
  }, [properties, blokFiltre, durumFiltre, tipFiltre, arama, peopleById, activeContractByPropId]);

  // --- KPI Calculations ---
  const kpiData = useMemo(() => {
    const list = properties || [];
    const total = list.length;
    const occupied = list.filter((p) =>
      isOccupiedStatus(getStatusLabel(p))
    ).length;
    const vacant = Math.max(0, total - occupied);
    const totalRent = list.reduce((acc, p) => {
      const contract = activeContractByPropId.get(String(p?.id));
      const amount = Number(
        contract?.rent ?? contract?.kiraBedeli ?? getRentAmount(p) ?? 0
      );
      return acc + (Number.isNaN(amount) ? 0 : amount);
    }, 0);
    const occupancyRate =
      total > 0 ? ((occupied / total) * 100).toFixed(1) : "0.0";

    return { total, occupied, vacant, totalRent, occupancyRate };
  }, [properties, activeContractByPropId]);

  const hasActiveFilters =
    blokFiltre !== "Tümü" || durumFiltre !== "Tümü" || tipFiltre !== "Tümü" || arama.trim() !== "";

  const handleResetFilters = () => {
    setBlokFiltre("Tümü");
    setDurumFiltre("Tümü");
    setTipFiltre("Tümü");
    setArama("");
  };

  const handleRemoveProperty = (id) => {
    if (typeof setProperties !== "function") return;
    setProperties((prev) => (prev || []).filter((item) => item?.id !== id));
    setConfirmDeleteId(null);
  };

  const renderStatusPill = (statusText) => {
    const occupied = isOccupiedStatus(statusText);
    return (
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "6px",
          padding: "4px 10px",
          borderRadius: "9999px",
          fontSize: "12px",
          fontWeight: 600,
          backgroundColor: occupied ? "#dcfce7" : "#f1f5f9",
          color: occupied ? "#15803d" : "#475569",
          border: `1px solid ${occupied ? "#bbf7d0" : "#e2e8f0"}`,
        }}
      >
        <span
          style={{
            width: "6px",
            height: "6px",
            borderRadius: "9999px",
            backgroundColor: occupied ? "#16a34a" : "#94a3b8",
          }}
        />
        {statusText}
      </span>
    );
  };

  const renderRemainingBadge = (remDays) => {
    if (remDays === null || remDays === undefined) return null;

    if (remDays < 0) {
      return (
        <span
          style={{
            display: "inline-block",
            padding: "2px 8px",
            borderRadius: "6px",
            fontSize: "11px",
            fontWeight: 600,
            backgroundColor: "#fee2e2",
            color: "#b91c1c",
          }}
        >
          {Math.abs(remDays)} gün geçti
        </span>
      );
    }

    if (remDays <= 30) {
      return (
        <span
          style={{
            display: "inline-block",
            padding: "2px 8px",
            borderRadius: "6px",
            fontSize: "11px",
            fontWeight: 600,
            backgroundColor: "#fef3c7",
            color: "#b45309",
          }}
        >
          {remDays} gün kaldı
        </span>
      );
    }

    return (
      <span
        style={{
          display: "inline-block",
          padding: "2px 8px",
          borderRadius: "6px",
          fontSize: "11px",
          fontWeight: 500,
          backgroundColor: "#f1f5f9",
          color: "#475569",
        }}
      >
        {remDays} gün
      </span>
    );
  };

  const canDelete = typeof setProperties === "function";

  return (
    <div style={styles.container}>
      {/* --- KPI Kartları --- */}
      <div style={styles.kpiGrid}>
        <div style={styles.kpiCard}>
          <div style={styles.kpiHeader}>
            <span style={styles.kpiTitle}>Toplam Daire</span>
            <span
              style={{
                ...styles.kpiBadgeIcon,
                backgroundColor: "#eff6ff",
                color: "#2563eb",
              }}
            >
              #
            </span>
          </div>
          <div style={styles.kpiValue}>{kpiData.total}</div>
          <div style={styles.kpiSub}>Kayıtlı bağımsız bölüm</div>
        </div>

        <div style={styles.kpiCard}>
          <div style={styles.kpiHeader}>
            <span style={styles.kpiTitle}>Kiracılı / Doluluk</span>
            <span
              style={{
                ...styles.kpiBadgeIcon,
                backgroundColor: "#ecfdf5",
                color: "#059669",
              }}
            >
              %
            </span>
          </div>
          <div style={styles.kpiValue}>
            {kpiData.occupied}{" "}
            <span
              style={{
                fontSize: "14px",
                fontWeight: 600,
                color: "#059669",
              }}
            >
              (%{kpiData.occupancyRate})
            </span>
          </div>
          <div
            style={{
              width: "100%",
              height: "6px",
              borderRadius: "9999px",
              backgroundColor: "#e2e8f0",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${Math.min(100, Number(kpiData.occupancyRate) || 0)}%`,
                height: "100%",
                backgroundColor: "#10b981",
                borderRadius: "9999px",
                transition: "width 0.25s ease",
              }}
            />
          </div>
        </div>

        <div style={styles.kpiCard}>
          <div style={styles.kpiHeader}>
            <span style={styles.kpiTitle}>Boş Daire</span>
            <span
              style={{
                ...styles.kpiBadgeIcon,
                backgroundColor: "#f8fafc",
                color: "#475569",
              }}
            >
              ○
            </span>
          </div>
          <div style={styles.kpiValue}>{kpiData.vacant}</div>
          <div style={styles.kpiSub}>Kiralamaya müsait daire</div>
        </div>

        <div style={styles.kpiCard}>
          <div style={styles.kpiHeader}>
            <span style={styles.kpiTitle}>Aylık Kira Toplamı</span>
            <span
              style={{
                ...styles.kpiBadgeIcon,
                backgroundColor: "#eef2ff",
                color: "#4f46e5",
              }}
            >
              ₺
            </span>
          </div>
          <div style={styles.kpiValue}>{fmtMoney(kpiData.totalRent)}</div>
          <div style={styles.kpiSub}>Aktif sözleşme / kira bazlı</div>
        </div>
      </div>

      {/* --- Filtre & Arama Çubuğu --- */}
      <div style={styles.toolbar}>
        <div style={styles.filterGroup}>
          <select
            value={blokFiltre}
            onChange={(e) => setBlokFiltre(e.target.value)}
            aria-label="Blok Filtresi"
            style={styles.select}
          >
            {bloklar.map((b) => (
              <option key={b} value={b}>
                {b === "Tümü" ? "Tüm Bloklar" : `${b} Blok`}
              </option>
            ))}
          </select>

          <select
            value={tipFiltre}
            onChange={(e) => setTipFiltre(e.target.value)}
            aria-label="Daire Tipi Filtresi"
            style={styles.select}
          >
            {daireTipleri.map((t) => (
              <option key={t} value={t}>
                {t === "Tümü" ? "Tüm Tipler" : t}
              </option>
            ))}
          </select>

          <select
            value={durumFiltre}
            onChange={(e) => setDurumFiltre(e.target.value)}
            aria-label="Durum Filtresi"
            style={styles.select}
          >
            {durumlar.map((d) => (
              <option key={d} value={d}>
                {d === "Tümü" ? "Tüm Durumlar" : d}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={arama}
            onChange={(e) => setArama(e.target.value)}
            placeholder="Daire no, blok veya kiracı ara..."
            aria-label="Daire veya kiracı ara"
            style={styles.searchInput}
          />

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              style={styles.resetBtn}
            >
              Temizle
            </button>
          )}
        </div>

        <div style={styles.resultCount}>
          <strong>{filteredProperties.length}</strong> /{" "}
          {(properties || []).length} kayıt gösteriliyor
        </div>
      </div>

      {/* --- Daire Tablosu --- */}
      <div style={styles.tableWrapper}>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>Daire</th>
              <th style={styles.th}>Tip / m²</th>
              <th style={styles.th}>Blok</th>
              <th style={styles.th}>Durum</th>
              <th style={styles.th}>Kiracı</th>
              <th style={styles.th}>Aylık Kira</th>
              <th style={styles.th}>Bitiş / Kalan Süre</th>
              {canDelete && (
                <th style={{ ...styles.th, textAlign: "right" }}>İşlem</th>
              )}
            </tr>
          </thead>
          <tbody>
            {filteredProperties.length === 0 ? (
              <tr>
                <td
                  colSpan={canDelete ? 8 : 7}
                  style={{
                    padding: "36px 16px",
                    textAlign: "center",
                    color: "#64748b",
                  }}
                >
                  <div style={{ fontWeight: 600, marginBottom: "4px" }}>
                    Gösterilecek daire kaydı bulunamadı
                  </div>
                  <div style={{ fontSize: "12.5px" }}>
                    Filtre kriterlerini değiştirmeyi veya arama ifadesini
                    temizlemeyi deneyin.
                  </div>
                </td>
              </tr>
            ) : (
              filteredProperties.map((prop, idx) => {
                const contract = activeContractByPropId.get(String(prop?.id));
                const tenantId =
                  prop?.tenantId ?? prop?.kiraciId ?? contract?.tenantId;
                const person = peopleById.get(String(tenantId));
                const tenantName = person?.name || person?.adSoyad || "—";
                const hasTenant = tenantName !== "—";
                const rentVal =
                  contract?.rent ?? contract?.kiraBedeli ?? getRentAmount(prop);
                const endDate =
                  contract?.endDate ?? contract?.bitisTarihi ?? getEndDate(prop);
                const remDays = daysUntil(endDate);
                const statusText = getStatusLabel(prop);
                const aptType = getApartmentType(prop?.apartmentType);
                const tipLabel = aptType ? `${aptType.name} (${aptType.netM2} m²)` : "—";
                const rowKey = prop?.id ?? idx;
                const isConfirmingDelete = confirmDeleteId === rowKey;

                return (
                  <tr
                    key={rowKey}
                    style={{
                      backgroundColor: idx % 2 === 0 ? "#ffffff" : "#fcfcfd",
                    }}
                  >
                    <td
                      style={{
                        ...styles.td,
                        fontWeight: 700,
                        color: "#0f172a",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {getUnitLabel(prop)}
                    </td>

                    <td style={{ ...styles.td, whiteSpace: "nowrap" }}>
                      <span
                        style={{
                          padding: "3px 8px",
                          borderRadius: "6px",
                          backgroundColor: "#f1f5f9",
                          color: "#334155",
                          fontSize: "12px",
                          fontWeight: 600,
                        }}
                      >
                        {tipLabel}
                      </span>
                    </td>

                    <td style={{ ...styles.td, whiteSpace: "nowrap" }}>
                      <span
                        style={{
                          padding: "3px 8px",
                          borderRadius: "6px",
                          backgroundColor: "#f1f5f9",
                          color: "#334155",
                          fontSize: "12px",
                          fontWeight: 600,
                        }}
                      >
                        {getBlockName(prop)}
                      </span>
                    </td>

                    <td style={{ ...styles.td, whiteSpace: "nowrap" }}>
                      {renderStatusPill(statusText)}
                    </td>

                    <td style={styles.td}>
                      <div
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "9px",
                        }}
                      >
                        <span
                          style={{
                            ...styles.avatar,
                            backgroundColor: hasTenant ? "#e0e7ff" : "#f1f5f9",
                            color: hasTenant ? "#3730a3" : "#64748b",
                          }}
                        >
                          {initials(tenantName)}
                        </span>
                        <span
                          style={{
                            fontWeight: hasTenant ? 500 : 400,
                            color: hasTenant ? "#0f172a" : "#94a3b8",
                          }}
                        >
                          {tenantName}
                        </span>
                      </div>
                    </td>

                    <td
                      style={{
                        ...styles.td,
                        fontWeight: 600,
                        fontVariantNumeric: "tabular-nums",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {fmtMoney(rentVal)}
                    </td>

                    <td style={{ ...styles.td, whiteSpace: "nowrap" }}>
                      {endDate ? (
                        <div
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "8px",
                          }}
                        >
                          <span>{fmtDate(endDate)}</span>
                          {renderRemainingBadge(remDays)}
                        </div>
                      ) : (
                        <span style={{ color: "#94a3b8" }}>—</span>
                      )}
                    </td>

                    {canDelete && (
                      <td
                        style={{
                          ...styles.td,
                          textAlign: "right",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {isConfirmingDelete ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleRemoveProperty(prop?.id)}
                              style={styles.confirmDeleteBtn}
                            >
                              Onayla
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              style={styles.cancelBtn}
                            >
                              İptal
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(rowKey)}
                            style={styles.deleteBtn}
                          >
                            Sil
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}