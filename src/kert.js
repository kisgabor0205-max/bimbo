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

// Járda (kb. 1 m széles): a kocsibeállótól az A ágyás ház felőli oldala mentén, átlósan a bejárati lépcsőig,
// onnan a ház sarka mentén előre, a Bajcsy-Zsilinszky utcai kapuig. (Ceruzás terv + helyszínrajz)
// Járda (kb. 1 m): a terasz elől indul, a ház fala mentén a bejárati lépcsőig, onnan előre az utcai kapuig.
// Ház, terasz, garázs: a földszinti alaprajz (m=1:50) alapján. Ház 11,62 × 8,10 m (hosszanti oldala merőleges az utcára),
// terasz 3,90 × 3,20 m a ház közút felőli oldalán, a garázs mellett; garázs 3,30 × 10,40 m, a közút felé nyúlik a kocsibeálló végéig.
export const JARDA = { szel: 1.0, ut: 'M10.4 12.29 L10.4 8.9 L11.0 8.0 L11.35 7.4 L11.35 0' };
// Bejárat (földszinti alaprajz): az előszoba ajtaja a konyha-előszoba szárny közút felőli falán (X 12,84; Y 7,2–8,4),
// előtte fedett lépcsős pihenő; a ház elején az étkező 0,95 m-rel kiugrik (X 11,89).
export const LEPCSO = [[11.6, 7.14], [12.84, 7.14], [12.84, 8.4], [11.6, 8.4]];
export const BEJARAT = { x: 12.84, y1: 7.2, y2: 8.4 };

export const ELEMEK = {
  kavics: poly([[0, 16.45], [0, 19.7], [8.1, 19.7], [11.2, 22.7], [12.53, 22.7], [12.53, 16.45]]),
  // földszinti alaprajz (m=1:50): konyha–előszoba szárny X 12,84-ig, az étkező kiugrása X 11,89-ig, a nappali X 12,53-ig
  terasz: poly([[9.7, 12.25], [12.53, 12.25], [12.53, 16.17], [9.7, 16.17]]),
  haz: poly([[12.84, 4.55], [12.84, 8.4], [11.89, 8.4], [11.89, 12.25], [12.53, 12.25], [12.53, 16.17], [20, 16.17], [20, 4.55]]),
  garazs: poly([[12.53, 16.17], [20, 16.17], [20, 19.47], [12.53, 19.47]]), // 3,30 × 7,47 m: a ház hátsó végétől, a kapuja a kocsibeálló felé
  // második garázs az első mellett (a hátsó kert felé), a kocsibeálló töréséig
  garazs2: poly([[12.53, 19.47], [20, 19.47], [20, 22.7], [12.53, 22.7]]),
  // pincelejáró: a kiugró étkező előtt, a terasz felőli oldalon, 1,8 m hosszan (szélessége kb. 1 m)
  pince: poly([[9.7, 10.45], [11.89, 10.45], [11.89, 12.25], [9.7, 12.25]]), // a háztól a járdáig
};

export const kor = (x, y, r) => `M${f(x - r)} ${f(y)} a${r} ${r} 0 1 0 ${f(2 * r)} 0 a${r} ${r} 0 1 0 ${f(-2 * r)} 0 Z`;
const teglalap = (x1, y1, x2, y2) => poly([[x1, y1], [x2, y1], [x2, y2], [x1, y2]]);
const teglalapP = (p, q) => teglalap(Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1]));
const rombusz = (x, y, h) => poly([[x - h, y], [x, y + h], [x + h, y], [x, y - h]]);

// A ceruzás (A) terv rajzpixelei → telek: vízszintesen ~180 px/m (a ház fala mentén = Y),
// függőlegesen ~154 px/m (a kerítés felé = X csökken). Igazodási pont: bal vörös fa (600, 690) = (X 3,0; Y 4,4).
// 2026-12-06: Gábor fotója a méretezett ceruzás tervről (a méretek a mérvadók) → vetítési (homográfiás) átszámítás.
// Igazodás: bal vörös fa (600, 720) = X 4,65 Y 4,1; jobb vörös fa (1497, 638) = X 3,85 Y 10,1 (a kerítéstől mérve, 6 m tőtávolság);
// a járda sarka (1566, 1281) = X 8,4 Y 10,6 és a középvonal (1073, 1182) = X 8,1 Y 7,6 (a helyszínrajz járdájához igazítva).
const AH = [0.000741, 0.009537, -2.046153, 0.009896, 0.000173, -1.419799, 0.000228, -0.000006];
const aP = (x, y) => { const w = AH[6] * x + AH[7] * y + 1; return [(AH[0] * x + AH[1] * y + AH[2]) / w, (AH[3] * x + AH[4] * y + AH[5]) / w]; };

// az A ágyás körvonala telek-koordinátákban (felülnézeti fotó + ceruzás terv): a bal fát a ház és a kocsibeálló felől,
// a jobb fát C alakban öleli, köztük gyepgyűrű; a C nyitott oldala a kocsibeálló felé néz
// a fotón követett körvonal (képpontok): mindkét vérszilvát C alakban öleli – a bal (utca felőli) nyitott az utca, a jobb a kocsibeálló felé –, felül a kerítés felőli ív, alul a ház felőli ív
const A_KORVONAL = [[480,902],[600,930],[720,902],[808,825],[840,720],[808,615],[720,538],[600,510],[650,450],[700,395],[780,340],[880,305],[1000,290],[1120,300],[1250,325],[1350,360],[1450,362],[1550,325],[1650,285],[1670,330],[1660,400],[1630,475],[1560,450],[1480,440],[1400,455],[1330,500],[1280,570],[1262,640],[1285,720],[1340,785],[1420,835],[1530,862],[1625,838],[1630,900],[1600,960],[1550,1010],[1450,1060],[1350,1090],[1250,1095],[1150,1085],[1050,1105],[950,1150],[850,1190],[770,1210],[700,1205],[620,1190],[560,1140],[520,1080],[500,1000]].map((q) => aP(...q));

// A színezett (B) terv rajzpixelei → telek: balra a szomszéd (X 20), fent az utca (Y 0,3)
const bP = (x, y) => [20 - (x - 415) / 169, 0.3 + (y - 300) / 274];


export const AGYASOK = [
  {
    id: 'A', nev: 'Vörös fák ágyása', leiras: 'A ház bal oldalán, a közút felőli kerítés és a járda között: egy nagy, ívelt ágyás a két vérszilvával és az olajfával, benne két téglaágyás. Mindkét vérszilvát C alakban öleli: az utca felőlit az utca, a kocsibeálló felőlit a kocsibeálló felé nyitva. A méretezett ceruzás terv alapján.',
    ut: simaZart(A_KORVONAL, 0.35),
    fulek: [
      kor(...aP(600, 720), 0.9),
      kor(...aP(1497, 638), 0.9),
    ],
    magasagyasok: [[6.92, 5.63], [5.97, 8.9]].map(([x, y]) => poly([[x + 0.75, y], [x, y + 0.75], [x - 0.75, y], [x, y - 0.75]])), // két kb. 1 × 1 m-es négyzet, egyik csúcsuk a ház felőli külső oldal felé néz
    cimke: aP(1000, 640),
  },
  {
    id: 'B', nev: 'Előkert', leiras: 'A ház és az utca között: kavicsos keret, középen kör alakú tér a csobogóval, körülötte ágyások, a ház előtt hosszú ágyás. Színezett terv alapján.',
    ut: teglalapP(bP(490, 1105), bP(1580, 1330)),
    fulek: [
      teglalapP(bP(680, 555), bP(1590, 745)),
      teglalapP(bP(510, 770), bP(850, 985)),
      teglalapP(bP(1290, 820), bP(1590, 985)),
      poly([[415, 300], [780, 300], [770, 420], [700, 470], [640, 555], [455, 555], [455, 650], [415, 650]].map(([x, y]) => bP(x, y))),
    ],
    cimke: bP(1000, 1290),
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
  { id: 'vf1', nev: 'Vörös lombú fa', x: 4.65, y: 4.1, r: 1.7, szin: '#8d4a5c', tipus: 'lomb' },
  { id: 'vf2', nev: 'Vörös lombú fa', x: 3.85, y: 10.1, r: 1.7, szin: '#8d4a5c', tipus: 'lomb' },
  { id: 'olaj1', nev: 'Olajfa', x: 1.66, y: 7.03, r: 1.3, szin: '#9aa98a', tipus: 'orokzold' },
  { id: 'olaj2', agyas: 'B', nev: 'Olajfa', x: 16.2, y: 1.55, r: 1.0, szin: '#9aa98a', tipus: 'orokzold' },
  { id: 'h1', nev: 'Lombhullató fa', x: 3.8, y: 26.0, r: 3.6, szin: '#9bb58f', tipus: 'lomb' },
  { id: 'h2', nev: 'Lombhullató fa', x: 11.9, y: 27.0, r: 2.8, szin: '#9bb58f', tipus: 'lomb' },
  { id: 'h3', nev: 'Lombhullató fa', x: 2.0, y: 32.9, r: 0.8, szin: '#9bb58f', tipus: 'lomb' },
  { id: 'h4', nev: 'Lombhullató fa', x: 13.7, y: 33.2, r: 1.5, szin: '#9bb58f', tipus: 'lomb' },
  { id: 'h5', nev: 'Lombhullató fa', x: 18.2, y: 33.0, r: 1.5, szin: '#9bb58f', tipus: 'lomb' },
  { id: 'e1', nev: 'Örökzöld', x: 17.2, y: 27.7, r: 1.5, szin: '#6f8f6a', tipus: 'orokzold' },
  ...[[5.6, 20.4], [7.6, 20.4], [9.4, 21.0], [11.0, 22.1], [12.6, 23.3]].map(([x, y], i) => ({ id: 'es' + i, nev: 'Örökzöld sor', x, y, r: 1.0, szin: '#6f8f6a', tipus: 'orokzold' })),
];

export const CSOBOGO = { x: 16.2, y: 2.45, r: 0.4 };
// kör alakú, kövezett tér a csobogó körül
export const TER_B = { x: 16.2, y: 2.45, r: 1.3 };
export const AKNA = teglalapP(bP(455, 560), bP(680, 750));
export const MADARETETO = { x: 16.95, y: 2.2 };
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
  [510, 490, 'D'], [543, 500, 'D'], [848, 493, 'k'], [875, 520, 'k'], [942, 528, 'j'], [1030, 545, '10'], [1145, 560, 'A'],
  [680, 555, 'E'], [725, 563, 'E'], [695, 592, 'E'], [820, 600, 'h'], [910, 600, 'h'],
  [835, 680, 'F'], [910, 680, 'F'], [1005, 660, 'D'], [1037, 665, 'D'],
];
// a rajz jelei → a növények egységes azonosítói (2026-12: MAG-01, ECH-02 …)
export const C_REF = {"1": ["ARU-01"], "4": ["CAG-01"], "3": ["VRC-01"], "2": ["RUD-01"], "7": ["CLL-01"], "b": ["CEN-01"], "f": ["MON-01"], "k": ["ASR-01"], "h": ["ECH-01", "ECH-02", "ECH-03"], "a": ["ANE-01"], "8": ["PEN-01"], "m": ["AGA-01"], "6": ["HEB-01"], "g": ["PHL-01", "PHL-02", "PHL-03"], "9": ["PEN-02"], "l": ["VRB-01"], "i": ["GAI-01"], "I": ["ARM-01"], "J": ["SAL-01"], "e": ["SCA-01"], "C": ["COR-01", "COR-02"], "d": ["GIL-01"], "D": ["GEU-01", "GEU-02"], "j": ["THA-01"], "10": ["PEN-01"], "A": ["AST-01"], "E": ["NEP-01"], "F": ["SED-01", "SED-02"], "B": ["VER-01", "VER-02"], "faI": ["MAG-01"], "faII": ["HYD-01"], "faIII": ["MAG-02"]};
export const zonaKod = (k) => (/^\d+$/.test(k) ? 'magas' : /^[a-z]$/.test(k) ? 'kozep' : 'alacsony');
export const C_TOVEK = RAJZ.map(([x, y, kod], i) => ({ id: 'ct' + i, agyas: 'C', kod, nov: C_REF[kod] || [], x: cX(x), y: cY(y) }));
export const C_FAK = [[865, 320, 'I', 0.42], [1030, 345, 'II', 0.27], [1560, 305, 'III', 0.32]].map(([x, y, kod, r]) => ({ id: 'cf' + kod, agyas: 'C', kod, nov: C_REF['fa' + kod] || [], x: cX(x), y: cY(y), r }));

// Az A és a B ágyás rajzon szereplő tövei (kóddal; az A kódjaihoz nincs jelmagyarázat)
const A_RAJZ = [
  [590, 962, 'Z7'], [622, 962, 'Z7'], [572, 993, 'Z3'], [660, 970, 'Z8'], [612, 998, 'Z3'], [567, 1027, 'Z8'], [712, 945, 'K3'], [785, 880, 'Z6'], [820, 875, 'Z6'],
  [640, 1040, 'K6'], [678, 1032, 'K6'], [650, 1062, 'K6'], [712, 1077, 'K5'], [708, 1110, 'K5'], [742, 1095, 'K5'], [650, 1110, 'Z5'], [687, 1145, 'Z5'], [707, 1180, 'Z5'], [650, 1175, 'Z4'],
  [770, 1125, 'Z11'], [772, 1165, 'Z11'], [830, 1140, 'Z11'], [870, 1130, 'Z2'], [910, 1110, 'Z2'], [958, 1100, 'Z7'], [997, 1082, 'Z7'], [1037, 1070, 'Z7'],
  [815, 1085, 'H.m'], [855, 1062, 'H.m'], [870, 1095, 'H.m'],
  [870, 795, 'K18'], [905, 790, 'K18'], [880, 825, 'K18'], [942, 805, 'K21'], [960, 832, 'K21'], [1010, 860, 'P8'], [1040, 850, 'P8'], [1037, 882, 'P8'],
  [1000, 920, 'V.b'], [1030, 905, 'V.b'], [1000, 950, 'V.b'], [1035, 935, 'V.b'], [1003, 975, 'K1'], [1045, 980, 'K1'], [1015, 1020, 'K1'],
  [1080, 868, 'K3'], [1100, 892, 'K3'], [1083, 918, 'K3'], [1095, 822, 'P2'], [1125, 820, 'P2'], [1100, 852, 'P2'], [1150, 822, 'K2'], [1190, 858, 'K2'],
  [1225, 790, 'K17'], [1260, 795, 'K17'], [1270, 832, 'K24'], [1238, 862, 'K24'], [1218, 892, 'K21'], [1255, 742, 'Z8'], [1270, 770, 'Z8'], [1298, 797, 'Z8'],
  [1178, 742, 'K22'], [1210, 745, 'K22'], [1180, 772, 'K22'],
  [1090, 990, 'K6'], [1125, 985, 'K6'], [1110, 1015, 'K6'], [1095, 1055, 'Z10'], [1130, 1060, 'Z10'], [1165, 1030, 'Z10'], [1215, 975, 'K29'], [1250, 990, 'K29'], [1215, 1015, 'K29'],
  [1225, 1050, 'Z3'], [1270, 1050, 'Z3'], [1320, 1045, 'Z3'], [1345, 1000, 'Z5'], [1375, 975, 'Z5'], [1385, 1005, 'Z5'], [1435, 940, 'Z7'], [1470, 955, 'Z7'], [1450, 985, 'Z7'], [1485, 905, 'Z4'],
  [825, 470, 'P9'], [960, 365, ''], [1010, 340, ''], [1060, 340, ''],
];
const A_NAGY = [[885, 925, 'nyári orgona', 0.36], [945, 1035, 'cserjés pimpó', 0.25], [1165, 925, 'P13', 0.25]];
export const LEPOKOVEK = [[880, 700], [945, 690], [1015, 685], [1090, 680], [1160, 678], [1225, 665]].map(([x, y]) => aP(x, y));
export const PAD_A = poly([[955, 715], [1155, 712], [1157, 795], [957, 798]].map((q) => aP(...q)));
const B_RAJZ = [
  [860, 640, 'R', 0.5], [1050, 640, 'T', 0.26], [1240, 620, 'R', 0.5], [1450, 620, 'lev', 0.2], [1520, 640, 'lev', 0.2],
  [550, 925, 'Ar', 0.25], [660, 920, 'L', 0.3], [770, 925, 'lev', 0.28], [1330, 915, 'lev', 0.26], [1425, 905, 'L', 0.3], [1530, 905, 'Ar', 0.26],
  [595, 1225, 'Hort', 0.45], [700, 1250, '', 0.25], [765, 1160, 'H.f', 0.36], [860, 1170, 'L', 0.22], [810, 1255, '', 0.24], [950, 1210, 'lev', 0.24], [1050, 1210, 'lev', 0.24],
  [1140, 1205, 'lev', 0.24], [1250, 1230, '', 0.24], [1210, 1160, 'T', 0.2], [1320, 1160, 'H.f', 0.36], [1390, 1230, '', 0.24], [1520, 1210, 'Hort', 0.55],
];
export const EGYEB_TOVEK = [
  ...A_RAJZ.map(([x, y, kod], i) => { const [X, Y] = aP(x, y); return { id: 'at' + i, agyas: 'A', kod, x: X, y: Y, r: 0.1 }; }),
  ...A_NAGY.map(([x, y, kod, r], i) => { const [X, Y] = aP(x, y); return { id: 'an' + i, agyas: 'A', kod, x: X, y: Y, r, nagy: true }; }),
  ...B_RAJZ.map(([x, y, kod, r], i) => { const [X, Y] = bP(x, y); return { id: 'bt' + i, agyas: 'B', kod, x: X, y: Y, r }; }),
];

export const alapKod = (k) => (k ? String(k).split(/[-/ ]/)[0].replace(/\.$/, '') : null);

// ---- Tervező segédfüggvények ----------------------------------------------------
export const ALAP_AGYASOK = ['A', 'B', 'C'];
// saját (rajzolt) ágyás SVG útvonala
export const sajatUt = (b) => (b.sima ? simaZart(b.pontok, 0.5) : poly(b.pontok));
export const kozeppont = (pts) => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
export function pontBent([x, y], pts) {
  let bent = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) bent = !bent;
  }
  return bent;
}
// szabadkézi vonal egyszerűsítése (Ramer–Douglas–Peucker)
export function egyszerusit(pts, eps = 0.08) {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts[pts.length - 1]];
  let max = 0, idx = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i];
    const d = Math.abs((b[1] - a[1]) * x - (b[0] - a[0]) * y + b[0] * a[1] - b[1] * a[0]) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1);
    if (d > max) { max = d; idx = i; }
  }
  if (max <= eps) return [a, b];
  return [...egyszerusit(pts.slice(0, idx + 1), eps).slice(0, -1), ...egyszerusit(pts.slice(idx), eps)];
}
// egy tőhöz tartozó növény(ek): saját hozzárendelés, különben a rajz szerinti azonosítók
export function toNovenyei(t, novenyek) {
  const ids = t.noveny ? [t.noveny] : t.nov || [];
  const l = ids.map((id) => novenyek.find((x) => x.id === id)).filter(Boolean);
  return l.length ? l : null;
}
// rövid, egységes címke a térképre és a listákba (3 betű)
export const rovidKod = (p) => (p ? (p.rovid || p.elotag || (p.kod || p.id || '').slice(0, 3)) : '');
// egy (beépített) ágyás SVG útvonalából szerkeszthető pontsor
export function utbolPontok(d, lepes = 0.25) {
  const NS = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('style', 'position:absolute;width:0;height:0;visibility:hidden');
  const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); s.appendChild(p); document.body.appendChild(s);
  const L = p.getTotalLength(); const n = Math.max(12, Math.round(L / lepes)); const out = [];
  for (let i = 0; i < n; i++) { const q = p.getPointAtLength((i / n) * L); out.push([Math.round(q.x * 100) / 100, Math.round(q.y * 100) / 100]); }
  s.remove();
  const m = Math.floor(out.length / 2); // zárt görbe: két félben egyszerűsítünk
  return [...egyszerusit(out.slice(0, m + 1), 0.07).slice(0, -1), ...egyszerusit([...out.slice(m), out[0]], 0.07).slice(0, -1)];
}
// az ágyások külön igazítható részei (kulcs: '0' = fő forma, 'f0'… = további részek, 'm0'… = téglaágyások)
const RESZNEVEK = {
  A: { 0: 'fő ágyás', f0: 'utcai vörös fa töve', f1: 'hátsó vörös fa töve', m0: '1. téglaágyás', m1: '2. téglaágyás' },
  B: { 0: 'ház előtti hosszú ágyás', f0: 'utcai hosszú ágyás', f1: 'szomszéd felőli kis ágyás', f2: 'járda felőli kis ágyás', f3: 'sarokágyás a vízóraaknánál' },
  C: { 0: 'teljes ágyás' },
};
export function agyasReszek(a) {
  return [
    { kulcs: '0', d: a.ut },
    ...(a.fulek || []).map((d, i) => ({ kulcs: 'f' + i, d })),
    ...(a.magasagyasok || []).map((d, i) => ({ kulcs: 'm' + i, d, magas: true })),
  ].map((r) => ({ ...r, nev: RESZNEVEK[a.id]?.[r.kulcs] || r.kulcs }));
}
export const reszKulcs = (b) => `${b.betu}:${b.resz ?? '0'}`;
// olvasható betűszín a színes kód-körökhöz
export const betuSzin = (hex) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return undefined;
  const n = parseInt(m[1], 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b < 120 ? '#fff' : undefined;
};

// Egy ágyás tövei (felülírásokkal) → növénylista darabszámmal, nyomtatáshoz
export function agyasLista(agyasId, tovekDb, novenyek) {
  const felul = Object.fromEntries(tovekDb.filter((t) => t.alap).map((t) => [t.alap, t]));
  const nov = Object.fromEntries(novenyek.map((p) => [p.id, p]));
  const beepitett = [...C_TOVEK, ...C_FAK, ...EGYEB_TOVEK].map((t) => {
    const o = felul[t.id]; return o ? { ...t, rejtett: o.rejtett, noveny: o.noveny || null, agyas: o.agyas || t.agyas } : t;
  }).filter((t) => !t.rejtett && t.agyas === agyasId);
  const ujak = tovekDb.filter((t) => t.uj && !t.rejtett && t.agyas === agyasId);
  const sorok = new Map();
  for (const t of [...beepitett, ...ujak]) {
    const ids = t.noveny ? [t.noveny] : t.nov || [];
    const pl = ids.map((id) => nov[id]).filter(Boolean);
    const k = pl.length ? pl.map((p) => p.id).join('+') : 'jel:' + (t.kod || '?');
    if (!sorok.has(k)) sorok.set(k, { kulcs: k, novenyek: pl, jel: pl.length ? null : t.kod || '–', db: 0 });
    sorok.get(k).db++;
  }
  return [...sorok.values()].sort((a, b) => (a.jel ? 1 : 0) - (b.jel ? 1 : 0) || (a.novenyek[0]?.kod || a.jel || '').localeCompare(b.novenyek[0]?.kod || b.jel || ''));
}
