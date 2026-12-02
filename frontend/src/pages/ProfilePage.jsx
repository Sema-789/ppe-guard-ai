import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import Sidebar from "../components/Sidebar";
import { getAuthSession } from "../api/client";

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user } = getAuthSession();

  const fullName = user?.name || "Ahmet Yılmaz";
  const roleLabel = user?.role_label || "Saha Personeli";
  const initials = fullName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-[#090c12] text-white flex flex-col md:flex-row">
      <Sidebar mode="worker" />

      <main className="flex-1 p-6 md:p-10">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white">
              Profilim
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

        <button
          type="button"
          onClick={() => navigate("/worker/live")}
          className="mt-5 inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#151b28] hover:bg-[#1d2536] border border-white/[0.06] text-xs text-gray-300 transition cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Geri
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
          {/* Kişisel ve İş Bilgileri */}
          <div className="lg:col-span-6 bg-[#111622] border border-white/[0.06] rounded-2xl p-6">
            <h2 className="text-base font-bold text-white mb-6">
              Kişisel ve İş Bilgileri
            </h2>

            <div className="flex items-center gap-4 pb-6 border-b border-white/[0.06]">
              <div className="w-14 h-14 rounded-full bg-[#10b981] text-[#052017] font-bold text-lg flex items-center justify-center shrink-0">
                {initials || "AY"}
              </div>
              <div>
                <div className="text-lg font-bold text-white">{fullName}</div>
                <div className="text-xs text-gray-400 mt-0.5">{roleLabel}</div>
              </div>
            </div>

            <dl className="divide-y divide-white/[0.05] text-sm mt-2">
              <div className="py-4 flex items-center justify-between">
                <dt className="text-gray-400">Yaş</dt>
                <dd className="text-gray-200 font-medium">29</dd>
              </div>
              <div className="py-4 flex items-center justify-between">
                <dt className="text-gray-400">Sicil No</dt>
                <dd className="text-gray-200 font-medium">
                  {user?.sicil_no || "#1042-AZ"}
                </dd>
              </div>
              <div className="py-4 flex items-center justify-between">
                <dt className="text-gray-400">İşe Başlama Tarihi</dt>
                <dd className="text-gray-200 font-medium">12.03.2022</dd>
              </div>
              <div className="py-4 flex items-center justify-between">
                <dt className="text-gray-400">Şantiye</dt>
                <dd className="text-gray-200 font-medium">
                  {user?.zone || "Elazig Zone-A"}
                </dd>
              </div>
            </dl>
          </div>

          {/* Ekipman Durumu */}
          <div className="lg:col-span-6 bg-[#111622] border border-white/[0.06] rounded-2xl p-6">
            <h2 className="text-base font-bold text-white mb-6">
              Ekipman Durumu
            </h2>

            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl bg-[#b4923a] shrink-0" />
                <div>
                  <div className="text-sm font-semibold text-white">
                    Koruyucu Baret
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    Aktif • Son kontrol: 04.11.2026
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl bg-[#10b981] shrink-0" />
                <div>
                  <div className="text-sm font-semibold text-white">
                    Reflektörlü Yelek
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    Aktif • Son kontrol: 04.11.2026
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl bg-[#10b981] shrink-0" />
                <div>
                  <div className="text-sm font-semibold text-white">
                    Koruyucu Gözlük
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    Aktif • Son kontrol: 01.11.2026
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}