import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, RefreshCw, Trash2, ArrowLeftRight } from "lucide-react";
import Sidebar from "../components/Sidebar";
import api from "../api/client";

function formatScanRow(item, idx = 0) {
  const isAllowed = Boolean(
    item.is_compliant ?? item.approved ?? item.status === "İzin Verildi"
  );
  const dt = item.scanned_at ? new Date(item.scanned_at) : null;

  const date =
    item.date ||
    (dt && !Number.isNaN(dt.getTime())
      ? dt.toLocaleDateString("tr-TR").replaceAll("/", ".")
      : "03.12.2026");

  const time =
    item.time ||
    (dt && !Number.isNaN(dt.getTime())
      ? dt.toTimeString().slice(0, 5)
      : "00:00");

  const equipmentSummary =
    item.equipment_summary ||
    item.equipmentSummary ||
    (isAllowed ? "Baret + Yelek" : "Baret ve Yelek Eksik");

  return {
    id: item.id ?? `row-${idx}`,
    camera: item.camera ?? 1,
    date,
    time,
    equipmentSummary,
    status: item.status || (isAllowed ? "İzin Verildi" : "Reddedildi"),
    approved: isAllowed,
    fromBackend: item.id !== undefined && item.id !== null,
  };
}

export default function EntryHistoryPage() {
  const navigate = useNavigate();
  const [logs, setLogs] = useState([]);
  const [dbConnected, setDbConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  async function loadScans() {
    setLoading(true);
    let savedLocal = [];
    try {
      const parsed = JSON.parse(localStorage.getItem("ppe_scan_logs") || "[]");
      if (Array.isArray(parsed)) savedLocal = parsed;
    } catch {
      savedLocal = [];
    }

    try {
      const res = await api.get("/detections/scans/");
      const remoteList = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.results)
        ? res.data.results
        : [];

      const formatted = remoteList.map((item, idx) => formatScanRow(item, idx));
      setLogs(formatted);
      setDbConnected(true);
    } catch {
      const fallback = savedLocal.map((item, idx) => formatScanRow(item, idx));
      setLogs(fallback);
      setDbConnected(false);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadScans();
  }, []);

  async function handleToggleStatus(row) {
    setErrorMsg("");
    const nextApproved = !row.approved;
    const nextStatus = nextApproved ? "İzin Verildi" : "Reddedildi";
    const nextSummary = nextApproved ? "Baret + Yelek" : "Baret ve Yelek Eksik";

    setLogs((prev) =>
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

    if (row.fromBackend) {
      try {
        await api.patch(`/detections/scans/${row.id}/`, {
          is_compliant: nextApproved,
          compliant_persons: nextApproved ? 1 : 0,
        });
        await loadScans();
      } catch (err) {
        const statusCode = err?.response?.status;
        const detail =
          err?.response?.data?.detail || err.message || "PATCH hatası";
        setErrorMsg(`Durum güncellenemedi (${statusCode || ""}): ${detail}`);
        await loadScans();
      }
    }
  }

  async function handleDelete(row) {
    setErrorMsg("");
    setLogs((prev) => prev.filter((item) => String(item.id) !== String(row.id)));

    if (row.fromBackend) {
      try {
        await api.delete(`/detections/scans/${row.id}/`);
        await loadScans();
      } catch (err) {
        const statusCode = err?.response?.status;
        const detail =
          err?.response?.data?.detail || err.message || "DELETE hatası";
        setErrorMsg(`Kayıt silinemedi (${statusCode || ""}): ${detail}`);
        await loadScans();
      }
    }
  }

  const totalCount = logs.length;
  const allowedCount = logs.filter(
    (r) => r.approved || r.status === "İzin Verildi"
  ).length;
  const rejectedCount = Math.max(0, totalCount - allowedCount);
  const successRate =
    totalCount > 0
      ? ((allowedCount / totalCount) * 100).toFixed(1).replace(".", ",")
      : "0,0";

  return (
    <div className="min-h-screen bg-[#090c12] text-white flex flex-col md:flex-row">
      <Sidebar mode="worker" />

      <main className="flex-1 p-6 md:p-10">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white">
              Giriş Geçmişim
            </h1>
            <p className="text-xs text-gray-500 mt-1">
              PPE Guard AI / Güvenlik Yönetim Platformu
            </p>
          </div>
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[#10b981] pt-1">
            <span className="w-2 h-2 rounded-full bg-[#10b981]" />
            {dbConnected ? "DB Bağlı (CRUD)" : "Sistem Çevrimiçi"}
          </div>
        </div>

        {errorMsg && (
          <div className="mt-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
            {errorMsg}
          </div>
        )}

        <div className="mt-5 flex items-center justify-between gap-3 flex-wrap">
          <button
            type="button"
            onClick={() => navigate("/worker/live")}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#151b28] hover:bg-[#1d2536] border border-white/[0.06] text-xs text-gray-300 transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Geri
          </button>

          <button
            type="button"
            onClick={loadScans}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#151b28] hover:bg-[#1d2536] border border-white/[0.06] text-xs text-gray-200 transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Yenile
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-6">
          <div className="bg-[#111622] border border-white/[0.06] rounded-2xl p-6">
            <div className="text-xs text-gray-400">Toplam Kontrol</div>
            <div className="text-3xl font-bold text-white mt-2">
              {totalCount}
            </div>
            <div className="text-xs text-[#10b981] mt-2">Son 30 gün</div>
          </div>

          <div className="bg-[#111622] border border-white/[0.06] rounded-2xl p-6">
            <div className="text-xs text-gray-400">İzin Verilen</div>
            <div className="text-3xl font-bold text-white mt-2">
              {allowedCount}
            </div>
            <div className="text-xs text-[#10b981] mt-2">
              %{successRate} başarı oranı
            </div>
          </div>

          <div className="bg-[#111622] border border-white/[0.06] rounded-2xl p-6">
            <div className="text-xs text-gray-400">Reddedilen</div>
            <div className="text-3xl font-bold text-white mt-2">
              {rejectedCount}
            </div>
            <div className="text-xs text-red-400 mt-2">Ekipman eksikliği</div>
          </div>
        </div>

        <div className="bg-[#111622] border border-white/[0.06] rounded-2xl p-6 mt-6">
          <h2 className="text-base font-bold text-white mb-5">
            Son Giriş Kayıtları
          </h2>

          {loading ? (
            <p className="text-xs text-gray-400">Yükleniyor...</p>
          ) : logs.length === 0 ? (
            <p className="text-xs text-gray-400">Henüz kayıt bulunmuyor.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.06] text-xs text-gray-400">
                    <th className="py-3 pr-4 font-medium">Tarih</th>
                    <th className="py-3 px-4 font-medium">Giriş Saati</th>
                    <th className="py-3 px-4 font-medium">Ekipman Durumu</th>
                    <th className="py-3 px-4 font-medium">Sonuç</th>
                    <th className="py-3 pl-4 font-medium">İşlemler</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04] text-sm">
                  {logs.map((row) => {
                    const isAllowed =
                      row.approved || row.status === "İzin Verildi";
                    return (
                      <tr key={row.id} className="hover:bg-white/[0.02]">
                        <td className="py-3.5 pr-4 text-gray-200">{row.date}</td>
                        <td className="py-3.5 px-4 text-gray-300">{row.time}</td>
                        <td className="py-3.5 px-4 text-gray-200">
                          {row.equipmentSummary}
                        </td>
                        <td
                          className={`py-3.5 px-4 font-medium ${
                            isAllowed ? "text-[#10b981]" : "text-red-400"
                          }`}
                        >
                          {row.status}
                        </td>
                        <td className="py-3.5 pl-4">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(row)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-xs text-emerald-300 transition cursor-pointer"
                            >
                              <ArrowLeftRight className="w-3 h-3" />
                              Durum Değiştir
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(row)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-xs text-red-300 transition cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              Sil
                            </button>
                          </div>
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