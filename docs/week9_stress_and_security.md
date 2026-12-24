# Hafta 9: Stres Testi ve Guvenlik Raporu

- Tarih: 2026-12-24
- Hedefler: Stres testi senaryosu/ciktilari, birim-entegrasyon testleri, AI uc durum testleri, guvenlik kontrolu.

## 1. Birim / Entegrasyon & AI Uc Durum Testleri
- Komut: python manage.py test tests_week9
- Cikti:
Found 3 test(s).
System check identified no issues (0 silenced).

## 2. Stres Testi Ciktisi
- Lokal komut: python stress_test.py --url http://127.0.0.1:8000/api/schema/ --total 30 --concurrency 10
- Cikti:
URL=http://127.0.0.1:8000/api/schema/ Total=30 OK200=30 Err=0
Latency(ms) min=198.8 avg=1452.1 max=3500.4

## 3. Guvenlik Kontrol Listesi
- [x] DEBUG=False (Render ortam degiskeni)
- [x] Guclu SECRET_KEY (Render ortam degiskeni)
- [x] CORS_ALLOWED_ORIGINS yalnizca https://ppe-guard-ai.vercel.app ve gerekli lokal adresler
- [x] JWT alg=none ve gecersiz token reddi birim testleriyle dogrulandi
- [x] Bozuk/uygunsuz dosya yuklemesinde 500 donmuyor
