// Service worker: site-ul merge și fără internet.
// - fișierele site-ului: întâi rețeaua (ca să vezi mereu versiunea nouă), iar dacă nu
//   răspunde în 4 secunde sau ești offline, copia salvată
// - bibliotecile Firebase (adrese cu versiune fixă): direct din copia salvată
// Când adaugi fișiere noi pe care le vrei disponibile offline din prima, pune-le în FISIERE
// și mărește VERSIUNE.
const VERSIUNE = "v9";
const CACHE = "grile-" + VERSIUNE;
const FISIERE = [
  "./", "index.html", "manifest.webmanifest",
  "style.css", "foaie.css", "acasa.css", "evidentiere.css", "arhiva.css",
  "main.js", "nucleu.js", "date.js", "test.js", "foaie.js", "statistici.js", "pauza.js", "pauzate.js",
  "capcane.js", "evidentiere.js", "arhiva.js", "profil.js", "acasa.js", "cloud.js",
  "repetare.js", "simulare.js", "timp.js", "taste.js",
  // capitolele: se descarcă în fundal la instalare, ca să meargă offline
  "date/index.js", "date/cap1.js", "date/cap2.js", "date/cap3.js", "date/cap4.js",
  "assets/fonts/manrope-latin.woff2", "assets/fonts/manrope-latin-ext.woff2",
  "assets/icons/icon-192.png", "assets/icons/favicon.png", "assets/icons/apple-touch-icon.png",
  "img/cap2_100.webp", "img/cap2_104.webp", "img/cap2_186.webp", "img/cap2_192.webp", "img/cap2_196.webp",
  "img/cap3_183.webp", "img/cap3_184.webp", "img/cap3_185.webp",
  "img/cap4_161.webp"
];

self.addEventListener("install", (e) => {
  // cache: "reload" = ocolim memoria browserului, ca să salvăm sigur versiunea de pe server
  // Fiecare fișier separat: dacă unul lipsește de pe server, restul se salvează oricum
  // (cu addAll, un singur 404 oprea toată funcționarea offline).
  e.waitUntil(caches.open(CACHE)
    .then(c => Promise.all(FISIERE.map(f =>
      c.add(new Request(f, { cache: "reload" })).catch(err => console.warn("Nu am salvat offline:", f, err))
    )))
    .then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then(k => Promise.all(k.filter(n => n.startsWith("grile-") && n !== CACHE).map(n => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

function intaiReteaua(req) {
  return new Promise((rezolva) => {
    let gata = false;
    const dinCache = () => caches.match(req, { ignoreSearch: true })
      .then(r => r || (req.mode === "navigate" ? caches.match("index.html") : null));
    const t = setTimeout(() => {
      dinCache().then(r => { if (r && !gata) { gata = true; rezolva(r); } });
    }, 4000);
    // fără copii vechi din memoria browserului: serverul confirmă dacă fișierul s-a schimbat
    const cerere = req.mode === "navigate" ? req : new Request(req, { cache: "no-cache" });
    fetch(cerere).then(r => {
      if (r.ok) { const copie = r.clone(); caches.open(CACHE).then(c => c.put(req, copie)); }
      clearTimeout(t);
      if (!gata) { gata = true; rezolva(r); }
    }).catch(() => {
      clearTimeout(t);
      dinCache().then(r => { if (!gata) { gata = true; rezolva(r || Response.error()); } });
    });
  });
}

function intaiCopia(req) {
  return caches.match(req).then(r => r || fetch(req).then(res => {
    if (res.ok) { const copie = res.clone(); caches.open(CACHE).then(c => c.put(req, copie)); }
    return res;
  }));
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === location.origin) return e.respondWith(intaiReteaua(req));
  if (url.hostname === "www.gstatic.com" && url.pathname.startsWith("/firebasejs/")) return e.respondWith(intaiCopia(req));
  // restul (autentificare, baza de date Firebase) merge direct la rețea
});
