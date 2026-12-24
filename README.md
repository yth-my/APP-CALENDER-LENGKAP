# APP CALENDER LENGKAP — Kalender Lengkap

Kalender Jawa–Sunda–Masehi–Hijriah lengkap dengan Primbon, Hanacaraka,
Kecocokan Jodoh, dan Jadwal Salat. Berawal dari ruang "Kalender Lengkap"
yang dipakai pribadi; repo ini tempat pengembangan versi aplikasinya.

## Fitur
- **Hari Ini** — tanggal Masehi, Jawa (weton/pasaran), Sunda, Hijriah sekaligus.
- **Konverter** — ubah tanggal antar kalender Masehi/Jawa/Sunda/Hijriah.
- **Primbon & Hanacaraka** — satu formulir nama + tanggal lahir:
  keduanya diisi = hasil gabungan (termasuk neptu nama + weton),
  nama saja = Hanacaraka, tanggal lahir saja = Primbon.
- **Kecocokan Jodoh** — perhitungan pasangan dari weton dan nama.
- **Kalender Bulan** — kalender bulanan dengan angka Hijriah Arab-Indic
  (mis. ٢٩) di tiap sel.
- **Jawa, Sunda, Hari Penting, Tanaman, Referensi, Hijriah** — tabel-tabel
  rujukan berstruktur judul > sub judul > keterangan.
- **Jadwal Salat** — untuk Tanjungsari Timur, Kec. Cikaum, Kab. Subang,
  kriteria Kemenag, dengan hitung mundur salat berikutnya.

## Aturan perhitungan (jangan diubah tanpa verifikasi)
- Patokan pasaran: **17 Agustus 1945 = Jumat Legi**.
- Neptu hari: Minggu 5, Senin 4, Selasa 3, Rabu 7, Kamis 8, Jumat 6, Sabtu 9.
- Neptu pasaran: Legi 5, Pahing 9, Pon 7, Wage 4, Kliwon 8.
- Hijriah mengikuti kalender resmi Kemenag; koreksi +1 hari mulai 1448 H
  (hisab tabular murni tertinggal 1 hari dari resmi). Jangkar:
  1 Muharam 1448 = 16 Jun 2026, Maulid 1448 = 25 Agu 2026,
  1 Des 2026 = 21 Jumadilakhir 1448, 10 Des 2026 = 1 Rajab 1448.
- Neptu aksara Hanacaraka: Ha 6, Na 2, Ca 3, Ra 9, Ka 5, Da 3, Ta 5, Sa 8,
  Wa 3, La 5, Pa 9, Dha 6, Ja 3, Ya 9, Nya 9, Ma 5, Ga 4, Ba 2, Tha 9, Nga 3.

Detail lengkap: `docs/SPESIFIKASI.md`. Data jangkar mesin: `data/anchors.json`.

## Catatan
- Arsip perhitungan Primbon/Hanacaraka/Jodoh versi ruang tersimpan di
  spreadsheet pribadi dan tidak ikut ke repo ini.
- Keystore penandatangan tidak disimpan di repo.
