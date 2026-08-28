# Redesign "Espresso Bar" — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Merombak tampilan situs portofolio Adji Ramdhan ke arah visual "Espresso Bar" tanpa mengubah struktur layout maupun perilaku navbar, sekaligus memperbaiki form kontak, metadata, satu bug JavaScript, dan aksesibilitas.

**Architecture:** Situs statis satu halaman tanpa build step. Redesign dikerjakan dengan mengganti design token di `:root` lalu menata ulang tiap komponen, sementara struktur DOM dan mekanisme responsif dipertahankan. Sebuah pemeriksa invarian berbasis Node dijalankan setelah setiap tugas untuk membuktikan struktur yang dilindungi tidak rusak.

**Tech Stack:** HTML5, CSS3 (custom property), JavaScript ES6 tanpa framework, Node.js v24 (hanya untuk pemeriksa invarian), Google Fonts, Web3Forms.

## Global Constraints

Setiap tugas di bawah ini wajib mematuhi seluruh butir berikut. Nilai disalin persis dari spec §2.

- **Struktur DOM tetap:** `<main>` → `<aside class="sidebar" data-sidebar>` + `<div class="main-content">` → `<nav class="navbar">` + N × `<article data-page>`.
- **Navbar default wajib:** `position: fixed; bottom: 0; left: 0; width: 100%`.
- **Navbar pada `@media (min-width: 1024px)` wajib:** `position: absolute; top: 0; right: 0; width: max-content`.
- **`main` wajib punya `margin-bottom`** yang nilainya ≥ tinggi navbar bawah.
- **Breakpoint tepat lima dan tidak berubah:** `450px`, `580px`, `768px`, `1024px`, `1250px`. Dilarang menambah atau menggeser.
- **Layout `@media (min-width: 1250px)`:** `main` flex, `.sidebar` sticky, `.main-content` lebar 75%.
- **Atribut `data-*` dilarang diganti nama:** `data-sidebar`, `data-sidebar-btn`, `data-nav-link`, `data-page`, `data-filter-btn`, `data-filter-item`, `data-select`, `data-select-item`, `data-selecct-value` (typo asli, biarkan), `data-form`, `data-form-input`, `data-form-btn`, `data-cert-modal-container`, `data-cert-modal-close-btn`, `data-cert-overlay`, `data-cert-modal-img`, `data-view-credential`, `data-mapbox`. Menambah atribut baru diperbolehkan.
- **Navigasi tetap toggle class `.active`.** Tanpa router, tanpa perubahan URL.
- **Mocha `#6B4A3A` dilarang dipakai sebagai warna teks di atas Espresso** (rasio 2,1:1). Hanya untuk garis, track, dan permukaan.
- **Tanpa build step.** Dilarang menambah bundler, framework, atau `package.json` untuk situsnya. Node hanya untuk skrip pemeriksa.
- **Palet, nilai persis:** Espresso `#2B1D17`, Mocha `#6B4A3A`, Caramel `#C48A5A`, Latte `#E7D6C1`, Cream `#FAF6F0`.

---

### Task 1: Jaring pengaman — repo git dan pemeriksa invarian

Tugas ini tidak mengubah tampilan apa pun. Tujuannya menyiapkan dua alat: riwayat git supaya setiap langkah bisa dibatalkan, dan skrip yang membuktikan batasan di Global Constraints masih dipatuhi.

**Files:**
- Create: `.gitignore`
- Create: `tools/check-invariants.mjs`

**Interfaces:**
- Consumes: tidak ada.
- Produces: perintah `node tools/check-invariants.mjs` yang keluar dengan kode 0 bila semua lolos dan 1 bila ada yang gagal. Semua tugas berikutnya memakainya sebagai gerbang.

- [ ] **Step 1: Inisialisasi repo dan simpan kondisi awal**

Jalankan dari akar proyek (`D:\Claude\VCard\Mura Personal Portofolio`):

```bash
git init && git add -A && git commit -m "chore: baseline sebelum redesign Espresso Bar"
```

Diharapkan: commit berhasil dengan lebih dari 60 berkas.

- [ ] **Step 2: Buat `.gitignore`**

Berkas baru `.gitignore`:

```gitignore
.superpowers/
Thumbs.db
desktop.ini
.DS_Store
```

`.superpowers/` berisi mockup sesi brainstorming dan tidak perlu masuk riwayat.

- [ ] **Step 3: Tulis pemeriksa invarian**

Berkas baru `tools/check-invariants.mjs`. Ini adalah "test" proyek ini — situs statis ini tidak punya kerangka pengujian, jadi yang diuji adalah invarian struktural yang kalau rusak akan merusak permintaan utama pengguna.

```js
// Memeriksa bahwa redesign tidak merusak struktur yang dilindungi.
// Jalankan: node tools/check-invariants.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const css = readFileSync(join(root, 'assets/css/style.css'), 'utf8');
const html = readFileSync(join(root, 'index.html'), 'utf8');

const failures = [];
function check(name, ok, detail = '') {
  if (ok) {
    console.log(`  LOLOS  ${name}`);
  } else {
    console.log(`  GAGAL  ${name}${detail ? ' — ' + detail : ''}`);
    failures.push(name);
  }
}

// Mengambil isi sebuah aturan CSS. Pola diakhiri `\s*\{` supaya `.navbar`
// tidak ikut mencocokkan `.navbar-list`.
function ruleBody(source, selector) {
  const safe = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = source.match(new RegExp(`(^|[},])\\s*${safe}\\s*\\{([^}]*)\\}`, 'm'));
  return m ? m[2] : null;
}

// Mengambil isi sebuah blok @media, menghitung kurung supaya aturan
// bersarang di dalamnya ikut terbawa.
function mediaBlock(source, width) {
  const start = source.indexOf(`@media (min-width: ${width})`);
  if (start === -1) return null;
  const open = source.indexOf('{', start);
  let depth = 0;
  let i = open;
  for (; i < source.length; i++) {
    if (source[i] === '{') depth++;
    else if (source[i] === '}' && --depth === 0) break;
  }
  return source.slice(open + 1, i);
}

console.log('\nStruktur yang dilindungi:');

const navbar = ruleBody(css, '.navbar');
check(
  'navbar menempel di bawah secara default',
  !!navbar && /position:\s*fixed/.test(navbar) && /bottom:\s*0/.test(navbar)
);

const m1024 = mediaBlock(css, '1024px');
const navbar1024 = m1024 ? ruleBody(m1024, '.navbar') : null;
check(
  'navbar pindah ke pojok kanan atas pada 1024px',
  !!navbar1024 && /position:\s*absolute/.test(navbar1024) && /top:\s*0/.test(navbar1024)
);

const main = ruleBody(css, 'main');
check(
  'main punya ruang aman untuk navbar bawah',
  !!main && /margin-bottom:\s*\d+px/.test(main)
);

const found = [...new Set(
  [...css.matchAll(/@media \(min-width:\s*(\d+)px\)/g)].map((m) => Number(m[1]))
)].sort((a, b) => a - b);
check(
  'lima breakpoint tidak berubah',
  JSON.stringify(found) === JSON.stringify([450, 580, 768, 1024, 1250]),
  `ditemukan: ${found.join(', ') || 'tidak ada'}`
);

const contract = [
  'data-sidebar', 'data-sidebar-btn', 'data-nav-link', 'data-page',
  'data-filter-btn', 'data-filter-item', 'data-select', 'data-select-item',
  'data-selecct-value', 'data-form', 'data-form-input', 'data-form-btn',
  'data-cert-modal-container', 'data-cert-modal-close-btn', 'data-cert-overlay',
  'data-cert-modal-img', 'data-view-credential', 'data-mapbox',
];
const missing = contract.filter((a) => !html.includes(a));
check('semua atribut data-* masih ada', missing.length === 0, `hilang: ${missing.join(', ')}`);

const navCount = (html.match(/data-nav-link/g) || []).length;
const pageCount = (html.match(/data-page="/g) || []).length;
check(
  'jumlah tombol navbar sama dengan jumlah halaman',
  navCount === pageCount && navCount > 0,
  `${navCount} tombol vs ${pageCount} halaman`
);

console.log('\nHasil redesign:');

const legacy = [
  '--orange-yellow-crayola', '--vegas-gold', '--jet', '--onyx',
  '--eerie-black-1', '--eerie-black-2', '--smoky-black',
  '--white-1', '--white-2', '--light-gray', '--bittersweet-shimmer',
];
const stale = legacy.filter((t) => css.includes(t));
check('token lama sudah diganti seluruhnya', stale.length === 0, `masih ada: ${stale.join(', ')}`);

check('tidak ada ikon dari CDN eksternal', !html.includes('unpkg.com'));
check('tidak ada tag <ion-icon> tersisa', !/<ion-icon/.test(html));

const uses = [...new Set([...html.matchAll(/<use[^>]+href="#([\w-]+)"/g)].map((m) => m[1]))];
const symbols = new Set([...html.matchAll(/<symbol[^>]+id="([\w-]+)"/g)].map((m) => m[1]));
const orphans = uses.filter((u) => !symbols.has(u));
check(
  'setiap ikon punya symbol yang cocok',
  uses.length > 0 && orphans.length === 0,
  uses.length === 0 ? 'belum ada ikon inline' : `tanpa symbol: ${orphans.join(', ')}`
);

console.log(
  failures.length
    ? `\n${failures.length} pemeriksaan gagal.\n`
    : '\nSemua pemeriksaan lolos.\n'
);
process.exit(failures.length ? 1 : 0);
```

- [ ] **Step 4: Jalankan pemeriksa dan pastikan gagal pada bagian yang benar**

Run: `node tools/check-invariants.mjs`

Diharapkan: keluar dengan kode 1. Di bagian "Struktur yang dilindungi" **keenam** pemeriksaan **LOLOS** — ini membuktikan skripnya membaca berkas dengan benar. Di bagian "Hasil redesign" **keempat** pemeriksaan **GAGAL** — token lama masih ada, unpkg masih dipakai, `<ion-icon>` masih ada, ikon inline belum ada.

Kalau ada pemeriksaan di bagian "Struktur yang dilindungi" yang gagal, skripnya yang salah, bukan situsnya. Perbaiki skrip sebelum lanjut.

- [ ] **Step 5: Commit**

```bash
git add .gitignore tools/check-invariants.mjs && git commit -m "test: tambah pemeriksa invarian struktur"
```

---

### Task 2: Fondasi — token warna, bayangan, dan tipografi

**Files:**
- Modify: `assets/css/style.css:19-107` (seluruh blok `:root`)
- Modify: `assets/css/style.css` (ganti nama token di seluruh berkas)
- Modify: `index.html:23-25` (tautan Google Fonts)

**Interfaces:**
- Consumes: `node tools/check-invariants.mjs` dari Task 1.
- Produces: token semantik yang dipakai seluruh tugas berikutnya — `--canvas`, `--surface`, `--surface-sunken`, `--surface-raised`, `--border`, `--structure`, `--accent`, `--accent-dim`, `--text`, `--text-secondary`, `--text-muted`, `--danger`, `--ff-display`, `--ff-body`, `--ff-mono`, `--fs-display`, `--fs-label`.

- [ ] **Step 1: Ganti nama token lama di seluruh CSS**

Urutan penting — `--light-gray-70` harus diganti **sebelum** `--light-gray`, kalau tidak ia akan menjadi `--text-secondary-70` yang tidak ada.

```bash
cd "D:/Claude/VCard/Mura Personal Portofolio" && sed -i \
  -e 's/--light-gray-70/--text-muted/g' \
  -e 's/--light-gray/--text-secondary/g' \
  -e 's/--orange-yellow-crayola/--accent/g' \
  -e 's/--vegas-gold/--accent-dim/g' \
  -e 's/--smoky-black/--canvas/g' \
  -e 's/--eerie-black-1/--surface/g' \
  -e 's/--eerie-black-2/--surface-sunken/g' \
  -e 's/--onyx/--surface-raised/g' \
  -e 's/--jet/--border/g' \
  -e 's/--white-1/--text/g' \
  -e 's/--white-2/--text/g' \
  -e 's/--bittersweet-shimmer/--danger/g' \
  -e 's/--bg-gradient-onyx/--bg-gradient-surface/g' \
  -e 's/--bg-gradient-jet/--bg-gradient-sunken/g' \
  -e 's/--bg-gradient-yellow-1/--bg-gradient-accent-1/g' \
  -e 's/--bg-gradient-yellow-2/--bg-gradient-accent-2/g' \
  -e 's/--border-gradient-onyx/--border-gradient-structure/g' \
  -e 's/--text-gradient-yellow/--text-gradient-accent/g' \
  assets/css/style.css
```

- [ ] **Step 2: Pastikan tidak ada token lama tersisa**

Run: `node tools/check-invariants.mjs`

Diharapkan: "token lama sudah diganti seluruhnya" kini **LOLOS**. Tiga pemeriksaan lain di bagian "Hasil redesign" masih GAGAL (itu urusan Task 3). Keenam pemeriksaan struktur tetap LOLOS.

- [ ] **Step 3: Tulis ulang isi blok `:root`**

Ganti seluruh isi `:root` (`assets/css/style.css`, dari baris `:root {` sampai `}` penutupnya) dengan:

```css
:root {

  /**
   * palet — Espresso Bar
   */

  --espresso: #2B1D17;
  --mocha:    #6B4A3A;
  --caramel:  #C48A5A;
  --latte:    #E7D6C1;
  --cream:    #FAF6F0;

  /* permukaan */

  --canvas:         #17100D;
  --surface:        var(--espresso);
  --surface-sunken: #241812;
  --surface-raised: #3A2820;
  --border:         #4A3328;

  /* Mocha hanya untuk garis dan track. Kontrasnya di atas Espresso
     cuma 2,1:1 — jangan pernah dipakai sebagai warna teks. */
  --structure:      var(--mocha);

  /* aksen */

  --accent:     var(--caramel);
  --accent-dim: #9E6E45;

  /* teks */

  --text:           var(--cream);
  --text-secondary: var(--latte);
  --text-muted:     #A98D7B;
  --text-on-accent: var(--espresso);

  --danger: #C0563F;

  /* gradien */

  --bg-gradient-surface: linear-gradient(to bottom right, #33231C 3%, #241812 97%);
  --bg-gradient-sunken: linear-gradient(
    to bottom right,
    rgba(58, 40, 32, .25) 0%,
    rgba(36, 24, 18, 0) 100%
  ), var(--surface);
  --bg-gradient-accent-1: linear-gradient(
    to bottom right,
    var(--caramel) 0%,
    rgba(196, 138, 90, 0) 50%
  );
  --bg-gradient-accent-2: linear-gradient(
    135deg,
    rgba(196, 138, 90, .25) 0%,
    rgba(231, 214, 193, 0) 59.86%
  ), var(--surface);
  --border-gradient-structure: linear-gradient(
    to bottom right,
    var(--mocha) 0%,
    rgba(107, 74, 58, 0) 50%
  );
  --text-gradient-accent: linear-gradient(to right, var(--latte), var(--caramel));

  /**
   * tipografi
   */

  --ff-display: 'Space Grotesk', 'Segoe UI', sans-serif;
  --ff-body:    'Inter', 'Segoe UI', sans-serif;
  --ff-mono:    'JetBrains Mono', 'Consolas', monospace;

  --fs-display: clamp(26px, 5.5vw, 38px);
  --fs-label:   11px;

  --fs-1: 24px;
  --fs-2: 18px;
  --fs-3: 17px;
  --fs-4: 16px;
  --fs-5: 15px;
  --fs-6: 14px;
  --fs-7: 13px;
  --fs-8: 11px;

  --fw-300: 300;
  --fw-400: 400;
  --fw-500: 500;
  --fw-600: 600;
  --fw-700: 700;

  /**
   * bayangan — cokelat gelap, bukan hitam netral, supaya tidak
   * terlihat kotor di atas base hangat
   */

  --shadow-1: -4px 8px 24px rgba(12, 8, 6, .35);
  --shadow-2: 0 16px 30px rgba(12, 8, 6, .35);
  --shadow-3: 0 16px 40px rgba(12, 8, 6, .40);
  --shadow-4: 0 25px 50px rgba(12, 8, 6, .25);
  --shadow-5: 0 24px 80px rgba(12, 8, 6, .45);

  /**
   * transisi
   */

  --transition-1: .25s ease;
  --transition-2: .5s ease-in-out;

}
```

- [ ] **Step 4: Ganti pemuatan font di `index.html`**

Ganti baris 23–25 (`<link rel="preconnect">` dan tautan Poppins) dengan:

```html
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Space+Grotesk:wght@500;700&display=swap" rel="stylesheet">
```

- [ ] **Step 5: Arahkan `body` ke font body yang baru**

Di `assets/css/style.css`, cari aturan `body` yang memakai `--ff-poppins` dan ganti menjadi `--ff-body`. Lalu hapus baris `--ff-poppins` kalau masih tersisa:

```bash
cd "D:/Claude/VCard/Mura Personal Portofolio" && sed -i 's/--ff-poppins/--ff-body/g' assets/css/style.css && grep -c 'ff-poppins' assets/css/style.css
```

Diharapkan: mencetak `0`.

- [ ] **Step 6: Lihat hasilnya di browser**

Buka `index.html`. Seluruh situs kini berwarna cokelat hangat dengan aksen karamel dan memakai Inter. Komponennya belum ditata ulang — itu tugas-tugas berikutnya. Yang dipastikan di sini: tidak ada teks yang hilang, tidak ada area yang jadi putih polos atau hitam pekat karena token yang salah nama.

Run: `node tools/check-invariants.mjs` — keenam pemeriksaan struktur tetap LOLOS.

- [ ] **Step 7: Commit**

```bash
git add assets/css/style.css index.html && git commit -m "feat: pasang token Espresso Bar dan tipografi baru"
```

---

### Task 3: Ikon SVG inline, lepas dari CDN

**Files:**
- Modify: `index.html` (sisipkan sprite setelah `<body>`, ganti semua `<ion-icon>`, hapus dua `<script>` unpkg di baris 1023–1024)
- Modify: `assets/css/style.css:209` (aturan `.icon-box ion-icon`)

**Interfaces:**
- Consumes: token dari Task 2.
- Produces: sprite `<symbol>` dengan 13 id — `i-ribbon`, `i-chevron-down`, `i-book`, `i-phone-portrait`, `i-paper-plane`, `i-mail`, `i-logo-linkedin`, `i-logo-instagram`, `i-logo-github`, `i-location`, `i-eye`, `i-close`, `i-calendar`. Tugas berikutnya memanggil ikon lewat `<svg class="icon"><use href="#i-nama"></use></svg>`.

- [ ] **Step 1: Sisipkan sprite tepat setelah `<body>`**

Tambahkan blok berikut sebagai elemen pertama di dalam `<body>` di `index.html`. Semua path memakai `stroke="currentColor"` atau `fill="currentColor"` supaya ikon otomatis mengikuti warna teks induknya.

```html
  <svg xmlns="http://www.w3.org/2000/svg" style="display:none" aria-hidden="true">
    <symbol id="i-chevron-down" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></symbol>
    <symbol id="i-mail" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m2 7 10 6 10-6"/></symbol>
    <symbol id="i-phone-portrait" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 19h2"/></symbol>
    <symbol id="i-calendar" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></symbol>
    <symbol id="i-location" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/></symbol>
    <symbol id="i-book" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5Z"/><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20"/></symbol>
    <symbol id="i-ribbon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="9" r="6"/><path d="m8.5 14.5-2 7 5.5-3 5.5 3-2-7"/></symbol>
    <symbol id="i-eye" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.8-7 10-7 10 7 10 7-3.8 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></symbol>
    <symbol id="i-close" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6L6 18"/></symbol>
    <symbol id="i-paper-plane" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13"/><path d="M22 2l-7 20-4-9-9-4Z"/></symbol>
    <symbol id="i-logo-github" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1.1-.8.1-.7.1-.7 1.2.1 1.9 1.2 1.9 1.2 1.1 1.9 2.9 1.3 3.6 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.4 5.3 18.4 5.6 18.4 5.6c.6 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .5Z"/></symbol>
    <symbol id="i-logo-linkedin" viewBox="0 0 24 24" fill="currentColor"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9h4v12H3zM10 9h3.8v1.7h.05c.53-.95 1.83-1.95 3.76-1.95 4.02 0 4.76 2.5 4.76 5.76V21h-4v-5.6c0-1.34-.03-3.06-1.9-3.06-1.9 0-2.19 1.46-2.19 2.96V21h-4z"/></symbol>
    <symbol id="i-logo-instagram" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="2.5" width="19" height="19" rx="5.5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.6" cy="6.4" r="1.2" fill="currentColor" stroke="none"/></symbol>
  </svg>
```

- [ ] **Step 2: Tambahkan kelas utilitas ikon**

Di `assets/css/style.css`, ganti aturan `.icon-box ion-icon` (baris 209) dengan:

```css
.icon,
.icon-box svg {
  width: 1em;
  height: 1em;
  display: block;
  flex: none;
}

.icon-box svg { width: 16px; height: 16px; }
```

- [ ] **Step 3: Ganti setiap `<ion-icon>` dengan `<use>`**

Di `index.html`, ganti tiap tag mengikuti pemetaan berikut. Perhatikan nama ion-icon berakhiran `-outline` sementara id symbol tidak.

| Tag lama | Pengganti |
|---|---|
| `<ion-icon name="chevron-down"></ion-icon>` | `<svg class="icon" aria-hidden="true"><use href="#i-chevron-down"></use></svg>` |
| `<ion-icon name="mail-outline"></ion-icon>` | `<svg class="icon" aria-hidden="true"><use href="#i-mail"></use></svg>` |
| `<ion-icon name="phone-portrait-outline"></ion-icon>` | `<svg class="icon" aria-hidden="true"><use href="#i-phone-portrait"></use></svg>` |
| `<ion-icon name="calendar-outline"></ion-icon>` | `<svg class="icon" aria-hidden="true"><use href="#i-calendar"></use></svg>` |
| `<ion-icon name="location-outline"></ion-icon>` | `<svg class="icon" aria-hidden="true"><use href="#i-location"></use></svg>` |
| `<ion-icon name="book-outline"></ion-icon>` | `<svg class="icon" aria-hidden="true"><use href="#i-book"></use></svg>` |
| `<ion-icon name="ribbon-outline"></ion-icon>` | `<svg class="icon" aria-hidden="true"><use href="#i-ribbon"></use></svg>` |
| `<ion-icon name="eye-outline"></ion-icon>` | `<svg class="icon" aria-hidden="true"><use href="#i-eye"></use></svg>` |
| `<ion-icon name="close-outline"></ion-icon>` | `<svg class="icon" aria-hidden="true"><use href="#i-close"></use></svg>` |
| `<ion-icon name="paper-plane"></ion-icon>` | `<svg class="icon" aria-hidden="true"><use href="#i-paper-plane"></use></svg>` |
| `<ion-icon name="logo-github"></ion-icon>` | `<svg class="icon" aria-hidden="true"><use href="#i-logo-github"></use></svg>` |
| `<ion-icon name="logo-linkedin"></ion-icon>` | `<svg class="icon" aria-hidden="true"><use href="#i-logo-linkedin"></use></svg>` |
| `<ion-icon name="logo-instagram"></ion-icon>` | `<svg class="icon" aria-hidden="true"><use href="#i-logo-instagram"></use></svg>` |

- [ ] **Step 4: Hapus dua script Ionicons**

Hapus baris 1023–1024 di `index.html`, yaitu kedua `<script>` yang menunjuk ke `unpkg.com`, beserta komentar `- ionicon link` di atasnya.

- [ ] **Step 5: Jalankan pemeriksa**

Run: `node tools/check-invariants.mjs`

Diharapkan: keluar dengan kode 0. **Semua** pemeriksaan LOLOS, termasuk "tidak ada ikon dari CDN eksternal", "tidak ada tag `<ion-icon>` tersisa", dan "setiap ikon punya symbol yang cocok".

- [ ] **Step 6: Buktikan ikon tetap muncul tanpa internet**

Buka `index.html` di browser, buka DevTools → Network → centang **Offline**, lalu muat ulang halaman. Semua ikon tetap tampil. Font akan jatuh ke fallback (Segoe UI) — itu wajar dan bukan kegagalan.

- [ ] **Step 7: Commit**

```bash
git add index.html assets/css/style.css && git commit -m "feat: ganti Ionicons CDN dengan sprite SVG inline"
```

---

### Task 4: Navbar, navigasi 4 tab, dan perbaikan bug

Tugas paling sensitif. Di sinilah permintaan utama pengguna — navbar di bawah saat mobile — bisa rusak kalau ceroboh.

**Files:**
- Modify: `assets/css/style.css:454-489` (blok `#NAVBAR`), `:1448-1452` (@580), `:1651` (@768), `:1773-1790` (@1024), `:303-306` (`main`)
- Modify: `index.html:168-200` (blok `<nav>`), blok `<article class="blog">` (baris 777–967)
- Modify: `assets/js/script.js:122-146` (navigasi)
- Create: `assets/partials/blog.html`

**Interfaces:**
- Consumes: token dari Task 2, sprite dari Task 3.
- Produces: navbar 4 tab dengan atribut `data-nav-target` pada tiap tombol yang nilainya cocok dengan `data-page` pada `<article>` pasangannya (`about`, `resume`, `portfolio`, `contact`).

- [ ] **Step 1: Pindahkan blok Blog ke berkas simpanan**

Potong seluruh blok `<article class="blog" data-page="blog"> … </article>` (baris 777–967) dari `index.html` dan simpan apa adanya sebagai berkas baru `assets/partials/blog.html`. Berkas ini tidak dimuat siapa pun; ia hanya arsip supaya markup dan gaya blog bisa dihidupkan lagi nanti tanpa menulis ulang. Seluruh CSS `.blog*` di `style.css` **tetap dibiarkan**.

- [ ] **Step 2: Tulis ulang blok `<nav>`**

Ganti `<nav class="navbar">` beserta isinya (baris 168–200) dengan:

```html
      <nav class="navbar">
        <ul class="navbar-list" role="tablist" aria-label="Navigasi halaman">

          <li class="navbar-item" role="presentation">
            <button class="navbar-link active" data-nav-link data-nav-target="about"
                    role="tab" aria-selected="true" aria-controls="page-about">About</button>
          </li>

          <li class="navbar-item" role="presentation">
            <button class="navbar-link" data-nav-link data-nav-target="resume"
                    role="tab" aria-selected="false" aria-controls="page-resume">Resume</button>
          </li>

          <li class="navbar-item" role="presentation">
            <button class="navbar-link" data-nav-link data-nav-target="portfolio"
                    role="tab" aria-selected="false" aria-controls="page-portfolio">Portfolio</button>
          </li>

          <li class="navbar-item" role="presentation">
            <button class="navbar-link" data-nav-link data-nav-target="contact"
                    role="tab" aria-selected="false" aria-controls="page-contact">Contact</button>
          </li>

        </ul>
      </nav>
```

- [ ] **Step 3: Tambahkan `id` dan `role` pada tiap `<article>`**

Empat `<article>` yang tersisa masing-masing diberi `id` dan `role` agar `aria-controls` di atas menunjuk ke sesuatu yang nyata:

```html
<article class="about active" data-page="about" id="page-about" role="tabpanel" tabindex="0">
<article class="resume" data-page="resume" id="page-resume" role="tabpanel" tabindex="0">
<article class="portfolio" data-page="portfolio" id="page-portfolio" role="tabpanel" tabindex="0">
<article class="contact" data-page="contact" id="page-contact" role="tabpanel" tabindex="0">
```

- [ ] **Step 4: Perbaiki bug navigasi di JavaScript**

Ganti seluruh blok navigasi di `assets/js/script.js` (baris 122 sampai akhir berkas) dengan:

```js
// page navigation variables
const navigationLinks = document.querySelectorAll("[data-nav-link]");
const pages = document.querySelectorAll("[data-page]");

// Versi lama memakai satu indeks `i` untuk dua koleksi berbeda, sehingga
// hanya bekerja selama jumlah tombol kebetulan sama dengan jumlah halaman.
// Versi ini mencocokkan lewat data-nav-target, jadi teks tombol boleh
// diganti dan jumlah halaman boleh berubah tanpa merusak navigasi.
const activatePage = function (target) {

  for (let i = 0; i < pages.length; i++) {
    pages[i].classList.toggle("active", pages[i].dataset.page === target);
  }

  for (let i = 0; i < navigationLinks.length; i++) {
    const isActive = navigationLinks[i].dataset.navTarget === target;
    navigationLinks[i].classList.toggle("active", isActive);
    navigationLinks[i].setAttribute("aria-selected", isActive ? "true" : "false");
  }

  window.scrollTo(0, 0);

}

for (let i = 0; i < navigationLinks.length; i++) {
  navigationLinks[i].addEventListener("click", function () {
    activatePage(this.dataset.navTarget);
  });
}
```

- [ ] **Step 5: Tulis ulang blok `#NAVBAR` di CSS**

Ganti baris 457–489 di `assets/css/style.css` dengan:

```css
.navbar {
  position: fixed;
  bottom: 0;
  left: 0;
  width: 100%;
  background: rgba(58, 40, 32, .85);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-top: 1px solid var(--border);
  border-radius: 14px 14px 0 0;
  box-shadow: var(--shadow-2);
  padding-bottom: env(safe-area-inset-bottom, 0px);
  z-index: 5;
}

.navbar-list {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  padding: 0 10px;
}

.navbar-link {
  position: relative;
  color: var(--text-muted);
  font-family: var(--ff-mono);
  font-size: 10px;
  font-weight: var(--fw-500);
  letter-spacing: .14em;
  text-transform: uppercase;
  padding: 18px 12px;
  transition: color var(--transition-1);
}

.navbar-link:hover,
.navbar-link:focus { color: var(--text-secondary); }

.navbar-link.active { color: var(--accent); }

/* Penanda aktif tidak boleh hanya berupa perbedaan warna — garis ini
   membuatnya tetap terbaca bagi pengguna dengan gangguan penglihatan warna. */
.navbar-link.active::after {
  content: "";
  position: absolute;
  top: 0;
  left: 12px;
  right: 12px;
  height: 2px;
  background: var(--accent);
  border-radius: 0 0 2px 2px;
}
```

- [ ] **Step 6: Setel ulang ruang aman di `main`**

Navbar baru lebih pendek dari sebelumnya. Ganti aturan `main` (baris 303–306):

```css
main {
  margin: 15px 12px;
  margin-bottom: 84px;
  min-width: 259px;
}
```

84px = tinggi navbar (18px padding × 2 + ~20px baris teks) ditambah jarak napas, dan menyisakan ruang untuk `safe-area-inset-bottom` di iPhone.

- [ ] **Step 7: Sesuaikan override di tiap breakpoint**

Di `@media (min-width: 580px)` ganti `.navbar { border-radius: 20px 20px 0 0; }` menjadi:

```css
  .navbar { border-radius: 18px 18px 0 0; }

  .navbar-list { gap: 8px; }

  .navbar-link { font-size: 11px; }
```

Di `@media (min-width: 768px)` ganti `.navbar-link { --fs-8: 15px; }` menjadi:

```css
  .navbar-link { font-size: 12px; }
```

Di `@media (min-width: 1024px)` ganti blok `.navbar` dan `.navbar-list` dengan:

```css
  .navbar {
    position: absolute;
    bottom: auto;
    top: 0;
    left: auto;
    right: 0;
    width: max-content;
    background: transparent;
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
    border: none;
    border-radius: 0 18px;
    padding: 0 10px;
    padding-bottom: 0;
    box-shadow: none;
  }

  .navbar-list {
    gap: 20px;
    padding: 0 15px;
  }

  .navbar-link { padding: 20px 3px; }

  /* Di desktop penandanya garis bawah, bukan garis atas. */
  .navbar-link.active::after {
    top: auto;
    bottom: 14px;
    left: 0;
    right: 0;
    height: 1.5px;
    border-radius: 2px;
  }
```

- [ ] **Step 8: Jalankan pemeriksa**

Run: `node tools/check-invariants.mjs`

Diharapkan: keluar dengan kode 0, semua LOLOS. Khususnya "jumlah tombol navbar sama dengan jumlah halaman" harus melaporkan **4 tombol vs 4 halaman** — kalau ia menyebut angka lain, blok blog belum terpotong bersih atau ada tombol yang tertinggal.

- [ ] **Step 9: Verifikasi perilaku navbar di browser**

Buka `index.html`, gunakan DevTools device toolbar dan periksa pada tiap lebar berikut:

| Lebar | Yang harus terlihat |
|---|---|
| 360px | Navbar menempel di bawah layar, 4 label monospace, tab aktif punya garis karamel di atasnya |
| 450px | Sama, tetap di bawah |
| 580px | Sama, radius sedikit lebih besar |
| 768px | Sama, teks sedikit lebih besar |
| 1024px | Navbar **pindah** ke pojok kanan atas kartu, penanda aktif jadi garis bawah |
| 1250px | Sidebar jadi dua kolom di kiri dan menempel saat digulir, navbar tetap di kanan atas |
| 1440px | Sama seperti 1250px |

Lalu gulir sampai bawah pada lebar 360px: konten terakhir tidak boleh tertutup navbar.

Klik keempat tab: halaman berganti dan penanda aktif berpindah mengikuti.

- [ ] **Step 10: Commit**

```bash
git add index.html assets/css/style.css assets/js/script.js assets/partials/blog.html && git commit -m "feat: navbar Espresso Bar, 4 tab, perbaikan bug navigasi"
```

---

### Task 5: Kartu konten dan sidebar

**Files:**
- Modify: `assets/css/style.css:168-296` (blok `#REUSED STYLE`), `:314-450` (blok `#SIDEBAR`)

**Interfaces:**
- Consumes: token dari Task 2, ikon dari Task 3.
- Produces: kelas `.eyebrow` yang dipakai Task 6, 7, dan 8 untuk kepala seksi.

- [ ] **Step 1: Sederhanakan kartu dan tambahkan kelas eyebrow**

Template memakai trik border-gradient berlapis (`.sidebar, article` dengan `::before`) yang hasilnya samar dan sulit disetel. Ganti aturan `.sidebar, article` (baris 168–176) dengan border solid:

```css
.sidebar,
article {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 18px;
  padding: 15px;
  box-shadow: var(--shadow-1);
  z-index: 1;
}
```

Tambahkan tepat setelahnya:

```css
/* Eyebrow bernomor — dipakai di kepala tiap seksi. */
.eyebrow {
  display: block;
  font-family: var(--ff-mono);
  font-size: var(--fs-label);
  font-weight: var(--fw-500);
  letter-spacing: .14em;
  text-transform: uppercase;
  color: var(--accent);
  margin-bottom: 6px;
}
```

- [ ] **Step 2: Perbarui judul dan garis bawah judul**

Ganti aturan `.h2, .h3, .h4, .h5` (baris 223–229) dan `.article-title` beserta `::after` (baris 242–256):

```css
.h2,
.h3,
.h4,
.h5 {
  font-family: var(--ff-display);
  color: var(--text);
  text-transform: capitalize;
  letter-spacing: -.02em;
}

.h2 { font-size: var(--fs-1); font-weight: var(--fw-700); }

.h3 { font-size: var(--fs-2); font-weight: var(--fw-500); }

.h4 { font-size: var(--fs-4); font-weight: var(--fw-500); }

.h5 {
  font-size: var(--fs-7);
  font-weight: var(--fw-500);
}

.article-title {
  position: relative;
  font-size: var(--fs-display);
  font-weight: var(--fw-700);
  line-height: 1.1;
  padding-bottom: 12px;
  margin-bottom: 24px;
}

.article-title::after {
  content: "";
  position: absolute;
  bottom: 0;
  left: 0;
  width: 30px;
  height: 2px;
  background: var(--accent);
  border-radius: 2px;
}
```

- [ ] **Step 3: Tata ulang sidebar**

Ganti aturan-aturan berikut di blok `#SIDEBAR`:

```css
.avatar-box {
  background: linear-gradient(145deg, var(--latte), var(--caramel));
  border-radius: 14px;
}

.info-content .name {
  font-family: var(--ff-display);
  color: var(--text);
  font-size: var(--fs-3);
  font-weight: var(--fw-700);
  letter-spacing: -.02em;
  margin-bottom: 10px;
}

.info-content .title {
  color: var(--accent);
  background: rgba(196, 138, 90, .14);
  font-family: var(--ff-mono);
  font-size: var(--fs-label);
  font-weight: var(--fw-400);
  letter-spacing: .1em;
  text-transform: uppercase;
  width: max-content;
  padding: 4px 12px;
  border-radius: 20px;
}

.contact-title {
  color: var(--text-muted);
  font-family: var(--ff-mono);
  font-size: var(--fs-8);
  letter-spacing: .1em;
  text-transform: uppercase;
  margin-bottom: 2px;
}

.contact-info :is(.contact-link, time, address) {
  color: var(--text);
  font-size: var(--fs-7);
}

.social-item .social-link {
  color: var(--text-muted);
  font-size: 18px;
  transition: color var(--transition-1);
}

.social-item .social-link:hover { color: var(--accent); }
```

- [ ] **Step 4: Tata ulang tombol Show Contacts**

Tombol ini memakai gradien kuning template. Ganti aturan `.info_more-btn` dan turunannya:

```css
.info_more-btn {
  position: absolute;
  top: -15px;
  right: -15px;
  border-radius: 0 15px;
  font-size: 13px;
  color: var(--accent);
  background: var(--surface-raised);
  padding: 10px;
  box-shadow: var(--shadow-2);
  transition: var(--transition-1);
  z-index: 1;
}

.info_more-btn:hover,
.info_more-btn:focus-visible {
  background: var(--accent);
  color: var(--text-on-accent);
}

.info_more-btn span { display: none; }
```

Kalau aturan `.info_more-btn::before` masih ada, hapus — lapisan gradiennya tidak dipakai lagi.

- [ ] **Step 5: Verifikasi di browser**

Muat ulang `index.html` pada lebar 360px dan 1440px:
- Avatar berlatar gradien Latte→Caramel dengan sudut membulat 14px
- Nama memakai Space Grotesk yang tebal
- Jabatan berupa pill monospace karamel
- Label kontak (EMAIL, PHONE, dan seterusnya) monospace kecil dan redup
- Tombol Show Contacts membuka dan menutup daftar kontak di mobile
- Ikon sosial berubah jadi karamel saat disentuh kursor

Run: `node tools/check-invariants.mjs` — semua LOLOS.

- [ ] **Step 6: Commit**

```bash
git add assets/css/style.css && git commit -m "feat: tata ulang kartu konten dan sidebar"
```

---

### Task 6: Halaman About

**Files:**
- Modify: `index.html` (kepala seksi di dalam `<article class="about">`)
- Modify: `assets/css/style.css:495-825` (blok `#ABOUT`)

**Interfaces:**
- Consumes: kelas `.eyebrow` dari Task 5.
- Produces: pola kepala seksi bernomor yang diulang di Task 7 dan 8.

- [ ] **Step 1: Tambahkan eyebrow bernomor pada tiap kepala seksi**

Di dalam `<article class="about">`, sisipkan `<span class="eyebrow">` tepat sebelum tiap `<h3>`:

```html
<span class="eyebrow">01 — What I do</span>
<h3 class="h3 service-title">What i'm doing</h3>
```

```html
<span class="eyebrow">02 — Recognition</span>
<h3 class="h3 testimonials-title">Certificate of Appreciation</h3>
```

```html
<span class="eyebrow">03 — Partners</span>
<h3 class="h3 clients-title">Collaborating Parties</h3>
```

- [ ] **Step 2: Tata ulang kartu layanan**

Ganti aturan `.service-item` di blok `#ABOUT`:

```css
.service-item {
  position: relative;
  display: flex;
  justify-content: flex-start;
  align-items: flex-start;
  gap: 18px;
  background: var(--surface-sunken);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 20px;
  box-shadow: var(--shadow-2);
  transition: transform var(--transition-1), border-color var(--transition-1);
}

.service-item:hover {
  transform: translateY(-2px);
  border-color: var(--accent);
}

.service-icon-box { margin-bottom: 10px; }

.service-icon-box img { margin: auto; }

.service-item-title { margin-bottom: 7px; }

.service-item-text {
  color: var(--text-muted);
  font-size: var(--fs-6);
  font-weight: var(--fw-300);
  line-height: 1.6;
}
```

- [ ] **Step 3: Tata ulang kartu sertifikat**

Blok `.testimonials` dipakai untuk sertifikat. Ganti aturan kartunya:

```css
.testimonials-item {
  min-width: 100%;
  scroll-snap-align: center;
}

.content-card {
  position: relative;
  background: var(--surface-sunken);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 30px 15px 25px;
  box-shadow: var(--shadow-2);
  cursor: pointer;
  transition: border-color var(--transition-1);
}

.content-card:hover { border-color: var(--accent); }

.testimonials-item-title {
  margin-bottom: 7px;
  font-family: var(--ff-display);
}

.testimonials-text {
  color: var(--text-muted);
  font-size: var(--fs-6);
  font-weight: var(--fw-300);
  line-height: 1.6;
}
```

Kalau aturan `.content-card::before` masih ada (lapisan border-gradient template), hapus.

- [ ] **Step 4: Tata ulang daftar klien**

```css
.clients-item img {
  filter: grayscale(1) brightness(1.4);
  opacity: .55;
  transition: var(--transition-1);
}

.clients-item img:hover {
  filter: none;
  opacity: 1;
}
```

- [ ] **Step 5: Verifikasi di browser**

Muat ulang dan buka tab About pada lebar 360px dan 1440px:
- Tiap seksi punya eyebrow monospace karamel bernomor di atas judulnya
- Kartu layanan naik sedikit dan bordernya jadi karamel saat kursor lewat
- Kartu sertifikat bisa digeser mendatar di mobile
- Logo klien abu-abu dan menjadi berwarna saat kursor lewat

Run: `node tools/check-invariants.mjs` — semua LOLOS.

- [ ] **Step 6: Commit**

```bash
git add index.html assets/css/style.css && git commit -m "feat: tata ulang halaman About"
```

---

### Task 7: Halaman Resume

**Files:**
- Modify: `index.html` (kepala seksi di dalam `<article class="resume">`)
- Modify: `assets/css/style.css:826-946` (blok `#RESUME`)

**Interfaces:**
- Consumes: kelas `.eyebrow` dari Task 5.
- Produces: tidak ada yang dipakai tugas lain.

- [ ] **Step 1: Tambahkan eyebrow pada kepala seksi**

```html
<span class="eyebrow">01 — Education</span>
<h3 class="h3">Education</h3>
```

```html
<span class="eyebrow">02 — Experience</span>
<h3 class="h3">Experience</h3>
```

```html
<span class="eyebrow">03 — Toolkit</span>
<h3 class="h3 skills-title">My skills</h3>
```

- [ ] **Step 2: Tata ulang timeline**

Di sinilah Mocha akhirnya dipakai — sebagai garis, bukan teks:

```css
.timeline-list {
  font-size: var(--fs-6);
  margin-left: 45px;
}

.timeline-item { position: relative; }

.timeline-item:not(:last-child) { margin-bottom: 20px; }

.timeline-item-title {
  font-family: var(--ff-display);
  font-size: var(--fs-6);
  font-weight: var(--fw-500);
  line-height: 1.3;
  margin-bottom: 7px;
}

.timeline-list span {
  color: var(--text-muted);
  font-family: var(--ff-mono);
  font-size: var(--fs-7);
  font-weight: var(--fw-400);
  line-height: 1.6;
}

.timeline-item:not(:last-child)::before {
  content: "";
  position: absolute;
  top: -25px;
  left: -30px;
  width: 1px;
  height: calc(100% + 50px);
  background: var(--structure);
}

.timeline-item::after {
  content: "";
  position: absolute;
  top: 5px;
  left: -33px;
  height: 7px;
  width: 7px;
  background: var(--accent);
  border-radius: 50%;
  box-shadow: 0 0 0 4px var(--surface);
}

.timeline-text {
  color: var(--text-muted);
  font-size: var(--fs-6);
  font-weight: var(--fw-300);
  line-height: 1.6;
}

.timeline-text p { margin-bottom: 8px; }

.timeline-text ul {
  list-style: disc;
  padding-left: 20px;
  margin-bottom: 8px;
}

.timeline-text ul li { margin-bottom: 4px; }
```

- [ ] **Step 3: Tata ulang bar skill**

```css
.skills-item:not(:last-child) { margin-bottom: 15px; }

.skill .title-wrapper {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-bottom: 8px;
}

.skill .title-wrapper data {
  color: var(--text-muted);
  font-family: var(--ff-mono);
  font-size: var(--fs-7);
}

.skill-progress-bg {
  background: var(--surface-raised);
  width: 100%;
  height: 8px;
  border-radius: 10px;
}

.skill-progress-fill {
  background: var(--text-gradient-accent);
  height: 100%;
  border-radius: inherit;
}
```

- [ ] **Step 4: Verifikasi di browser**

Buka tab Resume pada lebar 360px dan 1440px:
- Garis vertikal timeline berwarna Mocha, titiknya karamel dengan cincin gelap
- Tahun ditulis dengan monospace
- Judul posisi memakai Space Grotesk
- Bar skill terisi gradien Latte→Caramel
- **Periksa khusus:** tidak ada teks apa pun berwarna Mocha `#6B4A3A`. Kalau ada, itu melanggar aturan kontras di Global Constraints

Run: `node tools/check-invariants.mjs` — semua LOLOS.

- [ ] **Step 5: Commit**

```bash
git add index.html assets/css/style.css && git commit -m "feat: tata ulang halaman Resume"
```

---

### Task 8: Halaman Portfolio

**Files:**
- Modify: `assets/css/style.css:947-1105` (blok `#PORTFOLIO`)

**Interfaces:**
- Consumes: token dari Task 2, ikon `#i-eye` dan `#i-chevron-down` dari Task 3.
- Produces: tidak ada yang dipakai tugas lain.

- [ ] **Step 1: Tata ulang tombol filter**

```css
.filter-list {
  display: none;
  justify-content: flex-start;
  align-items: center;
  gap: 10px;
  padding-left: 5px;
  margin-bottom: 30px;
}

.filter-item button {
  color: var(--text-muted);
  background: var(--surface-sunken);
  border: 1px solid var(--border);
  font-family: var(--ff-mono);
  font-size: var(--fs-label);
  letter-spacing: .08em;
  text-transform: uppercase;
  padding: 7px 14px;
  border-radius: 20px;
  transition: var(--transition-1);
}

.filter-item button:hover {
  color: var(--text-secondary);
  border-color: var(--accent-dim);
}

.filter-item button.active {
  color: var(--text-on-accent);
  background: var(--accent);
  border-color: var(--accent);
}
```

- [ ] **Step 2: Tata ulang dropdown filter untuk mobile**

```css
.filter-select {
  background: var(--surface-sunken);
  color: var(--text-secondary);
  border: 1px solid var(--border);
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  padding: 12px 16px;
  border-radius: 14px;
  font-family: var(--ff-mono);
  font-size: var(--fs-7);
}

.filter-select.active .select-icon { transform: rotate(.5turn); }

.select-list {
  background: var(--surface-sunken);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 6px;
}

.select-item button {
  color: var(--text-muted);
  font-family: var(--ff-mono);
  font-size: var(--fs-7);
  text-transform: uppercase;
  letter-spacing: .06em;
  width: 100%;
  padding: 8px 10px;
  border-radius: 8px;
  transition: var(--transition-1);
}

.select-item button:hover {
  color: var(--text);
  background: var(--surface-raised);
}
```

- [ ] **Step 3: Tata ulang kartu proyek**

```css
.project-img {
  position: relative;
  width: 100%;
  height: 200px;
  border-radius: 14px;
  overflow: hidden;
  margin-bottom: 15px;
}

.project-img::before {
  content: "";
  position: absolute;
  inset: 0;
  background: var(--caramel);
  opacity: 0;
  z-index: 1;
  transition: var(--transition-1);
}

.project-item > a:is(:hover, :focus-visible) .project-img::before { opacity: .85; }

.project-item-icon-box {
  --scale: .8;
  background: var(--surface-raised);
  color: var(--accent);
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%) scale(var(--scale));
  font-size: 20px;
  padding: 18px;
  border-radius: 12px;
  opacity: 0;
  z-index: 1;
  transition: var(--transition-1);
}

.project-item > a:is(:hover, :focus-visible) .project-item-icon-box {
  --scale: 1;
  opacity: 1;
}

.project-img img { transition: var(--transition-2); }

.project-item > a:is(:hover, :focus-visible) img { transform: scale(1.1); }

.project-title {
  font-family: var(--ff-display);
  color: var(--text);
  font-size: var(--fs-5);
  font-weight: var(--fw-500);
  text-transform: capitalize;
  line-height: 1.3;
  margin-left: 10px;
}

.project-category {
  color: var(--text-muted);
  font-family: var(--ff-mono);
  font-size: var(--fs-label);
  letter-spacing: .08em;
  text-transform: uppercase;
  margin-left: 10px;
}
```

- [ ] **Step 4: Verifikasi di browser**

Buka tab Portfolio pada lebar 360px dan 1440px:
- Di mobile yang tampil dropdown, di ≥768px yang tampil deretan pill
- Pill aktif berlatar karamel dengan teks espresso
- Saat kursor melewati kartu proyek: gambar membesar sedikit, lapisan karamel muncul, ikon mata muncul di tengah
- Klik "Web Development" lalu "All": penyaringan bekerja di kedua arah

**Catatan yang sudah diketahui:** memilih "Social Media Design" akan menampilkan area kosong karena belum ada proyek berkategori itu. Ini tercatat di spec §10 sebagai di luar cakupan — jangan diperbaiki di sini, cukup pastikan tidak error di konsol.

Run: `node tools/check-invariants.mjs` — semua LOLOS.

- [ ] **Step 5: Commit**

```bash
git add assets/css/style.css && git commit -m "feat: tata ulang halaman Portfolio"
```

---

### Task 9: Halaman Contact dan penyambungan Web3Forms

**Files:**
- Modify: `index.html:969-1008` (blok `<article class="contact">`)
- Modify: `assets/css/style.css:1194-1300` (blok `#CONTACT`)
- Modify: `assets/js/script.js` (bagian form)

**Interfaces:**
- Consumes: token dari Task 2, kelas `.eyebrow` dari Task 5.
- Produces: elemen `[data-form-status]` yang menampilkan hasil pengiriman.

- [ ] **Step 1: Tambahkan eyebrow dan medan Web3Forms**

Di dalam `<article class="contact">`, tambahkan eyebrow sebelum judul form:

```html
<span class="eyebrow">01 — Get in touch</span>
<h3 class="h3 form-title">Contact Form</h3>
```

Ganti tag pembuka form (baris 985) dan tambahkan tiga medan tersembunyi tepat setelahnya:

```html
        <form action="https://api.web3forms.com/submit" method="POST" class="form" data-form>

          <input type="hidden" name="access_key" value="GANTI_DENGAN_ACCESS_KEY">
          <input type="hidden" name="subject" value="Pesan baru dari situs portofolio">
          <input type="checkbox" name="botcheck" style="display:none" tabindex="-1" autocomplete="off">
```

`GANTI_DENGAN_ACCESS_KEY` diisi kunci gratis dari web3forms.com. Langkah 4 memastikan form tidak gagal diam-diam selama kunci itu belum ada.

- [ ] **Step 2: Tambahkan tempat pesan status**

Tepat setelah `<button class="form-btn" ... data-form-btn>` dan sebelum `</form>`:

```html
          <p class="form-status" data-form-status role="status" aria-live="polite"></p>
```

- [ ] **Step 3: Tata ulang tampilan form**

```css
.contact-form { margin-bottom: 10px; }

.form-title { margin-bottom: 20px; }

.input-wrapper {
  display: grid;
  grid-template-columns: 1fr;
  gap: 25px;
  margin-bottom: 25px;
}

.form-input {
  color: var(--text);
  background: var(--surface-sunken);
  font-size: var(--fs-6);
  font-family: var(--ff-body);
  border: 1px solid var(--border);
  padding: 13px 20px;
  border-radius: 14px;
  outline: none;
  transition: var(--transition-1);
}

.form-input::placeholder {
  font-weight: var(--fw-500);
  color: var(--text-muted);
}

.form-input:focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px rgba(196, 138, 90, .18);
}

.form-input:focus:invalid { border-color: var(--danger); }

textarea.form-input {
  min-height: 100px;
  height: 120px;
  max-height: 200px;
  resize: vertical;
  margin-bottom: 25px;
}

.form-btn {
  position: relative;
  width: 100%;
  background: var(--accent);
  color: var(--text-on-accent);
  font-family: var(--ff-display);
  font-size: var(--fs-6);
  font-weight: var(--fw-500);
  text-transform: capitalize;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 10px;
  padding: 13px 20px;
  border-radius: 14px;
  transition: var(--transition-1);
}

.form-btn:not(:disabled):hover { background: var(--latte); }

.form-btn:disabled {
  background: var(--surface-raised);
  color: var(--text-muted);
  cursor: not-allowed;
}

.form-status {
  margin-top: 14px;
  font-family: var(--ff-mono);
  font-size: var(--fs-7);
  text-align: center;
  min-height: 1.4em;
}

.form-status.is-ok { color: var(--accent); }

.form-status.is-error { color: var(--danger); }
```

- [ ] **Step 4: Kirim lewat fetch, bukan pindah halaman**

Ganti bagian form di `assets/js/script.js` (blok yang dimulai dari `// contact form variables`) dengan:

```js
// contact form variables
const form = document.querySelector("[data-form]");
const formInputs = document.querySelectorAll("[data-form-input]");
const formBtn = document.querySelector("[data-form-btn]");
const formStatus = document.querySelector("[data-form-status]");

// add event to all form input field
for (let i = 0; i < formInputs.length; i++) {
  formInputs[i].addEventListener("input", function () {
    if (form.checkValidity()) {
      formBtn.removeAttribute("disabled");
    } else {
      formBtn.setAttribute("disabled", "");
    }
  });
}

const setStatus = function (message, kind) {
  formStatus.textContent = message;
  formStatus.classList.remove("is-ok", "is-error");
  if (kind) formStatus.classList.add(kind);
}

form.addEventListener("submit", async function (event) {

  event.preventDefault();

  const accessKey = form.querySelector('[name="access_key"]').value;

  // Lebih baik berkata jujur daripada gagal diam-diam.
  if (!accessKey || accessKey === "GANTI_DENGAN_ACCESS_KEY") {
    setStatus("This form is not active yet. Please reach out via email or LinkedIn.", "is-error");
    return;
  }

  formBtn.setAttribute("disabled", "");
  setStatus("Sending...", null);

  try {
    const response = await fetch(form.action, {
      method: "POST",
      headers: { "Accept": "application/json" },
      body: new FormData(form)
    });

    if (response.ok) {
      setStatus("Thank you — your message has been sent.", "is-ok");
      form.reset();
    } else {
      setStatus("Message could not be sent. Please try again or reach out via email.", "is-error");
      formBtn.removeAttribute("disabled");
    }
  } catch (error) {
    setStatus("No connection. Please try again later.", "is-error");
    formBtn.removeAttribute("disabled");
  }

});
```

- [ ] **Step 5: Verifikasi di browser**

Buka tab Contact:
- Tombol Send mati selama medan wajib masih kosong
- Isi ketiga medan dengan benar → tombol menyala
- Klik Send **tanpa access key terpasang** → muncul pesan "This form is not active yet..." berwarna merah, halaman **tidak** berpindah
- Klik salah satu medan → border jadi karamel dengan cincin lembut
- Isi email dengan format salah lalu klik keluar → border jadi merah

- [ ] **Step 6: Commit**

```bash
git add index.html assets/css/style.css assets/js/script.js && git commit -m "feat: tata ulang halaman Contact dan sambungkan Web3Forms"
```

---

### Task 10: Modal sertifikat dan aksesibilitas menyeluruh

**Files:**
- Modify: `assets/css/style.css` (blok `#certificate-modal`, dan tambahan global di akhir blok `#RESET`)
- Modify: `assets/js/script.js` (bagian modal sertifikat)
- Modify: `index.html` (atribut ARIA pada modal dan tombol sidebar)

**Interfaces:**
- Consumes: token dari Task 2, ikon `#i-close` dari Task 3.
- Produces: tidak ada yang dipakai tugas lain.

- [ ] **Step 1: Tambahkan gaya fokus dan penghormatan pada preferensi gerak**

Sisipkan di akhir blok `#RESET` di `assets/css/style.css`:

```css
/* Cincin fokus yang selalu terlihat, di atas latar apa pun. */
:where(a, button, input, textarea, [tabindex]):focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 3px;
  border-radius: 4px;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: .01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: .01ms !important;
    scroll-behavior: auto !important;
  }

  .project-item > a:is(:hover, :focus-visible) img { transform: none; }
  .service-item:hover { transform: none; }
}
```

- [ ] **Step 2: Perbarui tampilan modal**

```css
.cert-overlay {
  position: fixed;
  inset: 0;
  background: rgba(23, 16, 13, .85);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  opacity: 0;
  visibility: hidden;
  transition: var(--transition-1);
  z-index: 1;
}

.cert-overlay.active {
  opacity: 1;
  visibility: visible;
}

.cert-modal {
  background: var(--surface);
  position: relative;
  padding: 48px 16px 16px;
  margin: 15px 12px;
  border: 1px solid var(--border);
  border-radius: 18px;
  box-shadow: var(--shadow-5);
  transform: scale(1.1);
  opacity: 0;
  transition: var(--transition-1);
  z-index: 2;
  max-width: min(750px, 92vw);
  overflow: auto;
  max-height: 90vh;
}

.cert-modal-close-btn {
  position: absolute;
  top: 12px;
  right: 12px;
  background: var(--surface-raised);
  color: var(--accent);
  font-size: 18px;
  padding: 8px;
  border-radius: 10px;
  opacity: .9;
  transition: var(--transition-1);
}

.cert-modal-close-btn:hover,
.cert-modal-close-btn:focus-visible {
  background: var(--accent);
  color: var(--text-on-accent);
  opacity: 1;
}
```

- [ ] **Step 3: Tambahkan atribut ARIA pada modal dan tombol sidebar**

Pada `<div class="cert-modal" ...>` di `index.html` tambahkan:

```html
role="dialog" aria-modal="true" aria-label="Pratinjau sertifikat"
```

Pada tombol sidebar tambahkan `aria-expanded="false"`:

```html
<button class="info_more-btn" data-sidebar-btn aria-expanded="false">
```

- [ ] **Step 4: Tambahkan Esc, jebakan fokus, dan pengembalian fokus**

Ganti bagian modal sertifikat di `assets/js/script.js` dengan:

```js
// certificate modal variables
const certModalContainer = document.querySelector("[data-cert-modal-container]");
const certModal = certModalContainer.querySelector(".cert-modal");
const certModalCloseBtn = document.querySelector("[data-cert-modal-close-btn]");
const certOverlay = document.querySelector("[data-cert-overlay]");
const certModalImg = document.querySelector("[data-cert-modal-img]");
const viewCredentialBtns = document.querySelectorAll("[data-view-credential]");

// Tombol yang membuka modal, supaya fokus bisa dikembalikan ke sana.
let certLastFocused = null;

const openCertModal = function (trigger) {
  certLastFocused = trigger;
  certModalContainer.classList.add("active");
  certOverlay.classList.add("active");
  certModalCloseBtn.focus();
}

const closeCertModal = function () {
  certModalContainer.classList.remove("active");
  certOverlay.classList.remove("active");
  if (certLastFocused) {
    certLastFocused.focus();
    certLastFocused = null;
  }
}

for (let i = 0; i < viewCredentialBtns.length; i++) {
  viewCredentialBtns[i].addEventListener("click", function () {
    certModalImg.src = this.dataset.certImg;
    openCertModal(this);
  });
}

certModalCloseBtn.addEventListener("click", closeCertModal);
certOverlay.addEventListener("click", closeCertModal);

// Esc menutup, Tab tetap berputar di dalam modal selama ia terbuka.
document.addEventListener("keydown", function (event) {

  if (!certModalContainer.classList.contains("active")) return;

  if (event.key === "Escape") {
    closeCertModal();
    return;
  }

  if (event.key !== "Tab") return;

  const focusables = certModal.querySelectorAll(
    'a[href], button:not([disabled]), input, textarea, [tabindex]:not([tabindex="-1"])'
  );
  if (!focusables.length) return;

  const first = focusables[0];
  const last = focusables[focusables.length - 1];

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }

});
```

- [ ] **Step 5: Sinkronkan `aria-expanded` pada tombol sidebar**

Ganti bagian sidebar di `assets/js/script.js`:

```js
// sidebar variables
const sidebar = document.querySelector("[data-sidebar]");
const sidebarBtn = document.querySelector("[data-sidebar-btn]");

sidebarBtn.addEventListener("click", function () {
  const isOpen = sidebar.classList.toggle("active");
  this.setAttribute("aria-expanded", isOpen ? "true" : "false");
});
```

- [ ] **Step 6: Verifikasi dengan keyboard saja**

Muat ulang halaman dan **jangan sentuh mouse**:
- Tekan Tab berulang kali: cincin karamel selalu terlihat di setiap elemen yang bisa difokus
- Tab ke tombol "View Credential", tekan Enter: modal terbuka dan fokus pindah ke tombol tutup
- Tekan Tab berkali-kali: fokus tidak pernah keluar dari modal
- Tekan Esc: modal tertutup dan fokus kembali ke tombol "View Credential" tadi
- Di lebar 360px, Tab ke tombol Show Contacts lalu Enter: periksa di DevTools bahwa `aria-expanded` berubah menjadi `true`

Lalu di DevTools → Rendering → **Emulate prefers-reduced-motion: reduce**, muat ulang: kartu tidak lagi bergerak saat kursor lewat.

- [ ] **Step 7: Commit**

```bash
git add index.html assets/css/style.css assets/js/script.js && git commit -m "feat: modal sertifikat dan perbaikan aksesibilitas"
```

---

### Task 11: Metadata, SEO, dan gambar pratinjau

**Files:**
- Modify: `index.html:1-26` (blok `<head>`)
- Create: `tools/og-image.html`
- Create: `assets/images/og-image.jpg`

**Interfaces:**
- Consumes: palet dari Task 2.
- Produces: tidak ada yang dipakai tugas lain.

- [ ] **Step 1: Tulis ulang `<head>`**

**Biarkan `<html lang="en">` apa adanya — jangan diubah.** Versi awal rencana ini menyuruh menggantinya menjadi `lang="id"`. Itu keliru: seluruh isi situs berbahasa Inggris tanpa kecuali (About, timeline resume, label form, teks tombol). Mengubahnya akan membuat pembaca layar melafalkan teks Inggris memakai aturan bunyi Indonesia — memasang cacat aksesibilitas ke halaman yang tadinya benar.

Ganti isi `<head>` dari `<title>` sampai sebelum tautan CSS dengan:

```html
  <title>Adji Ramdhan — Business Analyst</title>
  <meta name="description" content="Portfolio and resume of Adji Ramdhan, Business Analyst. Discovery, problem validation, feature prioritization, and solution design.">
  <link rel="canonical" href="https://GANTI-DENGAN-DOMAIN-KAMU/">

  <meta property="og:type" content="profile">
  <meta property="og:title" content="Adji Ramdhan — Business Analyst">
  <meta property="og:description" content="Portfolio and resume of Adji Ramdhan, Business Analyst.">
  <meta property="og:url" content="https://GANTI-DENGAN-DOMAIN-KAMU/">
  <meta property="og:image" content="https://GANTI-DENGAN-DOMAIN-KAMU/assets/images/og-image.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:locale" content="en_US">

  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="Adji Ramdhan — Business Analyst">
  <meta name="twitter:description" content="Portfolio and resume of Adji Ramdhan, Business Analyst.">
  <meta name="twitter:image" content="https://GANTI-DENGAN-DOMAIN-KAMU/assets/images/og-image.jpg">

  <meta name="theme-color" content="#2B1D17">
```

`GANTI-DENGAN-DOMAIN-KAMU` diisi domain sebenarnya saat situs sudah tayang. Open Graph mensyaratkan URL absolut — path relatif tidak akan bekerja saat ditempel di WhatsApp atau LinkedIn.

- [ ] **Step 2: Tambahkan JSON-LD sebelum `</head>`**

```html
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "Person",
    "name": "Adji Ramdhan",
    "jobTitle": "Business Analyst",
    "url": "https://GANTI-DENGAN-DOMAIN-KAMU/",
    "sameAs": [
      "https://github.com/bandung2022/",
      "https://www.linkedin.com/in/adji-ramdhan-b43515378/",
      "https://www.instagram.com/mura.mane/"
    ]
  }
  </script>
```

- [ ] **Step 3: Buat rancangan gambar pratinjau**

Berkas baru `tools/og-image.html`, berukuran persis 1200×630:

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400&family=JetBrains+Mono:wght@500&family=Space+Grotesk:wght@700&display=swap" rel="stylesheet">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { width: 1200px; height: 630px; background: #17100D; display: flex;
         align-items: center; gap: 60px; padding: 0 90px; overflow: hidden; }
  .badge { width: 180px; height: 180px; border-radius: 46px; flex: none;
           background: linear-gradient(145deg, #E7D6C1, #C48A5A); }
  .eyebrow { font-family: 'JetBrains Mono', monospace; font-size: 22px; letter-spacing: .18em;
             text-transform: uppercase; color: #C48A5A; margin-bottom: 18px; }
  h1 { font-family: 'Space Grotesk', sans-serif; font-size: 82px; font-weight: 700;
       letter-spacing: -.03em; color: #FAF6F0; line-height: 1; margin-bottom: 22px; }
  p { font-family: 'Inter', sans-serif; font-size: 27px; color: #A98D7B; }
  .rule { width: 84px; height: 4px; background: #C48A5A; border-radius: 4px; margin: 30px 0 0; }
</style>
</head>
<body>
  <div class="badge"></div>
  <div>
    <div class="eyebrow">Portfolio &amp; Resume</div>
    <h1>Adji Ramdhan</h1>
    <p>Business Analyst</p>
    <div class="rule"></div>
  </div>
</body>
</html>
```

- [ ] **Step 4: Tangkap jadi gambar**

Buka `tools/og-image.html` di browser, atur zoom ke 100%, lalu tangkap area 1200×630 lewat DevTools: buka Command Palette (Ctrl+Shift+P) → ketik "screenshot" → pilih **Capture node screenshot** dengan elemen `<body>` terpilih di panel Elements. Simpan hasilnya sebagai `assets/images/og-image.jpg`.

Kalau penangkapan gagal atau hasilnya tidak 1200×630, **jangan tertahan di sini**. Ganti sementara kedua `og:image` dan `twitter:image` menunjuk ke `assets/images/my-avatar.png`, hapus kedua meta `og:image:width` dan `og:image:height`, catat sebagai pekerjaan lanjutan, dan lanjut ke langkah berikutnya. Spec §7.4 sudah membolehkan jalan keluar ini.

- [ ] **Step 5: Verifikasi**

Run: `node tools/check-invariants.mjs` — semua LOLOS.

Di browser, periksa tab judulnya kini berbunyi "Adji Ramdhan — Business Analyst" tanpa kata "vCard". Di DevTools → Elements, pastikan `<html lang="en">` **tidak berubah**.

- [ ] **Step 6: Commit**

```bash
git add index.html tools/og-image.html assets/images/og-image.jpg && git commit -m "feat: metadata, Open Graph, dan gambar pratinjau"
```

---

### Task 12: Verifikasi menyeluruh

Tugas ini tidak menulis fitur baru. Ia menjalankan seluruh daftar verifikasi spec §9 dalam satu kali jalan, karena tugas-tugas sebelumnya hanya memeriksa bagiannya sendiri dan regresi lintas-tugas hanya muncul di sini.

**Files:**
- Modify: berkas mana pun yang ternyata bermasalah.

**Interfaces:**
- Consumes: seluruh hasil Task 1–11.
- Produces: laporan hasil verifikasi.

- [ ] **Step 1: Jalankan pemeriksa invarian sekali lagi**

Run: `node tools/check-invariants.mjs`

Diharapkan: keluar dengan kode 0, sepuluh pemeriksaan LOLOS.

- [ ] **Step 2: Periksa layout di tujuh lebar layar**

Buka `index.html`, gunakan device toolbar, periksa pada **360, 450, 580, 768, 1024, 1250, dan 1440px**. Untuk tiap lebar, catat lolos atau gagal:

1. Di bawah 1024px navbar menempel di bawah layar
2. Gulir sampai paling bawah — konten terakhir tidak tertutup navbar
3. Pada 1024px ke atas navbar berada di pojok kanan atas kartu
4. Pada 1250px ke atas sidebar menempel saat digulir dan konten selebar 75%
5. Tidak ada gulir mendatar di lebar mana pun

- [ ] **Step 3: Periksa keempat tab dan fungsinya**

6. Keempat tab berpindah dengan benar, penanda aktif mengikuti
7. Filter portfolio bekerja lewat pill (≥768px) dan dropdown (<768px)
8. Modal sertifikat terbuka, tertutup lewat tombol, klik overlay, dan Esc
9. Form menolak isian kosong dan menampilkan pesan yang benar saat dikirim

- [ ] **Step 4: Periksa kualitas**

10. DevTools → Network → Offline, muat ulang: semua ikon tetap tampil
11. Navigasi penuh dengan keyboard, cincin fokus selalu terlihat
12. DevTools → Elements, pilih beberapa teks dan periksa `color` yang dihitung: **tidak ada satu pun teks berwarna `#6B4A3A`**
13. Konsol bersih — tidak ada error di keempat tab

- [ ] **Step 5: Perbaiki temuan**

Kalau ada butir yang gagal, perbaiki di berkas terkait, jalankan ulang `node tools/check-invariants.mjs`, lalu ulangi langkah yang gagal tadi sampai lolos. Jangan menandai tugas ini selesai selama masih ada butir yang gagal.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "fix: perbaikan hasil verifikasi menyeluruh"
```

Kalau tidak ada yang perlu diperbaiki, lewati commit ini.

---

## Yang sengaja tidak dikerjakan

Tercatat di spec §10, jangan dikerjakan dalam rencana ini:

- Mengisi tulisan blog — tabnya disembunyikan, markupnya diarsipkan di `assets/partials/blog.html`
- Menambah proyek untuk kategori "Social Media Design" yang kosong
- Mengonversi gambar ke WebP
- Menghapus folder `vcard-personal-portfolio-master/`
- Memindahkan situs ke framework atau menambah build step

## Yang dibutuhkan dari pengguna

Dua nilai yang tidak bisa ditebak dan harus diisi manual:

1. **Access key Web3Forms** → `index.html`, ganti `GANTI_DENGAN_ACCESS_KEY` (Task 9)
2. **Domain situs** → `index.html`, ganti seluruh `GANTI-DENGAN-DOMAIN-KAMU` (Task 11)

Redesign tetap bisa diselesaikan penuh tanpa keduanya. Form akan menampilkan pesan "not active yet" dan pratinjau tautan belum bekerja sampai kedua nilai itu diisi.
