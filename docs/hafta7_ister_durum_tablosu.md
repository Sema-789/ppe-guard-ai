# Hafta 7 – İster Durum Tablosu (MVP / Canlı Demo)

| İster ID | Kategori | İster Tanımı | Durum | Mevcut Kanıt / Notlar | Sonraki Adım |
| :--- | :--- | :--- | :--- | :--- | :--- |
| REQ-01 | Kimlik ve Rol | Çalışan (`worker`) ve Yönetici (`admin`) giriş/kayıt ayrımı ve rota koruması | Tamamlandı | `WorkerLoginPage`, `ManagerLoginPage`, `Sidebar` ve `App.jsx` (`RequireRole`) güncellendi | Sürpriz girdi ve yetkisiz giriş testleri yapılacak |
| REQ-02 | Canlı Kamera / Görsel | Kamera ve görsel yükleme ile Baret ve Reflektörlü Yelek kontrolü | Tamamlandı | `LiveControlPage` üzerinde kamera, görsel yükleme ve ekipman paneli aktif | Düşük ışık/bulanık görüntü gibi sürpriz girdiler test edilecek |
| REQ-03 | Görsel Geri Bildirim | Sınır kutuları, durum etiketleri ve karar ekranına geçiş | Tamamlandı | Overlay çizimi ve karar ekranı akışı hazır | Farklı çözünürlük ve açılarda demo kontrolü yapılacak |
| REQ-04 | Veri Kalıcılığı | Tarama kayıtlarının `localStorage` ve `/detections/scans/` üzerinden tutulması | Tamamlandı | Kullanıcı bazlı kayıt (`ppe_scan_logs_*`) ve API entegrasyonu bağlandı | Canlı demo sırasında uçtan uca akış gösterilecek |
| REQ-05 | Çalışan Geçmişi | Çalışanın kendi giriş geçmişini salt-okunur (read-only) görmesi | Tamamlandı | `EntryHistoryPage` içinde düzenleme/silme aksiyonları kaldırıldı | Kullanıcı kayıtlarının doğru filtrelendiği test edilecek |
| REQ-06 | Yönetici Paneli | `Genel Bakış`, `HSE Analitik` ve `Raporlama` ekranlarının gerçek verilerle çalışması | Tamamlandı | Sabit değerler kaldırılıp gerçek analiz verileri bağlandı | Yeni kayıt eklendiğinde ekranların anlık güncellenmesi kontrol edilecek |
| REQ-07 | Sürpriz Girdi Testi | Hatalı dosya, yanlış rol, kamera reddi ve API kesintisinde güvenli davranış | Kısmen | Temel hata ve rol kontrolleri var; test senaryoları uygulanıyor | Demo öncesi sürpriz girdi senaryoları çalıştırılıp notlanacak |
| REQ-08 | Dağıtım (Deploy) | Docker / canlı ortam kurulumu, canlı model servisi ve loglama | Sıradaki Haftalar | Hafta 8 (`Deploy`) kapsamında yapılacak | `Dockerfile`, `docker-compose.yml`, `.env.example` ve loglama eklenecek |
| REQ-09 | Test ve Güvenlik | Birim/entegrasyon testleri, stres testi ve güvenlik kontrolü | Sıradaki Haftalar | Hafta 9 (`Stres Testi + Güvenlik`) kapsamında yapılacak | Test çıktıları `docs/` altına eklenecek |
| REQ-10 | Final Teslimi | Final raporu, kullanıcı kılavuzu, demo videosu, `v1.0` tag ve sunum | Sıradaki Haftalar | Hafta 10 (`Final`) kapsamında tamamlanacak | Final dokümantasyonu ve sunum hazırlanacak
