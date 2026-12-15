// Simulare de examen: grile din toate capitolele, pe foaia de răspuns, cu cronometru
// vizibil și punctajul pe scara admiterii UMFT.
//
// Admiterea UMFT (Medicină, tip I) are 60 de grile de Biologie (anatomie și fiziologie)
// și 30 de Chimie; media = 1 + 6 × (puncte Biologie) / 60 + 3 × (puncte Chimie) / 30.
// Aici se dă doar partea de Biologie. Durata se poate schimba (se ține minte).
import { $, esc, fmt, pe, arata, ecranCurent } from "./nucleu.js";
import { toate, asiguraToate } from "./date.js";
import { stare, pornesteTest, scor, finish } from "./test.js";
import "./foaie.js";

const GRILE = 60;
const KEY_DURATA = "grila_sim_minute";
const DURATA_IMPLICITA = 120;

// ---------- cardul de pe „Test nou” ----------
const card = document.createElement("section");
card.className = "block";
card.innerHTML = `
  <div class="card sim-card">
    <div>
      <h2 style="margin:0">Simulare de examen</h2>
      <p class="lead">${GRILE} de grile din toate capitolele, pe foaia de răspuns, cu cronometru. La final vezi punctajul pe scara admiterii.</p>
    </div>
    <label class="field">
      <span class="field-label">Minute</span>
      <input type="number" id="sim-min" min="5" max="600" inputmode="numeric">
    </label>
    <button id="sim-start" class="primary">Începe simularea</button>
    <p id="sim-err" class="error" role="alert"></p>
  </div>`;
$("view-setup").querySelector(".page-head").after(card);

let minute = DURATA_IMPLICITA;
try { minute = parseInt(localStorage.getItem(KEY_DURATA), 10) || DURATA_IMPLICITA; } catch {}
$("sim-min").value = minute;
$("sim-min").onchange = () => {
  const v = parseInt($("sim-min").value, 10);
  if (v >= 5 && v <= 600) { minute = v; try { localStorage.setItem(KEY_DURATA, String(v)); } catch {} }
  else $("sim-min").value = minute;
};

$("sim-start").onclick = async () => {
  const b = $("sim-start");
  $("sim-err").textContent = "";
  b.disabled = true;
  b.textContent = "Se încarcă grilele…";
  try { await asiguraToate(); }
  catch (e) {
    console.error(e);
    $("sim-err").textContent = "Nu am putut încărca grilele. Verifică conexiunea la internet.";
    return;
  } finally { b.disabled = false; b.textContent = "Începe simularea"; }
  const pool = toate();
  if (!pool.length) return;
  const n = Math.min(GRILE, pool.length);
  if (!confirm(`Începi simularea: ${n} de grile, ${minute} de minute. Cronometrul pornește acum și, la final, foaia se predă singură.`)) return;
  pornesteTest({ pool, n, mod: "foaie" });
  stare.test.simulare = { start: Date.now(), durata: minute * 60e3, n };
  porneste();
};

// ---------- cronometrul, în coloana foii de răspuns ----------
const ceas = document.createElement("div");
ceas.hidden = true;
ceas.innerHTML = `<p class="muted">Timp rămas</p><p id="sim-timer" class="sim-timer" role="timer" aria-live="off"></p>`;
$("sheet-count").before(ceas);

let interval = 0;
const doua = (n) => String(n).padStart(2, "0");
function format(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
  return (h ? `${h}:${doua(m)}` : `${m}`) + `:${doua(s % 60)}`;
}
function tic() {
  const sim = stare.test && stare.test.simulare;
  if (!sim) return opreste();
  const ramas = sim.start + sim.durata - Date.now();
  $("sim-timer").textContent = format(ramas);
  $("sim-timer").classList.toggle("putin", ramas < 5 * 60e3);
  if (ramas <= 0) {
    opreste();
    if (ecranCurent() !== "sheet") arata("sheet");
    alert("Timpul a expirat. Foaia se predă acum.");
    finish();
  }
}
function porneste() {
  ceas.hidden = false;
  $("sheet-pause").hidden = true; // la examen nu există pauză
  clearInterval(interval);
  interval = setInterval(tic, 500);
  tic();
}
function opreste() {
  clearInterval(interval);
  interval = 0;
  ceas.hidden = true;
  $("sheet-pause").hidden = false;
}
// dacă pleci din simulare (alt ecran din meniu), simularea se abandonează
pe("ecran", (n) => {
  if (n === "sheet" || !interval) return;
  if (n === "results") return; // predarea
  if (stare.test && stare.test.simulare) stare.test.simulare = null;
  opreste();
});

// ---------- punctajul pe scara examenului ----------
let ultima = null;
pe("terminare", (test) => {
  ultima = null;
  if (!test || !test.simulare) return;
  opreste();
  const puncte = test.intrebari.reduce((s, q, i) => s + scor(q, test.alegeri[i] || []), 0);
  ultima = { puncte, n: test.simulare.n, durata: Date.now() - test.simulare.start };
});
pe("ecran", (n) => {
  if (n !== "results" || !ultima) return;
  const { puncte, n: total, durata } = ultima;
  ultima = null;
  const p = puncte * GRILE / total; // scalat la 60, dacă au fost mai puține grile
  const contributie = 6 * p / GRILE;
  const nota = 1 + 9 * p / GRILE;
  const box = document.createElement("div");
  box.className = "sim-scala";
  box.innerHTML = `
    <h2>Pe scara admiterii</h2>
    <div class="row"><span>Biologie (anatomie și fiziologie)</span><span>${fmt(p)} / ${GRILE} puncte</span></div>
    <div class="row"><span>Contribuția la medie (6 × puncte / 60)</span><span>${fmt(contributie)} / 6</span></div>
    <div class="row"><span>Medie estimată, cu același procent la Chimie</span><span>${fmt(nota)}</span></div>
    <div class="row"><span>Timp folosit</span><span>${esc(format(durata))}</span></div>
    <p class="sim-nota">Media UMFT = 1 + 6 × Biologie / 60 + 3 × Chimie / 30. Chimia nu e inclusă aici, de aceea media e doar o estimare.</p>`;
  $("chapter-scores").before(box);
});
// rezultatele unui test obișnuit nu păstrează blocul vechi
pe("terminare", () => document.querySelectorAll(".sim-scala").forEach(el => el.remove()));
