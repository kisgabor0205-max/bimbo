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
