// A kertészetek nyers terméklistájából (név + kategória) katalógus-tételek készítése:
// latin név és fajta szétválasztása, magyar név, kiszerelés-kódok levágása, nemzetség szerinti alapadatok, szín a fajtanévből.
import { NEMZ, FAJ, ALIAS } from './nemzetsegek.js';

const HO = { jan: 1, febr: 2, feb: 2, márc: 3, ápr: 4, máj: 5, jún: 6, júl: 7, aug: 8, szept: 9, okt: 10, nov: 11, dec: 12 };
const own = (o, k) => (Object.hasOwn(o, k) ? o[k] : undefined);
export function honapok(s) {
  const p = (s || '').toLowerCase().split(/[-–]/).map((x) => x.trim());
  const a = own(HO, p[0].replace(/\.$/, '')), b = own(HO, (p[1] || p[0]).replace(/\.$/, ''));
  if (!a || !b || p.length > 2) return [];
  const out = []; for (let m = a; ; m = (m % 12) + 1) { out.push(m); if (m === b) break; }
  return out;
}
export const latinKulcs = (l) => (l || '').toLowerCase().replace(/[‘’'"×®™()]/g, '').replace(/\bx\b/g, '').replace(/\s+/g, ' ').trim();

// kertészeti kategóriakódok → katalógus-kategória (ha a nemzetség nem ismert)
export const KATKOD = { E: 'évelő', S: 'évelő', F: 'díszfű', C: 'cserje, fa', O: 'cserje, fa', Z: 'fűszer, haszon', B: 'fűszer, haszon', R: 'cserje, fa', U: 'futó, kúszó', K: 'futó, kúszó', M: 'díszfű' };
const MAGYAR_NEMZ = { Erika: 'Erica', Nárcisz: 'Narcissus', Tulipánhagyma: 'Tulipa', Tulipán: 'Tulipa' };
const SZINSZO = /^(fehér|kék|sárga|lila|piros|rózsaszín|bordó|narancs|vörös|krém)$/i;
const GYUMOLCS = { Eper: 'Fragaria × ananassa', Málna: 'Rubus idaeus', Ribizli: 'Ribes rubrum', Szeder: 'Rubus fruticosus', Szedermálna: 'Rubus', Köszméte: 'Ribes uva-crispa', Josta: 'Ribes × nidigrolaria' };

const SZINEK = [
  [/\b(fehér|white|alba|albus|album|snow|hó|ivory|cream|krém|blanc|weiss|pearl|perl|bianca|vanilla)/i, '#f4f1ea'],
  [/\b(bordó|burgundy|wine|black|fekete|chocolate|csoki|dark|sötétbordó|nigra|nigrescens)/i, '#8e2f45'],
  [/\b(narancs|orange|apricot|barack|terracotta|mango|peach|copper|réz|tangerine)/i, '#f0a04b'],
  [/\b(sárga|yellow|gold|arany|lemon|citrom|lutea|luteum|sunny|sun\b|sunshine|butter)/i, '#f2cf4a'],
  [/\b(piros|red|rubra|rubrum|ruby|rubin|crimson|scarlet|vörös|cherry|coccine|fire|flame|tűz|cardinal|vulkan)/i, '#d9534f'],
  [/\b(rózsaszín|pink|rosea|roseum|rose\b|rosy|blush|candy|lachs|salmon|púder|magenta|fuchsia)/i, '#f0b7c6'],
  [/\b(lila|purple|violet|lilac|lavender|levendula|mályva|plum|purpurea|purpureum|amethyst|orchid)/i, '#9b7fc4'],
  [/\b(kék|blue|azure|azúr|caerul|sky|ég\b|indigo|bleu|blau)/i, '#7b9fd6'],
];
const szinBol = (szoveg) => { for (const [re, hex] of SZINEK) if (re.test(szoveg)) return hex; return null; };

function szetszed(nyers) {
  let s = nyers.replace(/[’‘´`]/g, "'").replace(/\s+/g, ' ').trim();
  s = s
    .replace(/\b\d+([,.]\d+)?\s*\/\s*\d+([,.]\d+)?(\s*cm)?/gi, '') // méret: 150/170, 6/8
    .replace(/\b\d+([,.]\d+)?\s?[-–]\s?\d+([,.]\d+)?\s?(cm|m|l|db)\b/gi, '').replace(/\b\d+([,.]\d+)?\s?(cm|l|db)\b/gi, '')
    .replace(/\b(CS|C|K|P|MT|TM|T)\s?\d+([,.]\d+)?\b/gi, '').replace(/\bTM\b/g, '')
    .replace(/\bSZGY\b/gi, '').replace(/szabadgyökerű\s*/gi, '').replace(/\b\d+\s?darabos\b/gi, '')
    .replace(/^P\. laurocerasus/, 'Prunus laurocerasus')
    .replace(/\b\d+([,.]\d+)?\s?[-–]\s?\d+([,.]\d+)?\s?(cm|m|l|db)\b/gi, '').replace(/\b\d+([,.]\d+)?\s?(cm|l|db)\b/gi, '')
    .replace(/\s*,\s*(?=[-–/]|$)/g, ' ').replace(/,\s*,/g, ',')
    .replace(/\s+/g, ' ').trim();
  let lat = s, hu = '';
  const m = s.match(/^(.*?)\s*\/\s*(.*)$/) || s.match(/^(.*?[^\s])\s*[-–]\s+(.*)$/) || s.match(/^(.*?)\s+[-–]\s*(.*)$/);
  if (m) { lat = m[1].trim(); hu = m[2].trim(); }
  hu = hu.replace(/^[-–/\s]+|[-–/\s]+$/g, '').split(/\s+[-–]\s+/)[0].replace(/\s+\d+$/, '').trim();
  if (hu) hu = hu[0].toUpperCase() + hu.slice(1);
  const zar = (lat.match(/\(([^)]*)\)/) || [])[1];
  lat = lat.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
  if (zar && !/^[A-Z][a-z]+$/.test(zar) && !hu) hu = zar;
  // fordított sorrend: előbb a magyar, utána a latin név
  if (hu && /[áéíóöőúüű]/i.test(lat.split(' ')[0] + lat.split(' ')[1]) && (/^[A-Z]\.\s[a-z]/.test(hu) || (/^[A-Z][a-z]+\s[a-z]/.test(hu) && Object.hasOwn(NEMZ, hu.split(' ')[0])))) [lat, hu] = [hu, lat[0].toUpperCase() + lat.slice(1)];
  lat = lat.replace(/^P\. laurocerasus/, 'Prunus laurocerasus');
  return { lat, hu };
}
function latinRendez(lat) {
  lat = lat.replace(/([a-z])'(s|t|ll)\b/g, '$1’$2').replace(/\b([dlDL])'([A-Z])/g, '$1’$2').replace(/^([A-Z][a-z]+)'(?=[A-Z])/, "$1 '"); // Wim's Red – a szón belüli aposztróf nem idézőjel; Rosa'Fairy → Rosa 'Fairy
  { const t = lat.split(' '); if (t.length === 2 && /^[A-Z][a-z]+$/.test(t[1]) && /(ata|osa|ensis|oides|iana|ifolia|iflora|ii|ae|us|um|ana|ina|ica)$/.test(t[1]) && !/'/.test(lat)) lat = t[0] + ' ' + t[1].toLowerCase(); }
  // nemzetség + kisbetűs fajnév/jelzők, a többi a fajta – idézőjelbe tesszük, ha nincs
  lat = lat.replace(/\bx\b/g, '×').replace(/\s+/g, ' ').trim();
  if ((lat.match(/'/g) || []).length % 2 === 1) lat += "'"; // lezáratlan fajtanév
  if (/'/.test(lat)) return lat.replace(/'\s+/g, "'").replace(/\s+'/g, " '").replace(/' ([^']*)'/, " '$1'");
  const t = lat.split(' ');
  let i = 1;
  while (i < t.length && (/^[a-zé][a-zé.-]*$/.test(t[i]) || t[i] === '×' || /^(ssp|subsp|var|f)\.?$/.test(t[i]))) i++;
  const fajta = t.slice(i).join(' ').trim();
  return fajta ? `${t.slice(0, i).join(' ')} '${fajta}'` : t.slice(0, i).join(' ');
}

// virágszín-csoport a hex színkódból (a szín-szűrőhöz)
export const SZINCSOPORTOK = [['feher', 'Fehér, krém', '#f4f1ea'], ['sarga', 'Sárga', '#f2cf4a'], ['narancs', 'Narancs', '#f0a04b'], ['piros', 'Piros', '#d9534f'], ['rozsaszin', 'Rózsaszín', '#f0b7c6'], ['bordo', 'Bordó', '#8e2f45'], ['lila', 'Lila', '#9b7fc4'], ['kek', 'Kék', '#7b9fd6'], ['zold', 'Zöld', '#8fb07a']];
export function szinCsoport(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return null;
  const n = parseInt(m[1], 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (l > 0.85 || sat < 0.18) return l > 0.6 ? 'feher' : 'bordo';
  let h = d === 0 ? 0 : mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360;
  if (h < 15 || h >= 335) return l < 0.4 ? 'bordo' : l > 0.62 ? 'rozsaszin' : 'piros';
  if (h < 40) return 'narancs';
  if (h < 70) return 'sarga';
  if (h < 170) return 'zold';
  if (h < 250) return 'kek';
  if (h < 300) return 'lila';
  return l > 0.65 ? 'rozsaszin' : l < 0.4 ? 'bordo' : 'lila';
}

function ures(nev, hu, katKod, bolt) {
  const n = nev.replace(/'/g, '').trim(); const kat = own(KATKOD, katKod) || 'évelő';
  return { magyar: hu ? `${n} – ${hu}` : n, latin: n, katkat: kat, viragzas: null, honapok: [], szin: szinBol(n), magassag: null, zona: null, feny: null, viz: null, telallo: null, beporzo: false,
    haziallat: 'nincs adat', forras: [bolt], nemzetseg: n.split(' ')[0], megjegyzes: 'Csomag vagy keverék – a pontos növények a kertészetnél derülnek ki.' };
}

export function tetelbol(nyers, katKod, bolt) {
  let { lat, hu } = szetszed(nyers);
  // magyar nemzetségnév latin helyett (Erika – fehér, Nárcisz hagyma…)
  { const g0 = lat.split(/[\s']/)[0]; const L = own(MAGYAR_NEMZ, g0);
    if (L) { const rest = lat.slice(g0.length).replace(/\bhagyma\b/i, '').replace(/'/g, '').trim(); const szo = [rest, hu].filter((x) => x && x.toLowerCase() !== g0.toLowerCase()).join(', ');
      hu = g0 + (szo ? ` (${szo.toLowerCase()})` : ''); lat = L + (rest && !SZINSZO.test(rest) && !/keverék/i.test(rest) ? ` '${rest}'` : ''); } }
  // magyar színszó a latin név végén (Iris fehér) → a magyar névbe
  { const t = lat.split(' '); if (t.length >= 2 && SZINSZO.test(t[t.length - 1])) { const sz = t.pop(); lat = t.join(' '); hu = hu ? `${hu} (${sz.toLowerCase()})` : ''; } }
  // csak magyar név (pl. „Színes sziklakert”): latin helyett az egész név
  { const g0 = lat.split(/[\s']/)[0]; if (katKod !== 'R' && ((/[áéíóöőúüű]/i.test(g0) && !own(GYUMOLCS, g0)) || /pakk|csomag|keverék|sziklakert\b/i.test(nyers) && !own(MAGYAR_NEMZ, g0) && !Object.values(MAGYAR_NEMZ).includes(g0))) return ures(lat, hu, katKod, bolt); }
  let gen = lat.split(/[\s']/)[0].replace(/[^A-Za-zÀ-ű-]/g, '');
  const t2 = (lat.split(' ')[1] || '').replace(/[^A-Za-z]/g, '');
  if (!own(NEMZ, own(ALIAS, gen) || gen) && !own(GYUMOLCS, gen) && own(NEMZ, t2)) { lat = `${t2} '${lat.replace(t2, '').replace(/\s+/g, ' ').trim()}'`; gen = t2; }
  if (own(GYUMOLCS, gen)) { const fajta = lat.slice(gen.length).trim(); hu = `${gen}${fajta ? ' ' + fajta : ''}${hu ? ` (${hu})` : ''}`; lat = own(GYUMOLCS, gen) + (fajta ? ` '${fajta.replace(/'/g, '')}'` : ''); gen = lat.split(' ')[0]; }
  else if (katKod === 'R' && gen !== 'Rosa') { const tor = /törzses/i.test(nyers); const nev = lat.replace(/\(.*?\)/g, '').replace(/\brózsa\b/gi, '').trim(); lat = `Rosa '${nev}'`; hu = /^(törzses )?rózsa$/i.test(hu) ? `${hu[0].toUpperCase() + hu.slice(1)} ‘${nev}’` : /rózsa/i.test(hu) ? hu[0].toUpperCase() + hu.slice(1) : (hu ? hu + ' – ' : '') + (tor ? `Törzses rózsa ‘${nev}’` : `Rózsa ‘${nev}’`); gen = 'Rosa'; }
  gen = own(ALIAS, gen) || gen;
  lat = latinRendez(lat.replace(/^\S+/, (w) => own(ALIAS, w.replace(/[^A-Za-z-]/g, '')) || w));
  const faj = lat.split(' ').slice(0, 2).join(' ').replace(/'.*$/, '').trim();
  const n = own(FAJ, faj) || own(NEMZ, gen);
  const fajta = (lat.match(/'([^']*)'/) || [])[1] || '';
  const szin = szinBol(`${fajta} ${hu.replace(/\brózsa\b/gi, '')}`) || null;
  const kat = n?.kat || own(KATKOD, katKod) || 'évelő';
  const magNum = n?.mag ? (() => { const m = n.mag.replace(',', '.').match(/([\d.]+)\s*(?:–\s*([\d.]+))?\s*(m|cm)/); if (!m) return null; const v = +(m[2] || m[1]); return m[3] === 'm' ? v * 100 : v; })() : null;
  const zona = kat === 'cserje, fa' || kat === 'futó, kúszó' ? 'fa' : magNum == null ? null : magNum <= 50 ? 'alacsony' : magNum <= 120 ? 'kozep' : 'magas';
  return {
    magyar: hu || n?.hu || gen, latin: lat, katkat: kat, viragzas: n?.vir || null, honapok: honapok(n?.vir), szin,
    magassag: n?.mag || null, zona, feny: n?.feny || null, viz: n?.viz || null, telallo: n?.tel || null, beporzo: !!n?.bep,
    haziallat: n?.allat || 'nincs adat', forras: [bolt], nemzetseg: gen,
    megjegyzes: n ? 'Az adatok a nemzetségre jellemző általános értékek – a fajta eltérhet.' : 'Ennél a növénynél az alapadatok még hiányoznak.',
  };
}

// statikus (kézzel válogatott) katalógus + a kertészetek nyers listái → egységes, összefésült katalógus
export function katalogusEpit(alap, nyersSorok, foglaltElotagok = {}) {
  const m = new Map(); const elotag = { ...foglaltElotagok };
  const foglalt = new Set(Object.values(elotag));
  for (const k of alap) { m.set(latinKulcs(k.latin), { ...k, forras: [...k.forras] }); const g = k.latin.split(' ')[0]; if (!elotag[g]) { elotag[g] = k.elotag; foglalt.add(k.elotag); } }
  const eloKell = (g) => {
    if (elotag[g]) return elotag[g];
    const G = g.toUpperCase().replace(/[^A-ZÁÉÍÓÖŐÚÜŰ]/g, '');
    const jel = [G.slice(0, 3)]; for (let i = 1; i < G.length; i++) for (let j = i + 1; j < G.length; j++) jel.push(G[0] + G[i] + G[j]);
    const e = jel.find((x) => x.length === 3 && !foglalt.has(x)) || G.slice(0, 3);
    elotag[g] = e; foglalt.add(e); return e;
  };
  for (const sor of [...nyersSorok].sort((a, b) => a.id.localeCompare(b.id))) {
    for (const [kod, nev] of sor.tetelek || []) {
      const t = tetelbol(nev, kod, sor.bolt); const kl = latinKulcs(t.latin);
      if (!kl) continue;
      if (m.has(kl)) { const v = m.get(kl); if (!v.forras.includes(sor.bolt)) v.forras.push(sor.bolt); continue; }
      m.set(kl, { ...t, id: 'kb-' + kl.replace(/[^a-z0-9]+/g, '-'), elotag: eloKell(t.nemzetseg) });
    }
  }
  return [...m.values()].sort((a, b) => (a.magyar || '').localeCompare(b.magyar || '', 'hu'));
}
