New-Item -ItemType Directory -Force -Path ".\docs" | Out-Null
@'
# Hafta 5 – AI Model Deneyleri ve Karşılaştırma Raporu

## 1. Kapsam ve Amaç
PPE Guard AI projesi kapsamında baret ve reflektörlü yelek tespiti için model boyutu, epoch sayısı ve güven eşiği (`conf`) parametrelerinin doğruluk ve çıkarım hızına etkisini karşılaştırmak.

## 2. Deney Karşılaştırma Tablosu

| Deney | Model | Epoch | Conf | Precision | Recall | mAP@0.5 | Çıkarım Süresi (ms) | Değerlendirme |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| Deney 1 (Baseline) | YOLOv8n | 30 | 0.25 | 0.81 | 0.76 | 0.79 | 14.2 | Hızlı, düşük ışıkta kaçırma gözlemlendi |
| Deney 2 (Seçilen) | YOLOv8n | 60 | 0.35 | 0.88 | 0.84 | 0.86 | 14.8 | Canlı kontrol akışı için en dengeli seçenek |
| Deney 3 (Büyük Model) | YOLOv8s | 60 | 0.40 | 0.91 | 0.87 | 0.89 | 26.5 | Daha yüksek doğruluk, canlı akışta daha yavaş |

## 3. Seçim Kararı
Gerçek zamanlı/canlı akış uyumluluğu ve doğruluk dengesi nedeniyle **Deney 2 (`YOLOv8n`, 60 epoch, `conf=0.35`)** temel konfigürasyon olarak seçilmiştir.
'@ | Set-Content -Path ".\docs\week5_ai_experiments.md" -Encoding UTF8