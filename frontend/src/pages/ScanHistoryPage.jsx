import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import {
  fetchScans,
  updateScanRecord,
  deleteScanRecord,
} from "../api/scansApi";

export default function ScanHistoryPage() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [source, setSource] = useState("local");
  const [loading, setLoading] = useState(true);

  async function loadHistory() {
    setLoading(true);
    const result = await fetchScans();
    setRows(result.items);
    setSource(result.source);
    setLoading(false);
  }

  useEffect(() => {
    loadHistory();
  }, []);

  async function handleToggleStatus(row) {
    const nextApproved = !row.approved;
    const nextStatus = nextApproved ? "İzin Verildi" : "Reddedildi";
    const nextSummary = nextApproved
      ? "Baret + Yelek"
      : row.equipmentSummary === "Baret + Yelek"
      ? "Baret Eksik"
      : row.equipmentSummary;

    setRows((prev) =>
      prev.map((item) =>
        String(item.id) === String(row.id)
          ? {
              ...item,
              approved: nextApproved,
              status: nextStatus,
              equipmentSummary: nextSummary,
            }
          : item
      )
    );

    await updateScanRecord(row.id, {
      approved: nextApproved,
      status: nextStatus,
      equipment_summary: nextSummary,
    });
  }

  async function handleDelete(id) {
    setRows((prev) => prev.filter((item) => String(item.id) !== String(id)));
    await deleteScanRecord(id);
  }

  const totalCount = rows.length;
  const approvedCount = rows.filter(
    (r) => r.approved || r.status === "İzin Verildi"
  ).length;
  const rejectedCount = Math.max(0, totalCount - approvedCount);
  const successRate =
    totalCount > 0
      ? ((approvedCount / totalCount) * 100).toFixed(1).replace(".", ",")
      : "0,0";

  return (
    <div className="ppe-shell">
      <Sidebar mode="worker" />

      <main className="ppe-main">
        <div className="ppe-header-row">
          <div>
            <h1 className="ppe-title">Giriş Geçmişim</h1>
            <p className="ppe-subtitle">
              PPE Guard AI / Güvenlik Yönetim Platformu
            </p>
          </div>
          <div className="ppe-online">
            <span className="ppe-online-dot" />
            {source === "backend" ? "DB Bağlı (CRUD)" : "Sistem Çevrimiçi"}
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate("/worker/live")}
          className="ppe-back-btn"
        >
          ← Geri
        </button>

        {/* Statistika Kartları */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: 14,
            marginTop: 18,
          }}
        >
          <div className="ppe-card">
            <div style={{ fontSize: 12, color: "#9ca3af" }}>Toplam Kontrol</div>
            <div style={{ fontSize: 28, fontWeight: 700, marginTop: 6 }}>
              {totalCount}
            </div>
            <div style={{ fontSize: 12, color: "#6b7280", marginTop: 4 }}>
              Son 30 gün
            </div>
          </div>

          <div className="ppe-card">
            <div style={{ fontSize: 12, color: "#9ca3af" }}>İzin Verilen</div>
            <div
              style={{
                fontSize: 28,
                fontWeight: 700,
                marginTop: 6,
                color: "#10b981",
              }}
            >
              {approvedCount}
            </div>
            <div style={{ fontSize: 12, color: "#10b981", marginTop: 4 }}>
              %{successRate} başarı oranı
            </div>
          </div>

          <div className="ppe-card">
            <div style={{ fontSize: 12, color: "#9ca3af" }}>Reddedilen</div>
            <div
              style={{
                fontSize: 28,
                fontWeight: 700,
                marginTop: 6,
                color: "#f87171",
              }}
            >
              {rejectedCount}
            </div>
            <div style={{ fontSize: 12, color: "#f87171", marginTop: 4 }}>
              Ekipman eksikliği
            </div>
          </div>
        </div>

        {/* Son Giriş Kayıtları */}
        <div className="ppe-card" style={{ marginTop: 18 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 16,
            }}
          >
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
              Son Giriş Kayıtları
            </h2>
            <button
              type="button"
              onClick={loadHistory}
              style={{
                padding: "6px 12px",
                borderRadius: 8,
                border: "1px solid rgba(255,255,255,0.12)",
                background: "#172030",
                color: "#e5e7eb",
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              Yenile
            </button>
          </div>

          {loading ? (
            <p style={{ fontSize: 13, color: "#9ca3af" }}>Yükleniyor...</p>
          ) : rows.length === 0 ? (
            <p style={{ fontSize: 13, color: "#9ca3af" }}>
              Henüz kayıt bulunmuyor.
            </p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  fontSize: 13,
                  textAlign: "left",
                }}
              >
                <thead>
                  <tr
                    style={{
                      borderBottom: "1px solid rgba(255,255,255,0.08)",
                      color: "#9ca3af",
                      fontSize: 12,
                    }}
                  >
                    <th style={{ padding: "10px 12px 10px 0" }}>Tarih</th>
                    <th style={{ padding: "10px 12px" }}>Giriş Saati</th>
                    <th style={{ padding: "10px 12px" }}>Ekipman Durumu</th>
                    <th style={{ padding: "10px 12px" }}>Sonuç</th>
                    <th style={{ padding: "10px 0 10px 12px" }}>İşlemler</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const isAllowed =
                      row.approved || row.status === "İzin Verildi";
                    return (
                      <tr
                        key={row.id}
                        style={{
                          borderBottom: "1px solid rgba(255,255,255,0.05)",
                        }}
                      >
                        <td style={{ padding: "12px 12px 12px 0" }}>{row.date}</td>
                        <td style={{ padding: "12px" }}>{row.time}</td>
                        <td style={{ padding: "12px" }}>
                          {row.equipmentSummary}
                        </td>
                        <td
                          style={{
                            padding: "12px",
                            fontWeight: 600,
                            color: isAllowed ? "#10b981" : "#f87171",
                          }}
                        >
                          {row.status}
                        </td>
                        <td
                          style={{
                            padding: "12px 0 12px 12px",
                            display: "flex",
                            gap: 8,
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(row)}
                            style={{
                              padding: "5px 10px",
                              borderRadius: 6,
                              border: "1px solid rgba(16,185,129,0.35)",
                              background: "rgba(16,185,129,0.12)",
                              color: "#34d399",
                              fontSize: 11,
                              cursor: "pointer",
                            }}
                          >
                            Durum Değiştir
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(row.id)}
                            style={{
                              padding: "5px 10px",
                              borderRadius: 6,
                              border: "1px solid rgba(239,68,68,0.35)",
                              background: "rgba(239,68,68,0.12)",
                              color: "#fca5a5",
                              fontSize: 11,
                              cursor: "pointer",
                            }}
                          >
                            Sil
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}