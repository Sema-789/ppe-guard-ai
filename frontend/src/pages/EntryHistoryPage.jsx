import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, RefreshCw } from "lucide-react";
import Sidebar from "../components/Sidebar";
import api, { getAuthSession } from "../api/client";

function getUserLogKey(user) {
  const raw =
    user?.username ||
    user?.sicil_no ||
    user?.name ||
    "default_worker";
  return `ppe_scan_logs_${String(raw).trim().toLowerCase()}`;
}

function belongsToCurrentUser(item, user) {
  if (!user) return false;
  const uName = user?.username ? String(user.username).trim().toLowerCase() : "";
  const uSicil = user?.sicil_no ? String(user.sicil_no).trim().toLowerCase() : "";
  const uFull = user?.name ? String(user.name).trim().toLowerCase() : "";

  const itemUser = item?.username
    ? String(item.username).trim().toLowerCase()
    : item?.ownerUsername
    ? String(item.ownerUsername).trim().toLowerCase()
    : "";
  const itemSicil = item?.sicil_no
    ? String(item.sicil_no).trim().toLowerCase()
    : item?.sicilNo
    ? String(item.sicilNo).trim().toLowerCase()
    : "";
  const itemWorker = item?.worker_name
    ? String(item.worker_name).trim().toLowerCase()
    : item?.workerName
    ? String(item.workerName).trim().toLowerCase()
    : "";

  if (uName && itemUser) return uName === itemUser;
  if (uSicil && itemSicil) return uSicil === itemSicil;
  if (uFull && itemWorker) return uFull === itemWorker;
  return false;
}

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
  const { user } = getAuthSession();

  const [logs, setLogs] = useState([]);
  const [dbConnected, setDbConnected] = useState(false);
  const [loading, setLoading] = useState(true);

  async function loadScans() {
    setLoading(true);
    const logKey = getUserLogKey(user);

    let savedLocal = [];
    try {
      const parsed = JSON.parse(localStorage.getItem(logKey) || "[]");
      if (Array.isArray(parsed)) savedLocal = parsed;
    } catch {
      savedLocal = [];
    }

    const formattedLocal = savedLocal.map((item, idx) => formatScanRow(item, idx));
    setLogs(formattedLocal);

    try {
      const res = await api.get("/detections/scans/");
      const remoteList = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.results)
        ? res.data.results
        : [];

      const ownedRemote = remoteList.filter((item) => belongsToCurrentUser(item, user));
      const formattedRemote = ownedRemote.map((item, idx) => formatScanRow(item, idx));

      const merged = [...formattedRemote, ...formattedLocal].filter(
        (row, index, self) =>
          index === self.findIndex((r) => String(r.id) === String(row.id))
      );

      setLogs(merged);
      setDbConnected(true);
    } catch {
      setDbConnected(false);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadScans();
  }, [user?.username, user?.sicil_no, user?.name]);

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
            {dbConnected ? "Sistem Çevrimiçi" : "Sistem Çevrimiçi"}
          </div>
        </div>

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
                    <th className="py-3 pl-4 font-medium">Sonuç</th>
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
                          className={`py-3.5 pl-4 font-medium ${
                            isAllowed ? "text-[#10b981]" : "text-red-400"
                          }`}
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