# Hafta 6 – AI Entegrasyonu ve Hata Analizi Raporu

## 1. AI Servis ve Veritabanı Bağlantısı
- Analiz akışı `backend/detections/services.py` içindeki `analyze_image_and_log()` fonksiyonu ve `DetectionAnalyzeViewSet` (`/api/detections/analyze/`) üzerinden çalışır.
- Model ağırlığı `get_yolo_model()` ile önbelleğe alınarak (`_MODEL_CACHE`) yüklenir; ağırlık dosyası bulunamazsa kontrollü `fallback_mock` moduna geçer.
- Analiz sonuçları `ScanLog` ve (varsa) `Violation` tablolarına kaydedilir.

## 2. Girdi Doğrulama (Input Validation) ve Hata Senaryoları

| Senaryo | Girdi / Durum | Sistem Davranışı | Çözüm / Önlem |
| :--- | :--- | :--- | :--- |
| Boş veya eksik görsel | `size <= 0` veya `image` yok | `400 Bad Request` / `ValidationError` döner | `validate_image_input()` ile boş dosya engellendi |
| Desteklenmeyen uzantı | `.txt`, `.exe`, `.pdf` vb. | `400 Bad Request` / `ValidationError` döner | İzinli uzantılar (`.jpg`, `.jpeg`, `.png`, `.webp`, `.bmp`) sınırlandı |
| Aşırı büyük görsel | `> 10 MB` dosya boyutu | `400 Bad Request` / `ValidationError` döner | `MAX_IMAGE_SIZE_BYTES = 10 MB` kontrolü eklendi |
| Model dosyası / kütüphane eksikliği | `.pt` yok veya `ultralytics` kurulu değil | Servis çökmez, `fallback_mock` ile çalışır | `get_yolo_model()` güvenli fallback döndürür |
| Çalışma anı (runtime) model hatası | Bozuk görsel veya inference hatası | Kontrollü `ValidationError` mesajı döner | `model(...)` çağrısı `try/except` bloğuna alındı |
| Yetkisiz erişim (`401`) | Eksik veya geçersiz JWT token | Analiz ve tarama geçmişi istekleri reddediliyordu | İlgili viewset'lerde izin yapılandırması güncellendi |

## 3. Hata Analizi ve İyileştirme Notları
- Gerçek saha koşullarında düşük ışık, uzak mesafe ve kısmi kapanma (occlusion) baret/yelek tespitinde `false negative` riskini artırabilir.
- `YOLO_CONFIDENCE_THRESHOLD` (`0.35`) ve model versiyonu (`YOLOv8n` / `YOLOv8s`) ayarları ortam değişkenleri üzerinden yönetilebilir.
