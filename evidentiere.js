// Evidențieri și notițe pe textul grilelor, ca în Apple Books.
// - butonul cu marker (lângă ★) pornește / oprește modul de evidențiere
// - cu modul pornit, selectezi text din enunț sau din variante → alegi o culoare sau „Notă”
// - o evidențiere cu notă are o bulină lângă ea; apeși pe bulină și vezi nota
//
// Orice element cu data-qid + data-camp ("text" sau "r0".."r4") e un câmp evidențiabil:
// conținutul lui text trebuie să fie exact textul câmpului respectiv al grilei.
import { $, esc, load, save, pe } from "./nucleu.js";
import { dupaId } from "./date.js";
import { stare as stareTest } from "./test.js";

const KEY = "grila_evidentieri"; // {qid: [{id, camp, s, e, c, nota, ts}]}
const KEY_MOD = "grila_mod_evid";
const CULORI = [
  ["galben", "Galben"], ["verde", "Verde"], ["albastru", "Albastru"], ["roz", "Roz"], ["mov", "Mov"]
];
const toateEv = () => load(KEY, {});
const aleGrilei = (qid) => toateEv()[qid] || [];
function scrieGrila(qid, lista) {
  const t = toateEv();
  if (lista.length) t[qid] = lista; else delete t[qid];
  save(KEY, t);
}

let modPornit = false;
try { modPornit = localStorage.getItem(KEY_MOD) === "1"; } catch {}

// textul brut al unui câmp, din datele grilei (ține cont de editări)
function textCamp(qid, camp) {
  const q = dupaId[qid];
  if (!q) return null;
  if (camp === "text") return q.text;
  const i = parseInt(camp.slice(1), 10);
  return q.raspunsuri[i] ?? null;
}

// ---------- desenarea unui câmp ----------
function randeaza(el) {
  const qid = el.dataset.qid, camp = el.dataset.camp;
  const text = textCamp(qid, camp);
  if (text == null) return;
  el.dataset.evid = "1";
  const ev = aleGrilei(qid).filter(h => h.camp === camp && h.s < h.e && h.e <= text.length).sort((a, b) => a.s - b.s);
  if (!ev.length) { if (el.textContent !== text || el.children.length) el.textContent = text; return; }
  let html = "", poz = 0;
  ev.forEach(h => {
    if (h.s < poz) return; // suprapunere (nu ar trebui să existe)
    html += esc(text.slice(poz, h.s));
    html += `<mark class="hl hl-${h.c}" data-hl="${h.id}">${esc(text.slice(h.s, h.e))}</mark>`;
    if (h.nota) html += `<button class="hl-dot hl-${h.c}" data-hl="${h.id}" aria-label="Vezi notița"></button>`;
    poz = h.e;
  });
  html += esc(text.slice(poz));
  el.innerHTML = html;
}
const reranda = (qid, camp) =>
  document.querySelectorAll(`[data-qid="${CSS.escape(qid)}"][data-camp${camp ? `="${camp}"` : ""}]`).forEach(randeaza);

// orice câmp nou apărut în pagină se desenează automat
const nedesenate = () => document.querySelectorAll("[data-camp][data-qid]:not([data-evid])").forEach(randeaza);
new MutationObserver(nedesenate).observe(document.body, { childList: true, subtree: true });

// ---------- butonul de mod (lângă ★) ----------
const ICO = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15.5 4.5l4 4L10 18l-5 1 1-5z"/><path d="M13 7l4 4"/><path d="M4 21.5h7" class="hl-ink"/></svg>`;
function stilizeazaBtn(b) {
  b.classList.toggle("on", modPornit);
  b.title = modPornit ? "Evidențiere pornită: selectează text (click ca să oprești)" : "Evidențiază text și adaugă notițe";
  b.setAttribute("aria-label", b.title);
  b.setAttribute("aria-pressed", String(modPornit));
}
function butonMod() {
  const b = document.createElement("button");
  b.className = "hl-btn";
  b.innerHTML = ICO;
  stilizeazaBtn(b);
  return b;
}
// după fiecare ★ (mai puțin în foaia de răspuns, unde nu se văd încă răspunsurile)
function injecteazaButoane() {
  document.querySelectorAll(".mark-btn").forEach(st => {
    if (st.closest("#sheet-questions")) return;
    if (st.nextElementSibling && st.nextElementSibling.classList.contains("hl-btn")) return;
    st.after(butonMod());
  });
}
new MutationObserver(injecteazaButoane).observe(document.body, { childList: true, subtree: true });

function seteazaMod(v) {
  modPornit = v;
  try { localStorage.setItem(KEY_MOD, v ? "1" : "0"); } catch {}
  document.querySelectorAll(".hl-btn").forEach(stilizeazaBtn);
  document.body.classList.toggle("evid-on", v);
  if (v) toast("Evidențiere pornită. Selectează text din enunț sau din variante.");
  else ascunde();
}
document.body.classList.toggle("evid-on", modPornit);

// ---------- popover-ul (bara de culori / nota) ----------
const pop = document.createElement("div");
pop.className = "hl-pop";
pop.hidden = true;
pop.setAttribute("role", "dialog");
document.body.appendChild(pop);
// click-urile în popover nu trebuie să strice selecția
pop.addEventListener("mousedown", (e) => { if (!e.target.closest("textarea")) e.preventDefault(); });

let stare = null; // {tip:"nou", qid, camp, s, e} sau {tip:"existent", qid, id}

function pozitioneaza(rect) {
  pop.hidden = false;
  pop.style.left = "0px"; pop.style.top = "0px";
  const w = pop.offsetWidth, h = pop.offsetHeight;
  const jos = matchMedia("(hover: none)").matches; // pe telefon, sub selecție (meniul sistemului e deasupra)
  let top = jos ? rect.bottom + 10 : rect.top - h - 10;
  if (top < 70) top = rect.bottom + 10;
  if (top + h > innerHeight - 8) top = Math.max(70, rect.top - h - 10);
  let left = rect.left + rect.width / 2 - w / 2;
  left = Math.max(8, Math.min(left, innerWidth - w - 8));
  pop.style.left = left + "px";
  pop.style.top = top + "px";
}
function ascunde() { pop.hidden = true; stare = null; }

const bila = (c, activ) => `<button class="hl-sw hl-${c[0]}${activ ? " on" : ""}" data-c="${c[0]}" aria-label="${c[1]}" title="${c[1]}"></button>`;

function arataBara(rect, culoareActiva, areNota, nota) {
  pop.innerHTML = `
    ${nota ? `<p class="hl-pop-note">${esc(nota)}</p>` : ""}
    <div class="hl-pop-row">
      ${CULORI.map(c => bila(c, c[0] === culoareActiva)).join("")}
      <span class="hl-sep"></span>
      <button class="hl-act" data-act="nota">${areNota ? "Editează nota" : "Notă"}</button>
      ${stare.tip === "existent" ? `<button class="hl-act hl-del" data-act="sterge">Șterge</button>` : ""}
    </div>`;
  pozitioneaza(rect);
}

function arataEditorNota(rect, text) {
  pop.innerHTML = `
    <textarea class="hl-ta" rows="4" placeholder="Scrie notița…">${esc(text || "")}</textarea>
    <div class="hl-pop-row hl-pop-end">
      ${text ? `<button class="hl-act hl-del" data-act="sterge-nota">Șterge nota</button>` : ""}
      <button class="hl-act" data-act="anuleaza">Anulează</button>
      <button class="hl-act hl-save" data-act="salveaza-nota">Salvează</button>
    </div>`;
  pozitioneaza(rect);
  const ta = pop.querySelector("textarea");
  ta.focus();
  ta.setSelectionRange(ta.value.length, ta.value.length);
  ta.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); pop.querySelector('[data-act="salveaza-nota"]').click(); }
  });
}

// ---------- selecția de text ----------
const camp = (n) => (n && (n.nodeType === 1 ? n : n.parentElement))?.closest("[data-camp][data-qid]");
function offset(el, nod, off) {
  const r = document.createRange();
  r.setStart(el, 0);
  r.setEnd(nod, off);
  return r.toString().length;
}

function laSelectie() {
  if (!modPornit) return;
  const sel = getSelection();
  if (!sel || !sel.rangeCount || sel.isCollapsed) return;
  const r = sel.getRangeAt(0);
  const a = camp(r.startContainer), b = camp(r.endContainer);
  if (!a || a !== b) return;
  let s = offset(a, r.startContainer, r.startOffset), e = offset(a, r.endContainer, r.endOffset);
  const text = a.textContent;
  while (s < e && /\s/.test(text[s])) s++;       // fără spații la margini
  while (e > s && /\s/.test(text[e - 1])) e--;
  const lit = (ch) => !!ch && /[\p{L}\p{N}]/u.test(ch); // extinde la cuvinte întregi
  while (s > 0 && lit(text[s - 1]) && lit(text[s])) s--;
  while (e < text.length && lit(text[e]) && lit(text[e - 1])) e++;
  if (e <= s) return;
  stare = { tip: "nou", qid: a.dataset.qid, camp: a.dataset.camp, s, e, rect: r.getBoundingClientRect() };
  arataBara(stare.rect, null, false);
}

let tSel = 0;
document.addEventListener("pointerup", (e) => {
  if (e.target.closest(".hl-pop")) return;
  setTimeout(laSelectie, 10);
});
document.addEventListener("keyup", (e) => { if (e.shiftKey) laSelectie(); });
// pe telefon, selecția se ajustează din „mânere”, fără pointerup
document.addEventListener("selectionchange", () => {
  if (!matchMedia("(hover: none)").matches) return;
  clearTimeout(tSel);
  tSel = setTimeout(laSelectie, 450);
});

// ---------- salvarea ----------
function adauga(c) {
  const { qid, camp: cp, s, e } = stare;
  let lista = aleGrilei(qid);
  // ce se suprapune cu selecția se unește cu ea (păstrăm notele)
  const supr = lista.filter(h => h.camp === cp && h.s < e && h.e > s);
  const nou = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    camp: cp,
    s: Math.min(s, ...supr.map(h => h.s)),
    e: Math.max(e, ...supr.map(h => h.e)),
    c,
    nota: supr.map(h => h.nota).filter(Boolean).join("\n"),
    ts: Date.now()
  };
  lista = lista.filter(h => !supr.includes(h)).concat(nou);
  scrieGrila(qid, lista);
  getSelection().removeAllRanges();
  reranda(qid, cp);
  return nou;
}
function modifica(qid, id, f) {
  const lista = aleGrilei(qid);
  const h = lista.find(x => x.id === id);
  if (!h) return null;
  f(h);
  scrieGrila(qid, lista);
  reranda(qid, h.camp);
  return h;
}
const rectDe = (qid, id) => {
  const el = document.querySelector(`[data-qid="${CSS.escape(qid)}"] [data-hl="${id}"]`);
  return el ? el.getBoundingClientRect() : pop.getBoundingClientRect();
};

pop.addEventListener("click", (e) => {
  const sw = e.target.closest(".hl-sw");
  const act = e.target.closest("[data-act]")?.dataset.act;
  if (!stare) return;
  if (sw) {
    if (stare.tip === "nou") {
      const h = adauga(sw.dataset.c);
      stare = { tip: "existent", qid: stare.qid, id: h.id };
      arataBara(rectDe(stare.qid, h.id), h.c, !!h.nota, h.nota);
    } else {
      const h = modifica(stare.qid, stare.id, x => { x.c = sw.dataset.c; });
      if (h) arataBara(rectDe(stare.qid, h.id), h.c, !!h.nota, h.nota);
    }
    return;
  }
  if (act === "nota") {
    if (stare.tip === "nou") {
      const h = adauga("galben");
      stare = { tip: "existent", qid: stare.qid, id: h.id };
    }
    const h = aleGrilei(stare.qid).find(x => x.id === stare.id);
    arataEditorNota(rectDe(stare.qid, stare.id), h && h.nota);
  } else if (act === "salveaza-nota") {
    const v = pop.querySelector("textarea").value.trim();
    modifica(stare.qid, stare.id, x => { x.nota = v; });
    ascunde();
  } else if (act === "sterge-nota") {
    modifica(stare.qid, stare.id, x => { x.nota = ""; });
    ascunde();
  } else if (act === "anuleaza") {
    ascunde();
  } else if (act === "sterge") {
    const lista = aleGrilei(stare.qid);
    const h = lista.find(x => x.id === stare.id);
    if (h && h.nota && !confirm("Ștergi evidențierea împreună cu notița ei?")) return;
    scrieGrila(stare.qid, lista.filter(x => x.id !== stare.id));
    if (h) reranda(stare.qid, h.camp);
    ascunde();
  }
});

// click pe o evidențiere sau pe bulina ei
document.addEventListener("click", (e) => {
  const b = e.target.closest(".hl-btn");
  if (b) { e.preventDefault(); seteazaMod(!modPornit); return; }
  const m = e.target.closest("mark.hl, .hl-dot");
  if (m) {
    const sel = getSelection();
    if (m.tagName === "MARK" && sel && !sel.isCollapsed) return; // e o selecție nouă, nu un click
    const c = camp(m);
    const h = c && aleGrilei(c.dataset.qid).find(x => x.id === m.dataset.hl);
    if (!h) return;
    e.preventDefault();
    e.stopPropagation();
    stare = { tip: "existent", qid: c.dataset.qid, id: h.id };
    const r = (c.querySelector(`mark[data-hl="${h.id}"]`) || m).getBoundingClientRect();
    // cu modul oprit, doar evidențierile cu notă se deschid (ca să vezi nota)
    if (!modPornit && !h.nota) return;
    arataBara(r, h.c, !!h.nota, h.nota);
    return;
  }
  if (!pop.hidden && !e.target.closest(".hl-pop")) {
    const sel = getSelection();
    if (sel && !sel.isCollapsed && camp(sel.anchorNode)) return; // tocmai s-a selectat ceva
    ascunde();
  }
}, true);
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !pop.hidden) ascunde(); });
addEventListener("scroll", () => { if (!pop.hidden && stare && stare.tip === "nou") ascunde(); }, { passive: true });

// ---------- mesaj scurt ----------
const t = document.createElement("div");
t.className = "hl-toast";
t.setAttribute("role", "status");
document.body.appendChild(t);
let tT = 0;
function toast(msg) {
  t.textContent = msg;
  t.classList.add("on");
  clearTimeout(tT);
  tT = setTimeout(() => t.classList.remove("on"), 2600);
}

// ---------- în timpul testului ----------
// Înainte de răspuns nu se poate evidenția nimic (și nu se văd evidențierile, ca să nu
// trădeze răspunsul); butonul de marker apare abia după ce ai răspuns la grilă.
//  - „Aflu imediat”: după verificare, enunțul și variantele devin evidențiabile
//  - „Rezultat la final”: după ce ai bifat un răspuns, enunțul devine evidențiabil
//    (variantele rămân butoane, ca să-ți poți schimba răspunsul)
function aRaspuns() {
  const test = stareTest.test;
  if (!test || test.foaie) return false;
  if (test.checked) return true;
  return test.mod === "final" && (test.alegeri[test.index] || []).length > 0;
}
function stareRaspuns() {
  const da = aRaspuns();
  $("view-test").classList.toggle("neraspuns", !da);
  if (da) campEnunt();
}
function campEnunt() {
  const test = stareTest.test;
  const q = test && test.intrebari[test.index];
  if (!q) return;
  [...$("q-text").childNodes].forEach(n => {
    if (n.nodeType !== 3 || !n.textContent.trim()) return;
    const s = document.createElement("span");
    s.dataset.qid = q.id;
    s.dataset.camp = "text";
    s.textContent = n.textContent;
    n.replaceWith(s);
  });
}
function campuriTest() {
  const test = stareTest.test;
  const q = test && test.intrebari[test.index];
  if (!q) return;
  stareRaspuns();
  document.querySelectorAll("#options .option").forEach((b, k) => {
    if (b.tagName !== "BUTTON") return;
    const d = document.createElement("div");
    d.className = b.className + " static";
    const s = document.createElement("span");
    s.dataset.qid = q.id;
    s.dataset.camp = "r" + q.opt[k].i;
    s.textContent = q.opt[k].text;
    d.appendChild(s);
    b.replaceWith(d);
  });
}
pe("verificat", campuriTest);
pe("intrebare", () => { ascunde(); stareRaspuns(); });
pe("ales", stareRaspuns);

// tasta H (taste.js): pornește / oprește markerul, doar dacă butonul lui e disponibil
export function comutaMarker() {
  if (stareTest.test && !aRaspuns()) return false;
  seteazaMod(!modPornit);
  return true;
}
// după import / sincronizare: evidențierile din pagină se redesenează
pe("sincronizat", () => document.querySelectorAll("[data-evid]").forEach(randeaza));

export const Evid = {
  pentru: aleGrilei,
  toate: toateEv,
  reranda,
  // la editarea unei grile: evidențierile din câmpurile schimbate nu mai au sens
  stergeCampuri(qid, campuri) {
    scrieGrila(qid, aleGrilei(qid).filter(h => !campuri.includes(h.camp)));
  }
};

injecteazaButoane();
nedesenate();
