// Repetare spațiată: o grilă greșită revine mâine, apoi peste 3 zile, peste o săptămână
// și peste două, până o știi sigur. Totul se calculează din istoric, deci se sincronizează
// singur cu contul și nu are date proprii.
//
// Reguli:
//  - orice răspuns greșit (sau doar parțial corect) pune grila la pasul 0: revine mâine
//  - un răspuns corect dat în ziua scadentă sau după ea o urcă un pas
//  - un răspuns corect dat înainte de scadență nu schimbă nimic
//  - după ultimul pas, grila e considerată învățată și iese din repetare
import { $, load, KEY, pe, ecranCurent } from "./nucleu.js";
import { dupaId, asiguraGrile, numeCap, capDin } from "./date.js";
import { pornesteTest } from "./test.js";

const INTERVALE = [1, 3, 7, 14]; // zile până la următoarea repetare, pe pași
const ZI = 864e5;
const ziua = (ts) => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };
const plus = (zi, n) => { const d = new Date(zi); d.setDate(d.getDate() + n); return d.getTime(); };

// qid -> {pas, scadent (începutul zilei)}; doar grilele aflate încă în repetare
export function planRepetare() {
  const ist = load(KEY.istoric, []).filter(r => numeCap[capDin(r.qid)]).sort((a, b) => a.ts - b.ts);
  const plan = {};
  ist.forEach(r => {
    const z = ziua(r.ts);
    if (!r.ok) { plan[r.qid] = { pas: 0, scadent: plus(z, INTERVALE[0]) }; return; }
    const p = plan[r.qid];
    if (!p || z < p.scadent) return;
    p.pas++;
    if (p.pas >= INTERVALE.length) delete plan[r.qid];
    else p.scadent = plus(z, INTERVALE[p.pas]);
  });
  return plan;
}

export function deRepetat() {
  const azi = ziua(Date.now());
  return Object.entries(planRepetare()).filter(([, p]) => p.scadent <= azi).map(([id]) => id);
}

// ---------- pe prima pagină ----------
const box = document.createElement("div");
box.id = "repetare";
box.className = "repetare";
box.hidden = true;
document.querySelector("#view-home .hero-cta").before(box);

const grile = (n) => n === 1 ? "o grilă" : `${n} ${n < 20 ? "grile" : "de grile"}`;

function render() {
  const plan = planRepetare();
  const azi = ziua(Date.now());
  const scadente = Object.values(plan).filter(p => p.scadent <= azi).length;
  const viitoare = Object.values(plan).filter(p => p.scadent > azi);
  if (!scadente && !viitoare.length) { box.hidden = true; return; }
  box.hidden = false;
  if (scadente) {
    box.innerHTML = `
      <div><p class="repetare-t">Azi ai ${grile(scadente)} de repetat</p>
      <p class="repetare-d">Grilele greșite revin după 1, 3, 7 și 14 zile, până le știi sigur.</p></div>
      <button id="repetare-start" class="primary">Repetă acum</button>
      <p id="repetare-err" class="error" role="alert"></p>`;
  } else {
    const urm = Math.min(...viitoare.map(p => p.scadent));
    const n = viitoare.filter(p => p.scadent === urm).length;
    const zile = Math.round((urm - azi) / ZI);
    const cand = zile === 1 ? "mâine" : `peste ${zile} zile`;
    box.innerHTML = `<div><p class="repetare-t">Nimic de repetat azi</p>
      <p class="repetare-d">Următoarea repetare: ${cand}, ${grile(n)}.</p></div>`;
  }
}

box.addEventListener("click", async (e) => {
  const b = e.target.closest("#repetare-start");
  if (!b) return;
  const ids = deRepetat();
  b.disabled = true;
  try { await asiguraGrile(ids); }
  catch (err) {
    console.error(err);
    b.disabled = false;
    $("repetare-err").textContent = "Nu am putut încărca grilele. Verifică conexiunea la internet.";
    return;
  }
  const pool = ids.map(id => dupaId[id]).filter(Boolean);
  if (!pool.length) { b.disabled = false; return; }
  pornesteTest({ pool, n: pool.length, mod: "imediat", amestecaIntrebari: true, amestecaVariante: true });
});

pe("ecran", (n) => { if (n === "home") render(); });
pe("salvat", (k) => { if (k === KEY.istoric && ecranCurent() === "home") render(); });
// la miezul nopții sau după o pauză lungă, cifra de pe prima pagină se actualizează la revenire
document.addEventListener("visibilitychange", () => { if (!document.hidden && ecranCurent() === "home") render(); });
