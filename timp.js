// Timp pe grilă: cât stai pe fiecare întrebare (modurile „Aflu imediat” și „Rezultat la final”).
// Timpul se salvează în istoric (câmpul t, în secunde). În Statistici vezi grilele la care
// stai mult chiar dacă le nimerești, adică exact cele pe care nu le știi sigur.
import { $, esc, load, KEY, pe, ecranCurent } from "./nucleu.js";
import { dupaId, asiguraGrile, numeCap, capDin } from "./date.js";
import { stare, pornesteTest } from "./test.js";

const MAX = 10 * 60e3; // peste 10 minute pe o grilă înseamnă că ai plecat de lângă ecran

// ---------- măsurarea ----------
let curent = null; // {test, idx, t0}
function opreste() {
  if (!curent) return;
  const { test, idx, t0 } = curent;
  curent = null;
  (test.timpi ??= [])[idx] = Math.min(MAX, (test.timpi[idx] || 0) + (Date.now() - t0));
}
function porneste() {
  opreste();
  const test = stare.test;
  if (!test || test.foaie || test.checked || document.hidden || ecranCurent() !== "test") return;
  curent = { test, idx: test.index, t0: Date.now() };
}
pe("intrebare", porneste);
pe("verificat", opreste);
pe("terminare", opreste);
pe("pauza", opreste);
pe("ecran", (n) => { if (n !== "test") opreste(); });
document.addEventListener("visibilitychange", () => (document.hidden ? opreste() : porneste()));

// ---------- media de pe rezultate ----------
const sec = (s) => s < 60 ? `${Math.round(s)} s` : `${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, "0")} s`;
let ultimTest = null;
pe("terminare", (test) => { ultimTest = test; });
pe("ecran", (n) => {
  if (n !== "results" || !ultimTest) return;
  const t = (ultimTest.timpi || []).filter(Boolean);
  ultimTest = null;
  if (!t.length) return;
  const medie = t.reduce((a, b) => a + b, 0) / t.length / 1000;
  $("score-sub").textContent += ` · ${sec(medie)} pe grilă, în medie`;
});

// ---------- în Statistici: grilele nesigure ----------
const box = document.createElement("section");
box.className = "block";
box.id = "stats-timp";
$("stats-chapters").closest(".block").after(box);

function mediana(v) {
  const a = [...v].sort((x, y) => x - y);
  const m = a.length >> 1;
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}

// grilele la care ultimul răspuns a fost corect, dar ai stat mult mai mult decât de obicei
function nesigure() {
  const ist = load(KEY.istoric, []).filter(r => numeCap[capDin(r.qid)]);
  const cuTimp = ist.filter(r => r.t > 0);
  if (cuTimp.length < 10) return { lista: [], mediana: 0, total: cuTimp.length };
  const med = mediana(cuTimp.map(r => r.t));
  const prag = Math.max(med * 1.6, med + 15);
  const grupe = {};
  ist.forEach(r => { (grupe[r.qid] ??= []).push(r); });
  const lista = [];
  Object.entries(grupe).forEach(([qid, rs]) => {
    rs.sort((a, b) => a.ts - b.ts);
    if (!rs[rs.length - 1].ok) return; // greșite: sunt deja în „grile de refăcut”
    const ultimele = rs.filter(r => r.t > 0).slice(-3);
    if (!ultimele.length) return;
    const t = ultimele.reduce((s, r) => s + r.t, 0) / ultimele.length;
    if (t >= prag) lista.push({ qid, t });
  });
  lista.sort((a, b) => b.t - a.t);
  return { lista: lista.slice(0, 20), mediana: med, total: cuTimp.length };
}

async function render() {
  const { lista, mediana: med, total } = nesigure();
  const cap = `<h2>Timp pe grilă</h2>`;
  if (total < 10) {
    box.innerHTML = cap + `<p class="muted">După încă ${10 - total} grile rezolvate în modurile „Aflu imediat” sau „Rezultat la final” vezi aici grilele la care stai mult, chiar dacă le nimerești.</p>`;
    return;
  }
  if (!lista.length) {
    box.innerHTML = cap + `<p class="muted">Stai în medie ${sec(med)} pe o grilă. Nicio grilă rezolvată corect nu ți-a luat mult mai mult decât de obicei.</p>`;
    return;
  }
  try { await asiguraGrile(lista.map(x => x.qid)); } catch (e) { console.error(e); }
  const rand = lista.filter(x => dupaId[x.qid]);
  box.innerHTML = cap + `
    <p class="muted">Stai în medie ${sec(med)} pe o grilă. Pe acestea le-ai nimerit, dar ți-au luat mult mai mult, deci probabil nu le știi sigur.</p>
    <div class="card lente">${rand.map(({ qid, t }) => {
      const q = dupaId[qid];
      return `<div class="lent">
        <span class="lent-text">${esc(q.text)}</span><span class="lent-t">${sec(t)}</span>
        <span class="lent-meta">${esc(q.capNume)} · grila nr. ${q.nr}</span>
      </div>`;
    }).join("")}</div>
    <div class="btn-row" style="margin-top:12px"><button id="timp-start" class="ghost">Test din aceste ${rand.length} grile</button></div>`;
  $("timp-start").onclick = () => pornesteTest({
    pool: rand.map(x => dupaId[x.qid]), n: rand.length, mod: "imediat", amestecaIntrebari: true, amestecaVariante: true
  });
}
pe("ecran", (n) => { if (n === "stats") render(); });
