/* Klik gambar atau diagram untuk membukanya di jendela pratinjau yang bisa di-zoom.
 *
 * Diagram Mermaid dirender Material di dalam shadow root tertutup, sehingga isinya
 * tidak bisa disalin. Karena itu elemen diagram itu sendiri dipindahkan ke jendela
 * pratinjau, lalu dikembalikan ke tempat semula saat jendela ditutup.
 */
(function () {
  "use strict";

  var SELECTOR = ".md-typeset img, .md-typeset div.mermaid";
  var MIN = 0.2;
  var MAX = 8;

  var modal, stage, content, label;
  var target = null;      // elemen yang sedang ditampilkan
  var placeholder = null; // pengganti sementara untuk diagram yang dipindahkan
  var lastFocus = null;
  var scale = 1, fitScale = 1, x = 0, y = 0;
  var drag = null;

  function button(cls, text, title, onClick) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "zoom-btn " + cls;
    b.textContent = text;
    b.title = title;
    b.setAttribute("aria-label", title);
    b.addEventListener("click", function (e) {
      e.stopPropagation();
      onClick();
    });
    return b;
  }

  function build() {
    modal = document.createElement("div");
    modal.className = "zoom-modal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "Pratinjau gambar");
    modal.hidden = true;

    var bar = document.createElement("div");
    bar.className = "zoom-toolbar";
    label = document.createElement("span");
    label.className = "zoom-level";
    bar.appendChild(button("zoom-out", "−", "Perkecil (-)", function () { zoomBy(1 / 1.25); }));
    bar.appendChild(label);
    bar.appendChild(button("zoom-in", "+", "Perbesar (+)", function () { zoomBy(1.25); }));
    bar.appendChild(button("zoom-fit", "Pas", "Ukuran awal (0)", fit));
    bar.appendChild(button("zoom-close", "✕", "Tutup (Esc)", close));

    stage = document.createElement("div");
    stage.className = "zoom-stage";
    content = document.createElement("div");
    content.className = "zoom-content";
    stage.appendChild(content);

    var hint = document.createElement("div");
    hint.className = "zoom-hint";
    hint.textContent = "Scroll untuk zoom · geser untuk memindahkan · Esc untuk menutup";

    modal.appendChild(bar);
    modal.appendChild(stage);
    modal.appendChild(hint);
    document.body.appendChild(modal);

    // Klik di area kosong (bukan di gambar) menutup pratinjau
    stage.addEventListener("click", function (e) {
      if (e.target === stage && !stage.dataset.moved) close();
    });
    stage.addEventListener("wheel", onWheel, { passive: false });
    stage.addEventListener("pointerdown", onPointerDown);
    stage.addEventListener("pointermove", onPointerMove);
    stage.addEventListener("pointerup", onPointerUp);
    stage.addEventListener("pointercancel", onPointerUp);
    stage.addEventListener("dblclick", function (e) {
      zoomAt(scale < fitScale * 1.9 ? scale * 2 : fitScale, e.clientX, e.clientY);
    });
  }

  function apply() {
    content.style.transform =
      "translate(-50%, -50%) translate(" + x + "px, " + y + "px) scale(" + scale + ")";
    label.textContent = Math.round(scale * 100) + "%";
  }

  function clamp(s) {
    return Math.min(MAX, Math.max(MIN, s));
  }

  // Zoom dengan titik (cx, cy) di layar tetap berada di bawah kursor
  function zoomAt(newScale, cx, cy) {
    newScale = clamp(newScale);
    var r = stage.getBoundingClientRect();
    var px = cx - (r.left + r.width / 2);
    var py = cy - (r.top + r.height / 2);
    x = px - (px - x) * (newScale / scale);
    y = py - (py - y) * (newScale / scale);
    scale = newScale;
    apply();
  }

  function zoomBy(f) {
    var r = stage.getBoundingClientRect();
    zoomAt(scale * f, r.left + r.width / 2, r.top + r.height / 2);
  }

  function fit() {
    var r = stage.getBoundingClientRect();
    var w = content.offsetWidth || 1;
    var h = content.offsetHeight || 1;
    fitScale = clamp(Math.min((r.width * 0.92) / w, (r.height * 0.92) / h, 3));
    scale = fitScale;
    x = 0;
    y = 0;
    apply();
  }

  function onWheel(e) {
    e.preventDefault();
    zoomAt(scale * Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY);
  }

  function onPointerDown(e) {
    if (e.button !== 0) return;
    drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x: x, y: y };
    delete stage.dataset.moved;
    stage.setPointerCapture(e.pointerId);
    stage.classList.add("is-dragging");
  }

  function onPointerMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.sx;
    var dy = e.clientY - drag.sy;
    if (Math.abs(dx) + Math.abs(dy) > 3) stage.dataset.moved = "1";
    x = drag.x + dx;
    y = drag.y + dy;
    apply();
  }

  function onPointerUp(e) {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null;
    stage.classList.remove("is-dragging");
    // Biarkan event click berikutnya tahu bahwa ini geser, bukan klik
    setTimeout(function () { delete stage.dataset.moved; }, 0);
  }

  function onKey(e) {
    if (!target) return;
    if (e.key === "Escape") close();
    else if (e.key === "+" || e.key === "=") zoomBy(1.25);
    else if (e.key === "-" || e.key === "_") zoomBy(1 / 1.25);
    else if (e.key === "0") fit();
    else return;
    e.preventDefault();
  }

  function open(el) {
    if (!modal) build();
    lastFocus = document.activeElement;
    var r = el.getBoundingClientRect();

    if (el.tagName === "IMG") {
      var img = new Image();
      img.src = el.currentSrc || el.src;
      img.alt = el.alt || "";
      img.className = "zoom-img";
      content.appendChild(img);
      target = img;
      var show = function () {
        content.style.width = (img.naturalWidth || r.width) + "px";
        content.style.height = "auto";
        fit();
      };
      if (img.complete) requestAnimationFrame(show);
      else img.onload = show;
    } else {
      placeholder = document.createElement("div");
      placeholder.className = "zoom-placeholder";
      placeholder.style.height = r.height + "px";
      el.replaceWith(placeholder);
      content.style.width = r.width + "px";
      content.style.height = "auto";
      content.appendChild(el);
      target = el;
      requestAnimationFrame(fit);
    }

    modal.hidden = false;
    document.documentElement.classList.add("zoom-open");
    document.addEventListener("keydown", onKey);
    modal.querySelector(".zoom-close").focus();
  }

  function close() {
    if (!target) return;
    if (placeholder) {
      placeholder.replaceWith(target);
      placeholder = null;
    } else {
      target.remove();
    }
    target = null;
    content.style.width = "";
    modal.hidden = true;
    document.documentElement.classList.remove("zoom-open");
    document.removeEventListener("keydown", onKey);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  // Delegasi event: tetap bekerja setelah navigasi instan Material mengganti isi halaman
  document.addEventListener("click", function (e) {
    if (modal && modal.contains(e.target)) return;
    var el = e.target.closest && e.target.closest(SELECTOR);
    if (!el || el.closest("a, .zoom-modal")) return;
    e.preventDefault();
    open(el);
  });

  document.addEventListener("mouseover", function (e) {
    var el = e.target.closest && e.target.closest(SELECTOR);
    if (el && !el.title) el.title = "Klik untuk memperbesar";
  });

  // Tutup pratinjau jika pengguna berpindah halaman
  window.addEventListener("popstate", close);
})();
