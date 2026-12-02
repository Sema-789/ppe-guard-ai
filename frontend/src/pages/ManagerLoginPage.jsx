import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";

export default function ManagerOverviewPage() {
  const [summary, setSummary] = useState({
    totalScans: 0,
    allowedCount: 0,
    rejectedCount: 0,
    complianceText: "%0",
    recentScans: [],
  });

  useEffect(() => {
    let logs = [];
    try {
      logs = JSON.parse(localStorage.getItem("ppe_scan_logs") || "[]");
    } catch {
      logs = [];
    }

    const total = logs.length;
    const allowed = logs.filter(
      (item) => item.approved || item.status === "İzin Verildi"
    ).length;
    const rejected = total - allowed;

    const rate =
      total > 0
        ? `%${((allowed / total) * 100).toFixed(1).replace(".", ",")}`
        : "%0";

    setSummary({
      totalScans: total,
      allowedCount: allowed,
      rejectedCount: rejected,
      complianceText: rate,
      recentScans: logs.slice(0, 8),
    });
  }, []);

  return (
    <div className="ppe-shell">
      <Sidebar mode="manager" />

      <main className="ppe-main">
        <div className="ppe-header-row">
          <div>
            <h1 className="ppe-title">Genel Bakış</h1>
            <p className="ppe-subtitle">
              PPE Guard AI / Güvenlik Yönetim Platformu
            </p>
          </div>
          <div className="ppe-online">
            <span className="ppe-online-dot" />
            Sistem Çevrimiçi
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 18,
            marginTop: 24,
          }}
        >
          <div className="ppe-card">
            <div style={{ fontSize: 12, color: "#9ca3af" }}>Toplam Tarama</div>
            <div style={{ fontSize: 30, fontWeight: 700, marginTop: 8 }}>
              {summary.totalScans}
            </div>
            <div style={{ fontSize: 12, color: "#10b981", marginTop: 8 }}>
              Yapılan sınaq sayı
            </div>
          </div>

          <div className="ppe-card">
            <div style={{ fontSize: 12, color: "#9ca3af" }}>Uyumluluk Oranı</div>
            <div style={{ fontSize: 30, fontWeight: 700, marginTop: 8 }}>
              {summary.complianceText}
            </div>
            <div style={{ fontSize: 12, color: "#10b981", marginTop: 8 }}>
              İzin verilen: {summary.allowedCount} / {summary.totalScans}
            </div>
          </div>

          <div className="ppe-card">
            <div style={{ fontSize: 12, color: "#9ca3af" }}>Reddedilen / İhlal</div>
            <div style={{ fontSize: 30, fontWeight: 700, marginTop: 8 }}>
              {summary.rejectedCount}
            </div>
            <div
              style={{
                fontSize: 12,
                color: summary.rejectedCount > 0 ? "#f87171" : "#9ca3af",
                marginTop: 8,
              }}
            >
              Ekipman eksikliği nedeniyle reddedilen
            </div>
          </div>
        </div>

        <div className="ppe-card" style={{ marginTop: 22 }}>
          <h2 style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 700 }}>
            Son Sınaq Kayıtları
          </h2>

          {summary.recentScans.length === 0 ? (
            <p style={{ fontSize: 13, color: "#9ca3af", margin: 0 }}>
              Hələ heç bir sınaq edilməyib. Canlı Kontrol səhifəsindən yoxlama edəndə nəticələr burada görünəcək.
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
                    <th style={{ padding: "10px 12px" }}>Saat</th>
                    <th style={{ padding: "10px 12px" }}>Personel</th>
                    <th style={{ padding: "10px 12px" }}>Ekipman</th>
                    <th style={{ padding: "10px 0 10px 12px" }}>Sonuç</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.recentScans.map((row) => {
                    const ok = row.approved || row.status === "İzin Verildi";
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
                          {row.workerName || "Ahmet Yılmaz"}
                        </td>
                        <td style={{ padding: "12px" }}>
                          {row.equipmentSummary}
                        </td>
                        <td
                          style={{
                            padding: "12px 0 12px 12px",
                            fontWeight: 600,
                            color: ok ? "#10b981" : "#f87171",
                          }}
                        >
                          {row.status}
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