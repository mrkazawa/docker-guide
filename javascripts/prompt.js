/* Membedakan perintah (diketik) dan output (hasil) di blok kode.
 *
 * Blok bash/sh/powershell: setiap baris perintah diberi prompt ($, / #, PS>).
 * Prompt ditampilkan lewat CSS (::before dengan atribut data-prompt), bukan
 * teks sungguhan, sehingga tidak ikut tersalin oleh tombol salin maupun
 * saat teks diblok dengan mouse.
 * Baris kosong, baris komentar (#), dan baris lanjutan (baris sebelumnya
 * diakhiri \ atau `) tidak diberi prompt.
 *
 * Blok text: diberi label "Output", kecuali struktur folder (├── / └──).
 */
(function () {
  "use strict";

  var PROMPTS = {
    "language-bash": "$",
    "language-sh": "/ #",
    "language-powershell": "PS>"
  };

  function promptFor(block) {
    for (var cls in PROMPTS) {
      if (block.classList.contains(cls)) return PROMPTS[cls];
    }
    return null;
  }

  function run() {
    document.querySelectorAll(".md-typeset .highlight").forEach(function (block) {
      if (block.dataset.marked) return;
      block.dataset.marked = "1";

      var prompt = promptFor(block);
      var lines = block.querySelectorAll("code > span[id^='__span']");

      if (prompt) {
        block.classList.add("is-command");
        var continued = false;
        lines.forEach(function (line) {
          var text = line.textContent.replace(/\n$/, "");
          var trimmed = text.trim();
          if (trimmed && !continued && trimmed.charAt(0) !== "#") {
            line.classList.add("cmd-line");
            line.dataset.prompt = prompt;
          }
          continued = /[\\`]\s*$/.test(text);
        });
        return;
      }

      if (block.classList.contains("language-text") && !block.querySelector(".filename")) {
        var tree = /[├└]──/.test(block.textContent);
        block.classList.add(tree ? "is-tree" : "is-output");
      }
    });
  }

  if (window.document$ && window.document$.subscribe) {
    window.document$.subscribe(run);
  } else {
    document.addEventListener("DOMContentLoaded", run);
  }
})();
