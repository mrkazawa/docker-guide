/* Memecah teks menu agar nomor dan judul bisa diberi gaya berbeda:
 *   "11 · TokoKita Pertama"    -> nomor "11" + judul
 *   "2.1 Service katalog"      -> nomor "2.1" + judul (daftar isi dan judul bagian)
 */
(function () {
  "use strict";

  function split(span, re, build) {
    if (!span || span.dataset.split) return;
    var m = span.textContent.trim().match(re);
    if (!m) return;
    span.dataset.split = "1";
    span.textContent = "";
    build(span, m);
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    e.className = cls;
    e.textContent = text;
    return e;
  }

  function run() {
    // Menu kiri: nomor lab
    document.querySelectorAll(".md-nav--primary a.md-nav__link .md-ellipsis").forEach(function (span) {
      split(span, /^(\d+)\s*·\s*(.+)$/, function (s, m) {
        s.appendChild(el("span", "nav-num", m[1]));
        s.appendChild(el("span", "nav-title", m[2]));
      });
    });

    // Judul bagian di isi halaman: "5. Uji service" -> nomor "5." diberi warna
    document.querySelectorAll(".md-typeset h2, .md-typeset h3").forEach(function (h) {
      var t = h.firstChild;
      if (!t || t.nodeType !== 3 || h.dataset.split) return;
      var m = t.textContent.match(/^(\s*)(\d+(?:\.\d+)*\.?)(\s+)/);
      if (!m) return;
      h.dataset.split = "1";
      t.textContent = t.textContent.slice(m[0].length);
      h.insertBefore(document.createTextNode(m[3]), t);
      h.insertBefore(el("span", "h-num", m[2]), h.firstChild);
    });

    // Daftar isi (kanan): nomor bagian
    document.querySelectorAll(".md-nav--secondary a.md-nav__link .md-ellipsis").forEach(function (span) {
      split(span, /^(\d+(?:\.\d+)*)\.?\s+(.+)$/, function (s, mm) {
        s.appendChild(el("span", "toc-num", mm[1]));
        s.appendChild(el("span", "toc-title", mm[2]));
      });
    });
  }

  // Material mengganti isi halaman saat navigasi instan; document$ memberi tahu setiap kali
  if (window.document$ && window.document$.subscribe) {
    window.document$.subscribe(run);
  } else {
    document.addEventListener("DOMContentLoaded", run);
  }
})();
