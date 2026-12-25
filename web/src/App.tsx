// Kalender Lengkap — versi APK Android offline, disalin persis dari ruang
// Kalender Lengkap (kalender-jawa-sunda-masehi-2). Bedanya hanya arsip:
// di APK tidak ada server/spreadsheet, hasil Primbon/Hanacaraka/Jodoh
// dihitung langsung di perangkat dan hanya tampil, tidak disimpan.

import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { api, type ApiResponse } from "./api";
import {
BULAN_HIJRIAH, BULAN_HIJRIAH_JAWA, BULAN_ID, BULAN_JAWA, BULAN_SUNDA, HANA_LARIK, LIBUR, LIBUR_MAP, MUSIM_BULAN,
PERINGATAN, SALAT_LOKASI, SEJARAH_ISLAM, TANAMAN, WUKU,
arabicNum, computeHana, computeJodoh, computePrimbon, fmtNum, fullInfo, gregToSunda,
hanaKey, hanaResultText, hariBesarBerikutnya, hijriMonthLen, hijriToGreg, jadwalSalat, jawaMonthLen, jawaToGreg, jodohKey, jodohResultText, keyOf, mangsaOf,
msOf, pad, parseKey, primbonKey, primbonResultText, sundaMonthLen, sundaToGreg, todayJakarta, waktuIstiwa,
type HanaResult, type JodohResult, type PrimbonResult
} from "./lib/kalender";

type ArchiveEntry = ApiResponse<typeof api, "listArchive">["entries"][number];
type CalcKind = "primbon" | "hanacaraka" | "jodoh";

function SecHead(props: { tag: string; tagClass: string; title: string; children: React.ReactNode }) {
  return (
    <div className="sec-head">
      <span className={`tag ${props.tagClass}`}>{props.tag}</span>
      <h2>{props.title}</h2>
      <p>{props.children}</p>
    </div>
  );
}

// Pengganti tabel: satu entri dibaca dari atas ke bawah —
// judul > sub judul > keterangan — supaya teks tidak menumpuk
// dalam kolom-kolom sempit, terutama di layar ponsel.
function InfoItem(props: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  badge?: string;
  active?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <article className={`info-item${props.active ? " aktif" : ""}`}>
      <h4>
        {props.title}
        {props.badge ? <span className="mangsa-now-badge">{props.badge}</span> : null}
      </h4>
      {props.subtitle ? <p className="info-sub">{props.subtitle}</p> : null}
      {props.children ? <div className="info-ket">{props.children}</div> : null}
    </article>
  );
}

const NAV_ITEMS: Array<{ id: string; label: string; short?: string }> = [
  { id: "awal", label: "Kalender Bulanan" },
  { id: "jadwal-salat", label: "Jadwal Salat" },
  { id: "primbon-hanacaraka", label: "Primbon & Hanacaraka", short: "Primbon" },
  { id: "hijriah", label: "Hijriah, Jawa & Sunda", short: "Hijriah·Jawa·Sunda" },
  { id: "tanam-padi", label: "Tanaman" },
  { id: "referensi", label: "Referensi" },
];

// Pengaturan tampilan: mode terang/gelap dan ukuran huruf, tersimpan
// di perangkat pengguna.
type Tema = "otomatis" | "terang" | "gelap";
type UkuranFont = "kecil" | "sedang" | "besar" | "sangat-besar";
const TEMA_KEY = "kalender-lengkap-tema";
const FONT_KEY = "kalender-lengkap-ukuran-font";
function loadTema(): Tema {
  try {
    const v = window.localStorage.getItem(TEMA_KEY);
    if (v === "terang" || v === "gelap" || v === "otomatis") return v;
  } catch { /* penyimpanan tidak tersedia */ }
  return "otomatis";
}
function loadUkuranFont(): UkuranFont {
  try {
    const v = window.localStorage.getItem(FONT_KEY);
    if (v === "kecil" || v === "sedang" || v === "besar" || v === "sangat-besar") return v;
  } catch { /* penyimpanan tidak tersedia */ }
  return "sedang";
}

// Gulir ke isi yang baru dipilih dari daftar isi, agar di HP isinya
// langsung terlihat tanpa menggulir melewati daftar.
function scrollKeIsi(id: string) {
  window.setTimeout(() => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, 60);
}

// Tampilan awal hanya kalender bulanan (+ konverter & hari penting di
// bawahnya). Bagian lain tersembunyi sampai tombol Menu diklik, lalu
// dipilih dari daftar ini. Di samping tombol Menu ada tombol Setting
// untuk mode terang/gelap dan ukuran huruf.
function Nav({
  view,
  onSelect,
  tema,
  onTema,
  ukuranFont,
  onUkuranFont,
}: {
  view: string;
  onSelect: (id: string) => void;
  tema: Tema;
  onTema: (t: Tema) => void;
  ukuranFont: UkuranFont;
  onUkuranFont: (u: UkuranFont) => void;
}) {
  const [open, setOpen] = useState<"menu" | "setting" | null>(null);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpen(null);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(null);
    }
    document.addEventListener("click", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const currentItem = NAV_ITEMS.find((n) => n.id === view);
  const currentLabel = currentItem?.short ?? currentItem?.label ?? "Kalender Bulanan";
  const temaPilihan: Array<{ id: Tema; label: string }> = [
    { id: "terang", label: "Terang" },
    { id: "gelap", label: "Gelap" },
    { id: "otomatis", label: "Ikuti perangkat" },
  ];
  const fontPilihan: Array<{ id: UkuranFont; label: string }> = [
    { id: "kecil", label: "Kecil" },
    { id: "sedang", label: "Sedang" },
    { id: "besar", label: "Besar" },
    { id: "sangat-besar", label: "Sangat besar" },
  ];

  return (
    <nav className="topnav" aria-label="Navigasi bagian">
      <div className="topnav-inner" ref={navRef}>
        <span className="nav-title">{currentLabel}</span>
        <div className="nav-actions">
          <div className="nav-menu">
            <button
              className="nav-toggle nav-setting-btn"
              type="button"
              aria-haspopup="true"
              aria-expanded={open === "setting"}
              aria-controls="settingPanel"
              aria-label="Buka setting tampilan"
              onClick={(e) => {
                e.stopPropagation();
                setOpen((v) => (v === "setting" ? null : "setting"));
              }}
            >
              <span aria-hidden="true">⚙</span>
              <span className="nav-current">Setting</span>
              <span className="chev" aria-hidden="true">▾</span>
            </button>
            <div className={`nav-panel setting-panel${open === "setting" ? " open" : ""}`} id="settingPanel">
              <p className="setting-label">Mode tampilan</p>
              <div className="setting-options" role="group" aria-label="Mode tampilan">
                {temaPilihan.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={tema === t.id ? "active" : undefined}
                    aria-pressed={tema === t.id}
                    onClick={() => onTema(t.id)}
                  >
                    {t.label}
                    <span className="dot" aria-hidden="true" />
                  </button>
                ))}
              </div>
              <p className="setting-label">Ukuran huruf</p>
              <div className="setting-options" role="group" aria-label="Ukuran huruf">
                {fontPilihan.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={ukuranFont === f.id ? "active" : undefined}
                    aria-pressed={ukuranFont === f.id}
                    onClick={() => onUkuranFont(f.id)}
                  >
                    {f.label}
                    <span className="dot" aria-hidden="true" />
                  </button>
                ))}
              </div>
              <p className="setting-note">Pilihan tersimpan di perangkat ini.</p>
            </div>
          </div>
          <div className="nav-menu">
            <button
              className="nav-toggle"
              type="button"
              aria-haspopup="true"
              aria-expanded={open === "menu"}
              aria-controls="navPanel"
              aria-label="Buka menu bagian lain"
              onClick={(e) => {
                e.stopPropagation();
                setOpen((v) => (v === "menu" ? null : "menu"));
              }}
            >
              <span aria-hidden="true">☰</span>
              <span className="nav-current">Menu</span>
              <span className="chev" aria-hidden="true">▾</span>
            </button>
            <div className={`nav-panel${open === "menu" ? " open" : ""}`} id="navPanel">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={view === item.id ? "active" : undefined}
                  aria-current={view === item.id ? "page" : undefined}
                  onClick={() => {
                    onSelect(item.id);
                    setOpen(null);
                  }}
                >
                  {item.label}
                  <span className="dot" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}

// Lokasi pengguna dari GPS perangkat. Bila izin ditolak / GPS gagal /
// tidak tersedia, dipakai Tanjungsari Timur dan diberi tahu apa adanya.
type GeoState =
  | { status: "mencari" }
  | { status: "gps"; lat: number; lng: number }
  | { status: "gagal" };
function useGeoLocation(): GeoState {
  const [geo, setGeo] = useState<GeoState>({ status: "mencari" });
  useEffect(() => {
    if (!("geolocation" in navigator)) {
      setGeo({ status: "gagal" });
      return;
    }
    const watchId = navigator.geolocation.watchPosition(
      (pos) => setGeo({ status: "gps", lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setGeo((g) => (g.status === "gps" ? g : { status: "gagal" })),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, []);
  return geo;
}

function zonaLabelDariOffset(offsetJam: number): string {
  if (offsetJam === 7) return "WIB";
  if (offsetJam === 8) return "WITA";
  if (offsetJam === 9) return "WIT";
  return `UTC${offsetJam >= 0 ? "+" : ""}${offsetJam}`;
}
function koordinatStr(lat: number, lng: number): string {
  const la = `${Math.abs(lat).toFixed(4).replace(".", ",")}° ${lat < 0 ? "LS" : "LU"}`;
  const lo = `${Math.abs(lng).toFixed(4).replace(".", ",")}° ${lng < 0 ? "BB" : "BT"}`;
  return `${la}, ${lo}`;
}

function JadwalSalatSection() {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const geo = useGeoLocation();
  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  // Koordinat & zona: GPS pengguna bila tersedia; selain itu
  // Tanjungsari Timur, Cikaum, Subang (WIB).
  const pakaiGps = geo.status === "gps";
  const lat = geo.status === "gps" ? geo.lat : -6.42;
  const lng = geo.status === "gps" ? geo.lng : 107.76611;
  const offsetJam = pakaiGps ? -new Date(nowMs).getTimezoneOffset() / 60 : 7;
  const zonaLabel = zonaLabelDariOffset(offsetJam);
  const lokasiLabel = pakaiGps
    ? `Lokasi GPS pengguna (${koordinatStr(lat, lng)})`
    : SALAT_LOKASI;
  // Jam dinding zona setempat dari waktu perangkat mana pun.
  const lokal = new Date(nowMs + offsetJam * 3600000);
  const y = lokal.getUTCFullYear();
  const m = lokal.getUTCMonth() + 1;
  const d = lokal.getUTCDate();
  const detikHari =
    lokal.getUTCHours() * 3600 + lokal.getUTCMinutes() * 60 + lokal.getUTCSeconds();
  const jadwal = jadwalSalat(y, m, d, lat, lng, offsetJam);
  const info = fullInfo(y, m, d);
  const istiwa = waktuIstiwa(nowMs, lng, offsetJam);
  let berikut = jadwal.find((w) => w.salat && w.menit * 60 > detikHari);
  let berikutBesok = false;
  let sisaDetik = 0;
  if (berikut) {
    sisaDetik = berikut.menit * 60 - detikHari;
  } else {
    const besok = new Date(Date.UTC(y, m - 1, d + 1));
    berikut = jadwalSalat(
      besok.getUTCFullYear(),
      besok.getUTCMonth() + 1,
      besok.getUTCDate(),
      lat,
      lng,
      offsetJam,
    ).find((w) => w.nama === "Subuh");
    berikutBesok = true;
    sisaDetik = 86400 + (berikut?.menit ?? 0) * 60 - detikHari;
  }
  const sisaJam = Math.floor(sisaDetik / 3600);
  const sisaMenit = Math.floor((sisaDetik % 3600) / 60);
  const sisaDtk = sisaDetik % 60;
  const hitungMundur = `${sisaJam}:${pad(sisaMenit)}:${pad(sisaDtk)}`;
  const jamSekarang = `${pad(lokal.getUTCHours())}.${pad(lokal.getUTCMinutes())}.${pad(lokal.getUTCSeconds())}`;
  return (
    <section id="jadwal-salat">
      <SecHead tag="Jadwal salat" tagClass="tag-teal" title="Jadwal Salat Hari Ini">
        Waktu salat mengikuti lokasi GPS pengguna, dihitung dengan kriteria Kemenag — Subuh 20°, Isya 18°, Ashar mazhab Syafi&apos;i — lengkap dengan Syuruq (matahari terbit, akhir waktu Subuh), hitung mundur ke waktu salat berikutnya, dan waktu istiwa&apos; setempat.
      </SecHead>
      <div className="card">
        <p className="salat-lokasi">{lokasiLabel}</p>
        <p className="salat-tanggal">{info.masehiStr} · {info.weton} · {info.hijriStr}</p>
        {geo.status === "mencari" ? (
          <p className="salat-geo-note" role="status">Mencari lokasi GPS… sementara memakai {SALAT_LOKASI}. Izinkan akses lokasi agar jadwal mengikuti tempat Kang.</p>
        ) : geo.status === "gagal" ? (
          <p className="salat-geo-note" role="status">Lokasi GPS tidak tersedia atau izinnya ditolak, jadi jadwal dan waktu istiwa&apos; memakai {SALAT_LOKASI}. Aktifkan izin lokasi untuk menyesuaikan dengan tempat Kang.</p>
        ) : null}
        <div className="salat-berikut">
          <span className="salat-berikut-label">
            Berikutnya{berikutBesok ? " (besok)" : ""}: <b>{berikut?.nama}</b> {berikut?.jamStr} {zonaLabel}
          </span>
          <span className="salat-countdown" aria-label={`Hitung mundur ${hitungMundur} menuju ${berikut?.nama ?? ""}`}>
            −{hitungMundur}
          </span>
          <span className="salat-sekarang">Sekarang {jamSekarang} {zonaLabel}</span>
        </div>
        <div className="salat-grid">
          {jadwal.map((w) => {
            const lewat = w.menit * 60 <= detikHari;
            const aktif = !berikutBesok && berikut?.nama === w.nama;
            return (
              <div
                key={w.nama}
                className={`salat-cell${aktif ? " aktif" : ""}${lewat && !aktif ? " lewat" : ""}`}
              >
                <small>{w.nama}</small>
                <strong>{w.jamStr}</strong>
                <span>{zonaLabel}</span>
              </div>
            );
          })}
        </div>
        <div className="istiwa-mini" aria-label={`Waktu istiwa sekarang ${istiwa.istiwaStr}`}>
          <span>Waktu Istiwa&apos; <b>{istiwa.istiwaStr}</b></span>
          <span>Kulminasi hari ini <b>{istiwa.kulminasiZonaStr} {zonaLabel}</b></span>
          <span>Selisih dari jam {zonaLabel} <b>{istiwa.selisihStr}</b></span>
        </div>
        <p className="salat-note">
          Waktu istiwa&apos; adalah waktu matahari hakiki setempat (12.00 istiwa&apos; = matahari tepat kulminasi), dihitung dari bujur {String(lng.toFixed(5)).replace(".", ",")}° {lng < 0 ? "BB" : "BT"} dan equation of time hari ini. Jadwal salat memakai ihtiyath 2 menit (Syuruq dikurangi 2 menit) dan dibulatkan ke atas. Selisih 1–2 menit dengan jadwal masjid setempat itu wajar — untuk ibadah, ikuti azan masjid terdekat.
        </p>
      </div>
    </section>
  );
}

// Kalkulator konverter di bawah kalender bulanan: arahnya bisa diganti
// pengguna — masukkan tanggal Masehi, Hijriah, Jawa, atau Sunda, hasil
// keempatnya ditampilkan sekaligus.
type SumberKonversi = "masehi" | "hijriah" | "jawa" | "sunda";
function ConverterCard({ today }: { today: { y: number; m: number; d: number } }) {
  const infoHariIni = fullInfo(today.y, today.m, today.d);
  const sundaHariIni = gregToSunda(today.y, today.m, today.d);
  const [sumber, setSumber] = useState<SumberKonversi>("masehi");
  const [masehiKey, setMasehiKey] = useState(keyOf(today.y, today.m, today.d));
  const [hDay, setHDay] = useState(infoHariIni.hijri.day);
  const [hMonth, setHMonth] = useState(infoHariIni.hijri.month);
  const [hYear, setHYear] = useState(infoHariIni.hijri.year);
  const [jDay, setJDay] = useState(infoHariIni.jawa.day);
  const [jMonth, setJMonth] = useState(infoHariIni.jawa.month + 1);
  const [jYear, setJYear] = useState(infoHariIni.jawa.year);
  const [sDay, setSDay] = useState(sundaHariIni.day);
  const [sMonth, setSMonth] = useState(sundaHariIni.month);
  const [sYear, setSYear] = useState(sundaHariIni.year);

  const hMax = hijriMonthLen(hYear, hMonth);
  const jMax = jawaMonthLen(jYear, jMonth - 1);
  const sMax = sundaMonthLen(sYear, sMonth);
  const clamp = (v: number, max: number) => Math.min(Math.max(Math.floor(v) || 1, 1), max);

  let greg = { y: today.y, m: today.m, d: today.d };
  if (sumber === "masehi") greg = parseKey(masehiKey || keyOf(today.y, today.m, today.d));
  else if (sumber === "hijriah") greg = hijriToGreg(hYear, hMonth, clamp(hDay, hMax));
  else if (sumber === "jawa") greg = jawaToGreg(jYear, jMonth - 1, clamp(jDay, jMax));
  else greg = sundaToGreg(sYear, sMonth, clamp(sDay, sMax));

  const info = fullInfo(greg.y, greg.m, greg.d);
  const sunda = gregToSunda(greg.y, greg.m, greg.d);
  const mg = mangsaOf(info.m, info.d);

  const keHariIni = () => {
    setMasehiKey(keyOf(today.y, today.m, today.d));
    setHDay(infoHariIni.hijri.day); setHMonth(infoHariIni.hijri.month); setHYear(infoHariIni.hijri.year);
    setJDay(infoHariIni.jawa.day); setJMonth(infoHariIni.jawa.month + 1); setJYear(infoHariIni.jawa.year);
    setSDay(sundaHariIni.day); setSMonth(sundaHariIni.month); setSYear(sundaHariIni.year);
  };

  return (
    <div className="card converter-card">
      <h3 className="converter-title">Konverter Tanggal</h3>
      <p className="converter-sub">Pilih mau konversi dari kalender apa — Masehi, Hijriah, Jawa, atau Sunda — lalu isi tanggalnya. Hasil keempat kalender tampil sekaligus.</p>
      <div className="conv-controls">
        <div>
          <label htmlFor="convSumber">Konversi dari</label>
          <select id="convSumber" value={sumber} onChange={(e) => setSumber(e.target.value as SumberKonversi)}>
            <option value="masehi">Masehi</option>
            <option value="hijriah">Hijriah</option>
            <option value="jawa">Jawa</option>
            <option value="sunda">Sunda</option>
          </select>
        </div>
        {sumber === "masehi" ? (
          <div>
            <label htmlFor="convDate">Tanggal Masehi</label>
            <input type="date" id="convDate" min="1633-07-09" max="2100-12-31" value={masehiKey} onChange={(e) => setMasehiKey(e.target.value)} />
          </div>
        ) : null}
        {sumber === "hijriah" ? (
          <>
            <div>
              <label htmlFor="convHDay">Tanggal Hijriah</label>
              <input type="number" id="convHDay" min={1} max={hMax} value={hDay} onChange={(e) => setHDay(Number(e.target.value))} />
            </div>
            <div>
              <label htmlFor="convHMonth">Bulan Hijriah</label>
              <select id="convHMonth" value={hMonth} onChange={(e) => setHMonth(Number(e.target.value))}>
                {BULAN_HIJRIAH.map((n, i) => <option key={n} value={i + 1}>{i + 1}. {n}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="convHYear">Tahun Hijriah</label>
              <input type="number" id="convHYear" min={1300} max={1600} value={hYear} onChange={(e) => setHYear(Number(e.target.value))} />
            </div>
          </>
        ) : null}
        {sumber === "jawa" ? (
          <>
            <div>
              <label htmlFor="convJDay">Tanggal Jawa</label>
              <input type="number" id="convJDay" min={1} max={jMax} value={jDay} onChange={(e) => setJDay(Number(e.target.value))} />
            </div>
            <div>
              <label htmlFor="convJMonth">Bulan Jawa</label>
              <select id="convJMonth" value={jMonth} onChange={(e) => setJMonth(Number(e.target.value))}>
                {BULAN_JAWA.map((n, i) => <option key={n} value={i + 1}>{i + 1}. {n}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="convJYear">Tahun Jawa</label>
              <input type="number" id="convJYear" min={1555} max={2100} value={jYear} onChange={(e) => setJYear(Number(e.target.value))} />
            </div>
          </>
        ) : null}
        {sumber === "sunda" ? (
          <>
            <div>
              <label htmlFor="convSDay">Tanggal Sunda</label>
              <input type="number" id="convSDay" min={1} max={sMax} value={sDay} onChange={(e) => setSDay(Number(e.target.value))} />
            </div>
            <div>
              <label htmlFor="convSMonth">Bulan Sunda</label>
              <select id="convSMonth" value={sMonth} onChange={(e) => setSMonth(Number(e.target.value))}>
                {BULAN_SUNDA.map((n, i) => <option key={n} value={i + 1}>{i + 1}. {n}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="convSYear">Tahun Sunda (Saka)</label>
              <input type="number" id="convSYear" min={1800} max={2200} value={sYear} onChange={(e) => setSYear(Number(e.target.value))} />
            </div>
          </>
        ) : null}
        <button className="btn btn-ghost" type="button" onClick={keHariIni}>Hari Ini</button>
      </div>
      <div className="conv-result" aria-live="polite">
        <p className="weton-big">{info.weton}</p>
        <p style={{ margin: "4px 0 0", color: "var(--muted)" }}>{info.masehiStr} — neptu {info.neptu} (hari {info.neptuHari} + pasaran {info.neptuPasaran})</p>
        <div className="result-grid">
          <div className="cell"><small>Masehi</small><strong>{info.d} {BULAN_ID[info.m - 1]} {info.y}</strong><p>{info.hari}</p></div>
          <div className="cell"><small>Hijriah</small><strong>{info.hijriStr}</strong><p>Bulan ke-{info.hijri.month} · tahun {info.hijri.leap ? "kabisat (355 hari)" : "biasa (354 hari)"}</p></div>
          <div className="cell"><small>Jawa</small><strong>{info.jawa.day} {info.jawa.monthName} {info.jawa.year}</strong><p>Tahun {info.jawa.windu} · {info.jawa.leap ? "tahun panjang (355 hari)" : "tahun biasa (354 hari)"}</p></div>
          <div className="cell"><small>Sunda</small><strong>{sunda.day} {sunda.monthName} {sunda.year}</strong><p>Kala Surya Saka Sunda · tahun {sunda.leap ? "panjang (366 hari)" : "pendek (365 hari)"}</p></div>
          <div className="cell"><small>Weton &amp; Neptu</small><strong>{info.weton} · {info.neptu}</strong><p>Hari {info.hari} = {info.neptuHari} · Pasaran {info.pasaran} = {info.neptuPasaran}</p></div>
          <div className="cell"><small>Pranata Mangsa</small><strong>{mg.nama} · {mg.rentang}</strong><p>{mg.kegiatan}</p></div>
        </div>
      </div>
      <p className="converter-note">Hijriah memakai hisab tabular dengan koreksi mengikuti kalender resmi Indonesia (Kemenag) mulai 1448 H; Jawa memakai hisab urfi; Sunda memakai Kala Surya Saka Sunda (patokan 1 Kasa tahun 1 = 23 Desember 78 M, tahun panjang tiap 4 tahun kecuali kelipatan 128) — rujukan Sunda lain bisa berbeda 1 hari.</p>
    </div>
  );
}


async function findExisting(kind: CalcKind, inputKey: string): Promise<ArchiveEntry | null> {
  try {
    const { entry } = await api.findArchive({ kind, inputKey });
    return entry;
  } catch {
    return null;
  }
}

function parseStored<T>(json: string): T | null {
  try {
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}

function HanacarakaResultView({ r }: { r: HanaResult }) {
  const larik4 = HANA_LARIK[r.larik4Idx];
  if (!larik4) return null;
  return (
          <div className="conv-result" aria-live="polite">
            <span className="tag tag-amber">Hasil Hanacaraka</span>
            <p className="weton-big">{r.nama}</p>
            <p style={{ margin: "4px 0 0", color: "var(--muted)" }}>
              {r.parts.map((p) => p.a.l).join(" · ")} — neptu {r.parts.map((p) => p.a.n).join(" + ")} = {r.total}
            </p>
            <div className="hana-breakdown">
              {r.parts.map((p, i) => (
                <div className="hana-item" key={i}>
                  <span className="glyph">{p.a.g}</span>
                  <small>{p.t} · {p.a.l}</small>
                  <b>{p.a.n}</b>
                </div>
              ))}
            </div>
            <div className="prim-grid">
              <div className="cell"><small>Total Neptu Aksara</small><strong>{r.total}</strong><p>Jumlah neptu seluruh aksara pada nama</p></div>
              <div className="cell"><small>Jumlah Aksara</small><strong>{r.parts.length} aksara</strong><p>Dari {r.kataCount} kata pada nama</p></div>
              <div className="cell"><small>Larik Terbanyak</small><strong>{r.dominanIdx.map((i) => `Larik ${i + 1}`).join(" & ")}</strong><p>{r.dominanIdx.map((i) => HANA_LARIK[i]?.kalimat ?? "").join(" · ")} — {r.dominanCount} dari {r.parts.length} aksara</p></div>
            </div>
            <div className="prim-panels">
              <div className="prim-panel">
                <small>Rumus bagi 4 · Larik Hanacaraka</small>
                <strong>Larik {r.larik4Idx + 1} · {larik4.kalimat}</strong>
                <p>Total neptu {r.total} dibagi 4 {r.larik4Sisa === 0 ? "habis (sisa 0)" : `sisa ${r.larik4Sisa}`} → jatuh pada larik ini. {larik4.teks}</p>
              </div>
              <div className="prim-panel">
                <small>Rumus bagi 5 · Pancasuda</small>
                <strong>{r.gol5.nama}</strong>
                <p>Total neptu {r.total} dibagi 5 {r.gol5.sisaLabel} → {r.gol5.teks}</p>
              </div>
              {r.gabung ? (
                <div className="prim-panel wide">
                  <small>Gabungan nama + weton lahir</small>
                  <strong>Total gabungan {r.gabung.total} → {r.gabung.gol5.nama}</strong>
                  <p>Neptu aksara nama {r.total} + neptu weton lahir {r.gabung.neptuWeton} ({r.gabung.weton}, lahir {r.gabung.masehiStr}) = {r.gabung.total}. Dibagi 5 {r.gabung.gol5.sisaLabel} → {r.gabung.gol5.teks}</p>
                </div>
              ) : null}
            </div>
            <p style={{ fontSize: 13, color: "var(--muted)", margin: "14px 0 0", textAlign: "center" }}>Cara penguraian otomatis: nama Latin diurai per suku kata menjadi aksara Jawa — gabungan huruf seperti <b>ng, ny, dh, th</b> dihitung satu aksara (Nga, Nya, Dha, Tha), bunyi vokal yang berdiri sendiri di awal kata dihitung sebagai aksara <b>Ha</b> (pengemban bunyi dalam aksara Jawa), dan huruf yang tidak ada padanannya memakai aksara terdekat (f/v → Pa, q → Ka, z → Ja, sy → Sa, kh → Ka). Periksa rincian aksaranya pada kartu-kartu di atas; untuk nama dengan ejaan khusus, hasil uraian bisa berbeda dari cara tulis aksara Jawa yang sebenarnya.</p>
          </div>
  );
}

function PrimbonHanacarakaSection({ today }: { today: { y: number; m: number; d: number } }) {
  const [nama, setNama] = useState("");
  const [birth, setBirth] = useState("");
  const [error, setError] = useState("");
  const [primResult, setPrimResult] = useState<PrimbonResult | null>(null);
  const [hanaResult, setHanaResult] = useState<HanaResult | null>(null);
  const [busy, setBusy] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);

  const primSaveMut = useMutation({
    mutationFn: (args: Parameters<typeof api.saveCalculation>[0]) => api.saveCalculation(args),
  });
  const hanaSaveMut = useMutation({
    mutationFn: (args: Parameters<typeof api.saveCalculation>[0]) => api.saveCalculation(args),
  });

  async function resolvePrimbon(nameTrim: string, birthVal: string): Promise<PrimbonResult> {
    const key = primbonKey(nameTrim, birthVal);
    const existing = await findExisting("primbon", key);
    if (existing) {
      const stored = parseStored<PrimbonResult>(existing.resultJson);
      if (stored) return stored;
    }
    const r = computePrimbon(nameTrim, birthVal, today);
    primSaveMut.mutate({
      kind: "primbon",
      inputKey: key,
      inputLabel: `${nameTrim || "(tanpa nama)"} · lahir ${r.info.masehiStr}`,
      inputDetail: JSON.stringify({ nama: nameTrim, birth: birthVal }),
      resultTitle: `${r.info.weton} · Neptu ${r.info.neptu} · ${r.tibo.nama} · ${r.gol5.nama}`,
      resultText: primbonResultText(r),
      resultJson: JSON.stringify(r),
    });
    return r;
  }

  async function resolveHana(nameTrim: string, birthVal: string): Promise<HanaResult | null> {
    const key = hanaKey(nameTrim, birthVal);
    const existing = await findExisting("hanacaraka", key);
    if (existing) {
      const stored = parseStored<HanaResult>(existing.resultJson);
      if (stored) return stored;
    }
    const r = computeHana(nameTrim, birthVal);
    if (!r) return null;
    hanaSaveMut.mutate({
      kind: "hanacaraka",
      inputKey: key,
      inputLabel: `Nama: ${nameTrim}${birthVal ? ` · lahir ${birthVal}` : ""}`,
      inputDetail: JSON.stringify({ nama: nameTrim, birth: birthVal }),
      resultTitle: `Neptu nama ${r.total} · Larik ${r.larik4Idx + 1} (${HANA_LARIK[r.larik4Idx]?.kalimat ?? ""}) · ${r.gol5.nama}`,
      resultText: hanaResultText(r),
      resultJson: JSON.stringify(r),
    });
    return r;
  }

  // Satu isian untuk dua hitungan: tanggal lahir menggerakkan primbon,
  // nama menggerakkan petung Hanacaraka. Isi keduanya untuk hasil lengkap
  // (termasuk gabungan neptu nama + weton); isi salah satu saja juga bisa.
  async function run(nameVal: string, birthVal: string) {
    setError("");
    const nameTrim = nameVal.trim();
    if (!nameTrim && !birthVal) {
      setError("Isi dulu nama dan/atau tanggal lahirnya, lalu tekan tombol Hitung.");
      return;
    }
    if (birthVal) {
      const bp = parseKey(birthVal);
      if (msOf(bp.y, bp.m, bp.d) > msOf(today.y, today.m, today.d)) {
        setError("Tanggal lahir tidak boleh di masa depan — periksa lagi tanggalnya.");
        return;
      }
    }
    setBusy(true);
    const [p, h] = await Promise.all([
      birthVal ? resolvePrimbon(nameTrim, birthVal) : Promise.resolve(null),
      nameTrim ? resolveHana(nameTrim, birthVal) : Promise.resolve(null),
    ]);
    setPrimResult(p);
    setHanaResult(h);
    setBusy(false);
    if (nameTrim && !h) {
      setError("Nama itu belum bisa diurai menjadi aksara Jawa — coba ejaan lain, misalnya tanpa angka atau tanda baca.");
    }
    resultRef.current?.scrollIntoView({ block: "nearest" });
  }

  const r = primResult;
  return (
    <section id="primbon-hanacaraka">
      <SecHead tag="Primbon · Hanacaraka" tagClass="tag-amber" title="Hitung Primbon & Hanacaraka Sekaligus">
        Satu isian, dua hitungan. Dari <b>tanggal lahir</b> keluar bacaan primbonnya — weton, watak menurut hari dan pasaran beserta bidang pekerjaan yang serasi, unsur &amp; arah pasaran, wuku pawukon, bidang usaha menurut tibo neptu, golongan neptu pembagi lima, umur, dan kapan wetonnya berulang lagi. Dari <b>nama</b> keluar petung Hanacaraka: nama diurai menjadi aksara Jawa dari urutan 20 aksara <i>Hana caraka · Data sawala · Padha jayanya · Maga bathanga</i>, neptunya dijumlahkan, lalu dibaca dengan <b>rumus bagi 4</b> (larik Hanacaraka) dan <b>rumus bagi 5</b> (golongan Pancasuda). Bila nama dan tanggal lahir sama-sama diisi, dihitung pula gabungan neptu nama + neptu weton lahirnya.
      </SecHead>
      <div className="card">
        <div className="conv-controls">
          <div>
            <label htmlFor="primName">Nama (untuk Hanacaraka)</label>
            <input type="text" id="primName" placeholder="cth: Nama orangnya" autoComplete="off" value={nama} onChange={(e) => setNama(e.target.value)} />
            <label htmlFor="primBirth">Tanggal lahir (untuk Primbon)</label>
            <input type="date" id="primBirth" min="1633-07-09" max={keyOf(today.y, today.m, today.d)} value={birth} onChange={(e) => { setBirth(e.target.value); if (e.target.value) void run(nama, e.target.value); }} />
          </div>
          <button className="btn" type="button" disabled={busy} onClick={() => void run(nama, birth)}>
            {busy ? "Menghitung…" : "Hitung Primbon & Hanacaraka"}
          </button>
        </div>
        <p style={{ fontSize: 13.5, color: "var(--muted)", margin: "12px 0 0", textAlign: "center" }}>Isi keduanya untuk hasil lengkap — atau salah satu saja: nama saja untuk Hanacaraka, tanggal lahir saja untuk Primbon.</p>
        <div className="quick-row" aria-label="Contoh isian">
          <button type="button" onClick={() => { setBirth("1945-08-17"); void run(nama, "1945-08-17"); }}>Contoh: 17 Agu 1945</button>
          <button type="button" onClick={() => { setNama("Aji Saka"); void run("Aji Saka", birth); }}>Contoh: Aji Saka</button>
          <button type="button" onClick={() => { setNama("Kartini"); void run("Kartini", birth); }}>Contoh: Kartini</button>
        </div>
        {error ? <p className="prim-error" role="alert">{error}</p> : null}
        <div ref={resultRef} />
        {r ? (
          <div className="conv-result" aria-live="polite">
            <span className="tag tag-amber">Hasil Primbon</span>
            <p className="weton-big">{r.nama ? `${r.nama} · ` : ""}{r.info.weton}</p>
            <p style={{ margin: "4px 0 0", color: "var(--muted)" }}>Lahir {r.info.masehiStr} — tanggal Jawa {r.info.jawaStr}{r.info.hijriStr ? ` · Hijriah ${r.info.hijriStr}` : ""}</p>
            <div className="prim-grid">
              <div className="cell"><small>Neptu Total</small><strong>{r.info.neptu}</strong><p>Hari {r.info.hari} = {r.info.neptuHari} · Pasaran {r.info.pasaran} = {r.info.neptuPasaran}</p></div>
              <div className="cell"><small>Tanggal Jawa Lahir</small><strong>{r.info.jawa.day} {r.info.jawa.monthName} {r.info.jawa.year}</strong><p>Bulan ke-{r.info.jawa.month + 1} dalam kalender Jawa</p></div>
              <div className="cell"><small>Tahun Jawa &amp; Windu</small><strong>{r.info.jawa.year} · {r.info.jawa.windu}</strong><p>Tahun ke-{r.info.jawa.winduIdx + 1} dalam windu · {r.info.jawa.leap ? "tahun panjang (355 hari)" : "tahun biasa (354 hari)"}</p></div>
              <div className="cell"><small>Wuku (Pawukon)</small><strong>{r.wuku.nama}</strong><p>Wuku ke-{r.wuku.ke} dari 30 · hari ke-{r.wuku.hariKe} dalam pekan wuku</p></div>
              <div className="cell"><small>Pranata Mangsa Lahir</small><strong>{r.mangsa.nama} · {r.mangsa.rentang}</strong><p>{r.mangsa.kegiatan}</p></div>
              <div className="cell"><small>Umur Sekarang</small><strong>{r.umur}</strong><p>Sudah menjalani {fmtNum(r.totalHari)} hari sampai hari ini</p></div>
              <div className="cell wide"><small>Perulangan Weton</small><strong>Sudah {fmtNum(r.siklus)} kali berulang</strong><p>Weton yang sama berulang setiap 35 hari</p></div>
              <div className="cell wide"><small>Weton Berikutnya</small><strong>{r.wetonNext}</strong><p>{r.wetonNextInfo}</p></div>
            </div>
            <div className="prim-panels">
              <div className="prim-panel"><small>Watak menurut hari lahir</small><strong>Lahir hari {r.info.hari}</strong><p>{r.watakHari}</p><p className="sub">{r.cocokHari}</p></div>
              <div className="prim-panel"><small>Watak menurut pasaran</small><strong>Pasaran {r.info.pasaran}</strong><p>{r.watakPasaran}</p><p className="sub">{r.unsurLine}</p><p className="sub">{r.cocokPasaran}</p></div>
              <div className="prim-panel wide">
                <small>Bidang usaha · tibo neptu (pembagi 3)</small>
                <strong>{r.tibo.nama}</strong>
                <p>Neptu {r.info.neptu} dibagi 3 {r.tibo.sisaLabel} → {r.tibo.nama}. {r.tibo.teks}</p>
                <span className="usaha-label">Jenis usaha yang dianggap cocok</span>
                <div className="chips left">{r.tibo.usaha.map((u) => <span className="chip" key={u}>{u}</span>)}</div>
                <span className="usaha-label">Tafsir modernnya</span>
                <div className="chips left">{r.tibo.modern.map((u) => <span className="chip" key={u}>{u}</span>)}</div>
              </div>
              <div className="prim-panel wide"><small>Golongan neptu · pembagi 5</small><strong>{r.gol5.nama}</strong><p>Neptu {r.info.neptu} dibagi 5 {r.gol5.sisaLabel} → {r.gol5.teks}</p></div>
            </div>
          </div>
        ) : null}
        {r && hanaResult ? <hr style={{ border: "none", borderTop: "1px solid var(--line)", margin: "24px 0 4px" }} /> : null}
        {hanaResult ? <HanacarakaResultView r={hanaResult} /> : null}
      </div>

      <JodohCard today={today} />
      <div className="note"><b>Catatan:</b> Bacaan primbon dan petung Hanacaraka di halaman ini adalah warisan tradisi Jawa — disampaikan apa adanya sebagai pengetahuan budaya, bukan kepastian tentang nasib seseorang. Versi hitungan, nilai neptu aksara, dan cara membacanya bisa berbeda antar kitab primbon; yang dipakai di sini adalah versi yang paling umum beredar (tibo pembagi 3, golongan pembagi 5, jodoh pembagi 8, serta neptu aksara petung nama yang umum).</div>
    </section>
  );
}


function JodohCard({ today }: { today: { y: number; m: number; d: number } }) {
  const [nama1, setNama1] = useState("");
  const [nama2, setNama2] = useState("");
  const [birth1, setBirth1] = useState("");
  const [birth2, setBirth2] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<JodohResult | null>(null);
  const [busy, setBusy] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);
  const todayKey = keyOf(today.y, today.m, today.d);
  const todayMs = msOf(today.y, today.m, today.d);

  const saveMut = useMutation({
    mutationFn: (args: Parameters<typeof api.saveCalculation>[0]) => api.saveCalculation(args),
  });

  async function run() {
    setError("");
    setResult(null);
    if (!birth1 || !birth2) {
      setError("Isi dulu kedua tanggal lahirnya, lalu tekan tombol Hitung Kecocokan.");
      return;
    }
    const p1 = parseKey(birth1);
    const p2 = parseKey(birth2);
    if (msOf(p1.y, p1.m, p1.d) > todayMs || msOf(p2.y, p2.m, p2.d) > todayMs) {
      setError("Tanggal lahir tidak boleh di masa depan — periksa lagi tanggalnya.");
      return;
    }
    const n1 = nama1.trim();
    const n2 = nama2.trim();
    setBusy(true);
    const key = jodohKey(n1, birth1, n2, birth2);
    const existing = await findExisting("jodoh", key);
    if (existing) {
      const stored = parseStored<JodohResult>(existing.resultJson);
      if (stored) {
        setResult(stored);
        setBusy(false);
        resultRef.current?.scrollIntoView({ block: "nearest" });
        return;
      }
    }
    const r = computeJodoh(n1, birth1, n2, birth2);
    setResult(r);
    setBusy(false);
    resultRef.current?.scrollIntoView({ block: "nearest" });
    saveMut.mutate({
      kind: "jodoh",
      inputKey: key,
      inputLabel: `${n1 || "Orang pertama"} (${birth1}) & ${n2 || "Orang kedua"} (${birth2})`,
      inputDetail: JSON.stringify({ nama1: n1, birth1, nama2: n2, birth2 }),
      resultTitle: `${r.kategori} · neptu ${r.info1.neptu} + ${r.info2.neptu} = ${r.total}`,
      resultText: jodohResultText(r),
      resultJson: JSON.stringify(r),
    });
  }

  const r = result;
  return (
    <div className="card" style={{ marginTop: 18 }}>
      <h3 style={{ fontSize: 19, fontFamily: "'Lora',serif", textAlign: "center" }}>Kecocokan Jodoh dari Dua Weton</h3>
      <p style={{ fontSize: 14.5, color: "var(--muted)", margin: "6px auto 16px", maxWidth: "44em", textAlign: "center" }}>Cara primbon yang paling dikenal: neptu kedua weton dijumlahkan, lalu dibagi 8. Sisanya menentukan golongan kecocokannya, yang langsung tampil pada hasil hitungan.</p>
      <div className="conv-controls">
        <div>
          <label htmlFor="jodohName1">Nama orang pertama</label>
          <input type="text" id="jodohName1" placeholder="cth: Nama pertama" autoComplete="off" value={nama1} onChange={(e) => setNama1(e.target.value)} />
          <label htmlFor="jodohBirth1">Tanggal lahir pertama</label>
          <input type="date" id="jodohBirth1" min="1633-07-09" max={todayKey} value={birth1} onChange={(e) => setBirth1(e.target.value)} />
        </div>
        <div>
          <label htmlFor="jodohName2">Nama orang kedua</label>
          <input type="text" id="jodohName2" placeholder="cth: Nama kedua" autoComplete="off" value={nama2} onChange={(e) => setNama2(e.target.value)} />
          <label htmlFor="jodohBirth2">Tanggal lahir kedua</label>
          <input type="date" id="jodohBirth2" min="1633-07-09" max={todayKey} value={birth2} onChange={(e) => setBirth2(e.target.value)} />
        </div>
        <button className="btn" type="button" disabled={busy} onClick={() => void run()}>
          {busy ? "Menghitung…" : "Hitung Kecocokan"}
        </button>
      </div>
      {error ? <p className="prim-error" role="alert">{error}</p> : null}
      <div ref={resultRef} />
      {r ? (
        <div className="jodoh-result" aria-live="polite">
          <div className="versus">
            <div className="vcell"><small>{r.nama1 || "Orang pertama"}</small><strong>{r.info1.weton} · neptu {r.info1.neptu}</strong></div>
            <div className="vcell"><small>{r.nama2 || "Orang kedua"}</small><strong>{r.info2.weton} · neptu {r.info2.neptu}</strong></div>
          </div>
          <p className="weton-big" style={{ marginTop: 16 }}>{r.kategori}</p>
          <p style={{ margin: "4px 0 0", color: "var(--muted)" }}>Neptu {r.info1.neptu} + {r.info2.neptu} = {r.total} · dibagi 8 {r.sisa === 0 ? "habis (sisa 0)" : `sisa ${r.sisa}`}</p>
          <p style={{ margin: "8px auto 0", maxWidth: "42em" }}>{r.makna}</p>
        </div>
      ) : null}
    </div>
  );
}


// Singkatan nama bulan untuk sel kalender di layar sempit, agar kata
// tidak terpotong di tengah; nama lengkapnya tetap tampil di rincian
// tanggal terpilih dan di layar lebar.
const SINGKATAN_BULAN: Record<string, string> = {
  Bakdamulud: "Bakda.", Jumadilawal: "J.Awal", Jumadilakir: "J.Akir",
  Dulkangidah: "Dulka.", Rabiulawal: "R.Awal", Rabiulakhir: "R.Akh",
  Jumadilakhir: "J.Akh", Zulkaidah: "Zulka.", Zulhijah: "Zulhi.",
};
function singkatan(nama: string): string {
  return SINGKATAN_BULAN[nama] ?? nama;
}

// Kalender bulanan besar di tampilan awal.
function MonthCalendar({
  today,
  big,
}: {
  today: { y: number; m: number; d: number };
  big?: boolean;
}) {
  const [cal, setCal] = useState({ y: today.y, m: today.m });
  const [selected, setSelected] = useState(today);
  const { y, m } = cal;
  const firstMs = msOf(y, m, 1);
  const startDow = new Date(firstMs).getUTCDay();
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells: React.ReactNode[] = [];
  for (let b = 0; b < startDow; b++) {
    cells.push(<div className="cal-cell empty" key={`e${b}`} />);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const info = fullInfo(y, m, d);
    const hol = LIBUR_MAP[keyOf(y, m, d)];
    const isToday = y === today.y && m === today.m && d === today.d;
    const isSelected = selected.y === y && selected.m === m && selected.d === d;
    cells.push(
      <button
        type="button"
        key={d}
        aria-label={`${info.masehiStr}, ${info.weton}, Jawa ${info.jawa.day} ${info.jawa.monthName} ${info.jawa.year}, Hijriah ${info.hijriStr}${hol ? `, libur ${hol.nama}` : ""}${isToday ? ", hari ini" : ""}`}
        aria-pressed={isSelected}
        onClick={() => setSelected({ y, m, d })}
        className={`cal-cell${info.weekday === 0 ? " sunday" : ""}${hol ? " holiday" : ""}${isToday ? " today" : ""}${isSelected ? " selected" : ""}`}
        title={hol?.nama}
      >
        <span className="cal-top">
          <span className="hijri-arab" lang="ar" aria-hidden="true">{arabicNum(info.hijri.day)}</span>
          <span className="dnum">{d}</span>
        </span>
        <span className="pas">{info.pasaran}</span>
        <span className="jawa"><span className="nama-penuh">{info.jawa.day} {info.jawa.monthName}</span><span className="nama-singkat">{info.jawa.day} {singkatan(info.jawa.monthName)}</span></span>
        <span className="hijri"><span className="nama-penuh">{info.hijri.day} {info.hijri.monthName}</span><span className="nama-singkat">{info.hijri.day} {singkatan(info.hijri.monthName)}</span></span>
        {hol ? <span className="hol-dot">● Libur</span> : null}
        {isToday ? <span className="today-dot">Hari ini</span> : null}
      </button>,
    );
  }
  const firstHijri = fullInfo(y, m, 1).hijri;
  const lastHijri = fullInfo(y, m, daysInMonth).hijri;
  const hijriRange =
    firstHijri.month === lastHijri.month && firstHijri.year === lastHijri.year
      ? `${firstHijri.monthName} ${firstHijri.year} H`
      : firstHijri.year === lastHijri.year
        ? `${firstHijri.monthName} – ${lastHijri.monthName} ${lastHijri.year} H`
        : `${firstHijri.monthName} ${firstHijri.year} H – ${lastHijri.monthName} ${lastHijri.year} H`;
  const shift = (delta: number) => {
    setCal((c) => {
      let nm = c.m + delta;
      let ny = c.y;
      if (nm < 1) { nm = 12; ny--; }
      if (nm > 12) { nm = 1; ny++; }
      return { y: ny, m: nm };
    });
  };
  const selInfo = fullInfo(selected.y, selected.m, selected.d);
  const selHol = LIBUR_MAP[keyOf(selected.y, selected.m, selected.d)];
  const isCurrentMonth = y === today.y && m === today.m;
  return (
    <div className={big ? "cal-big" : undefined}>
      <div className="cal-controls">
        <button className="navbtn" type="button" aria-label="Bulan sebelumnya" onClick={() => shift(-1)}>‹</button>
        <span className="cal-title-wrap">
          <span className="cal-title">{BULAN_ID[m - 1]} {y}</span>
          <span className="cal-hijri-range">{hijriRange}</span>
        </span>
        <button className="navbtn" type="button" aria-label="Bulan berikutnya" onClick={() => shift(1)}>›</button>
        {!isCurrentMonth ? (
          <button className="btn btn-ghost cal-today-btn" type="button" onClick={() => { setCal({ y: today.y, m: today.m }); setSelected(today); }}>Ke Bulan Ini</button>
        ) : null}
      </div>
      <div className="cal-grid">
        {["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map((n, i) => (
          <div className={`cal-dow${i === 0 ? " sun" : ""}`} key={n}>{n}</div>
        ))}
      </div>
      <div className="cal-grid" style={{ marginTop: 6 }}>{cells}</div>
      <p className="cal-selected" aria-live="polite">
        <b>{selInfo.masehiStr}</b> · {selInfo.weton} · neptu {selInfo.neptu} · Jawa {selInfo.jawa.day} {selInfo.jawa.monthName} {selInfo.jawa.year} · Hijriah {selInfo.hijriStr}
        {selHol ? <> · <span className="cal-selected-hol">Libur: {selHol.nama}</span></> : null}
      </p>
      <div className="legend">
        <span><span className="sw" style={{ background: "var(--red-soft)", borderColor: "var(--red)" }} /> Hari libur nasional 2026</span>
        <span><span className="sw" style={{ background: "var(--surface)", outline: "2.5px solid var(--teal)", outlineOffset: -1 }} /> Hari ini</span>
        <span>Angka Arab di samping tanggal = hari Hijriah · hijau = pasaran · abu = tanggal Jawa · kuning = tanggal Hijriah</span>
      </div>
    </div>
  );
}

// Tampilan awal: kalender bulanan besar, konverter tanggal di bawahnya,
// lalu hari penting. Bagian lain tersembunyi sampai tombol Menu diklik.
function HomeSection({ today }: { today: { y: number; m: number; d: number } }) {
  const info = fullInfo(today.y, today.m, today.d);
  const sunda = gregToSunda(today.y, today.m, today.d);
  return (
    <section id="awal" className="home-section">
      <p className="home-today">
        {info.masehiStr} · {info.weton} · {info.hijriStr} · Jawa {info.jawa.day} {info.jawa.monthName} {info.jawa.year} · Sunda {sunda.day} {sunda.monthName} {sunda.year}
      </p>
      <div className="card home-cal-card">
        <MonthCalendar today={today} big />
      </div>
      <ConverterCard today={today} />
      <HariPentingSection embedded />
    </section>
  );
}

function SejarahIslamCard({ currentMonth }: { currentMonth: number }) {
  const [sel, setSel] = useState(currentMonth);
  const data = SEJARAH_ISLAM[sel - 1];
  if (!data) return null;
  return (
    <div className="card" style={{ marginTop: 18 }}>
      <h3 style={{ fontSize: 19, fontFamily: "'Lora',serif", textAlign: "center" }}>Sejarah &amp; Peristiwa Penting Islam per Bulan Hijriah</h3>
      <p style={{ fontSize: 14.5, color: "var(--muted)", margin: "6px auto 14px", maxWidth: "44em", textAlign: "center" }}>
        Setiap bulan Hijriah menyimpan peristiwa bersejarahnya sendiri — dari Hijrah, Perang Badar, dan Fathu Makkah sampai Haji Wada. Pilih bulannya untuk membaca peristiwa-peristiwa penting pada bulan itu. Bulan yang sedang berjalan ditandai <b>bulan ini</b>.
      </p>
      <div className="sejarah-months" role="group" aria-label="Pilih bulan Hijriah">
        {BULAN_HIJRIAH.map((nama, i) => (
          <button
            key={nama}
            type="button"
            aria-pressed={sel === i + 1}
            className={`sejarah-month-btn${sel === i + 1 ? " active" : ""}`}
            onClick={() => setSel(i + 1)}
          >
            {i + 1}. {nama}{currentMonth === i + 1 ? " · bulan ini" : ""}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <p className="sejarah-head">
          <strong>{sel}. {BULAN_HIJRIAH[sel - 1]}</strong>
          <span> · bulan Jawa: {BULAN_HIJRIAH_JAWA[sel - 1]}</span>
          {data.haram ? <span className="sejarah-badge">bulan haram</span> : null}
          {currentMonth === sel ? <span className="sejarah-badge">bulan ini</span> : null}
        </p>
        <p style={{ fontSize: 14.5, color: "var(--muted)", margin: "2px 0 6px", textAlign: "center" }}>{data.ringkas}</p>
        <ul className="event-list sejarah-list">
          {data.peristiwa.map((e) => (
            <li key={e.tanggal + e.judul}>
              <span className="event-date">{e.tanggal}{e.tahun ? <small className="sejarah-tahun">{e.tahun}</small> : null}</span>
              <span className="event-name">
                <b>{e.judul}</b>{e.rutin ? <span className="sejarah-badge">tiap tahun</span> : null}
                <small>{e.teks}</small>
              </span>
            </li>
          ))}
        </ul>
        <p style={{ fontSize: 13, color: "var(--muted)", margin: "10px 0 0", textAlign: "center" }}>
          Tanggal peristiwa masa awal Islam mengikuti riwayat yang masyhur; sebagian tanggal masih diperdebatkan para ulama dan sejarawan, dan ditandai apa adanya pada keterangannya.
        </p>
      </div>
    </div>
  );
}

// Menu gabungan Hijriah, Jawa & Sunda. Yang langsung terlihat hanya
// sejarah & peristiwa penting Islam per bulan Hijriah; isi lain
// (bulan Hijriah & hari besar, kalender Jawa, kalender Sunda) baru
// muncul setelah tombolnya pada daftar isi ditekan. Konversi tanggal
// ada di konverter bawah kalender bulanan.
type SubHijriah = "sejarah" | "bulan" | "jawa" | "sunda";
function HijriahSection({ today }: { today: { y: number; m: number; d: number } }) {
  const [sub, setSub] = useState<SubHijriah>("sejarah");
  const info = fullInfo(today.y, today.m, today.d);
  const hj = info.hijri;
  const upcoming = hariBesarBerikutnya(today, 8);
  const daftar: Array<{ id: SubHijriah; label: string; ket: string }> = [
    { id: "sejarah", label: "Sejarah & Peristiwa Penting Islam", ket: "Peristiwa penting pada tiap bulan Hijriah" },
    { id: "bulan", label: "Bulan Hijriah & Hari Besar Islam", ket: "12 bulan Hijriah, padanan Jawanya, dan hari besar berikutnya" },
    { id: "jawa", label: "Kalender Jawa", ket: "12 bulan Jawa, pasaran, dan siklus windu" },
    { id: "sunda", label: "Kalender Sunda", ket: "12 bulan Sunda dan 7 nama hari Sunda" },
  ];
  return (
    <section id="hijriah">
      <SecHead tag="Hijriah · Jawa · Sunda" tagClass="tag-amber" title="Hijriah, Jawa & Sunda">
        Sejarah dan peristiwa penting Islam per bulan Hijriah langsung tampil di bawah. Isi lainnya — bulan Hijriah &amp; hari besar Islam, kalender Jawa, dan kalender Sunda — pilih dari daftar ini untuk membukanya.
      </SecHead>
      <div className="sub-menu-list" role="group" aria-label="Daftar isi menu Hijriah, Jawa, dan Sunda">
        {daftar.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`sub-menu-btn${sub === item.id ? " active" : ""}`}
            aria-pressed={sub === item.id}
            onClick={() => { setSub(item.id); scrollKeIsi("hijriah-isi"); }}
          >
            <span className="sub-menu-label">{item.label}</span>
            <span className="sub-menu-ket">{item.ket}</span>
            <span className="sub-menu-chev" aria-hidden="true">{sub === item.id ? "▾" : "›"}</span>
          </button>
        ))}
      </div>

      <div id="hijriah-isi">
      {sub === "sejarah" ? <SejarahIslamCard currentMonth={hj.month} /> : null}

      {sub === "bulan" ? (
        <div className="merged-sub">
          <div className="card" style={{ textAlign: "center", marginBottom: 18, marginTop: 18 }}>
            <p style={{ fontSize: 12.5, fontWeight: 800, letterSpacing: ".12em", textTransform: "uppercase", color: "var(--amber)", margin: 0 }}>Tanggal Hijriah hari ini</p>
            <p className="weton-big" style={{ marginTop: 6 }}>{hj.day} {hj.monthName} {hj.year} H</p>
            <p style={{ margin: "4px 0 0", color: "var(--muted)" }}>{info.masehiStr} · {info.weton} · tahun {hj.year} H adalah tahun {hj.leap ? "kabisat (355 hari)" : "biasa (354 hari)"}</p>
          </div>
          <div className="two-col">
            <div className="card">
              <h3 style={{ fontSize: 18, marginBottom: 10, textAlign: "center" }}>12 Bulan Hijriah &amp; Padanan Jawanya</h3>
              <div className="info-list">
                {BULAN_HIJRIAH.map((nama, i) => (
                  <InfoItem
                    key={nama}
                    title={`${i + 1}. ${nama}`}
                    subtitle={`Nama Jawa: ${BULAN_HIJRIAH_JAWA[i] ?? ""}`}
                    badge={hj.month === i + 1 ? "bulan ini" : undefined}
                    active={hj.month === i + 1}
                  >
                    <p><b>Jumlah hari:</b> {hijriMonthLen(hj.year, i + 1)}{i === 11 ? " · 30 pada tahun kabisat" : ""}</p>
                  </InfoItem>
                ))}
              </div>
              <p style={{ fontSize: 13.5, color: "var(--muted)", margin: "10px 0 0", textAlign: "center" }}>Panjang bulan bergantian 30 dan 29 hari; hanya Zulhijah yang berubah — 30 hari pada tahun kabisat. Jumlah hari di atas mengikuti tahun berjalan {hj.year} H.</p>
            </div>
            <div className="card">
              <h3 style={{ fontSize: 18, marginBottom: 6, textAlign: "center" }}>Hari Besar Islam Berikutnya</h3>
              <p style={{ fontSize: 13, color: "var(--muted)", margin: "0 0 6px", textAlign: "center" }}>Dihitung dari tanggal Hijriahnya; tahun 1448 H disesuaikan dengan kalender resmi Indonesia</p>
              <ul className="event-list">
                {upcoming.map((e) => (
                  <li key={e.gregKey + e.nama}>
                    <span className="event-date">{e.gregStr.replace(/^[^,]+, /, "")}</span>
                    <span className="event-name">
                      {e.nama}
                      <small>{e.hijriStr} · {e.daysAway === 0 ? "hari ini" : e.daysAway === 1 ? "besok" : `${e.daysAway} hari lagi`} · {e.ket.split(" — ")[1] ?? e.ket}</small>
                    </span>
                  </li>
                ))}
              </ul>
              <p style={{ fontSize: 13, color: "var(--muted)", margin: "10px 0 0", textAlign: "center" }}>Tanggal Masehi di atas adalah hasil hisab — penetapan resminya mengikuti sidang isbat pemerintah dan dapat berbeda 1 hari, seperti pada daftar libur nasional.</p>
            </div>
          </div>
          <div className="note"><b>Catatan akurasi:</b> Tanggal Hijriah di ruang ini memakai perhitungan tabular (hisab aritmetika) — pola bulan 30/29 hari bergantian dengan tahun kabisat pada 11 tahun dalam siklus 30 tahun — dengan koreksi 1 hari mulai tahun 1448 H agar selaras dengan kalender resmi Indonesia (1 Muharam 1448 H = 16 Juni 2026). Tanggal resmi di Indonesia ditetapkan pemerintah melalui sidang isbat dan hisab tetap bisa berbeda 1 hari dari ketetapan itu; untuk hari libur, ikuti daftar libur nasional resmi.</div>
        </div>
      ) : null}

      {sub === "jawa" ? (
        <div className="merged-sub">
          <JawaSection />
        </div>
      ) : null}
      {sub === "sunda" ? (
        <div className="merged-sub">
          <SundaSection />
        </div>
      ) : null}
      </div>
    </section>
  );
}


function JawaSection() {
  const bulanJawaRows: Array<[string, string, string]> = [
    ["1. Sura", "—", "30"], ["2. Sapar", "—", "29"], ["3. Mulud", "Rabiulawal", "30"],
    ["4. Bakdamulud", "Rabiulakir", "29"], ["5. Jumadilawal", "—", "30"], ["6. Jumadilakir", "—", "29"],
    ["7. Rejeb", "—", "30"], ["8. Ruwah", "Sakban", "29"], ["9. Pasa", "Poso / Ramadan", "30"],
    ["10. Sawal", "—", "29"], ["11. Dulkangidah", "Sela / Apit", "30"], ["12. Besar", "Dzulhijah", "29 · 30 pada tahun panjang"],
  ];
  const winduChips: Array<[number, string, number]> = [
    [1, "Alip", 354], [2, "Ehe", 355], [3, "Jimawal", 354], [4, "Je", 354],
    [5, "Dal", 355], [6, "Be", 354], [7, "Wawu", 354], [8, "Jimakir", 355],
  ];
  return (
    <section id="jawa">
      <SecHead tag="Kalender Jawa" tagClass="tag-teal" title="Kalender Jawa — Bulan, Pasaran & Windu">
        Kalender Jawa adalah kalender bulan (lunar) yang ditetapkan Sultan Agung dari Mataram pada tahun 1633 Masehi, menggabungkan tradisi Saka dengan penanggalan Hijriah. Satu tahun berisi 354 hari (355 hari pada tahun panjang), terbagi dalam 12 bulan. Setiap hari Masehi juga berputar dalam siklus pasaran 5 hari yang berjalan bersamaan dengan pekan 7 hari — pertemuan keduanya disebut <b>weton</b>.
      </SecHead>
      <div className="two-col">
        <div className="card">
          <h3 style={{ fontSize: 18, marginBottom: 10, textAlign: "center" }}>12 Bulan Jawa</h3>
          <div className="info-list">
            {bulanJawaRows.map(([b, lain, hari]) => (
              <InfoItem key={b} title={b} subtitle={lain !== "—" ? `Nama lain: ${lain}` : undefined}>
                <p><b>Jumlah hari:</b> {hari}</p>
              </InfoItem>
            ))}
          </div>
          <p style={{ fontSize: 13.5, color: "var(--muted)", margin: "10px 0 0", textAlign: "center" }}>Panjang bulan bergantian 30 dan 29 hari. Hanya bulan Besar yang berubah: 30 hari pada tahun panjang.</p>
        </div>
        <div className="stack-col">
          <div className="card">
            <h3 style={{ fontSize: 18, marginBottom: 10 }}>Pasaran — Siklus 5 Hari</h3>
            <div className="chips">
              <span className="chip"><b>Legi</b> · neptu 5</span>
              <span className="chip"><b>Pahing</b> · neptu 9</span>
              <span className="chip"><b>Pon</b> · neptu 7</span>
              <span className="chip"><b>Wage</b> · neptu 4</span>
              <span className="chip"><b>Kliwon</b> · neptu 8</span>
            </div>
            <p style={{ fontSize: 14.5, margin: "12px 0 0", textAlign: "center" }}>Pasaran berputar tanpa henti setiap hari, mendampingi hari biasa: misalnya Jumat Legi, Sabtu Pahing, Minggu Pon, dan seterusnya. Jangkar perhitungannya: <b>17 Agustus 1945 adalah Jumat Legi</b> — pasaran hari lain dihitung dari selisih hari terhadap tanggal itu.</p>
          </div>
          <div className="card">
            <h3 style={{ fontSize: 18, marginBottom: 10 }}>Windu — Siklus 8 Tahun</h3>
            <p style={{ fontSize: 14.5, margin: "0 0 10px", textAlign: "center" }}>Delapan tahun Jawa membentuk satu <b>windu</b>. Tahun ke-2, ke-5, dan ke-8 dalam windu adalah tahun panjang (355 hari); sisanya tahun biasa (354 hari).</p>
            <div className="chips">
              {winduChips.map(([ke, nama, hari]) => (
                <span className="chip" key={nama}>{ke} · <b>{nama}</b> · {hari}</span>
              ))}
            </div>
            <p style={{ fontSize: 14.5, margin: "12px 0 0", textAlign: "center" }}>Penanggalan Jawa dimulai dari <b>1 Sura 1555 = 8 Juli 1633 Masehi</b>, yang juga jatuh pada Jumat Legi.</p>
          </div>
        </div>
      </div>
      <div className="note"><b>Catatan akurasi:</b> Tanggal Jawa di sini memakai perhitungan tabular (hisab urfi); kalender resmi cetak/pemerintah bisa berbeda 1–3 hari. Weton, pasaran, dan neptu bersifat siklus harian dan tidak terpengaruh perbedaan itu.</div>
    </section>
  );
}

function SundaSection() {
  const bulanSunda = ["Kasa", "Karo", "Katiga", "Kapat", "Kalima", "Kanem", "Kapitu", "Kawalu", "Kasanga", "Kadasa (Kasadasa)", "Desta (Destha)", "Sada (Hapit)"];
  const hariSunda: Array<[string, string]> = [
    ["Minggu", "Radite"], ["Senin", "Soma"], ["Selasa", "Anggara"], ["Rabu", "Buda"],
    ["Kamis", "Respati"], ["Jumat", "Sukra"], ["Sabtu", "Tumpek"],
  ];
  return (
    <section id="sunda">
      <SecHead tag="Kalender Sunda" tagClass="tag-amber" title="Kalender Sunda — Penanggalan Matahari">
        Kalender Sunda adalah kalender <b>matahari (solar)</b> warisan Sunda kuno yang dihidupkan kembali. Tahunnya mengikuti peredaran matahari — 365 hari, dan 366 hari pada tahun kabisat — sehingga tanggalnya tetap selaras dengan musim. Ini berbeda dari kalender Jawa yang merupakan kalender bulan (lunar) dan tanggalnya bergeser terhadap musim dari tahun ke tahun.
      </SecHead>
      <div className="two-col">
        <div className="card">
          <h3 style={{ fontSize: 18, marginBottom: 10, textAlign: "center" }}>12 Bulan Sunda</h3>
          <div className="chips">
            {bulanSunda.map((b, i) => <span className="chip" key={b}>{i + 1} · <b>{b}</b></span>)}
          </div>
          <p style={{ fontSize: 14.5, margin: "12px 0 0", textAlign: "center" }}>Nama bulan-bulannya berasal dari bilangan dan bahasa Sunda kuno: Kasa (kesatu), Karo (kedua), Katiga (ketiga), Kapat (keempat), Kalima (kelima), Kanem (keenam), Kapitu (ketujuh), Kawalu (kedelapan), Kasanga (kesembilan), Kadasa (kesepuluh), lalu Desta dan Sada.</p>
        </div>
        <div className="card">
          <h3 style={{ fontSize: 18, marginBottom: 12, textAlign: "center" }}>7 Nama Hari Sunda</h3>
          <div className="dayname-grid">
            {hariSunda.map(([indo, sunda]) => (
              <div className="cell" key={sunda}><small>{indo}</small><strong>{sunda}</strong></div>
            ))}
          </div>
          <p style={{ fontSize: 14.5, margin: "12px 0 0", textAlign: "center" }}>Nama-nama hari ini berasal dari tradisi Sunda kuno yang dipengaruhi penamaan Sanskerta — Radite dari Aditya (matahari), Soma (bulan), Anggara (Mars), Buda (Merkurius), Respati (Jupiter), Sukra (Venus), dan Tumpek untuk Sabtu.</p>
        </div>
      </div>
      <div className="note"><b>Catatan:</b> Konversi tanggal Sunda ada di konverter bawah kalender bulanan, memakai sistem Kala Surya Saka Sunda (patokan 1 Kasa tahun 1 = 23 Desember 78 Masehi); rujukan lain bisa berbeda 1 hari.</div>
    </section>
  );
}

function HariPentingSection({ embedded }: { embedded?: boolean }) {
  return (
    <section id="hari-penting" className={embedded ? "home-hari-penting" : undefined}>
      {embedded ? (
        <div className="sec-head">
          <span className="tag tag-red">Hari penting Indonesia</span>
          <h2>Libur Nasional &amp; Hari Peringatan 2026</h2>
          <p>Daftar libur nasional resmi tahun 2026 — tanggal-tanggal ini juga ditandai merah di kalender bulanan di atas — diikuti hari-hari peringatan nasional yang bukan hari libur.</p>
        </div>
      ) : (
        <SecHead tag="Hari penting Indonesia" tagClass="tag-red" title="Libur Nasional & Hari Peringatan 2026">
          Daftar libur nasional resmi tahun 2026 — tanggal-tanggal ini juga ditandai merah di kalender bulanan di atas — diikuti hari-hari peringatan nasional yang bukan hari libur.
        </SecHead>
      )}
      <div className="two-col">
        <div className="card">
          <h3 style={{ fontSize: 18, marginBottom: 6, textAlign: "center" }}>Libur Nasional 2026</h3>
          <p style={{ fontSize: 13, color: "var(--muted)", margin: "0 0 6px", textAlign: "center" }}>17 hari libur · tanda * mengikuti ketetapan pemerintah, dapat bergeser</p>
          <ul className="event-list red">
            {LIBUR.map(([key, nama, hijri]) => {
              const p = parseKey(key);
              const info = fullInfo(p.y, p.m, p.d);
              return (
                <li key={key + nama}>
                  <span className="event-date">{info.d} {(BULAN_ID[info.m - 1] ?? "").slice(0, 3)} 2026</span>
                  <span className="event-name">
                    {nama}{hijri ? " *" : ""}
                    <small>{info.hari} · {info.weton} · {info.jawaStr} · {info.hijriStr}</small>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="card">
          <h3 style={{ fontSize: 18, marginBottom: 6, textAlign: "center" }}>Hari Peringatan Nasional</h3>
          <p style={{ fontSize: 13, color: "var(--muted)", margin: "0 0 6px", textAlign: "center" }}>Bukan hari libur · tanggal berlaku setiap tahun</p>
          <ul className="event-list">
            {PERINGATAN.map(([mm, dd, nama]) => (
              <li key={nama}>
                <span className="event-date">{dd} {(BULAN_ID[mm - 1] ?? "").slice(0, 3)}</span>
                <span className="event-name">{nama}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}


const MANGSA_ROWS: Array<[number, string, string, string, string]> = [
  [1, "Kasa", "22 Jun – 1 Agu", "41 hari", "Kemarau"],
  [2, "Karo", "2 Agu – 24 Agu", "23 hari", "Kemarau"],
  [3, "Katiga", "25 Agu – 17 Sep", "24 hari", "Kemarau → peralihan"],
  [4, "Kapat", "18 Sep – 12 Okt", "25 hari", "Awal hujan"],
  [5, "Kalima", "13 Okt – 8 Nov", "27 hari", "Hujan"],
  [6, "Kanem", "9 Nov – 21 Des", "43 hari", "Hujan lebat"],
  [7, "Kapitu", "22 Des – 2 Feb", "43 hari", "Puncak hujan"],
  [8, "Kawalu", "3 Feb – 28/29 Feb", "26/27 hari", "Akhir hujan"],
  [9, "Kasanga", "1 Mar – 25 Mar", "25 hari", "Peralihan"],
  [10, "Kadasa", "26 Mar – 18 Apr", "24 hari", "Peralihan"],
  [11, "Desta", "19 Apr – 11 Mei", "23 hari", "Awal kemarau"],
  [12, "Sada", "12 Mei – 21 Jun", "41 hari", "Kemarau"],
];

function TanamanSection({ today }: { today: { y: number; m: number; d: number } }) {
  const [month, setMonth] = useState(today.m);
  const [cat, setCat] = useState("");
  // Isi menu Tanaman berupa daftar pilihan: pengguna memilih mau
  // melihat apa, tidak semuanya tampil langsung.
  const [pilihan, setPilihan] = useState<string | null>(null);
  const daftarTanaman: Array<{ id: string; label: string; ket: string }> = [
    { id: "mangsa-ini", label: "Mangsa Saat Ini", ket: "Musim pranata mangsa yang sedang berjalan" },
    { id: "pilih-tanaman", label: "Pilih Tanaman Sesuai Bulan Tanam", ket: "Saring tanaman menurut bulan dan kelompoknya" },
    { id: "rincian", label: "Rincian Tanaman & Musim Tanamnya", ket: "Seluruh tanaman dirinci satu per satu" },
    { id: "12-mangsa", label: "12 Mangsa dalam Setahun", ket: "Rentang tanggal dan musim tiap mangsa" },
    { id: "panduan", label: "Panduan Kegiatan per Mangsa", ket: "Pola kegiatan sawah dari mangsa ke mangsa" },
    { id: "bagan", label: "Bagan Pola Tanam Setahun", ket: "Tiga musim tanam Januari sampai Desember" },
  ];
  const nowMangsa = mangsaOf(today.m, today.d);
  const mg = mangsaOf(month, 15);
  const cocok = TANAMAN.filter((t) => t.b.includes(month) && (!cat || t.k === cat));
  return (
    <section id="tanam-padi">
      <SecHead tag="Panduan tanaman · Pranata mangsa" tagClass="tag-green" title="Tanaman yang Cocok per Musim — Pranata Mangsa">
        Mau tanam apa musim ini? <b>Pranata mangsa</b> adalah kalender pertanian tradisional Jawa yang membagi satu tahun matahari menjadi 12 mangsa (musim) — selalu dimulai <b>22 Juni</b>, bertepatan dengan titik balik matahari, dan seluruhnya berjumlah 365 hari. Kalender inilah pedoman turun-temurun petani Jawa untuk membaca datang-perginya hujan. Pakai pemilih tanaman di bawah untuk melihat tanaman apa saja — padi, palawija, sayuran, sampai buah semusim — yang cocok mulai ditanam pada bulan ini atau bulan-bulan berikutnya.
      </SecHead>

      <div className="sub-menu-list" role="group" aria-label="Daftar isi menu Tanaman">
        {daftarTanaman.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`sub-menu-btn${pilihan === item.id ? " active" : ""}`}
            aria-pressed={pilihan === item.id}
            onClick={() => { const next = pilihan === item.id ? null : item.id; setPilihan(next); if (next) scrollKeIsi("tanaman-isi"); }}
          >
            <span className="sub-menu-label">{item.label}</span>
            <span className="sub-menu-ket">{item.ket}</span>
            <span className="sub-menu-chev" aria-hidden="true">{pilihan === item.id ? "▾" : "›"}</span>
          </button>
        ))}
      </div>
      {pilihan === null ? (
        <p className="sub-menu-hint">Tekan salah satu daftar di atas untuk melihat isinya.</p>
      ) : null}
      <div id="tanaman-isi">

      {pilihan === "mangsa-ini" ? (
        <>
      <div className="card" style={{ marginBottom: 18, borderColor: "var(--teal)" }}>
        <h3 style={{ fontSize: 18, textAlign: "center" }}>Mangsa Saat Ini</h3>
        <p style={{ fontSize: 16, margin: "8px 0 0", textAlign: "center" }}>Sekarang mangsa {nowMangsa.nama} — mangsa ke-{nowMangsa.ke} dari 12 ({nowMangsa.rentang}).</p>
        <p style={{ fontSize: 14, color: "var(--muted)", margin: "4px 0 0", textAlign: "center" }}>{nowMangsa.kegiatan}.</p>
      </div>

        </>
      ) : null}

      {pilihan === "pilih-tanaman" ? (
        <>
      <div className="card" style={{ marginBottom: 18 }}>
        <h3 style={{ fontSize: 18, marginBottom: 6, textAlign: "center" }}>Pilih Tanaman Sesuai Bulan Tanam</h3>
        <p style={{ fontSize: 14, color: "var(--muted)", margin: "0 0 12px", textAlign: "center" }}>Pilih bulan rencana tanam dan kelompok tanamannya — daftar di bawah menyaring tanaman yang cocok <b>mulai ditanam</b> pada bulan itu, lengkap dengan umur panen, kebutuhan air, dan lahan yang sesuai. Untuk merencanakan musim berikutnya, tinggal ganti bulannya ke bulan yang akan datang. Acuan polanya adalah pertanian dataran rendah–menengah di Jawa.</p>
        <div className="cal-controls" style={{ marginBottom: 4 }}>
          <select aria-label="Pilih bulan tanam" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {BULAN_ID.map((n, i) => <option key={n} value={i + 1}>{n}</option>)}
          </select>
          <select aria-label="Pilih kelompok tanaman" value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="">Semua kelompok</option>
            <option value="Padi & Serealia">Padi &amp; Serealia</option>
            <option value="Palawija">Palawija</option>
            <option value="Sayuran">Sayuran</option>
            <option value="Buah Semusim">Buah Semusim</option>
          </select>
          <button className="btn btn-ghost" type="button" onClick={() => setMonth(today.m)}>Bulan Ini</button>
        </div>
        <p style={{ textAlign: "center", fontWeight: 800, fontSize: 16, margin: "10px 0 0" }}>{BULAN_ID[month - 1]} · Mangsa {mg.nama} — {cocok.length} tanaman cocok mulai ditanam</p>
        <p style={{ textAlign: "center", color: "var(--muted)", fontSize: 14, margin: "2px 0 0" }}>{MUSIM_BULAN[month]} · Mangsa {mg.nama} ({mg.rentang})</p>
        <div className="crop-grid">
          {cocok.map((t) => (
            <div className="crop-card" key={t.n}>
              <span className="crop-kat">{t.k}</span>
              <h4>{t.n}</h4>
              <dl>
                <dt>Waktu tanam</dt><dd>{t.w}</dd>
                <dt>Umur panen</dt><dd>{t.u}</dd>
                <dt>Kebutuhan air</dt><dd>{t.a}</dd>
                <dt>Lahan cocok</dt><dd>{t.l}</dd>
              </dl>
              <p className="crop-note">{t.c}</p>
            </div>
          ))}
        </div>
        {cocok.length === 0 ? (
          <p style={{ textAlign: "center", color: "var(--muted)", fontSize: 14.5, margin: "14px 0 0" }}>Tidak ada tanaman pada kelompok ini yang ideal mulai ditanam di bulan tersebut — coba bulan lain, atau lihat rincian tanaman di bawah untuk jendela tanam terdekatnya.</p>
        ) : null}
      </div>

        </>
      ) : null}

      {pilihan === "rincian" ? (
        <>
      <div className="card" style={{ marginBottom: 18 }}>
        <h3 style={{ fontSize: 18, marginBottom: 6, textAlign: "center" }}>Rincian Tanaman &amp; Musim Tanamnya</h3>
        <p style={{ fontSize: 14, color: "var(--muted)", margin: "0 0 10px", textAlign: "center" }}>Seluruh tanaman dalam pemilih di atas, dirinci satu per satu. Yang tersorot adalah tanaman yang cocok mulai ditanam pada bulan yang sedang dipilih.</p>
        <div className="info-list cols">
          {TANAMAN.map((t) => (
            <InfoItem
              key={t.n}
              title={t.n}
              subtitle={t.k}
              badge={t.b.includes(month) ? "cocok ditanam" : undefined}
              active={t.b.includes(month)}
            >
              <p><b>Waktu tanam terbaik:</b> {t.w}</p>
              <p><b>Umur panen:</b> {t.u}</p>
              <p><b>Kebutuhan air:</b> {t.a}</p>
              <p><b>Lahan cocok:</b> {t.l}</p>
            </InfoItem>
          ))}
        </div>
        <p style={{ fontSize: 13.5, color: "var(--muted)", margin: "10px 0 0", textAlign: "center" }}>“Sepanjang tahun” berarti tanaman bisa ditanam kapan pun selama air tersedia — hasil terbaik tetap mengikuti musim yang tertera pada catatan kartunya di pemilih tanaman.</p>
      </div>

        </>
      ) : null}

      {pilihan === "12-mangsa" ? (
        <>
      <div className="card" style={{ marginBottom: 18 }}>
        <h3 style={{ fontSize: 18, marginBottom: 6, textAlign: "center" }}>12 Mangsa dalam Setahun</h3>
        <p style={{ fontSize: 14, color: "var(--muted)", margin: "0 0 10px", textAlign: "center" }}>Perhatikan: nama-nama mangsa ini — Kasa, Karo, Katiga, sampai Sada — <b>sama persis dengan nama bulan kalender Sunda</b> di <a href="#hijriah">menu Hijriah, Jawa &amp; Sunda</a>. Keduanya memang berasal dari akar penanggalan kuno yang sama di tanah Jawa-Sunda; yang membedakan adalah penggunaannya: di Sunda menjadi nama bulan kalender matahari, di Jawa menjadi nama musim pertanian.</p>
        <div className="info-list cols">
          {MANGSA_ROWS.map(([ke, nama, rentang, lama, musim]) => (
            <InfoItem
              key={nama}
              title={`${ke}. ${nama}`}
              subtitle={`Tanggal Masehi: ${rentang}`}
              badge={nowMangsa.nama === nama ? "saat ini" : undefined}
              active={nowMangsa.nama === nama}
            >
              <p><b>Lama:</b> {lama}</p>
              <p><b>Musim:</b> {musim}</p>
            </InfoItem>
          ))}
        </div>
      </div>

        </>
      ) : null}

      {pilihan === "panduan" ? (
        <>
      <div className="card" style={{ marginBottom: 18 }}>
        <h3 style={{ fontSize: 18, marginBottom: 4, textAlign: "center" }}>Panduan Kegiatan per Mangsa</h3>
        <p style={{ fontSize: 14, color: "var(--muted)", margin: "0 0 6px", textAlign: "center" }}>Pola tradisional Jawa untuk sawah tadah hujan dan sawah irigasi — padi pada musim hujan, palawija &amp; sayuran mengisi musim kering dan sela antar musim tanam.</p>
        <ul className="activity-list">
          <li><div className="a-head"><span>Kasa – Karo</span> · Kemarau</div><p>Panen raya musim gadu selesai. Manfaatkan musim kering untuk membakar/mengolah jerami dan <b>olah tanah kering</b>, menanam <b>palawija</b> (kedelai, kacang, jagung) di lahan kering, serta <b>memperbaiki pematang dan saluran air</b> sebelum hujan datang.</p></li>
          <li><div className="a-head"><span>Katiga</span> · Akhir kemarau</div><p>Akhir masa palawija. Mulai <b>siapkan lahan</b> sawah; hujan pertama kadang sudah turun di akhir mangsa ini.</p></li>
          <li><div className="a-head"><span>Kapat</span> · Hujan mulai datang</div><p>Mulai <b>olah tanah sawah (bajak)</b> dan siapkan <b>persemaian</b> untuk musim rendeng.</p></li>
          <li><div className="a-head"><span>Kalima</span> · Semai rendeng</div><p><b>Semai benih padi musim rendeng</b>, lanjutkan olah tanah sampai lahan siap tanam.</p></li>
          <li><div className="a-head"><span>Kanem</span> · Tanam padi utama</div><p><b>TANAM PADI UTAMA (rendeng)</b> — pindah tanam bibit umur ±3 minggu ke sawah. Hujan lebat, air melimpah.</p></li>
          <li><div className="a-head"><span>Kapitu</span> · Puncak hujan</div><p>Padi rendeng tumbuh: lakukan <b>penyiangan dan pemupukan susulan</b>. Puncak hujan — <b>waspada banjir dan wereng</b>.</p></li>
          <li><div className="a-head"><span>Kawalu</span> · Menjelang panen</div><p>Padi rendeng mulai <b>berbunga dan menguning</b>; di akhir mangsa, panen awal sudah mulai di sebagian tempat.</p></li>
          <li><div className="a-head"><span>Kasanga</span> · Panen raya</div><p><b>PANEN RAYA rendeng.</b></p></li>
          <li><div className="a-head"><span>Kadasa</span> · Sesudah panen</div><p>Panen selesai. Sawah yang beririgasi baik langsung <b>olah tanah dan semai untuk musim gadu</b>.</p></li>
          <li><div className="a-head"><span>Desta</span> · Tanam gadu</div><p><b>TANAM PADI GADU</b> — khusus sawah irigasi. Air mulai berkurang, jadi <b>atur giliran air</b> dengan cermat.</p></li>
          <li><div className="a-head"><span>Sada</span> · Kemarau datang</div><p>Padi gadu tumbuh: penyiangan dan pemupukan. Kemarau datang — sawah tadah hujan beralih kembali ke <b>palawija</b>.</p></li>
        </ul>
      </div>

        </>
      ) : null}

      {pilihan === "bagan" ? (
        <>
      <div className="card timeline" style={{ marginBottom: 6 }}>
        <h3 style={{ fontSize: 18, marginBottom: 4, textAlign: "center" }}>Bagan Pola Tanam Setahun (Jan – Des)</h3>
        <p style={{ fontSize: 14, color: "var(--muted)", margin: "0 0 14px", textAlign: "center" }}>Tiga musim tanam yang umum di Indonesia. Hijau tua = tanam, hijau muda = tumbuh &amp; rawat, kuning = panen, cokelat = tanam palawija.</p>
        <div className="tl-head" aria-hidden="true"><div />{["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"].map((n) => <div key={n}>{n}</div>)}</div>
        {[
          { label: <>MT Rendeng<br />(musim hujan)</>, cells: ["tumbuh", "panen", "panen", "panen", "", "", "", "", "", "tanam", "tanam", "tanam"] },
          { label: <>MT Gadu<br />(irigasi)</>, cells: ["", "", "", "tanam", "tanam", "tumbuh", "panen", "panen", "", "", "", ""] },
          { label: <>MT Kemarau<br />(palawija)</>, cells: ["", "", "", "", "", "", "palawija", "palawija", "tumbuh", "panen", "panen", ""] },
        ].map((row) => (
          <div className="tl-row" key={row.cells.join(",") + row.label}>
            <div className="tl-label">{row.label}</div>
            {row.cells.map((c, i) => <div className={`tl-cell${c ? ` ${c}` : ""}`} key={i} />)}
          </div>
        ))}
        <div className="info-list" style={{ marginTop: 14 }}>
          <InfoItem title="MT Rendeng" subtitle="Tanam Okt – Des · panen Feb – Apr">
            <p>Musim hujan — tanam padi utama, mengandalkan hujan dan irigasi</p>
          </InfoItem>
          <InfoItem title="MT Gadu" subtitle="Tanam Apr – Mei · panen Jul – Agu">
            <p>Peralihan ke kemarau — hanya sawah beririgasi baik</p>
          </InfoItem>
          <InfoItem title="MT Kemarau" subtitle="Tanam Jul – Agu · panen Okt – Nov">
            <p>Umumnya palawija; padi hanya bila air cukup</p>
          </InfoItem>
        </div>
      </div>
        </>
      ) : null}

      </div>
      <div className="note"><b>Catatan jujur:</b> Pranata mangsa adalah pedoman tradisional; musim sekarang bisa bergeser beberapa minggu mengikuti hujan aktual &amp; anjuran dinas pertanian/BMKG setempat. Daftar tanaman di atas memakai pola umum dataran rendah–menengah Jawa — untuk dataran tinggi dan luar Jawa, sesuaikan dengan kalender tanam setempat. Umur bibit padi siap tanam umumnya 15–25 hari setelah semai, dan jarak tanam umum 25x25 cm atau jajar legowo.</div>
    </section>
  );
}

function ReferensiSection() {
  const neptuRows: Array<[string, number, string, number | string]> = [
    ["Minggu", 5, "Legi", 5], ["Senin", 4, "Pahing", 9], ["Selasa", 3, "Pon", 7],
    ["Rabu", 7, "Wage", 4], ["Kamis", 8, "Kliwon", 8], ["Jumat", 6, "", ""], ["Sabtu", 9, "", ""],
  ];
  const winduRows: Array<[number, string, number, string]> = [
    [1, "Alip", 354, "Tahun biasa"], [2, "Ehe", 355, "Tahun panjang"], [3, "Jimawal", 354, "Tahun biasa"],
    [4, "Je", 354, "Tahun biasa"], [5, "Dal", 355, "Tahun panjang"], [6, "Be", 354, "Tahun biasa"],
    [7, "Wawu", 354, "Tahun biasa"], [8, "Jimakir", 355, "Tahun panjang"],
  ];
  return (
    <section id="referensi">
      <SecHead tag="Referensi" tagClass="tag-teal" title="Neptu, Wuku & Siklus Tahun">
        Semua acuan yang dipakai konverter dan kalender di ruang ini, dikumpulkan dalam satu tempat.
      </SecHead>
      <div className="two-col">
        <div className="card">
          <h3 style={{ fontSize: 18, marginBottom: 10, textAlign: "center" }}>Neptu Hari &amp; Pasaran</h3>
          <div className="info-list">
            <InfoItem title="Neptu Hari" subtitle="Siklus 7 hari">
              <ul className="info-lines">
                {neptuRows.map(([h, nh]) => (
                  <li key={h}><span>{h}</span><b>{nh}</b></li>
                ))}
              </ul>
            </InfoItem>
            <InfoItem title="Neptu Pasaran" subtitle="Siklus 5 hari">
              <ul className="info-lines">
                {neptuRows.filter(([, , p]) => p).map(([, , p, np]) => (
                  <li key={p}><span>{p}</span><b>{np}</b></li>
                ))}
              </ul>
            </InfoItem>
          </div>
          <p style={{ fontSize: 14.5, margin: "12px 0 0" }}><b>Cara menghitung neptu weton:</b> jumlahkan neptu hari dan neptu pasaran. Contoh: <b>Minggu Kliwon = 5 + 8 = 13</b>. Neptu terkecil adalah Selasa Wage (3 + 4 = 7) dan terbesar Sabtu Pahing (9 + 9 = 18). Weton yang sama selalu berulang setiap 35 hari — pertemuan siklus 7 hari dan 5 hari.</p>
        </div>
        <div className="card">
          <h3 style={{ fontSize: 18, marginBottom: 10, textAlign: "center" }}>Tahun Jawa &amp; Windu</h3>
          <div className="info-list">
            {winduRows.map(([ke, nama, hari, ket]) => (
              <InfoItem key={nama} title={`${ke}. ${nama}`} subtitle={`${hari} hari`}>
                <p>{ket}</p>
              </InfoItem>
            ))}
          </div>
          <p style={{ fontSize: 14.5, margin: "12px 0 0" }}>Satu windu = 2.835 hari (8 tahun). Setelah Jimakir, siklus kembali ke Alip. Tahun Jawa berjalan lebih cepat daripada tahun Masehi karena lebih pendek sekitar 11 hari per tahun.</p>
        </div>
      </div>
      <div className="card" style={{ marginTop: 18 }}>
        <h3 style={{ fontSize: 18, marginBottom: 6, textAlign: "center" }}>30 Wuku — Siklus Pawukon</h3>
        <p style={{ fontSize: 14.5, color: "var(--muted)", margin: "0 0 12px", textAlign: "center" }}>Selain pekan 7 hari dan pasaran 5 hari, tradisi Jawa-Bali mengenal siklus <b>pawukon</b>: 30 wuku yang masing-masing berlangsung 7 hari, sehingga satu putaran pawukon adalah 210 hari. Berikut daftar lengkap 30 wuku sebagai referensi nama, berurutan dari yang pertama.</p>
        <div className="chips">
          {WUKU.map((w, i) => <span className="chip" key={w}>{i + 1}. {w}</span>)}
        </div>
      </div>
      <div className="two-col" style={{ marginTop: 18 }}>
        <div className="card">
          <h3 style={{ fontSize: 18, marginBottom: 10, textAlign: "center" }}>Bulan Jawa (ringkas)</h3>
          <p style={{ fontSize: 14.5, margin: 0, textAlign: "center" }}>Sura · Sapar · Mulud · Bakdamulud · Jumadilawal · Jumadilakir · Rejeb · Ruwah · Pasa · Sawal · Dulkangidah (Sela) · Besar</p>
        </div>
        <div className="card">
          <h3 style={{ fontSize: 18, marginBottom: 10, textAlign: "center" }}>Bulan Sunda (ringkas)</h3>
          <p style={{ fontSize: 14.5, margin: 0, textAlign: "center" }}>Kasa · Karo · Katiga · Kapat · Kalima · Kanem · Kapitu · Kawalu · Kasanga · Kadasa (Kasadasa) · Desta (Destha) · Sada (Hapit)</p>
        </div>
      </div>
    </section>
  );
}

export function App() {
  const today = useMemo(() => todayJakarta(), []);
  // Tampilan awal = kalender bulanan + konverter + hari penting.
  // Bagian lain baru tampil setelah dipilih lewat tombol Menu.
  const [view, setView] = useState("awal");
  const [tema, setTema] = useState<Tema>(() => loadTema());
  const [ukuranFont, setUkuranFont] = useState<UkuranFont>(() => loadUkuranFont());

  useEffect(() => {
    try { window.localStorage.setItem(TEMA_KEY, tema); } catch { /* abaikan */ }
  }, [tema]);
  useEffect(() => {
    try { window.localStorage.setItem(FONT_KEY, ukuranFont); } catch { /* abaikan */ }
  }, [ukuranFont]);

  const goTo = (id: string) => {
    setView(id);
    window.scrollTo({ top: 0 });
  };

  // Tautan antar-bagian di dalam isi (mis. "#hijriah") membuka bagian itu.
  useEffect(() => {
    function onClick(e: MouseEvent) {
      const a = (e.target as HTMLElement).closest?.('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute("href")?.slice(1) ?? "";
      if (NAV_ITEMS.some((n) => n.id === id)) {
        e.preventDefault();
        goTo(id);
      }
    }
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return (
    <div
      className="kal"
      data-theme={tema === "terang" ? "light" : tema === "gelap" ? "dark" : "auto"}
      data-font={ukuranFont}
      style={{ background: "var(--bg)", color: "var(--ink)", minHeight: "100vh" }}
    >
      <Nav
        view={view}
        onSelect={goTo}
        tema={tema}
        onTema={setTema}
        ukuranFont={ukuranFont}
        onUkuranFont={setUkuranFont}
      />
      <div className="wrap">
        {view === "awal" ? <HomeSection today={today} /> : null}
        {view !== "awal" ? (
          <button type="button" className="btn btn-ghost back-btn" onClick={() => goTo("awal")}>
            ← Kembali ke Kalender Bulanan
          </button>
        ) : null}
        {view === "jadwal-salat" ? <JadwalSalatSection /> : null}
        {view === "primbon-hanacaraka" ? <PrimbonHanacarakaSection today={today} /> : null}
        {view === "hijriah" ? <HijriahSection today={today} /> : null}
        {view === "tanam-padi" ? <TanamanSection today={today} /> : null}
        {view === "referensi" ? <ReferensiSection /> : null}

        {view !== "awal" ? (
          <footer>
            <p>Perhitungan Jawa di ruang ini memakai hisab urfi (tabular) dengan jangkar 1 Sura 1555 = 8 Juli 1633 dan 17 Agustus 1945 = Jumat Legi; perhitungan Hijriah memakai hisab tabular (aritmetika) dengan koreksi 1 hari mulai 1448 H mengikuti kalender resmi Indonesia, dan tetap dapat berbeda 1 hari dari ketetapan sidang isbat; perhitungan Sunda memakai Kala Surya Saka Sunda dengan patokan 1 Kasa tahun 1 = 23 Desember 78 Masehi. Jadwal salat dan waktu istiwa&apos; mengikuti GPS pengguna (bila tidak tersedia, Tanjungsari Timur, Cikaum, Subang) dengan kriteria Kemenag. Daftar libur nasional mengikuti ketetapan libur nasional tahun 2026; libur berbasis Hijriah dapat bergeser mengikuti ketetapan pemerintah.</p>
          </footer>
        ) : null}
      </div>
    </div>
  );
}
