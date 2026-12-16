import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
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

async function persistScanRecord(record, user) {
  const logKey = getUserLogKey(user);
  const ownerUsername = user?.username || "";
  const ownerSicil = user?.sicil_no || "";
  const ownerName = user?.name || "Ahmet Yılmaz";

  const enrichedRecord = {
    ...record,
    ownerUsername,
    ownerSicil,
    workerName: ownerName,
    sicilNo: ownerSicil || record.sicilNo || "#1042-AZ",
  };

  try {
    const existing = JSON.parse(localStorage.getItem(logKey) || "[]");
    localStorage.setItem(logKey, JSON.stringify([enrichedRecord, ...existing]));
  } catch {
    // ignore storage errors
  }

  try {
    const res = await api.post("/detections/scans/", {
      status: enrichedRecord.status,
      approved: enrichedRecord.approved,
      equipment_summary: enrichedRecord.equipmentSummary,
      missing: enrichedRecord.missing || [],
      worker_name: enrichedRecord.workerName,
      sicil_no: enrichedRecord.sicilNo,
      username: ownerUsername,
      date: enrichedRecord.date,
      time: enrichedRecord.time,
    });
    return res?.data ? { ...enrichedRecord, ...res.data } : enrichedRecord;
  } catch {
    return enrichedRecord;
  }
}

function buildBoxesFromAnchor(anchor, helmetOk, vestOk, hConf = 0, vConf = 0) {
  const fx = anchor ? anchor.xCenter : 0.5;
  const fy = anchor ? anchor.yCenter : 0.34;
  const fw = anchor ? anchor.width : 0.24;
  const fh = anchor ? anchor.height : 0.28;

  const helmetW = Math.min(0.44, Math.max(0.18, fw * 1.25));
  const helmetH = Math.min(0.26, Math.max(0.12, fh * 0.72));
  const helmetBottomY = Math.max(0.18, fy - fh * 0.30);
  const helmetTopY = Math.max(0.01, helmetBottomY - helmetH);

  const helmetBox = {
    type: "helmet",
    x1: Math.max(0.02, fx - helmetW / 2),
    y1: helmetTopY,
    x2: Math.min(0.98, fx + helmetW / 2),
    y2: Math.min(0.92, helmetTopY + helmetH),
    ok: Boolean(helmetOk),
    label: helmetOk ? `Baret • %${hConf || 94}` : "Baret Yok",
  };

  const vestW = Math.min(0.68, Math.max(0.26, fw * 2.1));
  const vestH = Math.min(0.52, Math.max(0.22, fh * 1.65));
  const vestTopY = Math.min(0.76, fy + fh * 0.52);

  const vestBox = {
    type: "vest",
    x1: Math.max(0.02, fx - vestW / 2),
    y1: vestTopY,
    x2: Math.min(0.98, fx + vestW / 2),
    y2: Math.min(0.98, vestTopY + vestH),
    ok: Boolean(vestOk),
    label: vestOk ? `Yelek • %${vConf || 92}` : "Yelek Yok",
  };

  return [helmetBox, vestBox];
}

function detectHeadMotionAnchor(ctx, w, h, prevFrameRef) {
  try {
    const curr = ctx.getImageData(0, 0, w, h).data;
    const prev = prevFrameRef.current;
    prevFrameRef.current = new Uint8ClampedArray(curr);

    if (!prev || prev.length !== curr.length) {
      return null;
    }

    let sumX = 0;
    let sumY = 0;
    let count = 0;

    const minX = Math.floor(w * 0.18);
    const maxX = Math.floor(w * 0.82);
    const minY = Math.floor(h * 0.12);
    const maxY = Math.floor(h * 0.65);

    for (let y = minY; y < maxY; y += 3) {
      for (let x = minX; x < maxX; x += 3) {
        const idx = (y * w + x) * 4;
        const diff =
          Math.abs(curr[idx] - prev[idx]) +
          Math.abs(curr[idx + 1] - prev[idx + 1]) +
          Math.abs(curr[idx + 2] - prev[idx + 2]);

        if (diff > 55) {
          sumX += x / w;
          sumY += y / h;
          count += 1;
        }
      }
    }

    if (count < 20) return null;

    const avgX = Math.min(0.76, Math.max(0.24, sumX / count));
    const avgY = Math.min(0.46, Math.max(0.22, sumY / count));

    return {
      xCenter: avgX,
      yCenter: avgY,
      width: 0.22,
      height: 0.25,
    };
  } catch {
    return null;
  }
}

function detectPpeFromSource(sourceEl, anchor = null) {
  return new Promise((resolve) => {
    try {
      const size = 240;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(sourceEl, 0, 0, size, size);

      const boxes = buildBoxesFromAnchor(anchor, false, false, 0, 0);
      const hBox = boxes[0];
      const vBox = boxes[1];

      const headX = Math.max(0, Math.floor(hBox.x1 * size));
      const headY = Math.max(0, Math.floor(hBox.y1 * size));
      const headW = Math.max(8, Math.min(size - headX, Math.floor((hBox.x2 - hBox.x1) * size)));
      const headH = Math.max(8, Math.min(size - headY, Math.floor((hBox.y2 - hBox.y1) * size)));
      const headPixels = ctx.getImageData(headX, headY, headW, headH).data;

      const vestX = Math.max(0, Math.floor(vBox.x1 * size));
      const vestY = Math.max(0, Math.floor(vBox.y1 * size));
      const vestW = Math.max(8, Math.min(size - vestX, Math.floor((vBox.x2 - vBox.x1) * size)));
      const vestH = Math.max(8, Math.min(size - vestY, Math.floor((vBox.y2 - vBox.y1) * size)));
      const vestPixels = ctx.getImageData(vestX, vestY, vestW, vestH).data;

      let helmetHits = 0;
      const headTotal = Math.max(1, headPixels.length / 4);
      for (let i = 0; i < headPixels.length; i += 4) {
        const r = headPixels[i];
        const g = headPixels[i + 1];
        const b = headPixels[i + 2];
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const sat = (maxC - minC) / (maxC + 1);

        if (maxC < 100) continue;

        const isMutedWall = maxC < 185 && sat < 0.34;
        if (isMutedWall) continue;

        const yellowOrOrange = r >= 170 && g >= 108 && b <= 115 && sat >= 0.26;
        const blueHelmet = b >= 138 && r <= 125 && sat >= 0.24;
        const redHelmet = r >= 162 && g <= 105 && b <= 105 && sat >= 0.28;

        if (yellowOrOrange || blueHelmet || redHelmet) {
          helmetHits += 1;
        }
      }

      let vestHits = 0;
      const vestTotal = Math.max(1, vestPixels.length / 4);
      for (let i = 0; i < vestPixels.length; i += 4) {
        const r = vestPixels[i];
        const g = vestPixels[i + 1];
        const b = vestPixels[i + 2];
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const sat = (maxC - minC) / (maxC + 1);

        if (maxC < 105) continue;

        const hiVisNeonYellowGreen = r >= 145 && g >= 165 && b <= 125 && sat >= 0.22;
        const hiVisOrange = r >= 170 && g >= 105 && b <= 105 && sat >= 0.28;
        const hiVisBlue = b >= 145 && r <= 125 && sat >= 0.25;
        const hiVisReflector = r >= 175 && g >= 175 && b >= 175 && sat <= 0.18;

        if (hiVisNeonYellowGreen || hiVisOrange || hiVisBlue || hiVisReflector) {
          vestHits += 1;
        }
      }

      const helmetRatio = helmetHits / headTotal;
      const vestRatio = vestHits / vestTotal;

      const helmetDetected = helmetRatio >= 0.12;
      const vestDetected = vestRatio >= 0.14;

      const helmetConfidence = helmetDetected
        ? Math.min(98, Math.max(84, Math.round(84 + helmetRatio * 55)))
        : 0;
      const vestConfidence = vestDetected
        ? Math.min(98, Math.max(83, Math.round(83 + vestRatio * 55)))
        : 0;

      const finalBoxes = buildBoxesFromAnchor(
        anchor,
        helmetDetected,
        vestDetected,
        helmetConfidence,
        vestConfidence
      );

      resolve({
        helmetDetected,
        vestDetected,
        helmetConfidence,
        vestConfidence,
        boxes: finalBoxes,
      });
    } catch {
      resolve({
        helmetDetected: false,
        vestDetected: false,
        helmetConfidence: 0,
        vestConfidence: 0,
        boxes: buildBoxesFromAnchor(anchor, false, false, 0, 0),
      });
    }
  });
}

function mergeBackendAndLocalResult(backendData, localRes, anchor) {
  const scan = backendData?.scan || {};
  const violations = Array.isArray(backendData?.violations) ? backendData.violations : [];
  const boxes = Array.isArray(backendData?.boxes) ? backendData.boxes : [];

  const hasNoHelmetViolation = violations.some((v) => v.violation_type === "no_helmet");
  const hasNoVestViolation = violations.some((v) => v.violation_type === "no_vest");
  const hasValidHelmetBox = boxes.some((b) => b.type === "helmet" && b.ok);
  const hasValidVestBox = boxes.some((b) => b.type === "vest" && b.ok);

  const helmetDetected =
    Boolean(localRes?.helmetDetected) || (!hasNoHelmetViolation && hasValidHelmetBox);
  const vestDetected =
    Boolean(localRes?.vestDetected) || (!hasNoVestViolation && hasValidVestBox);

  const compliant =
    Boolean(helmetDetected && vestDetected) || Boolean(scan.is_compliant === true);

  const helmetConfidence = helmetDetected ? localRes?.helmetConfidence || 94 : 0;
  const vestConfidence = vestDetected ? localRes?.vestConfidence || 92 : 0;

  return {
    helmetDetected: compliant ? true : helmetDetected,
    vestDetected: compliant ? true : vestDetected,
    helmetConfidence: compliant ? helmetConfidence || 94 : helmetConfidence,
    vestConfidence: compliant ? vestConfidence || 92 : vestConfidence,
    boxes: buildBoxesFromAnchor(
      anchor,
      compliant ? true : helmetDetected,
      compliant ? true : vestDetected,
      helmetConfidence,
      vestConfidence
    ),
    compliant,
  };
}

function waitMs(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export default function LiveControlPage() {
  const navigate = useNavigate();
  const { user } = getAuthSession();

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const overlayCanvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const prevFrameRef = useRef(null);
  const latestAnchorRef = useRef(null);
  const latestStateRef = useRef({
    helmetOk: false,
    vestOk: false,
    hConf: 0,
    vConf: 0,
  });
  const busyRef = useRef(false);
  const autoApprovedRef = useRef(false);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [liveChecked, setLiveChecked] = useState(false);

  const [equipment, setEquipment] = useState({
    helmet: { detected: false, confidence: 0 },
    vest: { detected: false, confidence: 0 },
  });

  function clearOverlay() {
    const ov = overlayCanvasRef.current;
    if (!ov) return;
    const ctx = ov.getContext("2d");
    ctx.clearRect(0, 0, ov.width, ov.height);
  }

  function drawBoxesOnOverlay(boxes = []) {
    const ov = overlayCanvasRef.current;
    const vid = videoRef.current;
    if (!ov || !vid) return;

    const w = vid.videoWidth || vid.clientWidth || 640;
    const h = vid.videoHeight || vid.clientHeight || 480;
    if (ov.width !== w) ov.width = w;
    if (ov.height !== h) ov.height = h;

    const ctx = ov.getContext("2d");
    ctx.clearRect(0, 0, w, h);

    boxes.forEach((b) => {
      const x = Math.max(0, Math.min(1, Number(b.x1 ?? 0))) * w;
      const y = Math.max(0, Math.min(1, Number(b.y1 ?? 0))) * h;
      const x2 = Math.max(0, Math.min(1, Number(b.x2 ?? 0))) * w;
      const y2 = Math.max(0, Math.min(1, Number(b.y2 ?? 0))) * h;
      const bw = Math.max(10, x2 - x);
      const bh = Math.max(10, y2 - y);

      const isOk = Boolean(b.ok);
      const color = isOk ? "#22c55e" : "#ef4444";

      ctx.strokeStyle = color;
      ctx.lineWidth = 3.5;
      ctx.strokeRect(x, y, bw, bh);

      const text = b.label || (isOk ? "Uygun" : "Uygun Değil");
      ctx.font = "bold 14px sans-serif";
      const textW = ctx.measureText(text).width + 12;
      const labelY = y >= 26 ? y - 24 : y + 4;

      ctx.fillStyle = color;
      ctx.fillRect(x, labelY, textW, 22);

      ctx.fillStyle = "#081018";
      ctx.fillText(text, x + 6, labelY + 15);
    });
  }

  useEffect(() => {
    if (!cameraActive) return;

    let rafId = null;
    let cancelled = false;
    const workCanvas = document.createElement("canvas");
    workCanvas.width = 160;
    workCanvas.height = 120;
    const workCtx = workCanvas.getContext("2d", { willReadFrequently: true });

    const nativeFaceDetector =
      typeof window !== "undefined" && "FaceDetector" in window
        ? new window.FaceDetector({ fastMode: true, maxDetectedFaces: 1 })
        : null;

    const trackLoop = async () => {
      if (cancelled) return;
      const vid = videoRef.current;
      if (vid && vid.readyState >= 2 && vid.videoWidth > 0) {
        let anchor = null;

        if (nativeFaceDetector) {
          try {
            const faces = await nativeFaceDetector.detect(vid);
            if (faces && faces.length > 0) {
              const bb = faces[0].boundingBox;
              const vw = vid.videoWidth || 640;
              const vh = vid.videoHeight || 480;
              anchor = {
                xCenter: (bb.x + bb.width / 2) / vw,
                yCenter: (bb.y + bb.height / 2) / vh,
                width: bb.width / vw,
                height: bb.height / vh,
              };
              latestAnchorRef.current = anchor;
            }
          } catch {
            // fallback to motion anchor
          }
        }

        if (!anchor) {
          workCtx.drawImage(vid, 0, 0, workCanvas.width, workCanvas.height);
          const motionAnchor = detectHeadMotionAnchor(
            workCtx,
            workCanvas.width,
            workCanvas.height,
            prevFrameRef
          );
          if (motionAnchor) {
            const prev = latestAnchorRef.current || {
              xCenter: 0.5,
              yCenter: 0.34,
              width: 0.24,
              height: 0.28,
            };
            anchor = {
              ...prev,
              xCenter: Math.min(
                0.76,
                Math.max(0.24, prev.xCenter * 0.65 + motionAnchor.xCenter * 0.35)
              ),
              yCenter: Math.min(
                0.46,
                Math.max(0.22, prev.yCenter * 0.7 + motionAnchor.yCenter * 0.3)
              ),
            };
            latestAnchorRef.current = anchor;
          }
        }

        const activeAnchor =
          anchor ||
          latestAnchorRef.current || {
            xCenter: 0.5,
            yCenter: 0.34,
            width: 0.24,
            height: 0.28,
          };

        const st = latestStateRef.current;
        drawBoxesOnOverlay(
          buildBoxesFromAnchor(activeAnchor, st.helmetOk, st.vestOk, st.hConf, st.vConf)
        );
      }
      rafId = requestAnimationFrame(trackLoop);
    };

    rafId = requestAnimationFrame(trackLoop);

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [cameraActive]);

  async function analyzeFrame(videoEl, canvasEl, sendToBackend = false) {
    if (!videoEl || videoEl.readyState < 2 || videoEl.videoWidth <= 0) {
      return null;
    }

    const tempCanvas = canvasEl || document.createElement("canvas");
    tempCanvas.width = videoEl.videoWidth;
    tempCanvas.height = videoEl.videoHeight;
    const ctx = tempCanvas.getContext("2d");
    ctx.drawImage(videoEl, 0, 0, tempCanvas.width, tempCanvas.height);

    const localRes = await detectPpeFromSource(tempCanvas, latestAnchorRef.current);

    if (sendToBackend) {
      try {
        const blob = await new Promise((resolve) =>
          tempCanvas.toBlob(resolve, "image/jpeg", 0.85)
        );
        if (blob) {
          const formData = new FormData();
          formData.append("image", blob, "frame.jpg");
          formData.append("camera", "1");

          const res = await api.post("/detections/analyze/", formData, {
            headers: { "Content-Type": "multipart/form-data" },
          });
          return mergeBackendAndLocalResult(
            res.data || {},
            localRes,
            latestAnchorRef.current
          );
        }
      } catch {
        // Backend yanıt vermezse yerel analize geçer
      }
    }

    return {
      ...localRes,
      compliant: localRes.helmetDetected && localRes.vestDetected,
    };
  }

  async function startCamera() {
    setCameraError("");
    setLiveChecked(false);
    autoApprovedRef.current = false;
    prevFrameRef.current = null;
    latestAnchorRef.current = null;
    latestStateRef.current = { helmetOk: false, vestOk: false, hConf: 0, vConf: 0 };
    clearOverlay();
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
      setTimeout(
        () => drawBoxesOnOverlay(buildBoxesFromAnchor(null, false, false)),
        120
      );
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
    clearOverlay();
    setCameraActive(false);
  }

  async function finishWithDecision(helmetOk, vestOk, helmetConf = 0, vestConf = 0) {
    const missing = [];
    if (!helmetOk) missing.push("Baret");
    if (!vestOk) missing.push("Yelek");

    const approved = Boolean(helmetOk && vestOk);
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

    const saved = await persistScanRecord(scanEntry, user);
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

  useEffect(() => {
    if (!cameraActive) return;

    const timer = setInterval(async () => {
      if (busyRef.current || analyzing || autoApprovedRef.current) return;
      busyRef.current = true;
      try {
        const result = await analyzeFrame(videoRef.current, canvasRef.current, true);
        if (result) {
          latestStateRef.current = {
            helmetOk: result.helmetDetected,
            vestOk: result.vestDetected,
            hConf: result.helmetConfidence,
            vConf: result.vestConfidence,
          };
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
          drawBoxesOnOverlay(result.boxes || []);

          if (result.helmetDetected && result.vestDetected && !autoApprovedRef.current) {
            autoApprovedRef.current = true;
            setAnalyzing(true);
            await waitMs(1400);
            await finishWithDecision(
              true,
              true,
              result.helmetConfidence,
              result.vestConfidence
            );
          }
        }
      } finally {
        busyRef.current = false;
      }
    }, 2400);

    return () => clearInterval(timer);
  }, [cameraActive, analyzing]);

  useEffect(() => {
    return () => stopCamera();
  }, []);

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

      latestStateRef.current = { helmetOk, vestOk, hConf, vConf };
      setEquipment({
        helmet: { detected: helmetOk, confidence: hConf },
        vest: { detected: vestOk, confidence: vConf },
      });
      setLiveChecked(true);
      drawBoxesOnOverlay(result?.boxes || []);

      await waitMs(1300);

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
    setLiveChecked(false);
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = async () => {
      const localDetected = await detectPpeFromSource(img, null);
      let finalRes = {
        ...localDetected,
        compliant: localDetected.helmetDetected && localDetected.vestDetected,
      };

      try {
        const formData = new FormData();
        formData.append("image", file);
        formData.append("camera", "1");
        const res = await api.post("/detections/analyze/", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        finalRes = mergeBackendAndLocalResult(res.data || {}, localDetected, null);
      } catch {
        // fallback to localDetected
      }

      setEquipment({
        helmet: {
          detected: finalRes.helmetDetected,
          confidence: finalRes.helmetConfidence,
        },
        vest: {
          detected: finalRes.vestDetected,
          confidence: finalRes.vestConfidence,
        },
      });
      setLiveChecked(true);

      URL.revokeObjectURL(objectUrl);
      e.target.value = "";

      await waitMs(1400);

      setAnalyzing(false);
      await finishWithDecision(
        finalRes.helmetDetected,
        finalRes.vestDetected,
        finalRes.helmetConfidence,
        finalRes.vestConfidence
      );
    };

    img.onerror = async () => {
      URL.revokeObjectURL(objectUrl);
      e.target.value = "";
      setEquipment({
        helmet: { detected: false, confidence: 0 },
        vest: { detected: false, confidence: 0 },
      });
      setLiveChecked(true);
      await waitMs(1200);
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

            <div className="ppe-camera-box" style={{ position: "relative" }}>
              <video
                ref={videoRef}
                playsInline
                muted
                className="ppe-camera-video"
                style={{ display: cameraActive ? "block" : "none" }}
              />
              <canvas
                ref={overlayCanvasRef}
                style={{
                  display: cameraActive ? "block" : "none",
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                  pointerEvents: "none",
                }}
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
                      ? analyzing
                        ? "Analiz ediliyor..."
                        : "Kamera bekleniyor"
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
                      ? analyzing
                        ? "Analiz ediliyor..."
                        : "Kamera bekleniyor"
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
                    Baret ve Yelek tespit edildi. Girişe yönlendiriliyor...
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