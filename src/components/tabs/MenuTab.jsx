import React from "react";

export default function MenuTab({ NAV, goTab }) {
  return (
    <div className="hy-panel" style={{ padding: 24 }}>
      <h2>Tüm Modüller & Menü</h2>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 16,
          marginTop: 20
        }}
      >
        {NAV.filter((n) => n.id !== "menu").map((n) => {
          const IconComp = n.icon;
          return (
            <button
              key={n.id}
              onClick={() => goTab(n.id)}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 10,
                padding: 20,
                background: "#F9FAFB",
                border: "1px solid var(--border)",
                borderRadius: 12,
                cursor: "pointer",
                fontSize: "14px",
                fontWeight: "600"
              }}
            >
              <IconComp size={24} color="#E53935" />
              {n.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
