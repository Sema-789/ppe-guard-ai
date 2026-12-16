import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import api from "../api/client";

const DAYS = [
  { idx: 1, label: "Pzt" },
  { idx: 2, label: "Sal" },
  { idx: 3, label: "Çar" },
  { idx: 4, label: "Per" },
  { idx: 5, label: "Cum" },
  { idx: 6, label: "Cmt" },
  { idx: 0, label: "Paz" },
];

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
      : "");

  const equipmentSummary =
    item?.equipment_summary ||
    item?.equipmentSummary ||
    (approved ? "Baret + Yelek" : "Baret ve Yelek Eksik");

  const missing = Array.isArray(item?.missing) ? item.missing : [];

  return {
    id: item?.id ?? `${date}-${equipmentSummary}-${idx}`,
    date,
    approved,
    status: item?.status || (approved ? "İzin Verildi" : "Reddedildi"),
    equipmentSummary,
    missing,
  };
}

function parseDateObj(dateStr) {
  if (!dateStr || typeof dateStr !== "string") return new Date();
  const parts = dateStr.split(".");
  if (parts.length === 3) {
    const d = Number(parts[0]);
    const m = Number(parts[1]) - 1;
    const y = Number(parts[2]);
    const parsed = new Date(y, m, d);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
}

export default function HseAnalyticsPage() {
  const navigate = useNavigate();

  const [analytics, setAnalytics] = useState({
    totalScans: 0,
    totalViolations: 0,
    helmetMissingCount: 0,
    vestMissingCount: 0,
    helmetPct: 0,
    vestPct: 0,
    dailyCounts: DAYS.map((d) => ({ ...d, count: 0 })),
  });

  useEffect(() => {
    let active = true;

    function computeFromRows(rawRows) {
      const uniqueRows = rawRows.filter(
        (row, index, arr) =>
          index === arr.findIndex((r) => String(r.id) === String(row.id))
      );

      const dailyMap = new Map(DAYS.map((d) => [d.idx, 0]));
      let violations = 0;
      let helmetMissing = 0;
      let vestMissing = 0;

      uniqueRows.forEach((item) => {
        const isRejected = !(item.approved || item.status === "İzin Verildi");
        if (isRejected) {
          violations += 1;
          const dt = parseDateObj(item.date);
          const dayIdx = dt.getDay();
          dailyMap.set(dayIdx, (dailyMap.get(dayIdx) || 0) + 1);

          const missingList = Array.isArray(item.missing) ? item.missing : [];
          const summary = String(item.equipmentSummary || "").toLowerCase();

          const noHelmet =
            missingList.includes("Baret") || summary.includes("baret");
          const noVest =
            missingList.includes("Yelek") || summary.includes("yelek");

          if (noHelmet) helmetMissing += 1;
          if (noVest) vestMissing += 1;
        }
      });

      const missingTotal = helmetMissing + vestMissing;
      const helmetPct =
        missingTotal > 0 ? Math.round((helmetMissing / missingTotal) * 100) : 0;
      const vestPct =
        missingTotal > 0 ? Math.round((vestMissing / missingTotal) * 100) : 0;

      if (!active) return;
      setAnalytics({
        totalScans: uniqueRows.length,
        totalViolations: violations,
        helmetMissingCount: helmetMissing,
        vestMissingCount: vestMissing,
        helmetPct,
        vestPct,
        dailyCounts: DAYS.map((d) => ({
          ...d,
          count: dailyMap.get(d.idx) || 0,
        })),
      });
    }

    async function loadAnalytics() {
      const localRows = collectAllScansFromStorage().map((item, idx) =>
        normalizeScanItem(item, idx)
      );
      computeFromRows(localRows);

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
        computeFromRows([...remoteRows, ...localRows]);
      } catch {
        // Backend əlçatan deyilsə lokal qeydlər qalır
      }
    }

    loadAnalytics();
    return () => {
      active = false;
    };
  }, []);

  const maxDaily = Math.max(
    1,
    ...analytics.dailyCounts.map((d) => d.count)
  );

  const pieGradient =
    analytics.helmetPct + analytics.vestPct > 0
      ? `conic-gradient(#10b981 0% ${analytics.helmetPct}%, #c59b38 ${analytics.helmetPct}% 100%)`
      : "conic-gradient(#1f2937 0% 100%)";

  return (
    <div className="ppe-shell">
      <Sidebar mode="manager" />

      <main className="ppe-main">
        <div className="ppe-header-row">
          <div>
            <h1 className="ppe-title">HSE Analitik</h1>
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

        <p style={{ fontSize: 13, color: "#9ca3af", marginTop: 14 }}>
          Analiz gerçek kontrol kayıtlarına göre hesaplanır (Toplam kontrol: {analytics.totalScans}, İhlal: {analytics.totalViolations}).
        </p>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
            gap: 20,
            marginTop: 16,
          }}
        >
          <div className="ppe-card">
            <h2 style={{ margin: "0 0 20px", fontSize: 16, fontWeight: 700 }}>
              Haftalık İhlal Eğilimi
            </h2>

            <div
              style={{
                height: 190,
                display: "flex",
                alignItems: "flex-end",
                justifyContent: "space-between",
                gap: 10,
                paddingTop: 12,
              }}
            >
              {analytics.dailyCounts.map((item) => {
                const heightPct =
                  item.count > 0 ? Math.max(16, (item.count / maxDaily) * 100) : 4;
                return (
                  <div
                    key={item.label}
                    style={{
                      flex: 1,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "flex-end",
                      height: "100%",
                      gap: 6,
                    }}
                  >
                    <span style={{ fontSize: 11, color: "#d1d5db" }}>
                      {item.count}
                    </span>
                    <div
                      style={{
                        width: "100%",
                        maxWidth: 34,
                        height: `${heightPct}%`,
                        borderRadius: 6,
                        background: item.count > 0 ? "#10b981" : "#1f2937",
                      }}
                    />
                    <span style={{ fontSize: 11, color: "#9ca3af" }}>
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div
            className="ppe-card"
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
              İhlal Türü Dağılımı
            </h2>

            <div
              style={{
                margin: "20px auto",
                width: 136,
                height: 136,
                borderRadius: "50%",
                background: pieGradient,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: 16,
              }}
            >
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  borderRadius: "50%",
                  background: "#111622",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 18,
                  fontWeight: 700,
                }}
              >
                {analytics.totalViolations}
              </div>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "center",
                gap: 20,
                fontSize: 12,
                flexWrap: "wrap",
              }}
            >
              <span style={{ color: "#10b981", fontWeight: 600 }}>
                Baret Eksik: {analytics.helmetMissingCount} (%{analytics.helmetPct})
              </span>
              <span style={{ color: "#c59b38", fontWeight: 600 }}>
                Yelek Eksik: {analytics.vestMissingCount} (%{analytics.vestPct})
              </span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}