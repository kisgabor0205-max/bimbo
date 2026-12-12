import { useEffect, useMemo, useRef, useState } from 'react';
import Terkep from './Terkep.jsx';
import Tervezo, { Kerdes } from './Tervezo.jsx';
import Katalogus, { latinKulcs, KATALOGUS } from './Katalogus.jsx';
import { katalogusEpit, honapok as honapokBol, KATKOD, SZINCSOPORTOK, szinCsoport } from './katalogusBovit.js';
import { visszaTorles } from './Tervezo.jsx';
import Teendok from './Teendok.jsx';
import Ajanlo from './Ajanlo.jsx';
import Nyomtatas from './Nyomtatas.jsx';
import Belepes from './Belepes.jsx';
import { MentesBlokk, AdminBlokk, kezikonyvMegnyit } from './Beallitasok.jsx';
import Udvozlo from './Udvozlo.jsx';
import { sb, profilom, elemekBetolt, elemMent, foglaltAzonositok, faPotlas, olajfaPotlas, automataMentes, kezdoAdatokFeltolt, adatverzio, adatFrissites, ADATVERZIO } from './adat.js';
import { TEMAK, NEVEK } from './temak.js';
import { ALAP_AGYASOK, rovidKod, betuSzin } from './kert.js';

const HONAP = ['jan', 'feb', 'márc', 'ápr', 'máj', 'jún', 'júl', 'aug', 'szept', 'okt', 'nov', 'dec'];
const MERGEZO = (h) => /^(MÉRGEZŐ|‼|mérgező|enyhén)/.test(h || '');
const ZONA = { alacsony: 'alacsony (10–50 cm)', kozep: 'középmagas (50–120 cm)', magas: 'magas (120–250 cm)', fa: 'fás szárú' };
const mentett = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const ment = (k, v) => { try { localStorage.setItem(k, v); } catch { /* nincs tároló */ } };

// nemzetség → 3 betűs kód, csak ha a kertben egyértelmű (pl. Salvia: SAL és ROS is van → kihagyjuk)
function egyertelmuElotagok(novenyek) {
  const m = {};
  for (const p of novenyek) { if (!p.rovid || !p.latin) continue; const g = p.latin.split(' ')[0]; (m[g] ||= new Set()).add(p.rovid); }
  return Object.fromEntries(Object.entries(m).filter(([, s]) => s.size === 1).map(([g, s]) => [g, [...s][0]]));
}

function Logo({ meret = 34 }) {
  return (
    <svg width={meret} height={meret} viewBox="0 0 40 40" aria-hidden="true">
      <path d="M20 38 C19 30 20 24 20 20" stroke="var(--acc2)" strokeWidth="2.2" fill="none" />
      <path d="M20 30 C13 29 9 25 8 20 C14 20 18 24 20 30Z" fill="var(--low)" stroke="var(--ink)" strokeWidth=".9" />
      <path d="M20 22 C12 18 13 7 20 3 C27 7 28 18 20 22Z" fill="var(--mid)" stroke="var(--ink)" strokeWidth="1" />
      <path d="M20 22 C17 16 17 9 20 5" fill="none" stroke="var(--acc)" strokeWidth="1" />
      <path d="M11 6 l3 -4 l3 3 l3 -4 l3 4 l3 -3 l3 4" fill="none" stroke="#c9a54a" strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  );
}

function Mancs({ s = 16 }) {
  return (<svg width={s} height={s} viewBox="0 0 20 20" aria-hidden="true"><g fill="var(--acc)"><ellipse cx="10" cy="13" rx="5" ry="4" /><circle cx="4.5" cy="8" r="2" /><circle cx="8" cy="4.8" r="2" /><circle cx="12" cy="4.8" r="2" /><circle cx="15.5" cy="8" r="2" /></g></svg>);
}

function Szerkeszto({ p, onMent, onMegse, agyasLista }) {
  const MEZOK = ['magyar', 'latin', 'kod', 'agyas', 'viragzas', 'metszes', 'apolas', 'magassag', 'feny', 'viz', 'telallo', 'haziallat', 'megjegyzes'];
  const [v, setV] = useState({ ...Object.fromEntries(MEZOK.map((k) => [k, p[k] || ''])), beporzo: !!p.beporzo });
  const [folyik, setFolyik] = useState(false); const [hiba, setHiba] = useState(null);
  const m = (k) => (e) => setV({ ...v, [k]: e.target.value });
  const ment = async (e) => {
    e.preventDefault(); setFolyik(true); setHiba(null);
    try { await onMent({ ...p, ...v, agyas: v.agyas || null, kod: v.kod || null, honapok: v.viragzas === (p.viragzas || '') ? p.honapok || [] : honapokBol(v.viragzas) }); }
    catch (err) { setHiba(err.message); setFolyik(false); }
  };
  return (
    <form className="szerk" onSubmit={ment}>
      <label>Magyar név<input value={v.magyar} onChange={m('magyar')} /></label>
      <label>Latin név<input value={v.latin} onChange={m('latin')} /></label>
      <div className="ket"><label>Kód<input value={v.kod} onChange={m('kod')} /></label>
        <label>Ágyás<select value={v.agyas} onChange={m('agyas')}><option value="">nincs</option>{agyasLista.map((b) => <option key={b}>{b}</option>)}</select></label></div>
      <label>Virágzás (pl. jún-szept)<input value={v.viragzas} onChange={m('viragzas')} /></label>
      <div className="ket"><label>Magasság<input value={v.magassag} onChange={m('magassag')} /></label><label>Télállóság<input value={v.telallo} onChange={m('telallo')} /></label></div>
      <div className="ket"><label>Fény<input value={v.feny} onChange={m('feny')} /></label><label>Víz<input value={v.viz} onChange={m('viz')} /></label></div>
      <label className="pipa"><input type="checkbox" checked={v.beporzo} onChange={(e) => setV({ ...v, beporzo: e.target.checked })} /> Beporzóbarát</label>
      <label>Háziállatok (Elza, Luna, Pista)<input value={v.haziallat} onChange={m('haziallat')} /></label>
      <label>Metszés<textarea rows={3} value={v.metszes} onChange={m('metszes')} /></label>
      <label>Ápolás<textarea rows={3} value={v.apolas} onChange={m('apolas')} /></label>
      <label>Megjegyzés<textarea rows={2} value={v.megjegyzes} onChange={m('megjegyzes')} /></label>
      {hiba && <div className="uzenet hiba">{hiba}</div>}
      <div className="ket"><button type="button" className="masod-gomb" onClick={onMegse}>Mégse</button><button className="fo-gomb" disabled={folyik}>{folyik ? 'Mentés…' : 'Mentés'}</button></div>
    </form>
  );
}

function Kartya({ p, testverek, onClose, szerkeszthet, onMent, agyasLista, onFelvesz, kertbenVan, onAjanlo }) {
  const [szerk, setSzerk] = useState(false);
  const [felvetel, setFelvetel] = useState(false);
  useEffect(() => setSzerk(false), [p?.id]);
  if (!p) return null;
  if (szerk) return (
    <aside className="kartya" role="dialog" aria-label="Növény szerkesztése">
      <button className="bezar" onClick={onClose} aria-label="Bezárás">×</button>
      <div className="hu" style={{ marginBottom: 12 }}>Szerkesztés</div>
      <Szerkeszto p={p} agyasLista={agyasLista} onMent={async (uj) => { await onMent(uj); setSzerk(false); }} onMegse={() => setSzerk(false)} />
    </aside>
  );
  const helye = p.katalogus ? 'Katalógus' : p.agyas ? `${p.agyas} ágyás` : p.kategoria === 'balkon' ? 'Balkonládák, kaspók' : p.kategoria === 'szoba' ? 'Szobanövény' : 'Még nincs ágyáshoz rendelve';
  return (
    <aside className="kartya" role="dialog" aria-label={p.magyar || p.latin}>
      <button className="bezar" onClick={onClose} aria-label="Bezárás">×</button>
      <div className="kod-sor"><div className="kod">{rovidKod(p)}</div><span className="kod-teljes">{p.katalogus ? "a katalógusból" : p.kod || p.id}</span></div>
      <div className="hu">{p.magyar || p.latin}</div>
      {p.latin && <div className="la">{p.latin}</div>}
      {MERGEZO(p.haziallat) && <div className={'allat-figy' + (p.haziallat.startsWith('‼') ? ' eros' : '')}>🐾 {p.haziallat.replace(/^‼\s*/, '')}</div>}
      <div className="tenyek">
        {p.katalogus ? <div><span>Kategória</span><b>{p.katkat}</b></div> : <div><span>Hely</span><b>{helye}</b></div>}
        <div><span>Zóna</span><b>{ZONA[p.zona] || '–'}</b></div>
        {p.magassag && <div><span>Magasság</span><b>{p.magassag}</b></div>}
        {p.telallo && <div><span>Télállóság</span><b>{p.telallo}</b></div>}
        {p.feny && <div><span>Fény</span><b>{p.feny}</b></div>}
        {p.viz && <div><span>Víz</span><b>{p.viz}</b></div>}
      </div>
      {(p.beporzo || (p.haziallat && !MERGEZO(p.haziallat))) && (
        <div className="cimkek">
          {p.beporzo && <span className="cimke">🐝 Beporzóbarát</span>}
          {p.haziallat && !MERGEZO(p.haziallat) && <span className="cimke halvany">🐾 {p.haziallat}</span>}
        </div>
      )}
      <div className="virsav" aria-label="Virágzási idő">
        {HONAP.map((h, i) => <div key={h} className={p.honapok?.includes(i + 1) ? 'on' : ''} style={p.szin && p.honapok?.includes(i + 1) ? { background: p.szin } : null}><span>{h}</span></div>)}
      </div>
      {!p.honapok?.length && <div className="hianyzik">A virágzási idő még hiányzik – később az adatbázisból pótoljuk.</div>}
      {p.metszes && <div className="blokk"><b>Metszés</b><p>{p.metszes}</p></div>}
      {p.apolas && <div className="blokk"><b>Ápolás</b><p>{p.apolas}</p></div>}
      {p.megjegyzes && <div className="blokk megjegyzes"><b>Megjegyzés</b><p>{p.megjegyzes}</p></div>}
      {testverek?.length > 1 && (
        <div className="blokk"><b>Ugyanebből a nemzetségből</b>
          <ul>{testverek.filter((t) => t.id !== p.id).map((t) => <li key={t.id}>{t.kod || t.id} – {t.magyar || t.latin}</li>)}</ul></div>
      )}
      {/nepeta/i.test(p.latin || '') && <div className="cimke"><Mancs s={12} /> Elza és Luna kedvence</div>}
      <button className="masod-gomb szerk-gomb" onClick={() => onAjanlo(p)}>💡 Mi illik mellé?</button>
      {p.katalogus && <div className="blokk"><b>Kapható</b><p>{p.forras.join(', ')}</p></div>}
      {p.katalogus && (kertbenVan ? <div className="kertben-jel">✓ Ez a növény már a kertedben van</div>
        : szerkeszthet && <button className="fo-gomb szerk-gomb" disabled={felvetel} onClick={async () => { setFelvetel(true); try { await onFelvesz(p); } finally { setFelvetel(false); } }}>{felvetel ? 'Felvétel…' : '+ Felveszem a kertbe'}</button>)}
      {!p.katalogus && szerkeszthet && <button className="masod-gomb szerk-gomb" onClick={() => setSzerk(true)}>Szerkesztés</button>}
    </aside>
  );
}

function Novenytar({ novenyek, onNoveny, agyasLista, q, setQ, fej }) {
  const [hol, setHol] = useState('mind');
  const [ho, setHo] = useState(0);
  const [szin, setSzin] = useState('');
  const [zona, setZona] = useState('');
  const lista = useMemo(() => {
    const s = q.trim().toLowerCase();
    return novenyek.filter((p) =>
      (!s || (p.magyar || '').toLowerCase().includes(s) || (p.latin || '').toLowerCase().includes(s)) &&
      (hol === 'mind' || (hol.startsWith('agyas:') && p.agyas === hol.slice(6)) || (hol === 'nincs' && !p.agyas && p.kategoria === 'kert') || (hol === p.kategoria && hol !== 'kert')) &&
      (!ho || p.honapok?.includes(ho)) && (!szin || szinCsoport(p.szin) === szin) && (!zona || p.zona === zona));
  }, [novenyek, q, hol, ho, szin, zona]);
  return (
    <div className="tar">
      {fej}
      <div className="tar-fej">
        <input type="search" placeholder="Keresés magyar vagy latin névvel…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={hol} onChange={(e) => setHol(e.target.value)} aria-label="Hely">
          <option value="mind">Minden hely</option>{agyasLista.map((b) => <option key={b} value={'agyas:' + b}>{b} ágyás</option>)}<option value="nincs">Még nincs ágyáshoz rendelve</option>
          <option value="balkon">Balkonládák, kaspók</option><option value="szoba">Szobanövények</option>
        </select>
        <select value={ho} onChange={(e) => setHo(+e.target.value)} aria-label="Virágzik">
          <option value={0}>Bármikor virágzik</option>{HONAP.map((h, i) => <option key={h} value={i + 1}>Virágzik: {h}</option>)}
        </select>
        <select value={szin} onChange={(e) => setSzin(e.target.value)} aria-label="Virágszín">
          <option value="">Bármilyen szín</option>{SZINCSOPORTOK.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
        </select>
        <select value={zona} onChange={(e) => setZona(e.target.value)} aria-label="Magasság">
          <option value="">Bármilyen magasság</option><option value="alacsony">Alacsony (10–50 cm)</option><option value="kozep">Középmagas (50–120 cm)</option><option value="magas">Magas (120 cm fölött)</option><option value="fa">Fás szárú (cserje, fa, futó)</option>
        </select>
      </div>
      <div className="tar-szam">{lista.length} növény</div>
      <div className="tar-lista">
        {lista.map((p) => (
          <button key={p.id} className="tar-elem" onClick={() => onNoveny(p)}>
            <span className="pont" style={{ background: p.szin || (p.zona === 'magas' ? 'var(--high)' : p.zona === 'kozep' ? 'var(--mid)' : 'var(--low)'), color: betuSzin(p.szin) }}>{rovidKod(p)}</span>
            <span className="nevek"><b>{p.magyar || p.latin}</b><i>{p.magyar ? p.latin : ''}</i></span>
            <span className="hely">{p.agyas ? `${p.agyas} ágyás` : p.kategoria === 'kert' ? '' : p.kategoria}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function FaKartya({ fa, novenyek, szerkeszthet, onMent, onNoveny, onClose }) {
  const [v, setV] = useState({ nev: fa.faFelul?.nev || '', latin: fa.latin || '', noveny: fa.noveny || '', felvesz: false });
  const [folyik, setFolyik] = useState(false); const [hiba, setHiba] = useState(null);
  useEffect(() => setV({ nev: fa.faFelul?.nev || '', latin: fa.latin || '', noveny: fa.noveny || '', felvesz: false }), [fa.id]);
  const kapcsolt = novenyek.find((p) => p.id === (fa.noveny || ''));
  const ment = async (e) => {
    e.preventDefault(); setFolyik(true); setHiba(null);
    try { await onMent(fa, v); } catch (err) { setHiba(err.message); } finally { setFolyik(false); }
  };
  return (
    <aside className="kartya" role="dialog" aria-label="Fa">
      <button className="bezar" onClick={onClose} aria-label="Bezárás">×</button>
      <div className="kod-sor"><div className="kod">🌳</div><span className="kod-teljes">{fa.id.startsWith('h') ? 'hátsó kert' : 'fa'}</span></div>
      <div className="hu">{fa.faFelul?.nev || fa.nev}</div>
      {fa.latin && <div className="la">{fa.latin}</div>}
      <div className="tenyek"><div><span>Lombkorona</span><b>kb. {(fa.r * 2).toFixed(1).replace('.', ',')} m</b></div><div><span>Típus</span><b>{fa.tipus === 'orokzold' ? 'örökzöld' : 'lombhullató'}</b></div></div>
      {kapcsolt && <button className="tv-noveny" onClick={() => onNoveny(kapcsolt)}><b>{kapcsolt.magyar || kapcsolt.latin}</b><i>{kapcsolt.kod} – megnyitom a kártyáját</i></button>}
      {szerkeszthet && (
        <form className="szerk" onSubmit={ment} style={{ marginTop: 14 }}>
          <label>Milyen fa ez?<input value={v.nev} placeholder="pl. Diófa, Meggyfa, Nyírfa" onChange={(e) => setV({ ...v, nev: e.target.value })} /></label>
          <label>Latin név (ha tudod)<input value={v.latin} placeholder="pl. Juglans regia" onChange={(e) => setV({ ...v, latin: e.target.value })} /></label>
          <label>Kapcsolás a növénylistához<select value={v.noveny} onChange={(e) => setV({ ...v, noveny: e.target.value, felvesz: false })}>
            <option value="">nincs</option>
            {novenyek.filter((p) => p.kategoria === 'kert').sort((a, b) => (a.magyar || '').localeCompare(b.magyar || '', 'hu')).map((p) => <option key={p.id} value={p.id}>{p.magyar || p.latin} ({p.kod || p.id})</option>)}
          </select></label>
          {!v.noveny && <label className="pipa"><input type="checkbox" checked={v.felvesz} onChange={(e) => setV({ ...v, felvesz: e.target.checked })} /> Vegyük fel a Növénytárba is</label>}
          {hiba && <div className="uzenet hiba">{hiba}</div>}
          <button className="fo-gomb" disabled={folyik || !v.nev.trim()}>{folyik ? 'Mentés…' : 'Mentés'}</button>
        </form>
      )}
    </aside>
  );
}

function NovenytarOldal({ novenyek, onNoveny, agyasLista, katalogus }) {
  const [nezet, setNezet] = useState(() => mentett('tar-nezet', 'kert'));
  const [q, setQ] = useState('');
  const valt = (n) => { setNezet(n); ment('tar-nezet', n); };
  const fej = (
    <div className="tar-valto">
      <button className={nezet === 'kert' ? 'on' : ''} onClick={() => valt('kert')}>🌷 A kertem <small>{novenyek.length}</small></button>
      <button className={nezet === 'katalogus' ? 'on' : ''} onClick={() => valt('katalogus')}>📖 Katalógus <small>{katalogus.length}</small></button>
    </div>
  );
  return nezet === 'kert'
    ? <Novenytar novenyek={novenyek} onNoveny={onNoveny} agyasLista={agyasLista} q={q} setQ={setQ} fej={fej} />
    : <Katalogus novenyek={novenyek} onValaszt={onNoveny} q={q} setQ={setQ} fej={fej} katalogus={katalogus} />;
}

function Hamarosan({ cim, szoveg }) {
  return (<div className="hamarosan"><Logo meret={56} /><h2>{cim}</h2><p>{szoveg}</p><span className="hand">hamarosan…</span></div>);
}

export default function App() {
  const [tema, setTema] = useState(() => mentett('tema', 'rozsa'));
  const [lap, setLapNyers] = useState('terkep');
  const kilepesOr = useRef(null);
  const [kilepKerdes, setKilepKerdes] = useState(null);
  const setLap = (uj) => { if (lap === 'tervezo' && uj !== 'tervezo' && kilepesOr.current) setKilepKerdes(uj); else setLapNyers(uj); };
  const [honap, setHonap] = useState(7);
  const [reteg, setReteg] = useState('virag');
  const [agyas, setAgyas] = useState(null);
  const [kiv, setKiv] = useState(null);
  const [ajanloCel, setAjanloCel] = useState(null);
  const [faKiv, setFaKiv] = useState(null);
  const [nyomtatCel, setNyomtatCel] = useState(null);
  const [beall, setBeall] = useState(false);
  const [udv, setUdv] = useState(false);
  const [munkamenet, setMunkamenet] = useState(undefined);
  const [profil, setProfil] = useState(null);
  const [novenyek, setNovenyek] = useState([]);
  const [tovekDb, setTovekDb] = useState([]);
  const [agyasokDb, setAgyasokDb] = useState([]);
  const [teendoDb, setTeendoDb] = useState([]);
  const [kertelemekDb, setKertelemekDb] = useState([]);
  const [hatterek, setHatterek] = useState([]); // kézzel rajzolt tervek fotói (a Tervezőben a térkép alá): helyzet, méret
  const [hatterKepek, setHatterKepek] = useState({}); // a képek külön sorban (hatterkep-<id>), hogy igazításkor ne töltődjenek fel újra
  const [nyersKat, setNyersKat] = useState([]);
  const [importUzenet, setImportUzenet] = useState(null);
  const [tolt, setTolt] = useState(false);
  const [hiba, setHiba] = useState(null);
  const [verzio, setVerzio] = useState(ADATVERZIO);
  const [frissul, setFrissul] = useState(false);

  useEffect(() => {
    sb.auth.getSession().then(({ data }) => setMunkamenet(data.session));
    const { data: fig } = sb.auth.onAuthStateChange((_e, s) => setMunkamenet(s));
    return () => fig.subscription.unsubscribe();
  }, []);
  const betolt = async () => {
    setTolt(true); setHiba(null);
    try {
      const [pr, nv, tv, ag, ve, te, be, ke] = await Promise.all([profilom(), elemekBetolt('noveny'), elemekBetolt('to'), elemekBetolt('agyas'), adatverzio(), elemekBetolt('teendo'), elemekBetolt('beallitas'), elemekBetolt('terv')]);
      setKertelemekDb(ke);
      try { if (pr?.id && !localStorage.getItem('bimbo-udv-' + pr.id)) setUdv(true); } catch { /* */ }
      if (pr?.szerep === 'admin' || pr?.szerep === 'szerkeszto') automataMentes().catch(() => {}); // heti biztonsági mentés
      setNyersKat(be.filter((b) => b.id.startsWith('katalogus-nyers-')));
      setHatterek(be.filter((b) => b.id.startsWith('hatter-')));
      setHatterKepek(Object.fromEntries(be.filter((b) => b.id.startsWith('hatterkep-')).map((b) => ['hatter-' + b.id.slice('hatterkep-'.length), b.kep])));
      setTeendoDb(te);
      setVerzio(ve);
      setProfil(pr); setNovenyek(nv); setTovekDb(tv); setAgyasokDb(ag.sort((a, b) => a.betu.localeCompare(b.betu)));
      if (nv.length && !be.some((b) => b.id === 'beallitas-fak-2026-12') && (pr?.szerep === 'admin' || pr?.szerep === 'szerkeszto')) {
        faPotlas(nv, tv).then((r) => { if (!r) return; setNovenyek((l) => [...l, ...r.ujNov]); setTovekDb((l) => [...l.filter((t) => !r.ujTo.some((u) => u.id === t.id)), ...r.ujTo]); }).catch(() => {});
      }
      if (!be.some((b) => b.id === 'beallitas-olajfak-2026-12') && (pr?.szerep === 'admin' || pr?.szerep === 'szerkeszto')) {
        olajfaPotlas(nv, tv).then((r) => { if (!r) return; setNovenyek((l) => [...l.filter((p) => !r.ujNov.some((u) => u.id === p.id)), ...r.ujNov]); setTovekDb((l) => [...l.filter((t) => !r.ujTo.some((u) => u.id === t.id)), ...r.ujTo]); }).catch(() => {});
      }
    }
    catch (e) { setHiba(e.message); } finally { setTolt(false); }
  };
  useEffect(() => { visszaTorles(); if (munkamenet) betolt(); else { setProfil(null); setNovenyek([]); setTovekDb([]); setAgyasokDb([]); } }, [munkamenet?.user?.id]);
  const szerkeszthet = profil && (profil.szerep === 'admin' || profil.szerep === 'szerkeszto');
  // kertészeti terméklista átvétele (a böngészőből, #katalogus-import=… címmel) – csak szerkesztőnek
  useEffect(() => {
    if (!szerkeszthet) return;
    const atvesz = async () => {
      if (!location.hash.startsWith('#katalogus-import=')) return;
      const nyers = location.hash.slice('#katalogus-import='.length);
      history.replaceState(null, '', location.pathname);
      try {
        const d = JSON.parse(decodeURIComponent(nyers));
        if (typeof d.bolt !== 'string' || !d.bolt.trim() || d.bolt.length > 40 || !Array.isArray(d.tetelek)) throw new Error('hibás adat');
        const tetelek = d.tetelek.filter((t) => Array.isArray(t) && typeof t[0] === 'string' && Object.hasOwn(KATKOD, t[0]) && typeof t[1] === 'string' && t[1].trim() && t[1].length <= 200)
          .map((t) => [t[0], t[1].trim()]).slice(0, 6000);
        if (!tetelek.length) throw new Error('nincs érvényes tétel');
        if (!window.confirm(`Átveszem a(z) ${d.bolt} kínálatát (${tetelek.length} tétel) a katalógusba? Az ettől a kertészettől korábban átvett lista helyére kerül.`)) return;
        const id = 'katalogus-nyers-' + d.bolt.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-');
        const elem = { id, bolt: d.bolt.trim(), tetelek, mikor: new Date().toISOString() };
        await elemMent('beallitas', elem);
        setNyersKat((l) => [...l.filter((x) => x.id !== id), elem]);
        setImportUzenet(`${elem.bolt}: ${tetelek.length} tétel bekerült a katalógusba.`);
      } catch (e) { setImportUzenet('A katalógus-átvétel nem sikerült: ' + e.message); }
    };
    atvesz();
    window.addEventListener('hashchange', atvesz);
    return () => window.removeEventListener('hashchange', atvesz);
  }, [szerkeszthet]);
  const novenyMent = async (uj) => {
    await elemMent('noveny', uj);
    setNovenyek((l) => l.map((x) => (x.id === uj.id ? uj : x)));
    setKiv(uj);
  };
  const felvesz = async (k, nyit = true) => {
    let foglalt = new Set(novenyek.map((p) => p.id));
    try { foglalt = new Set([...foglalt, ...(await foglaltAzonositok(k.elotag))]); } catch { /* offline: a betöltött lista alapján */ }
    let szam = 1; while (foglalt.has(`${k.elotag}-${String(szam).padStart(2, '0')}`)) szam++;
    const id = `${k.elotag}-${String(szam).padStart(2, '0')}`;
    const uj = { id, kod: id, rovid: k.elotag, magyar: k.magyar, latin: k.latin, viragzas: k.viragzas, honapok: k.honapok, szin: k.szin, magassag: k.magassag,
      zona: k.zona, feny: k.feny, viz: k.viz, telallo: k.telallo, beporzo: k.beporzo, haziallat: k.haziallat, megjegyzes: k.megjegyzes,
      kategoria: 'kert', agyas: null, katalogusId: k.id, forras: k.forras, metszes: null, apolas: null };
    await elemMent('noveny', uj);
    setNovenyek((l) => [...l, uj]);
    if (nyit) setKiv(uj);
    return uj;
  };
  const faMent = async (fa, v) => {
    let noveny = v.noveny || null;
    if (!noveny && v.felvesz) {
      const gen = (v.latin.trim().split(/\s+/)[0] || '').replace(/[^A-Za-z]/g, '');
      const vanGen = gen && novenyek.find((p) => (p.latin || '').startsWith(gen + ' '));
      const foglalt = new Set(novenyek.map((p) => p.rovid));
      let pre = vanGen?.rovid || (gen.length >= 3 ? gen.slice(0, 3).toUpperCase() : 'FAK');
      if (!vanGen && foglalt.has(pre) && pre !== 'FAK') pre = (gen[0] + gen.slice(-2)).toUpperCase();
      const szam = Math.max(0, ...novenyek.filter((p) => p.rovid === pre).map((p) => +(p.id.split('-')[1] || 0))) + 1;
      const id = `${pre}-${String(szam).padStart(2, '0')}`;
      const uj = { id, kod: id, rovid: pre, magyar: v.nev.trim(), latin: v.latin.trim() || null, zona: 'fa', kategoria: 'kert', agyas: null, honapok: [], szin: null,
        megjegyzes: 'A hátsó kert fája – a térképről felvéve.', viragzas: null, metszes: null, apolas: null };
      await elemMent('noveny', uj); setNovenyek((l) => [...l, uj]); noveny = id;
    }
    const elem = { ...(fa.faFelul || {}), id: 'to-fa-' + fa.id, alap: fa.id, fa: true, nev: v.nev.trim(), latin: v.latin.trim() || null, noveny };
    await elemMent('to', elem);
    setTovekDb((l) => [...l.filter((x) => x.id !== elem.id), elem]);
    setFaKiv({ ...fa, nev: elem.nev, latin: elem.latin, noveny, faFelul: elem });
  };
  const frissit = async () => {
    setFrissul(true); setHiba(null);
    try { await adatFrissites(); await betolt(); } catch (e) { setHiba(e.message); } finally { setFrissul(false); }
  };
  const feltolt = async () => { setTolt(true); try { await kezdoAdatokFeltolt(); await betolt(); } catch (e) { setHiba(e.message); setTolt(false); } };

  useEffect(() => {
    const v = TEMAK[tema].v; for (const k in v) document.documentElement.style.setProperty(k, v[k]);
    ment('tema', tema);
  }, [tema]);

  const nev = NEVEK[0]; // egyetlen név: Bimbó – Timi kertbirodalma
  const katalogus = useMemo(() => katalogusEpit(KATALOGUS, nyersKat, egyertelmuElotagok(novenyek)), [nyersKat, novenyek]);
  if (munkamenet === undefined) return <div className="betolt"><Logo meret={56} /></div>;
  if (!munkamenet) return <Belepes nev={nev} logo={<Logo meret={64} />} />;
  const agyasLista = [...ALAP_AGYASOK, ...agyasokDb.filter((b) => !b.felulir).map((b) => b.betu)];
  const terkepProps = { kertelemekDb, novenyek, honap, setHonap, reteg, setReteg, kivalasztott: kiv, agyas, setAgyas, onFa: (t) => { setKiv(null); setFaKiv(t); } };
  const testverek = kiv ? novenyek.filter((p) => rovidKod(p) === rovidKod(kiv)) : null;
  const MENU = [['terkep', 'Kerttérkép'], ['tar', 'Növénytár'], ['tervezo', 'Tervező'], ['teendok', 'Teendők'], ['naplo', 'Kertnapló']];

  return (
    <div className="app">
      <nav className="oldal">
        <div className="brand"><Logo /><div><div className="appnev">{nev.cim}</div>{nev.al && <div className="appal">{nev.al}</div>}</div></div>
        <div className="menu">{MENU.map(([k, n]) => <button key={k} className={lap === k ? 'akt' : ''} onClick={() => setLap(k)}>{n}</button>)}</div>
        <div className="pista"><Mancs /><div><b>Pista üzeni:</b><br />{tolt ? 'Hozom a növényeket…' : `Szia${profil?.nev ? ', ' + profil.nev : ''}! ${novenyek.length} növény vár rád.`}</div></div>
        <button className="beall-gomb" onClick={() => setBeall((b) => !b)}>Beállítások</button>
        {beall && (
          <div className="beall">
            <div className="beall-cim">Téma</div>
            {Object.entries(TEMAK).map(([k, t]) => <label key={k}><input type="radio" name="tema" checked={tema === k} onChange={() => setTema(k)} /> {t.nev}</label>)}
            <button className="masod-gomb" onClick={kezikonyvMegnyit}>📖 Kézikönyv</button>
            {szerkeszthet && <MentesBlokk admin={profil?.szerep === 'admin'} />}
            {profil?.szerep === 'admin' && <AdminBlokk />}
            <div className="beall-cim">Fiók</div>
            <div className="small">{profil?.nev || profil?.email} · {({ admin: 'admin', szerkeszto: 'szerkesztő', nezo: 'néző' })[profil?.szerep] || ''}</div>
            <button className="masod-gomb" onClick={() => sb.auth.signOut()}>Kijelentkezés</button>
          </div>
        )}
      </nav>
      {udv && <Udvozlo nev={profil?.nev} logo={<Logo meret={60} />} db={novenyek.length} onClose={() => { setUdv(false); try { localStorage.setItem('bimbo-udv-' + profil.id, '1'); } catch { /* */ } }} />}
      <main className="tartalom">
        {profil?.szerep === 'admin' && novenyek.length > 0 && verzio < ADATVERZIO && (
          <div className="uzenet ok sav">Elkészültek a bővített növényadatok és az egységes kódok (pl. ECH-01).
            <button className="fo-gomb" disabled={frissul} onClick={frissit}>{frissul ? 'Betöltés…' : 'Betöltés'}</button></div>
        )}
        {importUzenet && <div className="uzenet ok sav">{importUzenet} <button className="masod-gomb" onClick={() => setImportUzenet(null)}>OK</button></div>}
        {hiba && <div className="uzenet hiba sav">Hiba: {hiba} <button className="masod-gomb" onClick={betolt}>Újra</button></div>}
        {!tolt && !hiba && novenyek.length === 0 && (
          <div className="ures">
            <h2>Még üres a kert adatbázisa</h2>
            {szerkeszthet ? (<><p>Betöltöm a meglévő növénylistát (Excel, 109 növény)?</p><button className="fo-gomb" onClick={feltolt}>Növénylista betöltése</button></>)
              : <p>Hamarosan feltöltjük a növényeket.</p>}
          </div>
        )}
        {lap === 'terkep' && <Terkep {...terkepProps} tovekDb={tovekDb} agyasokDb={agyasokDb} onNoveny={(p) => p && setKiv(p)} onAjanlo={(id, nev) => setAjanloCel({ tipus: 'agyas', id, nev })} onNyomtat={(id, nev) => setNyomtatCel({ id, nev })} />}
        {lap === 'tar' && <NovenytarOldal novenyek={novenyek} onNoveny={setKiv} agyasLista={agyasLista} katalogus={katalogus} />}
        {lap === 'tervezo' && (szerkeszthet
          ? <Tervezo novenyek={novenyek} setNovenyek={setNovenyek} tovekDb={tovekDb} setTovekDb={setTovekDb} agyasokDb={agyasokDb} setAgyasokDb={setAgyasokDb} kertelemekDb={kertelemekDb} setKertelemekDb={setKertelemekDb} katalogus={katalogus} onFelvesz={(k) => felvesz(k, false)} hatterek={hatterek} setHatterek={setHatterek} hatterKepek={hatterKepek} setHatterKepek={setHatterKepek}
              terkepProps={terkepProps} onNoveny={(p) => p && setKiv(p)} kilepesOr={kilepesOr} />
          : <Hamarosan cim="Tervező" szoveg="A tervezéshez szerkesztői jog kell – szólj Gábornak." />)}
        {lap === 'teendok' && <Teendok novenyek={novenyek} teendoDb={teendoDb} setTeendoDb={setTeendoDb} szerkeszthet={szerkeszthet} onNoveny={(p) => p && setKiv(p)} />}
        {lap === 'naplo' && <Hamarosan cim="Kertnapló" szoveg="Fotók dátummal, előtte–utána, madárnapló." />}
      </main>
      {kilepKerdes && <Kerdes cim="Nem mentett változás" szoveg="A Tervezőben van mentetlen munkád. Mented, mielőtt kilépsz?"
        onMent={() => { kilepesOr.current?.ment(); kilepesOr.current = null; setLapNyers(kilepKerdes); setKilepKerdes(null); }}
        onElvet={() => { kilepesOr.current?.elvet(); kilepesOr.current = null; setLapNyers(kilepKerdes); setKilepKerdes(null); }}
        onMegse={() => setKilepKerdes(null)} />}
      {nyomtatCel && <Nyomtatas agyas={nyomtatCel.id} agyasNev={nyomtatCel.nev} terkepProps={{ ...terkepProps, onFa: undefined }} tovekDb={tovekDb} agyasokDb={agyasokDb}
        novenyek={novenyek} appNev={`${nev.cim} – ${nev.al}`} onClose={() => setNyomtatCel(null)} />}
      {faKiv && !kiv && <FaKartya fa={faKiv} novenyek={novenyek} szerkeszthet={szerkeszthet} onMent={faMent} onNoveny={(p) => { setFaKiv(null); setKiv(p); }} onClose={() => setFaKiv(null)} />}
      {ajanloCel && <Ajanlo katalogus={katalogus} cel={ajanloCel} novenyek={novenyek} tovekDb={tovekDb} onNoveny={setKiv} onClose={() => setAjanloCel(null)} />}
      <Kartya p={kiv} testverek={testverek} onClose={() => setKiv(null)} szerkeszthet={szerkeszthet} onMent={novenyMent} agyasLista={agyasLista}
        onFelvesz={felvesz} onAjanlo={(p) => { setAjanloCel({ tipus: 'noveny', p }); setKiv(null); }} kertbenVan={kiv?.katalogus && novenyek.some((p) => latinKulcs(p.latin) === latinKulcs(kiv.latin))} />
    </div>
  );
}
