import { useMemo, useState } from 'react';
import katalogus from './katalogus.json';
import { betuSzin } from './kert.js';

const HONAP = ['jan', 'feb', 'márc', 'ápr', 'máj', 'jún', 'júl', 'aug', 'szept', 'okt', 'nov', 'dec'];
const KATEGORIAK = ['évelő', 'díszfű', 'cserje, fa', 'fűszer, haszon'];
const MERGEZO = (h) => /^(MÉRGEZŐ|‼|mérgező|enyhén|nagy|éretlen|a magja)/.test(h || '');
export const latinKulcs = (l) => (l || '').toLowerCase().replace(/[‘’'"×x()]/g, '').replace(/\s+/g, ' ').trim();
export const KATALOGUS = katalogus;

export default function Katalogus({ novenyek, onValaszt }) {
  const [q, setQ] = useState('');
  const [kat, setKat] = useState('');
  const [ho, setHo] = useState(0);
  const [feny, setFeny] = useState('');
  const [bep, setBep] = useState(false);
  const [allatbarat, setAllatbarat] = useState(false);
  const kertben = useMemo(() => new Set(novenyek.map((p) => latinKulcs(p.latin))), [novenyek]);
  const lista = useMemo(() => {
    const s = q.trim().toLowerCase();
    return katalogus.filter((p) =>
      (!s || p.magyar.toLowerCase().includes(s) || p.latin.toLowerCase().includes(s)) &&
      (!kat || p.katkat === kat) && (!ho || p.honapok.includes(ho)) &&
      (!feny || (p.feny || '').includes(feny)) && (!bep || p.beporzo) && (!allatbarat || !MERGEZO(p.haziallat)));
  }, [q, kat, ho, feny, bep, allatbarat]);
  return (
    <div className="tar">
      <div className="tar-fej">
        <input type="search" placeholder="Keresés a katalógusban…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={kat} onChange={(e) => setKat(e.target.value)} aria-label="Kategória">
          <option value="">Minden kategória</option>{KATEGORIAK.map((k) => <option key={k} value={k}>{k[0].toUpperCase() + k.slice(1)}</option>)}
        </select>
        <select value={ho} onChange={(e) => setHo(+e.target.value)} aria-label="Virágzik">
          <option value={0}>Bármikor virágzik</option>{HONAP.map((h, i) => <option key={h} value={i + 1}>Virágzik: {h}</option>)}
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
        {lista.map((p) => (
          <button key={p.id} className="tar-elem" onClick={() => onValaszt({ ...p, katalogus: true })}>
            <span className="pont" style={{ background: p.szin || 'var(--low)', color: betuSzin(p.szin) }}>{p.elotag}</span>
            <span className="nevek"><b>{p.magyar}</b><i>{p.latin}</i><small>{p.forras.join(' · ')}</small></span>
            {kertben.has(latinKulcs(p.latin)) && <span className="hely kertben">✓ kertben</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
