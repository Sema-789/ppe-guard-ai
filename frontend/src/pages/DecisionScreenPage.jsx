import { useLocation, useNavigate } from "react-router-dom";

export default function DecisionScreenPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const state = location.state || {
    approved: false,
    missing: ["Baret", "Yelek"],
  };

  const approved = Boolean(state.approved);
  const missing = Array.isArray(state.missing) ? state.missing : [];

  const missingText =
    missing.length === 2
      ? "Baret ve Reflektörlü Yelek eksik."
      : missing.length === 1
      ? `${missing[0]} eksik.`
      : "Gerekli ekipmanlar eksik.";

  return (
    <div className={approved ? "ppe-decision-approved" : "ppe-decision-rejected"}>
      <div
        className={approved ? "ppe-decision-icon-ok" : "ppe-decision-icon-no"}
        style={{ fontSize: 40, fontWeight: 900 }}
      >
        {approved ? "✓" : "✕"}
      </div>

      <h1 style={{ margin: 0, fontSize: 40, fontWeight: 800, color: "#ffffff" }}>
        {approved ? "Giriş Onaylandı" : "Giriş Reddedildi"}
      </h1>

      <p style={{ margin: "10px 0 0", fontSize: 20, fontWeight: 600, color: "#ffffff" }}>
        {approved ? "Güvenle Geçebilirsiniz." : "Girişe İzin Verilmedi."}
      </p>

      <p
        style={{
          margin: "12px 0 0",
          fontSize: 13,
          maxWidth: 440,
          lineHeight: 1.6,
          color: "rgba(255,255,255,0.88)",
        }}
      >
        {approved
          ? "Gerekli kişisel koruyucu ekipmanlar başarıyla tespit edildi. Lütfen çalışma süresince baret ve yeleğinizi çıkarmayınız."
          : `${missingText} Lütfen baret ve reflektörlü yeleğinizi giydikten sonra yeniden kontrol yaptırın.`}
      </p>

      <div
        style={{
          display: "flex",
          gap: 12,
          marginTop: 28,
          flexWrap: "wrap",
          justifyContent: "center",
        }}
      >
        <button
          type="button"
          onClick={() => navigate("/worker/live")}
          style={{
            padding: "10px 18px",
            borderRadius: 8,
            border: "1px solid rgba(255,255,255,0.28)",
            background: "rgba(0,0,0,0.28)",
            color: "#ffffff",
            fontSize: 13,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Yeni Kontrol
        </button>

        <button
          type="button"
          onClick={() => navigate("/worker/history")}
          style={{
            padding: "10px 18px",
            borderRadius: 8,
            border: "none",
            background: "#ffffff",
            color: "#111827",
            fontSize: 13,
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Giriş Geçmişim
        </button>
      </div>
    </div>
  );
}
