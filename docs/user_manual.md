# PPE Guard AI - Kullanici Kilavuzu (v1.0)

**PPE Guard AI**, is sahalarinda kisisel koruyucu donanim (KKD - baret, yelek, eldiven vb.) tespiti, kamera yonetimi ve analitik raporlarin izlenmesi icin gelistirilmis web ve API platformudur.

- **Frontend:** React + Vite (Vercel)
- **Backend:** Django REST Framework + SimpleJWT + `drf-spectacular` (Render)
- **Veritabani:** PostgreSQL
- **AI Modeli:** YOLO (`best.pt`)

## 1. Sisteme Giris ve Oturum Yonetimi
1. Tarayicida uygulama arayuzunu (veya yerel adresi) acin.
2. Yeni hesap gerekiyorsa kayit olun (`POST /api/auth/register/`), mevcut hesabiniz varsa kullanici adi/e-posta ve sifre ile giris yapin (`POST /api/auth/login/`).
3. Oturum **JWT** ile yonetilir: `access` token isteklerde `Bearer` basligi ile gonderilir, `refresh` token oturumu yeniler (`POST /api/auth/refresh/`).
4. Mevcut kullanici bilgisi icin `/api/auth/me/` uzerinden kontrol saglayin.
5. Isleminiz bittiginde **Cikis (Logout)** butonuna basin (`POST /api/auth/logout/`).

## 2. Kamera Yonetimi (`/api/cameras/`)
1. **Kameralar** bolumunde mevcut kameralarin listesini ve durumunu inceleyin.
2. Yeni kamera eklerken ad, konum ve kaynak bilgilerini girin; kullanilmayan kameralari guncelleyin veya pasif hale getirin.

## 3. KKD Tespiti ve Gorsel Yukleme (`/api/detections/`)
1. **Tespit / Yukleme** ekranindan kamerayi ve gorsel dosyasini secin.
2. Analizi baslatin ve tespit edilen KKD siniflarini / `confidence` degerlerini kontrol edin.
3. Yalnizca desteklenen gorsel formatlarini kullanin; 0 baytlik, bozuk veya gecersiz dosyalar reddedilir.

## 4. Analitik ve Ozet Paneli (`/api/analytics/summary/`)
1. **Analitik** bolumunde toplam kontrol sayisi, uyum/ihlal orani ve kamera bazli ozetleri takip edin.

## 5. API Dokumantasyonu (Swagger / OpenAPI)
- Sema: `/api/schema/`
- Swagger UI: `/api/docs/`

## 6. Yerel Calistirma
- Backend: `cd backend`, sanal ortami aktif edin, `python manage.py migrate`, `python manage.py runserver`.
- Frontend: `cd frontend`, `npm install`, `npm run dev`.

## 7. Sik Karsilasilan Sorunlar
- **401 Unauthorized:** Token suresi dolmus olabilir; yeniden giris yapin veya `refresh` akisini kontrol edin.
- **403 Forbidden:** Kullanici rolunun ilgili kaynak icin yetkisi yoktur.
- **CORS hatasi:** Frontend adresinin `CORS_ALLOWED_ORIGINS` listesinde oldugunu dogrulayin.
- **Cold start gecikmesi:** Render uzerinde uykudan uyanan serviste ilk istek gecikebilir.
