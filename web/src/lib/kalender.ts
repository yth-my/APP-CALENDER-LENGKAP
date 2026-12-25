// Logika kalender Jawa–Sunda–Masehi, diporting 1:1 dari ruang lama.
// Jangkar: 17 Agustus 1945 = Jumat Legi; epoch Jawa 1 Sura 1555 = 8 Juli 1633.
// Kalender Jawa memakai hisab urfi (tabular): bulan bergantian 30/29 hari,
// tahun panjang (355 hari) pada tahun ke-2, 5, 8 dalam windu.

export const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
export const BULAN_ID = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];
export const PASARAN = ["Legi", "Pahing", "Pon", "Wage", "Kliwon"];
const NEPTU_HARI: Record<number, number> = { 0: 5, 1: 4, 2: 3, 3: 7, 4: 8, 5: 6, 6: 9 };
const NEPTU_PASARAN: Record<string, number> = { Legi: 5, Pahing: 9, Pon: 7, Wage: 4, Kliwon: 8 };
export const BULAN_JAWA = [
  "Sura", "Sapar", "Mulud", "Bakdamulud", "Jumadilawal", "Jumadilakir",
  "Rejeb", "Ruwah", "Pasa", "Sawal", "Dulkangidah", "Besar",
];
export const WINDU = ["Alip", "Ehe", "Jimawal", "Je", "Dal", "Be", "Wawu", "Jimakir"];
export const WUKU = [
  "Sinta", "Landep", "Wukir", "Kurantil", "Tolu", "Gumbreg", "Warigalit",
  "Warigagung", "Julungwangi", "Sungsang", "Galungan", "Kuningan", "Langkir",
  "Mandasiya", "Julungpujud", "Pahang", "Kuruwelut", "Marakeh", "Tambir",
  "Medangkungan", "Maktal", "Wuye", "Manahil", "Prangbakat", "Bala", "Wugu",
  "Wayang", "Kulawu", "Dukut", "Watugunung",
];
const DAYMS = 86400000;

function utcMs(y: number, m: number, d: number): number {
  // Date.UTC membaca tahun 0–99 sebagai 1900–1999, jadi tahun dipasang
  // lewat setUTCFullYear agar patokan Sunda tahun 78 tidak jadi 1978.
  const dt = new Date(Date.UTC(2000, m - 1, d));
  dt.setUTCFullYear(y);
  return dt.getTime();
}
const ANCHOR_MS = utcMs(1945, 8, 17); // Jumat Legi
const EPOCH_MS = utcMs(1633, 7, 8); // 1 Sura 1555, Jumat Legi
const EPOCH_YEAR = 1555;

export interface JawaDate {
  day: number;
  month: number;
  monthName: string;
  year: number;
  windu: string;
  winduIdx: number;
  leap: boolean;
}

export interface DayInfo {
  y: number;
  m: number;
  d: number;
  ms: number;
  weekday: number;
  hari: string;
  pasaran: string;
  neptuHari: number;
  neptuPasaran: number;
  neptu: number;
  jawa: JawaDate;
  hijri: HijriDate;
  masehiStr: string;
  weton: string;
  jawaStr: string;
  hijriStr: string;
}

function pasaranOf(ms: number): string {
  const diff = Math.round((ms - ANCHOR_MS) / DAYMS);
  const idx = ((diff % 5) + 5) % 5;
  return PASARAN[idx] ?? "Legi";
}

function isLeapJawa(year: number): boolean {
  const idx = (((year - EPOCH_YEAR) % 8) + 8) % 8;
  return idx === 1 || idx === 4 || idx === 7;
}
function yearLenJawa(year: number): number {
  return isLeapJawa(year) ? 355 : 354;
}
function monthLensJawa(year: number): number[] {
  const leap = isLeapJawa(year);
  return [30, 29, 30, 29, 30, 29, 30, 29, 30, 29, 30, leap ? 30 : 29];
}
function gregToJawa(ms: number): JawaDate {
  let rem = Math.round((ms - EPOCH_MS) / DAYMS);
  let year = EPOCH_YEAR;
  if (rem >= 0) {
    while (rem >= yearLenJawa(year)) {
      rem -= yearLenJawa(year);
      year++;
    }
  } else {
    while (rem < 0) {
      year--;
      rem += yearLenJawa(year);
    }
  }
  const lens = monthLensJawa(year);
  let month = 0;
  while (rem >= (lens[month] ?? 30)) {
    rem -= lens[month] ?? 30;
    month++;
  }
  const wIdx = (((year - EPOCH_YEAR) % 8) + 8) % 8;
  return {
    day: rem + 1,
    month,
    monthName: BULAN_JAWA[month] ?? "",
    year,
    windu: WINDU[wIdx] ?? "",
    winduIdx: wIdx,
    leap: isLeapJawa(year),
  };
}

export function jawaMonthLen(year: number, monthIdx: number): number {
  return monthLensJawa(year)[monthIdx] ?? 30;
}
export function jawaToGreg(
  year: number,
  monthIdx: number,
  day: number,
): { y: number; m: number; d: number } {
  let days = 0;
  if (year >= EPOCH_YEAR) {
    for (let yy = EPOCH_YEAR; yy < year; yy++) days += yearLenJawa(yy);
  } else {
    for (let yy = year; yy < EPOCH_YEAR; yy++) days -= yearLenJawa(yy);
  }
  const lens = monthLensJawa(year);
  for (let mm = 0; mm < monthIdx; mm++) days += lens[mm] ?? 30;
  days += day - 1;
  const dt = new Date(EPOCH_MS + days * DAYMS);
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
}

/* ---------- Kalender Sunda (Kala Surya Saka Sunda) ---------- */
// Sistem matahari Sunda menurut Ali Sastramidjaja: tahun baru 1 Kasa
// sekitar 23 Desember, patokan 1 Kasa tahun 1 Saka Sunda = 23 Desember
// 78 Masehi. Umur bulan: Kasa–Katiga 30 hari, Kapat–Kawalu 31 hari,
// Kasanga–Desta 30 hari, Sada 30 hari (31 pada tahun panjang). Tahun
// panjang (366 hari) tiap tahun yang habis dibagi 4, kecuali yang habis
// dibagi 128. Sumber: tabel bulan Kala Surya Saka Sunda dalam
// "Sistem Pengetahuan dan Teknologi Rakyat" (Ali Sastrawijaya dkk.)
// dan analisis penanggalan Sunda (lihat DATA-PLAN.md). Rujukan lain
// bisa berbeda 1 hari karena patokan awal tahunnya.
export const BULAN_SUNDA = [
  "Kasa", "Karo", "Katiga", "Kapat", "Kalima", "Kanem",
  "Kapitu", "Kawalu", "Kasanga", "Kadasa", "Desta (Hapitlemah)", "Sada (Hapitkayu)",
];
const SUNDA_EPOCH_MS = utcMs(78, 12, 23); // 1 Kasa 1 Saka Sunda
export function isLeapSunda(year: number): boolean {
  return year % 4 === 0 && year % 128 !== 0;
}
function sundaYearLen(year: number): number {
  return isLeapSunda(year) ? 366 : 365;
}
export function sundaMonthLen(year: number, month: number): number {
  // month 1..12
  if (month >= 4 && month <= 8) return 31;
  if (month === 12) return isLeapSunda(year) ? 31 : 30;
  return 30;
}
export interface SundaDate {
  day: number;
  month: number; // 1..12
  monthName: string;
  year: number;
  leap: boolean;
}
export function gregToSunda(y: number, m: number, d: number): SundaDate {
  let rem = Math.round((utcMs(y, m, d) - SUNDA_EPOCH_MS) / DAYMS);
  let year = 1;
  if (rem >= 0) {
    while (rem >= sundaYearLen(year)) {
      rem -= sundaYearLen(year);
      year++;
    }
  } else {
    while (rem < 0) {
      year--;
      rem += sundaYearLen(year);
    }
  }
  let month = 1;
  while (rem >= sundaMonthLen(year, month)) {
    rem -= sundaMonthLen(year, month);
    month++;
  }
  return {
    day: rem + 1,
    month,
    monthName: BULAN_SUNDA[month - 1] ?? "",
    year,
    leap: isLeapSunda(year),
  };
}
export function sundaToGreg(
  year: number,
  month: number,
  day: number,
): { y: number; m: number; d: number } {
  let days = 0;
  if (year >= 1) {
    for (let yy = 1; yy < year; yy++) days += sundaYearLen(yy);
  } else {
    for (let yy = year; yy < 1; yy++) days -= sundaYearLen(yy);
  }
  for (let mm = 1; mm < month; mm++) days += sundaMonthLen(year, mm);
  days += day - 1;
  const dt = new Date(SUNDA_EPOCH_MS + days * DAYMS);
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
}

/* ---------- Kalender Hijriah ---------- */
// Kalender Hijriah tabular (hisab aritmetika): bulan bergantian 30/29 hari,
// tahun kabisat 355 hari pada 11 tahun dalam siklus 30 tahun
// (tahun ke-2, 5, 7, 10, 13, 16, 18, 21, 24, 26, 29).
// Epoch: 1 Muharam 1 H = JDN 1948440 (19 Juli 622 Masehi proleptik).
//
// KOREKSI 1448 H (disesuaikan kalender resmi Indonesia/Kemenag):
// hisab tabular murni tertinggal 1 hari dari kalender resmi untuk tahun
// 1448 H, jadi mulai 1 Muharam 1448 H diterapkan koreksi +1 hari pada
// label Hijriahnya (tanggal Masehi dipetakan ke tanggal tabular hari
// berikutnya). Jangkar resmi yang dipakai: 1 Muharam 1448 H = 16 Juni
// 2026; Maulid 12 Rabiulawal 1448 H = 25 Agustus 2026; 1 Desember 2026 =
// 21 Jumadilakhir 1448 H; 9 Desember 2026 = 29 Jumadilakhir 1448 H;
// 10 Desember 2026 = 1 Rajab 1448 H (Jumadilakhir 1448 berumur 29 hari).
// Tanggal sebelum 16 Juni 2026 tidak berubah, sehingga tanggal 1447 H
// yang sudah terverifikasi tetap sama (Isra Mikraj 16 Jan 2026, Idul
// Fitri 20 Mar 2026, Idul Adha 27 Mei 2026); Zulhijah 1447 H dengan
// sendirinya berakhir 29 hari pada 15 Juni 2026. Koreksi diteruskan
// sesudah 1448 H agar urutan tanggal tidak terputus/duplikat. Hisab
// tetap bisa berbeda 1 hari dari ketetapan resmi pemerintah (sidang
// isbat / rukyat) — sama seperti catatan hisab urfi pada kalender Jawa.
export const BULAN_HIJRIAH = [
  "Muharam", "Safar", "Rabiulawal", "Rabiulakhir", "Jumadilawal", "Jumadilakhir",
  "Rajab", "Syakban", "Ramadan", "Syawal", "Zulkaidah", "Zulhijah",
];
// Padanan nama bulan Jawa untuk tiap bulan Hijriah — bulan Jawa memang
// diturunkan Sultan Agung dari nama-nama Hijriah ini.
export const BULAN_HIJRIAH_JAWA = [
  "Sura", "Sapar", "Mulud", "Bakdamulud", "Jumadilawal", "Jumadilakir",
  "Rejeb", "Ruwah", "Pasa (Poso)", "Sawal", "Dulkangidah (Sela)", "Besar",
];
const HIJRI_EPOCH_JDN = 1948440;

export interface HijriDate {
  day: number;
  month: number;
  monthName: string;
  year: number;
  leap: boolean;
}

export function isLeapHijri(year: number): boolean {
  return (((11 * year + 14) % 30) + 30) % 30 < 11;
}
export function hijriMonthLen(year: number, month: number): number {
  // Zulhijah 1447 H berakhir 29 hari karena 1 Muharam 1448 H resmi
  // jatuh 16 Juni 2026 (lihat catatan koreksi 1448 H di atas).
  if (year === 1447 && month === 12) return 29;
  if (month === 12) return isLeapHijri(year) ? 30 : 29;
  return month % 2 === 1 ? 30 : 29;
}
export function hijriYearLen(year: number): number {
  return isLeapHijri(year) ? 355 : 354;
}
function hijriToJdn(hy: number, hm: number, hd: number): number {
  return (
    hd +
    Math.ceil(29.5 * (hm - 1)) +
    (hy - 1) * 354 +
    Math.floor((3 + 11 * hy) / 30) +
    HIJRI_EPOCH_JDN -
    1
  );
}
function jdnToHijri(jdn: number): HijriDate {
  let days = jdn - HIJRI_EPOCH_JDN; // hari ke-0 = 1 Muharam 1 H
  const cycles = Math.floor(days / 10631); // satu siklus 30 tahun = 10.631 hari
  let year = 1 + cycles * 30;
  days -= cycles * 10631;
  while (days >= hijriYearLen(year)) {
    days -= hijriYearLen(year);
    year++;
  }
  let month = 1;
  while (days >= hijriMonthLen(year, month)) {
    days -= hijriMonthLen(year, month);
    month++;
  }
  return {
    day: days + 1,
    month,
    monthName: BULAN_HIJRIAH[month - 1] ?? "",
    year,
    leap: isLeapHijri(year),
  };
}
// Awal koreksi 1448 H: 16 Juni 2026 = 1 Muharam 1448 H (resmi/Kemenag).
const HIJRI_CORRECTION_START_JDN = Math.round(utcMs(2026, 6, 16) / DAYMS) + 2440588;
export function gregToHijri(y: number, m: number, d: number): HijriDate {
  const jdn = Math.round(utcMs(y, m, d) / DAYMS) + 2440588;
  return jdnToHijri(jdn >= HIJRI_CORRECTION_START_JDN ? jdn + 1 : jdn);
}
export function hijriToGreg(
  hy: number,
  hm: number,
  hd: number,
): { y: number; m: number; d: number } {
  // Kebalikan gregToHijri: tanggal 1448 H ke atas digeser 1 hari lebih
  // awal dari hasil tabular murni.
  const jdn = hijriToJdn(hy, hm, hd) - (hy >= 1448 ? 1 : 0);
  const dt = new Date((jdn - 2440588) * DAYMS);
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
}

// Angka Arab-Indic (٠١٢٣٤٥٦٧٨٩) untuk nomor hari Hijriah.
const ARABIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
export function arabicNum(n: number): string {
  return String(n)
    .split("")
    .map((c) => ARABIC_DIGITS[Number(c)] ?? c)
    .join("");
}

export function fullInfo(y: number, m: number, d: number): DayInfo {
  const ms = utcMs(y, m, d);
  const wd = new Date(ms).getUTCDay();
  const pas = pasaranOf(ms);
  const jw = gregToJawa(ms);
  const hj = gregToHijri(y, m, d);
  const nh = NEPTU_HARI[wd] ?? 0;
  const np = NEPTU_PASARAN[pas] ?? 0;
  return {
    y, m, d, ms,
    weekday: wd,
    hari: HARI[wd] ?? "",
    pasaran: pas,
    neptuHari: nh,
    neptuPasaran: np,
    neptu: nh + np,
    jawa: jw,
    hijri: hj,
    masehiStr: `${HARI[wd] ?? ""}, ${d} ${BULAN_ID[m - 1] ?? ""} ${y}`,
    weton: `${HARI[wd] ?? ""} ${pas}`,
    jawaStr: `${jw.day} ${jw.monthName} ${jw.year} ${jw.windu}`,
    hijriStr: `${hj.day} ${hj.monthName} ${hj.year} H`,
  };
}

export function todayJakarta(): { y: number; m: number; d: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const o: Record<string, string> = {};
  parts.forEach((p) => {
    o[p.type] = p.value;
  });
  return { y: Number(o.year), m: Number(o.month), d: Number(o.day) };
}

export function pad(n: number): string {
  return (n < 10 ? "0" : "") + n;
}
export function keyOf(y: number, m: number, d: number): string {
  return `${y}-${pad(m)}-${pad(d)}`;
}
export function parseKey(key: string): { y: number; m: number; d: number } {
  const [ys = "1970", ms = "1", ds = "1"] = key.split("-");
  return { y: Number(ys), m: Number(ms), d: Number(ds) };
}
export function msOf(y: number, m: number, d: number): number {
  return utcMs(y, m, d);
}
export function fmtNum(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}
export function fmtDateMs(ms: number): string {
  const dt = new Date(ms);
  return `${HARI[dt.getUTCDay()] ?? ""}, ${dt.getUTCDate()} ${BULAN_ID[dt.getUTCMonth()] ?? ""} ${dt.getUTCFullYear()}`;
}

/* ---------- Jadwal salat (Tanjungsari Timur, Cikaum, Subang) ---------- */
// Dihitung astronomis di perangkat (algoritma posisi matahari PrayTimes)
// untuk koordinat sekitar 6,42° LS, 107,73° BT, zona WIB (UTC+7), dengan
// kriteria Kemenag: Subuh matahari 20° di bawah ufuk, Isya 18°, Ashar
// mazhab Syafi'i (bayangan = tinggi benda + bayangan zawal), Maghrib/
// Syuruq saat piringan atas matahari menyentuh ufuk (-0,833°). Setiap
// waktu salat ditambah ihtiyath 2 menit lalu dibulatkan ke atas menit
// berikutnya; Syuruq (akhir waktu Subuh) dikurangi 2 menit. Patokan cek
// silang aplikasi referensi untuk Rabu 9 Desember 2026: Ashar 15.11 dan
// Maghrib 17.58 WIB — hitungan ini menghasilkan keduanya persis.
export const SALAT_LOKASI = "Tanjungsari Timur, Kecamatan Cikaum, Kabupaten Subang";
const SALAT_LAT = -6.42;
const SALAT_LNG = 107.73;
const SALAT_TZ = 7; // WIB

export interface WaktuSalat {
  nama: string;
  menit: number; // menit sejak tengah malam WIB (sudah ihtiyath + bulat ke atas)
  jamStr: string; // "15.11"
  salat: boolean; // false untuk Syuruq (bukan waktu salat)
}

function julianDay(y: number, m: number, d: number): number {
  let yy = y;
  let mm = m;
  if (mm <= 2) {
    yy -= 1;
    mm += 12;
  }
  const a = Math.floor(yy / 100);
  const b = 2 - a + Math.floor(a / 4);
  return (
    Math.floor(365.25 * (yy + 4716)) +
    Math.floor(30.6001 * (mm + 1)) +
    d + b - 1524.5
  );
}
function sunPosition(jd: number): { decl: number; eqt: number } {
  const D = jd - 2451545.0;
  const g = ((357.529 + 0.98560028 * D) % 360) * (Math.PI / 180);
  const q = (280.459 + 0.98564736 * D) % 360;
  const L =
    ((q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) % 360) * (Math.PI / 180);
  const e = (23.439 - 0.00000036 * D) * (Math.PI / 180);
  let ra = (Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) * 180) / Math.PI / 15;
  ra = ((ra % 24) + 24) % 24;
  const decl = (Math.asin(Math.sin(e) * Math.sin(L)) * 180) / Math.PI;
  let eqt = q / 15 - ra;
  while (eqt > 12) eqt -= 24;
  while (eqt < -12) eqt += 24;
  return { decl, eqt };
}

export function jadwalSalat(
  y: number,
  m: number,
  d: number,
  lat: number = SALAT_LAT,
  lng: number = SALAT_LNG,
  tz: number = SALAT_TZ,
): WaktuSalat[] {
  const baseJd = julianDay(y, m, d) - lng / (15 * 24);
  const latRad = lat * (Math.PI / 180);
  // Perkiraan awal (jam), dihaluskan 3 putaran agar posisi matahari
  // dihitung pada jam masing-masing waktu.
  let jam: Record<string, number> = {
    Subuh: 5, Syuruq: 6, Zuhur: 12, Ashar: 15, Maghrib: 18, Isya: 19,
  };
  for (let iter = 0; iter < 3; iter++) {
    const out: Record<string, number> = {};
    for (const nama of Object.keys(jam)) {
      const { decl, eqt } = sunPosition(baseJd + (jam[nama] ?? 12) / 24);
      const declRad = decl * (Math.PI / 180);
      const noon = 12 + tz - lng / 15 - eqt;
      const hourAngle = (depression: number): number => {
        const cosH =
          (-Math.sin(depression * (Math.PI / 180)) -
            Math.sin(latRad) * Math.sin(declRad)) /
          (Math.cos(latRad) * Math.cos(declRad));
        return (Math.acos(Math.max(-1, Math.min(1, cosH))) * 180) / Math.PI / 15;
      };
      if (nama === "Subuh") out[nama] = noon - hourAngle(20);
      else if (nama === "Syuruq") out[nama] = noon - hourAngle(0.833);
      else if (nama === "Zuhur") out[nama] = noon;
      else if (nama === "Ashar") {
        const alt =
          Math.atan(1 / (1 + Math.tan(Math.abs(latRad - declRad)))) ;
        const cosH =
          (Math.sin(alt) - Math.sin(latRad) * Math.sin(declRad)) /
          (Math.cos(latRad) * Math.cos(declRad));
        out[nama] = noon + (Math.acos(Math.max(-1, Math.min(1, cosH))) * 180) / Math.PI / 15;
      } else if (nama === "Maghrib") out[nama] = noon + hourAngle(0.833);
      else out[nama] = noon + hourAngle(18); // Isya
    }
    jam = out;
  }
  const urutan = ["Subuh", "Syuruq", "Zuhur", "Ashar", "Maghrib", "Isya"];
  return urutan.map((nama) => {
    const ihtiyath = nama === "Syuruq" ? -2 : 2;
    const menit = Math.ceil((jam[nama] ?? 0) * 60 + ihtiyath - 1e-9);
    return {
      nama,
      menit,
      jamStr: `${pad(Math.floor(menit / 60))}.${pad(menit % 60)}`,
      salat: nama !== "Syuruq",
    };
  });
}

/* ---------- Waktu istiwa' (waktu matahari hakiki) ---------- */
// Waktu istiwa' = waktu matahari hakiki (apparent solar time) setempat:
// jam 12.00 istiwa' adalah saat matahari tepat di meridian setempat
// (kulminasi/zawal). Dihitung dari jam zona setempat dengan dua koreksi:
// koreksi bujur terhadap meridian zona itu (selisih bujur × 4 menit per
// derajat; tempat di timur meridian kulminasinya lebih awal) ditambah
// equation of time hari itu (selisih waktu matahari hakiki terhadap
// waktu matahari rata-rata, dari posisi matahari yang sama dengan
// hitungan jadwal salat di atas). Bujur dan zona mengikuti GPS
// pengguna; bila GPS tidak tersedia, dipakai Tanjungsari Timur, Kec.
// Cikaum, Kab. Subang (107,76611° BT, zona WIB meridian 105° BT).
export const ISTIWA_BUJUR = 107.76611;

export interface WaktuIstiwa {
  istiwaStr: string; // "12.29.41"
  jamZonaStr: string; // jam dinding zona setempat "12.18.33"
  selisihDetik: number; // istiwa' − jam zona setempat, detik (bisa negatif)
  selisihStr: string; // "+11 menit 9 detik" / "−3 menit 8 detik"
  koreksiBujurDetik: number;
  eqtDetik: number; // equation of time, detik
  kulminasiZonaStr: string; // jam zona setempat saat istiwa' tepat 12.00.00
  meridian: number; // bujur meridian zona setempat
}

function jamStrDariDetik(totalDetik: number): string {
  const s = ((Math.floor(totalDetik) % 86400) + 86400) % 86400;
  return `${pad(Math.floor(s / 3600))}.${pad(Math.floor((s % 3600) / 60))}.${pad(s % 60)}`;
}
function durasiStr(totalDetik: number): string {
  const tanda = totalDetik < 0 ? "−" : "+";
  const a = Math.abs(Math.round(totalDetik));
  return `${tanda}${Math.floor(a / 60)} menit ${a % 60} detik`;
}
export function durasiBertandaStr(totalDetik: number): string {
  return durasiStr(totalDetik);
}

export function waktuIstiwa(
  nowMs: number,
  bujur: number = ISTIWA_BUJUR,
  offsetJam: number = 7,
): WaktuIstiwa {
  const jd = nowMs / DAYMS + 2440587.5;
  const { eqt } = sunPosition(jd); // jam
  const meridian = offsetJam * 15;
  const koreksiBujurDetik = (bujur - meridian) * 4 * 60;
  const eqtDetik = eqt * 3600;
  const selisihDetik = koreksiBujurDetik + eqtDetik;
  // Jam dinding zona setempat dari waktu perangkat mana pun.
  const zona = new Date(nowMs + offsetJam * 3600000);
  const zonaDetik =
    zona.getUTCHours() * 3600 +
    zona.getUTCMinutes() * 60 +
    zona.getUTCSeconds() +
    zona.getUTCMilliseconds() / 1000;
  return {
    istiwaStr: jamStrDariDetik(zonaDetik + selisihDetik),
    jamZonaStr: jamStrDariDetik(zonaDetik),
    selisihDetik,
    selisihStr: durasiStr(selisihDetik),
    koreksiBujurDetik,
    eqtDetik,
    kulminasiZonaStr: jamStrDariDetik(12 * 3600 - selisihDetik),
    meridian,
  };
}

/* ---------- Pranata Mangsa ---------- */
export interface Mangsa {
  nama: string;
  ke: number;
  rentang: string;
  kegiatan: string;
}
export const MANGSA: Mangsa[] = [
  { nama: "Kasa", ke: 1, rentang: "22 Jun – 1 Agu", kegiatan: "Kemarau — panen gadu selesai, olah tanah kering, tanam palawija, perbaiki pematang & saluran air" },
  { nama: "Karo", ke: 2, rentang: "2 Agu – 24 Agu", kegiatan: "Kemarau — panen gadu selesai, olah tanah kering, tanam palawija, perbaiki pematang & saluran air" },
  { nama: "Katiga", ke: 3, rentang: "25 Agu – 17 Sep", kegiatan: "Akhir palawija, mulai siapkan lahan; hujan pertama kadang turun di akhir mangsa" },
  { nama: "Kapat", ke: 4, rentang: "18 Sep – 12 Okt", kegiatan: "Hujan mulai datang — mulai olah tanah sawah (bajak) dan siapkan persemaian" },
  { nama: "Kalima", ke: 5, rentang: "13 Okt – 8 Nov", kegiatan: "Semai benih padi musim rendeng, lanjut olah tanah" },
  { nama: "Kanem", ke: 6, rentang: "9 Nov – 21 Des", kegiatan: "Tanam padi utama (rendeng) — pindah tanam bibit umur ±3 minggu, hujan lebat" },
  { nama: "Kapitu", ke: 7, rentang: "22 Des – 2 Feb", kegiatan: "Padi rendeng tumbuh — penyiangan & pemupukan susulan; puncak hujan, waspada banjir & wereng" },
  { nama: "Kawalu", ke: 8, rentang: "3 Feb – 28/29 Feb", kegiatan: "Padi rendeng mulai berbunga/menguning; akhir mangsa mulai panen awal di sebagian tempat" },
  { nama: "Kasanga", ke: 9, rentang: "1 Mar – 25 Mar", kegiatan: "Panen raya rendeng" },
  { nama: "Kadasa", ke: 10, rentang: "26 Mar – 18 Apr", kegiatan: "Panen selesai; sawah beririgasi baik langsung olah tanah & semai untuk musim gadu" },
  { nama: "Desta", ke: 11, rentang: "19 Apr – 11 Mei", kegiatan: "Tanam padi gadu (khusus sawah irigasi) — air mulai berkurang, atur giliran air" },
  { nama: "Sada", ke: 12, rentang: "12 Mei – 21 Jun", kegiatan: "Padi gadu tumbuh — penyiangan & pemupukan; kemarau datang, tadah hujan beralih ke palawija" },
];
export function mangsaOf(m: number, d: number): Mangsa {
  const v = m * 100 + d;
  if (v >= 622 && v <= 801) return MANGSA[0]!;
  if (v >= 802 && v <= 824) return MANGSA[1]!;
  if (v >= 825 && v <= 917) return MANGSA[2]!;
  if (v >= 918 && v <= 1012) return MANGSA[3]!;
  if (v >= 1013 && v <= 1108) return MANGSA[4]!;
  if (v >= 1109 && v <= 1221) return MANGSA[5]!;
  if (v >= 1222 || v <= 202) return MANGSA[6]!;
  if (v >= 203 && v <= 229) return MANGSA[7]!;
  if (v >= 301 && v <= 325) return MANGSA[8]!;
  if (v >= 326 && v <= 418) return MANGSA[9]!;
  if (v >= 419 && v <= 511) return MANGSA[10]!;
  return MANGSA[11]!;
}

/* ---------- Wuku (pawukon) ---------- */
const WUKU_EPOCH_MS = utcMs(2025, 2, 9); // awal Wuku Sinta — jangkar terverifikasi dari tanggal Galungan
export interface WukuInfo {
  nama: string;
  ke: number;
  hariKe: number;
}
export function wukuOf(ms: number): WukuInfo {
  const diff = Math.round((ms - WUKU_EPOCH_MS) / DAYMS);
  const idx = ((diff % 210) + 210) % 210;
  const wi = Math.floor(idx / 7);
  return { nama: WUKU[wi] ?? "", ke: wi + 1, hariKe: (idx % 7) + 1 };
}

/* ---------- Primbon ---------- */
export const WATAK_HARI: Record<string, string> = {
  Minggu: "Berwibawa dan bercahaya seperti matahari: tekun, mandiri, dan suka menolong. Pendapatnya kuat dan tidak mudah dipengaruhi orang lain, meski kadang terkesan keras kepala. Dalam bekerja ia cocok memimpin dan mengambil keputusan, tetapi perlu belajar menerima masukan agar tidak berjalan sendiri.",
  Senin: "Lembut, sopan, dan tertib seperti rembulan: hemat, teliti, dan mudah berempati pada orang lain. Sisi yang perlu dijaga adalah perasaannya yang mudah berubah-ubah. Dalam bekerja ia rapi dan cermat pada hal-hal kecil, cocok untuk pekerjaan yang menuntut ketelitian dan keteraturan.",
  Selasa: "Berwatak api (lakuning geni): tegas, berani, mandiri, dan pantang menyerah mengejar keinginan. Sisi yang perlu dijaga: mudah tersulut emosi dan kurang sabar. Dalam bekerja ia cepat bertindak dan berani mengambil risiko, cocok untuk usaha dan pekerjaan lapangan yang menantang.",
  Rabu: "Tenang dan luas wawasannya, suka belajar hal baru. Umumnya jujur dan dapat dipercaya, meski kadang terlalu lama berpikir sebelum bertindak. Dalam bekerja ia kuat di analisis dan perencanaan, cocok untuk pekerjaan yang mengandalkan ilmu dan pikiran.",
  Kamis: "Cerdas dan banyak akal, mudah bergaul dan pandai bicara sehingga disenangi banyak orang. Sisi yang perlu dijaga: mudah bosan pada rutinitas dan kurang konsisten. Dalam bekerja ia luwes menghadapi orang, cocok untuk pekerjaan yang banyak berkomunikasi dan meyakinkan orang lain.",
  Jumat: "Bersih dan tulus hatinya: murah hati, suka memberi, dan disenangi banyak orang. Sisi yang perlu dijaga: terlalu mudah percaya pada orang lain. Dalam bekerja ia disenangi pelanggan dan rekan karena ketulusannya, cocok untuk pekerjaan pelayanan dan sosial.",
  Sabtu: "Kukuh dan pekerja keras: sabar, setia, dan bertanggung jawab pada apa yang sudah dimulai. Sisi yang perlu dijaga: keras kepala dan lambat mengambil keputusan. Dalam bekerja ia tahan banting dan tekun sampai tuntas, cocok untuk pekerjaan jangka panjang yang menuntut kesabaran.",
};
export const COCOK_HARI: Record<string, string> = {
  Minggu: "Bidang yang dianggap serasi: kepemimpinan & jabatan, guru/dosen, dokter, dan usaha mandiri yang dijalankan sendiri.",
  Senin: "Bidang yang dianggap serasi: administrasi & keuangan, akuntansi, perawat & kesehatan, penjahit, dan kerajinan tangan.",
  Selasa: "Bidang yang dianggap serasi: wirausaha, perdagangan, kontraktor, aparat & keamanan, dan pekerjaan lapangan yang menantang.",
  Rabu: "Bidang yang dianggap serasi: guru & pengajar, penulis, peneliti, pustakawan, dan teknologi informasi.",
  Kamis: "Bidang yang dianggap serasi: pemasaran & penjualan, humas, penyiar/MC, perdagangan, dan pekerjaan yang banyak bertemu orang.",
  Jumat: "Bidang yang dianggap serasi: pelayanan sosial & keagamaan, kesehatan, kuliner, dan jasa yang mengutamakan ketulusan melayani.",
  Sabtu: "Bidang yang dianggap serasi: pertanian, teknisi & perajin, arsip & pergudangan, dan pekerjaan tetap yang menuntut ketekunan.",
};
export const COCOK_PASARAN: Record<string, string> = {
  Legi: "Bidang yang dianggap serasi: kuliner & jajanan, kecantikan, perhotelan, dan pelayanan pelanggan.",
  Pahing: "Bidang yang dianggap serasi: perdagangan besar, manajemen, dan usaha yang kompetitif & mengejar target.",
  Pon: "Bidang yang dianggap serasi: perdagangan & ritel, distribusi, dan jual beli pada umumnya.",
  Wage: "Bidang yang dianggap serasi: pekerjaan tetap & administrasi, pergudangan, dan pekerjaan yang butuh kesetiaan jangka panjang.",
  Kliwon: "Bidang yang dianggap serasi: pengajar & konsultan, pengobatan tradisional, penulis, dan pekerjaan bernuansa spiritual.",
};
export const PASARAN_INFO: Record<string, { watak: string; arah: string; unsur: string }> = {
  Legi: { watak: "Manis tutur katanya, ramah, dan pandai mengambil hati orang. Umumnya jujur dan menyukai keindahan; kadang mudah tersinggung bila dikritik.", arah: "Timur", unsur: "Kayu" },
  Pahing: { watak: "Ambisius dan bersemangat besar, ingin selalu unggul dan dihargai. Rajin bekerja; sisi lemahnya mudah iri dan cepat tersulut bila merasa diremehkan.", arah: "Selatan", unsur: "Api" },
  Pon: { watak: "Pandai bergaul dan berdagang, luwes, dan jeli melihat peluang. Sisi yang perlu dijaga: kadang boros dan kurang betah pada pekerjaan yang monoton.", arah: "Barat", unsur: "Logam" },
  Wage: { watak: "Tenang dan sederhana, tidak suka menonjolkan diri. Setia dan dapat diandalkan; kadang pendiam dan sulit ditebak isi hatinya.", arah: "Utara", unsur: "Air" },
  Kliwon: { watak: "Berwawasan luas dan berbakat spiritual — Kliwon dianggap pasaran yang istimewa dalam primbon. Umumnya cerdas; sisi yang perlu dijaga: terlalu sensitif.", arah: "Tengah (pusat)", unsur: "Tanah" },
};

export interface Tibo {
  nama: string;
  sisaLabel: string;
  teks: string;
  usaha: string[];
  modern: string[];
}
export function tiboOf(neptu: number): Tibo {
  const sisa = neptu % 3;
  if (sisa === 1)
    return {
      nama: "Tibo Bumi",
      sisaLabel: "sisa 1",
      teks: "Jatuh di unsur bumi/darat: usaha yang menetap, berwujud nyata, dan tumbuh perlahan tetapi kukuh dianggap paling serasi. Pemilik tibo ini dianjurkan menekuni usaha yang punya tempat tetap dan aset berwujud, bukan yang berpindah-pindah mengikuti orang.",
      usaha: ["Pertanian padi & palawija", "Perkebunan (kopi, teh, karet, sawit)", "Peternakan darat (sapi, kambing, ayam)", "Jual beli tanah & properti", "Toko kelontong / warung sembako", "Bahan bangunan & kontraktor", "Penggilingan padi", "Mebel & usaha kayu", "Bata, genteng & material tanah", "Warung makan menetap", "Kos-kosan & sewa rumah", "Persewaan alat & gudang"],
      modern: ["Agribisnis & pertanian modern", "Properti & perumahan", "Franchise gerai tetap", "Toko retail fisik", "Homestay & villa"],
    };
  if (sisa === 2)
    return {
      nama: "Tibo Laut",
      sisaLabel: "sisa 2",
      teks: "Jatuh di unsur air: usaha yang berhubungan dengan air, cairan, dan segala yang mengalir dianggap paling serasi. Rezekinya digambarkan seperti air — lancar bila salurannya baik — dan cocok untuk usaha yang perputarannya cepat dan pelanggannya berulang.",
      usaha: ["Perikanan tangkap", "Budidaya ikan & tambak udang", "Jual beli ikan & hasil laut", "Pengolahan ikan (asap, asin, kerupuk)", "Budidaya rumput laut", "Usaha garam", "Pelayaran & angkutan laut", "Pembuatan es batu", "Depot isi ulang air minum", "Usaha minuman & es", "Jual beli galon & air kemasan", "Pemancingan & wisata air"],
      modern: ["Laundry kiloan & satuan", "Cuci mobil & motor (steam)", "Distributor minuman kemasan", "Sabun, deterjen & cairan rumah tangga", "Cold storage hasil laut", "Hidroponik & budidaya modern"],
    };
  return {
    nama: "Tibo Angin",
    sisaLabel: "habis dibagi 3",
    teks: "Jatuh di unsur angin: usaha yang bergerak, berpindah, dan mengikuti keramaian dianggap paling serasi. Pemilik tibo ini kurang cocok berdiam lama di satu tempat; rezekinya datang dari pergerakan, perantara, dan banyaknya orang yang ditemui.",
    usaha: ["Perdagangan umum & grosir", "Jual beli kendaraan", "Transportasi & angkutan", "Jasa pengiriman & ekspedisi", "Makelar / perantara jual beli", "Agen & sales lapangan", "Pedagang keliling", "Biro perjalanan & travel", "Ekspor–impor antar daerah", "Jasa pindahan", "Event & hiburan keliling", "Persewaan kendaraan"],
    modern: ["Ojek & taksi online", "Kurir & pengiriman same-day", "Jualan online & dropship lintas daerah", "Food truck & kuliner keliling", "Agen perjalanan online", "Jasa titip (jastip)"],
  };
}

export interface Golongan5 {
  nama: string;
  sisaLabel: string;
  teks: string;
}
export function golongan5Of(neptu: number): Golongan5 {
  const sisa = neptu % 5;
  if (sisa === 1)
    return { nama: "Sri", sisaLabel: "sisa 1", teks: "Golongan Sri — dianggap murah rezeki: rezeki mudah datang dari berbagai arah. Untuk usaha, golongan ini dianggap beruntung membuka usaha baru, mudah mendapat pelanggan, dan cocok menanam modal pada usaha yang sedang tumbuh." };
  if (sisa === 2)
    return { nama: "Lungguh", sisaLabel: "sisa 2", teks: "Golongan Lungguh — dianggap berpeluang pada kedudukan: dihormati dan dipercaya memegang tanggung jawab. Serasi untuk pekerjaan dan usaha yang menuntut jabatan, kepercayaan orang, dan nama baik — misalnya memimpin usaha orang lain atau menjadi kepercayaan mitra." };
  if (sisa === 3)
    return { nama: "Gedhong", sisaLabel: "sisa 3", teks: "Golongan Gedhong — dianggap berbakat mengumpulkan harta dan pandai mengelola keuangan. Serasi untuk usaha dagang dan pekerjaan yang mengelola uang serta aset; kelebihannya adalah hasil usaha mudah terkumpul bila dikelola dengan tertib." };
  if (sisa === 4)
    return { nama: "Loro", sisaLabel: "sisa 4", teks: "Golongan Loro — dianggap lebih sering menghadapi ujian, terutama kesehatan dan kesusahan; dianjurkan menjaga kesehatan dan berhati-hati mengambil risiko. Untuk usaha, sebaiknya memilih yang risikonya kecil dan stabil, tidak memaksakan modal besar, dan selalu menyiapkan cadangan." };
  return { nama: "Pati", sisaLabel: "habis dibagi 5", teks: "Golongan Pati — dianggap jalannya lebih banyak rintangan; perlu kesabaran dan kehati-hatian ekstra dalam setiap langkah. Untuk usaha, dianjurkan memulai dari kecil dan bertahap, menghindari utang besar, dan memilih usaha yang sudah jelas pasarnya." };
}

export interface PrimbonResult {
  nama: string;
  birthKey: string;
  info: DayInfo;
  wuku: WukuInfo;
  mangsa: Mangsa;
  umur: string;
  totalHari: number;
  siklus: number;
  wetonNext: string;
  wetonNextInfo: string;
  watakHari: string;
  cocokHari: string;
  watakPasaran: string;
  unsurLine: string;
  cocokPasaran: string;
  tibo: Tibo;
  gol5: Golongan5;
}

function umurText(
  bY: number, bM: number, bD: number,
  t: { y: number; m: number; d: number },
): string {
  let y = t.y - bY;
  let m = t.m - bM;
  let d = t.d - bD;
  if (d < 0) {
    m--;
    d += new Date(Date.UTC(t.y, t.m - 1, 0)).getUTCDate();
  }
  if (m < 0) {
    y--;
    m += 12;
  }
  return `${y} tahun, ${m} bulan, ${d} hari`;
}

export function computePrimbon(
  nama: string,
  birthKey: string,
  today: { y: number; m: number; d: number },
): PrimbonResult {
  const { y: bY, m: bM, d: bD } = parseKey(birthKey);
  const info = fullInfo(bY, bM, bD);
  const todayMs = utcMs(today.y, today.m, today.d);
  const totalHari = Math.round((todayMs - info.ms) / DAYMS);
  const siklus = Math.floor(totalHari / 35);
  const sisaHari = totalHari % 35;
  let wetonNext: string;
  let wetonNextInfo: string;
  if (totalHari === 0) {
    wetonNext = "Baru lahir hari ini";
    wetonNextInfo = "Hari ini persis hari kelahirannya";
  } else if (sisaHari === 0) {
    wetonNext = "Hari ini!";
    wetonNextInfo = `Hari ini persis hari weton ${info.weton}`;
  } else {
    const nextMs = info.ms + (siklus + 1) * 35 * DAYMS;
    wetonNext = fmtDateMs(nextMs);
    wetonNextInfo = `${35 - sisaHari} hari lagi · perulangan ke-${fmtNum(siklus + 1)}`;
  }
  const pi = PASARAN_INFO[info.pasaran] ?? { watak: "", arah: "", unsur: "" };
  return {
    nama,
    birthKey,
    info,
    wuku: wukuOf(info.ms),
    mangsa: mangsaOf(bM, bD),
    umur: totalHari === 0 ? "Baru lahir hari ini" : umurText(bY, bM, bD, today),
    totalHari,
    siklus,
    wetonNext,
    wetonNextInfo,
    watakHari: WATAK_HARI[info.hari] ?? "",
    cocokHari: COCOK_HARI[info.hari] ?? "",
    watakPasaran: pi.watak,
    unsurLine: `Arah pasaran: ${pi.arah} · Unsur: ${pi.unsur}`,
    cocokPasaran: COCOK_PASARAN[info.pasaran] ?? "",
    tibo: tiboOf(info.neptu),
    gol5: golongan5Of(info.neptu),
  };
}

export function primbonResultText(r: PrimbonResult): string {
  const lines = [
    `Primbon${r.nama ? ` — ${r.nama}` : ""}`,
    `Lahir: ${r.info.masehiStr} (${r.birthKey})`,
    `Weton: ${r.info.weton} · Neptu ${r.info.neptu} (hari ${r.info.hari} = ${r.info.neptuHari} + pasaran ${r.info.pasaran} = ${r.info.neptuPasaran})`,
    `Tanggal Jawa lahir: ${r.info.jawaStr} (bulan ke-${r.info.jawa.month + 1})`,
    `Tanggal Hijriah lahir: ${r.info.hijriStr} (bulan ke-${r.info.hijri.month})`,
    `Tahun Jawa & windu: ${r.info.jawa.year} · ${r.info.jawa.windu} (tahun ke-${r.info.jawa.winduIdx + 1}, ${r.info.jawa.leap ? "tahun panjang 355 hari" : "tahun biasa 354 hari"})`,
    `Wuku: ${r.wuku.nama} (ke-${r.wuku.ke} dari 30, hari ke-${r.wuku.hariKe})`,
    `Pranata mangsa lahir: ${r.mangsa.nama} (${r.mangsa.rentang}) — ${r.mangsa.kegiatan}`,
    `Umur saat dihitung: ${r.umur} · sudah menjalani ${fmtNum(r.totalHari)} hari`,
    `Perulangan weton: sudah ${fmtNum(r.siklus)} kali · berikutnya ${r.wetonNext} (${r.wetonNextInfo})`,
    `Watak hari ${r.info.hari}: ${r.watakHari}`,
    `${r.cocokHari}`,
    `Watak pasaran ${r.info.pasaran}: ${r.watakPasaran}`,
    `${r.unsurLine}`,
    `${r.cocokPasaran}`,
    `Bidang usaha (tibo neptu, pembagi 3): ${r.tibo.nama} — neptu ${r.info.neptu} dibagi 3 ${r.tibo.sisaLabel}. ${r.tibo.teks}`,
    `Usaha yang dianggap cocok: ${r.tibo.usaha.join("; ")}`,
    `Tafsir modern: ${r.tibo.modern.join("; ")}`,
    `Golongan neptu (pembagi 5): ${r.gol5.nama} — neptu ${r.info.neptu} dibagi 5 ${r.gol5.sisaLabel}. ${r.gol5.teks}`,
  ];
  return lines.join("\n");
}

/* ---------- Kecocokan jodoh ---------- */
export const JODOH: Record<number, { nama: string; teks: string }> = {
  0: { nama: "Pesthi", teks: "Rukun dan damai — rumah tangga dianggap tenang, langgeng, dan minim konflik besar." },
  1: { nama: "Pegat", teks: "Dianggap sering menghadapi masalah dan pertengkaran; hubungan rawan berpisah bila kedua pihak tidak mau saling mengalah." },
  2: { nama: "Ratu", teks: "Sangat baik — pasangan yang rukun, dihormati orang di sekitarnya, dan jauh dari perpisahan." },
  3: { nama: "Jodoh", teks: "Memang berjodoh — saling menerima kekurangan masing-masing dan hidup rukun." },
  4: { nama: "Topo", teks: "Awalnya berat dan penuh ujian, tetapi akhirnya bahagia bila sabar melewatinya bersama." },
  5: { nama: "Tinari", teks: "Bahagia dan beruntung — rezeki dianggap mudah datang dan hidup terasa ringan." },
  6: { nama: "Padu", teks: "Dianggap sering bertengkar soal sepele, tetapi tidak sampai berpisah." },
  7: { nama: "Sujanan", teks: "Dianggap rawan godaan pihak ketiga; perlu menjaga komitmen dan kepercayaan satu sama lain." },
};

export interface JodohResult {
  nama1: string;
  nama2: string;
  birth1: string;
  birth2: string;
  info1: DayInfo;
  info2: DayInfo;
  total: number;
  sisa: number;
  kategori: string;
  makna: string;
}

export function computeJodoh(
  nama1: string, birth1: string,
  nama2: string, birth2: string,
): JodohResult {
  const p1 = parseKey(birth1);
  const p2 = parseKey(birth2);
  const info1 = fullInfo(p1.y, p1.m, p1.d);
  const info2 = fullInfo(p2.y, p2.m, p2.d);
  const total = info1.neptu + info2.neptu;
  const sisa = total % 8;
  const kat = JODOH[sisa] ?? JODOH[0]!;
  return {
    nama1, nama2, birth1, birth2, info1, info2,
    total, sisa, kategori: kat.nama, makna: kat.teks,
  };
}

export function jodohResultText(r: JodohResult): string {
  return [
    `Kecocokan Jodoh — ${r.nama1 || "Orang pertama"} & ${r.nama2 || "Orang kedua"}`,
    `${r.nama1 || "Orang pertama"}: lahir ${r.info1.masehiStr} (${r.birth1}) · weton ${r.info1.weton} · neptu ${r.info1.neptu}`,
    `${r.nama2 || "Orang kedua"}: lahir ${r.info2.masehiStr} (${r.birth2}) · weton ${r.info2.weton} · neptu ${r.info2.neptu}`,
    `Hitungan: neptu ${r.info1.neptu} + ${r.info2.neptu} = ${r.total} · dibagi 8 ${r.sisa === 0 ? "habis (sisa 0)" : `sisa ${r.sisa}`}`,
    `Hasil: ${r.kategori} — ${r.makna}`,
  ].join("\n");
}

/* ---------- Hanacaraka ---------- */
export interface Aksara {
  l: string;
  g: string;
  n: number;
  larik: number;
}
const HANA_RAW: Array<[string, string, number]> = [
  ["Ha", "ꦲ", 6], ["Na", "ꦤ", 2], ["Ca", "ꦕ", 3], ["Ra", "ꦫ", 9], ["Ka", "ꦏ", 5],
  ["Da", "ꦢ", 3], ["Ta", "ꦠ", 5], ["Sa", "ꦱ", 8], ["Wa", "ꦮ", 3], ["La", "ꦭ", 5],
  ["Pa", "ꦥ", 9], ["Dha", "ꦝ", 6], ["Ja", "ꦗ", 3], ["Ya", "ꦪ", 9], ["Nya", "ꦚ", 9],
  ["Ma", "ꦩ", 5], ["Ga", "ꦒ", 4], ["Ba", "ꦧ", 2], ["Tha", "ꦛ", 9], ["Nga", "ꦔ", 3],
];
export const HANA: Aksara[] = HANA_RAW.map(([l, g, n], i) => ({
  l, g, n, larik: Math.floor(i / 5),
}));
const HANA_BY: Record<string, Aksara> = {};
HANA.forEach((a) => {
  HANA_BY[a.l] = a;
});

export const HANA_LARIK = [
  { kalimat: "Hana caraka", arti: "Ana utusan — ada utusan", teks: "Melambangkan awal, niat, dan amanah: segala sesuatu dimulai dari sebuah utusan dan maksud yang jelas. Nama yang jatuh ke larik ini dianggap membawa awal yang baik — pemiliknya mudah dipercaya memegang amanah dan berani memulai hal baru." },
  { kalimat: "Data sawala", arti: "Padha suwala — saling bertengkar / beradu pendapat", teks: "Melambangkan dinamika dan ujian: perbedaan pendapat serta benturan kepentingan dalam perjalanan mempertahankan amanah. Nama yang jatuh ke larik ini dianggap membuat pemiliknya berani berpendapat, tetapi perlu pandai menahan diri agar energinya tidak habis untuk perselisihan." },
  { kalimat: "Padha jayanya", arti: "Padha jayanya — sama-sama unggul / sama kuat", teks: "Melambangkan keseimbangan kekuatan dan kejayaan: dua pihak sama-sama sakti dan tidak ada yang mudah mengalah. Nama yang jatuh ke larik ini dianggap membawa daya saing dan keteguhan — pemiliknya kuat pendirian dan sulit dikalahkan." },
  { kalimat: "Maga bathanga", arti: "Padha dadi bathang — sama-sama gugur", teks: "Melambangkan akhir dan kewaspadaan: kesetiaan yang tidak diimbangi komunikasi dapat berakhir sia-sia, seperti Dora dan Sembada. Nama yang jatuh ke larik ini menjadi pengingat untuk waspada — kerja keras dan kesetiaan perlu diimbangi komunikasi yang terbuka." },
];

const HANA_MULTI: Array<[string, string]> = [
  ["nya", "Nya"], ["dha", "Dha"], ["tha", "Tha"], ["nga", "Nga"],
  ["ny", "Nya"], ["dh", "Dha"], ["th", "Tha"], ["ng", "Nga"],
  ["sy", "Sa"], ["kh", "Ka"], ["ch", "Ca"],
];
const HANA_SINGLE: Record<string, string> = {
  h: "Ha", n: "Na", c: "Ca", r: "Ra", k: "Ka", d: "Da", t: "Ta", s: "Sa",
  w: "Wa", l: "La", p: "Pa", j: "Ja", y: "Ya", m: "Ma", g: "Ga", b: "Ba",
  f: "Pa", v: "Pa", q: "Ka", z: "Ja", x: "Sa",
};
const HANA_VOWEL: Record<string, boolean> = { a: true, i: true, u: true, e: true, o: true };

export interface HanaPart {
  a: Aksara;
  t: string;
}

export function parseHana(raw: string): HanaPart[] {
  const s = String(raw || "").toLowerCase();
  const out: Array<HanaPart & { gotVowel: boolean }> = [];
  let i = 0;
  let wordStart = true;
  let lastVowel = "";
  function pushAksara(latin: string, teks: string, isVowelCarrier: boolean) {
    const aks = HANA_BY[latin];
    if (!aks) return;
    out.push({ a: aks, t: teks, gotVowel: !!isVowelCarrier });
    if (isVowelCarrier) lastVowel = teks;
  }
  while (i < s.length) {
    const ch = s[i] ?? "";
    if (ch === " " || ch === "-" || ch === "'") {
      wordStart = true;
      i++;
      continue;
    }
    let matched: string | null = null;
    let mlen = 0;
    for (const [pat, aks] of HANA_MULTI) {
      if (s.substr(i, pat.length) === pat) {
        matched = aks;
        mlen = pat.length;
        break;
      }
    }
    if (matched) {
      pushAksara(matched, s.substr(i, mlen), false);
      wordStart = false;
      i += mlen;
      continue;
    }
    const single = HANA_SINGLE[ch];
    if (single) {
      pushAksara(single, ch, false);
      wordStart = false;
      i++;
      continue;
    }
    if (HANA_VOWEL[ch]) {
      const last = out[out.length - 1];
      if (wordStart || !last) {
        pushAksara("Ha", ch, true);
      } else if (!last.gotVowel) {
        last.t += ch;
        last.gotVowel = true;
        lastVowel = ch;
      } else if (
        lastVowel + ch === "ai" || lastVowel + ch === "au" ||
        lastVowel + ch === "oi" || lastVowel + ch === "ei"
      ) {
        last.t += ch;
        lastVowel = ch;
      } else {
        pushAksara("Ha", ch, true);
      }
      wordStart = false;
      i++;
      continue;
    }
    i++;
  }
  return out.map(({ a, t }) => ({ a, t }));
}

export interface HanaResult {
  nama: string;
  birthKey: string;
  parts: HanaPart[];
  total: number;
  kataCount: number;
  dominanIdx: number[];
  dominanCount: number;
  larik4Idx: number;
  larik4Sisa: number;
  gol5: Golongan5;
  gabung: { total: number; gol5: Golongan5; weton: string; masehiStr: string; neptuWeton: number } | null;
}

export function computeHana(nama: string, birthKey: string): HanaResult | null {
  const parts = parseHana(nama);
  if (!parts.length) return null;
  let total = 0;
  const counts = [0, 0, 0, 0];
  parts.forEach((pt) => {
    total += pt.a.n;
    counts[pt.a.larik] = (counts[pt.a.larik] ?? 0) + 1;
  });
  const maxC = Math.max(counts[0] ?? 0, counts[1] ?? 0, counts[2] ?? 0, counts[3] ?? 0);
  const dom: number[] = [];
  counts.forEach((c, ci) => {
    if (c === maxC) dom.push(ci);
  });
  const sisa4 = total % 4;
  const larik4Idx = sisa4 === 0 ? 3 : sisa4 - 1;
  let gabung: HanaResult["gabung"] = null;
  if (birthKey) {
    const bp = parseKey(birthKey);
    const bInfo = fullInfo(bp.y, bp.m, bp.d);
    const gab = total + bInfo.neptu;
    gabung = {
      total: gab,
      gol5: golongan5Of(gab),
      weton: bInfo.weton,
      masehiStr: bInfo.masehiStr,
      neptuWeton: bInfo.neptu,
    };
  }
  return {
    nama,
    birthKey,
    parts,
    total,
    kataCount: nama.split(/\s+/).filter(Boolean).length,
    dominanIdx: dom,
    dominanCount: maxC,
    larik4Idx,
    larik4Sisa: sisa4,
    gol5: golongan5Of(total),
    gabung,
  };
}

export function hanaResultText(r: HanaResult): string {
  const larik = HANA_LARIK[r.larik4Idx];
  const lines = [
    `Hanacaraka — ${r.nama}`,
    `Uraian aksara: ${r.parts.map((p) => p.a.l).join(" · ")}`,
    `Rumus: ${r.parts.map((p) => p.a.n).join(" + ")} = ${r.total}`,
    `Total neptu aksara: ${r.total} dari ${r.parts.length} aksara (${r.kataCount} kata)`,
    `Larik terbanyak: ${r.dominanIdx.map((i) => `Larik ${i + 1} (${HANA_LARIK[i]?.kalimat ?? ""})`).join(" & ")} — ${r.dominanCount} dari ${r.parts.length} aksara`,
    `Rumus bagi 4: total ${r.total} dibagi 4 ${r.larik4Sisa === 0 ? "habis (sisa 0)" : `sisa ${r.larik4Sisa}`} → Larik ${r.larik4Idx + 1} · ${larik?.kalimat ?? ""}. ${larik?.teks ?? ""}`,
    `Rumus bagi 5 (Pancasuda): total ${r.total} dibagi 5 ${r.gol5.sisaLabel} → ${r.gol5.nama}. ${r.gol5.teks}`,
  ];
  if (r.gabung) {
    lines.push(
      `Gabungan nama + weton lahir: neptu aksara ${r.total} + neptu weton ${r.gabung.neptuWeton} (${r.gabung.weton}, lahir ${r.gabung.masehiStr}) = ${r.gabung.total} · dibagi 5 ${r.gabung.gol5.sisaLabel} → ${r.gabung.gol5.nama}. ${r.gabung.gol5.teks}`,
    );
  }
  return lines.join("\n");
}

/* ---------- Hari penting 2026 ---------- */
export const LIBUR: Array<[string, string, boolean]> = [
  ["2026-01-01", "Tahun Baru Masehi", false],
  ["2026-01-16", "Isra Mikraj Nabi Muhammad SAW", true],
  ["2026-02-17", "Tahun Baru Imlek 2577 Kongzili", false],
  ["2026-03-19", "Hari Suci Nyepi (Tahun Baru Saka 1948)", false],
  ["2026-03-20", "Idul Fitri 1447 H", true],
  ["2026-03-21", "Idul Fitri 1447 H", true],
  ["2026-04-03", "Wafat Yesus Kristus", false],
  ["2026-04-05", "Hari Paskah", false],
  ["2026-05-01", "Hari Buruh Internasional", false],
  ["2026-05-14", "Kenaikan Yesus Kristus", false],
  ["2026-05-27", "Idul Adha 1447 H", true],
  ["2026-05-31", "Hari Raya Waisak 2570 BE", false],
  ["2026-06-01", "Hari Lahir Pancasila", false],
  ["2026-06-16", "Tahun Baru Islam 1448 H", true],
  ["2026-08-17", "Hari Kemerdekaan RI", false],
  ["2026-08-25", "Maulid Nabi Muhammad SAW", true],
  ["2026-12-25", "Hari Raya Natal", false],
];
export const LIBUR_MAP: Record<string, { nama: string; hijri: boolean }> = {};
LIBUR.forEach(([k, nama, hijri]) => {
  LIBUR_MAP[k] = { nama, hijri };
});

export const PERINGATAN: Array<[number, number, string]> = [
  [1, 25, "Hari Gizi Nasional"], [2, 9, "Hari Pers Nasional"], [2, 21, "Hari Peduli Sampah Nasional"],
  [3, 8, "Hari Perempuan Internasional"], [4, 21, "Hari Kartini"], [4, 22, "Hari Bumi"],
  [5, 2, "Hari Pendidikan Nasional"], [5, 20, "Hari Kebangkitan Nasional"], [6, 1, "Hari Lahir Pancasila — juga libur nasional"],
  [6, 5, "Hari Lingkungan Hidup"], [6, 26, "Hari Anti Narkoba"], [7, 12, "Hari Koperasi"],
  [7, 23, "Hari Anak Nasional"], [10, 28, "Hari Sumpah Pemuda"], [11, 10, "Hari Pahlawan"],
  [11, 25, "Hari Guru Nasional"], [12, 22, "Hari Ibu"],
];

/* ---------- Hari besar Islam (menurut tanggal Hijriah) ---------- */
// Tanggal-tanggal penting Islam yang ditentukan oleh tanggal Hijriahnya.
// Tanggal Masehinya dihitung dengan hisab di atas (termasuk koreksi
// 1448 H), jadi tetap bisa berbeda 1 hari dari ketetapan resmi
// pemerintah (sidang isbat).
export const HARI_BESAR_HIJRIAH: Array<{ bulan: number; tanggal: number; nama: string; ket: string }> = [
  { bulan: 1, tanggal: 1, nama: "Tahun Baru Islam", ket: "1 Muharam — awal tahun Hijriah" },
  { bulan: 1, tanggal: 10, nama: "Hari Asyura", ket: "10 Muharam — dianjurkan puasa Asyura (9–10 Muharam)" },
  { bulan: 3, tanggal: 12, nama: "Maulid Nabi Muhammad SAW", ket: "12 Rabiulawal — peringatan kelahiran Nabi Muhammad SAW" },
  { bulan: 7, tanggal: 27, nama: "Isra Mikraj Nabi Muhammad SAW", ket: "27 Rajab — peringatan perjalanan Isra dan Mikraj" },
  { bulan: 8, tanggal: 15, nama: "Nisfu Syakban", ket: "15 Syakban — malam pertengahan bulan Syakban" },
  { bulan: 9, tanggal: 1, nama: "Awal Ramadan", ket: "1 Ramadan — hari pertama puasa Ramadan" },
  { bulan: 9, tanggal: 17, nama: "Nuzulul Quran", ket: "17 Ramadan — peringatan turunnya Al-Quran pertama kali" },
  { bulan: 10, tanggal: 1, nama: "Idul Fitri", ket: "1 Syawal — hari raya setelah sebulan berpuasa" },
  { bulan: 12, tanggal: 9, nama: "Hari Arafah", ket: "9 Zulhijah — wukuf di Arafah; dianjurkan puasa Arafah bagi yang tidak berhaji" },
  { bulan: 12, tanggal: 10, nama: "Idul Adha", ket: "10 Zulhijah — hari raya kurban" },
];

export interface HariBesarBerikut {
  nama: string;
  ket: string;
  hijriStr: string;
  gregStr: string;
  gregKey: string;
  daysAway: number;
}

export function hariBesarBerikutnya(
  today: { y: number; m: number; d: number },
  count: number,
): HariBesarBerikut[] {
  const todayMs = utcMs(today.y, today.m, today.d);
  const cur = gregToHijri(today.y, today.m, today.d);
  const found: Array<HariBesarBerikut & { ms: number }> = [];
  for (const hy of [cur.year, cur.year + 1]) {
    for (const ev of HARI_BESAR_HIJRIAH) {
      const g = hijriToGreg(hy, ev.bulan, ev.tanggal);
      const ms = utcMs(g.y, g.m, g.d);
      if (ms < todayMs) continue;
      found.push({
        nama: ev.nama,
        ket: ev.ket,
        hijriStr: `${ev.tanggal} ${BULAN_HIJRIAH[ev.bulan - 1] ?? ""} ${hy} H`,
        gregStr: fmtDateMs(ms),
        gregKey: keyOf(g.y, g.m, g.d),
        daysAway: Math.round((ms - todayMs) / DAYMS),
        ms,
      });
    }
  }
  found.sort((a, b) => a.ms - b.ms);
  return found.slice(0, count).map(({ ms: _ms, ...rest }) => rest);
}

/* ---------- Sejarah & peristiwa penting Islam per bulan Hijriah ---------- */
// Peristiwa bersejarah yang dikaitkan dengan tiap bulan Hijriah, disusun dari
// rujukan sirah/sejarah Islam yang umum beredar. Tanggal yang masih
// diperdebatkan ulama/sejarawan ditandai "masyhur" atau "sebagian riwayat"
// pada teksnya — bukan kepastian mutlak. `rutin` = peringatan yang berulang
// setiap tahun pada tanggal Hijriah itu.
export interface PeristiwaIslam {
  tanggal: string;
  tahun?: string;
  judul: string;
  teks: string;
  rutin?: boolean;
}
export interface BulanSejarahIslam {
  bulan: number;
  haram?: boolean;
  ringkas: string;
  peristiwa: PeristiwaIslam[];
}
export const SEJARAH_ISLAM: BulanSejarahIslam[] = [
  {
    bulan: 1, haram: true,
    ringkas: "Bulan pertama dan salah satu dari empat bulan haram — disebut Nabi SAW sebagai \"bulan Allah\" (Syahrullah).",
    peristiwa: [
      { tanggal: "1 Muharam", judul: "Tahun Baru Islam", teks: "Awal tahun Hijriah. Penanggalan ini dihitung sejak peristiwa Hijrah Nabi Muhammad SAW ke Madinah dan resmi ditetapkan pada masa Khalifah Umar bin Khattab (sekitar 17 H), dengan Muharam sebagai bulan pertamanya.", rutin: true },
      { tanggal: "9–10 Muharam", judul: "Tasu'a dan Asyura", teks: "Hari Asyura (10 Muharam) adalah hari Allah menyelamatkan Nabi Musa AS dan Bani Israil dari Firaun. Nabi SAW menganjurkan puasa Asyura, didahului puasa Tasu'a pada 9 Muharam sebagai pembeda.", rutin: true },
      { tanggal: "10 Muharam", tahun: "61 H", judul: "Tragedi Karbala", teks: "Husain bin Ali, cucu Nabi SAW, gugur bersama keluarga dan pengikutnya di Karbala (Irak) oleh pasukan gubernur Kufah pada masa Yazid bin Muawiyah — peristiwa yang sangat membekas dalam sejarah Islam." },
      { tanggal: "Muharam", tahun: "7 H", judul: "Perang Khaibar", teks: "Sepulang dari Hudaibiyah, Nabi SAW memimpin ekspedisi ke Khaibar, benteng-benteng Yahudi di utara Madinah, yang akhirnya ditaklukkan." },
    ],
  },
  {
    bulan: 2,
    ringkas: "Namanya berarti \"kosong\" — dahulu perkampungan Arab kosong ditinggal bepergian. Islam meluruskan anggapan bahwa Safar adalah bulan sial.",
    peristiwa: [
      { tanggal: "Akhir Safar", tahun: "1 H", judul: "Berangkat Hijrah ke Madinah", teks: "Menurut riwayat masyhur (sekitar 26–27 Safar), Nabi SAW bersama Abu Bakar berangkat hijrah dari Makkah dan bersembunyi tiga malam di Gua Tsur untuk menghindari kejaran kaum Quraisy, sebelum melanjutkan perjalanan ke Madinah." },
      { tanggal: "Safar", tahun: "2 H", judul: "Ekspedisi Abwa (Waddan)", teks: "Ekspedisi pertama yang dipimpin langsung Nabi SAW setelah hijrah, menuju Abwa/Waddan; berakhir dengan perjanjian damai dengan Bani Dhamrah tanpa pertempuran." },
      { tanggal: "20 Safar", judul: "Arba'in", teks: "Peringatan 40 hari setelah gugurnya Husain bin Ali di Karbala, yang diperingati terutama oleh umat Islam Syiah.", rutin: true },
      { tanggal: "Akhir Safar", tahun: "11 H", judul: "Awal sakit Nabi SAW", teks: "Menjelang akhir Safar, Nabi SAW mulai jatuh sakit — sakit yang berlanjut hingga wafatnya pada bulan Rabiulawal 11 H." },
    ],
  },
  {
    bulan: 3,
    ringkas: "Bulan paling bersejarah dalam sirah: kelahiran, hijrah, dan wafatnya Nabi Muhammad SAW sama-sama terjadi di bulan ini.",
    peristiwa: [
      { tanggal: "12 Rabiulawal", tahun: "Tahun Gajah (±570 M)", judul: "Kelahiran Nabi Muhammad SAW (Maulid)", teks: "Menurut pendapat masyhur mayoritas ulama, Nabi SAW lahir pada 12 Rabiulawal Tahun Gajah di Makkah; sebagian ulama menyebut tanggal 8 atau 9 Rabiulawal. Hari ini diperingati sebagai Maulid Nabi.", rutin: true },
      { tanggal: "8 Rabiulawal", tahun: "1 H", judul: "Tiba di Quba & Masjid Quba", teks: "Nabi SAW tiba di Quba, pinggiran Madinah, dalam perjalanan hijrah dan mendirikan Masjid Quba — masjid pertama dalam Islam." },
      { tanggal: "12 Rabiulawal", tahun: "1 H", judul: "Tiba di Madinah", teks: "Menurut riwayat masyhur, Nabi SAW tiba di Madinah dan disambut kaum Anshar. Di masa awal Madinah ini dibangun Masjid Nabawi dan disusun Piagam Madinah sebagai dasar hidup bersama." },
      { tanggal: "12 Rabiulawal", tahun: "11 H", judul: "Wafatnya Nabi Muhammad SAW", teks: "Nabi SAW wafat di Madinah pada usia 63 tahun (tanggal 12 adalah pendapat masyhur). Setelah itu para sahabat membaiat Abu Bakar ash-Shiddiq sebagai khalifah pertama." },
    ],
  },
  {
    bulan: 4,
    ringkas: "\"Musim semi kedua\" — bulan beberapa ekspedisi masa Nabi dan wafatnya ulama besar.",
    peristiwa: [
      { tanggal: "Rabiulakhir", tahun: "3 H", judul: "Ekspedisi Buhran", teks: "Nabi SAW memimpin ekspedisi ke Buhran di wilayah Hijaz menyusul kabar berkumpulnya Bani Sulaim; pasukan kembali tanpa pertempuran." },
      { tanggal: "Rabiulakhir", tahun: "6 H", judul: "Ekspedisi Ghamar (Ukkasyah)", teks: "Ekspedisi pimpinan Ukkasyah bin Mihshan ke Ghamar Marzuq; musuh melarikan diri sebelum pertempuran terjadi." },
      { tanggal: "11 Rabiulakhir", tahun: "561 H", judul: "Wafatnya Syekh Abdul Qadir al-Jailani", teks: "Ulama besar mazhab Hanbali dan tokoh sufi berpengaruh yang dikenal dengan julukan Sulthanul Auliya, wafat di Baghdad." },
    ],
  },
  {
    bulan: 5,
    ringkas: "Namanya dari kata jumada (beku/kering) — musim dingin di Jazirah Arab ketika air membeku.",
    peristiwa: [
      { tanggal: "Jumadilawal", tahun: "2 H", judul: "Ekspedisi Usyairah", teks: "Nabi SAW memimpin ekspedisi ke Usyairah dan mengikat perjanjian dengan Bani Mudlij beserta sekutunya, Bani Dhamrah." },
      { tanggal: "Jumadilawal", tahun: "8 H", judul: "Perang Mu'tah", teks: "Pasukan Muslim sekitar 3.000 orang menghadapi pasukan Romawi yang jauh lebih besar di Mu'tah (Syam). Tiga panglima gugur berturut-turut — Zaid bin Haritsah, Ja'far bin Abi Thalib, Abdullah bin Rawahah — lalu Khalid bin Walid mengambil alih komando dan menyelamatkan pasukan." },
      { tanggal: "Jumadilawal", tahun: "36 H", judul: "Perang Jamal", teks: "Pertempuran antara pasukan Khalifah Ali bin Abi Thalib dan rombongan Aisyah, Thalhah, dan Zubair di Basrah pada masa fitnah besar setelah syahidnya Utsman." },
    ],
  },
  {
    bulan: 6,
    ringkas: "Bulan suksesi kepemimpinan umat: wafatnya Abu Bakar dan pengangkatan Umar terjadi di bulan ini.",
    peristiwa: [
      { tanggal: "20 Jumadilakhir", judul: "Kelahiran Fatimah az-Zahra", teks: "Putri Nabi Muhammad SAW dari Khadijah. Tanggal 20 Jumadilakhir adalah riwayat yang masyhur di Indonesia, meski para ulama berbeda pendapat tentang bulan dan tahun kelahirannya.", rutin: true },
      { tanggal: "3 Jumadilakhir", tahun: "11 H", judul: "Wafatnya Fatimah az-Zahra", teks: "Menurut sebagian riwayat, Fatimah wafat sekitar enam bulan setelah wafatnya Nabi SAW — orang pertama dari keluarga beliau yang menyusul." },
      { tanggal: "22 Jumadilakhir", tahun: "13 H", judul: "Wafatnya Abu Bakar ash-Shiddiq", teks: "Khalifah pertama wafat di Madinah setelah sekitar dua tahun memimpin — masa penumpasan kemurtadan dan penghimpunan Al-Quran pertama kali. Ia digantikan Umar bin Khattab." },
      { tanggal: "Jumadilakhir", tahun: "8 H", judul: "Ekspedisi Dzatu Salasil", teks: "Ekspedisi pimpinan Amr bin Ash ke perbatasan utara menghadapi sekutu Romawi; Abu Bakar dan Umar ikut serta dalam pasukan pendukungnya." },
    ],
  },
  {
    bulan: 7, haram: true,
    ringkas: "Salah satu dari empat bulan haram yang diagungkan sejak sebelum Islam — bulan Isra Mikraj dan persiapan menyambut Ramadan.",
    peristiwa: [
      { tanggal: "27 Rajab", judul: "Isra Mikraj Nabi Muhammad SAW", teks: "Perjalanan malam Nabi SAW dari Masjidil Haram ke Masjidil Aqsa (Isra) lalu naik ke Sidratul Muntaha (Mikraj), yang menjadi tonggak diwajibkannya salat lima waktu. Tanggal 27 Rajab adalah pendapat masyhur jumhur ulama, meski kepastian tanggalnya diperdebatkan.", rutin: true },
      { tanggal: "Rajab", tahun: "9 H", judul: "Ekspedisi Tabuk", teks: "Ekspedisi terakhir yang dipimpin Nabi SAW, menuju Tabuk di perbatasan Syam menghadapi Romawi pada musim panas yang sangat terik — dikenal sebagai pasukan al-'Usrah (kesulitan). Tidak terjadi pertempuran." },
      { tanggal: "Rajab", tahun: "15 H", judul: "Perang Yarmuk", teks: "Kemenangan besar pasukan Muslim pimpinan Khalid bin Walid atas pasukan Romawi Bizantium di Sungai Yarmuk, yang membuka jalan bagi pembebasan Syam." },
      { tanggal: "27 Rajab", tahun: "583 H", judul: "Pembebasan Yerusalem", teks: "Shalahuddin al-Ayyubi membebaskan Yerusalem dari Tentara Salib — bertepatan dengan tanggal peringatan Isra Mikraj." },
    ],
  },
  {
    bulan: 8,
    ringkas: "Bulan persiapan menuju Ramadan; Nabi SAW memperbanyak puasa sunnah di bulan ini.",
    peristiwa: [
      { tanggal: "Pertengahan Syakban", tahun: "2 H", judul: "Perpindahan arah kiblat", teks: "Arah kiblat dipindahkan dari Baitul Maqdis (Yerusalem) ke Ka'bah di Masjidil Haram, Makkah, setelah sekitar 16–17 bulan Nabi SAW berada di Madinah (QS. Al-Baqarah: 144)." },
      { tanggal: "Syakban", tahun: "2 H", judul: "Kewajiban puasa Ramadan ditetapkan", teks: "Perintah puasa Ramadan turun pada bulan Syakban tahun ke-2 Hijriah (QS. Al-Baqarah: 185), sehingga Ramadan tahun itu menjadi Ramadan pertama yang diwajibkan." },
      { tanggal: "15 Syakban", judul: "Nisfu Syakban", teks: "Malam pertengahan Syakban yang dihidupkan banyak umat Islam dengan ibadah; para ulama berbeda pendapat tentang derajat hadis-hadis keutamaannya.", rutin: true },
      { tanggal: "Syakban", tahun: "5 H", judul: "Ekspedisi Bani Mustaliq (Muraisi)", teks: "Ekspedisi Nabi SAW menghadapi Bani Mustaliq di Muraisi; dalam perjalanan pulang terjadi peristiwa haditsul ifki (berita bohong tentang Aisyah) yang diluruskan wahyu." },
    ],
  },
  {
    bulan: 9,
    ringkas: "Bulan paling mulia: bulan diturunkannya Al-Quran dan diwajibkannya puasa sebulan penuh.",
    peristiwa: [
      { tanggal: "1 Ramadan", judul: "Awal puasa Ramadan", teks: "Hari pertama puasa wajib sebulan penuh, yang pertama kali dijalankan pada Ramadan 2 H.", rutin: true },
      { tanggal: "17 Ramadan", judul: "Nuzulul Quran", teks: "Peringatan turunnya Al-Quran pertama kali kepada Nabi SAW di Gua Hira (wahyu pertama: QS. Al-'Alaq 1–5). Tanggal 17 Ramadan adalah peringatan yang dipakai di Indonesia.", rutin: true },
      { tanggal: "17 Ramadan", tahun: "2 H", judul: "Perang Badar Kubra", teks: "Kemenangan besar pertama kaum Muslim: sekitar 313 orang mengalahkan pasukan Quraisy yang berjumlah sekitar 1.000 orang di sumur Badar." },
      { tanggal: "20 Ramadan", tahun: "8 H", judul: "Fathu Makkah", teks: "Pembebasan Kota Makkah secara damai dengan pasukan sekitar 10.000 orang; Nabi SAW memberi amnesti umum dan membersihkan Ka'bah dari berhala. Sebagian riwayat menyebut tanggal 20 atau 21 Ramadan." },
      { tanggal: "21 Ramadan", tahun: "40 H", judul: "Syahidnya Ali bin Abi Thalib", teks: "Khalifah keempat ditikam Abdurrahman bin Muljam dari kalangan Khawarij saat salat Subuh di Kufah dan wafat menurut riwayat masyhur pada 21 Ramadan." },
      { tanggal: "10 malam terakhir", judul: "Lailatul Qadar", teks: "Malam yang lebih baik dari seribu bulan, dicari pada malam-malam ganjil sepuluh hari terakhir Ramadan dengan i'tikaf dan ibadah malam.", rutin: true },
    ],
  },
  {
    bulan: 10,
    ringkas: "Diawali Idul Fitri, hari kemenangan setelah sebulan berpuasa — sekaligus bulan beberapa pertempuran besar masa Nabi.",
    peristiwa: [
      { tanggal: "1 Syawal", judul: "Idul Fitri", teks: "Hari raya setelah sebulan berpuasa Ramadan, ditunaikan dengan salat Id dan zakat fitrah; pertama kali dirayakan pada Syawal 2 H.", rutin: true },
      { tanggal: "Syawal", tahun: "3 H", judul: "Perang Uhud", teks: "Pertempuran di kaki Gunung Uhud melawan Quraisy. Kaum Muslim menderita kerugian besar setelah pasukan pemanah meninggalkan posisinya; Hamzah bin Abdul Muthalib, paman Nabi SAW, gugur sebagai syuhada." },
      { tanggal: "Syawal", tahun: "5 H", judul: "Perang Khandaq (Ahzab)", teks: "Madinah dikepung persekutuan besar suku-suku Arab; atas usul Salman al-Farisi, parit digali di sisi utara kota hingga pengepungan gagal. Sebagian sejarawan menempatkannya pada 4 H." },
      { tanggal: "Awal Syawal", tahun: "8 H", judul: "Perang Hunain", teks: "Pertempuran melawan Hawazin dan Tsaqif tak lama setelah Fathu Makkah. Pasukan Muslim yang besar sempat kocar-kacir di awal sebelum akhirnya menang — pelajaran tentang bahaya ujub." },
    ],
  },
  {
    bulan: 11, haram: true,
    ringkas: "Salah satu dari empat bulan haram — dahulu bangsa Arab berhenti berperang dan duduk (qu'ud) di bulan ini.",
    peristiwa: [
      { tanggal: "Zulkaidah", tahun: "6 H", judul: "Perjanjian Hudaibiyah", teks: "Nabi SAW berangkat umrah bersama lebih dari seribu sahabat, dihentikan Quraisy di Hudaibiyah, dan lahir perjanjian damai 10 tahun yang oleh Al-Quran disebut \"kemenangan yang nyata\" (QS. Al-Fath: 1). Di sinilah terjadi Baiatur Ridwan." },
      { tanggal: "Zulkaidah", tahun: "7 H", judul: "Umrah Qada", teks: "Nabi SAW dan para sahabat menunaikan umrah yang tahun sebelumnya terhalang, sesuai isi Perjanjian Hudaibiyah." },
      { tanggal: "25 Zulkaidah", tahun: "10 H", judul: "Berangkat Haji Wada", teks: "Menurut riwayat masyhur, Nabi SAW berangkat dari Madinah menunaikan haji perpisahan (Haji Wada) — satu-satunya haji beliau setelah hijrah." },
    ],
  },
  {
    bulan: 12, haram: true,
    ringkas: "\"Pemilik haji\" — puncak rangkaian ibadah setahun; sepuluh hari pertamanya disebut hari-hari terbaik dalam setahun.",
    peristiwa: [
      { tanggal: "8 Zulhijah", judul: "Hari Tarwiyah", teks: "Jamaah haji bergerak menuju Mina sebagai awal rangkaian manasik haji.", rutin: true },
      { tanggal: "9 Zulhijah", judul: "Hari Arafah", teks: "Wukuf di Padang Arafah, rukun haji yang paling utama. Bagi yang tidak berhaji dianjurkan puasa Arafah. Pada 9 Zulhijah 10 H, Nabi SAW menyampaikan Khutbah Wada (khutbah perpisahan) di Arafah.", rutin: true },
      { tanggal: "10 Zulhijah", judul: "Idul Adha", teks: "Hari raya kurban, memperingati ketundukan Nabi Ibrahim AS dan Ismail AS; jamaah haji melontar jumrah Aqabah, menyembelih kurban, dan tahalul.", rutin: true },
      { tanggal: "11–13 Zulhijah", judul: "Hari Tasyrik", teks: "Tiga hari setelah Idul Adha; jamaah haji bermalam di Mina dan melontar tiga jumrah. Hari-hari ini dilarang berpuasa.", rutin: true },
      { tanggal: "18 Zulhijah", tahun: "35 H", judul: "Syahidnya Utsman bin Affan", teks: "Khalifah ketiga dibunuh para pemberontak yang mengepung rumahnya di Madinah (tanggal 18 adalah riwayat masyhur) — awal masa fitnah besar dalam sejarah Islam." },
      { tanggal: "Akhir Zulhijah", tahun: "23 H", judul: "Umar bin Khattab ditikam", teks: "Khalifah kedua ditikam Abu Lu'lu'ah saat hendak mengimami salat Subuh di Masjid Nabawi dan wafat beberapa hari kemudian, di awal Muharam berikutnya." },
    ],
  },
];

/* ---------- Tanaman (pranata mangsa) ---------- */
export interface Tanaman {
  n: string;
  k: string;
  b: number[];
  w: string;
  u: string;
  a: string;
  l: string;
  c: string;
}
export const TANAMAN: Tanaman[] = [
  { n: "Padi sawah", k: "Padi & Serealia", b: [10, 11, 12, 4, 5], w: "Okt – Des (rendeng) · Apr – Mei (gadu)", u: "±110–120 hari", a: "Tinggi", l: "Sawah irigasi / tadah hujan", c: "Rendeng ditanam mengikuti datangnya hujan; gadu hanya untuk sawah beririgasi baik karena air mulai berkurang." },
  { n: "Jagung", k: "Padi & Serealia", b: [9, 10, 2, 3], w: "Sep – Okt · Feb – Mar", u: "90–110 hari", a: "Sedang", l: "Tegalan, sawah sesudah padi", c: "Tanam menjelang awal hujan atau menjelang akhir hujan; tanaman muda tidak tahan genangan." },
  { n: "Kedelai", k: "Palawija", b: [2, 3, 6, 7], w: "Feb – Mar · Jun – Jul", u: "75–90 hari", a: "Rendah – Sedang", l: "Sawah sesudah padi, tegalan", c: "Umumnya ditanam sesudah panen padi, sering tanpa olah tanah; tidak tahan genangan air." },
  { n: "Kacang tanah", k: "Palawija", b: [3, 4, 9, 10], w: "Mar – Apr · Sep – Okt", u: "90–100 hari", a: "Sedang", l: "Tegalan gembur / berpasir", c: "Butuh tanah gembur agar polong mudah dicabut; usahakan panen tidak kehujanan." },
  { n: "Kacang hijau", k: "Palawija", b: [2, 3, 6, 7], w: "Feb – Mar · Jun – Jul", u: "55–65 hari", a: "Rendah", l: "Sawah sesudah padi, tegalan", c: "Umurnya pendek — cocok mengisi sela antar musim tanam padi." },
  { n: "Singkong (ubi kayu)", k: "Palawija", b: [10, 11], w: "Okt – Nov (awal hujan)", u: "8–12 bulan", a: "Rendah", l: "Tegalan, pekarangan", c: "Tanam dari stek batang di awal musim hujan agar cepat tumbuh; setelah mapan sangat tahan kering." },
  { n: "Ubi jalar", k: "Palawija", b: [3, 4, 9, 10], w: "Mar – Apr · Sep – Okt", u: "3,5–4,5 bulan", a: "Sedang", l: "Tegalan, guludan", c: "Ditanam dari stek batang; hindari tanah becek agar umbi tidak busuk." },
  { n: "Cabai merah", k: "Sayuran", b: [3, 4, 9], w: "Mar – Apr · Sep", u: "Mulai panen 70–80 hari, berulang", a: "Sedang", l: "Tegalan, sawah sesudah padi", c: "Paling aman ditanam menjelang kemarau — hujan lebat memicu penyakit antraknosa pada buah." },
  { n: "Tomat", k: "Sayuran", b: [4, 5, 9], w: "Apr – Mei · Sep", u: "Mulai panen 60–70 hari", a: "Sedang", l: "Tegalan, bedengan sawah", c: "Hindari puncak hujan; buah mudah pecah dan busuk bila terlalu basah." },
  { n: "Bawang merah", k: "Sayuran", b: [4, 5, 6, 7], w: "Apr – Jul (kemarau)", u: "55–70 hari", a: "Sedang", l: "Sawah / tegalan beririgasi", c: "Tanaman khas musim kemarau — panen membutuhkan cuaca kering agar umbi awet disimpan." },
  { n: "Bawang putih", k: "Sayuran", b: [4, 5, 6], w: "Apr – Jun", u: "90–120 hari", a: "Sedang", l: "Dataran tinggi", c: "Butuh udara sejuk; di dataran rendah umbinya kecil dan hasilnya kurang baik." },
  { n: "Kentang", k: "Sayuran", b: [4, 5, 6, 7], w: "Apr – Jul (kemarau)", u: "90–110 hari", a: "Sedang", l: "Dataran tinggi", c: "Ditanam musim kemarau di dataran tinggi agar umbi tidak busuk oleh tanah yang terlalu basah." },
  { n: "Wortel", k: "Sayuran", b: [4, 5, 6, 7, 8], w: "Apr – Agu (kemarau)", u: "70–90 hari", a: "Sedang", l: "Dataran tinggi, tanah gembur", c: "Butuh tanah gembur dan dalam agar umbi lurus; udara sejuk membuat warnanya lebih cerah." },
  { n: "Kubis / kol", k: "Sayuran", b: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], w: "Sepanjang tahun (dataran tinggi)", u: "70–90 hari", a: "Sedang – Tinggi", l: "Dataran tinggi", c: "Di dataran tinggi bisa ditanam kapan pun; krop paling padat terbentuk pada musim kemarau yang sejuk." },
  { n: "Kangkung", k: "Sayuran", b: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], w: "Sepanjang tahun", u: "25–30 hari", a: "Tinggi (air) · Sedang (darat)", l: "Kolam, rawa, bedengan basah", c: "Sayuran paling cepat panen; kangkung air butuh lahan berair, kangkung darat cukup disiram rutin." },
  { n: "Bayam", k: "Sayuran", b: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], w: "Sepanjang tahun", u: "20–30 hari", a: "Sedang", l: "Bedengan, pekarangan", c: "Sangat cepat panen dan mudah dirawat; panen dengan dicabut atau dipotong berulang." },
  { n: "Sawi / pakcoy", k: "Sayuran", b: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], w: "Sepanjang tahun", u: "25–40 hari", a: "Sedang", l: "Bedengan, pekarangan", c: "Tumbuh cepat di segala musim; di puncak hujan lindungi dari percikan tanah agar daun bersih." },
  { n: "Terung", k: "Sayuran", b: [3, 4, 9, 10], w: "Mar – Apr · Sep – Okt", u: "Mulai panen 55–70 hari, berulang", a: "Sedang", l: "Tegalan, pekarangan", c: "Berbuah lama dan berulang; tanam di awal kemarau atau awal hujan agar bunga tidak rontok." },
  { n: "Mentimun", k: "Sayuran", b: [3, 4, 8, 9], w: "Mar – Apr · Agu – Sep", u: "35–45 hari", a: "Sedang – Tinggi", l: "Tegalan, bedengan sawah", c: "Butuh air cukup dan para-para rambatan; hindari puncak hujan agar bunga tidak busuk." },
  { n: "Kacang panjang", k: "Sayuran", b: [3, 4, 9, 10], w: "Mar – Apr · Sep – Okt", u: "Mulai panen 45–60 hari, berulang", a: "Sedang", l: "Tegalan, pekarangan", c: "Merambat — siapkan lanjaran sejak awal; panen muda setiap 2–3 hari agar terus berbuah." },
  { n: "Semangka", k: "Buah Semusim", b: [4, 5, 6], w: "Apr – Jun (kemarau)", u: "65–75 hari", a: "Sedang", l: "Tegalan / sawah kering berpasir", c: "Butuh musim kering saat buah membesar agar manis; hujan berlebih membuat buah pecah dan hambar." },
  { n: "Melon", k: "Buah Semusim", b: [4, 5, 6], w: "Apr – Jun (kemarau)", u: "60–70 hari", a: "Sedang", l: "Tegalan, bedengan bermulsa", c: "Sama seperti semangka: buah terbaik lahir di musim kemarau dengan penyiraman teratur." },
];
export const MUSIM_BULAN = [
  "",
  "Musim hujan — puncak hujan; waspada genangan & banjir",
  "Musim hujan — menjelang akhir puncak hujan",
  "Peralihan hujan ke kemarau",
  "Awal musim kemarau",
  "Musim kemarau",
  "Musim kemarau",
  "Musim kemarau — puncak kering",
  "Musim kemarau — akhir kering, hujan pertama kadang mulai turun",
  "Peralihan kemarau ke hujan — hujan mulai datang",
  "Awal musim hujan",
  "Musim hujan",
  "Musim hujan — menuju puncak hujan",
];

/* ---------- Kunci arsip & format tanggal arsip ---------- */
export function normName(s: string): string {
  return s.trim().replace(/\s+/g, " ").toLowerCase();
}
export function primbonKey(nama: string, birthKey: string): string {
  return `primbon|${normName(nama)}|${birthKey}`;
}
export function hanaKey(nama: string, birthKey: string): string {
  return `hanacaraka|${normName(nama)}|${birthKey}`;
}
export function jodohKey(n1: string, b1: string, n2: string, b2: string): string {
  return `jodoh|${normName(n1)}|${b1}|${normName(n2)}|${b2}`;
}

const BULAN_SINGKAT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
export function fmtWib(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(dt);
  const o: Record<string, string> = {};
  parts.forEach((p) => {
    o[p.type] = p.value;
  });
  const tgl = `${Number(o.day)} ${BULAN_SINGKAT[Number(o.month) - 1] ?? ""} ${o.year}`;
  return `${tgl}, ${o.hour}.${o.minute} WIB`;
}
