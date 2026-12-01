# Jejak Aman

**Prototipe brankas bukti digital untuk penyintas kekerasan, dirancang dengan pendekatan victim-centric dan trauma-informed.**

Jejak Aman mengeksplorasi cara yang lebih terkendali bagi penyintas untuk mengelola bukti digital dan memberi akses kepada pendamping. Repository ini berisi prototipe frontend; beberapa alur masih simulasi dan integrasi backend bergantung pada layanan API yang dikonfigurasi.

> SEVENT X 2026 · Software Development · SDG 5: Gender Equality (Target 5.2 dan 5.b)
> Tim **B.O.S (Barisan Orang Sukses)** · BINUS University, Semarang

---

## Daftar Isi

- [Jejak Aman](#jejak-aman)
  - [Daftar Isi](#daftar-isi)
  - [Latar Tema](#latar-tema)
  - [Masalah](#masalah)
  - [Solusi](#solusi)
  - [Demo](#demo)
    - [Status implementasi](#status-implementasi)
  - [Teknologi](#teknologi)
  - [Menjalankan Proyek](#menjalankan-proyek)
  - [Pembatasan](#pembatasan)
  - [Tim](#tim)
  - [Referensi](#referensi)

---

## Latar Tema

Tema SEVENT X 2026, *Developing Sustainable Tech Solutions for Society*, menuntut solusi teknologi untuk masalah sosial nyata yang berdampak jangka panjang. Tim memilih kekerasan terhadap perempuan karena skalanya besar, terus bertambah, dan sebagian besar terjadi di relasi personal, ruang yang paling sulit dijangkau pihak luar.

- **376.529 kasus** kekerasan terhadap perempuan tercatat sepanjang 2025, naik 14,07% dari 330.097 kasus pada 2024. Sebanyak 337.961 kasus terjadi di ranah personal dan 24.472 kasus adalah kekerasan seksual (Komnas Perempuan, Catatan Tahun 2025) [1].
- **SPHPN 2024** (13.879 perempuan usia 15–64 tahun, 38 provinsi): 41,2% perempuan pernah mengalami kekerasan oleh pasangan. Hanya 11,3% penyintas kekerasan fisik dan/atau seksual oleh pasangan yang pernah mencari bantuan atau melapor, dan 57,1% tidak pernah memberitahu siapa pun [2].
- KemenPPPA mencatat 12.416 laporan lewat SIMFONI-PPA pada 2024, dibandingkan estimasi sekitar 6,2 juta korban dari SPHPN. Pejabat KemenPPPA menyimpulkan hanya sekitar **0,19%** korban yang melapor [3].

Jejak Aman selaras dengan **SDG 5 Target 5.2** (menghapus segala bentuk kekerasan terhadap perempuan di ruang publik dan privat) dan **Target 5.b** (meningkatkan penggunaan teknologi pendukung untuk memberdayakan perempuan) [7].

## Masalah

Hukum Indonesia sudah mengakui bukti digital: UU ITE Pasal 5 ayat (1) [4], UU TPKS Pasal 24 [5], dan KUHAP baru (UU 20/2025) [6]. Namun, menurut analisis tim, pengakuan hukum belum menyelesaikan masalah praktis di tangan korban:

- Foto luka, rekaman suara, dan tangkapan pesan biasanya tersimpan di galeri ponsel yang bisa **diperiksa, dihapus, atau dikuasai pelaku**.
- Korban **tidak punya cara menunjukkan** bahwa berkas tidak berubah sejak dibuat.
- Ketakutan kehilangan bukti dan risiko intimidasi membuat banyak penyintas menunda atau menghindari tindakan sama sekali.
- SPHPN juga menyebut biaya transportasi, pengurusan dokumen, serta visum dan pemeriksaan medis sebagai hambatan akses keadilan [2].

Rumusan masalah yang dijawab proyek ini:

1. Bagaimana merancang penyimpanan bukti yang tersamar dan cukup cepat dioperasikan oleh penyintas yang sedang tertekan?
2. Bagaimana menjamin keutuhan dan urutan bukti agar dapat diverifikasi pendamping (*chain of custody*)?
3. Bagaimana membagikan bukti kepada pendamping terverifikasi secara berjangka, dapat dicabut, dan terlindung dari penyalahgunaan tautan?
4. Bagaimana AI membantu pendamping memahami kronologi tanpa mengurangi kendali korban dan tanpa mengubah bukti asli?
5. Bagaimana mengukur bahwa antarmuka dapat digunakan dalam kondisi darurat?

## Solusi

Jejak Aman melayani dua peran, **Korban/Penyintas** dan **Pendamping Terverifikasi** (LBH, UPTD PPA, psikolog klinis), dengan lima unsur utama:

| Fitur | Cara kerja |
|---|---|
| **Kamuflase kalkulator** | Antarmuka kalkulator menerima input PIN untuk membuka Vault. Ini adalah kamuflase UI, bukan perlindungan terhadap pemeriksaan forensik perangkat. |
| **Hash dan enkripsi bukti** | Frontend menyediakan hashing SHA-256 dan enkripsi AES-GCM melalui Web Crypto sebelum request penyimpanan. Pengelolaan kunci yang aman belum tersedia; lihat [Pembatasan](#pembatasan). |
| **Antrean sinkronisasi** | UI meminta status antrean dan retry ke API. Penyimpanan antrean offline lokal dan sinkronisasi otomatis belum diimplementasikan. |
| **Quick Exit** | Aksi mengunci Vault di state aplikasi, mengarahkan layar ke kalkulator, dan menghapus `sessionStorage`. Ini tidak menghapus data aplikasi atau melindungi dari forensik perangkat. |
| **Izin berjangka** | UI menyediakan pilihan durasi, verifikasi OTP, riwayat izin, dan pencabutan melalui API. Keberhasilan operasional bergantung pada backend yang aktif. |
| **Verifikasi pendamping** | Alur NFC saat ini menghasilkan data simulasi; OCR dan beberapa data dashboard menggunakan API atau nilai demo. Belum ada integrasi NFC e-KTP native yang tervalidasi. |
| **Tinjau bukti** | Prototipe menyediakan layar dashboard dan peninjauan; penerapan pembatasan read-only, watermark, serta kontrol unduhan harus ditegakkan dan diuji di backend. |
| **AI Chronology Digest** | Belum diimplementasikan pada repository ini. |

**Integritas bukti.** Frontend menghitung SHA-256 untuk data yang diproses dan menyediakan request pemeriksaan integritas ke API. Implementasi rantai hash, validasi independen, dan jaminan timestamp server bergantung pada backend; jangan menganggap hasil UI sebagai bukti forensik tanpa validasi layanan tersebut.

**Alur singkat**

1. Pengguna memasukkan PIN pada layar kamuflase dan membuka alur Vault.
2. Pengguna dapat mencoba alur pengambilan bukti, izin akses, dan OTP; operasi jaringan memerlukan konfigurasi backend.
3. Pendamping dapat mencoba alur verifikasi dan peninjauan prototipe. NFC e-KTP native dan penegakan read-only belum tersedia.

**Desain trauma-informed.** Antarmuka menggunakan bahasa suportif dan berupaya mengurangi tekanan. Klaim jumlah ketukan, ukuran target sentuh, dan kepatuhan WCAG perlu diuji pada build dan perangkat sasaran sebelum dinyatakan sebagai hasil terverifikasi.

## Demo

| Materi | Tautan |
|---|---|
| Repositori | [github.com/AlyaaRana/seventx_bos_jejak_aman](https://github.com/AlyaaRana/seventx_bos_jejak_aman) |
| Video demo | Belum tersedia |
| APK uji (Android) | Belum tersedia |

**Layar utama prototipe**

| Kode | Layar | Fungsi |
|---|---|---|
| S03 | Kalkulator | Kalkulator kamuflase dan input PIN |
| S04 | Vault Home | Beranda Vault dan navigasi ke fitur bukti |
| S12 | Beri Izin | UI pemilihan pendamping/durasi dan alur OTP, dengan kebutuhan API |
| S11 | Riwayat akses | Riwayat izin dan aksi cabut melalui API |
| S09–S16 | Alur Pendamping | Alur UI verifikasi, OTP, dashboard, dan peninjauan; beberapa tahap masih simulasi |

**Evaluasi yang masih perlu dilakukan.** Belum ada hasil pengujian usability, performa, aksesibilitas, atau keamanan perangkat nyata yang dicatat di repository ini. Angka di bawah adalah kriteria evaluasi, bukan hasil yang sudah dicapai.

| Indikator | Kriteria yang direncanakan |
|---|---|---|
| Integritas data | Uji data utuh dan data yang sengaja diubah dengan oracle independen |
| Quick Exit | Ukur latensi pada perangkat Android sasaran |
| Performa | Profilkan interaksi dan enkripsi pada perangkat sasaran |
| Aksesibilitas | Uji kontras, ukuran target, pembaca layar, dan reduced motion |
| Usability | Uji tugas terstruktur dengan peserta dan persetujuan yang sesuai |

### Status implementasi

| Komponen | Status |
|---|---|
| UI penyintas dan pendamping | Tersedia sebagai prototipe React; beberapa state berada di Zustand dan hanya di memori |
| PIN | Pemeriksaan PIN di state frontend; bukan autentikasi atau penyimpanan kredensial yang aman |
| Kriptografi | Fungsi Web Crypto AES-GCM dan SHA-256 tersedia; pengelolaan kunci dan validasi alur end-to-end belum siap produksi |
| Request Vault | Adapter HTTP tersedia untuk daftar, simpan, pemeriksaan integritas, dan antrean; memerlukan API yang sesuai |
| Izin/OTP | Service frontend memanggil API persetujuan; memerlukan backend aktif dan belum membuktikan keamanan alur end-to-end |
| NFC/OCR | NFC masih simulasi; OCR dipanggil melalui API, tanpa integrasi pemindaian native dalam repository ini |
| AI Chronology Digest | Belum diimplementasikan |
| Pengujian otomatis | Vitest: `npm test`; saat ini mencakup store, quick exit, dan service persetujuan |

## Teknologi

| Lapisan | Teknologi yang ada di repository |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| UI | Tailwind CSS 4, lucide-react |
| State | Zustand |
| Build/PWA | Vite, vite-plugin-pwa |
| Target Android | Konfigurasi Capacitor tersedia; integrasi plugin native belum dicantumkan sebagai dependensi aplikasi |
| API client | Supabase JS untuk autentikasi dan `fetch` ke API yang ditentukan oleh environment |
| Kriptografi browser | Web Crypto API (AES-GCM, SHA-256) |
| Pengujian | Vitest, jsdom, React Testing Library |
| Lint | ESLint |

**Arsitektur saat ini.** Aplikasi adalah frontend web React yang dapat dibuild dengan Vite. Adapter mengirim request ke API backend menggunakan token sesi Supabase. Backend, skema RLS, penyimpanan ciphertext, pengiriman OTP, serta rantai hash server bukan bagian yang dapat diverifikasi dari implementasi frontend ini. Kontrak awal backend didokumentasikan di [docs/backend-api-contract.md](docs/backend-api-contract.md).

## Menjalankan Proyek

Persyaratan: Node.js yang kompatibel dengan Vite 8 dan npm.

```bash
npm install
npm run dev
```

Untuk memakai alur yang memerlukan backend, siapkan file `.env` lokal dengan konfigurasi yang sesuai:

| Variabel | Kegunaan |
|---|---|
| `VITE_SUPABASE_URL` | URL proyek Supabase untuk autentikasi |
| `VITE_SUPABASE_ANON_KEY` | Kunci publik Supabase |
| `VITE_API_BASE_URL` | Base URL API backend |
| `VITE_DEMO_VICTIM_EMAIL` | Email akun demo penyintas (opsional) |
| `VITE_DEMO_RESPONDER_EMAIL` | Email akun demo pendamping (opsional) |
| `VITE_DEMO_PASSWORD` | Password akun demo (opsional) |

Jangan masukkan kredensial atau data pribadi ke repository. Tanpa backend yang sesuai, fitur yang melakukan request jaringan tidak akan berfungsi penuh.

Perintah pemeriksaan:

```bash
npm run lint
npm test
npm run build
```

## Pembatasan

- **Kesiapan.** Ini prototipe untuk demonstrasi, bukan aplikasi siap digunakan dalam situasi darurat atau untuk menyimpan bukti nyata.
- **PIN dan kunci.** PIN, state, dan key derivation demo tidak menggunakan penyimpanan kredensial yang tahan ekstraksi. Jangan gunakan PIN atau data sensitif nyata.
- **Penyimpanan/offline.** Store utama berada di memori aplikasi. Antrean offline permanen dan sinkronisasi otomatis belum tersedia.
- **Integrasi.** API eksternal perlu dikonfigurasi dan backend harus memenuhi kontrol akses yang didokumentasikan. Tampilan frontend sendiri tidak menegakkan otorisasi.
- **Platform.** Frontend dibangun dengan React/Vite dan konfigurasi Capacitor untuk target Android. Fitur native NFC, OCR kamera, perlindungan layar, dan pengelolaan file privat belum lengkap.
- **AI.** Fitur AI Chronology Digest belum ada di implementasi ini.
- **Hukum dan integritas.** Aplikasi bukan pengganti pendamping profesional, penyidik, ahli forensik, atau penasihat hukum. Hash saja tidak membuktikan kebenaran isi, waktu pembuatan, maupun rantai penguasaan barang bukti.
- **Pengujian.** Test otomatis saat ini menguji bagian frontend tertentu; belum ada uji keamanan, uji usability dengan penyintas, uji perangkat Android, atau validasi klaim performa.

## Tim

**B.O.S (Barisan Orang Sukses)** · BINUS University, Semarang

| Nama | NIM |
|---|---|
| Maccrea Reynardo Geosanna Santosa | 2902632220 |
| Alyaa Rana Raya | 2902620126 |
| Muhammad Faidil Akbar | 2802515255 |

## Referensi

1. Komnas Perempuan. (2026). *Catatan Tahunan Kekerasan terhadap Perempuan Tahun 2025*.
2. KemenPPPA & BPS. (2024). *Laporan Hasil Survei Pengalaman Hidup Perempuan Nasional (SPHPN) 2024*.
3. KemenPPPA. (2024). *Data Pelaporan Kasus Kekerasan SIMFONI-PPA*.
4. UU No. 1 Tahun 2024 tentang Perubahan Kedua atas UU ITE.
5. UU No. 12 Tahun 2022 tentang Tindak Pidana Kekerasan Seksual.
6. UU No. 20 Tahun 2025 tentang KUHAP.
7. United Nations. (2015). *Transforming Our World: The 2030 Agenda for Sustainable Development*.
8. W3C. (2018). *Web Content Accessibility Guidelines (WCAG) 2.1*.
9. UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi.
