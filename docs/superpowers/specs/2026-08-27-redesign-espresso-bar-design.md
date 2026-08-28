# Redesign UI — "Espresso Bar"

**Tanggal:** 2026-08-27
**Proyek:** Mura Personal Portfolio (Adji Ramdhan)
**Status:** Menunggu review

---

## 1. Tujuan

Merombak tampilan situs portofolio agar terasa dirancang khusus, bukan template vCard yang tinggal dipakai, sambil mempertahankan struktur navigasi yang sudah bekerja.

Audiens campuran — recruiter dan calon klien — dengan target kesan: **langsung diingat, tapi tetap kredibel**.

Selain tampilan, ronde ini juga membereskan form kontak yang tidak berfungsi, metadata untuk berbagi tautan, satu bug JavaScript, dan sejumlah masalah aksesibilitas.

---

## 2. Batasan yang tidak boleh dilanggar

Ini adalah hal-hal yang membuat situs ini bekerja hari ini. Redesign berjalan **di dalam** batasan ini.

### 2.1 Struktur DOM

```
<main>
├── <aside class="sidebar" data-sidebar>
└── <div class="main-content">
    ├── <nav class="navbar">
    └── N × <article data-page="...">
```

Hierarki tiga tingkat ini tetap. Semua atribut `data-*` (`data-sidebar`, `data-nav-link`, `data-page`, `data-filter-btn`, `data-filter-item`, `data-select`, `data-form`, `data-form-input`, `data-form-btn`, `data-cert-modal-container`, `data-view-credential`) adalah kontrak antara HTML dan JS — tidak boleh diubah namanya.

### 2.2 Perilaku navbar

Tiga aturan CSS ini wajib bertahan dalam bentuk apa pun:

| Aturan | Nilai sekarang | Wajib dipertahankan |
|---|---|---|
| Default (mobile-first) | `.navbar { position: fixed; bottom: 0; left: 0; width: 100% }` | Navbar menempel di bawah layar |
| `@media (min-width: 1024px)` | `.navbar { position: absolute; top: 0; right: 0; width: max-content }` | Navbar pindah ke pojok kanan atas kartu |
| Ruang aman | `main { margin-bottom: 75px }` | Konten tidak tertutup navbar bawah |

Nilai boleh disetel ulang (tinggi navbar, radius, padding). Yang tidak boleh adalah menghilangkan mekanismenya.

### 2.3 Breakpoint

Tetap lima: **450px, 580px, 768px, 1024px, 1250px**. Tidak ada penambahan atau penggeseran, agar perilaku responsif yang sudah teruji tidak bergeser.

### 2.4 Layout dua kolom

Di `@media (min-width: 1250px)`, `main` menjadi flex dengan sidebar `position: sticky` di kiri dan `.main-content` selebar 75%. Tetap.

### 2.5 Navigasi bergaya SPA

Perpindahan halaman tetap murni toggle class `.active`, tanpa router dan tanpa perubahan URL.

---

## 3. Arah visual: Espresso Bar

Base cokelat gelap hangat dengan aksen karamel, label monospace bernomor, dan garis grid tipis. Karakternya "dashboard analis" — presisi dan terstruktur — tapi hangat, bukan charcoal kebiruan seperti versi sekarang.

Pilihan ini diambil karena cocok dengan peran Business Analyst: terlihat sistematis tanpa terasa kaku.

---

## 4. Design token

### 4.1 Strategi penggantian

Nama token lama diwarisi dari template dan sudah tidak deskriptif (`--orange-yellow-crayola`, `--bittersweet-shimmer`). Nama-nama itu **diganti dengan nama semantik**, bukan sekadar diisi ulang nilainya, lewat pencarian dan penggantian menyeluruh di `style.css`.

Alasannya: mengisi `--orange-yellow-crayola` dengan warna karamel akan menyisakan nama yang menyesatkan di 1.900 baris CSS dan menyulitkan penyetelan berikutnya.

**Tabel pemetaan** — setiap baris adalah satu operasi ganti-semua:

| Token lama | Token baru | Nilai baru | Peran |
|---|---|---|---|
| `--smoky-black` | `--canvas` | `#17100D` | Latar halaman |
| `--eerie-black-1` | `--surface` | `#2B1D17` | Kartu, sidebar (Espresso) |
| `--eerie-black-2` | `--surface-sunken` | `#241812` | Input, dasar modal |
| `--onyx` | `--surface-raised` | `#3A2820` | Hover, navbar, tile bersarang |
| `--jet` | `--border` | `#4A3328` | Garis pemisah |
| `--orange-yellow-crayola` | `--accent` | `#C48A5A` | Aksen, state aktif (Caramel) |
| `--vegas-gold` | `--accent-dim` | `#9E6E45` | Aksen pasif, ikon nonaktif |
| `--white-1`, `--white-2` | `--text` | `#FAF6F0` | Teks utama (Cream) |
| `--light-gray` | `--text-secondary` | `#E7D6C1` | Teks sekunder (Latte) |
| `--light-gray-70` | `--text-muted` | `#A98D7B` | Teks redup, placeholder |
| `--bittersweet-shimmer` | `--danger` | `#C0563F` | Validasi gagal |
| — (baru) | `--structure` | `#6B4A3A` | Garis timeline, track bar (Mocha) |

### 4.2 Gradien

Gradien kuning template diganti sepadan:

```css
--bg-gradient-surface: linear-gradient(to bottom right, #33231C 3%, #241812 97%);
--bg-gradient-accent-1: linear-gradient(to bottom right, #C48A5A 0%, rgba(196,138,90,0) 50%);
--bg-gradient-accent-2: linear-gradient(135deg, rgba(196,138,90,.25) 0%, rgba(231,214,193,0) 59.86%), #2B1D17;
--border-gradient-structure: linear-gradient(to bottom right, #6B4A3A 0%, rgba(107,74,58,0) 50%);
--text-gradient-accent: linear-gradient(to right, #E7D6C1, #C48A5A);
```

### 4.3 Aturan kontras

Rasio berikut sudah dihitung dan **membatasi cara pakai warna**:

| Kombinasi | Rasio | Putusan |
|---|---|---|
| Cream `#FAF6F0` di atas Espresso | 15,2:1 | Aman untuk semua teks |
| Latte `#E7D6C1` di atas Espresso | ~12:1 | Aman untuk semua teks |
| Caramel `#C48A5A` di atas Espresso | 5,6:1 | Aman untuk teks normal |
| `--text-muted` `#A98D7B` di atas Espresso | 5,3:1 | Aman untuk teks normal |
| **Mocha `#6B4A3A` di atas Espresso** | **2,1:1** | **Dilarang untuk teks.** Hanya garis, track, dan permukaan |

Mocha muncul di palet sebagai warna struktural, bukan warna teks. Ini harus dipatuhi di seluruh implementasi.

### 4.4 Bayangan

Bayangan template berwarna hitam netral dan terlihat kotor di atas base hangat. Diganti jadi cokelat gelap transparan:

```css
--shadow-1: -4px 8px 24px rgba(12, 8, 6, .35);
--shadow-2: 0 16px 30px rgba(12, 8, 6, .35);
--shadow-3: 0 16px 40px rgba(12, 8, 6, .40);
--shadow-4: 0 25px 50px rgba(12, 8, 6, .25);
--shadow-5: 0 24px 80px rgba(12, 8, 6, .45);
```

---

## 5. Tipografi

Poppins diganti tiga muka huruf dengan pembagian tugas yang jelas:

| Token | Font | Dipakai untuk |
|---|---|---|
| `--ff-display` | Space Grotesk (500, 700) | Nama, judul seksi, judul kartu |
| `--ff-body` | Inter (400, 500, 600) | Paragraf, isi timeline, form |
| `--ff-mono` | JetBrains Mono (400, 500) | Eyebrow bernomor, label navbar, tahun, metadata, filter |

Ketiganya tersedia di Google Fonts dan dimuat dalam satu permintaan gabungan dengan `display=swap`.

Skala huruf disetel ulang, tapi **nama token `--fs-1` sampai `--fs-8` dipertahankan** supaya selektor yang ada tidak perlu disentuh. Dua token baru ditambahkan:

```css
--fs-display: clamp(26px, 5.5vw, 38px);   /* judul seksi utama */
--fs-label:   11px;                        /* eyebrow & label mono */
```

Label monospace selalu `text-transform: uppercase` dengan `letter-spacing: .14em`.

---

## 6. Perubahan per komponen

### 6.1 Kartu konten

Template memakai trik `border-gradient` berlapis yang rumit dan hasilnya samar. Diganti dengan `1px solid var(--border)` ditambah `--shadow-2`. Radius diturunkan dari 20px ke 18px agar terasa lebih tegas.

### 6.2 Sidebar

- Avatar: radius 14px (bukan lingkaran), latar gradien Latte→Caramel
- Nama: `--ff-display`, 700, `letter-spacing: -.02em`
- Jabatan: pill monospace uppercase, teks Caramel di atas `rgba(196,138,90,.14)`
- Item kontak: kotak ikon `--surface-raised`, label monospace redup, nilai Cream
- Ikon sosial: warna `--text-muted`, menjadi Caramel saat hover

### 6.3 Navbar

Ini komponen paling sensitif — perilakunya dikunci di §2.2, hanya tampilannya yang berubah.

**Mobile (default):**
- Latar `rgba(58,40,32,.85)` + `backdrop-filter: blur(12px)`
- `border-top: 1px solid var(--border)`, radius `14px 14px 0 0`
- Label monospace 10px uppercase
- **Penanda aktif diperkuat:** selain teks Caramel, ditambah garis 2px Caramel di sisi atas tombol. Sekarang penandanya hanya perbedaan warna, yang lemah bagi pengguna dengan gangguan penglihatan warna
- `padding-bottom: env(safe-area-inset-bottom)` agar tidak tertutup home indicator iPhone

**Desktop (≥1024px):** tetap pill di pojok kanan atas, label monospace, aktif berwarna Caramel dengan garis bawah 1,5px.

Karena tinggi navbar berubah, `main { margin-bottom }` disetel ulang mengikuti tinggi barunya.

### 6.4 Kepala seksi

Pola baru yang dipakai konsisten di semua halaman:

```
01 — WHAT I DO          ← eyebrow monospace, Caramel
Judul Seksi             ← Space Grotesk, --fs-display
────                    ← garis 30×2px Caramel
```

### 6.5 Kartu layanan (service)

Tile dengan `1px solid var(--border)`, nomor urut monospace Caramel di kiri atas. Saat hover: naik 2px dan border menjadi Caramel.

### 6.6 Timeline (resume)

- Garis vertikal: `--structure` (Mocha) — inilah peran Mocha
- Titik: Caramel, 9px, dengan cincin `--canvas` agar terpisah dari garis
- Tahun: monospace, `--text-muted`
- Judul posisi: `--ff-display`

### 6.7 Skills

Track `--surface-raised`, isian gradien `--text-gradient-accent`, angka persen monospace.

### 6.8 Portfolio

- Tombol filter: pill monospace; aktif berlatar Caramel dengan teks `--espresso`
- Kartu proyek: overlay Caramel 85% saat hover dengan ikon mata `--espresso`
- Judul proyek `--ff-display`, kategori monospace redup

### 6.9 Form kontak

Input `--surface-sunken` dengan `1px solid var(--border)`. Saat fokus: border Caramel + `box-shadow: 0 0 0 3px rgba(196,138,90,.18)`. Tombol kirim berlatar Caramel dengan teks Espresso.

### 6.10 Modal sertifikat

Overlay `rgba(23,16,13,.85)` + blur 6px. Panel `--surface` dengan border `--border`.

---

## 7. Perubahan non-visual

### 7.1 Perbaikan bug navigasi

Di `assets/js/script.js` baris 126–139, loop dalam memakai indeks `i` yang sama untuk dua koleksi berbeda:

```js
pages[i].classList.add("active");
navigationLinks[i].classList.add("active");   // ← indeks milik `pages`
```

Ini hanya kebetulan bekerja karena jumlah halaman dan jumlah tautan sama. Ditulis ulang agar tautan yang diklik dan halaman targetnya ditangani secara eksplisit, tidak bergantung pada kesamaan jumlah.

Pencocokan juga tidak lagi lewat `innerHTML` (yang membuat teks tombol tidak bisa diganti tanpa merusak navigasi), melainkan lewat atribut baru `data-nav-target="about"` pada tiap tombol. Ini penambahan atribut, bukan penggantian nama — `data-nav-link` dan `data-page` tetap ada sesuai §2.1.

### 7.2 Aksesibilitas

- Navbar: `role="tablist"`, tiap tombol `role="tab"` dengan `aria-selected`; tiap `<article>` `role="tabpanel"`
- Modal sertifikat: tutup dengan tombol Esc, fokus terkunci di dalam modal selama terbuka, fokus dikembalikan ke tombol pemicu saat ditutup, `aria-modal="true"`
- Cincin fokus Caramel yang terlihat jelas di semua elemen interaktif lewat `:focus-visible`
- `@media (prefers-reduced-motion: reduce)` mematikan transisi dan transformasi
- Tombol sidebar `aria-expanded` yang mengikuti state

### 7.3 Form kontak (Web3Forms)

`<form action="#">` diganti:
- `action="https://api.web3forms.com/submit"`, `method="POST"`
- `<input type="hidden" name="access_key" value="...">` — kunci diisi setelah pendaftaran
- `<input type="checkbox" name="botcheck" style="display:none">` sebagai perangkap bot
- Pengiriman lewat `fetch` agar halaman tidak berpindah, dengan pesan sukses dan gagal yang tampil di bawah tombol

**Butuh dari kamu:** satu access key gratis dari web3forms.com (daftar dengan email, tanpa biaya). Sampai kunci itu ada, form dibiarkan menampilkan pesan "belum aktif" ketimbang gagal diam-diam.

### 7.4 Metadata dan SEO

- `<html lang="en">` **dipertahankan.** Versi awal spec ini keliru menyuruh menggantinya menjadi `id` dengan alasan sebagian konten berbahasa Indonesia. Pemeriksaan isi situs menunjukkan seluruh kontennya — About, timeline resume, label form, teks tombol — berbahasa Inggris tanpa kecuali. Mengubahnya ke `id` akan membuat pembaca layar melafalkan teks Inggris dengan aturan bunyi Indonesia. Seluruh teks baru yang ditambahkan, termasuk `aria-label` dan pesan status form, juga harus berbahasa Inggris agar konsisten.
- `<title>Adji Ramdhan — Business Analyst</title>` (kata "vCard" dihapus)
- `<meta name="description">` berisi ringkasan satu kalimat, berbahasa Inggris
- Open Graph dan Twitter Card lengkap dengan gambar pratinjau
- `<link rel="canonical">`
- JSON-LD `Person` berisi nama, jabatan, dan tautan profil

Gambar pratinjau berukuran 1200×630 memakai palet Espresso Bar. Karena proyek ini tidak punya perkakas pengolah gambar, gambarnya dirancang sebagai halaman HTML lalu ditangkap jadi berkas gambar. Kalau penangkapan itu gagal di lingkungan ini, cadangannya memakai `my-avatar.png` yang sudah ada dan pembuatan gambar khusus dipisah jadi pekerjaan tersendiri — bukan penghambat redesign.

### 7.5 Ikon jadi SVG inline

Ionicons dari CDN unpkg dihapus. Tiga belas ikon yang benar-benar dipakai ditempel sebagai sprite `<symbol>` tersembunyi di awal `<body>`, dipanggil lewat `<svg><use href="#i-..."></svg>`:

`ribbon`, `chevron-down`, `book`, `phone-portrait`, `paper-plane`, `mail`, `logo-linkedin`, `logo-instagram`, `logo-github`, `location`, `eye`, `close`, `calendar`

Ikon mewarisi `currentColor`, jadi otomatis mengikuti palet. Menghapus dua permintaan jaringan eksternal dan membuat ikon tetap muncul saat offline.

### 7.6 Tab Blog disembunyikan

Enam artikel di tab Blog masih milik template ("Design conferences in 2022", "Design digest #80", dan seterusnya) dan terlihat publik.

- Tombol Blog dihapus dari navbar → navbar menjadi **4 tab**
- Blok `<article class="blog" data-page="blog">` dipindahkan ke `assets/partials/blog.html` (tidak dimuat), bukan dihapus
- Seluruh CSS `.blog*` dipertahankan

Menghidupkannya kembali nanti cukup menempelkan blok itu dan menambah satu tombol navbar.

---

## 8. Berkas yang tersentuh

| Berkas | Perubahan |
|---|---|
| `index.html` | Metadata, sprite SVG, navbar 4 tab, blok blog dipindah, atribut ARIA, form Web3Forms |
| `assets/css/style.css` | Penggantian token menyeluruh, tipografi, penataan ulang tiap komponen |
| `assets/js/script.js` | Perbaikan bug navigasi, Esc dan focus trap modal, pengiriman form |
| `assets/partials/blog.html` | **Baru** — simpanan blok blog |
| `assets/images/og-image.jpg` | **Baru** — gambar pratinjau 1200×630 |

Tidak disentuh: struktur `<main>`, seluruh atribut `data-*`, kelima breakpoint, mekanisme navbar.

---

## 9. Verifikasi

Setiap poin diperiksa langsung di browser, bukan diasumsikan.

**Layout dan navbar** — pada lebar 360, 450, 580, 768, 1024, 1250, dan 1440px:
1. Di bawah 1024px navbar menempel di bawah layar dan tidak menutupi konten terakhir
2. Pada 1024px ke atas navbar berada di pojok kanan atas kartu
3. Pada 1250px ke atas sidebar menempel (sticky) saat digulir
4. Sidebar bisa dibuka-tutup di mobile, otomatis terbuka penuh di desktop

**Fungsi:**
5. Keempat tab berpindah dengan benar dan state aktif navbar mengikuti
6. Filter portfolio bekerja lewat tombol (desktop) dan dropdown (mobile)
7. Modal sertifikat terbuka, tertutup lewat tombol, overlay, dan Esc
8. Form menolak isian kosong dan benar-benar mengirim saat access key terpasang

**Kualitas:**
9. Semua ikon tampil dengan koneksi jaringan dimatikan
10. Navigasi penuh memakai keyboard saja, cincin fokus selalu terlihat
11. Kontras teks diperiksa ulang di browser, tidak ada Mocha sebagai teks
12. Pratinjau tautan diperiksa dengan validator Open Graph

---

## 10. Di luar cakupan

Sengaja tidak dikerjakan di ronde ini:

- **Isi tulisan blog** — tab disembunyikan, bukan diisi
- **Portfolio hanya berisi 2 proyek** padahal filter menawarkan 3 kategori. Ini masalah konten, bukan tampilan. Setelah redesign, kategori "Social Media Design" akan terlihat kosong saat dipilih — perlu diisi atau kategorinya dihapus
- **Optimasi gambar** — 1,8 MB aset belum dikonversi ke WebP
- **Folder `vcard-personal-portfolio-master/`** — 1,4 MB salinan template asli yang tidak terpakai, dibiarkan sebagai cadangan
- **Konversi ke framework** — tetap HTML/CSS/JS polos tanpa build step

---

## 11. Keputusan yang sudah dikunci

| Topik | Keputusan |
|---|---|
| Kedalaman | Redesign visual penuh, layout dipertahankan |
| Audiens | Campuran recruiter dan klien, harus menonjol |
| Arah visual | Espresso Bar — base gelap hangat, aksen karamel, label monospace |
| Palet | Espresso `#2B1D17` · Mocha `#6B4A3A` · Caramel `#C48A5A` · Latte `#E7D6C1` · Cream `#FAF6F0` |
| Tipografi | Space Grotesk + JetBrains Mono + Inter |
| Blog | Disembunyikan, markup disimpan |
| Form | Web3Forms |
| Ikon | SVG inline lokal |
