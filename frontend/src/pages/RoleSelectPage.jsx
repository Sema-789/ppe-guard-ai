import { useNavigate } from "react-router-dom";

export default function RoleSelectPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#090c12] text-white flex flex-col justify-between px-6 py-6 md:px-14 md:py-8">
      {/* Üst marka başlığı */}
      <div>
        <div className="text-sm font-bold tracking-wider uppercase text-white">
          PPE GUARD AI
        </div>
        <div className="text-[11px] tracking-widest uppercase text-gray-500 mt-0.5">
          AKILLI İŞ GÜVENLİĞİ PLATFORMU
        </div>
      </div>

      {/* Əsas iki sütunlu məzmun */}
      <div className="max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center my-auto py-8">
        <div className="lg:col-span-6 space-y-4">
          <h1 className="text-4xl md:text-5xl font-bold leading-tight tracking-tight text-white">
            Güvenli çalışma,
            <br />
            akıllı denetim.
          </h1>
          <p className="text-gray-400 text-base max-w-md leading-relaxed">
            Yapay zekâ destekli kişisel koruyucu donanım takibiyle her vardiyada güvenliği birlikte sağlayın.
          </p>
        </div>

        <div className="lg:col-span-6">
          <div className="bg-[#111622] border border-white/[0.06] rounded-2xl p-8 md:p-10 shadow-2xl">
            <h2 className="text-2xl font-bold text-white">Hesabınıza giriş yapın</h2>
            <p className="text-sm text-gray-400 mt-1.5">
              Devam etmek için kullanıcı rolünüzü seçin.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-8">
              {/* Çalışan Girişi */}
              <div className="flex flex-col justify-between space-y-5">
                <div>
                  <h3 className="text-lg font-semibold text-white">Çalışan Girişi</h3>
                  <p className="text-xs text-gray-400 mt-2 leading-relaxed">
                    Kişisel PPE kontrolünüzü başlatın ve giriş geçmişinizi görüntüleyin.
                  </p>
                </div>
                <button
                  onClick={() => navigate("/login/worker")}
                  className="w-full py-3 px-4 rounded-lg bg-[#10b981] hover:bg-[#0ea572] text-[#062118] font-semibold text-sm transition cursor-pointer"
                >
                  Çalışan Olarak Giriş Yap
                </button>
              </div>

              {/* Yönetici Girişi */}
              <div className="flex flex-col justify-between space-y-5">
                <div>
                  <h3 className="text-lg font-semibold text-white">Yönetici Girişi</h3>
                  <p className="text-xs text-gray-400 mt-2 leading-relaxed">
                    Canlı izleme, ihlal yönetimi ve HSE raporlarına erişin.
                  </p>
                </div>
                <button
                  onClick={() => navigate("/login/manager")}
                  className="w-full py-3 px-4 rounded-lg bg-[#c59b38] hover:bg-[#b48b2d] text-[#181204] font-semibold text-sm transition cursor-pointer"
                >
                  Yönetici Olarak Giriş Yap
                </button>
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-white/[0.05] text-xs text-gray-500">
              Güvenli oturum • Rol bazlı erişim
            </div>
          </div>
        </div>
      </div>

      <div className="h-4" />
    </div>
  );
}