import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";

export default function ReportingPage() {
  const navigate = useNavigate();
  const [project, setProject] = useState("Elazig Zone-A");
  const [logs, setLogs] = useState([]);
  const [exportedItems, setExportedItems] = useState([]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("ppe_scan_logs") || "[]");
      setLogs(Array.isArray(saved) ? saved : []);
    } catch {
      setLogs([]);
    }
  }, []);

  function handleExportPdf() {
    const today = new Date().toLocaleDateString("tr-TR").replaceAll("/", ".");
    const total = logs.length;
    const allowed = logs.filter(
      (x) => x.approved || x.status === "İzin Verildi"
    ).length;
    const rejected = total - allowed;

    const record = {
      id: Date.now(),
      name: `Sınaq Raporu (${total} Kontrol: ${allowed} İzin / ${rejected} Red)`,
      project,
      date: today,
      format: "PDF",
      status: "Hazır",
    };

    setExportedItems((prev) => [record, ...prev]);
    window.print();
  }

  return (
    <div className="ppe-shell">
      <Sidebar mode="manager" />

      <main className="ppe-main">
        <div className="ppe-header-row">
          <div>
            <h1 className="ppe-title">Raporlama</h1>
            <p className="ppe-subtitle">
              PPE Guard AI / Güvenlik Yönetim Platformu
            </p>
          </div>
          <div className="ppe-online">
            <span className="ppe-online-dot" />
            Sistem Çevrimiçi
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate("/manager/overview")}
          className="ppe-back-btn"
        >
          ← Geri
        </button>

        <div className="ppe-card" style={{ marginTop: 18 }}>
          <h2 style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 700 }}>
            Sınaq Raporu Oluştur
          </h2>

          <div
            style={{
              display: "flex",
              gap: 14,
              alignItems: "flex-end",
              flexWrap: "wrap",
            }}
          >
            <div style={{ minWidth: 200 }}>
              <label
                style={{
                  display: "block",
                  fontSize: 12,
                  color: "#9ca3af",
                  marginBottom: 6,
                }}
              >
                Bölge / Saha
              </label>
              <select
                value={project}
                onChange={(e) => setProject(e.target.value)}
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  borderRadius: 8,
                  border: "1px solid rgba(255,255,255,0.1)",
                  background: "#0c1019",
                  color: "#ffffff",
                  fontSize: 13,
                }}
              >
                <option value="Elazig Zone-A">Elazig Zone-A</option>
                <option value="Elazig Zone-B">Elazig Zone-B</option>
                <option value="Elazig Zone-C">Elazig Zone-C</option>
              </select>
            </div>

            <div style={{ fontSize: 12, color: "#9ca3af", paddingBottom: 10 }}>
              Mevcut sınaq sayısı: <strong style={{ color: "#fff" }}>{logs.length}</strong>
            </div>

            <div style={{ marginLeft: "auto" }}>
              <button
                type="button"
                onClick={handleExportPdf}
                style={{
                  padding: "10px 16px",
                  borderRadius: 8,
                  border: "none",
                  background: "#ef4444",
                  color: "#ffffff",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                PDF Olarak Dışa Aktar
              </button>
            </div>
          </div>
        </div>

        <div className="ppe-card" style={{ marginTop: 20 }}>
          <h2 style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 700 }}>
            Oluşturulan Raporlar
          </h2>

          {exportedItems.length === 0 ? (
            <p style={{ fontSize: 13, color: "#9ca3af", margin: 0 }}>
              Hələ heç bir hesabat yaradılmayıb.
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
                    <th style={{ padding: "10px 12px 10px 0" }}>Rapor Adı</th>
                    <th style={{ padding: "10px 12px" }}>Bölge</th>
                    <th style={{ padding: "10px 12px" }}>Tarih</th>
                    <th style={{ padding: "10px 12px" }}>Biçim</th>
                    <th style={{ padding: "10px 0 10px 12px" }}>Durum</th>
                  </tr>
                </thead>
                <tbody>
                  {exportedItems.map((rep) => (
                    <tr
                      key={rep.id}
                      style={{
                        borderBottom: "1px solid rgba(255,255,255,0.05)",
                      }}
                    >
                      <td style={{ padding: "12px 12px 12px 0" }}>{rep.name}</td>
                      <td style={{ padding: "12px" }}>{rep.project}</td>
                      <td style={{ padding: "12px" }}>{rep.date}</td>
                      <td style={{ padding: "12px" }}>{rep.format}</td>
                      <td
                        style={{
                          padding: "12px 0 12px 12px",
                          color: "#10b981",
                          fontWeight: 600,
                        }}
                      >
                        {rep.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}