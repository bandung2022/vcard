'use strict';



// element toggle function
const elementToggleFunc = function (elem) { elem.classList.toggle("active"); }



// sidebar variables
const sidebar = document.querySelector("[data-sidebar]");
const sidebarBtn = document.querySelector("[data-sidebar-btn]");

// Toggle sidebar dan sinkronkan aria-expanded, supaya pembaca layar tahu
// statusnya juga, bukan cuma tampilan visualnya yang berubah.
sidebarBtn.addEventListener("click", function () {
  const isOpen = sidebar.classList.toggle("active");
  this.setAttribute("aria-expanded", isOpen ? "true" : "false");
});



// certificate modal variables
const certModalContainer = document.querySelector("[data-cert-modal-container]");
const certModal = certModalContainer.querySelector(".cert-modal");
const certModalCloseBtn = document.querySelector("[data-cert-modal-close-btn]");
const certOverlay = document.querySelector("[data-cert-overlay]");
const certModalImg = document.querySelector("[data-cert-modal-img]");
const viewCredentialBtns = document.querySelectorAll("[data-view-credential]");

// Tombol yang membuka modal, supaya fokus bisa dikembalikan ke sana saat ditutup.
let certLastFocused = null;

const openCertModal = function (trigger) {
  certLastFocused = trigger;
  certModalContainer.classList.add("active");
  certOverlay.classList.add("active");
  // Akar masalah fokus yang tidak masuk ke tombol tutup pada pembukaan
  // pertama ada di CSS (lihat komentar di `.cert-modal` & `.cert-modal-close-btn`
  // pada style.css), bukan soal waktu di sini: dulu `transition: all` di sana
  // ikut menganimasikan `visibility` yang diwarisi dari `.cert-modal-container`,
  // jadi tombol baru benar-benar "visible" setelah sebagian durasi transisi
  // berlalu -- requestAnimationFrame maupun pemaksaan reflow (offsetWidth)
  // sama-sama tidak menjamin itu sudah kelar. Sekarang visibility tidak lagi
  // ikut dianimasikan, jadi berubah instan & sinkron begitu class "active"
  // ditambahkan, dan focus() biasa di sini sudah cukup dan deterministik.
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

// add click event to all View Credential buttons
for (let i = 0; i < viewCredentialBtns.length; i++) {
  viewCredentialBtns[i].addEventListener("click", function () {
    certModalImg.src = this.dataset.certImg;
    openCertModal(this);
  });
}

certModalCloseBtn.addEventListener("click", closeCertModal);
certOverlay.addEventListener("click", closeCertModal);

// Esc menutup modal; Tab dan Shift+Tab dijebak di dalamnya selagi ia
// terbuka. Listener ini dipasang di document (bukan di tablist navigasi)
// dan langsung berhenti kalau modal tidak aktif, jadi tidak pernah
// menyentuh urusan panah keyboard milik listener tablist di bagian
// navigasi bawah — keduanya juga hidup di cabang DOM yang berbeda
// (modal ada di dalam <article>, tablist ada di dalam <nav>), jadi
// event keydown dari salah satu cabang tidak pernah bubbling ke listener
// milik cabang yang lain.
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



// custom select variables
const select = document.querySelector("[data-select]");
const selectItems = document.querySelectorAll("[data-select-item]");
const selectValue = document.querySelector("[data-selecct-value]");
const filterBtn = document.querySelectorAll("[data-filter-btn]");

select.addEventListener("click", function () { elementToggleFunc(this); });

// add event in all select items
for (let i = 0; i < selectItems.length; i++) {
  selectItems[i].addEventListener("click", function () {

    let selectedValue = this.innerText.toLowerCase();
    selectValue.innerText = this.innerText;
    elementToggleFunc(select);
    filterFunc(selectedValue);

  });
}

// filter variables
const filterItems = document.querySelectorAll("[data-filter-item]");

const filterFunc = function (selectedValue) {

  for (let i = 0; i < filterItems.length; i++) {

    if (selectedValue === "all") {
      filterItems[i].classList.add("active");
    } else if (selectedValue === filterItems[i].dataset.category) {
      filterItems[i].classList.add("active");
    } else {
      filterItems[i].classList.remove("active");
    }

  }

}

// add event in all filter button items for large screen
let lastClickedBtn = filterBtn[0];

for (let i = 0; i < filterBtn.length; i++) {

  filterBtn[i].addEventListener("click", function () {

    let selectedValue = this.innerText.toLowerCase();
    selectValue.innerText = this.innerText;
    filterFunc(selectedValue);

    lastClickedBtn.classList.remove("active");
    this.classList.add("active");
    lastClickedBtn = this;

  });

}



// contact form variables
const form = document.querySelector("[data-form]");
const formInputs = document.querySelectorAll("[data-form-input]");
const formBtn = document.querySelector("[data-form-btn]");
const formStatus = document.querySelector("[data-form-status]");

// add event to all form input field
for (let i = 0; i < formInputs.length; i++) {
  formInputs[i].addEventListener("input", function () {

    // check form validation
    if (form.checkValidity()) {
      formBtn.removeAttribute("disabled");
    } else {
      formBtn.setAttribute("disabled", "");
    }

  });
}

// Tampilkan pesan status pengiriman dan reset kelas warnanya setiap kali.
const setStatus = function (message, kind) {
  formStatus.textContent = message;
  formStatus.classList.remove("is-ok", "is-error");
  if (kind) formStatus.classList.add(kind);
}

form.addEventListener("submit", async function (event) {

  event.preventDefault();

  const accessKey = form.querySelector('[name="access_key"]').value;

  // Lebih baik berkata jujur daripada gagal diam-diam: kunci Web3Forms
  // belum dipasang, jadi jangan coba kirim ke server sama sekali.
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
      // Form kosong lagi setelah reset, jadi tombol tetap nonaktif
      // sampai pengguna mengisi ulang medan yang wajib diisi.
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



// page navigation variables
const navigationLinks = document.querySelectorAll("[data-nav-link]");
const pages = document.querySelectorAll("[data-page]");
const navTablist = document.querySelector('[role="tablist"]');

// Versi lama memakai satu indeks `i` untuk dua koleksi berbeda, sehingga
// hanya bekerja selama jumlah tombol kebetulan sama dengan jumlah halaman.
// Versi ini mencocokkan lewat data-nav-target, jadi teks tombol boleh
// diganti dan jumlah halaman boleh berubah tanpa merusak navigasi.
const syncTabState = function (target) {

  for (let i = 0; i < pages.length; i++) {
    pages[i].classList.toggle("active", pages[i].dataset.page === target);
  }

  for (let i = 0; i < navigationLinks.length; i++) {
    const isActive = navigationLinks[i].dataset.navTarget === target;
    navigationLinks[i].classList.toggle("active", isActive);
    navigationLinks[i].setAttribute("aria-selected", isActive ? "true" : "false");
    // Roving tabindex: cuma tab yang aktif boleh disinggahi tombol Tab,
    // tab lain dikeluarkan dari urutan tab lewat tabindex="-1" dan hanya
    // dicapai lewat panah kiri/kanan/Home/End di dalam tablist.
    navigationLinks[i].setAttribute("tabindex", isActive ? "0" : "-1");
  }

}

// Dipakai untuk navigasi yang dipicu pengguna. Sengaja dipisah dari
// syncTabState supaya penyetelan status awal saat halaman dimuat tidak
// ikut memaksa gulir ke atas dan membatalkan posisi gulir pengunjung.
const activatePage = function (target) {

  syncTabState(target);
  window.scrollTo(0, 0);

}

for (let i = 0; i < navigationLinks.length; i++) {
  navigationLinks[i].addEventListener("click", function () {
    activatePage(this.dataset.navTarget);
  });
}

// Setel status roving tabindex awal berdasarkan tab yang sudah ditandai
// aktif di markup HTML, jangan asumsikan tab pertama yang aktif.
const initiallyActiveLink = Array.prototype.find.call(
  navigationLinks,
  function (link) { return link.classList.contains("active"); }
) || navigationLinks[0];

if (initiallyActiveLink) {
  syncTabState(initiallyActiveLink.dataset.navTarget);
}

// Navigasi keyboard untuk pola ARIA tabs (WAI-ARIA Authoring Practices):
// listener dipasang di tablist, bukan di tiap tombol, supaya event yang
// bubbling dari tombol yang sedang fokus cukup ditangani sekali di sini.
if (navTablist) {
  navTablist.addEventListener("keydown", function (event) {

    const currentIndex = Array.prototype.indexOf.call(navigationLinks, document.activeElement);
    if (currentIndex === -1) return;

    let newIndex;

    switch (event.key) {
      case "ArrowRight":
        // Melingkar: dari tab terakhir kembali ke tab pertama.
        newIndex = (currentIndex + 1) % navigationLinks.length;
        break;
      case "ArrowLeft":
        // Melingkar: dari tab pertama balik ke tab terakhir.
        newIndex = (currentIndex - 1 + navigationLinks.length) % navigationLinks.length;
        break;
      case "Home":
        newIndex = 0;
        break;
      case "End":
        newIndex = navigationLinks.length - 1;
        break;
      default:
        // Tombol lain (termasuk Escape) dibiarkan lewat dengan perilaku
        // bawaannya, tidak ditangkap di sini.
        return;
    }

    // preventDefault cuma dipanggil untuk tombol yang benar-benar ditangani
    // di atas, supaya tombol lain tetap berperilaku normal.
    event.preventDefault();

    const newLink = navigationLinks[newIndex];
    newLink.focus();
    // Automatic activation: berpindah tab dengan panah langsung mengaktifkan
    // panelnya juga, karena berganti panel di sini instan dan tanpa biaya.
    activatePage(newLink.dataset.navTarget);

  });
}
