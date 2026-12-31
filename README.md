# MeowMood v1.0.0 — Jurnal Harian, Mood Tracker & Kucing Pendengar Pixel (MeowVerse Edition)

Aplikasi **mood tracker, jurnal curhat santai, mesin cakar stres, latihan napas Purr ASMR, dan kucing pendengar pixel** untuk Web PWA & Android APK (Capacitor + Native Android Reminder, Background Healing Audio Service, & Interactive MEOW.OS Home Screen Widget).

Satu semesta **MeowVerse** dengan **MeowMinum** (`com.nurvyymelon.meowminum`) dan **MeowAlarm** (`com.nurvyymelon.meowalarm`).

## Fitur Utama v1.0.0
- **Check-in Mood & Curhat Santai (100% Lokal & Privat):**
  - 6 ekspresi mood (`✨ Berbinar`, `🌿 Tenang`, `☁️ Biasa Aja`, `🌙 Lowbat`, `🌀 Cemas`, `🌧️ Lagi Berat`) yang langsung mengubah animasi kucing pixelmu.
  - 14 tag aktivitas harian, 20+ ide cerita reflektif acak, 3 hal kecil yang disyukuri (*Gratitude Mini*), & tempel **Foto Polaroid Hari Ini**.
  - **Kucing Pendengar (Offline Empathy Engine):** Balasan hangat & personal sesuai mood, kata kunci curhat, dan tag aktivitas tanpa mengirim data ke server mana pun.
- **Kalender, Toples Emosi & Statistik:**
  - **Linimasa Jurnal** lengkap dengan pencarian, filter mood, edit, dan **Export Kartu Polaroid PNG** siap share.
  - **Toples Emosi (Mood Jar)** yang menampung bintang warna tiap check-in bulan ini + **Year in Pixels 365 Hari**.
  - **Wawasan Emosi:** Grafik tren 14 hari, distribusi perasaan, & korelasi aktivitas yang paling menaikkan mood-mu.
- **Zona Tenang (Mental Wellness Playground):**
  - **🐾 Mesin Cakar Stres:** Tulis unek-unek sementara (tidak disimpan), ketuk tombol cakar, lalu kucingmu langsung mencakar & merobek kertasnya jadi konfeti pixel lengkap dengan SFX!
  - **🫧 Napas Purr ASMR:** 3 panduan pernapasan (`4-7-8 Anti-Cemas`, `4-4-4-4 Box Fokus`, `4-2-6 Tenang Kilat`) dengan lingkaran napas + dengkuran kucing.
  - **🎧 6 Suara Penenang Stereo 44.1kHz HD:** Dengkuran Kucing ASMR, Hujan Jendela Senja, Lo-Fi Jurnal Malam, Kotak Musik Sakura, Malam Padang Rumput, & Perapian Hangat (tetap jalan di latar belakang APK via `CalmAmbientService`!).
- **Kustomisasi & Gamifikasi MeowVerse:**
  - **10 Ras Kucing Pixel**, **24 Aksesoris Pixel**, **6 Latar Kamar Pixel HD (540×960)**, **5 Tema Tampilan**, 4 Snack Kucing, Level & XP, Koin Ikan, & 10 Lencana Pencapaian.
- **Privasi & Ekosistem MeowVerse:**
  - **Kunci PIN 4 Digit**, **Pengingat Jurnal Harian Native**, **Backup/Restore JSON**, **Meow Passport (`MEOW-...`)** offline cross-app, deteksi otomatis & jembatan langsung ke **MeowMinum** & **MeowAlarm**, serta **Widget Interaktif MEOW.OS** di Home Screen HP.

## Cara Jalankan Secara Lokal
```bash
npm run generate:sounds
npm run generate:assets
npm test
npm run serve
```
Lalu buka `http://localhost:4175` di browser HP/PC!
