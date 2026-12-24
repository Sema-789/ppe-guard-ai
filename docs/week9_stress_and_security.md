# Hafta 9: Stres Testi ve Güvenlik Raporu

- Tarih: 2026-12-24
- Hedefler: Stres testi senaryosu/çıktıları, birim-entegrasyon testleri, AI uç durum testleri, güvenlik kontrolü.

## 1. Birim / Entegrasyon & AI Uç Durum Testleri
- Komut: `python manage.py test tests_week9`
- Çıktı: (buraya yapıştır)

## 2. Stres Testi Çıktıları
- Lokal komut: `python stress_test.py --url http://127.0.0.1:8000/api/schema/ --total 30 --concurrency 10`
- Canlı komut: `python stress_test.py --url <RENDER_BACKEND_URL>/api/schema/ --total 20 --concurrency 5`
- Çıktı: (buraya yapıştır)

## 3. Güvenlik Kontrol Listesi
- [ ] `DEBUG=False` (Render)
- [ ] Güçlü `SECRET_KEY` (Render env)
- [ ] `CORS_ALLOWED_ORIGINS` yalnızca `https://ppe-guard-ai.vercel.app` ve gerekli lokal adresler
- [ ] JWT `alg=none` ve geçersiz token reddi doğrulandı
- [ ] Bozuk/uygunsuz dosya yüklemesinde `500` dönmüyor
## Otomatik Eklenen Test Çıktısı
Found 3 test(s).
System check identified no issues (0 silenced).
## Otomatik Eklenen Stres Çıktısı
URL=http://127.0.0.1:8000/api/schema/ Total=30 OK200=30 Err=0
Latency(ms) min=198.8 avg=1452.1 max=3500.4
