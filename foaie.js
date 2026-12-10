// Mod "Foaie de răspuns": întrebările în stânga, bulele A-E în dreapta.
import { $, esc, LITERE, shuffle, ecran, arata } from "./nucleu.js";
import { stare, moduri, finish } from "./test.js";
(() => {
  const main = document.querySelector("main");

  // ---- secțiunea nouă, creată din JS ----
  const sec = document.createElement("section");
  sec.id = "view-sheet";
  sec.hidden = true;
  sec.innerHTML = `
    <div class="sheet">
      <div id="sheet-questions"></div>
      <aside class="sheet-side">
        <h2>Foaie de răspuns</h2>
        <p id="sheet-count" class="muted"></p>
        <div id="sheet-grid"></div>
        <button id="sheet-submit" class="primary">Predă foaia</button>
        <button id="sheet-pause" class="ghost">Pauză și salvează</button>
      </aside>
    </div>`;
  main.appendChild(sec);

  // ecranul foii: pagină lată, meniul rămâne pe „Test nou”
  ecran("sheet", { tab: "setup", lat: true });

  // ---- pornirea testului (din „Test nou” sau „Grile capcană”) ----
  moduri.foaie = { porneste };
  function porneste(pool, n) {
    const alese = shuffle(pool).slice(0, n).map(q => ({
      ...q,
      opt: shuffle(q.raspunsuri.map((text, i) => ({ text, i })))
    }));
    stare.test = {
      intrebari: alese,
      alegeri: alese.map(() => []),
      index: 0,
      mod: "final",
      foaie: true
    };
    renderSheet();
    arata("sheet");
  }

  // ---- desenarea ----
  function renderSheet() {
    const test = stare.test;
    $("sheet-questions").innerHTML = test.intrebari.map((q, i) => `
      <div class="card sq" id="sq-${i}">
        <p class="muted">${esc(q.capNume)}</p>
        <p><strong>${i + 1}. ${esc(q.text)}</strong></p>
        ${q.opt.map((o, k) =>
          `<div class="sopt"><b>${LITERE[k]}.</b> ${esc(o.text)}</div>`
        ).join("")}
      </div>`).join("");

    $("sheet-grid").innerHTML = test.intrebari.map((q, i) => `
      <div class="srow">
        <a class="snr" href="#sq-${i}" data-go="${i}">${i + 1}</a>
        ${q.opt.map((o, k) =>
          `<button class="bubble" data-q="${i}" data-k="${k}" aria-label="Întrebarea ${i + 1}, varianta ${LITERE[k]}">${LITERE[k]}</button>`
        ).join("")}
      </div>`).join("");
    updateCount();
  }

  function updateCount() {
    const test = stare.test;
    const rasp = test.alegeri.filter(a => a.length).length;
    $("sheet-count").textContent = `Completate: ${rasp} / ${test.intrebari.length}`;
  }

  // ---- click pe bule sau pe variantele din stânga ----
  sec.addEventListener("click", (e) => {
    const go = e.target.closest("[data-go]");
    if (go) {
      e.preventDefault();
      const el = $("sq-" + go.dataset.go);
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      el.classList.add("flash");
      setTimeout(() => el.classList.remove("flash"), 900);
      return;
    }
    const b = e.target.closest(".bubble");
    if (!b) return;
    const i = parseInt(b.dataset.q, 10);
    const k = parseInt(b.dataset.k, 10);
    const s = new Set(stare.test.alegeri[i]);
    s.has(k) ? s.delete(k) : s.add(k);
    stare.test.alegeri[i] = [...s];
    sec.querySelectorAll(`.bubble[data-q="${i}"]`).forEach(el =>
      el.classList.toggle("selected", s.has(parseInt(el.dataset.k, 10))));
    updateCount();
  });

  // ---- reluare după pauză (butonul „Pauză și salvează” e legat în pauza.js) ----
  moduri.foaie.reia = () => {
    const test = stare.test;
    renderSheet();
    test.alegeri.forEach((a, i) => (a || []).forEach(k => {
      const b = sec.querySelector(`.bubble[data-q="${i}"][data-k="${k}"]`);
      if (b) b.classList.add("selected");
    }));
    updateCount();
    arata("sheet");
  };

  // ---- predarea ----
  $("sheet-submit").onclick = () => {
    const goale = stare.test.alegeri.filter(a => !a.length).length;
    if (goale && !confirm(`Ai ${goale} întrebări fără răspuns (se punctează cu 0). Predai foaia?`)) return;
    finish(); // același calcul de scor, istoric și rezultate ca în celelalte moduri
  };
})();