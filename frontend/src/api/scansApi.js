import api from "./client";

const LOCAL_KEY = "ppe_scan_logs";

export function readLocalScans() {
  try {
    const raw = JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

export function writeLocalScans(list) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

export function prependLocalScan(record) {
  const existing = readLocalScans();
  const updated = [record, ...existing];
  writeLocalScans(updated);
  return updated;
}

async function resolveDefaultCameraId() {
  try {
    const res = await api.get("/cameras/");
    const list = Array.isArray(res.data)
      ? res.data
      : Array.isArray(res.data?.results)
      ? res.data.results
      : [];
    if (list.length > 0 && list[0]?.id !== undefined) {
      return list[0].id;
    }
  } catch {
    // ignore
  }
  return 1;
}

function normalizeScanItem(item, index = 0) {
  const isCompliant = Boolean(
    item.is_compliant ?? item.approved ?? item.status === "İzin Verildi"
  );
  const dt = item.scanned_at ? new Date(item.scanned_at) : null;

  const datePart =
    item.date ||
    (dt && !Number.isNaN(dt.getTime())
      ? dt.toLocaleDateString("tr-TR").replaceAll("/", ".")
      : "03.12.2026");

  const timePart =
    item.time ||
    (dt && !Number.isNaN(dt.getTime())
      ? dt.toTimeString().slice(0, 5)
      : "00:00");

  const equipmentSummary =
    item.equipmentSummary ||
    (isCompliant ? "Baret + Yelek" : "Ekipman Eksik");

  return {
    id: item.id ?? `${Date.now()}-${index}`,
    camera: item.camera ?? 1,
    cameraCode: item.camera_code || "KAM-01",
    date: datePart,
    time: timePart,
    equipmentSummary,
    status: item.status || (isCompliant ? "İzin Verildi" : "Reddedildi"),
    approved: isCompliant,
    totalPersons: item.total_persons ?? 1,
    compliantPersons: item.compliant_persons ?? (isCompliant ? 1 : 0),
    isCompliant,
    inferenceMs: item.inference_ms ?? null,
    fromBackend: item.id !== undefined,
  };
}

// READ (GET)
export async function fetchScans() {
  try {
    const res = await api.get("/detections/scans/");
    const payload = Array.isArray(res.data)
      ? res.data
      : Array.isArray(res.data?.results)
      ? res.data.results
      : [];
    const normalized = payload.map((row, i) => normalizeScanItem(row, i));
    writeLocalScans(normalized);
    return { items: normalized, source: "backend" };
  } catch {
    return { items: readLocalScans(), source: "local" };
  }
}

// CREATE (POST)
export async function createScan(entry) {
  const updatedLocal = prependLocalScan(entry);
  const cameraId = entry.camera || (await resolveDefaultCameraId());
  const isCompliant = Boolean(entry.approved ?? entry.isCompliant);

  try {
    const payload = {
      camera: cameraId,
      total_persons: entry.totalPersons ?? 1,
      compliant_persons: entry.compliantPersons ?? (isCompliant ? 1 : 0),
      is_compliant: isCompliant,
      inference_ms: entry.inferenceMs ?? 15.0,
    };
    const res = await api.post("/detections/scans/", payload);
    const saved = normalizeScanItem({ ...entry, ...(res.data || {}) });
    const synced = [
      saved,
      ...updatedLocal.filter((x) => String(x.id) !== String(entry.id)),
    ];
    writeLocalScans(synced);
    return { record: saved, source: "backend" };
  } catch {
    return { record: entry, source: "local" };
  }
}

// UPDATE (PATCH)
export async function updateScanRecord(id, patchData) {
  const current = readLocalScans();
  const nextLocal = current.map((item) =>
    String(item.id) === String(id) ? { ...item, ...patchData } : item
  );
  writeLocalScans(nextLocal);

  const backendPatch = {};
  if (typeof patchData.approved === "boolean") {
    backendPatch.is_compliant = patchData.approved;
    backendPatch.compliant_persons = patchData.approved ? 1 : 0;
  }
  if (typeof patchData.is_compliant === "boolean") {
    backendPatch.is_compliant = patchData.is_compliant;
  }

  try {
    const res = await api.patch(`/detections/scans/${id}/`, backendPatch);
    return { record: normalizeScanItem(res.data || {}), source: "backend" };
  } catch {
    return { record: patchData, source: "local" };
  }
}

// DELETE (DELETE)
export async function deleteScanRecord(id) {
  const current = readLocalScans();
  const nextLocal = current.filter((item) => String(item.id) !== String(id));
  writeLocalScans(nextLocal);

  try {
    await api.delete(`/detections/scans/${id}/`);
    return { deleted: true, source: "backend" };
  } catch {
    return { deleted: true, source: "local" };
  }
}