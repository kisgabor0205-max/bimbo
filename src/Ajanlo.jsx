import { useMemo, useState } from 'react';
import { ajanl, alapAgyasbol } from './ajanlo.js';
import { KATALOGUS, latinKulcs } from './Katalogus.jsx';
import { rovidKod, betuSzin } from './kert.js';

export default function Ajanlo({ cel, novenyek, tovekDb, onNoveny, onClose, katalogus = KATALOGUS }) {
  const [allatbarat, setAllatbarat] = useState(true);
  const [forras, setForras] = useState('mind'); // mind | kert | katalogus
  const kertLatin = useMemo(() => new Set(novenyek.map((p) => latinKulcs(p.latin))), [novenyek]);
  const agyasNovenyei = useMemo(() => {
    if (cel.tipus !== 'agyas') return [];
    const ids = new Set(tovekDb.filter((t) => t.agyas === cel.id && t.noveny && !t.rejtett).map((t) => t.noveny));
    return novenyek.filter((p) => p.agyas === cel.id || ids.has(p.id));
  }, [cel, novenyek, tovekDb]);
  const lista = useMemo(() => {
    const kert = novenyek.filter((p) => p.kategoria === 'kert');
    const kat = katalogus.filter((k) => !kertLatin.has(latinKulcs(k.latin))).map((k) => ({ ...k, katalogus: true }));
    const jeloltek = forras === 'kert' ? kert : forras === 'katalogus' ? kat : [...kert, ...kat];
    const alap = cel.tipus === 'agyas' ? alapAgyasbol(agyasNovenyei) : cel.p;
    return ajanl(alap, jeloltek, { csakAllatbarat: allatbarat, db: 15 });
  }, [cel, novenyek, forras, allatbarat, agyasNovenyei, kertLatin, katalogus]);
  const cim = cel.tipus === 'agyas' ? `${cel.id} – ${cel.nev}` : cel.p.magyar || cel.p.latin;
  return (
    <aside className="ajanlo" role="dialog" aria-label="Növényajánló">
      <button className="bezar" onClick={onClose} aria-label="Bezárás">×</button>
      <div className="ajanlo-cim">💡 Mi illik {cel.tipus === 'agyas' ? 'ebbe az ágyásba' : 'mellé'}?</div>
      <div className="ajanlo-al">{cim}{cel.tipus === 'agyas' ? ` · ${agyasNovenyei.length} növény alapján` : ''}</div>
      <div className="ajanlo-szuro">
        <div className="tar-valto kis">
          {[['mind', 'Mind'], ['kert', 'A kertemből'], ['katalogus', 'Katalógusból']].map(([k, n]) => <button key={k} className={forras === k ? 'on' : ''} onClick={() => setForras(k)}>{n}</button>)}
        </div>
        <label><input type="checkbox" checked={allatbarat} onChange={(e) => setAllatbarat(e.target.checked)} /> 🐾 csak Elza, Luna és Pista mellé valók</label>
      </div>
      {cel.tipus === 'agyas' && !agyasNovenyei.length && <div className="small">Ehhez az ágyáshoz még nincs növény rendelve, ezért általános javaslatokat látsz.</div>}
      <div className="ajanlo-lista">
        {lista.map(({ noveny: p, okok }) => (
          <button key={p.id} className="ajanlo-elem" onClick={() => onNoveny(p)}>
            <span className="pont" style={{ background: p.szin || 'var(--low)', color: betuSzin(p.szin) }}>{rovidKod(p)}</span>
            <span className="ajanlo-test">
              <span className="ajanlo-nev"><b>{p.magyar || p.latin}</b> <span className={'forras-cimke' + (p.katalogus ? '' : ' kert')}>{p.katalogus ? 'katalógus' : 'a kertedben'}</span></span>
              <i>{p.latin}</i>
              <span className="okok">{okok.map((o) => <span key={o} className={'ok' + (o.startsWith('🐾') ? ' figy' : '')}>{o}</span>)}</span>
            </span>
          </button>
        ))}
        {!lista.length && <div className="small">Nincs a feltételeknek megfelelő javaslat.</div>}
      </div>
    </aside>
  );
}
