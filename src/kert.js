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
export const poly = (pts) => 'M' + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join(' L') + ' Z';

// A kék tollas (C) ágyásterv helyi koordinátái → telek koordináták
// u: a kerítés mentén (8,91 m), v: a kerítéstől befelé
const cX = (x) => 0.2 + (x - 40) * 0.0165;
const cY = (y) => 16.4 - (y - 40) * 0.0125;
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
    fulek: [teglalap(16.9, 2.6, 19.3, 4.0), teglalap(13.0, 0.7, 16.0, 1.9), teglalap(16.6, 0.7, 19.3, 1.9)],
    cimke: [14.3, 3.05],
  },
  {
    id: 'C', nev: 'Kocsibeálló előtti ágyás', leiras: 'A kocsibeálló kerítése mentén, a vörös fák felé. Kék tollas terv alapján.',
    ut: 'M' + [[100, 40], [520, 40], [520, 118]].map(([x, y]) => C(x, y).map(f).join(' ')).join(' L') +
      ` C${C(474, 150)} ${C(432, 176)} ${C(384, 170)} C${C(334, 164)} ${C(330, 140)} ${C(292, 150)} C${C(252, 162)} ${C(262, 250)} ${C(182, 256)} C${C(124, 260)} ${C(100, 206)} ${C(100, 120)} Z`.replace(/,/g, ' '),
    fulek: [poly([C(40, 40), C(100, 40), C(100, 120)]), poly([C(520, 40), C(580, 40), C(520, 118)])],
    cimke: [cX(300), cY(215)],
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
export const MADARETETO = { x: 17.15, y: 3.1 };
export const KAVICS_B = teglalap(12.4, 0.3, 19.7, 4.3);

// A C ágyás növényeinek helye (kód → hely); kör sugara a zóna szerint
const SPOTS = [
  [140, 70, '1'], [178, 62, '4'], [210, 68, '3'], [330, 58, '3'], [372, 60, '4'], [405, 58, '2'], [490, 62, '7'], [492, 104, '6'],
  [130, 110, 'b'], [165, 100, 'f'], [200, 112, 'h'], [250, 150, 'k'], [340, 108, 'g'], [382, 100, 'a'], [420, 120, 'm'], [455, 135, 'l'], [300, 128, 'j'],
  [140, 160, 'D'], [176, 190, 'E'], [210, 170, 'C'], [150, 220, 'F'], [200, 225, 'D'], [270, 170, 'B'], [300, 200, 'A'], [350, 152, 'C'], [410, 150, 'G'], [445, 155, 'H'],
];
export const C_TOVEK = SPOTS.map(([x, y, kod], i) => ({ id: 'ct' + i, agyas: 'C', kod, x: cX(x), y: cY(y) }));
export const C_FAK = [[238, 98, 'I', 0.55], [296, 92, 'II', 0.38], [452, 88, 'III', 0.42]].map(([x, y, kod, r]) => ({ id: 'cf' + kod, agyas: 'C', kod, x: cX(x), y: cY(y), r }));

export const alapKod = (k) => (k ? String(k).split(/[-/ ]/)[0].replace(/\.$/, '') : null);
