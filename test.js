// Test nou: alegerea capitolelor, testul propriu-zis și rezultatele.
import { $, esc, fmt, shuffle, load, save, KEY, emite, ecran, arata } from "./nucleu.js";
import { capitole, incarcat, asigura, toate, greseliRecente, numeCap, imgHTML, reviewHTML } from "./date.js";

// testul în desfășurare: {intrebari:[{...q, opt:[{text,i}]}], alegeri, index, mod, checked, foaie, pauzaId}
export const stare = { test: null };
// alte moduri de test (de ex. foaia de răspuns): moduri[nume] = { porneste(pool, n) }
export const moduri = {};

ecran("setup", { intra: renderSetup });
ecran("test", { tab: "setup" });
ecran("results", { tab: "setup" });

// Punctaj între 0 și 1:
//  - dacă ai ales vreun răspuns greșit => 0
//  - altfel => (corecte alese) / (total corecte), deci parțial dacă le-ai ales doar pe unele
export function scor(q, selectate) {
  const alese = selectate.map(k => q.opt[k].i);
  if (alese.some(i => !q.corecte.includes(i))) return 0;
  return alese.length / q.corecte.length;
}

// ---------- 1. Configurare ----------
export function renderSetup() {
  $("setup-error").textContent = "";
  $("chapters").innerHTML = capitole.map(c => `
    <label class="pick">
      <input type="checkbox" class="cap-check" value="${esc(c.id)}">
      <span class="pick-name">${esc(c.nume)}</span>
      <span class="pick-meta">${c.grile} grile</span>
    </label>`).join("");
  document.querySelectorAll(".cap-check, #only-wrong").forEach(el => el.onchange = updateAvailable);
  document.querySelectorAll("#from, #to").forEach(el => el.oninput = updateAvailable);
  updateAvailable();
  emite("setup");
}

// bifează exact capitolele date (de pe prima pagină)
export function bifeazaCapitole(ids) {
  document.querySelectorAll(".cap-check").forEach(c => { c.checked = ids.includes(c.value); });
  return updateAvailable();
}

const capBifate = () => [...document.querySelectorAll(".cap-check:checked")].map(e => e.value);

function selectedPool() {
  const caps = capBifate();
  let pool = toate().filter(q => caps.includes(q.cap));
  if ($("only-wrong").checked) {
    const gresite = greseliRecente();
    pool = pool.filter(q => gresite.has(q.id));
  }
  const de = parseInt($("from").value, 10) || 1;
  const pana = parseInt($("to").value, 10) || Infinity;
  pool = pool.filter(q => q.nr >= de && q.nr <= pana);
  return { caps, pool };
}

// capitolele bifate se încarcă abia acum, la bifare
let versiune = 0;
async function updateAvailable() {
  const v = ++versiune;
  const caps = capBifate();
  $("setup-error").textContent = "";
  if (caps.some(id => !incarcat(id))) {
    $("start").disabled = true;
    $("available").textContent = "Se încarcă grilele…";
    try { await asigura(caps); }
    catch (e) {
      console.error(e);
      if (v === versiune) {
        $("available").textContent = "";
        $("setup-error").textContent = "Nu am putut încărca grilele. Verifică conexiunea la internet.";
      }
      return;
    }
    if (v !== versiune) return; // între timp s-a schimbat bifarea
  }
  const { pool } = selectedPool();
  $("start").disabled = !pool.length;
  $("available").innerHTML = `<b>${pool.length}</b> ${pool.length === 1 ? "grilă disponibilă" : "grile disponibile"}`;
}

$("start").onclick = () => {
  const { caps, pool } = selectedPool();
  const n = parseInt($("count").value, 10);
  if (!caps.length) return $("setup-error").textContent = "Bifează cel puțin un capitol.";
  if (!pool.length) return $("setup-error").textContent = "Nu există întrebări disponibile cu aceste setări.";
  if (!n || n < 1) return $("setup-error").textContent = "Introdu un număr valid de întrebări.";
  pornesteTest({
    pool, n,
    mod: document.querySelector('input[name="mode"]:checked').value,
    amestecaIntrebari: $("shuffle-q").checked,
    amestecaVariante: $("shuffle-a").checked
  });
};

// ---------- 2. Testul ----------
// folosit și de „Grile capcană”
export function pornesteTest({ pool, n, mod, amestecaIntrebari, amestecaVariante }) {
  if (moduri[mod]) return moduri[mod].porneste(pool, n);
  const ordonate = amestecaIntrebari ? shuffle(pool) : pool;
  const alese = ordonate.slice(0, n).map(q => {
    const variante = q.raspunsuri.map((text, i) => ({ text, i }));
    // variantele de o singură literă (A-E) nu se amestecă niciodată
    const literele = q.raspunsuri.every(t => t.length === 1);
    return { ...q, opt: (amestecaVariante && !literele) ? shuffle(variante) : variante };
  });
  stare.test = {
    intrebari: alese,
    alegeri: new Array(alese.length).fill(null), // indexul în q.opt
    index: 0,
    mod
  };
  arata("test");
  renderQuestion();
}

export const etichetaNext = () => stare.test.index === stare.test.intrebari.length - 1 ? "Vezi rezultatul" : "Următoarea";
const selectate = () => stare.test.alegeri[stare.test.index] || [];

export function renderQuestion() {
  const test = stare.test;
  const q = test.intrebari[test.index];
  const total = test.intrebari.length;
  test.checked = false;
  $("progress-text").textContent = `Întrebarea ${test.index + 1} din ${total}`;
  $("bar").style.width = `${(test.index / total) * 100}%`;
  $("q-chapter").textContent = q.multi ? "Alege toate răspunsurile corecte" : "";
  $("q-text").textContent = q.text;
  const im = $("q-img");
  if (q.imagine) { im.src = q.imagine; im.hidden = false; }
  else { im.hidden = true; im.removeAttribute("src"); }
  $("feedback").textContent = "";
  $("feedback").className = "";
  $("q-nr").textContent = "";
  $("next").hidden = true;
  $("next").textContent = etichetaNext();

  $("options").innerHTML = q.opt.map((o, k) =>
    `<button class="option" data-k="${k}">${esc(o.text)}</button>`).join("");
  document.querySelectorAll("#options .option").forEach(b => b.onclick = () => choose(parseInt(b.dataset.k, 10)));
  const sel = selectate();
  if (sel.length) {
    marcheazaAlese(sel);
    $("next").hidden = false;
  }
  emite("intrebare", q);
}

export function marcheazaAlese(sel) {
  document.querySelectorAll("#options .option").forEach((b, i) => b.classList.toggle("selected", sel.includes(i)));
}

function choose(k) {
  const test = stare.test;
  if (test.checked) return;
  const q = test.intrebari[test.index];
  if (q.multi) {
    const s = new Set(selectate());
    s.has(k) ? s.delete(k) : s.add(k);
    test.alegeri[test.index] = [...s];
  } else {
    test.alegeri[test.index] = [k];
  }
  const sel = selectate();
  marcheazaAlese(sel);
  $("next").hidden = sel.length === 0;
  const imediat = test.mod === "imediat";
  $("next").textContent = (imediat && q.multi) ? "Verifică" : etichetaNext();
  emite("ales", q);
  if (imediat && !q.multi) reveal(q);
}

export function reveal(q) {
  stare.test.checked = true;
  const sel = selectate();
  document.querySelectorAll("#options .option").forEach((b, i) => {
    b.disabled = true;
    b.classList.remove("selected");
    const corect = q.corecte.includes(q.opt[i].i);
    if (corect) b.classList.add("correct");
    if (corect && !sel.includes(i)) b.classList.add("missed"); // corect, dar nebifat
    if (!corect && sel.includes(i)) b.classList.add("wrong");
  });
  const p = scor(q, sel);
  if (p === 1) {
    $("feedback").textContent = "Corect.";
    $("feedback").className = "ok";
  } else if (p > 0) {
    $("feedback").textContent = `Parțial corect (${fmt(p)} din 1 punct)`;
    $("feedback").className = "partial";
  } else {
    $("feedback").textContent = "Greșit";
    $("feedback").className = "bad";
  }
  $("q-nr").textContent = `Grila nr. ${q.nr} (${q.capNume})`;
  $("next").hidden = false;
  $("next").textContent = etichetaNext();
  emite("verificat", q);
}

$("next").onclick = () => {
  const test = stare.test;
  const q = test.intrebari[test.index];
  if (test.mod === "imediat" && q.multi && !test.checked) return reveal(q);
  if (test.index < test.intrebari.length - 1) {
    test.index++;
    renderQuestion();
  } else {
    finish();
  }
};

// ---------- 3. Rezultate ----------
export function finish() {
  const test = stare.test;
  emite("terminare", test);
  test.alegeri = test.alegeri.map(a => a || []);
  const istoric = load(KEY.istoric, []);
  const ts = Date.now();
  const rezultate = test.intrebari.map((q, idx) => {
    const alese = test.alegeri[idx].map(k => q.opt[k]);
    const p = scor(q, test.alegeri[idx]);
    const ok = p === 1;
    const rand = { qid: q.id, cap: q.cap, ok, scor: p, ts, alese: alese.map(o => o.i), ordine: q.opt.map(o => o.i) };
    // secundele petrecute pe grilă (vezi timp.js); lipsesc la foaia de răspuns
    const ms = test.timpi && test.timpi[idx];
    if (ms) rand.t = Math.max(1, Math.round(ms / 1000));
    istoric.push(rand);
    return { q, alese, ok, p };
  });
  save(KEY.istoric, istoric);

  const puncte = rezultate.reduce((sum, r) => sum + r.p, 0);
  const total = rezultate.length;
  $("score").textContent = `${fmt(puncte)} / ${total}`;
  $("score-sub").textContent = `${Math.round(puncte / total * 100)}% · ${total === 1 ? "o întrebare" : total + " întrebări"}`;
  // aceeași regulă ca în scor(): 1 = corectă, 0 = greșită (inclusiv fără răspuns), între 0 și 1 = parțială
  const nrCorecte = rezultate.filter(r => r.p === 1).length;
  const nrGresite = rezultate.filter(r => r.p === 0).length;
  const nrPartiale = rezultate.filter(r => r.p > 0 && r.p < 1).length;
  $("score-tally").innerHTML =
    `<span class="${nrCorecte ? "ok" : "zero"}"><strong>${nrCorecte}</strong> ${nrCorecte === 1 ? "corectă" : "corecte"}</span>` +
    `<span class="${nrGresite ? "bad" : "zero"}"><strong>${nrGresite}</strong> ${nrGresite === 1 ? "greșită" : "greșite"}</span>` +
    `<span class="${nrPartiale ? "partial" : "zero"}"><strong>${nrPartiale}</strong> ${nrPartiale === 1 ? "parțială" : "parțiale"}</span>`;

  // pe capitole
  const perCap = {};
  rezultate.forEach(r => {
    perCap[r.q.cap] ??= { ok: 0, total: 0 };
    perCap[r.q.cap].total++;
    perCap[r.q.cap].ok += r.p;
  });
  $("chapter-scores").innerHTML = Object.entries(perCap).map(([id, s]) =>
    `<div class="row"><span>${esc(numeCap[id])}</span><span>${fmt(s.ok)} / ${s.total}</span></div>`).join("");

  // greșite
  const gresite = rezultate.filter(r => !r.ok);
  const coment = load(KEY.coment, {});
  $("wrong-list").innerHTML = gresite.length ? `
  <p class="muted">Verde = corect · verde punctat = corect, dar nebifat · roșu = bifat greșit</p>` +
  gresite.map(r => `
    <div class="card">
      <p class="muted">${esc(r.q.capNume)} · grila nr. ${r.q.nr}</p>
      <p><strong><span data-qid="${esc(r.q.id)}" data-camp="text">${esc(r.q.text)}</span></strong></p>
      ${imgHTML(r.q)}
      ${reviewHTML(r.q, r.q.opt.map(o => o.i), r.alese.map(o => o.i))}
      ${r.p > 0 ? `<p class="partial">Punctaj parțial: ${fmt(r.p)} din 1</p>` : ""}
      <textarea data-qid="${esc(r.q.id)}" placeholder="Comentariu (de ce ai greșit?)">${esc(coment[r.q.id] || "")}</textarea>
    </div>`).join("")
  : `<p>Nicio greșeală. Ești boss de boss!</p>`;
  arata("results");
}

$("again").onclick = () => arata("setup");
