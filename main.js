// Punctul de pornire. Ordinea contează doar aici; fiecare modul își importă singur ce folosește.
//
//   nucleu.js       utilitare, salvare, evenimente, ecrane (singurul loc care arată ecranele)
//   date.js         capitolele (încărcate la nevoie), grilele, editările, comentariile
//   test.js         „Test nou”, testul și rezultatele
//   foaie.js        modul „Foaie de răspuns”
//   statistici.js   statistici, foaia ca imagine, backup
//   pauza.js        teste puse pe pauză
//   pauzate.js      îmbinarea testelor pe pauză între dispozitive
//   capcane.js      grile capcană (★)
//   evidentiere.js  evidențieri și notițe
//   arhiva.js       arhiva cu toate grilele
//   profil.js       progresul
//   acasa.js        prima pagină și fundalul animat
//   repetare.js     repetarea spațiată a grilelor greșite (pe prima pagină)
//   simulare.js     simularea de examen, cu cronometru
//   timp.js         timpul pe grilă și grilele nesigure (în statistici)
//   taste.js        tastele rapide din test
//   cloud.js        sincronizarea cu contul Google (încărcată separat, ca site-ul să meargă și offline)
import { arata, pe, ecranCurent } from "./nucleu.js";
import "./test.js";
import "./foaie.js";
import "./statistici.js";
import "./pauza.js";
import "./capcane.js";
import "./evidentiere.js";
import "./arhiva.js";
import "./profil.js";
import "./acasa.js";
import "./repetare.js";
import "./simulare.js";
import "./timp.js";
import "./taste.js";

// după import sau sincronizare: redesenăm ecranul curent (nu și testul în desfășurare)
const REDESENABILE = new Set(["home", "setup", "stats", "capcane", "arhiva", "profil"]);
pe("sincronizat", () => {
  const c = ecranCurent();
  if (REDESENABILE.has(c)) arata(c, { sus: false });
});

arata("home", { sus: false });

// Firebase vine de pe alt server: dacă nu se încarcă (offline), restul site-ului merge oricum
import("./cloud.js").catch((e) => {
  console.warn("Sincronizarea nu e disponibilă acum.", e);
  const b = document.getElementById("login");
  b.disabled = true;
  b.title = "Autentificarea are nevoie de internet";
});
