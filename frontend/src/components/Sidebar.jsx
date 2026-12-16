import { useNavigate, useLocation } from "react-router-dom";
import { clearAuthSession, getAuthSession } from "../api/client";

export default function Sidebar({ mode = "worker" }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, role } = getAuthSession();

  const workerItems = [
    { label: "Canlı Kontrol", path: "/worker/live" },
    { label: "Giriş Geçmişim", path: "/worker/history" },
    { label: "Profilim", path: "/worker/profile" },
  ];

  const managerItems = [
    { label: "Genel Bakış", path: "/manager/overview" },
    { label: "HSE Analitik", path: "/manager/analytics" },
    { label: "Raporlama", path: "/manager/reports" },
  ];

  const items = mode === "manager" ? managerItems : workerItems;
  const sectionTitle = mode === "manager" ? "YÖNETİM" : "ÇALIŞAN ALANI";

  const activeRole = String(user?.role || role || "").toLowerCase();
  const roleMatchesMode =
    (mode === "manager" && activeRole === "admin") ||
    (mode === "worker" && activeRole === "worker");

  const displayName =
    (roleMatchesMode && (user?.name || user?.username)) ||
    (mode === "manager" ? "Yönetici" : "Çalışan");
  const displayRole =
    mode === "manager" ? "Yönetici" : "Saha Personeli";

  function handleLogout() {
    clearAuthSession();
    navigate("/", { replace: true });
  }

  return (
    <aside className="ppe-sidebar">
      <div>
        <div className="ppe-brand">
          <div className="ppe-brand-badge">P</div>
          <span className="ppe-brand-title">PPE GUARD AI</span>
        </div>

        <div className="ppe-nav-section">{sectionTitle}</div>

        <div>
          {items.map((item) => {
            const active = location.pathname === item.path;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                className={`ppe-nav-btn ${active ? "active" : ""}`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="ppe-user-box">
        <div className="ppe-user-name">{displayName}</div>
        <div className="ppe-user-role">{displayRole}</div>
        <button
          type="button"
          onClick={handleLogout}
          className="ppe-logout-btn"
        >
          Güvenli Çıkış
        </button>
      </div>
    </aside>
  );
}