// Grile capcană: le marchezi cu ★, le vezi pe capitole și dai teste doar din ele.
import { $, esc, load, save, pe, ecran } from "./nucleu.js";
import { capitole, grileCap, dupaId, asiguraGrile, imgHTML, reviewHTML } from "./date.js";
import { stare, pornesteTest } from "./test.js";

const KEY = "grila_capcane"; // [qid, qid, ...]
const citeste = () => new Set(load(KEY, []));
const scrie = (set) => save(KEY, [...set]);
// doar o steluță: plină = marcată, goală = nemarcată
const STEA = (plin) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="${plin ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3.2l2.7 5.5 6 .9-4.35 4.25 1.03 6L12 17l-5.38 2.85 1.03-6L3.3 9.6l6-.9z"/></svg>`;
export function stilizeaza(b) {
  const on = citeste().has(b.dataset.mark);
  if (b.dataset.on !== String(on)) { b.innerHTML = STEA(on); b.dataset.on = on; }
  b.classList.toggle("on", on);
  b.title = on ? "Grilă capcană (click ca să scoți marcajul)" : "Marchează ca grilă capcană";
  b.setAttribute("aria-label", b.title);
}

const main = document.querySelector("main");
const excluse = new Set(); // grile marcate, dar debifate pentru testul curent

// ---- ecranul, creat din JS ----
const sec = document.createElement("section");
sec.id = "view-capcane";
sec.hidden = true;
sec.innerHTML = `
  <div class="page-head">
    <h1>Grile capcană</h1>
    <p class="lead">Marchează o grilă cu steluța în timpul testului sau din lista de greșite. Aici le vezi pe capitole și dai teste doar din ele.</p>
  </div>
  <h2>Grile marcate</h2>
  <div id="cap-list"></div>

  <section class="block">
    <h2>Întrebări</h2>
    <div class="fields">
      <label class="field"><span class="field-label">Câte</span>
        <input type="number" id="cap-n" min="1" value="10" inputmode="numeric"></label>
    </div>
  </section>

  <section class="block">
    <h2>Mod de testare</h2>
    <div class="seg" role="radiogroup">
      <label class="choice"><input type="radio" name="cmode" value="imediat" checked>
        <span class="seg-t">Aflu imediat</span><span class="seg-d">Vezi răspunsul corect după fiecare întrebare</span></label>
      <label class="choice"><input type="radio" name="cmode" value="final">
        <span class="seg-t">Rezultat la final</span><span class="seg-d">Răspunzi la tot, apoi vezi scorul</span></label>
      <label class="choice"><input type="radio" name="cmode" value="foaie">
        <span class="seg-t">Foaie de răspuns</span><span class="seg-d">Ca la examen</span></label>
    </div>
  </section>

  <section class="block">
    <h2>Opțiuni</h2>
    <div class="toggles">
      <label class="choice toggle"><span>Amestecă ordinea întrebărilor</span><input type="checkbox" id="cap-sq" class="switch" checked></label>
      <label class="choice toggle"><span>Amestecă ordinea variantelor de răspuns</span><input type="checkbox" id="cap-sa" class="switch" checked></label>
    </div>
  </section>

  <div class="action-bar">
    <div class="action-bar-in">
      <div>
        <span id="cap-count" class="avail"></span>
        <p id="cap-error" class="error" role="alert"></p>
      </div>
      <button id="cap-start" class="primary">Începe testul</button>
    </div>
  </div>`;
main.appendChild(sec);

ecran("capcane", { intra: renderCapcane });

// ---- butonul ★ în timpul testului (modurile imediat / final) ----
const bMark = document.createElement("button");
bMark.className = "mark-btn";


pe("intrebare", (q) => {
  bMark.dataset.mark = q.id;
  stilizeaza(bMark);
  $("q-text").prepend(bMark); // la începutul enunțului (textul se rescrie la fiecare întrebare)
});
// după sincronizare, steluțele din pagină se actualizează
pe("sincronizat", () => document.querySelectorAll(".mark-btn").forEach(stilizeaza));

// ---- butoane ★ injectate automat în foaie, rezultate și istoric ----
function creeazaButon(id) {
  const b = document.createElement("button");
  b.className = "mark-btn";
  b.dataset.mark = id;
  stilizeaza(b);
  return b;
}

function injecteaza() {
  // foaia de răspuns: un buton la finalul fiecărei întrebări
  document.querySelectorAll("#sheet-questions .sq").forEach(card => {
    if (card.querySelector(".mark-btn")) return;
    const q = stare.test && stare.test.intrebari[parseInt(card.id.slice(3), 10)];
    const p = card.querySelector("p strong");
    if (q && p) p.prepend(creeazaButon(q.id));
  });
  // lista de greșite și istoricul testelor: buton deasupra comentariului
  document.querySelectorAll("#wrong-list textarea[data-qid], #stats-tests textarea[data-qid]").forEach(t => {
    const card = t.closest(".card");
    const p = card && card.querySelector("p strong");
    if (!p || p.querySelector(".mark-btn")) return;
    p.prepend(creeazaButon(t.dataset.qid));
  });
}
["sheet-questions", "wrong-list", "stats-tests"].forEach(id =>
  new MutationObserver(injecteaza).observe($(id), { childList: true, subtree: true }));

// ---- click pe ★ (oriunde ar fi) ----
document.addEventListener("click", (e) => {
  const b = e.target.closest(".mark-btn");
  if (!b) return;
  const set = citeste();
  const id = b.dataset.mark;
  set.has(id) ? set.delete(id) : set.add(id);
  scrie(set);
  document.querySelectorAll(".mark-btn").forEach(stilizeaza);
  // în ecranul Grile capcană: grila rămâne vizibilă (o poți re-marca), dar apare estompată
  const item = b.closest(".cap-item");
  if (item) item.classList.toggle("scos", !set.has(id));
  if (!sec.hidden) updateCount();
});

// ---- lista pe capitole ----
// Capitolul desfăcut arată doar „Grila N”; click pe grilă o desface cu tot cu steluță.

async function renderCapcane() {
  const marcate = citeste();
  try { await asiguraGrile([...marcate]); } catch (e) { console.error(e); }
  const html = capitole.map(c => {
    const qs = grileCap(c.id).filter(q => marcate.has(q.id));
    if (!qs.length) return "";
    return `<details class="card">
      <summary>${esc(c.nume)} <span class="muted">(${qs.length})</span></summary>
      <button data-toggle-cap="${esc(c.id)}">Bifează / debifează toate</button>
      ${qs.map(q => `
        <details class="cap-item">
          <summary>
            <input type="checkbox" class="cap-q" value="${esc(q.id)}" ${excluse.has(q.id) ? "" : "checked"} aria-label="Include în test">
            <span>Grila ${q.nr}</span>
          </summary>
          <div class="cap-body">
            <p><strong><button class="mark-btn" data-mark="${esc(q.id)}"></button><span data-qid="${esc(q.id)}" data-camp="text">${esc(q.text)}</span></strong></p>
            ${imgHTML(q).replace("<img ", '<img loading="lazy" ')}
            ${reviewHTML(q, q.raspunsuri.map((_, i) => i))}
          </div>
        </details>`).join("")}
    </details>`;
  }).join("");
  $("cap-list").innerHTML = html || `<p class="muted">Nicio grilă marcată încă.</p>`;
  $("cap-list").querySelectorAll(".mark-btn").forEach(stilizeaza);
  updateCount();
}

// doar grilele bifate care sunt încă marcate cu ★ intră în test
const bifate = () => {
  const m = citeste();
  return [...document.querySelectorAll(".cap-q:checked")]
    .map(e => dupaId[e.value]).filter(q => q && m.has(q.id));
};

function updateCount() {
  const m = citeste();
  const total = [...document.querySelectorAll(".cap-q")].filter(e => m.has(e.value)).length;
  $("cap-count").innerHTML = `<b>${bifate().length}</b> din ${total} grile bifate`;
  $("cap-start").disabled = !bifate().length;
}

$("cap-list").addEventListener("change", (e) => {
  if (!e.target.classList.contains("cap-q")) return;
  e.target.checked ? excluse.delete(e.target.value) : excluse.add(e.target.value);
  updateCount();
});

$("cap-list").addEventListener("click", (e) => {
  const tg = e.target.closest("[data-toggle-cap]");
  if (tg) {
    const boxes = [...tg.closest("details").querySelectorAll(".cap-q")];
    const toateBifate = boxes.every(b => b.checked);
    boxes.forEach(b => {
      b.checked = !toateBifate;
      b.checked ? excluse.delete(b.value) : excluse.add(b.value);
    });
    updateCount();
  }
});

// ---- pornirea testului din grilele bifate ----
$("cap-start").onclick = () => {
  const pool = bifate();
  if (!pool.length) return $("cap-error").textContent = "Bifează cel puțin o grilă.";
  $("cap-error").textContent = "";
  const n = parseInt($("cap-n").value, 10) || pool.length;
  const mod = sec.querySelector('input[name="cmode"]:checked').value;

  pornesteTest({ pool, n, mod, amestecaIntrebari: $("cap-sq").checked, amestecaVariante: $("cap-sa").checked });
};
