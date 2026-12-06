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
export async function kezdoAdatokFeltolt() {
  const sorok = kezdoNovenyek.map(({ id, ...adat }) => ({ id, tipus: 'noveny', adat }));
  for (let i = 0; i < sorok.length; i += 50) {
    const { error } = await sb.from('elemek').upsert(sorok.slice(i, i + 50));
    if (error) throw error;
  }
  return sorok.length;
}
