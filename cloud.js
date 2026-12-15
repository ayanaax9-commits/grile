import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, collection, getDocs, runTransaction }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { load, KEY, pe, emite } from "./nucleu.js";
import { Editari } from "./date.js";
import { stersePauzate, codeazaPauzate, decodeazaPauzate, imbinaPauzate } from "./pauzate.js";

// 👉 lipește aici configurația ta din consola Firebase
const firebaseConfig = {
  apiKey: "AIzaSyBAzPQOmGlO8nUEWXr_56WkyFsH1WIFac8",
  authDomain: "umft-grile.firebaseapp.com",
  projectId: "umft-grile",
  storageBucket: "umft-grile.firebasestorage.app",
  messagingSenderId: "193512422372",
  appId: "1:193512422372:web:1b1b2bd0da5461cb1a65f1"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const KEY_MODIFICAT = "grila_modificat"; // când s-a schimbat ultima oară ceva sincronizat, pe acest dispozitiv
let user = null;
let timer = null;
let tras = false; // am adus deja datele din cloud în sesiunea asta? (până atunci nu suprascriem cloud-ul)

// ---- structura din cloud ----
// utilizatori/{uid}               comentarii, evidențieri, editări, capcane, pauzate
// utilizatori/{uid}/istoric/{AAAA-LL}   răspunsurile dintr-o lună: {teste: {ts: ["qid|scor|alese|ordine", ...]}}
// Istoricul e împărțit pe luni ca niciun document să nu treacă de limita Firestore de 1 MB
// (un rând ocupă ~25 de octeți, deci o lună încape până la ~35.000 de răspunsuri).
const luna = (ts) => new Date(Number(ts)).toISOString().slice(0, 7);
const lista = (a) => (Array.isArray(a) ? a.join(",") : "");
const numere = (s) => (s ? s.split(",").map(Number) : []);

function codeaza(r) {
  const sc = r.scor ?? (r.ok ? 1 : 0);
  // al cincilea câmp (opțional): secundele petrecute pe grilă
  return `${r.qid}|${Math.round(sc * 1e4) / 1e4}|${lista(r.alese)}|${lista(r.ordine)}` + (r.t ? `|${r.t}` : "");
}
function decodeaza(s, ts) {
  const [qid, sc, alese, ordine, t] = s.split("|");
  const scor = Number(sc);
  const r = { qid, cap: qid.split("_")[0], ok: scor === 1, scor, ts: Number(ts) };
  if (alese !== undefined && (alese || ordine)) r.alese = numere(alese);
  if (ordine) r.ordine = numere(ordine);
  if (Number(t) > 0) r.t = Number(t);
  return r;
}
// istoricul local -> {luna: {teste: {ts: [rânduri]}}}
function peLuni(istoric) {
  const out = {};
  istoric.forEach(r => {
    const t = ((out[luna(r.ts)] ??= { teste: {} }).teste[r.ts] ??= []);
    t.push(codeaza(r));
  });
  return out;
}

const ultimTrimis = {}; // luna -> JSON-ul trimis ultima oară (ca să nu rescriem lunile neschimbate)
let principalTrimis = "";

const principal = () => ({
  comentarii: load(KEY.coment, {}),
  evidentieri: load(KEY.evidentieri, {}),
  editari: load(KEY.editari, {}),
  capcane: load(KEY.capcane, []),
  pauzate: codeazaPauzate(load(KEY.pauzate, []), stersePauzate()),
  versiune: 2
});

// aduce în browser testele pe pauză de pe celelalte dispozitive
function imbinaCuCloud(pauzateCloud) {
  const inainte = JSON.stringify(load(KEY.pauzate, []));
  const rez = imbinaPauzate({ lista: load(KEY.pauzate, []), sterse: stersePauzate() }, decodeazaPauzate(pauzateCloud));
  const dupa = JSON.stringify(rez.lista);
  localStorage.setItem(KEY.pauzateSterse, JSON.stringify(rez.sterse));
  localStorage.setItem(KEY.pauzate, dupa);
  if (dupa !== inainte) emite("pauzate");
}

// ---- trimite datele în cloud (cu mică întârziere, ca să nu scrii la fiecare literă) ----
function pushCloud() {
  if (!user || !tras) return;
  clearTimeout(timer);
  timer = setTimeout(trimite, 800);
}
async function trimite() {
  clearTimeout(timer);
  timer = null;
  if (!user || !tras) return;
  const uid = user.uid;
  try {
    // întâi lunile de istoric care s-au schimbat (de obicei doar luna curentă)
    const luni = peLuni(load(KEY.istoric, []));
    for (const [l, d] of Object.entries(luni)) {
      const j = JSON.stringify(d);
      if (ultimTrimis[l] === j) continue;
      await setDoc(doc(db, "utilizatori", uid, "istoric", l), d);
      ultimTrimis[l] = j;
    }
    // apoi documentul principal (fără istoric: așa se și mută datele vechi din el)
    if (JSON.stringify(principal()) !== principalTrimis) {
      // citim și scriem împreună: testele puse pe pauză între timp pe alt dispozitiv rămân
      const ref = doc(db, "utilizatori", uid);
      const j = await runTransaction(db, async (tr) => {
        const snap = await tr.get(ref);
        imbinaCuCloud(snap.exists() ? snap.data().pauzate : []);
        const p = principal();
        tr.set(ref, { ...p, actualizat: Date.now() });
        return JSON.stringify(p);
      });
      if (j.length > 900000) console.warn("Documentul principal se apropie de limita de 1 MB (notițe/comentarii foarte multe).");
      principalTrimis = j;
    }
  } catch (e) { console.error("Sincronizare eșuată", e); }
}

// ---- la revenirea în pagină sau pe „Test nou”: testele puse pe pauză pe alt dispozitiv ----
let ultimaVerificare = 0;
async function verificaPauzate() {
  if (!user || Date.now() - ultimaVerificare < 5000) return;
  ultimaVerificare = Date.now();
  if (!tras) return pullCloud();
  const uid = user.uid;
  try {
    const snap = await getDoc(doc(db, "utilizatori", uid));
    if (user && user.uid === uid && snap.exists()) imbinaCuCloud(snap.data().pauzate);
  } catch (e) { console.warn("Nu am putut verifica testele pe pauză (offline?)", e); }
}
pe("setup", verificaPauzate);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) verificaPauzate();
  else if (timer) trimite(); // pleci din pagină: trimitem acum ce aștepta
});

// ---- îmbină datele din cloud cu cele locale ----
async function pullCloud() {
  let snap, luniSnap;
  try {
    [snap, luniSnap] = await Promise.all([
      getDoc(doc(db, "utilizatori", user.uid)),
      getDocs(collection(db, "utilizatori", user.uid, "istoric"))
    ]);
  } catch (e) { console.warn("Nu am putut aduce datele din cloud (offline?)", e); return; }
  const cloud = snap.exists() ? snap.data() : {};

  // istoricul din cloud: lunile noi + (o singură dată) lista veche din documentul principal
  const dinCloud = [...(Array.isArray(cloud.istoric) ? cloud.istoric : [])];
  Object.keys(ultimTrimis).forEach(k => delete ultimTrimis[k]);
  luniSnap.forEach(d => {
    const teste = (d.data() && d.data().teste) || {};
    const randuri = [];
    Object.entries(teste).forEach(([ts, rows]) => (rows || []).forEach(s => randuri.push(decodeaza(s, ts))));
    dinCloud.push(...randuri);
    // ce e deja în cloud, codat la fel cum l-am trimite noi
    ultimTrimis[d.id] = JSON.stringify(peLuni(randuri.sort((a, b) => a.ts - b.ts))[d.id] || { teste: {} });
  });
  principalTrimis = Array.isArray(cloud.istoric) ? "" : JSON.stringify({
    comentarii: cloud.comentarii || {}, evidentieri: cloud.evidentieri || {}, editari: cloud.editari || {},
    capcane: cloud.capcane || [], pauzate: cloud.pauzate || [], versiune: 2
  });

  // istoric: reunim, fără dubluri (același test = același ts + qid)
  const local = load(KEY.istoric, []);
  const vazute = new Set();
  const imbinat = [...dinCloud, ...local].filter(r => {
    const k = r.ts + "|" + r.qid;
    if (vazute.has(k)) return false;
    vazute.add(k);
    return true;
  }).sort((a, b) => a.ts - b.ts);

  // comentarii: cele locale le înlocuiesc pe cele din cloud la același qid
  const coment = { ...(cloud.comentarii || {}), ...load(KEY.coment, {}) };

  localStorage.setItem(KEY.istoric, JSON.stringify(imbinat));
  localStorage.setItem(KEY.coment, JSON.stringify(coment));
  // evidențieri și editări: pe fiecare grilă, varianta locală o înlocuiește pe cea din cloud
  localStorage.setItem(KEY.evidentieri, JSON.stringify({ ...(cloud.evidentieri || {}), ...load(KEY.evidentieri, {}) }));
  localStorage.setItem(KEY.editari, JSON.stringify({ ...(cloud.editari || {}), ...load(KEY.editari, {}) }));
  Editari.reaplica();

  // teste pe pauză: se reunesc, test cu test
  imbinaCuCloud(cloud.pauzate);

  // grile capcană: câștigă varianta modificată cel mai recent
  // (cloud-ul ține minte ultima salvare de pe oricare dispozitiv)
  const modificatLocal = Number(localStorage.getItem(KEY_MODIFICAT)) || 0;
  if ((cloud.actualizat || 0) > modificatLocal) {
    if (Array.isArray(cloud.capcane)) localStorage.setItem(KEY.capcane, JSON.stringify(cloud.capcane));
  }

  tras = true;
  pushCloud();
  emite("sincronizat"); // ecranul curent, steluțele și evidențierile se redesenează
}

// ---- după fiecare salvare locală, trimitem și în cloud ----
const SINCRONIZATE = new Set([KEY.istoric, KEY.coment, KEY.evidentieri, KEY.editari, KEY.capcane, KEY.pauzate]);
pe("salvat", (key) => {
  if (!SINCRONIZATE.has(key)) return;
  try { localStorage.setItem(KEY_MODIFICAT, String(Date.now())); } catch {}
  pushCloud();
});

// ce ai schimbat offline pleacă în cloud când revine internetul
addEventListener("online", () => { if (user && !tras) pullCloud(); else pushCloud(); });

// ---- butonul de login / logout ----
document.getElementById("login").onclick = async () => {
  if (user) return signOut(auth);
  try { await signInWithPopup(auth, new GoogleAuthProvider()); }
  catch (e) {
    console.error("Autentificarea cu Google a eșuat:", e);
    alert(`Autentificarea a eșuat (${e.code || "eroare necunoscută"}). Verifică consola browserului.`);
  }
};

onAuthStateChanged(auth, async (u) => {
  user = u;
  tras = false;
  ultimaVerificare = Date.now(); // pullCloud de mai jos aduce oricum totul
  document.getElementById("login").textContent = u ? "Deconectare" : "Autentificare";
  document.getElementById("user-info").textContent = u ? u.displayName : "";
  if (u) await pullCloud();
});