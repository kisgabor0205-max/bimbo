import { useMemo } from 'react';
import Terkep from './Terkep.jsx';
import { agyasLista, rovidKod, betuSzin } from './kert.js';

export default function Nyomtatas({ agyas, agyasNev, terkepProps, tovekDb, agyasokDb, novenyek, appNev, onClose }) {
  const lista = useMemo(() => agyasLista(agyas, tovekDb, novenyek), [agyas, tovekDb, novenyek]);
  const ossz = lista.reduce((s, r) => s + r.db, 0);
  const ma = new Date().toLocaleDateString('hu-HU', { year: 'numeric', month: 'long', day: 'numeric' });
  return (
    <div className="nyomtatas">
      <div className="ny-gombok">
        <button className="fo-gomb" onClick={() => window.print()}>🖨 Nyomtatás / mentés PDF-be</button>
        <button className="masod-gomb" onClick={onClose}>Bezárás</button>
        <span className="small">Tipp: a nyomtatási ablakban „Mentés PDF-ként” is választható.</span>
      </div>
      <div className="ny-lap">
        <div className="ny-fej">
          <div><div className="ny-cim">{agyas} – {agyasNev}</div><div className="ny-al">{appNev} · Környe, Bajcsy-Zsilinszky u. 18.</div></div>
          <div className="ny-datum">{ma}</div>
        </div>
        <div className="ny-rajz">
          <Terkep {...terkepProps} novenyek={novenyek} tovekDb={tovekDb} agyasokDb={agyasokDb} agyas={agyas} nyomtat onNoveny={() => {}} />
        </div>
        <table className="ny-tabla">
          <thead><tr><th>Kód</th><th>Növény</th><th>Latin név</th><th className="sz">Db</th><th>Virágzás</th><th>Magasság</th></tr></thead>
          <tbody>
            {lista.map((r) => (
              <tr key={r.kulcs}>
                <td>{r.novenyek.length ? <span className="ny-kod" style={{ background: r.novenyek[0].szin || 'var(--low)', color: betuSzin(r.novenyek[0].szin) }}>{rovidKod(r.novenyek[0])}</span> : <span className="ny-kod jel">{r.jel}</span>}</td>
                <td>{r.novenyek.length ? r.novenyek.map((p) => p.magyar || p.latin).filter((v, i, a) => a.indexOf(v) === i).join(' / ') : <i>rajz szerinti jel – nincs növényhez kötve</i>}
                  {r.novenyek.length > 1 && <div className="ny-kis">{r.novenyek.map((p) => p.kod).join(', ')} – a rajz nem különbözteti meg</div>}
                  {r.novenyek.length === 1 && <div className="ny-kis">{r.novenyek[0].kod}</div>}</td>
                <td><i>{r.novenyek.map((p) => p.latin).filter(Boolean).join(' / ')}</i></td>
                <td className="sz"><b>{r.db}</b></td>
                <td>{r.novenyek[0]?.viragzas || ''}</td>
                <td>{r.novenyek[0]?.magassag || ''}</td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr><td colSpan={3}>Összesen</td><td className="sz"><b>{ossz}</b></td><td colSpan={2}>{lista.filter((r) => r.novenyek.length).length} féle növény</td></tr></tfoot>
        </table>
      </div>
    </div>
  );
}
