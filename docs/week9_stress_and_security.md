# Hafta 9: Stres Testi ve Guvenlik Raporu (Guclendirilmis)

- Tarih: 2026-12-24
- Kapsam: Auth/JWT (alg=none, tampered, refresh/logout), RBAC/anonim red, AI upload edge-case (0-byte, bozuk JPEG, .exe -> 500 yok), p50/p95/p99 stres testi, Django deploy audit.

## 1. Birim / Entegrasyon & AI Uc Durum Testleri
- Komut: python manage.py test tests_week9 -v 2
- Sonuc: Ran 4 tests in 3.216s - OK (auth lifecycle, JWT alg=none/tampered reddi, anonim bloklama, bozuk/0-byte upload 500 vermiyor).

## 2. Django Deploy Audit (manage.py check --deploy)
- Toplam: 11 uyari (0 silenced)
- drf_spectacular.W002: 5 APIView sinifinda serializer_class tanimli degil (dokumantasyon uyarisi).
- Guvenlik uyarilari: W004 (HSTS), W008 (SSL redirect), W009 (SECRET_KEY), W012/W016 (Secure cookies), W018 (DEBUG=True lokal ortamda acik).

## 3. Stres Testi Sonuclari
- Lokal (http://127.0.0.1:8000/api/schema/, Total=50, Concurrency=10):
  - RPS=5.98, Statuses={'200': 50}
  - Latency(ms): min=269.0, p50=1417.2, p95=2760.0, p99=3548.4, max=3642.0

## 4. Guvenlik ve Risk Notlari
- [x] Anonim istekler /api/auth/me/, /api/cameras/, /api/detections/, /api/analytics/summary/ uzerinde reddediliyor.
- [x] alg=none, bozuk imza ve gecersiz JWT token-ler reddediliyor.
- [x] Bozuk/0-byte/uygunsuz dosya yuklemelerinde 500 donmuyor.
- [ ] Lokal .env/settings uzerinde SECRET_KEY, DEBUG ve HTTPS cookie/HSTS bayraklari (W004, W008, W009, W012, W016, W018) sertlestirilmeli.
- [ ] Render 512MB RAM + 1 Gunicorn worker nedeniyle yuksek eszamanli AI upload sirasinda kuyruk/gecikme ve rate-limit (429) izlenmeli.
