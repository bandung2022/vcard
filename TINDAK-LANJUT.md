# Tindak lanjut setelah redesign "Espresso Bar"

Redesign UI sudah selesai dan terverifikasi. Berikut yang sengaja **tidak**
dikerjakan, diurutkan dari yang paling berdampak.

## Wajib sebelum situs ditayangkan

1. **Access key Web3Forms.** Daftar gratis di web3forms.com, lalu ganti
   `GANTI_DENGAN_ACCESS_KEY` di `index.html`. Sampai itu diisi, tombol Send
   menampilkan pesan "This form is not active yet" — jujur, bukan gagal diam-diam.

2. **URL absolut untuk pratinjau tautan.** `canonical` dan `og:url` sengaja
   dihapus, dan `og:image`/`twitter:image` dibuat relatif. Alasannya: `canonical`
   yang menunjuk domain tidak aktif bisa membuat halaman asli hilang dari indeks
   mesin pencari. Setelah domain ada, tambahkan kembali:
   `<link rel="canonical">`, `og:url`, `"url"` di JSON-LD, dan ubah kedua URL
   gambar jadi absolut.

## Konten — keputusan kamu

3. **Teks About bertentangan dengan seluruh identitas situs.** Paragraf pertama
   berbunyi "I am a Product Designer... focusing on UI/UX", sementara judul
   halaman, deskripsi, JSON-LD, pratinjau tautan, dan pill di sidebar semuanya
   "Business Analyst". Ini yang pertama dibaca recruiter.

4. **Portfolio hanya berisi 1 proyek** tapi filternya menawarkan 3 kategori.
   Memilih "Social Media Design" menampilkan area kosong. Isi proyeknya atau
   hapus kategorinya.

5. **README.md dan .github/FUNDING.yml masih milik pembuat template**
   (codewithsadee). Kalau repo ini dipublikasikan di GitHub, README itu jadi
   halaman depannya dan tombol Sponsor mengarahkan donasi ke orang lain.

6. **Blog** diarsipkan di `assets/partials/blog.html`. Seluruh CSS-nya masih ada,
   jadi menghidupkannya kembali cukup menempelkan markup itu dan menambah satu
   tombol navbar.

## Kualitas kode — tidak mendesak

7. `tools/check-invariants.mjs` membaca kecocokan top-level pertama sebuah
   selektor. Hari ini benar, tapi rapuh kalau nanti ada `.navbar`/`main` ganda.
8. Pola `transition: all` di `.select-item button` mentransisikan `visibility`
   yang diwarisi — bentuk yang sama persis dengan bug fokus modal, tapi belum
   bisa dipicu karena tidak ada `focus()` sinkron di sana.
9. `.article-title` didefinisikan dua kali; nilai 24px dari redesign tidak pernah
   terpakai karena tertimpa 30px yang muncul belakangan.
10. `.content-card` masih berbagi `padding` di breakpoint 580px antara kartu
    sertifikat dan daftar skill.
11. Sekitar 95 baris CSS untuk modal lama yang markup-nya tidak ada
    (`.modal-container`, `.testimonials-modal`), plus aset gambar template yang
    tidak dipakai.
12. Aksesibilitas: dropdown filter belum punya `aria-expanded`, Escape, atau
    tutup-saat-klik-di-luar; panel tab belum punya `aria-labelledby`; alt text
    ikon layanan masih bawaan template ("design icon", "camera icon" — seharusnya
    `alt=""`); iframe peta tanpa `title`; label form hanya lewat placeholder.
13. Filter tidak sinkron saat lebar layar melewati 768px — pilihan di dropdown
    tidak tercermin di pill, dan sebaliknya.
14. Gambar belum dioptimalkan (1,8 MB, belum WebP). Folder
    `vcard-personal-portfolio-master/` (1,4 MB) adalah salinan template asli.
