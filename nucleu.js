// Nucleul site-ului: utilitare, salvarea în browser, evenimente și ecrane.
// Toate celelalte module îl folosesc; el nu depinde de niciunul.

// ---------- Utilitare ----------
export const $ = (id) => document.getElementById(id);
export const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const LITERE = ["A", "B", "C", "D", "E", "F"];
export const fmt = (n) => String(Math.round(n * 100) / 100).replace(".", ",");

// Fisher-Yates
export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------- Date salvate în browser ----------
export const KEY = {
  istoric: "grila_istoric",         // [{qid, cap, ok, scor, ts, alese, ordine}]
  coment: "grila_comentarii",       // {qid: "text"}
  inCurs: "grila_in_curs",          // vechiul test pus pe pauză (se mută automat în „pauzate”)
  pauzate: "grila_pauzate",
  pauzateSterse: "grila_pauzate_sterse", // {id: ts}, ca ștergerile să ajungă pe toate dispozitivele
  capcane: "grila_capcane",
  evidentieri: "grila_evidentieri",
  editari: "grila_editari"
};
export function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
export function save(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { alert("Nu am putut salva datele în browser."); return; }
  emite("salvat", key);
}

// ---------- Evenimente ----------
// În loc ca un fișier să rescrie funcțiile altuia, fiecare anunță ce s-a întâmplat
// („intrebare”, „verificat”, „terminare”, „ecran”, „salvat”, „sincronizat”…),
// iar cine are nevoie ascultă.
const ascultatori = {};
export function pe(ev, fn) { (ascultatori[ev] ??= []).push(fn); }
export function emite(ev, ...arg) {
  (ascultatori[ev] || []).forEach(fn => {
    try { fn(...arg); } catch (e) { console.error(`Eroare la evenimentul „${ev}”`, e); }
  });
}

// ---------- Ecrane ----------
// Singurul loc care arată / ascunde ecranele și ține meniul la zi.
// ecran(nume, {tab, intra, lat}):
//   tab   = butonul din meniu marcat activ (implicit chiar numele; null = niciunul)
//   intra = funcție apelată la fiecare deschidere (poate fi async, de ex. încarcă grile)
//   lat   = pagina mai lată (foaia de răspuns)
// Secțiunea ecranului e elementul cu id="view-<nume>".
const ecrane = {};
let curent = null, deschidere = 0;

export function ecran(nume, opt = {}) {
  ecrane[nume] = { tab: nume, ...opt };
}
export const ecranCurent = () => curent;

export async function arata(nume, { sus = true } = {}) {
  const e = ecrane[nume];
  if (!e) throw new Error(`Ecran necunoscut: ${nume}`);
  const nr = ++deschidere;
  // partea sincronă din intra() desenează imediat; ce urmează după un await (încărcarea
  // grilelor) se termină cu ecranul deja vizibil
  let gata;
  try { gata = e.intra && e.intra(); } catch (err) { console.error(err); }
  Object.keys(ecrane).forEach(n => { const s = $("view-" + n); if (s) s.hidden = n !== nume; });
  document.querySelectorAll(".tabs .nav").forEach(b => b.classList.toggle("active", b.dataset.tab === e.tab));
  document.body.classList.toggle("is-home", nume === "home");
  document.querySelector("main").classList.toggle("wide", !!e.lat);
  curent = nume;
  if (sus) scrollTo(0, 0);
  emite("ecran", nume);
  try { await gata; } catch (err) { console.error(err); }
  return nr === deschidere;
}

// butoanele din meniu: <button class="nav" data-tab="nume">
document.querySelectorAll(".tabs .nav[data-tab]").forEach(b => {
  b.addEventListener("click", () => arata(b.dataset.tab));
});
