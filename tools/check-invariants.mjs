// Memeriksa bahwa redesign tidak merusak struktur yang dilindungi.
// Jalankan: node tools/check-invariants.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const css = readFileSync(join(root, 'assets/css/style.css'), 'utf8');
const htmlRaw = readFileSync(join(root, 'index.html'), 'utf8');
// Menghapus komentar HTML (<!-- ... -->) supaya markup yang dinonaktifkan
// lewat komentar tidak ikut terhitung oleh pemeriksaan berbasis teks di
// bawah. Sengaja tidak menyentuh isi sprite SVG (<symbol>/<use>) karena
// keduanya tidak pernah mengandung `<!--`/`-->` di dalam atributnya.
const html = htmlRaw.replace(/<!--[\s\S]*?-->/g, '');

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

// Menghapus semua blok @media dari CSS (memakai teknik penghitungan
// kurung yang sama dengan mediaBlock()), supaya pencarian aturan
// top-level tidak pernah membaca aturan yang sebenarnya bersarang di
// dalam sebuah @media.
function stripMediaBlocks(source) {
  let result = '';
  let i = 0;
  while (true) {
    const start = source.indexOf('@media', i);
    if (start === -1) {
      result += source.slice(i);
      break;
    }
    const open = source.indexOf('{', start);
    if (open === -1) {
      result += source.slice(i);
      break;
    }
    let depth = 0;
    let j = open;
    for (; j < source.length; j++) {
      if (source[j] === '{') depth++;
      else if (source[j] === '}' && --depth === 0) break;
    }
    result += source.slice(i, start);
    i = j + 1;
  }
  return result;
}

const cssTopLevel = stripMediaBlocks(css);

console.log('\nStruktur yang dilindungi:');

const navbar = ruleBody(cssTopLevel, '.navbar');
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

const main = ruleBody(cssTopLevel, 'main');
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
// Cocokkan pada batas atribut: nama atribut tidak boleh diikuti karakter
// kata atau tanda hubung, supaya `data-sidebar` tidak dianggap "ada" hanya
// karena `data-sidebar-btn` ada di HTML.
function hasAttr(source, name) {
  const safe = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`${safe}(?![\\w-])`).test(source);
}
const missing = contract.filter((a) => !hasAttr(html, a));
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
