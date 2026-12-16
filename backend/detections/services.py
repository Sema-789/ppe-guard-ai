from pathlib import Path

from django.conf import settings
from PIL import Image, ImageOps
from rest_framework.exceptions import APIException, ValidationError

from .models import Camera, ScanLog, Violation

try:
    from ultralytics import YOLO
except ImportError:
    YOLO = None


_MODEL_CACHE = None
ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}
MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB

# Modelin sinif adları (kiçik hərflə). Bizim model: helmet, vest
HELMET_LABELS = {"helmet", "hardhat", "hard_hat", "hard-hat", "hard hat"}
VEST_LABELS = {"vest", "safety_vest", "safety-vest", "safety vest"}

# settings.YOLO_MODEL_PATH təyin olunmayıbsa istifadə olunan yol (layihə kökünə nisbətən)
DEFAULT_MODEL_PATH = Path("models/best.pt")
RAW_CONF = 0.10  # modeli aşağı hədlə bir dəfə işlədirik, hədləri özümüz tətbiq edirik


class ModelUnavailable(APIException):
    """Model yüklənməyibsə səssiz DENIED vermək əvəzinə 503 qaytarılır."""
    status_code = 503
    default_detail = "AI model əlçatan deyil."
    default_code = "model_unavailable"


def validate_image_input(image_file):
    if image_file is None:
        raise ValidationError({"image": "Şəkil faylı göndərilməyib."})

    file_size = getattr(image_file, "size", None)
    if file_size is not None and file_size <= 0:
        raise ValidationError({"image": "Göndərilən şəkil faylı boşdur."})
    if file_size is not None and file_size > MAX_IMAGE_SIZE_BYTES:
        raise ValidationError({"image": "Şəkil ölçüsü maksimum 10 MB ola bilər."})

    file_name = getattr(image_file, "name", "") or ""
    ext = Path(file_name).suffix.lower()
    if ext and ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise ValidationError({
            "image": f"Dəstəklənməyən fayl formatı ({ext}). İcazə verilən formatlar: {', '.join(sorted(ALLOWED_IMAGE_EXTENSIONS))}."
        })

    if hasattr(image_file, "seek"):
        try:
            image_file.seek(0)
        except Exception:
            pass


def _candidate_model_paths():
    raw = getattr(settings, "YOLO_MODEL_PATH", None) or DEFAULT_MODEL_PATH
    p = Path(str(raw))
    if p.is_absolute():
        return [p]
    base = Path(settings.BASE_DIR)
    return [Path.cwd() / p, base / p, base.parent / p]


def get_yolo_model():
    """Modeli yükləyir. Alınmasa aydın xəta qaldırır (səssiz 'mock' qərar YOXDUR)."""
    global _MODEL_CACHE
    if _MODEL_CACHE is not None:
        return _MODEL_CACHE

    if YOLO is None:
        raise ModelUnavailable("ultralytics qurulmayıb. Həll: pip install ultralytics")

    candidates = _candidate_model_paths()
    model_path = next((p for p in candidates if p.exists()), None)
    if model_path is None:
        raise ModelUnavailable(
            "Model faylı tapılmadı. Yoxlanılan yollar: " + " | ".join(str(p) for p in candidates)
        )

    try:
        model = YOLO(str(model_path))
    except Exception as exc:
        raise ModelUnavailable(f"Model yüklənmədi ({model_path}): {exc}")

    names = {str(n).lower() for n in model.names.values()}
    if not (names & HELMET_LABELS and names & VEST_LABELS):
        raise ModelUnavailable(
            f"Yanlış model faylı ({model_path}). Siniflər: {sorted(names)}. "
            "Baret və yelek siniflərini öyrənmiş models/best.pt göstərilməlidir."
        )

    _MODEL_CACHE = model
    _MODEL_CACHE.model_path_str = str(model_path)
    return _MODEL_CACHE


def _load_image(image_file):
    """Django UploadedFile -> PIL (EXIF dönməsi düzəldilir, format JPEG/RGB-yə gətirilir)."""
    try:
        if hasattr(image_file, "seek"):
            image_file.seek(0)
        img = Image.open(image_file)
        return ImageOps.exif_transpose(img).convert("RGB")
    except Exception:
        raise ValidationError({"image": "Şəkil oxunmadı. Fayl zədəlidir və ya format səhvdir."})


def _thresholds():
    default = float(getattr(settings, "YOLO_CONFIDENCE_THRESHOLD", 0.5))
    helmet_thr = float(getattr(settings, "YOLO_HELMET_THRESHOLD", default))
    vest_thr = float(getattr(settings, "YOLO_VEST_THRESHOLD", default))
    return helmet_thr, vest_thr


def _pixel_ppe_stats(image_rgb, box_xyxy, mode: str):
    """
    Aşkarlanan qutu daxilində sahə və təhlükəsizlik avadanlığı piksel uyğunluğunu ölçür.
    """
    w_img, h_img = image_rgb.size
    if w_img <= 0 or h_img <= 0 or box_xyxy is None:
        return {"area_ratio": 0.0, "hi_vis_ratio": 0.0, "ok": False}

    x1, y1, x2, y2 = [float(v) for v in box_xyxy]
    x1 = max(0.0, min(x1, float(w_img)))
    y1 = max(0.0, min(y1, float(h_img)))
    x2 = max(0.0, min(x2, float(w_img)))
    y2 = max(0.0, min(y2, float(h_img)))

    bw = max(0.0, x2 - x1)
    bh = max(0.0, y2 - y1)
    if bw < 12.0 or bh < 12.0:
        return {"area_ratio": 0.0, "hi_vis_ratio": 0.0, "ok": False}

    area_ratio = (bw * bh) / float(w_img * h_img)

    crop = image_rgb.crop((int(x1), int(y1), int(x2), int(y2))).resize((64, 64))
    pixels = list(crop.getdata())
    if not pixels:
        return {"area_ratio": area_ratio, "hi_vis_ratio": 0.0, "ok": False}

    matched_count = 0
    pure_white_count = 0

    for r, g, b in pixels:
        if r >= 246 and g >= 246 and b >= 246:
            pure_white_count += 1
            continue

        max_c = max(r, g, b)
        min_c = min(r, g, b)
        sat = (max_c - min_c) / float(max_c + 1)

        if mode == "helmet":
            # Kaska üçün daha aydın/doymuş təhlükəsizlik rəngləri
            is_yellow_ppe = (r >= 165 and g >= 110 and b <= 115 and sat >= 0.30)
            is_orange_ppe = (r >= 170 and 65 <= g <= 165 and b <= 100 and sat >= 0.38)
            is_red_blue_green_ppe = (max_c >= 120 and sat >= 0.35)
            if is_yellow_ppe or is_orange_ppe or is_red_blue_green_ppe:
                matched_count += 1
        else:
            # Yalnız aydın təhlükəsizlik jileti rəngləri (sarı/narıncı, parlaq yaşıl, mavi və ya parlaq reflektor)
            is_hi_vis = (
                (r >= 170 and g >= 115 and b <= 110 and sat >= 0.28)
                or (g >= 155 and r >= 85 and b <= 120 and sat >= 0.25)
                or (b >= 150 and sat >= 0.35)
                or (r >= 200 and g >= 200 and b >= 200 and sat <= 0.12)
            )
            if is_hi_vis:
                matched_count += 1

    white_ratio = pure_white_count / float(len(pixels))
    hi_vis_ratio = matched_count / float(len(pixels))

    if mode == "helmet" and white_ratio > 0.70:
        return {"area_ratio": round(area_ratio, 5), "hi_vis_ratio": round(hi_vis_ratio, 4), "ok": False}

    min_area = 0.0020 if mode == "helmet" else 0.0030
    min_ratio = 0.22 if mode == "helmet" else 0.22
    ok = (area_ratio >= min_area) and (hi_vis_ratio >= min_ratio)

    return {
        "area_ratio": round(area_ratio, 5),
        "hi_vis_ratio": round(hi_vis_ratio, 4),
        "ok": ok,
    }


def detect_ppe(model, image, raw_conf):
    """
    Hər sinif üçün etibar dəyərini, sayı, piksel təsdiqini və qutu koordinatlarını qaytarır.
    """
    try:
        result = model.predict(
            image,
            conf=raw_conf,
            imgsz=640,
            device=getattr(settings, "YOLO_DEVICE", "cpu"),
            verbose=False,
        )[0]
    except Exception as exc:
        raise ValidationError({"image": f"AI model analizi zamanı xəta baş verdi: {exc}"})

    w_img, h_img = image.size
    stats = {
        "helmet_conf": 0.0,
        "vest_conf": 0.0,
        "helmet_count": 0,
        "vest_count": 0,
        "person_count": 0,
        "helmet_pixel_ok": False,
        "vest_pixel_ok": False,
        "helmet_pixel_ratio": 0.0,
        "vest_pixel_ratio": 0.0,
        "helmet_on_head": False,
        "boxes": [],
    }

    names = result.names or {}
    for box in result.boxes:
        label = str(names.get(int(box.cls[0]), "")).lower().strip()
        conf = float(box.conf[0])
        xyxy = box.xyxy[0].tolist() if getattr(box, "xyxy", None) is not None and len(box.xyxy) > 0 else None
        if not xyxy or w_img <= 0 or h_img <= 0:
            continue

        x1, y1, x2, y2 = [float(v) for v in xyxy]
        norm_box = {
            "x1": round(max(0.0, min(1.0, x1 / w_img)), 4),
            "y1": round(max(0.0, min(1.0, y1 / h_img)), 4),
            "x2": round(max(0.0, min(1.0, x2 / w_img)), 4),
            "y2": round(max(0.0, min(1.0, y2 / h_img)), 4),
            "conf": round(conf, 2),
        }

        if label in HELMET_LABELS:
            px = _pixel_ppe_stats(image, xyxy, "helmet")
            on_head = (norm_box["y1"] <= 0.55) and px["ok"]
            if px["ok"]:
                stats["helmet_count"] += 1
                stats["helmet_conf"] = max(stats["helmet_conf"], conf)
                stats["helmet_pixel_ok"] = True
                stats["helmet_pixel_ratio"] = max(stats["helmet_pixel_ratio"], px["hi_vis_ratio"])
                if on_head:
                    stats["helmet_on_head"] = True

            stats["boxes"].append({
                "type": "helmet",
                "label": f"Helmet {'(Head)' if on_head else '(In Hand)'} {conf:.2f}",
                "ok": bool(on_head and conf >= 0.25),
                **norm_box,
            })

        elif label in VEST_LABELS:
            px = _pixel_ppe_stats(image, xyxy, "vest")
            if px["ok"]:
                stats["vest_count"] += 1
                stats["vest_conf"] = max(stats["vest_conf"], conf)
                stats["vest_pixel_ok"] = True
                stats["vest_pixel_ratio"] = max(stats["vest_pixel_ratio"], px["hi_vis_ratio"])

            stats["boxes"].append({
                "type": "vest",
                "label": f"Vest {conf:.2f}",
                "ok": bool(px["ok"] and conf >= 0.25),
                **norm_box,
            })

        elif label == "person":
            stats["person_count"] += 1

    return stats


def analyze_image_and_log(camera: Camera, image_file):
    if camera is None:
        raise ValidationError({"camera": "Kamera tapılmadı."})

    validate_image_input(image_file)
    model = get_yolo_model()
    image = _load_image(image_file)

    helmet_thr, vest_thr = _thresholds()
    effective_helmet_thr = min(helmet_thr, 0.25)
    effective_vest_thr = min(vest_thr, 0.25)

    det = detect_ppe(model, image, raw_conf=min(RAW_CONF, effective_helmet_thr, effective_vest_thr))

    detected_people = det["person_count"]
    required_count = 1

    helmet_ok = (
        det["helmet_pixel_ok"]
        and det["helmet_on_head"]
        and det["helmet_conf"] >= effective_helmet_thr
        and det["helmet_count"] >= required_count
    )
    vest_ok = (
        det["vest_pixel_ok"]
        and det["vest_conf"] >= effective_vest_thr
        and det["vest_count"] >= required_count
    )

    detected_violations = []
    if not helmet_ok:
        detected_violations.append({
            "violation_type": "no_helmet",
            "confidence": round(1.0 - det["helmet_conf"], 4),
        })
    if not vest_ok:
        detected_violations.append({
            "violation_type": "no_vest",
            "confidence": round(1.0 - det["vest_conf"], 4),
        })

    total_persons = max(1, detected_people)
    is_compliant = (len(detected_violations) == 0) and helmet_ok and vest_ok
    compliant_persons = total_persons if is_compliant else 0

    import sys
    sys.stderr.write(
        f"\n[PPE-DEBUG] on_head={det['helmet_on_head']} | "
        f"helmet={det['helmet_conf']:.2f} (cnt={det['helmet_count']}, px={det['helmet_pixel_ratio']:.2f}) | "
        f"vest={det['vest_conf']:.2f} (cnt={det['vest_count']}, px={det['vest_pixel_ratio']:.2f}) -> "
        f"{'APPROVED' if is_compliant else 'DENIED'}\n"
    )
    sys.stderr.flush()

    scan = ScanLog.objects.create(
        camera=camera,
        total_persons=total_persons,
        compliant_persons=compliant_persons,
        is_compliant=is_compliant,
    )

    created_violations = []
    for item in detected_violations:
        v = Violation.objects.create(
            scan_log=scan,
            camera=camera,
            violation_type=item["violation_type"],
            confidence=item["confidence"],
        )
        created_violations.append(v)

    return {
        "model_used": getattr(model, "model_path_str", "yolo"),
        "scan": scan,
        "violations": created_violations,
        "boxes": det["boxes"],
    }