import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";

export default function ManagerOverviewPage() {
  const [metrics, setMetrics] = useState({
    totalScans: "12.840",
    complianceRate: "%96,4",
    activeAlerts: "03",
  });

  useEffect(() => {
    let savedLogs = [];
    try {
      savedLogs = JSON.parse(localStorage.getItem("ppe_scan_logs") || "[]");
    } catch {
      savedLogs = [];
    }

    if (savedLogs.length > 0) {
      const baseTotal = 12840 + savedLogs.length;
      const rejectedCount = savedLogs.filter((x) => x.status === "Reddedildi").length;
      const alerts = String(3 + rejectedCount).padStart(2, "0");

      setMetrics({
        totalScans: baseTotal.toLocaleString("tr-TR"),
        complianceRate: "%96,4",
        activeAlerts: alerts,
      });
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#090c12] text-white flex flex-col md:flex-row">
      <Sidebar mode="manager" />

      <main className="flex-1 p-6 md:p-10">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white">
              Genel Bakış
            </h1>
            <p className="text-xs text-gray-500 mt-1">
              PPE Guard AI / Güvenlik Yönetim Platformu
            </p>
          </div>
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[#10b981] pt-1">
            <span className="w-2 h-2 rounded-full bg-[#10b981]" />
            Sistem Çevrimiçi
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-8">
          <div className="bg-[#111622] border border-white/[0.06] rounded-2xl p-6">
            <div className="text-xs text-gray-400">Toplam Tarama</div>
            <div className="text-3xl font-bold text-white mt-2">
              {metrics.totalScans}
            </div>
            <div className="text-xs text-[#10b981] mt-2">
              +%8,2 önceki haftaya göre
            </div>
          </div>

          <div className="bg-[#111622] border border-white/[0.06] rounded-2xl p-6">
            <div className="text-xs text-gray-400">Uyumluluk Oranı</div>
            <div className="text-3xl font-bold text-white mt-2">
              {metrics.complianceRate}
            </div>
            <div className="text-xs text-[#10b981] mt-2">+1,8 puan</div>
          </div>

          <div className="bg-[#111622] border border-white/[0.06] rounded-2xl p-6">
            <div className="text-xs text-gray-400">Aktif İkazlar</div>
            <div className="text-3xl font-bold text-white mt-2">
              {metrics.activeAlerts}
            </div>
            <div className="text-xs text-red-400 mt-2">2 yüksek öncelikli</div>
          </div>
        </div>
      </main>
    </div>
  );
}