import { useEffect, useMemo, useState } from 'react';
import Terkep from './Terkep.jsx';
import adatok from './novenyek.json';
import { TEMAK, NEVEK } from './temak.js';
import { alapKod } from './kert.js';

const HONAP = ['jan', 'feb', 'márc', 'ápr', 'máj', 'jún', 'júl', 'aug', 'szept', 'okt', 'nov', 'dec'];
const ZONA = { alacsony: 'alacsony (10–50 cm)', kozep: 'középmagas (50–120 cm)', magas: 'magas (120–250 cm)', fa: 'fás szárú' };
const mentett = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const ment = (k, v) => { try { localStorage.setItem(k, v); } catch { /* nincs tároló */ } };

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

function Kartya({ p, testverek, onClose }) {
  if (!p) return null;
  const helye = p.agyas ? `${p.agyas} ágyás` : p.kategoria === 'balkon' ? 'Balkonládák, kaspók' : p.kategoria === 'szoba' ? 'Szobanövény' : 'Még nincs ágyáshoz rendelve';
  return (
    <aside className="kartya" role="dialog" aria-label={p.magyar || p.latin}>
      <button className="bezar" onClick={onClose} aria-label="Bezárás">×</button>
      {p.kod && <div className="kod">{alapKod(p.kod)}</div>}
      <div className="hu">{p.magyar || p.latin}</div>
      {p.latin && <div className="la">{p.latin}</div>}
      <div className="tenyek">
        <div><span>Hely</span><b>{helye}</b></div>
        <div><span>Zóna</span><b>{ZONA[p.zona] || '–'}</b></div>
      </div>
      <div className="virsav" aria-label="Virágzási idő">
        {HONAP.map((h, i) => <div key={h} className={p.honapok?.includes(i + 1) ? 'on' : ''} style={p.szin && p.honapok?.includes(i + 1) ? { background: p.szin } : null}><span>{h}</span></div>)}
      </div>
      {!p.honapok?.length && <div className="hianyzik">A virágzási idő még hiányzik – később az adatbázisból pótoljuk.</div>}
      {p.metszes && <div className="blokk"><b>Metszés</b><p>{p.metszes}</p></div>}
      {p.apolas && <div className="blokk"><b>Ápolás</b><p>{p.apolas}</p></div>}
      {testverek?.length > 1 && (
        <div className="blokk"><b>Ugyanezzel a kóddal</b>
          <ul>{testverek.map((t) => <li key={t.id}>{t.kod} – {t.magyar || t.latin}</li>)}</ul></div>
      )}
      {/nepeta/i.test(p.latin || '') && <div className="cimke"><Mancs s={12} /> Elza és Luna kedvence</div>}
    </aside>
  );
}

function Novenytar({ novenyek, onNoveny }) {
  const [q, setQ] = useState('');
  const [hol, setHol] = useState('mind');
  const [ho, setHo] = useState(0);
  const lista = useMemo(() => {
    const s = q.trim().toLowerCase();
    return novenyek.filter((p) =>
      (!s || (p.magyar || '').toLowerCase().includes(s) || (p.latin || '').toLowerCase().includes(s)) &&
      (hol === 'mind' || (hol === 'C' && p.agyas === 'C') || (hol === 'nincs' && !p.agyas && p.kategoria === 'kert') || (hol === p.kategoria && hol !== 'kert')) &&
      (!ho || p.honapok?.includes(ho)));
  }, [novenyek, q, hol, ho]);
  return (
    <div className="tar">
      <div className="tar-fej">
        <input type="search" placeholder="Keresés magyar vagy latin névvel…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={hol} onChange={(e) => setHol(e.target.value)} aria-label="Hely">
          <option value="mind">Minden hely</option><option value="C">C ágyás</option><option value="nincs">Még nincs ágyáshoz rendelve</option>
          <option value="balkon">Balkonládák, kaspók</option><option value="szoba">Szobanövények</option>
        </select>
        <select value={ho} onChange={(e) => setHo(+e.target.value)} aria-label="Virágzik">
          <option value={0}>Bármikor virágzik</option>{HONAP.map((h, i) => <option key={h} value={i + 1}>Virágzik: {h}</option>)}
        </select>
      </div>
      <div className="tar-szam">{lista.length} növény</div>
      <div className="tar-lista">
        {lista.map((p) => (
          <button key={p.id} className="tar-elem" onClick={() => onNoveny(p)}>
            <span className="pont" style={{ background: p.szin || (p.zona === 'magas' ? 'var(--high)' : p.zona === 'kozep' ? 'var(--mid)' : 'var(--low)') }}>{p.kod ? alapKod(p.kod) : ''}</span>
            <span className="nevek"><b>{p.magyar || p.latin}</b><i>{p.magyar ? p.latin : ''}</i></span>
            <span className="hely">{p.agyas ? p.agyas : p.kategoria === 'kert' ? '–' : p.kategoria}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Hamarosan({ cim, szoveg }) {
  return (<div className="hamarosan"><Logo meret={56} /><h2>{cim}</h2><p>{szoveg}</p><span className="hand">hamarosan…</span></div>);
}

export default function App() {
  const [tema, setTema] = useState(() => mentett('tema', 'rozsa'));
  const [nevIdx, setNevIdx] = useState(() => +mentett('nev', 0));
  const [lap, setLap] = useState('terkep');
  const [honap, setHonap] = useState(7);
  const [reteg, setReteg] = useState('virag');
  const [agyas, setAgyas] = useState(null);
  const [kiv, setKiv] = useState(null);
  const [beall, setBeall] = useState(false);
  const novenyek = adatok;

  useEffect(() => {
    const v = TEMAK[tema].v; for (const k in v) document.documentElement.style.setProperty(k, v[k]);
    ment('tema', tema);
  }, [tema]);
  useEffect(() => ment('nev', nevIdx), [nevIdx]);

  const nev = NEVEK[nevIdx];
  const testverek = kiv?.kod ? novenyek.filter((p) => p.munkalap === kiv.munkalap && alapKod(p.kod) === alapKod(kiv.kod)) : null;
  const MENU = [['terkep', 'Kerttérkép'], ['tar', 'Növénytár'], ['tervezo', 'Tervező'], ['teendok', 'Teendők'], ['naplo', 'Kertnapló']];

  return (
    <div className="app">
      <nav className="oldal">
        <div className="brand"><Logo /><div><div className="appnev">{nev.cim}</div>{nev.al && <div className="appal">{nev.al}</div>}</div></div>
        <div className="menu">{MENU.map(([k, n]) => <button key={k} className={lap === k ? 'akt' : ''} onClick={() => setLap(k)}>{n}</button>)}</div>
        <div className="pista"><Mancs /><div><b>Pista üzeni:</b><br />Ez még az előnézet – nézz körül nyugodtan!</div></div>
        <button className="beall-gomb" onClick={() => setBeall((b) => !b)}>Beállítások</button>
        {beall && (
          <div className="beall">
            <div className="beall-cim">Téma</div>
            {Object.entries(TEMAK).map(([k, t]) => <label key={k}><input type="radio" name="tema" checked={tema === k} onChange={() => setTema(k)} /> {t.nev}</label>)}
            <div className="beall-cim">Név</div>
            {NEVEK.map((n, i) => <label key={i}><input type="radio" name="nev" checked={nevIdx === i} onChange={() => setNevIdx(i)} /> {n.cim}{n.al ? ` – ${n.al}` : ''}</label>)}
          </div>
        )}
      </nav>
      <main className="tartalom">
        {lap === 'terkep' && <Terkep novenyek={novenyek} honap={honap} setHonap={setHonap} reteg={reteg} setReteg={setReteg} kivalasztott={kiv} onNoveny={(p) => p && setKiv(p)} agyas={agyas} setAgyas={setAgyas} />}
        {lap === 'tar' && <Novenytar novenyek={novenyek} onNoveny={setKiv} />}
        {lap === 'tervezo' && <Hamarosan cim="Tervező" szoveg="Ágyás rajzolása ujjal vagy Pencillel, növények behúzása, A és B változat." />}
        {lap === 'teendok' && <Hamarosan cim="Teendők" szoveg="Metszés, tápanyag, téli védelem – a növényadatokból automatikusan." />}
        {lap === 'naplo' && <Hamarosan cim="Kertnapló" szoveg="Fotók dátummal, előtte–utána, madárnapló." />}
      </main>
      <Kartya p={kiv} testverek={testverek} onClose={() => setKiv(null)} />
    </div>
  );
}
