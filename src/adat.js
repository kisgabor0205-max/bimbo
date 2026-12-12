import { createClient } from '@supabase/supabase-js';
import kezdoNovenyek from './novenyek.json';

// Nyilvános (publishable) kulcs: böngészőben használható, az adatokat a sorszintű
// jogosultságok (RLS) védik az adatbázisban.
const URL = 'https://yoptmdiinhxjueacefis.supabase.co';
const KULCS = 'sb_publishable__UyeZhj7mcBrQxashMdixA_qFikPyaR';

export const sb = createClient(URL, KULCS, { auth: { persistSession: true, autoRefreshToken: true } });

export async function profilom() {
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return null;
  const { data } = await sb.from('profilok').select('*').eq('id', user.id).maybeSingle();
  return data || { id: user.id, email: user.email, szerep: 'nezo' };
}

export async function elemekBetolt(tipus) {
  const { data, error } = await sb.from('elemek').select('id, adat, frissitve').eq('tipus', tipus).eq('torolve', false);
  if (error) throw error;
  return data.map((r) => ({ ...r.adat, id: r.id, frissitve: r.frissitve }));
}

// az írások sorrendben futnak (pl. ültetés, majd azonnali visszavonás)
let sor = Promise.resolve();
export const sorban = (fn) => { const p = sor.then(fn); sor = p.catch(() => {}); return p; };
// van-e már ilyen azonosító (a törölt sorokat is nézi)
export async function foglaltAzonositok(elotag) {
  const { data, error } = await sb.from('elemek').select('id').like('id', elotag + '-%');
  if (error) throw error;
  return new Set(data.map((r) => r.id));
}

export async function elemMent(tipus, elem) {
  const { id, frissitve, ...adat } = elem;
  const { error } = await sb.from('elemek').upsert({ id, tipus, adat, torolve: false });
  if (error) throw error;
}

export async function elemTorol(id) {
  const { error } = await sb.from('elemek').update({ torolve: true }).eq('id', id);
  if (error) throw error;
}

// Első indításkor: az Excelből készült növénylista feltöltése (csak admin/szerkesztő)
const tiszta = ({ id, regi_id, _frissit, ...adat }) => adat; // eslint-disable-line no-unused-vars
export async function kezdoAdatokFeltolt() {
  const sorok = kezdoNovenyek.map((p) => ({ id: p.id, tipus: 'noveny', adat: tiszta(p) }));
  for (let i = 0; i < sorok.length; i += 50) {
    const { error } = await sb.from('elemek').upsert(sorok.slice(i, i + 50));
    if (error) throw error;
  }
  return sorok.length;
}

// ---- 2. adatverzió: bővített növényadatok + egységes azonosítók (MAG-01, ECH-02 …) ----
export const ADATVERZIO = 2;
export async function adatverzio() {
  const { data } = await sb.from('elemek').select('adat').eq('id', 'beallitas-adatverzio').maybeSingle();
  return data?.adat?.v || 1;
}
export async function adatFrissites() {
  const regiek = Object.fromEntries((await elemekBetolt('noveny')).map((p) => [p.id, p]));
  const regiUj = Object.fromEntries(kezdoNovenyek.map((p) => [p.regi_id, p.id]));
  const sorok = kezdoNovenyek.map((n) => {
    const r = regiek[n.regi_id] || regiek[n.id];
    let adat = tiszta(n);
    if (r) { // a már meglévő (esetleg kézzel szerkesztett) adatot tartjuk, csak a bővített mezőket írjuk felül
      const { id, frissitve, ...ra } = r; // eslint-disable-line no-unused-vars
      adat = { ...ra, ...Object.fromEntries(n._frissit.map((k) => [k, n[k]])), rovid: n.rovid };
    }
    return { id: n.id, tipus: 'noveny', adat, torolve: false };
  });
  for (let i = 0; i < sorok.length; i += 50) { const { error } = await sb.from('elemek').upsert(sorok.slice(i, i + 50)); if (error) throw error; }
  // régi azonosítók törlése
  const regiIdk = Object.keys(regiek).filter((id) => regiUj[id] && regiUj[id] !== id);
  if (regiIdk.length) { const { error } = await sb.from('elemek').update({ torolve: true }).in('id', regiIdk); if (error) throw error; }
  // tövek hivatkozásainak átírása + a ceruzás A-terv két nagy körének hozzárendelése
  const tovek = await elemekBetolt('to');
  for (const t of tovek) if (t.noveny && regiUj[t.noveny]) await elemMent('to', { ...t, noveny: regiUj[t.noveny] });
  for (const [alap, nid] of [['an0', 'BUD-01'], ['an1', 'POT-01']]) {
    const van = tovek.find((t) => t.alap === alap);
    if (!van?.noveny) await elemMent('to', { ...(van || {}), id: 'to-' + alap, alap, agyas: 'A', noveny: nid });
  }
  const { error } = await sb.from('elemek').upsert({ id: 'beallitas-adatverzio', tipus: 'beallitas', adat: { v: ADATVERZIO, mikor: new Date().toISOString() } });
  if (error) throw error;
  return sorok.length;
}

// Egyszeri pótlás (2026-12-06): a két olajfa (olivafa.com) és a két vörös lombú fa (vérszilva) adatai
const FA_POTLAS = 'beallitas-fak-2026-12';
const FA_NOVENYEK = [
  { elotag: 'OLE', fak: ['olaj1', 'olaj2'], magyar: 'Olajfa', latin: 'Olea europaea', viragzas: 'máj–jún', honapok: [5, 6], szin: null, magassag: '2–5 m', zona: 'fa',
    feny: 'napos', viz: 'kevés', telallo: '−10…−12 °C (fiatalon téli takarás)', haziallat: 'nem mérgező (ASPCA)', beporzo: false,
    metszes: 'Tavasszal, a fagyok elmúltával ritkító metszés: a befelé növő, keresztező és elhalt ágakat vedd ki.',
    apolas: 'Tűző napra, jó vízelvezetésű helyre. Tartós fagyban a tövet takard, −10 °C alatt a koronára is tegyél fátyolfóliát.',
    megjegyzes: 'Sandra’s Olive Trees (olivafa.com, Káptalantóti) – a fajta pontosítandó.' },
  { elotag: 'PRU', fak: ['vf1', 'vf2'], magyar: 'Vérszilva', latin: 'Prunus cerasifera (bordó lombú)', viragzas: 'márc–ápr', honapok: [3, 4], szin: '#f0b7c6', magassag: '5–8 m', zona: 'fa',
    feny: 'napos', viz: 'kevés – közepes', telallo: '−25 °C', haziallat: '‼ MÉRGEZŐ (levél, mag, kéreg) – macska, kutya', beporzo: true,
    metszes: 'Virágzás után, nyár elején: a vízhajtásokat és a keresztező ágakat vágd ki.',
    apolas: 'Igénytelen, szárazságtűrő; a bordó lombszín napon a legszebb. A lehullott termést érdemes összeszedni a kutya miatt.',
    megjegyzes: 'Bordó lombú díszszilva; a fajta pontosítandó (pl. \'Nigra\' vagy \'Pissardii\').' },
];
export async function faPotlas(novenyek, tovekDb) {
  const { data } = await sb.from('elemek').select('id').eq('id', FA_POTLAS).maybeSingle();
  if (data) return null;
  const ujNov = [], ujTo = [];
  for (const f of FA_NOVENYEK) {
    const { elotag, fak, ...adat } = f;
    let p = novenyek.find((x) => (x.latin || '').startsWith(adat.latin.split(' ').slice(0, 2).join(' ')));
    if (!p) {
      const foglalt = await foglaltAzonositok(elotag);
      let n = 1; while (foglalt.has(`${elotag}-${String(n).padStart(2, '0')}`)) n++;
      const id = `${elotag}-${String(n).padStart(2, '0')}`;
      p = { id, kod: id, rovid: elotag, ...adat, kategoria: 'kert', agyas: null };
      await elemMent('noveny', p); ujNov.push(p);
    }
    for (const fa of fak) {
      const id = 'to-fa-' + fa; const o = tovekDb.find((t) => t.id === id);
      if (o?.noveny) continue;
      const elem = { ...(o || {}), id, alap: fa, fa: true, nev: o?.nev || adat.magyar, latin: o?.latin || adat.latin, noveny: p.id };
      await elemMent('to', elem); ujTo.push(elem);
    }
  }
  await sb.from('elemek').upsert({ id: FA_POTLAS, tipus: 'beallitas', adat: { mikor: new Date().toISOString() } });
  return { ujNov, ujTo };
}

// Második pótlás (2026-12-06): a két olajfa fajtája – A ágyás: Hojiblanca (nagy, vastag törzsű), előkert: Arbequina (tömör, többtörzsű)
const OLAJ_POTLAS = 'beallitas-olajfak-2026-12';
export async function olajfaPotlas(novenyek, tovekDb) {
  const { data } = await sb.from('elemek').select('id').eq('id', OLAJ_POTLAS).maybeSingle();
  if (data) return null;
  const regi = novenyek.find((p) => p.latin === 'Olea europaea');
  if (!regi) return null;
  const ujNov = [], ujTo = [];
  const hoji = { ...regi, magyar: 'Olajfa – Hojiblanca', latin: "Olea europaea 'Hojiblanca'", magassag: '3–5 m', megjegyzes: 'Az A ágyás nagy, vastag törzsű olajfája. Sandra’s Olive Trees (olivafa.com). A fajtát a fotó alapján azonosítottuk – ha a címkén más áll, javítsd.' };
  await elemMent('noveny', hoji); ujNov.push(hoji);
  const foglalt = await foglaltAzonositok('OLE');
  let n = 1; while (foglalt.has(`OLE-${String(n).padStart(2, '0')}`)) n++;
  const id = `OLE-${String(n).padStart(2, '0')}`;
  const arb = { ...regi, id, kod: id, magyar: 'Olajfa – Arbequina', latin: "Olea europaea 'Arbequina'", magassag: '2–3 m (tömör, lassan nő)', megjegyzes: 'Az előkert (B) többtörzsű, tömör koronájú olajfája. Sandra’s Olive Trees (olivafa.com). A fajtát a fotó alapján azonosítottuk – ha a címkén más áll, javítsd.' };
  await elemMent('noveny', arb); ujNov.push(arb);
  for (const [fa, p] of [['olaj1', hoji], ['olaj2', arb]]) {
    const tid = 'to-fa-' + fa; const o = tovekDb.find((t) => t.id === tid) || {};
    const elem = { ...o, id: tid, alap: fa, fa: true, nev: p.magyar, latin: p.latin, noveny: p.id };
    await elemMent('to', elem); ujTo.push(elem);
  }
  await sb.from('elemek').upsert({ id: OLAJ_POTLAS, tipus: 'beallitas', adat: { mikor: new Date().toISOString() } });
  return { ujNov, ujTo };
}

// ---------- Biztonsági mentés (a „fotok” tárolóba, mentesek/ mappa) ----------
const MAPPA = 'mentesek';
export async function teljesAdat() {
  const sorok = []; let tol = 0;
  for (;;) { // lapozva, mert sok sor lehet
    const { data, error } = await sb.from('elemek').select('id, tipus, adat, torolve, frissitve').order('id').range(tol, tol + 999);
    if (error) throw error; sorok.push(...data); if (data.length < 1000) break; tol += 1000;
  }
  return { app: 'Bimbó – Timi kertbirodalma', mikor: new Date().toISOString(), sorok };
}
export async function mentesek() {
  const { data, error } = await sb.storage.from('fotok').list(MAPPA, { limit: 200, sortBy: { column: 'name', order: 'desc' } });
  if (error) throw error;
  return (data || []).filter((f) => f.name.endsWith('.json'));
}
export async function mentesKeszit() {
  const adat = await teljesAdat();
  const nev = adat.mikor.replace(/[:.]/g, '-').slice(0, 19) + '.json';
  const { error } = await sb.storage.from('fotok').upload(`${MAPPA}/${nev}`, new Blob([JSON.stringify(adat)], { type: 'application/json' }), { contentType: 'application/json' });
  if (error) throw error;
  // csak az utolsó 12 mentés marad meg
  const lista = await mentesek();
  const regi = lista.slice(12).map((f) => `${MAPPA}/${f.name}`);
  if (regi.length) await sb.storage.from('fotok').remove(regi);
  return { nev, adat };
}
// hetente egyszer, ha szerkesztő nyitja meg az appot
export async function automataMentes() {
  const lista = await mentesek();
  const utolso = lista[0]?.created_at ? new Date(lista[0].created_at) : null;
  if (utolso && Date.now() - utolso.getTime() < 7 * 864e5) return null;
  return mentesKeszit();
}
export async function mentesBetolt(nev) {
  const { data, error } = await sb.storage.from('fotok').download(`${MAPPA}/${nev}`);
  if (error) throw error;
  return JSON.parse(await data.text());
}
// visszaállítás egy mentésből: a mentés sorai visszakerülnek, a később létrehozott sorok törölt jelölést kapnak
export async function visszaallit(mentes) {
  if (!Array.isArray(mentes?.sorok)) throw new Error('ez nem Bimbó-mentés');
  const most = await teljesAdat();
  const benne = new Set(mentes.sorok.map((r) => r.id));
  const sorok = [
    ...mentes.sorok.map(({ id, tipus, adat, torolve }) => ({ id, tipus, adat, torolve: !!torolve })),
    ...most.sorok.filter((r) => !benne.has(r.id) && !r.torolve).map(({ id, tipus, adat }) => ({ id, tipus, adat, torolve: true })),
  ];
  for (let i = 0; i < sorok.length; i += 200) {
    const { error } = await sb.from('elemek').upsert(sorok.slice(i, i + 200));
    if (error) throw error;
  }
  return sorok.length;
}
export function letolt(adat, nev) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(adat)], { type: 'application/json' }));
  a.download = nev; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// ---------- Meghívottak (csak admin) ----------
export async function meghivottak() {
  const { data, error } = await sb.from('meghivottak').select('*').order('email');
  if (error) throw error; return data;
}
export async function meghivottMent(m) {
  const { error } = await sb.from('meghivottak').upsert({ email: m.email.trim().toLowerCase(), szerep: m.szerep, nev: m.nev?.trim() || null });
  if (error) throw error;
}
export async function meghivottTorol(email) {
  const { error } = await sb.from('meghivottak').delete().eq('email', email);
  if (error) throw error;
}

// ---------- Kézikönyv (védett tárolóban, csak bejelentkezve) ----------
const KK = 'kezikonyv/Bimbo-kezikonyv.pdf';
export async function kezikonyvUrl() {
  const { data, error } = await sb.storage.from('fotok').createSignedUrl(KK, 3600);
  if (error) throw error; return data.signedUrl;
}
export async function kezikonyvFeltolt(fajl) {
  await sb.storage.from('fotok').remove([KK]);
  const { error } = await sb.storage.from('fotok').upload(KK, fajl, { contentType: 'application/pdf' });
  if (error) throw error;
}
