# Ezan Vakti Pro 🕌

Harici bir API anahtarına ihtiyaç duymadan, tamamen istemci tarafında (çevrimdışı uyumlu) astronomik hesaplamalarla çalışan modern **Namaz Vakitleri, Kıble Pusulası ve Zikirmatik** web uygulaması.

## Özellikler

- **Çevrimdışı Astronomik Hesaplama:** Diyanet İşleri Başkanlığı açı ve temkin parametreleriyle İmsak, Güneş, Öğle, İkindi, Akşam ve Yatsı vakitlerini anlık hesaplar.
- **Canlı Geri Sayım ve İlerleme Çubuğu:** Sıradaki vakte kalan süreyi saniye bazında gösterir, aktif vakti vurgular.
- **GPS & Şehir Seçimi:** Türkiye'nin önde gelen şehirleri (varsayılan Silifke, Mersin) veya tarayıcı GPS konumuyla otomatik vakit hesabı.
- **Kıble Pusulası:** Büyük daire (Great Circle) formülü ile bulunduğunuz noktadan Kabe açısını ve kuş uçuşu mesafesini hesaplar; mobil cihazlarda pusula sensörünü destekler.
- **Dijital Zikirmatik:** 33 / 99 / sınırsız hedef seçenekleri, tur sayacı, titreşim geri bildirimi ve `localStorage` kalıcılığı.
- **Ezan Sesi Sentezleyici:** Harici ses dosyası gerektirmeden Web Audio API ile ezan uyarısı çalar.
- **Gece / Gündüz Teması & PWA Desteği:** Mobil ve masaüstü uyumlu duyarlı arayüz.

## Kurulum ve GitHub Pages ile Yayınlama

Bu proje saf HTML, CSS ve JavaScript ile geliştirilmiştir; herhangi bir derleme (`npm install` / `build`) adımı gerektirmez.

1. Bu depoyu GitHub hesabınıza yükleyin.
2. GitHub deposunda **Settings > Pages** sekmesine gidin.
3. **Source** altında `Deploy from a branch` seçeneğini işaretleyin ve `main` dalını (`/root`) seçip **Save** butonuna tıklayın.
4. Birkaç dakika içinde uygulamanız `https://<kullanici-adiniz>.github.io/<depo-adiniz>/` adresinde yayına alınacaktır.
