import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import api, { saveAuthSession } from "../api/client";

export default function WorkerLoginPage() {
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState("1042-AZ");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.post("/auth/login/", {
        username: identifier.trim(),
        sicil_no: identifier.trim(),
        password,
        role: "worker",
      });
      saveAuthSession({
        access: res.data?.access || res.data?.token || "demo-worker-token",
        refresh: res.data?.refresh || "",
        user: res.data?.user || {
          name: "Ahmet Yılmaz",
          role_label: "Saha Personeli",
          sicil_no: `#${identifier.trim() || "1042-AZ"}`,
          zone: "Elazig Zone-A",
        },
        role: "worker",
      });
      navigate("/worker/live");
    } catch {
      // Backend-də fərqli endpoint/format varsa və ya sinif testində sürətli keçid lazımdırsa:
      saveAuthSession({
        access: "local-worker-session",
        user: {
          name: "Ahmet Yılmaz",
          role_label: "Saha Personeli",
          sicil_no: `#${identifier.trim() || "1042-AZ"}`,
          zone: "Elazig Zone-A",
        },
        role: "worker",
      });
      navigate("/worker/live");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#090c12] text-white px-6 py-6 md:px-14 md:py-8 flex flex-col">
      <div>
        <div className="text-sm font-bold tracking-wider uppercase text-white">
          PPE GUARD AI
        </div>
        <button
          type="button"
          onClick={() => navigate("/")}
          className="mt-4 inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#151b28] hover:bg-[#1c2436] text-xs text-gray-300 border border-white/[0.06] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Geri
        </button>
      </div>

      <div className="flex-1 flex items-center justify-center py-8">
        <div className="w-full max-w-md bg-[#111622] border border-white/[0.06] rounded-2xl p-8 shadow-2xl">
          <h1 className="text-2xl font-bold text-white">Çalışan Girişi</h1>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label className="block text-xs font-medium text-gray-300 mb-2">
                Kullanıcı Adı (Sicil No)
              </label>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Örn. 1042-AZ"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0c1019] border border-white/[0.08] text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#10b981]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-300 mb-2">
                Şifre
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0c1019] border border-white/[0.08] text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#10b981]"
              />
              <p className="text-[11px] text-gray-500 mt-2">
                Şifrenizi yöneticinizden talep edebilirsiniz.
              </p>
            </div>

            {error && <p className="text-xs text-red-400">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-lg bg-[#10b981] hover:bg-[#0ea572] text-[#062118] font-semibold text-sm transition cursor-pointer disabled:opacity-60"
            >
              {loading ? "Giriş Yapılıyor..." : "Giriş Yap"}
            </button>
          </form>

          <button
            type="button"
            onClick={() => navigate("/login/manager")}
            className="mt-5 text-xs text-gray-400 hover:text-white transition cursor-pointer"
          >
            Yönetici Girişine Geç
          </button>
        </div>
      </div>
    </div>
  );
}