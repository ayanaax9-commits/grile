// Lista capitolelor. Grilele propriu-zise (fișierul fiecărui capitol) se încarcă
// abia când e nevoie de ele: la un test, în arhivă, în statistici etc.
//
// Capitol nou: pune fișierul în date/ (același format ca cap1.js),
// adaugă aici o linie și trece fișierul și în lista din sw.js (pentru offline).
// „grile” = câte grile are capitolul (se vede pe prima pagină înainte de încărcare).
export const CAPITOLE = [
  { id: "cap1", nume: "Introducere în anatomie şi fiziologie. Celulele şi fiziologia celulară", fisier: "date/cap1.js", grile: 220 },
  { id: "cap2", nume: "Țesuturi. Sistemul tegumentar", fisier: "date/cap2.js", grile: 200 },
  { id: "cap3", nume: "Țesutul nervos. Organizarea sistemului nervos", fisier: "date/cap3.js", grile: 200 },
  { id: "cap4", nume: "Organe de simț", fisier: "date/cap4.js", grile: 165 }
];
