import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import api from "../api/client";

const EXPORTED_REPORTS_KEY = "ppe_exported_reports";

function collectAllScansFromStorage() {
  const rows = [];
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith("ppe_scan_logs")) continue;
      const parsed = JSON.parse(localStorage.getItem(key) || "[]");
      if (Array.isArray(parsed)) {
        rows.push(...parsed);
      }
    }
  } catch {
    // ignore storage errors
  }
  return rows;
}

function normalizeScanItem(item, idx = 0) {
  const approved = Boolean(
    item?.is_compliant ?? item?.approved ?? item?.status === "İzin Verildi"
  );
  const dt = item?.scanned_at ? new Date(item.scanned_at) : null;

  const date =
    item?.date ||
    (dt && !Number.isNaN(dt.getTime())
      ? dt.toLocaleDateString("tr-TR").replaceAll("/", ".")
      : "—");

  const time =
    item?.time ||
    (dt && !Number.isNaN(dt.getTime())
      ? dt.toTimeString().slice(0, 5)
      : "—");

  const workerName =
    item?.worker_name ||
    item?.workerName ||
    item?.name ||
    item?.username ||
    "Kayıtsız İşçi";

  const sicilNo = item?.sicil_no || item?.sicilNo || "—";

  const equipmentSummary =
    item?.equipment_summary ||
    item?.equipmentSummary ||
    (approved ? "Baret + Yelek" : "Baret ve Yelek Eksik");

  return {
    id: item?.id ?? `${date}-${time}-${workerName}-${idx}`,
    workerName,
    sicilNo,
    date,
    time,
    equipmentSummary,
    status: item?.status || (approved ? "İzin Verildi" : "Reddedildi"),
    approved,
  };
}

export default function ReportingPage() {
  const navigate = useNavigate();
  const [project, setProject] = useState("Elazig Zone-A");
  const [logs, setLogs] = useState([]);
  const [exportedItems, setExportedItems] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(EXPORTED_REPORTS_KEY) || "[]");
    } catch {
      return [];
    }
  });

  useEffect(() => {
    let active = true;

    async function loadLogs() {
      const localRows = collectAllScansFromStorage().map((item, idx) =>
        normalizeScanItem(item, idx)
      );
      if (active) setLogs(localRows);

      try {
        const res = await api.get("/detections/scans/");
        const remoteList = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.data?.results)
          ? res.data.results
          : [];
        const remoteRows = remoteList.map((item, idx) =>
          normalizeScanItem(item, idx)
        );
        const merged = [...remoteRows, ...localRows].filter(
          (row, index, arr) =>
            index === arr.findIndex((r) => String(r.id) === String(row.id))
        );
        if (active) setLogs(merged);
      } catch {
        // fallback to localRows
      }
    }

    loadLogs();
    return () => {
      active = false;
    };
  }, []);

  function saveExportRecord(format) {
    const today = new Date().toLocaleDateString("tr-TR").replaceAll("/", ".");
    const total = logs.length;
    const allowed = logs.filter(
      (x) => x.approved || x.status === "İzin Verildi"
    ).length;
    const rejected = Math.max(0, total - allowed);

    const record = {
      id: Date.now(),
      name: `Kontrol Raporu (${total} Kayıt: ${allowed} İzin / ${rejected} Red)`,
      project,
      date: today,
      format,
      status: "Hazır",
    };

    setExportedItems((prev) => {
      const next = [record, ...prev];
      try {
        localStorage.setItem(EXPORTED_REPORTS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }

  function handleExportPdf() {
    saveExportRecord("PDF");
    window.print();
  }

  function handleExportCsv() {
    saveExportRecord("CSV");
    const headers = ["Personel", "Sicil No", "Tarih", "Saat", "Ekipman", "Durum"];
    const lines = [
      headers.join(";"),
      ...logs.map((row) =>
        [
          row.workerName,
          row.sicilNo,
          row.date,
          row.time,
          row.equipmentSummary,
          row.status,
        ]
          .map((v) => `"${String(v ?? "").replaceAll('"', '""')}"`)
          .join(";")
      ),
    ];

    const blob = new Blob(["\uFEFF" + lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `ppe_raporu_${project.replaceAll(" ", "_")}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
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
            Kontrol Raporu Oluştur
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
              Mevcut kontrol sayısı: <strong style={{ color: "#fff" }}>{logs.length}</strong>
            </div>

            <div style={{ marginLeft: "auto", display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={handleExportCsv}
                style={{
                  padding: "10px 14px",
                  borderRadius: 8,
                  border: "1px solid rgba(16,185,129,0.35)",
                  background: "rgba(16,185,129,0.14)",
                  color: "#34d399",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                CSV İndir
              </button>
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
              Henüz rapor oluşturulmadı.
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