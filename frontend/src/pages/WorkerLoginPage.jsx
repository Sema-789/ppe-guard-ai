import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { clearAuthSession, saveAuthSession } from "../api/client";

const USERS_STORAGE_KEY = "ppe_registered_users";

function readLocalUsers() {
  try {
    return JSON.parse(localStorage.getItem(USERS_STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveLocalUser(newUser) {
  try {
    const users = readLocalUsers();
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify([newUser, ...users]));
  } catch {
    // ignore storage error
  }
}

export default function WorkerLoginPage() {
  const navigate = useNavigate();

  const [mode, setMode] = useState("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [sicilNo, setSicilNo] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    clearAuthSession();
  }, []);

  async function handleRegister(e) {
    e.preventDefault();
    setError("");

    const cleanUser = username.trim();
    if (!cleanUser || !password) {
      setError("Lütfen kullanıcı adı ve şifre girin.");
      return;
    }

    setLoading(true);
    try {
      const res = await api.post("/auth/register/", {
        username: cleanUser,
        password,
        name: name.trim() || cleanUser,
        role: "worker",
      });
      const created = res?.data?.user || {
        username: cleanUser,
        name: name.trim() || cleanUser,
        sicil_no: sicilNo.trim() || "#1042-AZ",
        role: "worker",
      };
      const finalUser = {
        ...created,
        sicil_no: created.sicil_no || sicilNo.trim() || "#1042-AZ",
        role: "worker",
        role_label: "Saha Personeli",
      };

      saveLocalUser({ ...finalUser, password });
      saveAuthSession({
        access: res?.data?.access || res?.data?.tokens?.access || null,
        refresh: res?.data?.refresh || res?.data?.tokens?.refresh || null,
        user: finalUser,
        role: "worker",
      });
      navigate("/worker/live", { replace: true });
    } catch (err) {
      const backendMsg = err?.response?.data?.detail;
      if (backendMsg) {
        setError(backendMsg);
        setLoading(false);
        return;
      }

      const localUsers = readLocalUsers();
      if (
        localUsers.some(
          (u) => String(u.username || "").toLowerCase() === cleanUser.toLowerCase()
        )
      ) {
        setError("Bu kullanıcı adı zaten kayıtlı.");
        setLoading(false);
        return;
      }

      const newUser = {
        id: Date.now(),
        username: cleanUser,
        password,
        name: name.trim() || cleanUser,
        sicil_no: sicilNo.trim() || "#1042-AZ",
        role: "worker",
        role_label: "Saha Personeli",
      };
      saveLocalUser(newUser);
      saveAuthSession({ user: newUser, role: "worker" });
      navigate("/worker/live", { replace: true });
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(e) {
    e.preventDefault();
    setError("");

    const cleanUser = username.trim();
    if (!cleanUser || !password) {
      setError("Kullanıcı adı ve şifre boş bırakılamaz.");
      return;
    }

    setLoading(true);
    try {
      const res = await api.post("/auth/login/", {
        username: cleanUser,
        password,
        role: "worker",
      });
      const loggedUser = res?.data?.user || {
        username: cleanUser,
        name: cleanUser,
        sicil_no: sicilNo.trim() || "#1042-AZ",
        role: "worker",
      };

      if (String(loggedUser.role || "").toLowerCase() === "admin") {
        setError(
          "Bu hesap yönetici hesabıdır. Çalışan girişinden giriş yapılamaz."
        );
        setLoading(false);
        return;
      }

      const finalUser = {
        ...loggedUser,
        sicil_no: loggedUser.sicil_no || sicilNo.trim() || "#1042-AZ",
        role: "worker",
        role_label: "Saha Personeli",
      };

      saveAuthSession({
        access: res?.data?.access || res?.data?.tokens?.access || null,
        refresh: res?.data?.refresh || res?.data?.tokens?.refresh || null,
        user: finalUser,
        role: "worker",
      });
      navigate("/worker/live", { replace: true });
    } catch (err) {
      const backendMsg = err?.response?.data?.detail;
      if (backendMsg) {
        setError(backendMsg);
        setLoading(false);
        return;
      }

      const localUsers = readLocalUsers();
      const matched = localUsers.find(
        (u) =>
          String(u.username || "").toLowerCase() === cleanUser.toLowerCase() &&
          u.password === password
      );

      if (!matched) {
        setError(
          "Kullanıcı adı veya şifre hatalı. Yeniyseniz 'Kaydol' sekmesinden kayıt olun."
        );
      } else if (String(matched.role || "").toLowerCase() === "admin") {
        setError(
          "Bu hesap yönetici hesabıdır. Çalışan girişinden giriş yapılamaz."
        );
      } else {
        saveAuthSession({
          user: { ...matched, role: "worker", role_label: "Saha Personeli" },
          role: "worker",
        });
        navigate("/worker/live", { replace: true });
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#0b111a",
        color: "#f3f4f6",
        padding: 20,
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 420,
          background: "#111827",
          border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: 16,
          padding: 28,
        }}
      >
        <div style={{ marginBottom: 20 }}>
          <div
            style={{
              fontSize: 12,
              fontWeight: 700,
              color: "#10b981",
              letterSpacing: "0.06em",
            }}
          >
            PPE GUARD AI • ÇALIŞAN
          </div>
          <h1 style={{ margin: "6px 0 4px", fontSize: 22, fontWeight: 700 }}>
            {mode === "login" ? "Çalışan Girişi" : "Çalışan Kaydı"}
          </h1>
          <p style={{ margin: 0, fontSize: 13, color: "#9ca3af" }}>
            {mode === "login"
              ? "Kullanıcı adı ve şifrenizle giriş yapın."
              : "Kaydolun ve kendi hesabınızla sisteme girin."}
          </p>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 8,
            marginBottom: 18,
          }}
        >
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError("");
            }}
            style={{
              padding: "9px 12px",
              borderRadius: 10,
              border:
                mode === "login"
                  ? "1px solid #10b981"
                  : "1px solid rgba(255,255,255,0.1)",
              background:
                mode === "login" ? "rgba(16,185,129,0.16)" : "#172030",
              color: mode === "login" ? "#34d399" : "#9ca3af",
              fontWeight: 600,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            Giriş Yap
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError("");
            }}
            style={{
              padding: "9px 12px",
              borderRadius: 10,
              border:
                mode === "register"
                  ? "1px solid #10b981"
                  : "1px solid rgba(255,255,255,0.1)",
              background:
                mode === "register" ? "rgba(16,185,129,0.16)" : "#172030",
              color: mode === "register" ? "#34d399" : "#9ca3af",
              fontWeight: 600,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            Kaydol
          </button>
        </div>

        <form onSubmit={mode === "login" ? handleLogin : handleRegister} autoComplete="off">
          {mode === "register" && (
            <>
              <div style={{ marginBottom: 12 }}>
                <label
                  style={{
                    display: "block",
                    fontSize: 12,
                    color: "#d1d5db",
                    marginBottom: 5,
                  }}
                >
                  Ad Soyad
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Örn: Ayşe Kaya"
                  autoComplete="off"
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: 10,
                    border: "1px solid rgba(255,255,255,0.12)",
                    background: "#0b111a",
                    color: "#fff",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ marginBottom: 12 }}>
                <label
                  style={{
                    display: "block",
                    fontSize: 12,
                    color: "#d1d5db",
                    marginBottom: 5,
                  }}
                >
                  Sicil No (İsteğe bağlı)
                </label>
                <input
                  type="text"
                  value={sicilNo}
                  onChange={(e) => setSicilNo(e.target.value)}
                  placeholder="Örn: #2045-TR"
                  autoComplete="off"
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: 10,
                    border: "1px solid rgba(255,255,255,0.12)",
                    background: "#0b111a",
                    color: "#fff",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>
            </>
          )}

          <div style={{ marginBottom: 12 }}>
            <label
              style={{
                display: "block",
                fontSize: 12,
                color: "#d1d5db",
                marginBottom: 5,
              }}
            >
              Kullanıcı Adı
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="kullanici_adi"
              autoComplete="off"
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: 10,
                border: "1px solid rgba(255,255,255,0.12)",
                background: "#0b111a",
                color: "#fff",
                fontSize: 13,
                boxSizing: "border-box",
              }}
            />
          </div>

          <div style={{ marginBottom: 16 }}>
            <label
              style={{
                display: "block",
                fontSize: 12,
                color: "#d1d5db",
                marginBottom: 5,
              }}
            >
              Şifre
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="new-password"
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: 10,
                border: "1px solid rgba(255,255,255,0.12)",
                background: "#0b111a",
                color: "#fff",
                fontSize: 13,
                boxSizing: "border-box",
              }}
            />
          </div>

          {error && (
            <div
              style={{
                padding: "10px 12px",
                borderRadius: 10,
                background: "#2f1117",
                border: "1px solid rgba(239,68,68,0.4)",
                color: "#fca5a5",
                fontSize: 12,
                marginBottom: 14,
              }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="ppe-btn-green"
            style={{ width: "100%" }}
          >
            {loading
              ? "İşleniyor..."
              : mode === "login"
              ? "Giriş Yap"
              : "Kaydol ve Devam Et"}
          </button>
        </form>
      </div>
    </div>
  );
}