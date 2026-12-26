# PPE Guard AI - Kullanici Kilavuzu

## 1. Giris ve Oturum
1. Uygulama arayuzunu acin ve kayit/giris ekranindan hesabiniza giris yapin.
2. Oturum JWT access/refresh token ile yonetilir; isiniz bittiginde cikis yapin.

## 2. Kamera ve Tespit Akisi
1. `/api/cameras/` uzerinden kameralari kontrol edin.
2. `/api/detections/` uzerinden gorsel yukleyerek KKD tespitini baslatin.
3. `/api/analytics/summary/` uzerinden ozet metrikleri inceleyin.

## 3. Yerel Calistirma (Ozet)
- Backend: `cd backend`, sanal ortami aktif edin, `python manage.py runserver`.
- Frontend: `npm run dev` (ilgili frontend klasorunde).
