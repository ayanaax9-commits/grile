// Profil: progresul tău pe toată culegerea, din istoricul testelor.
import { $, esc, load, KEY, ecran } from "./nucleu.js";
import { capitole, numeCap, dupaId, asiguraGrile } from "./date.js";
import { Evid } from "./evidentiere.js";
import { deschideInArhiva } from "./arhiva.js";

const main = document.querySelector("main");

const sec = document.createElement("section");
sec.id = "view-profil";
sec.hidden = true;
sec.innerHTML = `<div id="pf"></div><div class="pf-tip" id="pf-tip" hidden></div>`;
main.appendChild(sec);

ecran("profil", { intra: intraProfil });

// progresul se calculează din istoric, fără grile; doar notițele au nevoie de textul grilelor
async function intraProfil() {
  renderProfil();
  const lipsa = Object.keys(Evid.toate()).filter(id => !dupaId[id]);
  if (!lipsa.length) return;
  try { await asiguraGrile(lipsa); renderProfil(); } catch (e) { console.error(e); }
}

const zi = (ts) => { const d = new Date(ts); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const ZI = 864e5;
const pct = (a, b) => (b ? Math.round(a / b * 100) : 0);
const data = (ts, opt) => new Date(ts).toLocaleDateString("ro-RO", opt || { day: "numeric", month: "short" });

function calcule() {
  const istoric = load(KEY.istoric, []).filter(r => numeCap[r.cap]);
  const ultim = {}, capDe = {};
  istoric.forEach(r => { ultim[r.qid] = r.scor ?? (r.ok ? 1 : 0); capDe[r.qid] = r.cap; });

  // pe capitole: stăpânite (ultima încercare corectă), de refăcut, neîncercate
  const cap = capitole.map(c => {
    const ids = Object.keys(ultim).filter(id => capDe[id] === c.id);
    const ok = ids.filter(id => ultim[id] === 1).length;
    const gres = ids.length - ok;
    return { c, total: c.grile, ok, gres, noi: Math.max(0, c.grile - ok - gres) };
  });
  const tot = cap.reduce((a, x) => ({ total: a.total + x.total, ok: a.ok + x.ok, gres: a.gres + x.gres, noi: a.noi + x.noi }),
    { total: 0, ok: 0, gres: 0, noi: 0 });

  // teste, în ordine cronologică
  const grupe = {};
  istoric.forEach(r => (grupe[r.ts] ??= []).push(r));
  const teste = Object.entries(grupe).map(([ts, rows]) => ({
    ts: Number(ts), n: rows.length, p: rows.reduce((s, r) => s + (r.scor ?? (r.ok ? 1 : 0)), 0) / rows.length
  })).sort((a, b) => a.ts - b.ts);

  // activitate pe zile
  const peZi = {};
  istoric.forEach(r => { const k = zi(r.ts); peZi[k] = (peZi[k] || 0) + 1; });
  const azi = zi(Date.now());
  let serie = 0;
  for (let d = peZi[azi] ? azi : azi - ZI; peZi[d]; d -= ZI) serie++;

  const puncte = istoric.reduce((s, r) => s + (r.scor ?? (r.ok ? 1 : 0)), 0);
  return { istoric, cap, tot, teste, peZi, azi, serie, zile: Object.keys(peZi).length, precizie: pct(puncte, istoric.length) };
}

// bară segmentată: stăpânite / de refăcut / neîncercate
function bara(x) {
  const seg = [["ok", x.ok, "stăpânite"], ["bad", x.gres, "de refăcut"], ["new", x.noi, "neîncercate"]].filter(s => s[1]);
  return `<div class="pf-bar">${seg.map(([k, n, t]) =>
    `<span class="pf-seg pf-${k}" style="flex-grow:${n}" data-tip="${n} ${t} (${pct(n, x.total)}%)"></span>`).join("")}</div>`;
}

// scorul pe fiecare test, ca bare verticale
function graficTeste(teste) {
  const t = teste.slice(-30);
  if (t.length < 2) return `<p class="muted">Graficul apare după cel puțin două teste terminate.</p>`;
  const W = 640, H = 180, L = 34, B = 22, T = 8;
  const pas = (W - L) / t.length, lat = Math.max(4, Math.min(22, pas - 4));
  const y = (p) => T + (H - T - B) * (1 - p);
  const grila = [0, .5, 1].map(p => `<line x1="${L}" x2="${W}" y1="${y(p)}" y2="${y(p)}" class="pf-grid"/>
    <text x="${L - 8}" y="${y(p) + 4}" class="pf-ax" text-anchor="end">${p * 100}%</text>`).join("");
  const bare = t.map((x, i) => {
    const cx = L + pas * i + pas / 2, h = Math.max(2, (H - T - B) * x.p), top = y(0) - h, r = Math.min(4, lat / 2, h);
    const d = `M${cx - lat / 2},${y(0)} V${top + r} Q${cx - lat / 2},${top} ${cx - lat / 2 + r},${top} H${cx + lat / 2 - r} Q${cx + lat / 2},${top} ${cx + lat / 2},${top + r} V${y(0)} Z`;
    return `<g data-tip="${esc(data(x.ts, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))} · ${Math.round(x.p * 100)}% · ${x.n} ${x.n === 1 ? "grilă" : "grile"}">
      <rect x="${cx - pas / 2}" y="${T}" width="${pas}" height="${H - T - B}" fill="transparent"/>
      <path d="${d}" class="pf-col"/></g>`;
  }).join("");
  const etich = [0, t.length - 1].map(i =>
    `<text x="${L + pas * i + pas / 2}" y="${H - 4}" class="pf-ax" text-anchor="${i ? "end" : "start"}">${esc(data(t[i].ts))}</text>`).join("");
  return `<svg viewBox="0 0 ${W} ${H}" class="pf-chart" role="img" aria-label="Scorul la ultimele ${t.length} teste">${grila}<line x1="${L}" x2="${W}" y1="${y(0)}" y2="${y(0)}" class="pf-base"/>${bare}${etich}</svg>`;
}

// activitatea pe ultimele 15 săptămâni (o celulă = o zi)
function harta(peZi, azi) {
  const SAPT = 15;
  const dow = (new Date(azi).getDay() + 6) % 7; // luni = 0
  const start = azi - (dow + (SAPT - 1) * 7) * ZI;
  const max = Math.max(1, ...Object.values(peZi));
  const nivel = (n) => (n ? Math.min(4, Math.ceil(n / max * 4)) : 0);
  const C = 13, G = 3, L = 24, T = 16;
  let cel = "", luni = "", ultLuna = -1, ultW = -9;
  for (let w = 0; w < SAPT; w++) {
    const d0 = new Date(start + w * 7 * ZI);
    if (d0.getMonth() !== ultLuna) {
      ultLuna = d0.getMonth();
      if (w < SAPT - 2 && w - ultW >= 3) ultW = w, luni += `<text x="${L + w * (C + G)}" y="10" class="pf-ax">${esc(d0.toLocaleDateString("ro-RO", { month: "short" }))}</text>`;
    }
    for (let d = 0; d < 7; d++) {
      const k = start + (w * 7 + d) * ZI;
      if (k > azi) continue;
      const n = peZi[k] || 0;
      cel += `<rect x="${L + w * (C + G)}" y="${T + d * (C + G)}" width="${C}" height="${C}" rx="3" class="pf-h${nivel(n)}"
        data-tip="${esc(data(k, { weekday: "short", day: "numeric", month: "short" }))} · ${n ? n + (n === 1 ? " grilă" : " grile") : "nicio grilă"}"/>`;
    }
  }
  const zile = ["L", "", "M", "", "V", "", "D"].map((t, d) => t ? `<text x="0" y="${T + d * (C + G) + 10}" class="pf-ax">${t}</text>` : "").join("");
  const W = L + SAPT * (C + G), H = T + 7 * (C + G);
  return `<svg viewBox="0 0 ${W} ${H}" class="pf-heat" style="max-width:${Math.round(W * 1.3)}px" role="img" aria-label="Activitatea pe ultimele ${SAPT} săptămâni">${luni}${zile}${cel}</svg>
    <div class="pf-heat-leg"><span>Mai puțin</span>${[0, 1, 2, 3, 4].map(i => `<i class="pf-h${i}"></i>`).join("")}<span>Mai mult</span></div>`;
}

function notite() {
  const toateEv = Evid.toate();
  const lista = [];
  Object.entries(toateEv).forEach(([qid, hs]) => hs.forEach(h => { if (dupaId[qid]) lista.push({ qid, ...h }); }));
  const cuNota = lista.filter(h => h.nota).sort((a, b) => (b.ts || 0) - (a.ts || 0));
  const txt = (h) => {
    const q = dupaId[h.qid];
    const t = h.camp === "text" ? q.text : q.raspunsuri[parseInt(h.camp.slice(1), 10)] || "";
    return t.slice(h.s, h.e);
  };
  return `<section class="block">
    <div class="block-head"><h2>Notițe</h2><span class="muted">${lista.length} ${lista.length === 1 ? "evidențiere" : "evidențieri"} · ${cuNota.length} cu notiță</span></div>
    ${cuNota.length ? `<div class="pf-notes">${cuNota.slice(0, 8).map(h => `
      <button class="pf-note" data-go="${esc(h.qid)}">
        <span class="pf-note-q"><mark class="hl hl-${esc(h.c)}">${esc(txt(h))}</mark></span>
        <span class="pf-note-t">${esc(h.nota)}</span>
        <span class="muted">${esc(h.qid.replace("cap", "C").replace("_", "·"))}${h.ts ? " · " + esc(data(h.ts)) : ""}</span>
      </button>`).join("")}</div>`
    : `<p class="muted">Nicio notiță încă. Pornește evidențierea cu butonul de lângă ★, selectează text și alege „Notă”.</p>`}
  </section>`;
}

function renderProfil() {
  const d = calcule();
  const nume = ($("user-info").textContent || "").trim();
  const init = (nume || "Tu").trim()[0].toUpperCase();
  const capcane = load(KEY.capcane, []).length;

  $("pf").innerHTML = `
    <div class="pf-head">
      <div class="pf-avatar" aria-hidden="true">${esc(init)}</div>
      <div>
        <h1>${nume ? esc(nume) : "Profilul tău"}</h1>
        <p class="lead">${nume ? "Progresul se sincronizează cu contul tău." : "Progresul e salvat în acest browser. Autentifică-te ca să-l ai pe orice dispozitiv."}</p>
      </div>
    </div>

    <dl class="pf-tiles">
      <div><dt>Grile parcurse</dt><dd>${d.tot.ok + d.tot.gres}<small> / ${d.tot.total}</small></dd></div>
      <div><dt>Stăpânite</dt><dd>${d.tot.ok}<small> · ${pct(d.tot.ok, d.tot.total)}%</small></dd></div>
      <div><dt>De refăcut</dt><dd>${d.tot.gres}</dd></div>
      <div><dt>Precizie medie</dt><dd>${d.istoric.length ? d.precizie + "%" : "—"}</dd></div>
      <div><dt>Teste terminate</dt><dd>${d.teste.length}</dd></div>
      <div><dt>Serie de zile</dt><dd>${d.serie}<small> ${d.serie === 1 ? "zi" : "zile"}</small></dd></div>
    </dl>

    <section class="block">
      <h2>Toată culegerea</h2>
      ${bara(d.tot)}
      <div class="pf-leg">
        <span><i class="pf-ok"></i>Stăpânite (ultimul răspuns corect)</span>
        <span><i class="pf-bad"></i>De refăcut</span>
        <span><i class="pf-new"></i>Neîncercate</span>
      </div>
      <div class="pf-caps">${d.cap.map((x, i) => `
        <div class="pf-cap">
          <div class="pf-cap-top"><span><b>${i + 1}.</b> ${esc(x.c.nume)}</span><span class="pf-cap-n">${x.ok} / ${x.total}</span></div>
          ${bara(x)}
        </div>`).join("")}</div>
    </section>

    <section class="block">
      <h2>Scor pe test</h2>
      ${graficTeste(d.teste)}
    </section>

    <section class="block">
      <div class="block-head"><h2>Activitate</h2><span class="muted">${d.zile} ${d.zile === 1 ? "zi" : "zile"} de studiu · ${d.istoric.length} răspunsuri · ${capcane} grile capcană</span></div>
      ${harta(d.peZi, d.azi)}
    </section>

    ${notite()}`;
}

// tooltip comun pentru bare, celule și segmente
const tip = $("pf-tip");
sec.addEventListener("pointerover", (e) => {
  const el = e.target.closest("[data-tip]");
  if (!el) { tip.hidden = true; return; }
  tip.textContent = el.dataset.tip;
  tip.hidden = false;
  const r = el.getBoundingClientRect();
  const w = tip.offsetWidth;
  tip.style.left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 8)) + "px";
  tip.style.top = (r.top - tip.offsetHeight - 8 < 64 ? r.bottom + 8 : r.top - tip.offsetHeight - 8) + "px";
});
sec.addEventListener("pointerleave", () => { tip.hidden = true; });
addEventListener("scroll", () => { tip.hidden = true; }, { passive: true });

sec.addEventListener("click", (e) => {
  const b = e.target.closest("[data-go]");
  if (b) deschideInArhiva(b.dataset.go);
});
