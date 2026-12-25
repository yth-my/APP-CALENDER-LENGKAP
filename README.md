# APP CALENDER LENGKAP — Kalender Lengkap (Android)

Aplikasi Android **offline** Kalender Lengkap: kalender Masehi–Hijriah–Jawa–
Sunda, Primbon & Hanacaraka, jadwal salat + waktu istiwa', tanaman, dan
referensi. Package `id.edunusa.kalenderlengkap`, versi 1.0 (versionCode 1),
minSdk 24, targetSdk 36. Isi disalin persis dari ruang "Kalender Lengkap"
(slug `kalender-jawa-sunda-masehi-2`); tampilannya WebView atas aset lokal
`app/src/main/assets/www` yang dibangun dari sumber di `web/`.

## Menu
Hanya enam: **Kalender Bulanan, Jadwal Salat, Primbon & Hanacaraka,
Hijriah/Jawa/Sunda, Tanaman, Referensi** (paling bawah). Di samping Menu ada
**Setting**: tema terang/gelap/ikuti perangkat + ukuran huruf, tersimpan di
perangkat.

- **Tampilan awal**: kalender bulanan besar (Masehi, Hijriah angka Arab-Indic,
  Jawa, pasaran; hari ini ditandai; geser bulan; ketuk tanggal untuk rincian),
  di bawahnya konverter tanggal (arah bisa diganti Masehi/Hijriah/Jawa/Sunda,
  hasil keempatnya tampil), lalu Hari Penting.
- **Jadwal Salat**: kriteria Kemenag (Subuh 20°, Isya 18°, Ashar Syafi'i),
  lokasi mengikuti GPS pengguna; bila izin ditolak/tidak tersedia memakai
  Tanjungsari Timur, Cikaum, Subang dengan keterangan jujur. Waktu istiwa'
  kecil tampil bersama jadwal (equation of time + koreksi bujur).
- **Primbon & Hanacaraka**: satu form nama + tanggal lahir. Acuan (bidang
  usaha tibo neptu, Pegat-Ratu-Pesthi, 20 aksara, makna empat larik)
  disembunyikan; hanya hasil generate pengguna yang tampil.
- **Hijriah/Jawa/Sunda**: sejarah & peristiwa penting Islam per bulan Hijriah
  langsung tampil; Jawa dan Sunda baru muncul setelah dipilih dari daftar isi.
- **Tanaman**: daftar pilihan. **Referensi**: paling bawah.

## Kejujuran arsip offline
Di ruang, hasil Primbon/Hanacaraka/Jodoh diarsipkan ke spreadsheet. **APK
offline ini tidak bisa dan tidak mengarsipkan apa pun** — hasil generate
dihitung di perangkat dan hanya tampil di layar, tidak tersimpan. Aplikasi
juga tidak punya izin INTERNET; satu-satunya izin adalah lokasi (GPS untuk
salat/istiwa').

## Aturan perhitungan (jangan diubah tanpa verifikasi)
- Pasaran: **17 Agustus 1945 = Jumat Legi**.
- Hijriah: kalender resmi Kemenag, koreksi +1 hari dari hisab tabular mulai
  1448 H. Jangkar: 1 Muharam 1448 = 16 Jun 2026; 9 Des 2026 = 29 Jumadilakhir
  1448, Rabu Kliwon; 10 Des 2026 = 1 Rajab 1448.
- Sunda: Kala Surya Saka Sunda, 1 Kasa tahun 1 = 23 Des 78 M.
  Cek: 3 Kasa 1949 = Jumat Legi, 25 Des 2026.
- Neptu hari/pasaran/aksara: lihat `data/anchors.json`.

## Build
Web (bila mengubah `web/src`): `cd web && bun install && bun run build`
(menulis ulang `app/src/main/assets/www`).

Android: JDK 21 + Android SDK 36.
`./gradlew assembleRelease` — tanpa variabel signing, APK rilis tidak
ditandatangani. Signing rilis hanya dari environment variable
`KALENDER_LENGKAP_KEYSTORE`, `KALENDER_LENGKAP_KEYSTORE_PASSWORD`,
`KALENDER_LENGKAP_KEY_ALIAS`, `KALENDER_LENGKAP_KEY_PASSWORD`.
**Keystore dan kata sandinya tidak pernah masuk repo ini.**

Detail: `docs/SPESIFIKASI.md`.

## Versi web (GitHub Pages)
Folder `docs/` berisi versi web statis yang sama dengan APK v1.0
(`index.html` + `app.js` + `app.css`, tanpa Jekyll). Setelah GitHub Pages
diaktifkan (Settings > Pages > Deploy from a branch > `main` > `/docs`),
versi web bisa dibuka di https://yth-my.github.io/APP-CALENDER-LENGKAP/
Versi web sama jujurnya dengan APK: hasil Primbon/Hanacaraka/Jodoh hanya
tampil di layar, tidak diarsipkan ke spreadsheet. Bila mengubah `web/src`,
bangun ulang bundle lalu salin `app/src/main/assets/www/*` ke `docs/`.
