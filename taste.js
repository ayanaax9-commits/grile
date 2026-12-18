// Taste rapide în timpul testului (pe calculator):
//   C V B N M  bifează / debifează variantele A, B, C, D, E
//   Space      verifică sau trece la următoarea
//   S          marchează grila capcană (★)
//   H          pornește / oprește markerul (doar după verificare, în „Aflu imediat”)
import { $, ecranCurent } from "./nucleu.js";
import { comutaMarker } from "./evidentiere.js";

const LITERE = "cvbnm"; // C=A, V=B, B=C, N=D, M=E

document.addEventListener("keydown", (e) => {
  if (ecranCurent() !== "test") return;
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
  const t = e.target;
  if (t.closest && t.closest("input, textarea, select, [contenteditable], .hl-pop")) return;
  const k = e.key.toLowerCase();

  if (k === " ") { // bara de spațiu
    const next = $("next");
    e.preventDefault(); // altfel Space ar derula pagina sau ar apăsa butonul care are focus
    if (!next.hidden && !e.repeat) next.click(); // ținută apăsată, nu sare peste întrebări
    return;
  }
  const i = LITERE.indexOf(k);
  if (k.length === 1 && i >= 0) {
    const b = $("options").querySelector(`button.option[data-k="${i}"]`);
    if (b && !b.disabled) { e.preventDefault(); b.click(); }
    return;
  }
  if (k === "s") {
    const st = $("q-text").querySelector(".mark-btn");
    if (st) { e.preventDefault(); st.click(); }
    return;
  }
  if (k === "h") {
    if (comutaMarker()) e.preventDefault();
  }
});

// indicația, doar pe dispozitivele cu tastatură și mouse
if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
  const p = document.createElement("p");
  p.className = "taste-hint";
  p.innerHTML = `<kbd>C</kbd> <kbd>V</kbd> <kbd>B</kbd> <kbd>N</kbd> <kbd>M</kbd> variantele A–E · <kbd>Space</kbd> următoarea · <kbd>S</kbd> capcană · <kbd>H</kbd> marker, după verificare`;
  $("q-nr").after(p);
}
