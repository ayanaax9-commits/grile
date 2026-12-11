// Prima pagină: prezentarea site-ului + fundalul animat (o rețea de neuroni
// care reacționează la mouse).
import { $, esc, load, KEY, pe, ecran, arata } from "./nucleu.js";
import { capitole, totalGrile, greseliRecente } from "./date.js";
import { bifeazaCapitole } from "./test.js";

// ---------- ecranul „home” ----------
ecran("home", { tab: null, intra: renderHome });
pe("ecran", (nume) => retea.activ(nume === "home")); // fundalul se animă doar aici

const brand = document.querySelector(".brand");
brand.onclick = (e) => { e.preventDefault(); arata("home"); };
$("home-start").onclick = () => arata("setup");
$("home-stats").onclick = () => arata("stats");

function renderHome() {
  const istoric = load(KEY.istoric, []);
  const teste = new Set(istoric.map(r => r.ts)).size;
  const gresite = greseliRecente().size;
  const nr = [
    [totalGrile(), "grile în culegere"],
    [capitole.length, capitole.length === 1 ? "capitol" : "capitole"],
    [teste, teste === 1 ? "test terminat" : "teste terminate"],
    [gresite, gresite === 1 ? "grilă de refăcut" : "grile de refăcut"]
  ];
  $("home-numbers").innerHTML = nr.map(([n, t]) => `<div><dt>${t}</dt><dd>${n}</dd></div>`).join("");

  // progres pe capitol: câte grile distincte ai făcut din fiecare
  const vazute = {};
  istoric.forEach(r => { (vazute[r.cap] ??= new Set()).add(r.qid); });
  $("home-chapters").innerHTML = capitole.map((c, i) => {
    const f = vazute[c.id] ? vazute[c.id].size : 0;
    const p = Math.round(f / c.grile * 100);
    return `<button class="home-cap" data-cap="${esc(c.id)}">
      <span class="home-cap-nr">${String(i + 1).padStart(2, "0")}</span>
      <span class="home-cap-name">${esc(c.nume)}</span>
      <span class="home-cap-meta">${c.grile} grile · ${f ? `${p}% parcurse` : "neîncepute"}</span>
      <span class="home-cap-bar"><span style="width:${p}%"></span></span>
    </button>`;
  }).join("");
}

// apăsarea unui capitol: deschide „Test nou” cu acel capitol bifat
$("home-chapters").addEventListener("click", (e) => {
  const b = e.target.closest(".home-cap");
  if (!b) return;
  arata("setup");
  bifeazaCapitole([b.dataset.cap]); // capitolul se încarcă acum
});

// ---------- fundalul: rețea de neuroni ----------
const retea = (() => {
  const cv = $("neuroni");
  const g = cv.getContext("2d");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let W = 0, H = 0, DPR = 1, noduri = [], impulsuri = [], rgb = [67, 56, 202];
  let ruleaza = false, vizibil = false, ultim = 0, raf = 0;
  const mouse = { x: -1e4, y: -1e4, in: false };

  function culoare() {
    const v = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
    const m = v.match(/^#([0-9a-f]{6})$/i);
    if (m) rgb = [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16));
  }
  const c = (a) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;

  function dimensiune() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = W * DPR; cv.height = H * DPR;
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    const n = Math.max(40, Math.min(170, Math.round(W * H / 8500)));
    while (noduri.length < n) noduri.push(nod());
    noduri.length = n;
    noduri.forEach(p => { if (p.x > W) p.x = Math.random() * W; if (p.y > H) p.y = Math.random() * H; });
    impulsuri = [];
    if (!ruleaza) deseneaza();
  }
  function nod() {
    const u = Math.random() * Math.PI * 2, v = 0.012 + Math.random() * 0.02;
    return { x: Math.random() * W, y: Math.random() * H, vx: Math.cos(u) * v, vy: Math.sin(u) * v,
             r: 1.3 + Math.random() * 1.7, e: 0, refr: 0 };
  }
  const D = () => Math.min(150, Math.max(105, Math.sqrt(W * H) / 7.5)); // distanța de legătură

  // un neuron „trage”: trimite câte un impuls spre vecinii lui
  function trage(i) {
    const p = noduri[i];
    if (p.refr > 0) return;
    p.e = 1; p.refr = 900;
    const d = D();
    noduri.forEach((q, j) => {
      if (j === i || impulsuri.length > 260) return;
      const dx = q.x - p.x, dy = q.y - p.y, dist = Math.hypot(dx, dy);
      if (dist < d) impulsuri.push({ a: i, b: j, t: 0, len: dist });
    });
  }

  function pas(dt) {
    const R = 170;
    noduri.forEach((p, i) => {
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < -20) p.x = W + 20; else if (p.x > W + 20) p.x = -20;
      if (p.y < -20) p.y = H + 20; else if (p.y > H + 20) p.y = -20;
      if (mouse.in) {
        const dx = mouse.x - p.x, dy = mouse.y - p.y, dist = Math.hypot(dx, dy);
        if (dist < R) {
          const k = 1 - dist / R;
          p.x += dx * k * 0.0016 * dt; p.y += dy * k * 0.0016 * dt; // ușor atrași de cursor
          p.e = Math.min(1, p.e + k * dt * 0.0022);
          if (p.e > 0.92) trage(i);
        }
      }
      p.e *= Math.pow(0.9975, dt);
      p.refr = Math.max(0, p.refr - dt);
    });
    // activitate spontană, rară
    if (Math.random() < dt * 0.0012) trage(Math.floor(Math.random() * noduri.length));

    for (let k = impulsuri.length - 1; k >= 0; k--) {
      const s = impulsuri[k];
      s.t += dt * 0.32 / s.len;
      if (s.t >= 1) {
        impulsuri.splice(k, 1);
        const q = noduri[s.b];
        if (!q) continue;
        q.e = Math.min(1, q.e + 0.42);
        if (q.e > 0.92 && Math.random() < 0.55) trage(s.b); // propagare amortizată
      }
    }
  }

  function deseneaza() {
    g.clearRect(0, 0, W, H);
    const d = D(), d2 = d * d;
    g.lineWidth = 1;
    for (let i = 0; i < noduri.length; i++) {
      const p = noduri[i];
      for (let j = i + 1; j < noduri.length; j++) {
        const q = noduri[j], dx = q.x - p.x, dy = q.y - p.y, dd = dx * dx + dy * dy;
        if (dd > d2) continue;
        const a = (1 - Math.sqrt(dd) / d) * (0.2 + 0.5 * Math.max(p.e, q.e));
        g.strokeStyle = c(a.toFixed(3));
        g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke();
      }
    }
    // fire spre cursor
    if (mouse.in) {
      noduri.forEach(p => {
        const dist = Math.hypot(mouse.x - p.x, mouse.y - p.y);
        if (dist > 170) return;
        g.strokeStyle = c(((1 - dist / 170) * 0.35).toFixed(3));
        g.beginPath(); g.moveTo(mouse.x, mouse.y); g.lineTo(p.x, p.y); g.stroke();
      });
    }
    // impulsurile care călătoresc pe axoni
    impulsuri.forEach(s => {
      const p = noduri[s.a], q = noduri[s.b];
      if (!p || !q) return;
      const x = p.x + (q.x - p.x) * s.t, y = p.y + (q.y - p.y) * s.t;
      const t0 = Math.max(0, s.t - 0.22);
      g.strokeStyle = c(0.55);
      g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(p.x + (q.x - p.x) * t0, p.y + (q.y - p.y) * t0); g.lineTo(x, y); g.stroke();
      g.fillStyle = c(0.95);
      g.beginPath(); g.arc(x, y, 1.9, 0, Math.PI * 2); g.fill();
    });
    g.lineWidth = 1;
    // corpii neuronilor
    noduri.forEach(p => {
      if (p.e > 0.08) {
        g.fillStyle = c((p.e * 0.16).toFixed(3));
        g.beginPath(); g.arc(p.x, p.y, p.r * 2 + p.e * 9, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = c((0.5 + 0.5 * p.e).toFixed(3));
      g.beginPath(); g.arc(p.x, p.y, p.r * (1 + p.e * 0.9), 0, Math.PI * 2); g.fill();
    });
  }

  function bucla(t) {
    const dt = Math.min(50, t - (ultim || t));
    ultim = t;
    pas(dt);
    deseneaza();
    raf = requestAnimationFrame(bucla);
  }
  function porneste() {
    const trebuie = vizibil && !document.hidden && !calm.matches;
    if (trebuie && !ruleaza) { ruleaza = true; ultim = 0; raf = requestAnimationFrame(bucla); }
    if (!trebuie && ruleaza) { ruleaza = false; cancelAnimationFrame(raf); }
    if (vizibil && !ruleaza) deseneaza(); // cadru static (mișcare redusă)
  }

  // mouse / atingere — ascultăm pe fereastră, ca textul de deasupra să nu blocheze efectul
  addEventListener("pointermove", (e) => {
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.in = vizibil;
    if (vizibil && !ruleaza) deseneaza();
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { mouse.in = false; });
  addEventListener("pointerdown", (e) => {
    if (!vizibil || e.target.closest("button, a, input, select, textarea, label")) return;
    // stimul puternic: toți neuronii din jur trag deodată
    noduri.forEach((p, i) => { if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < 200) { p.refr = 0; trage(i); } });
    if (!ruleaza) deseneaza();
  });
  addEventListener("resize", dimensiune);
  document.addEventListener("visibilitychange", porneste);
  calm.addEventListener("change", porneste);
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { culoare(); if (!ruleaza) deseneaza(); });

  culoare();
  dimensiune();
  return {
    activ(v) {
      vizibil = v;
      if (!v) mouse.in = false;
      porneste();
    }
  };
})();

// textul e opțional: dacă lipsește din pagină, nu trebuie să oprească restul site-ului
const indemn = document.querySelector(".hero-hint");
if (indemn && matchMedia("(hover: none)").matches) {
  indemn.textContent = "Atinge fundalul și vezi cum se propagă impulsurile.";
}
