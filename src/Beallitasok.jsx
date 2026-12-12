import { useEffect, useState } from 'react';
import { mentesek, mentesKeszit, mentesBetolt, visszaallit, teljesAdat, letolt, meghivottak, meghivottMent, meghivottTorol, kezikonyvUrl, kezikonyvFeltolt } from './adat.js';

const datum = (s) => (s ? new Date(s).toLocaleString('hu-HU', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '–');
const SZEREP = { admin: 'admin', szerkeszto: 'szerkesztő', nezo: 'néző' };

// a kézikönyv megnyitása: az ablakot azonnal nyitjuk (iPhone-on különben letiltja), a védett címet utána töltjük be
export async function kezikonyvMegnyit() {
  const w = window.open('', '_blank');
  try { const url = await kezikonyvUrl(); if (w) w.location.href = url; else location.href = url; }
  catch { if (w) w.close(); window.alert('A kézikönyv még nincs feltöltve. Gábor a Beállításokban tudja feltölteni.'); }
}

export function MentesBlokk({ admin }) {
  const [lista, setLista] = useState(null);
  const [allapot, setAllapot] = useState('');
  const frissit = () => mentesek().then(setLista).catch(() => setLista([]));
  useEffect(() => { frissit(); }, []);
  const most = async () => { setAllapot('Mentés…'); try { await mentesKeszit(); setAllapot('Kész ✓'); frissit(); } catch (e) { setAllapot('Nem sikerült: ' + e.message); } };
  const le = async () => { setAllapot('Összegyűjtöm…'); try { const a = await teljesAdat(); letolt(a, `bimbo-mentes-${a.mikor.slice(0, 10)}.json`); setAllapot('Letöltve ✓'); } catch (e) { setAllapot('Nem sikerült: ' + e.message); } };
  const vissza = async (src, nev) => {
    if (!window.confirm(`Visszaállítod a kertet erre az állapotra: ${nev}?\nAz azóta történt változások eltűnnek (előtte automatikusan mentek egyet a mostaniról).`)) return;
    setAllapot('Visszaállítás…');
    try { await mentesKeszit(); const m = src === 'fajl' ? nev.adat : await mentesBetolt(nev); const db = await visszaallit(m); setAllapot(`Kész: ${db} elem visszaállítva. Frissítem az oldalt…`); setTimeout(() => location.reload(), 1200); }
    catch (e) { setAllapot('Nem sikerült: ' + e.message); }
  };
  const fajlbol = async (f) => { if (!f) return; try { const adat = JSON.parse(await f.text()); vissza('fajl', { adat, toString: () => f.name }); } catch { setAllapot('Ez nem Bimbó-mentés.'); } };
  return (
    <>
      <div className="beall-cim">Biztonsági mentés</div>
      <div className="small">Az app hetente magától ment. Utolsó: {lista === null ? '…' : datum(lista[0]?.created_at)}</div>
      <div className="beall-sor">
        <button className="masod-gomb" onClick={most}>Mentés most</button>
        <button className="masod-gomb" onClick={le}>Letöltés</button>
      </div>
      {admin && lista?.length > 0 && (
        <details><summary className="small">Visszaállítás ({lista.length} mentés)</summary>
          {lista.slice(0, 8).map((f) => <div key={f.name} className="beall-sor kicsi"><span>{datum(f.created_at)}</span><button className="masod-gomb" onClick={() => vissza('tar', f.name)}>Vissza</button></div>)}
          <label className="small beall-fajl">Letöltött mentés visszaállítása<input type="file" accept="application/json,.json" hidden onChange={(e) => fajlbol(e.target.files?.[0])} /></label>
        </details>)}
      {allapot && <div className="small">{allapot}</div>}
    </>
  );
}

export function AdminBlokk() {
  const [lista, setLista] = useState([]);
  const [uj, setUj] = useState({ email: '', nev: '', szerep: 'szerkeszto' });
  const [allapot, setAllapot] = useState('');
  const frissit = () => meghivottak().then(setLista).catch((e) => setAllapot(e.message));
  useEffect(() => { frissit(); }, []);
  const ment = async (m) => { try { await meghivottMent(m); setUj({ email: '', nev: '', szerep: 'szerkeszto' }); frissit(); setAllapot('Mentve ✓'); } catch (e) { setAllapot(e.message); } };
  const kk = async (f) => { if (!f) return; setAllapot('Feltöltés…'); try { await kezikonyvFeltolt(f); setAllapot('A kézikönyv feltöltve ✓'); } catch (e) { setAllapot(e.message); } };
  return (
    <details>
      <summary className="beall-cim">Meghívottak és kézikönyv (admin)</summary>
      <div className="small">Aki ezzel az e-mail-címmel regisztrál, ezt a szerepet kapja. Értesítést az app nem küld.</div>
      {lista.map((m) => (
        <div key={m.email} className="beall-sor kicsi">
          <span title={m.email}>{m.nev || m.email}</span>
          <select value={m.szerep} onChange={(e) => ment({ ...m, szerep: e.target.value })}>{Object.entries(SZEREP).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
          <button className="masod-gomb" onClick={() => window.confirm(`Törlöd a meghívót: ${m.email}?`) && meghivottTorol(m.email).then(frissit)}>×</button>
        </div>))}
      <form className="beall-uj" onSubmit={(e) => { e.preventDefault(); if (uj.email.includes('@')) ment(uj); }}>
        <input type="email" placeholder="e-mail-cím" value={uj.email} onChange={(e) => setUj({ ...uj, email: e.target.value })} />
        <input placeholder="név" value={uj.nev} onChange={(e) => setUj({ ...uj, nev: e.target.value })} />
        <select value={uj.szerep} onChange={(e) => setUj({ ...uj, szerep: e.target.value })}>{Object.entries(SZEREP).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
        <button className="masod-gomb">+ Meghívó</button>
      </form>
      <label className="masod-gomb beall-fajl">📖 Kézikönyv feltöltése (PDF)<input type="file" accept="application/pdf" hidden onChange={(e) => kk(e.target.files?.[0])} /></label>
      {allapot && <div className="small">{allapot}</div>}
    </details>
  );
}
