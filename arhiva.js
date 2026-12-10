// Arhiva: toate grilele, într-o singură listă, cu căutare și filtre.
// Pe fiecare grilă: ★, evidențiere cu notițe, comentariu și editarea grilei.
import { $, esc, load, LITERE, KEY, ecran, arata } from "./nucleu.js";
import { capitole, incarcat, toate, dupaId, asiguraToate, greseliRecente, imgHTML, reviewHTML, Editari, eroareIncarcare } from "./date.js";
import { Evid } from "./evidentiere.js";
import { stilizeaza } from "./capcane.js";

const main = document.querySelector("main");
const KEY_CAPCANE = "grila_capcane";

const sec = document.createElement("section");
sec.id = "view-arhiva";
sec.hidden = true;
sec.innerHTML = `
  <div class="page-head">
    <h1>Arhivă</h1>
    <p class="lead">Toate grilele, una sub alta. Evidențiezi text și pui notițe cu butonul de lângă ★, iar cu „Editează” corectezi o grilă.</p>
  </div>
  <div class="arch-bar">
    <div class="arch-bar-row">
      <input type="search" id="arch-q" placeholder="Caută în enunțuri, variante și notițe" aria-label="Caută">
      <select id="arch-cap" aria-label="Capitol"></select>
    </div>
    <div class="arch-bar-row">
      <div class="arch-filters" role="group" aria-label="Filtre">
        <button class="chip-btn on" data-f="toate">Toate</button>
        <button class="chip-btn" data-f="gresite">De refăcut</button>
        <button class="chip-btn" data-f="neincercate">Neîncercate</button>
        <button class="chip-btn" data-f="note">Cu notițe</button>
        <button class="chip-btn" data-f="capcane">Capcană</button>
        <button class="chip-btn" data-f="editate">Editate</button>
      </div>
      <label class="arch-toggle"><input type="checkbox" id="arch-rasp" class="switch" checked><span>Răspunsuri</span></label>
    </div>
    <p id="arch-count" class="muted"></p>
  </div>
  <div id="arch-list"></div>`;
main.appendChild(sec);

ecran("arhiva", { intra: intraArhiva });

// arhiva are nevoie de toate capitolele
async function intraArhiva() {
  if (!capitole.every(c => incarcat(c.id))) $("arch-list").innerHTML = `<p class="muted arch-empty">Se încarcă grilele…</p>`;
  try { await asiguraToate(); }
  catch (e) { console.error(e); return eroareIncarcare($("arch-list")); }
  renderArhiva();
}

let filtru = "toate";
const editare = new Set(); // grilele deschise pentru editare

$("arch-cap").innerHTML = `<option value="">Toate capitolele</option>` +
  capitole.map((c, i) => `<option value="${esc(c.id)}">Capitolul ${i + 1}: ${esc(c.nume)}</option>`).join("");

const fara = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// starea fiecărei grile, din istoric: ultima încercare + câte încercări
function stari() {
  const st = {};
  load(KEY.istoric, []).forEach(r => {
    const x = (st[r.qid] ??= { n: 0, ultim: null });
    x.n++;
    x.ultim = r.scor ?? (r.ok ? 1 : 0);
  });
  return st;
}

function eticheta(s) {
  if (!s) return `<span class="st st-new">Neîncercată</span>`;
  const ori = `${s.n} ${s.n === 1 ? "încercare" : "încercări"}`;
  if (s.ultim === 1) return `<span class="st st-ok">Corectă · ${ori}</span>`;
  if (s.ultim > 0) return `<span class="st st-part">Parțială · ${ori}</span>`;
  return `<span class="st st-bad">Greșită · ${ori}</span>`;
}

const ICO_EDIT = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M10.5 2.5l3 3L6 13H3v-3z"/></svg>`;

function cardHTML(q, st, coment) {
  const ed = Editari.esteEditata(q.id);
  const nrNote = Evid.pentru(q.id).filter(h => h.nota).length;
  const head = `<div class="arch-head">
      <span class="arch-nr">${esc(q.cap.replace("cap", "C"))}·${q.nr}</span>
      ${eticheta(st)}
      ${ed ? `<span class="st st-ed">Editată</span>` : ""}
      ${nrNote ? `<span class="st st-note">${nrNote} ${nrNote === 1 ? "notiță" : "notițe"}</span>` : ""}
      <button class="ghost small arch-edit" data-edit="${esc(q.id)}">${ICO_EDIT}<span>${editare.has(q.id) ? "Închide" : "Editează"}</span></button>
    </div>`;
  if (editare.has(q.id)) return head + formHTML(q);
  return head + `
    <p class="arch-q"><strong><button class="mark-btn" data-mark="${esc(q.id)}"></button><span data-qid="${esc(q.id)}" data-camp="text">${esc(q.text)}</span></strong></p>
    ${imgHTML(q).replace("<img ", '<img loading="lazy" ')}
    ${reviewHTML(q, q.raspunsuri.map((_, i) => i))}
    <textarea data-qid="${esc(q.id)}" placeholder="Comentariu">${esc(coment[q.id] || "")}</textarea>`;
}

function formHTML(q) {
  const ed = Editari.esteEditata(q.id);
  return `<div class="arch-form" data-form="${esc(q.id)}">
    <label class="field"><span class="field-label">Enunț</span>
      <textarea class="af-text" rows="3">${esc(q.text)}</textarea></label>
    <p class="field-label">Variante <span class="muted">· bifează răspunsurile corecte</span></p>
    ${q.raspunsuri.map((r, i) => `
      <div class="af-row">
        <label class="af-ok" title="Răspuns corect"><input type="checkbox" class="af-c" value="${i}" ${q.corecte.includes(i) ? "checked" : ""}><b>${LITERE[i]}</b></label>
        <textarea class="af-r" rows="2" data-i="${i}">${esc(r)}</textarea>
      </div>`).join("")}
    <p class="error af-err" role="alert"></p>
    <div class="btn-row">
      <button class="primary af-save">Salvează</button>
      <button class="ghost af-cancel">Anulează</button>
      ${ed ? `<button class="danger af-orig">Revino la original</button>` : ""}
    </div>
    <p class="hint">Modificările se văd peste tot pe site (teste, statistici). Originalul din culegere rămâne neatins și poți reveni oricând la el.</p>
  </div>`;
}

function filtrate() {
  const cap = $("arch-cap").value;
  const cauta = fara($("arch-q").value.trim());
  const st = stari();
  const coment = load(KEY.coment, {});
  const capcane = new Set(load(KEY_CAPCANE, []));
  const gres = greseliRecente();
  const lista = toate().filter(q => {
    if (cap && q.cap !== cap) return false;
    if (filtru === "gresite" && !gres.has(q.id)) return false;
    if (filtru === "neincercate" && st[q.id]) return false;
    if (filtru === "capcane" && !capcane.has(q.id)) return false;
    if (filtru === "editate" && !(Editari.esteEditata(q.id))) return false;
    if (filtru === "note" && !(Evid.pentru(q.id).some(h => h.nota)) && !coment[q.id]) return false;
    if (cauta) {
      const note = Evid.pentru(q.id).map(h => h.nota).join(" ");
      const tot = fara([q.text, ...q.raspunsuri, coment[q.id] || "", note, `${q.cap.replace("cap", "c")}·${q.nr}`].join(" "));
      if (!cauta.split(/\s+/).every(w => tot.includes(w))) return false;
    }
    return true;
  });
  return { lista, st, coment };
}

function renderArhiva() {
  const { lista, st, coment } = filtrate();
  $("arch-count").textContent = lista.length === toate().length
    ? `${lista.length} grile`
    : `${lista.length} din ${toate().length} grile`;
  $("arch-list").classList.toggle("fara-rasp", !$("arch-rasp").checked);
  $("arch-list").innerHTML = lista.length
    ? lista.map(q => `<article class="card arch-card" id="g-${esc(q.id)}">${cardHTML(q, st[q.id], coment)}</article>`).join("")
    : `<p class="muted arch-empty">Nicio grilă nu se potrivește.</p>`;
  stele($("arch-list"));
}

const stele = (el) => el.querySelectorAll(".mark-btn").forEach(stilizeaza);

function rerandaCard(qid) {
  const el = document.getElementById("g-" + qid);
  if (!el) return;
  el.innerHTML = cardHTML(dupaId[qid], stari()[qid], load(KEY.coment, {}));
  stele(el);
}

let tCaut = 0;
$("arch-q").addEventListener("input", () => { clearTimeout(tCaut); tCaut = setTimeout(renderArhiva, 180); });
$("arch-cap").onchange = renderArhiva;
$("arch-rasp").onchange = () => $("arch-list").classList.toggle("fara-rasp", !$("arch-rasp").checked);
sec.querySelector(".arch-filters").addEventListener("click", (e) => {
  const b = e.target.closest("[data-f]");
  if (!b) return;
  filtru = b.dataset.f;
  sec.querySelectorAll("[data-f]").forEach(x => x.classList.toggle("on", x === b));
  renderArhiva();
});

$("arch-list").addEventListener("click", (e) => {
  const eb = e.target.closest("[data-edit]");
  if (eb) {
    const id = eb.dataset.edit;
    editare.has(id) ? editare.delete(id) : editare.add(id);
    rerandaCard(id);
    if (editare.has(id)) document.querySelector(`#g-${CSS.escape(id)} .af-text`)?.focus();
    return;
  }
  const form = e.target.closest("[data-form]");
  if (!form) return;
  const qid = form.dataset.form;
  if (e.target.closest(".af-cancel")) { editare.delete(qid); rerandaCard(qid); return; }
  if (e.target.closest(".af-orig")) {
    if (!confirm("Revii la textul original al grilei? Modificările tale se pierd.")) return;
    const inainte = { ...dupaId[qid], raspunsuri: [...dupaId[qid].raspunsuri] };
    Editari.revino(qid);
    curataEvidentieri(qid, inainte);
    editare.delete(qid);
    rerandaCard(qid);
    return;
  }
  if (e.target.closest(".af-save")) {
    const text = form.querySelector(".af-text").value.trim();
    const raspunsuri = [...form.querySelectorAll(".af-r")].map(t => t.value.trim());
    const corect = [...form.querySelectorAll(".af-c:checked")].map(c => parseInt(c.value, 10));
    const err = form.querySelector(".af-err");
    if (!text) return err.textContent = "Enunțul nu poate fi gol.";
    if (raspunsuri.some(r => !r)) return err.textContent = "Completează toate variantele.";
    if (!corect.length) return err.textContent = "Bifează cel puțin un răspuns corect.";
    const q = dupaId[qid];
    const inainte = { text: q.text, raspunsuri: [...q.raspunsuri] };
    const schimbate = campuriSchimbate(inainte, { text, raspunsuri });
    const cuEvid = Evid.pentru(qid).filter(h => schimbate.includes(h.camp));
    if (cuEvid.length && !confirm(`Ai ${cuEvid.length === 1 ? "o evidențiere" : cuEvid.length + " evidențieri"} pe textul pe care l-ai schimbat. Se vor șterge. Continui?`)) return;
    Editari.salveaza(qid, { text, raspunsuri, corect });
    if (schimbate.length) Evid.stergeCampuri(qid, schimbate);
    editare.delete(qid);
    rerandaCard(qid);
  }
});

function campuriSchimbate(a, b) {
  const c = [];
  if (a.text !== b.text) c.push("text");
  a.raspunsuri.forEach((r, i) => { if (r !== b.raspunsuri[i]) c.push("r" + i); });
  return c;
}
function curataEvidentieri(qid, inainte) {
  const s = campuriSchimbate(inainte, dupaId[qid]);
  if (s.length) Evid.stergeCampuri(qid, s);
}

// deschide arhiva la o anumită grilă (din profil)
export async function deschideInArhiva(qid) {
  filtru = "toate";
  sec.querySelectorAll("[data-f]").forEach(x => x.classList.toggle("on", x.dataset.f === "toate"));
  $("arch-q").value = "";
  $("arch-cap").value = "";
  await arata("arhiva");
  const el = document.getElementById("g-" + qid);
  if (el) {
    el.scrollIntoView({ block: "center" });
    el.classList.add("flash");
    setTimeout(() => el.classList.remove("flash"), 1400);
  }
}
