// Taste rapide în timpul testului (pe calculator):
//   A–E    bifează / debifează varianta
//   Enter  verifică sau trece la următoarea
//   M      marchează grila capcană (★)
//   H      pornește / oprește markerul (doar după ce ai răspuns la grilă)
import { $, ecranCurent } from "./nucleu.js";
import { comutaMarker } from "./evidentiere.js";

const LITERE = "abcdef";

document.addEventListener("keydown", (e) => {
  if (ecranCurent() !== "test") return;
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
  const t = e.target;
  if (t.closest && t.closest("input, textarea, select, [contenteditable], .hl-pop")) return;
  const k = e.key.toLowerCase();

  if (k === "enter") {
    const next = $("next");
    e.preventDefault(); // altfel Enter ar apăsa și butonul care are focus
    if (!next.hidden) next.click();
    return;
  }
  const i = LITERE.indexOf(k);
  if (k.length === 1 && i >= 0) {
    const b = $("options").querySelector(`button.option[data-k="${i}"]`);
    if (b && !b.disabled) { e.preventDefault(); b.click(); }
    return;
  }
  if (k === "m") {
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
  p.innerHTML = `<kbd>A</kbd>–<kbd>E</kbd> variantă · <kbd>Enter</kbd> următoarea · <kbd>M</kbd> capcană · <kbd>H</kbd> marker, după răspuns`;
  $("q-nr").after(p);
}
