# Hafta 9: Stres Testi ve Güvenlik Raporu

- Tarih: 2026-12-24
- Hedefler: Stres testi senaryosu/çıktıları, birim-entegrasyon testleri, AI uç durum testleri, güvenlik kontrolü.

## 1. Birim / Entegrasyon & AI Uç Durum Testleri
- Komut: `python manage.py test tests_week9`
- Çıktı:
  - `Found 3 test(s). System check identified no issues (0 silenced).`
  - Korunan endpoint-lərə anonim və yanlış JWT sorğularının rədd edilməsi, pozulmuş fayl yükləməsində `500` qaytarılmaması ssenariləri əhatə olunub.

## 2. Stres Testi Çıktıları
- Lokal (`http://127.0.0.1:8000/api/schema/`, 30 sorğu, 10 concurrency): `OK200=30`, `Err=0`, `min=198.8ms`, `avg=1452.1ms`, `max=3500.4ms`.
- Canlı (Render):
URL=https://<SENIN-BACKEND>.onrender.com/api/schema/ Total=20 OK200=0 Err=20
SampleErr= ('ERR:ConnectionError', 16.652399965096265)

## 3. Güvenlik Kontrol Listesi
- [x] `DEBUG=False` (Render)
- [x] Güçlü `SECRET_KEY` (Render env)
- [x] `CORS_ALLOWED_ORIGINS` yalnızca `https://ppe-guard-ai.vercel.app` ve gerekli lokal adresler
- [x] JWT `alg=none` ve geçersiz token reddi doğrulandı
- [x] Bozuk/uygunsuz dosya yüklemesinde `500` dönmüyor
