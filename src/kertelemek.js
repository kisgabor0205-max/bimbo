// Kertelemek: utak, felületek és pontszerű tárgyak (lépőkő, pad, csobogó…).
// Adatbázisban: elemek tábla, tipus = 'terv'. A beépített elemek ('be-…') felülírhatók és elrejthetők.
import { CSOBOGO, MADARETETO } from './kert.js';

export const DB_TIPUS = 'terv';

export const ANYAGOK = {
  terko: { nev: 'térkő', fill: 'var(--side)' },
  kavics: { nev: 'kavics', fill: 'var(--side)', minta: true },
  fa: { nev: 'fa', fill: '#cfae86' },
  beton: { nev: 'beton', fill: '#d3cec6' },
};

// fajta: vonal (nyitott, szélességgel) | felulet (zárt) | pont (x, y, méret, forgatás)
export const TIPUSOK = {
  ut: { nev: 'Járda, kerti út', fajta: 'vonal', szel: 1, anyag: 'terko', ikon: '▭' },
  szegely: { nev: 'Szegély', fajta: 'vonal', szel: 0.12, ikon: '┃' },
  kerites: { nev: 'Kerítés', fajta: 'vonal', szel: 0.08, ikon: '┋' },
  burkolat: { nev: 'Burkolt / kavicsos felület', fajta: 'felulet', anyag: 'kavics', ikon: '▦' },
  to: { nev: 'Kerti tó', fajta: 'felulet', sima: true, ikon: '💧' },
  gyep: { nev: 'Gyep', fajta: 'felulet', sima: true, ikon: '🌱' },
  lepoko: { nev: 'Lépőkő', fajta: 'pont', meret: 0.45, ikon: '⬭' },
  szikla: { nev: 'Szikla, kő', fajta: 'pont', meret: 0.6, ikon: '🪨' },
  pad: { nev: 'Pad', fajta: 'pont', meret: 1.5, ikon: '🪑' },
  madaretet: { nev: 'Madáretető', fajta: 'pont', meret: 0.45, ikon: '🐦', felirat: 'madáretető' },
  itato: { nev: 'Madár-/méhitató', fajta: 'pont', meret: 0.5, ikon: '🫗', felirat: 'itató' },
  csobogo: { nev: 'Csobogó', fajta: 'pont', meret: 0.8, ikon: '⛲', felirat: 'csobogó' },
  lampa: { nev: 'Lámpa', fajta: 'pont', meret: 0.3, ikon: '💡' },
  kaspo: { nev: 'Kaspó, dézsa', fajta: 'pont', meret: 0.6, ikon: '🪴' },
  komposzt: { nev: 'Komposztáló', fajta: 'pont', meret: 1, ikon: '♻' },
};
export const CSOPORTOK = [['Vonalak', 'vonal'], ['Felületek', 'felulet'], ['Tárgyak', 'pont']];
export const MERETEK = [0.2, 0.3, 0.45, 0.6, 0.8, 1, 1.2, 1.5, 2, 2.5, 3];
export const SZELESSEGEK = [0.08, 0.12, 0.3, 0.5, 0.6, 0.8, 1, 1.2, 1.5, 2, 3];
export const fajtaja = (e) => TIPUSOK[e?.tipus]?.fajta;
export const elemNev = (e) => TIPUSOK[e?.tipus]?.nev || 'Elem';

// a korábban kódba rajzolt elemek – most szerkeszthetők
export const BEEPITETT_ELEMEK = [
  { id: 'be-jarda', tipus: 'ut', anyag: 'terko', szel: 1, pontok: [[12.35, 0], [12.35, 7.0], [11.2, 7.85], [10.2, 8.6], [9.2, 10.8], [9.2, 16.45]] }, // utcától a konyha előtt, a bejárattól átlósan a terasz elé (helyszínrajz)
  { id: 'be-kocsibeallo', tipus: 'burkolat', anyag: 'kavics', pontok: [[0, 16.45], [0, 19.7], [8.1, 19.7], [11.2, 22.7], [14.8, 22.7], [14.8, 19.47], [12.53, 19.47], [12.53, 16.45]] },
  { id: 'be-csobogo', tipus: 'csobogo', x: CSOBOGO.x, y: CSOBOGO.y, meret: CSOBOGO.r * 2 },
  { id: 'be-madaretet', tipus: 'madaretet', x: MADARETETO.x, y: MADARETETO.y, meret: 0.45 },
];

// beépített + adatbázis (felülírások, saját elemek) → megjelenítendő lista
export function kertelemLista(db = []) {
  const m = Object.fromEntries(db.map((e) => [e.id, e]));
  const be = BEEPITETT_ELEMEK.map((b) => (m[b.id] ? { ...b, ...m[b.id], beepitett: true } : { ...b, beepitett: true }));
  return [...be, ...db.filter((e) => !e.id.startsWith('be-'))].filter((e) => !e.rejtett);
}
export const vonalUt = (p) => 'M' + p.map((q) => q.join(' ')).join(' L');
// egy pontszerű elem SVG-rajza a (0,0) körül, egységnyi méretre (méret = átmérő / hossz méterben)
export function pontRajz(t, m) {
  const r = m / 2;
  switch (t) {
    case 'lepoko': return [['ellipse', { rx: r * 0.85, ry: r, fill: 'var(--side)', stroke: 'var(--soft)', strokeWidth: 0.03 }]];
    case 'szikla': return [['path', { d: `M${-r} ${-r * 0.2} L${-r * 0.5} ${-r * 0.85} L${r * 0.4} ${-r * 0.8} L${r} ${-r * 0.1} L${r * 0.6} ${r * 0.75} L${-r * 0.55} ${r * 0.8} Z`, fill: '#b9b2a6', stroke: 'var(--ink)', strokeWidth: 0.03 }]];
    case 'pad': return [['rect', { x: -r, y: -0.22, width: m, height: 0.44, rx: 0.06, fill: '#cfae86', stroke: 'var(--ink)', strokeWidth: 0.03 }], ['line', { x1: -r, y1: 0.12, x2: r, y2: 0.12, stroke: 'var(--ink)', strokeOpacity: 0.4, strokeWidth: 0.025 }]];
    case 'madaretet': return [['path', { d: `M${-r} ${-r * 0.9} L${r} ${-r * 0.9} L0 ${r} Z`, fill: 'var(--high)', stroke: 'var(--ink)', strokeWidth: 0.03 }]];
    case 'itato': return [['circle', { r, fill: '#d8e9f1', stroke: '#6f9db5', strokeWidth: 0.04 }], ['circle', { r: r * 0.55, fill: '#bcd8e6' }]];
    case 'csobogo': return [['circle', { r, fill: '#bcd8e6', stroke: '#6f9db5', strokeWidth: 0.05 }]];
    case 'lampa': return [['circle', { r: r * 1.6, fill: '#f6e7a6', fillOpacity: 0.45 }], ['circle', { r: r * 0.6, fill: '#f2cf4a', stroke: 'var(--ink)', strokeWidth: 0.025 }]];
    case 'kaspo': return [['circle', { r, fill: '#d9a07a', stroke: 'var(--ink)', strokeWidth: 0.03 }], ['circle', { r: r * 0.7, fill: '#8a6b4f', fillOpacity: 0.6 }]];
    case 'komposzt': return [['rect', { x: -r, y: -r, width: m, height: m, fill: '#9c7b5a', stroke: 'var(--ink)', strokeWidth: 0.03 }], ['path', { d: `M${-r} ${-r} L${r} ${r} M${-r} ${r} L${r} ${-r}`, stroke: 'var(--ink)', strokeOpacity: 0.35, strokeWidth: 0.025 }]];
    default: return [['circle', { r, fill: 'var(--side)', stroke: 'var(--ink)', strokeWidth: 0.03 }]];
  }
}
