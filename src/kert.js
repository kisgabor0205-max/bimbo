// A telek geometriája méterben.
// X: keresztirány (0 = közút felőli oldal, 20 = szomszéd 2062 felőli határ)
// Y: mélység (0 = Bajcsy-Zsilinszky utcai kerítés, 35 = hátsó határ)
// Forrás: helyszínrajz (m=1:100), földszinti alaprajz, változási vázrajz, kézi ágyástervek.

export const TELEK = { szel: 20, mely: 35 };

// Catmull-Rom → zárt, sima SVG útvonal (térképi koordinátákban)
export function simaZart(pontok, t = 0.5) {
  const n = pontok.length;
  let d = '';
  for (let i = 0; i < n; i++) {
    const p0 = pontok[(i - 1 + n) % n], p1 = pontok[i], p2 = pontok[(i + 1) % n], p3 = pontok[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) * t / 3, p1[1] + (p2[1] - p0[1]) * t / 3];
    const c2 = [p2[0] - (p3[0] - p1[0]) * t / 3, p2[1] - (p3[1] - p1[1]) * t / 3];
    if (i === 0) d += `M${f(p1[0])} ${f(p1[1])}`;
    d += ` C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + ' Z';
}
const f = (v) => +v.toFixed(3);
// nyitott, sima görbe (Catmull-Rom) a megadott pontokon át – az első pontból indul, 'M' nélkül
export function simaNyitott(p, t = 0.5) {
  let d = '';
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[Math.max(i - 1, 0)], p1 = p[i], p2 = p[i + 1], p3 = p[Math.min(i + 2, p.length - 1)];
    const c1 = [p1[0] + (p2[0] - p0[0]) * t / 3, p1[1] + (p2[1] - p0[1]) * t / 3];
    const c2 = [p2[0] - (p3[0] - p1[0]) * t / 3, p2[1] - (p3[1] - p1[1]) * t / 3];
    d += ` C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}
export const poly = (pts) => 'M' + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join(' L') + ' Z';

// A kék tollas (C) ágyásterv rajzpixelei → telek koordináták (kb. 195 px = 1 m)
// u: a kerítés mentén a rajz bal szélétől, v: a kerítéstől befelé
const cX = (x) => 0.2 + (x - 240) / 195;
const cY = (y) => 16.4 - (y - 225) / 195;
const C = (x, y) => [cX(x), cY(y)];

export const ELEMEK = {
  kavics: poly([[0, 16.45], [0, 19.7], [8.1, 19.7], [11.4, 22.7], [14.7, 22.7], [14.7, 16.45]]),
  jardak: [poly([[11.5, 0], [12.4, 0], [12.4, 4.55], [11.5, 4.55]]), poly([[11.5, 4.55], [12.2, 4.55], [12.2, 7.8], [11.5, 7.8]])],
  terasz: poly([[9.2, 12.2], [12.2, 12.2], [12.2, 16.45], [9.2, 16.45]]),
  haz: poly([[12.2, 4.55], [20, 4.55], [20, 16.45], [12.2, 16.45]]),
  garazs: poly([[14.7, 16.45], [20, 16.45], [20, 19.7], [14.7, 19.7]]),
};

export const kor = (x, y, r) => `M${f(x - r)} ${f(y)} a${r} ${r} 0 1 0 ${f(2 * r)} 0 a${r} ${r} 0 1 0 ${f(-2 * r)} 0 Z`;
const teglalap = (x1, y1, x2, y2) => poly([[x1, y1], [x2, y1], [x2, y2], [x1, y2]]);

export const AGYASOK = [
  {
    id: 'A', nev: 'Vörös fák ágyása', leiras: 'A ház bal oldalán: nagy ívelt ágyás két téglaágyással, a két vörös lombú fa körágyása és az olajfa. Ceruzás terv és fotók alapján.',
    // nagy, hullámos ágyás a ház felőli oldalon
    ut: simaZart([[8.1, 1.3], [8.3, 3.6], [7.7, 5.6], [8.2, 7.8], [7.9, 9.6], [6.6, 11.6], [4.9, 12.9], [4.4, 11.7], [5.6, 10.2], [5.4, 8.6], [4.6, 7.4], [5.1, 5.9], [4.9, 4.2], [5.6, 2.6], [6.4, 1.4]], 0.45),
    fulek: [
      // ív a második vörös fa körül
      simaZart([[1.2, 12.9], [3.0, 13.4], [4.6, 13.0], [4.2, 12.2], [3.0, 12.5], [1.8, 12.0], [1.1, 11.0], [0.7, 11.8]], 0.4),
      kor(3.0, 4.4, 1.35), kor(3.0, 10.6, 1.35),
    ],
    magasagyasok: [teglalap(6.6, 2.4, 7.7, 3.5), teglalap(6.3, 6.8, 7.4, 7.9)],
    cimke: [6.4, 9.6],
  },
  {
    id: 'B', nev: 'Előkert', leiras: 'A ház és az utca között: négy téglaszegélyes ágyás kavicssávval, középen a csobogó és a madáretető, hátul az olajfa. Színezett terv és fotók alapján.',
    ut: teglalap(13.0, 2.6, 15.6, 4.0),
    fulek: [teglalap(16.9, 2.6, 19.3, 4.0), teglalap(13.0, 0.7, 16.0, 1.9), teglalap(16.6, 0.7, 18.2, 1.9)],
    cimke: [14.3, 3.05],
  },
  {
    id: 'C', nev: 'Kocsibeálló előtti ágyás', leiras: 'A kocsibeálló kerítése mentén, a vörös fák felé, kb. 6,9 m hosszan. Kék tollas terv alapján, a rajz minden tövével.',
    ut: (() => {
      const also = [[440, 420], [520, 560], [640, 640], [800, 685], [980, 670], [1130, 600], [1250, 520], [1360, 470], [1480, 478], [1560, 510], [1650, 495], [1740, 430], [1790, 345]].map(([x, y]) => C(x, y));
      const [a, b] = [C(440, 225), C(1790, 225)];
      return `M${f(a[0])} ${f(a[1])} L${f(also[0][0])} ${f(also[0][1])}` + simaNyitott(also) + ` L${f(b[0])} ${f(b[1])} Z`;
    })(),
    cimke: [cX(1180), cY(650)],
  },
];

// Fák (törzs helye, lombkorona sugara méterben)
export const FAK = [
  { id: 'vf1', nev: 'Vörös lombú fa', x: 3.0, y: 4.4, r: 2.2, szin: '#8d4a5c', tipus: 'lomb' },
  { id: 'vf2', nev: 'Vörös lombú fa', x: 3.0, y: 10.6, r: 2.2, szin: '#8d4a5c', tipus: 'lomb' },
  { id: 'olaj1', nev: 'Olajfa', x: 2.6, y: 7.5, r: 1.3, szin: '#9aa98a', tipus: 'orokzold' },
  { id: 'olaj2', nev: 'Olajfa', x: 16.3, y: 1.3, r: 1.2, szin: '#9aa98a', tipus: 'orokzold' },
  { id: 'h1', nev: 'Lombhullató fa', x: 3.8, y: 26.0, r: 3.6, szin: '#9bb58f', tipus: 'lomb' },
  { id: 'h2', nev: 'Lombhullató fa', x: 11.9, y: 27.0, r: 2.8, szin: '#9bb58f', tipus: 'lomb' },
  { id: 'h3', nev: 'Lombhullató fa', x: 2.0, y: 32.9, r: 0.8, szin: '#9bb58f', tipus: 'lomb' },
  { id: 'h4', nev: 'Lombhullató fa', x: 13.7, y: 33.2, r: 1.5, szin: '#9bb58f', tipus: 'lomb' },
  { id: 'h5', nev: 'Lombhullató fa', x: 18.2, y: 33.0, r: 1.5, szin: '#9bb58f', tipus: 'lomb' },
  { id: 'e1', nev: 'Örökzöld', x: 17.2, y: 27.7, r: 1.5, szin: '#6f8f6a', tipus: 'orokzold' },
  ...[[5.6, 20.4], [7.6, 20.4], [9.4, 21.0], [11.0, 22.1], [12.6, 23.3]].map(([x, y], i) => ({ id: 'es' + i, nev: 'Örökzöld sor', x, y, r: 1.0, szin: '#6f8f6a', tipus: 'orokzold' })),
];

export const CSOBOGO = { x: 16.25, y: 3.1, r: 0.45 };
export const AKNA = teglalap(18.4, 0.6, 19.4, 1.6);
export const MADARETETO = { x: 17.15, y: 3.1 };
export const KAVICS_B = teglalap(12.4, 0.3, 19.7, 4.3);

// A C ágyás tövei a rajzról (x, y rajzpixel, kód a rajzon).
// A rajz kódjai az Excel jelöléseire: I→G (parti pázsitszegfű), J→H (fehér ligeti zsálya),
// 5→n, 6→o, 8→p, 9→q, 10→p; 7 = fürtös hanga (név szerint).
const RAJZ = [
  [493, 283, '1'], [645, 265, '4'], [752, 258, '3'], [985, 245, '3'], [1098, 238, '4'], [1355, 242, '2'], [1432, 240, '2'], [1720, 262, '7'],
  [483, 368, 'b'], [483, 398, 'b'], [515, 383, 'b'], [622, 350, 'f'], [608, 388, 'f'], [650, 384, 'k'],
  [718, 330, 'h'], [758, 327, 'h'], [730, 363, 'h'],
  [1360, 338, 'a'], [1360, 383, 'a'], [1430, 358, '8'], [1490, 280, 'm'], [1485, 322, 'm'], [1493, 368, 'h'], [1642, 258, 'h'], [1655, 330, 'h'], [1720, 378, '6'],
  [1188, 382, 'g'], [1170, 412, 'g'], [1213, 412, 'g'], [1283, 375, 'k'], [1280, 433, '9'],
  [1557, 402, 'l'], [1598, 410, 'l'], [1452, 425, 'i'], [1675, 433, 'I'], [1640, 462, 'I'], [1520, 477, 'J'], [1580, 477, 'J'], [1383, 452, 'e'], [1455, 473, 'C'],
  [633, 445, 'h'], [758, 455, 'd'], [728, 493, 'd'], [845, 440, 'h'], [900, 428, 'b'], [940, 428, 'b'], [920, 465, 'b'],
  [1050, 460, 'l'], [1078, 473, 'l'], [1117, 440, 'h'], [1150, 490, 'C'], [1205, 483, 'B'],
  [510, 490, 'D'], [543, 500, 'D'], [610, 510, '11'], [848, 493, 'k'], [875, 520, 'k'], [942, 528, 'j'], [1030, 545, '10'], [1145, 560, 'A'],
  [680, 555, 'E'], [725, 563, 'E'], [695, 592, 'E'], [820, 600, 'h'], [910, 600, 'h'],
  [835, 680, 'F'], [910, 680, 'F'], [1005, 660, 'D'], [1037, 665, 'D'],
];
export const REF = { I: 'G', J: 'H', 5: 'n', 6: 'o', 8: 'p', 9: 'q', 10: 'p', 7: 'nev:Fürtös hanga' };
export const zonaKod = (k) => (/^\d+$/.test(k) ? 'magas' : /^[a-z]$/.test(k) ? 'kozep' : 'alacsony');
export const C_TOVEK = RAJZ.map(([x, y, kod], i) => ({ id: 'ct' + i, agyas: 'C', kod, ref: REF[kod] || kod, x: cX(x), y: cY(y) }));
export const C_FAK = [[865, 320, 'I', 0.42], [1030, 345, 'II', 0.27], [1560, 305, 'III', 0.32]].map(([x, y, kod, r]) => ({ id: 'cf' + kod, agyas: 'C', kod, x: cX(x), y: cY(y), r }));

export const alapKod = (k) => (k ? String(k).split(/[-/ ]/)[0].replace(/\.$/, '') : null);
