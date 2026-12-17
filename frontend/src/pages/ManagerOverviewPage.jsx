import { useEffect, useMemo, useState } from "react";
import Sidebar from "../components/Sidebar";
import api from "../api/client";

function collectAllLocalScans() {
  const collected = [];
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith("ppe_scan_logs")) continue;
      const parsed = JSON.parse(localStorage.getItem(key) || "[]");
      if (Array.isArray(parsed)) {
        collected.push(...parsed);
      }
    }
  } catch {
    // ignore storage errors
  }
  return collected;
}

function parseScanTimestamp(row) {
  const [d, m, y] = String(row?.date || "").split(".");
  const [hh = "00", mm = "00"] = String(row?.time || "").split(":");
  if (!y || !m || !d) return 0;
  const ts = new Date(
    Number(y),
    Number(m) - 1,
    Number(d),
    Number(hh),
    Number(mm)
  ).getTime();
  return Number.isNaN(ts) ? 0 : ts;
}

function normalizeScan(item, idx = 0) {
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
    (approved ? "Baret + Yelek" : "Ekipman Eksik");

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

export default function ManagerOverviewPage() {
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadOverviewData() {
      setLoading(true);
      const localRows = collectAllLocalScans().map((item, idx) =>
        normalizeScan(item, idx)
      );

      if (active) {
        setScans(localRows);
      }

      try {
        const res = await api.get("/detections/scans/");
        const remoteRaw = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.data?.results)
          ? res.data.results
          : [];
        const remoteRows = remoteRaw.map((item, idx) =>
          normalizeScan(item, idx)
        );

        const merged = [...remoteRows, ...localRows].filter(
          (row, index, arr) =>
            index === arr.findIndex((r) => String(r.id) === String(row.id))
        );

        if (active) {
          setScans(merged);
        }
      } catch {
        // Backend əlçatan deyilsə lokal qeydlər qalır
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadOverviewData();
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const total = scans.length;
    const allowed = scans.filter((s) => s.approved).length;
    const rejected = Math.max(0, total - allowed);
    const rateNum = total > 0 ? (allowed / total) * 100 : 0;
    const rateText = `%${rateNum.toFixed(1).replace(".", ",")}`;

    const sortedScans = [...scans].sort((a, b) => {
      const diff = parseScanTimestamp(a) - parseScanTimestamp(b);
      if (diff !== 0) return diff;
      const numA = Number(a.id);
      const numB = Number(b.id);
      if (!Number.isNaN(numA) && !Number.isNaN(numB)) {
        return numA - numB;
      }
      return 0;
    });

    const workerMap = new Map();
    sortedScans.forEach((s) => {
      const key = `${String(s.sicilNo).toLowerCase()}|${String(
        s.workerName
      ).toLowerCase()}`;
      const prev = workerMap.get(key) || {
        workerName: s.workerName,
        sicilNo: s.sicilNo,
        totalChecks: 0,
        allowedChecks: 0,
        rejectedChecks: 0,
        lastDate: s.date,
        lastTime: s.time,
        lastEquipment: s.equipmentSummary,
        lastStatus: s.status,
        lastApproved: s.approved,
      };

      prev.totalChecks += 1;
      if (s.approved) prev.allowedChecks += 1;
      else prev.rejectedChecks += 1;

      prev.lastDate = s.date;
      prev.lastTime = s.time;
      prev.lastEquipment = s.equipmentSummary;
      prev.lastStatus = s.status;
      prev.lastApproved = s.approved;

      workerMap.set(key, prev);
    });

    const workers = Array.from(workerMap.values());

    // Tarix üzrə real analiz sayı (son 6 tarix)
    const byDateMap = new Map();
    sortedScans.forEach((s) => {
      const d = s.date || "—";
      const cur = byDateMap.get(d) || { date: d, allowed: 0, rejected: 0 };
      if (s.approved) cur.allowed += 1;
      else cur.rejected += 1;
      byDateMap.set(d, cur);
    });
    const dailySeries = Array.from(byDateMap.values()).slice(-6);

    return {
      total,
      allowed,
      rejected,
      rateNum,
      rateText,
      workersCount: workers.length,
      workers,
      dailySeries,
    };
  }, [scans]);

  const maxDailyTotal = Math.max(
    1,
    ...stats.dailySeries.map((d) => d.allowed + d.rejected)
  );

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

        {/* Real analizlərə əsaslanan əsas kartlar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-8">
          <div className="bg-[#111622] border border-white/[0.06] rounded-2xl p-6">
            <div className="text-xs text-gray-400">Toplam Kontrol</div>
            <div className="text-3xl font-bold text-white mt-2">
              {stats.total.toLocaleString("tr-TR")}
            </div>
            <div className="text-xs text-gray-400 mt-2">
              Kayıtlı tüm analizler
            </div>
          </div>

          <div className="bg-[#111622] border border-white/[0.06] rounded-2xl p-6">
            <div className="text-xs text-gray-400">Uyumluluk Oranı</div>
            <div className="text-3xl font-bold text-white mt-2">
              {stats.rateText}
            </div>
            <div className="text-xs text-[#10b981] mt-2">
              {stats.allowed} izin verilen kontrol
            </div>
          </div>

          <div className="bg-[#111622] border border-white/[0.06] rounded-2xl p-6">
            <div className="text-xs text-gray-400">Reddedilen Giriş</div>
            <div className="text-3xl font-bold text-white mt-2">
              {String(stats.rejected).padStart(2, "0")}
            </div>
            <div className="text-xs text-red-400 mt-2">
              Ekipman eksikliği tespit edilen
            </div>
          </div>

          <div className="bg-[#111622] border border-white/[0.06] rounded-2xl p-6">
            <div className="text-xs text-gray-400">Kontrol Edilen İşçi</div>
            <div className="text-3xl font-bold text-white mt-2">
              {stats.workersCount}
            </div>
            <div className="text-xs text-gray-400 mt-2">
              Analiz kaydı bulunan personel
            </div>
          </div>
        </div>

        {/* Real nəticələrə görə diaqram və bölgü */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mt-6">
          <div className="lg:col-span-2 bg-[#111622] border border-white/[0.06] rounded-2xl p-6">
            <h2 className="text-base font-bold text-white mb-1">
              Tarihlere Göre Kontrol Dağılımı
            </h2>
            <p className="text-xs text-gray-400 mb-6">
              Gerçek analiz kayıtlarından hesaplanan günlük giriş/red sayıları
            </p>

            {stats.dailySeries.length === 0 ? (
              <p className="text-xs text-gray-400">
                Henüz grafik oluşturulacak analiz kaydı yok.
              </p>
            ) : (
              <div className="space-y-4">
                {stats.dailySeries.map((item) => {
                  const totalDay = item.allowed + item.rejected;
                  const widthPct = Math.max(
                    8,
                    Math.round((totalDay / maxDailyTotal) * 100)
                  );
                  const allowedPct =
                    totalDay > 0 ? Math.round((item.allowed / totalDay) * 100) : 0;

                  return (
                    <div key={item.date}>
                      <div className="flex justify-between text-xs text-gray-300 mb-1.5">
                        <span>{item.date}</span>
                        <span>
                          İzin: <strong className="text-[#10b981]">{item.allowed}</strong> •
                          Red: <strong className="text-red-400">{item.rejected}</strong>
                        </span>
                      </div>
                      <div className="w-full h-3 rounded-full bg-[#1a2234] overflow-hidden">
                        <div
                          className="h-full rounded-full flex"
                          style={{ width: `${widthPct}%` }}
                        >
                          <div
                            style={{ width: `${allowedPct}%` }}
                            className="bg-[#10b981] h-full"
                          />
                          <div
                            style={{ width: `${100 - allowedPct}%` }}
                            className="bg-red-500 h-full"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-[#111622] border border-white/[0.06] rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <h2 className="text-base font-bold text-white mb-1">
                Genel Başarı Özeti
              </h2>
              <p className="text-xs text-gray-400 mb-6">
                İzin verilen ve reddedilen toplam oran
              </p>

              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-gray-300">İzin Verildi</span>
                    <span className="text-[#10b981] font-semibold">
                      {stats.allowed} ({stats.rateText})
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-[#1a2234] overflow-hidden">
                    <div
                      className="h-full bg-[#10b981]"
                      style={{ width: `${Math.min(100, stats.rateNum)}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-gray-300">Reddedildi</span>
                    <span className="text-red-400 font-semibold">
                      {stats.rejected} (
                      {stats.total > 0
                        ? `%${(((stats.rejected / stats.total) * 100) || 0)
                            .toFixed(1)
                            .replace(".", ",")}`
                        : "%0,0"}
                      )
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-[#1a2234] overflow-hidden">
                    <div
                      className="h-full bg-red-500"
                      style={{
                        width: `${
                          stats.total > 0
                            ? Math.min(100, (stats.rejected / stats.total) * 100)
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-white/[0.06] text-xs text-gray-400">
              Tüm veriler canlı analiz kayıtlarından hesaplanır.
            </div>
          </div>
        </div>

        {/* İşçilər və son analiz nəticələri cədvəli */}
        <div className="bg-[#111622] border border-white/[0.06] rounded-2xl p-6 mt-6">
          <h2 className="text-base font-bold text-white mb-5">
            İşçiler ve Son Kontrol Durumları
          </h2>

          {loading ? (
            <p className="text-xs text-gray-400">Yükleniyor...</p>
          ) : stats.workers.length === 0 ? (
            <p className="text-xs text-gray-400">
              Henüz işçi analiz kaydı bulunmuyor.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.06] text-xs text-gray-400">
                    <th className="py-3 pr-4 font-medium">Personel</th>
                    <th className="py-3 px-4 font-medium">Sicil No</th>
                    <th className="py-3 px-4 font-medium">Kontrol Sayısı</th>
                    <th className="py-3 px-4 font-medium">Son Tarih / Saat</th>
                    <th className="py-3 px-4 font-medium">Son Ekipman</th>
                    <th className="py-3 pl-4 font-medium">Son Durum</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04] text-sm">
                  {stats.workers.map((w, idx) => (
                    <tr
                      key={`${w.sicilNo}-${w.workerName}-${idx}`}
                      className="hover:bg-white/[0.02]"
                    >
                      <td className="py-3.5 pr-4 text-gray-200 font-medium">
                        {w.workerName}
                      </td>
                      <td className="py-3.5 px-4 text-gray-400">{w.sicilNo}</td>
                      <td className="py-3.5 px-4 text-gray-200">
                        {w.totalChecks}{" "}
                        <span className="text-xs text-gray-400">
                          ({w.allowedChecks} izin / {w.rejectedChecks} red)
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-gray-300">
                        {w.lastDate} • {w.lastTime}
                      </td>
                      <td className="py-3.5 px-4 text-gray-200">
                        {w.lastEquipment}
                      </td>
                      <td
                        className={`py-3.5 pl-4 font-medium ${
                          w.lastApproved ? "text-[#10b981]" : "text-red-400"
                        }`}
                      >
                        {w.lastStatus}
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