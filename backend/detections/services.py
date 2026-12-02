from pathlib import Path
from django.conf import settings
from rest_framework.exceptions import ValidationError
from .models import Camera, ScanLog, Violation

try:
    from ultralytics import YOLO
except ImportError:
    YOLO = None


_MODEL_CACHE = None
ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}
MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB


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


def get_yolo_model():
    global _MODEL_CACHE
    if _MODEL_CACHE is not None:
        return _MODEL_CACHE
    model_path = Path(getattr(settings, "YOLO_MODEL_PATH", "yolov8n.pt"))
    if YOLO is None or not model_path.exists():
        return None
    try:
        _MODEL_CACHE = YOLO(str(model_path))
        return _MODEL_CACHE
    except Exception:
        return None


def analyze_image_and_log(camera: Camera, image_file):
    if camera is None:
        raise ValidationError({"camera": "Kamera tapılmadı."})

    validate_image_input(image_file)
    model = get_yolo_model()
    conf_threshold = float(getattr(settings, "YOLO_CONFIDENCE_THRESHOLD", 0.35))

    if model is None:
        total_persons = 1
        compliant_persons = 0
        detected_violations = [
            {
                "violation_type": "no_helmet",
                "confidence": 0.85,
            }
        ]
        model_used = "fallback_mock"
    else:
        try:
            results = model(image_file, conf=conf_threshold)
            total_persons = 0
            compliant_persons = 0
            detected_violations = []

            for r in results:
                names = r.names or {}
                boxes = r.boxes
                if boxes is None:
                    continue
                for box in boxes:
                    cls_id = int(box.cls[0])
                    conf = float(box.conf[0])
                    label = str(names.get(cls_id, "")).lower()

                    if "person" in label:
                        total_persons += 1
                    elif "no_helmet" in label or "without_helmet" in label:
                        detected_violations.append({
                            "violation_type": "no_helmet",
                            "confidence": round(conf, 4),
                        })
                    elif "no_vest" in label or "without_vest" in label:
                        detected_violations.append({
                            "violation_type": "no_vest",
                            "confidence": round(conf, 4),
                        })

            compliant_persons = max(total_persons - len(detected_violations), 0)
            model_used = str(getattr(settings, "YOLO_MODEL_PATH", "yolov8n.pt"))
        except Exception as exc:
            raise ValidationError({"image": f"AI model analizi zamanı xəta baş verdi: {exc}"})

    is_compliant = len(detected_violations) == 0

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
        "model_used": model_used,
        "scan": scan,
        "violations": created_violations,
    }
