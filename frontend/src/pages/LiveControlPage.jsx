import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import api, { getAuthSession } from "../api/client";

async function persistScanRecord(record) {
  try {
    const existing = JSON.parse(localStorage.getItem("ppe_scan_logs") || "[]");
    localStorage.setItem("ppe_scan_logs", JSON.stringify([record, ...existing]));
  } catch {
    // ignore storage errors
  }

  try {
    const res = await api.post("/detections/scans/", {
      status: record.status,
      approved: record.approved,
      equipment_summary: record.equipmentSummary,
      missing: record.missing || [],
      worker_name: record.workerName,
      sicil_no: record.sicilNo,
      date: record.date,
      time: record.time,
    });
    return res?.data ? { ...record, ...res.data } : record;
  } catch {
    return record;
  }
}

function detectPpeFromSource(sourceEl) {
  return new Promise((resolve) => {
    try {
      const size = 200;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(sourceEl, 0, 0, size, size);

      const headX = Math.floor(size * 0.3);
      const headY = Math.floor(size * 0.05);
      const headW = Math.floor(size * 0.4);
      const headH = Math.floor(size * 0.29);
      const headPixels = ctx.getImageData(headX, headY, headW, headH).data;

      const vestX = Math.floor(size * 0.22);
      const vestY = Math.floor(size * 0.38);
      const vestW = Math.floor(size * 0.56);
      const vestH = Math.floor(size * 0.44);
      const vestPixels = ctx.getImageData(vestX, vestY, vestW, vestH).data;

      let helmetHits = 0;
      const headTotal = headPixels.length / 4;
      for (let i = 0; i < headPixels.length; i += 4) {
        const r = headPixels[i];
        const g = headPixels[i + 1];
        const b = headPixels[i + 2];

        const yellowOrOrangeHelmet = r > 175 && g > 120 && b < 95;
        const brightWhiteHelmet = r > 220 && g > 220 && b > 210;
        if (yellowOrOrangeHelmet || brightWhiteHelmet) {
          helmetHits += 1;
        }
      }

      let vestHits = 0;
      const vestTotal = vestPixels.length / 4;
      for (let i = 0; i < vestPixels.length; i += 4) {
        const r = vestPixels[i];
        const g = vestPixels[i + 1];
        const b = vestPixels[i + 2];

        const hiVisYellowOrange = r > 165 && g > 125 && b < 105;
        const hiVisGreen = g > 165 && r < 145 && b < 120;
        if (hiVisYellowOrange || hiVisGreen) {
          vestHits += 1;
        }
      }

      const helmetRatio = headTotal > 0 ? helmetHits / headTotal : 0;
      const vestRatio = vestTotal > 0 ? vestHits / vestTotal : 0;

      const helmetDetected = helmetRatio >= 0.14;
      const vestDetected = vestRatio >= 0.1;

      const helmetConfidence = helmetDetected
        ? Math.min(98, Math.max(83, Math.round(83 + helmetRatio * 55)))
        : 0;
      const vestConfidence = vestDetected
        ? Math.min(98, Math.max(82, Math.round(82 + vestRatio * 60)))
        : 0;

      resolve({
        helmetDetected,
        vestDetected,
        helmetConfidence,
        vestConfidence,
      });
    } catch {
      resolve({
        helmetDetected: false,
        vestDetected: false,
        helmetConfidence: 0,
        vestConfidence: 0,
      });
    }
  });
}

export default function LiveControlPage() {
  const navigate = useNavigate();
  const { user } = getAuthSession();

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const busyRef = useRef(false);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [liveChecked, setLiveChecked] = useState(false);

  const [equipment, setEquipment] = useState({
    helmet: { detected: false, confidence: 0 },
    vest: { detected: false, confidence: 0 },
  });

  async function analyzeFrame(videoEl, canvasEl, sendToBackend = false) {
    if (!videoEl || videoEl.readyState < 2 || videoEl.videoWidth <= 0) {
      return null;
    }

    const tempCanvas = canvasEl || document.createElement("canvas");
    tempCanvas.width = videoEl.videoWidth;
    tempCanvas.height = videoEl.videoHeight;
    const ctx = tempCanvas.getContext("2d");
    ctx.drawImage(videoEl, 0, 0, tempCanvas.width, tempCanvas.height);

    if (sendToBackend) {
      try {
        const blob = await new Promise((resolve) =>
          tempCanvas.toBlob(resolve, "image/jpeg", 0.85)
        );
        if (blob) {
          const formData = new FormData();
          formData.append("image", blob, "frame.jpg");
          formData.append("camera_code", "KAMERA-01");

          const res = await api.post("/detections/analyze/", formData, {
            headers: { "Content-Type": "multipart/form-data" },
          });
          const data = res.data || {};
          const helmetDetected = Boolean(
            data.has_helmet ?? data.helmet_detected ?? data.helmet ?? false
          );
          const vestDetected = Boolean(
            data.has_vest ?? data.vest_detected ?? data.vest ?? false
          );
          return {
            helmetDetected,
            vestDetected,
            helmetConfidence: helmetDetected
              ? Math.round(data.helmet_confidence ?? 93)
              : 0,
            vestConfidence: vestDetected
              ? Math.round(data.vest_confidence ?? 91)
              : 0,
          };
        }
      } catch {
        // Backend cavab vermədikdə kadrdan lokal analizə keçir
      }
    }

    return detectPpeFromSource(tempCanvas);
  }

  async function startCamera() {
    setCameraError("");
    setLiveChecked(false);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError("Tarayıcı kamera erişimini desteklemiyor.");
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
    } catch {
      setCameraError(
        "Kamera açılamadı. Tarayıcı kamera iznini kontrol edin veya görsel yükleyin."
      );
    }
  }

  function stopCamera() {
    if (videoRef.current && videoRef.current.srcObject) {
      videoRef.current.srcObject.getTracks().forEach((t) => t.stop());
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }

  useEffect(() => {
    if (!cameraActive) return;

    const timer = setInterval(async () => {
      if (busyRef.current || analyzing) return;
      busyRef.current = true;
      try {
        const result = await analyzeFrame(videoRef.current, canvasRef.current, false);
        if (result) {
          setEquipment({
            helmet: {
              detected: result.helmetDetected,
              confidence: result.helmetConfidence,
            },
            vest: {
              detected: result.vestDetected,
              confidence: result.vestConfidence,
            },
          });
          setLiveChecked(true);
        }
      } finally {
        busyRef.current = false;
      }
    }, 1200);

    return () => clearInterval(timer);
  }, [cameraActive, analyzing]);

  useEffect(() => {
    return () => stopCamera();
  }, []);

  async function finishWithDecision(helmetOk, vestOk, helmetConf = 0, vestConf = 0) {
    const missing = [];
    if (!helmetOk) missing.push("Baret");
    if (!vestOk) missing.push("Yelek");

    const approved = helmetOk && vestOk;
    const statusText = approved ? "İzin Verildi" : "Reddedildi";
    const equipmentSummary = approved
      ? "Baret + Yelek"
      : missing.length === 2
      ? "Baret ve Yelek Eksik"
      : `${missing.join(" ve ")} Eksik`;

    const now = new Date();
    const scanEntry = {
      id: Date.now(),
      date: now.toLocaleDateString("tr-TR").replaceAll("/", "."),
      time: now.toTimeString().slice(0, 5),
      equipmentSummary,
      status: statusText,
      approved,
      missing,
      workerName: user?.name || "Ahmet Yılmaz",
      sicilNo: user?.sicil_no || "#1042-AZ",
    };

    const saved = await persistScanRecord(scanEntry);
    stopCamera();

    navigate("/worker/decision", {
      state: {
        approved,
        missing,
        helmetConf,
        vestConf,
        entry: saved || scanEntry,
      },
    });
  }

  async function handleCompleteControl() {
    if (!cameraActive) {
      await startCamera();
      return;
    }

    setAnalyzing(true);
    busyRef.current = true;
    try {
      const result = await analyzeFrame(videoRef.current, canvasRef.current, true);
      const helmetOk = result ? result.helmetDetected : equipment.helmet.detected;
      const vestOk = result ? result.vestDetected : equipment.vest.detected;
      const hConf = result ? result.helmetConfidence : equipment.helmet.confidence;
      const vConf = result ? result.vestConfidence : equipment.vest.confidence;

      setEquipment({
        helmet: { detected: helmetOk, confidence: hConf },
        vest: { detected: vestOk, confidence: vConf },
      });
      setLiveChecked(true);
      setAnalyzing(false);
      busyRef.current = false;
      await finishWithDecision(helmetOk, vestOk, hConf, vConf);
    } catch {
      setAnalyzing(false);
      busyRef.current = false;
      await finishWithDecision(
        equipment.helmet.detected,
        equipment.vest.detected,
        equipment.helmet.confidence,
        equipment.vest.confidence
      );
    }
  }

  async function handleImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setAnalyzing(true);
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = async () => {
      let helmetOk = false;
      let vestOk = false;
      let hConf = 0;
      let vConf = 0;

      try {
        const formData = new FormData();
        formData.append("image", file);
        formData.append("camera_code", "KAMERA-01");
        const res = await api.post("/detections/analyze/", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        const data = res.data || {};
        helmetOk = Boolean(
          data.has_helmet ?? data.helmet_detected ?? data.helmet ?? false
        );
        vestOk = Boolean(
          data.has_vest ?? data.vest_detected ?? data.vest ?? false
        );
        hConf = helmetOk ? Math.round(data.helmet_confidence ?? 93) : 0;
        vConf = vestOk ? Math.round(data.vest_confidence ?? 91) : 0;
      } catch {
        const detected = await detectPpeFromSource(img);
        helmetOk = detected.helmetDetected;
        vestOk = detected.vestDetected;
        hConf = detected.helmetConfidence;
        vConf = detected.vestConfidence;
      }

      setEquipment({
        helmet: { detected: helmetOk, confidence: hConf },
        vest: { detected: vestOk, confidence: vConf },
      });
      setLiveChecked(true);
      setAnalyzing(false);
      URL.revokeObjectURL(objectUrl);
      e.target.value = "";
      await finishWithDecision(helmetOk, vestOk, hConf, vConf);
    };

    img.onerror = async () => {
      URL.revokeObjectURL(objectUrl);
      e.target.value = "";
      setAnalyzing(false);
      await finishWithDecision(false, false, 0, 0);
    };
    img.src = objectUrl;
  }

  const allReady =
    liveChecked && equipment.helmet.detected && equipment.vest.detected;
  const anyMissing =
    liveChecked && (!equipment.helmet.detected || !equipment.vest.detected);

  return (
    <div className="ppe-shell">
      <Sidebar mode="worker" />

      <main className="ppe-main">
        <div className="ppe-header-row">
          <div>
            <h1 className="ppe-title">Canlı Kontrol</h1>
            <p className="ppe-subtitle">
              PPE Guard AI / Güvenlik Yönetim Platformu
            </p>
          </div>
          <div className="ppe-online">
            <span className="ppe-online-dot" />
            Sistem Çevrimiçi
          </div>
        </div>

        <p style={{ fontSize: 13, color: "#9ca3af", marginTop: 18 }}>
          Kamera karşısında durun. Yapay zekâ ekipmanlarınızı kontrol etsin.
        </p>

        <div className="ppe-live-grid">
          <div className="ppe-card">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 10,
                marginBottom: 12,
                flexWrap: "wrap",
              }}
            >
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: "0.06em",
                  color: "#10b981",
                }}
              >
                KAMERA 01 • CANLI
              </span>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {!cameraActive ? (
                  <button
                    type="button"
                    onClick={startCamera}
                    style={{
                      padding: "6px 12px",
                      borderRadius: 8,
                      border: "1px solid rgba(16,185,129,0.4)",
                      background: "rgba(16,185,129,0.14)",
                      color: "#34d399",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Kamerayı Aç
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopCamera}
                    style={{
                      padding: "6px 12px",
                      borderRadius: 8,
                      border: "1px solid rgba(239,68,68,0.4)",
                      background: "rgba(239,68,68,0.14)",
                      color: "#fca5a5",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Kamerayı Kapat
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    padding: "6px 12px",
                    borderRadius: 8,
                    border: "1px solid rgba(255,255,255,0.1)",
                    background: "#172030",
                    color: "#e5e7eb",
                    fontSize: 12,
                    cursor: "pointer",
                  }}
                >
                  Görsel Yükle
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  style={{ display: "none" }}
                />
              </div>
            </div>

            <div className="ppe-camera-box">
              <video
                ref={videoRef}
                playsInline
                muted
                className="ppe-camera-video"
                style={{ display: cameraActive ? "block" : "none" }}
              />
              <canvas ref={canvasRef} style={{ display: "none" }} />

              {!cameraActive && (
                <div style={{ textAlign: "center", color: "#9ca3af", padding: 20 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: "#e5e7eb" }}>
                    Kamera kapalı
                  </div>
                  <div style={{ fontSize: 12, marginTop: 6 }}>
                    Kamerayı Aç veya Görsel Yükle butonuna basın.
                  </div>
                </div>
              )}
            </div>

            {cameraError && (
              <p style={{ fontSize: 12, color: "#fbbf24", marginTop: 10 }}>
                {cameraError}
              </p>
            )}
          </div>

          <div
            className="ppe-card"
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div>
              <h2 style={{ margin: "0 0 20px", fontSize: 18, fontWeight: 700 }}>
                Ekipman Durumu
              </h2>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  paddingBottom: 14,
                  marginBottom: 14,
                  borderBottom: "1px solid rgba(255,255,255,0.06)",
                }}
              >
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600 }}>Baret</div>
                  <div
                    style={{
                      fontSize: 12,
                      marginTop: 3,
                      color: !liveChecked
                        ? "#9ca3af"
                        : equipment.helmet.detected
                        ? "#10b981"
                        : "#f87171",
                    }}
                  >
                    {!liveChecked
                      ? "Kamera bekleniyor"
                      : equipment.helmet.detected
                      ? "Tespit edildi"
                      : "Tespit edilmedi"}
                  </div>
                </div>
                <div
                  style={{
                    fontSize: 14,
                    fontWeight: 700,
                    color: !liveChecked
                      ? "#9ca3af"
                      : equipment.helmet.detected
                      ? "#10b981"
                      : "#f87171",
                  }}
                >
                  {!liveChecked
                    ? "—"
                    : equipment.helmet.detected
                    ? `Baret • %${equipment.helmet.confidence}`
                    : "Yok"}
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  paddingBottom: 14,
                  marginBottom: 14,
                  borderBottom: "1px solid rgba(255,255,255,0.06)",
                }}
              >
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600 }}>
                    Reflektörlü Yelek
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      marginTop: 3,
                      color: !liveChecked
                        ? "#9ca3af"
                        : equipment.vest.detected
                        ? "#10b981"
                        : "#f87171",
                    }}
                  >
                    {!liveChecked
                      ? "Kamera bekleniyor"
                      : equipment.vest.detected
                      ? "Tespit edildi"
                      : "Tespit edilmedi"}
                  </div>
                </div>
                <div
                  style={{
                    fontSize: 14,
                    fontWeight: 700,
                    color: !liveChecked
                      ? "#9ca3af"
                      : equipment.vest.detected
                      ? "#10b981"
                      : "#f87171",
                  }}
                >
                  {!liveChecked
                    ? "—"
                    : equipment.vest.detected
                    ? `Var • %${equipment.vest.confidence}`
                    : "Yok"}
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600 }}>
                    Koruyucu Gözlük
                  </div>
                  <div style={{ fontSize: 12, marginTop: 3, color: "#10b981" }}>
                    Gerekli değil
                  </div>
                </div>
                <div style={{ fontSize: 14, color: "#6b7280" }}>—</div>
              </div>
            </div>

            <div style={{ marginTop: 24 }}>
              {allReady && (
                <div
                  style={{
                    padding: 14,
                    borderRadius: 10,
                    background: "#0d2e24",
                    border: "1px solid rgba(16,185,129,0.35)",
                    marginBottom: 14,
                  }}
                >
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 800,
                      letterSpacing: "0.05em",
                      color: "#34d399",
                    }}
                  >
                    GİRİŞ İÇİN UYGUN
                  </div>
                  <div style={{ fontSize: 12, color: "#d1fae5", marginTop: 4 }}>
                    Baret ve Yelek tespit edildi.
                  </div>
                </div>
              )}

              {anyMissing && (
                <div
                  style={{
                    padding: 14,
                    borderRadius: 10,
                    background: "#2f1117",
                    border: "1px solid rgba(239,68,68,0.4)",
                    marginBottom: 14,
                  }}
                >
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 800,
                      letterSpacing: "0.05em",
                      color: "#f87171",
                    }}
                  >
                    GİRİŞ UYGUN DEĞİL
                  </div>
                  <div style={{ fontSize: 12, color: "#fecaca", marginTop: 4 }}>
                    Eksik ekipman:{" "}
                    {!equipment.helmet.detected && !equipment.vest.detected
                      ? "Baret ve Yelek"
                      : !equipment.helmet.detected
                      ? "Baret"
                      : "Yelek"}
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={analyzing}
                onClick={handleCompleteControl}
                className="ppe-btn-green"
              >
                {analyzing
                  ? "Analiz Ediliyor..."
                  : cameraActive
                  ? "Kontrolü Tamamla"
                  : "Kamerayı Başlat ve Kontrol Et"}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}