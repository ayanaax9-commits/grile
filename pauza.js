// Teste puse pe pauză: poți avea mai multe în așteptare.
import { $, esc, load, save, KEY, pe, emite, arata } from "./nucleu.js";
import { dupaId, asiguraGrile } from "./date.js";
import { stare, moduri, renderQuestion, reveal, finish, etichetaNext, marcheazaAlese } from "./test.js";
import { scoatePauza } from "./pauzate.js";
import "./foaie.js";
(() => {
  const citeste = () => load(KEY.pauzate, []);
  const scrie = (v) => save(KEY.pauzate, v);

  // ---- lista testelor în așteptare, afișată sus pe ecranul „Test nou” ----
  const box = document.createElement("div");
  box.id = "pauzate";
  box.className = "block";
  $("view-setup").querySelector(".page-head").after(box);

  const nrRasp = (alegeri) => alegeri.filter(a => a && a.length).length;
  const etichetaMod = (p) => p.simulare ? `simulare, ${Math.ceil(p.simulare.ramas / 60e3)} min rămase`
    : p.sheet ? "foaie de răspuns"
    : p.mod === "imediat" ? "răspuns imediat" : "rezultat la final";

  // testul salvat de vechiul sistem (KEY_IN_CURS) trece automat în lista nouă
  function migreaza() {
    const v = load(KEY.inCurs, null);
    if (!v || !Array.isArray(v.intrebari)) return;
    const lista = citeste();
    lista.push({
      id: Date.now(), ts: v.ts || Date.now(), sheet: !!v.foaie, mod: v.mod,
      index: v.index || 0, checked: false,
      intrebari: v.intrebari, alegeri: v.alegeri
    });
    scrie(lista);
    localStorage.removeItem(KEY.inCurs);
  }

  function renderPauzate() {
    migreaza();
    const lista = citeste();
    box.innerHTML = lista.length
      ? `<h2>Teste în așteptare</h2>` + lista.map(p => `
        <div class="card">
          <div class="paused">
            <div>
              <p class="paused-title">${nrRasp(p.alegeri)} din ${p.intrebari.length} întrebări completate</p>
              <p class="muted">${esc(new Date(p.ts).toLocaleString("ro-RO"))} · ${etichetaMod(p)}</p>
            </div>
            <div class="btn-row">
              <button class="small" data-act="continua" data-id="${p.id}">Continuă</button>
              <button class="ghost small" data-act="termina" data-id="${p.id}">Termină acum</button>
              <button class="danger small" data-act="sterge" data-id="${p.id}">Șterge</button>
            </div>
          </div>
          <div class="progress small"><div style="width:${Math.round(nrRasp(p.alegeri) / p.intrebari.length * 100)}%"></div></div>
        </div>`).join("")
      : "";
  }

  // la fiecare întoarcere pe ecranul „Test nou” se reface și lista
  pe("setup", renderPauzate);
  // au venit schimbări de pe alt dispozitiv
  pe("pauzate", renderPauzate);

  // ---- pune testul curent pe pauză ----
  // ce s-a schimbat în test de la ultima salvare (o filă veche, neatinsă, nu trebuie să
  // înlocuiască progresul făcut între timp pe alt dispozitiv)
  const semnatura = (t) => JSON.stringify([t.index, !!t.checked, t.alegeri]);

  function salveaza(test) {
    emite("pauza", test); // timp.js adaugă timpul de pe întrebarea curentă
    const lista = citeste();
    const salvat = {
      sheet: !!test.foaie,
      mod: test.mod,
      index: test.index,
      checked: !!test.checked,
      intrebari: test.intrebari.map(q => ({ id: q.id, ordine: q.opt.map(o => o.i) })),
      alegeri: test.alegeri,
      timpi: test.timpi || []
    };
    const sim = test.simulare; // la simulare, cronometrul se oprește cât ești plecat
    if (sim) salvat.simulare = { ramas: Math.max(1000, sim.start + sim.durata - Date.now()), durata: sim.durata, n: sim.n };
    // dacă testul a mai fost salvat, actualizăm aceeași intrare (nu facem alta)
    const i = test.pauzaId ? lista.findIndex(x => x.id === test.pauzaId) : -1;
    if (i >= 0) lista[i] = { ...lista[i], ...salvat, ts: Date.now() };
    else {
      test.pauzaId = Date.now();
      lista.push({ id: test.pauzaId, ts: Date.now(), ...salvat });
    }
    test.semnatura = semnatura(test);
    scrie(lista);
  }

  function pauza() {
    const test = stare.test;
    if (!test) return;
    salveaza(test);
    stare.test = null;
    arata("setup");
  }

  // ---- pauza automată: ieși din test fără să apeși pe buton ----
  function salveazaAutomat() {
    const test = stare.test;
    if (!test || test.terminat) return;
    if (!test.pauzaId && !nrRasp(test.alegeri)) return; // nu ai răspuns la nimic: nu e nimic de păstrat
    if (test.simulare || test.semnatura !== semnatura(test)) salveaza(test);
  }
  // alt ecran din meniu
  pe("ecran", (n) => {
    if (n === "test" || n === "sheet" || n === "results" || !stare.test) return;
    salveazaAutomat();
    stare.test = null;
    if (n === "setup") renderPauzate();
  });
  // pagina se închide, se reîncarcă sau trece în fundal (testul rămâne deschis dacă revii)
  document.addEventListener("visibilitychange", () => { if (document.hidden) salveazaAutomat(); });
  addEventListener("pagehide", salveazaAutomat);

  // butoanele „Pauză și salvează” din test și din foaia de răspuns
  $("pause").onclick = pauza;
  $("sheet-pause").onclick = pauza;

  // ---- reia un test ----
  async function reia(id) {
    const lista = citeste();
    const p = lista.find(x => x.id === id);
    if (!p) return;
    try { await asiguraGrile(p.intrebari.map(s => s.id)); }
    catch { return alert("Nu am putut încărca grilele acestui test. Verifică conexiunea la internet."); }
    const intrebari = [], alegeri = [], timpi = [];
    p.intrebari.forEach((s, n) => {
      const q = dupaId[s.id];
      if (!q) return; // întrebare ștearsă între timp
      intrebari.push({ ...q, opt: s.ordine.map(i => ({ text: q.raspunsuri[i], i })) });
      alegeri.push(p.alegeri[n]);
      timpi.push((p.timpi || [])[n] || 0);
    });
    if (!intrebari.length) return;

    // intrarea rămâne în listă; la următoarea pauză se actualizează,
    // iar la terminarea normală a testului se șterge singură
    stare.test = {
      intrebari,
      alegeri,
      index: Math.min(p.index, intrebari.length - 1),
      mod: p.sheet ? "final" : p.mod,
      foaie: !!p.sheet,
      timpi,
      pauzaId: id
    };
    if (p.simulare) stare.test.simulare = {
      start: Date.now() - (p.simulare.durata - p.simulare.ramas), durata: p.simulare.durata, n: p.simulare.n
    };
    stare.test.semnatura = semnatura({ ...stare.test, checked: p.checked });

    if (p.sheet) {
      moduri.foaie.reia();
      if (p.simulare) emite("simulare-reluata");
      return;
    }
    const test = stare.test;
    arata("test");
    renderQuestion();
    const q = test.intrebari[test.index];
    const sel = test.alegeri[test.index] || [];
    if (p.checked) {
      reveal(q); // întrebarea fusese deja verificată
    } else if (sel.length) {
      marcheazaAlese(sel);
      $("next").hidden = false;
      $("next").textContent = (test.mod === "imediat" && q.multi) ? "Verifică" : etichetaNext();
    }
  }

  // ---- termină un test pus pe pauză: intră în statistici ----
  // Se numără DOAR întrebările la care ai răspuns.
  async function termina(id) {
    const lista = citeste();
    const p = lista.find(x => x.id === id);
    if (!p) return;
    try { await asiguraGrile(p.intrebari.map(s => s.id)); }
    catch { return alert("Nu am putut încărca grilele acestui test. Verifică conexiunea la internet."); }
    const intrebari = [], alegeri = [];
    p.intrebari.forEach((s, n) => {
      const q = dupaId[s.id];
      const a = p.alegeri[n];
      if (!q || !a || !a.length) return;
      intrebari.push({ ...q, opt: s.ordine.map(i => ({ text: q.raspunsuri[i], i })) });
      alegeri.push(a);
    });
    if (!intrebari.length) return alert("Nu ai răspuns la nicio întrebare din acest test.");
    if (!confirm(`Se vor număra doar cele ${intrebari.length} întrebări la care ai răspuns (din ${p.intrebari.length}). Termini testul?`)) return;

    scoatePauza(id);
    stare.test = { intrebari, alegeri, index: 0, mod: "final" };
    finish(); // același calcul de scor, istoric și rezultate ca în celelalte moduri
  }

  // când un test reluat din pauză se termină normal, intrarea lui dispare din listă
  pe("terminare", (test) => {
    if (test) test.terminat = true;
    if (test && test.pauzaId) scoatePauza(test.pauzaId);
  });

  box.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const id = Number(b.dataset.id);
    if (b.dataset.act === "continua") reia(id);
    else if (b.dataset.act === "termina") termina(id);
    else if (b.dataset.act === "sterge") {
      if (!confirm("Ștergi definitiv acest test în așteptare?")) return;
      scoatePauza(id);
      renderPauzate();
    }
  });

})();