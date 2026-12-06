import { useEffect, useMemo, useState } from 'react';
import katalogus from './katalogus.json';
import { betuSzin } from './kert.js';

const HONAP = ['jan', 'feb', 'márc', 'ápr', 'máj', 'jún', 'júl', 'aug', 'szept', 'okt', 'nov', 'dec'];
const KATEGORIAK = ['évelő', 'díszfű', 'cserje, fa', 'futó, kúszó', 'fűszer, haszon'];
const BOLTOK = ['Erdős Kertészet', 'Tom-Kert', 'Növényfutár', 'Garden Centrum', 'Innoflora', 'Special Mix', 'Olivafa.com'];
const MERGEZO = (h) => /^(MÉRGEZŐ|‼|mérgező|enyhén|nagy|éretlen|a magja)/.test(h || '');
export { latinKulcs } from './katalogusBovit.js';
import { latinKulcs, SZINCSOPORTOK, szinCsoport } from './katalogusBovit.js';
export const KATALOGUS = katalogus;

export default function Katalogus({ novenyek, onValaszt, q, setQ, fej, katalogus: lista0 = katalogus }) {
  const [bolt, setBolt] = useState('');
  const [db, setDb] = useState(120);
  const [kat, setKat] = useState('');
  const [ho, setHo] = useState(0);
  const [feny, setFeny] = useState('');
  const [szin, setSzin] = useState('');
  const [zona, setZona] = useState('');
  const [bep, setBep] = useState(false);
  const [allatbarat, setAllatbarat] = useState(false);
  const kertben = useMemo(() => new Set(novenyek.map((p) => latinKulcs(p.latin))), [novenyek]);
  const lista = useMemo(() => {
    const s = q.trim().toLowerCase();
    return lista0.filter((p) =>
      (!s || p.magyar.toLowerCase().includes(s) || p.latin.toLowerCase().includes(s)) &&
      (!kat || p.katkat === kat) && (!bolt || p.forras.includes(bolt)) && (!ho || p.honapok.includes(ho)) &&
      (!feny || (p.feny || '').includes(feny)) && (!szin || szinCsoport(p.szin) === szin) && (!zona || p.zona === zona) && (!bep || p.beporzo) && (!allatbarat || !MERGEZO(p.haziallat)));
  }, [lista0, q, kat, ho, feny, szin, zona, bep, allatbarat, bolt]);
  useEffect(() => setDb(120), [q, kat, ho, feny, szin, zona, bep, allatbarat, bolt]);
  return (
    <div className="tar">
      {fej}
      <div className="tar-fej">
        <input type="search" placeholder="Keresés a katalógusban…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={kat} onChange={(e) => setKat(e.target.value)} aria-label="Kategória">
          <option value="">Minden kategória</option>{KATEGORIAK.map((k) => <option key={k} value={k}>{k[0].toUpperCase() + k.slice(1)}</option>)}
        </select>
        <select value={ho} onChange={(e) => setHo(+e.target.value)} aria-label="Virágzik">
          <option value={0}>Bármikor virágzik</option>{HONAP.map((h, i) => <option key={h} value={i + 1}>Virágzik: {h}</option>)}
        </select>
        <select value={bolt} onChange={(e) => setBolt(e.target.value)} aria-label="Kertészet">
          <option value="">Minden kertészet</option>{BOLTOK.map((b) => <option key={b}>{b}</option>)}
        </select>
        <select value={szin} onChange={(e) => setSzin(e.target.value)} aria-label="Virágszín">
          <option value="">Bármilyen szín</option>{SZINCSOPORTOK.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
        </select>
        <select value={zona} onChange={(e) => setZona(e.target.value)} aria-label="Magasság">
          <option value="">Bármilyen magasság</option><option value="alacsony">Alacsony (10–50 cm)</option><option value="kozep">Középmagas (50–120 cm)</option><option value="magas">Magas (120 cm fölött)</option><option value="fa">Fás szárú (cserje, fa, futó)</option>
        </select>
        <select value={feny} onChange={(e) => setFeny(e.target.value)} aria-label="Fény">
          <option value="">Bármilyen fény</option><option value="napos">Napos</option><option value="félárnyék">Félárnyék</option><option value="árnyék">Árnyék</option>
        </select>
      </div>
      <div className="tar-szuro">
        <label><input type="checkbox" checked={bep} onChange={(e) => setBep(e.target.checked)} /> 🐝 Beporzóbarát</label>
        <label><input type="checkbox" checked={allatbarat} onChange={(e) => setAllatbarat(e.target.checked)} /> 🐾 Elza, Luna és Pista mellé is</label>
      </div>
      <div className="tar-szam">{lista.length} növény a kertészetek kínálatából</div>
      <div className="tar-lista">
        {lista.slice(0, db).map((p) => (
          <button key={p.id} className="tar-elem" onClick={() => onValaszt({ ...p, katalogus: true })}>
            <span className="pont" style={{ background: p.szin || 'var(--low)', color: betuSzin(p.szin) }}>{p.elotag}</span>
            <span className="nevek"><b>{p.magyar}</b><i>{p.latin}</i><small>{p.forras.join(' · ')}</small></span>
            {kertben.has(latinKulcs(p.latin)) && <span className="hely kertben">✓ kertben</span>}
          </button>
        ))}
        {lista.length > db && <button className="masod-gomb tovabbiak" onClick={() => setDb(db + 240)}>Továbbiak ({lista.length - db})</button>}
      </div>
    </div>
  );
}
