# Spesifikasi Kalender Lengkap (APK Android v1.0)

Sumber isi: ruang Kalender Lengkap `kalender-jawa-sunda-masehi-2` (tampilan
10 perubahan terakhir). Sumber web di `web/src` (App.tsx, lib/kalender.ts,
theme.css disalin persis; api.ts diganti stub offline; font Google dilepas
agar offline, jatuh ke font sistem). Bundle hasil build ada di
`app/src/main/assets/www` dan ikut repo agar proyek bisa di-build tanpa Bun.

## Bagian
1. Kalender Bulanan (awal; + konverter 4 arah + Hari Penting di bawahnya)
2. Jadwal Salat (+ waktu istiwa' kecil, GPS, cadangan Tanjungsari Timur)
3. Primbon & Hanacaraka (satu form; acuan disembunyikan)
4. Hijriah, Jawa & Sunda (sejarah Islam langsung; Jawa/Sunda via daftar isi)
5. Tanaman (daftar pilihan)
6. Referensi (paling bawah)
Setting di samping Menu: terang/gelap/ikuti perangkat + ukuran huruf.

## Arsip
Tidak ada. APK offline tidak menulis ke spreadsheet dan tidak menyimpan
hasil hitungan; `web/src/api.ts` adalah stub yang selalu kosong.

## Jangkar verifikasi (sudah dicek dari lib/kalender.ts)
- 17 Agu 1945 = Jumat Legi.
- 16 Jun 2026 = 1 Muharam 1448. 9 Des 2026 = Rabu Kliwon,
  29 Jumadilakhir 1448. 10 Des 2026 = 1 Rajab 1448.
- 25 Des 2026 = Jumat Legi = 3 Kasa 1949 (Sunda), 16 Rajab 1448.
- Jadwal salat 9 Des 2026 pada koordinat patokan lama (-6,42; 107,73):
  Subuh 04.04, Syuruq 05.25, Zuhur 11.44, Ashar 15.11, Maghrib 17.58,
  Isya 19.14 WIB. Catatan jujur: cadangan GPS di kode memakai
  (-6,42; 107,76611) sehingga Ashar hari itu terbaca 15.10 — selisih
  1 menit dari patokan, sama seperti di ruang.
