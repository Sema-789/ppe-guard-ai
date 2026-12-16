\# Hafta 7 – İster Durum Tablosu (MVP / Canlı Demo)



\*\*Proje:\*\* PPE Guard AI (Kişisel Koruyucu Donanım İzleme ve Giriş Kontrol Platformu)  

\*\*Aşama:\*\* Hafta 7 – MVP (Demo)  

\*\*Son Güncelleme:\*\* 17.12.2026



\## Durum Etiketleri

\- \*\*Tamamlandı:\*\* Çalışır durumda, temel akışta doğrulanmış.

\- \*\*Kısmen:\*\* Çalışıyor ancak ileri senaryo, stres/güvenlik veya final iyileştirmesi bekliyor.

\- \*\*Sıradaki Haftalar:\*\* Hafta 8–10 planı kapsamında ele alınacak.



\---



\## İster Durum Tablosu



| İster ID | Kategori | İster Tanımı | Durum | Mevcut Kanıt / Notlar | Sorumlu / Sonraki Adım |

| :--- | :--- | :--- | :--- | :--- | :--- |

| \*\*REQ-01\*\* | Kimlik ve Rol | Çalışan (`worker`) ve Yönetici (`admin`) giriş/kayıt akışlarının ayrılması ve rol bazlı rota koruması | Tamamlandı | `WorkerLoginPage`, `ManagerLoginPage`, `Sidebar` ve `App.jsx` (`RequireRole`) rol ayrımı uygulandı | Sürpriz girdi ve yetkisiz erişim testleriyle doğrulanacak (Hafta 7/9) |

| \*\*REQ-02\*\* | Canlı Kamera / Görsel | Kamera akışı ve görsel yükleme üzerinden Baret ve Reflektörlü Yelek kontrolü | Tamamlandı | `LiveControlPage` üzerinde kamera başlatma/kapatma, görsel yükleme ve ekipman durumu paneli aktif | Düşük ışık/bulanık görüntü gibi sürpriz girdilerde hata/uyarı netliği kontrol edilecek |

| \*\*REQ-03\*\* | Görsel Geri Bildirim | Dinamik sınır kutuları (bounding box), durum etiketleri ve karar ekranına otomatik geçiş | Tamamlandı | Overlay canvas çizimi ve analiz sonrası karar ekranına yönlendirme akışı kuruldu | Farklı çözünürlük ve kamera açılarında demo testi yapılacak |

| \*\*REQ-04\*\* | Veri Kalıcılığı | Tarama kayıtlarının `localStorage` ve `/detections/scans/` API üzerinden saklanması ve okunması | Tamamlandı | Kullanıcı bazlı kayıt (`ppe\_scan\_logs\_\*`) ve API entegrasyonu bağlandı | Backend ve veritabanı bağlantısı canlı demo sırasında uçtan uca gösterilecek |

| \*\*REQ-05\*\* | Çalışan Geçmişi | Çalışanın kendi giriş geçmişini salt-okunur (read-only) görüntülemesi | Tamamlandı | `EntryHistoryPage` içinde çalışan için durum değiştirme/silme işlemleri kaldırıldı | Kullanıcıya ait kayıtların doğru filtrelendiği demo ile gösterilecek |

| \*\*REQ-06\*\* | Yönetici Paneli | `Genel Bakış`, `HSE Analitik` ve `Raporlama` ekranlarının gerçek analiz verileriyle çalışması | Tamamlandı | Sabit veriler yerine gerçek analiz kayıtlarından metrik, grafik ve rapor üretimi bağlandı | Yeni kayıt eklendiğinde tüm ekranların anlık güncellendiği test edilecek |

| \*\*REQ-07\*\* | Sürpriz Girdi Testi | Boş/hatalı dosya, yetkisiz rol girişi, kamera izni reddi ve API kesintisinde güvenli davranış | Kısmen | Temel try/catch ve rol/form kontrolleri var; sürpriz girdi test senaryoları kayıt altına alınıyor | Demo öncesi tüm sürpriz girdi senaryoları uygulanıp sonuçları notlanacak |

| \*\*REQ-08\*\* | Dağıtım (Deploy) | Docker / canlı ortam kurulumu, canlı model servisi ve merkezi loglama | Sıradaki Haftalar | Hafta 8 (`Deploy`) kapsamında hazırlanacak | `Dockerfile`, `docker-compose.yml`, `.env.example` ve loglama eklenecek |

| \*\*REQ-09\*\* | Test ve Güvenlik | Birim/entegrasyon testleri, stres testi senaryoları ve güvenlik denetimi | Sıradaki Haftalar | Hafta 9 (`Stres Testi + Güvenlik`) kapsamında yapılacak | Uç durum ve güvenlik test çıktıları `docs/` altına eklenecek |

| \*\*REQ-10\*\* | Final Teslimi | Final raporu, kullanıcı kılavuzu, demo videosu, `v1.0` tag ve final sunumu | Sıradaki Haftalar | Hafta 10 (`Final`) kapsamında tamamlanacak | Dokümantasyon ve sürüm etiketleme ile final sunumu hazırlanacak |



\---



\## Hafta 7 Demo Kontrol Listesi

\- \[ ] Çalışan girişi yapıp canlı kamera veya görsel yükleme ile \*\*İzin Verildi / Reddedildi\*\* akışını göstermek.

\- \[ ] Çalışan \*\*Giriş Geçmişim\*\* ekranında kayıtların salt-okunur olduğunu göstermek.

\- \[ ] Yönetici girişi yapıp \*\*Genel Bakış\*\*, \*\*HSE Analitik\*\* ve \*\*Raporlama\*\* ekranlarındaki canlı verileri göstermek.

\- \[ ] En az 3–4 \*\*sürpriz girdi\*\* senaryosunu (yanlış rol girişi, eksik ekipman görseli, bozuk/beklenmeyen girdi, bağlantı hatası) canlı test etmek.

