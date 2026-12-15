// Lista testelor pe pauză: formatul din cloud și îmbinarea între dispozitive.
// Ștergerile se țin minte ({id: momentul}), altfel un test terminat pe un dispozitiv
// ar reapărea de pe celălalt.
import { load, save, KEY } from "./nucleu.js";

const PASTRARE = 180 * 24 * 3600e3; // cât ținem minte o ștergere

export const stersePauzate = () => load(KEY.pauzateSterse, {});

// scoate un test din listă (terminat sau șters)
export function scoatePauza(id) {
  try { localStorage.setItem(KEY.pauzateSterse, JSON.stringify({ ...stersePauzate(), [id]: Date.now() })); } catch {}
  save(KEY.pauzate, load(KEY.pauzate, []).filter(x => x.id !== id));
}

// Firestore nu acceptă liste în liste, iar „alegeri” e exact asta ([[0], [1, 2], null]),
// așa că în cloud o trimitem ca text. Ștergerile stau în aceeași listă: {id, sters}.
export function codeazaPauzate(lista, sterse) {
  return [
    ...lista.map(p => ({ ...p, alegeri: JSON.stringify(p.alegeri) })),
    ...Object.entries(sterse).map(([id, sters]) => ({ id: Number(id), sters }))
  ];
}
export function decodeazaPauzate(dinCloud) {
  const lista = [], sterse = {};
  (Array.isArray(dinCloud) ? dinCloud : []).forEach(p => {
    if (p.sters) sterse[p.id] = p.sters;
    else lista.push({ ...p, alegeri: typeof p.alegeri === "string" ? JSON.parse(p.alegeri) : p.alegeri });
  });
  return { lista, sterse };
}

// reunește două variante: la același test câștigă cea mai recentă pauză sau ștergere
export function imbinaPauzate(a, b, acum = Date.now()) {
  const sterse = {};
  [a.sterse, b.sterse].forEach(s => Object.entries(s).forEach(([id, t]) => {
    if (acum - t < PASTRARE) sterse[id] = Math.max(t, sterse[id] || 0);
  }));
  const dupaIdTest = new Map();
  [...a.lista, ...b.lista].forEach(p => {
    const v = dupaIdTest.get(p.id);
    if (!v || p.ts > v.ts) dupaIdTest.set(p.id, p);
  });
  const lista = [...dupaIdTest.values()]
    .filter(p => !(sterse[p.id] >= p.ts))
    .sort((x, y) => x.id - y.id);
  return { lista, sterse };
}
