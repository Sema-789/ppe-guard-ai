# Hafta 8 – Deploy (Canlı / Konteyner Ortamı ve Loglama)

## 1. Dağıtım ve Ortam Yapısı
- **Frontend (`frontend/`):** React + Vite uygulaması production build (`npm run build`) alınarak servis edilir.
- **Backend (`backend/`):** Django API ve PPE tespit servisi (`detections`, `accounts`, `analytics`, `cameras`) çalışır.
- **Model Servisi (`backend/models/`):** Eğitilmiş model dosyaları uygulama çalışma dizininden yüklenerek canlı analiz yapar.
- **Konteyner Tanımları:** `Dockerfile` (frontend ve backend), `docker-compose.yml` ve `.env.example` repoda hazır tutulur.

## 2. Loglama (Logging)
- Django `LOGGING` yapılandırması ile uygulama, kimlik doğrulama ve tespit olayları hem konsola hem de `backend/logs/ppe_guard.log` dosyasına (`RotatingFileHandler`) kaydedilir.

## 3. Çalıştırma Notu
- Docker kurulu ortamda `.env` oluşturulduktan sonra `docker compose up --build -d` ile servisler ayağa kaldırılır.
- Yerel geliştirme/demo ortamında backend (`manage.py runserver`) ve frontend (`npm run dev` veya `npm run preview`) aktif çalıştırılarak uçtan uca akış ve log çıktıları doğrulanır.
