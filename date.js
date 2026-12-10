// Grilele: încărcarea capitolelor la nevoie, indexul lor și editările tale.
import { CAPITOLE } from "./date/index.js";
import { $, esc, load, save, KEY, emite } from "./nucleu.js";

// ---------- Capitolele (disponibile imediat, fără grile) ----------
export const capitole = CAPITOLE.map(c => ({ ...c }));
export const numeCap = Object.fromEntries(capitole.map(c => [c.id, c.nume]));
const ordineCap = Object.fromEntries(capitole.map((c, i) => [c.id, i]));
export const totalGrile = () => capitole.reduce((s, c) => s + c.grile, 0);
export const capDin = (qid) => String(qid).replace(/_\d+$/, ""); // "cap2_17" -> "cap2"

// ---------- Grilele încărcate ----------
export const dupaId = {};   // qid -> grila (cu nr, cap, capNume, multi, corecte)
const peCap = {};           // cap -> [grile], doar pentru capitolele încărcate
const original = {};        // qid -> varianta din fișiere (pentru editări)

export const incarcat = (id) => !!peCap[id];
export const grileCap = (id) => peCap[id] || [];
export const toate = () => capitole.flatMap(c => peCap[c.id] || []); // în ordinea capitolelor
export const cmpIndex = (a, b) => (ordineCap[a.cap] - ordineCap[b.cap]) || (a.nr - b.nr);

// fișierele din date/ apelează adaugaIntrebari("cap1", "Nume", [...])
const primite = {};
window.adaugaIntrebari = (id, nume, intrebari) => { (primite[id] ??= []).push(...intrebari); };

function script(src) {
  return new Promise((ok, eroare) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = () => { s.remove(); ok(); };
    s.onerror = () => { s.remove(); eroare(new Error("Nu am putut încărca " + src)); };
    document.head.appendChild(s);
  });
}

const promisiuni = {};
function incarcaCap(id) {
  const c = capitole.find(x => x.id === id);
  if (!c) return Promise.resolve();
  return promisiuni[id] ??= script(c.fisier).then(() => {
    const lista = primite[id] || [];
    delete primite[id];
    if (!lista.length) throw new Error(`Capitolul ${id} nu are grile`);
    peCap[id] = lista.map((q, idx) => {
      original[q.id] = { text: q.text, raspunsuri: [...q.raspunsuri], corect: q.corect };
      const item = { ...q, nr: idx + 1, cap: id, capNume: c.nume };
      pune(item, efectiv(q.id));
      dupaId[q.id] = item;
      return item;
    });
    c.grile = lista.length;
    emite("capitol-incarcat", id);
  }).catch(e => { delete promisiuni[id]; throw e; });
}

// asigură că sunt încărcate capitolele date (id-uri), respectiv capitolele unor grile (qid-uri)
export const asigura = (ids) => Promise.all([...new Set(ids)].map(incarcaCap));
export const asiguraGrile = (qids) => asigura([...qids].map(capDin));
export const asiguraToate = () => asigura(capitole.map(c => c.id));

// ---------- Ajutoare ----------
// Întrebările la care ultimul răspuns a fost greșit (merge și fără grilele încărcate)
export function greseliRecente() {
  const ultim = {};
  load(KEY.istoric, []).forEach(r => { ultim[r.qid] = r.ok; });
  return new Set(Object.keys(ultim).filter(id => ultim[id] === false && numeCap[capDin(id)]));
}

export const imgHTML = (q) => q.imagine
  ? `<img class="q-img" src="${esc(q.imagine)}" alt="Enunț ilustrat">` : "";

// ordine = indecșii originali ai variantelor, în ordinea în care se afișează
// alese = indecșii originali bifați de tine (sau undefined dacă nu se știu)
export function reviewHTML(q, ordine, alese) {
  return ordine.map(i => {
    const corect = q.corecte.includes(i);
    const ales = !!alese && alese.includes(i);
    let cls = "";
    if (corect) cls = "correct" + (alese && !ales ? " missed" : "");
    else if (ales) cls = "wrong";
    return `<div class="option static ${cls}"><span data-qid="${esc(q.id)}" data-camp="r${i}">${esc(q.raspunsuri[i])}</span></div>`;
  }).join("");
}

// comentariile la grile: orice <textarea data-qid> din pagină se salvează singur
document.addEventListener("input", (e) => {
  const t = e.target;
  if (!t.matches || !t.matches("textarea[data-qid]")) return;
  const c = load(KEY.coment, {});
  if (t.value.trim()) c[t.dataset.qid] = t.value; else delete c[t.dataset.qid];
  save(KEY.coment, c);
});

// ---------- Editările tale (enunț, variante, răspunsuri corecte) ----------
// Originalul rămâne în fișiere; editarea se aplică peste grila încărcată.
const editari = () => load(KEY.editari, {}); // {qid: {text, raspunsuri:[...], corect:[...]}}

function pune(obj, v) {
  obj.text = v.text;
  obj.raspunsuri = [...v.raspunsuri];
  obj.corect = v.corect;
  obj.corecte = [].concat(v.corect);
  obj.multi = Array.isArray(v.corect);
}

// valoarea efectivă a unei grile: editarea, dacă există, altfel originalul
function efectiv(qid) {
  const e = editari()[qid];
  const o = original[qid];
  if (!e) return o;
  return {
    text: e.text ?? o.text,
    raspunsuri: e.raspunsuri ?? o.raspunsuri,
    // o grilă cu mai multe răspunsuri rămâne „multiplă” (listă) chiar dacă ai lăsat unul singur
    corect: e.corect ? (Array.isArray(o.corect) || e.corect.length > 1 ? [...e.corect] : e.corect[0]) : o.corect
  };
}
const aplica = (qid) => { if (dupaId[qid]) pune(dupaId[qid], efectiv(qid)); };

export const Editari = {
  original: (qid) => original[qid],
  esteEditata: (qid) => !!editari()[qid],
  // nou = {text, raspunsuri, corect:[indecși]}
  salveaza(qid, nou) {
    const t = editari();
    const o = original[qid];
    const la = (a) => JSON.stringify([].concat(a).sort());
    const identic = nou.text === o.text && JSON.stringify(nou.raspunsuri) === JSON.stringify(o.raspunsuri) && la(nou.corect) === la(o.corect);
    if (identic) delete t[qid]; else t[qid] = nou;
    save(KEY.editari, t);
    aplica(qid);
  },
  revino(qid) {
    const t = editari();
    delete t[qid];
    save(KEY.editari, t);
    aplica(qid);
  },
  // după import sau după ce datele vin din cloud
  reaplica() { Object.keys(dupaId).forEach(aplica); }
};

// mesaj când grilele nu se pot încărca (offline, fără copie salvată)
export function eroareIncarcare(el) {
  const m = `<p class="error">Nu am putut încărca grilele. Verifică conexiunea la internet și încearcă din nou.</p>`;
  if (el) el.innerHTML = m;
  return m;
}
