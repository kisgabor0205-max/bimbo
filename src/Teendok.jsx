import { useMemo, useState } from 'react';
import { teendokGeneralasa, TIPUSOK } from './teendok.js';
import { elemMent, elemTorol } from './adat.js';
import { rovidKod, betuSzin } from './kert.js';

const HONAPNEV = ['Január', 'Február', 'Március', 'Április', 'Május', 'Június', 'Július', 'Augusztus', 'Szeptember', 'Október', 'November', 'December'];
const HONAP = ['jan', 'feb', 'márc', 'ápr', 'máj', 'jún', 'júl', 'aug', 'szept', 'okt', 'nov', 'dec'];

export default function Teendok({ novenyek, teendoDb, setTeendoDb, szerkeszthet, onNoveny }) {
  const most = new Date();
  const [honap, setHonap] = useState(most.getMonth() + 1);
  const [ev] = useState(most.getFullYear());
  const [uj, setUj] = useState('');
  const [hiba, setHiba] = useState(null);
  const novById = useMemo(() => Object.fromEntries(novenyek.map((p) => [p.id, p])), [novenyek]);
  const generalt = useMemo(() => teendokGeneralasa(novenyek), [novenyek]);
  const sajat = teendoDb.filter((t) => t.sajat);
  const kesz = useMemo(() => new Set(teendoDb.filter((t) => t.kesz && t.ev === ev).map((t) => t.kulcs)), [teendoDb, ev]);
  const lista = [...generalt.filter((t) => t.honap === honap), ...sajat.filter((t) => t.honap === honap).map((t) => ({ ...t, kulcs: t.id, tipus: 'altalanos', novenyek: [] }))];
  const keszDb = lista.filter((t) => kesz.has(t.kulcs)).length;

  const pipal = async (t) => {
    if (!szerkeszthet) return;
    const id = `teendo-${ev}-${t.kulcs.replace(/[^a-zA-Z0-9-]/g, '_')}`;
    const volt = teendoDb.find((x) => x.id === id);
    const elem = { id, kulcs: t.kulcs, ev, kesz: !(volt?.kesz), mikor: new Date().toISOString() };
    setTeendoDb((l) => [...l.filter((x) => x.id !== id), elem]);
    try { await elemMent('teendo', elem); setHiba(null); } catch (e) { setHiba(e.message); }
  };
  const hozzaad = async (e) => {
    e.preventDefault(); if (!uj.trim()) return;
    const elem = { id: 'teendo-sajat-' + Math.random().toString(36).slice(2, 8), sajat: true, honap, cim: uj.trim() };
    setTeendoDb((l) => [...l, elem]); setUj('');
    try { await elemMent('teendo', elem); } catch (err) { setHiba(err.message); }
  };
  const torol = async (t) => {
    setTeendoDb((l) => l.filter((x) => x.id !== t.id));
    try { await elemTorol(t.id); } catch (err) { setHiba(err.message); }
  };

  return (
    <div className="teendok">
      <div className="teendok-fej">
        <div>
          <div className="h">{HONAPNEV[honap - 1]}</div>
          <div className="hs">{lista.length} teendő · {keszDb} kész{honap === most.getMonth() + 1 ? ' · ez a hónap' : ''}</div>
        </div>
        <div className="haladas"><i style={{ width: lista.length ? `${(keszDb / lista.length) * 100}%` : 0 }} /></div>
      </div>
      <div className="honapok honap-valaszto">
        {HONAP.map((h, i) => <button key={h} className={(honap === i + 1 ? 'on' : '') + (most.getMonth() === i ? ' ma' : '')} onClick={() => setHonap(i + 1)}>{h}</button>)}
      </div>
      {hiba && <div className="uzenet hiba">Nem sikerült menteni: {hiba}</div>}
      <div className="teendo-lista">
        {lista.map((t) => {
          const k = kesz.has(t.kulcs);
          return (
            <div key={t.kulcs} className={'teendo' + (k ? ' kesz' : '')}>
              <button className="pipa-gomb" onClick={() => pipal(t)} disabled={!szerkeszthet} aria-label={k ? 'Visszaállítás' : 'Kész'}>{k ? '✓' : ''}</button>
              <div className="teendo-test">
                <div className="teendo-cim"><span className="ikon">{TIPUSOK[t.tipus].ikon}</span>{t.cim}
                  {t.sajat && szerkeszthet && <button className="torol-x" onClick={() => torol(t)} aria-label="Törlés">×</button>}</div>
                {t.leiras && <div className="teendo-leiras">{t.leiras}</div>}
                {t.novenyek.length > 0 && (
                  <div className="teendo-novenyek">
                    {t.novenyek.map((id) => novById[id]).filter(Boolean).map((p) => (
                      <button key={p.id} className="noveny-chip" onClick={() => onNoveny(p)}>
                        <span className="chip-kod" style={{ background: p.szin || 'var(--low)', color: betuSzin(p.szin) }}>{rovidKod(p)}</span>{p.magyar || p.latin}{p.agyas ? ` · ${p.agyas}` : ''}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        {!lista.length && <div className="small">Ebben a hónapban nincs teendő. 🌿</div>}
      </div>
      {szerkeszthet && (
        <form className="sajat-teendo" onSubmit={hozzaad}>
          <input value={uj} onChange={(e) => setUj(e.target.value)} placeholder={`Saját teendő ${HONAPNEV[honap - 1].toLowerCase()}ra…`} />
          <button className="fo-gomb kicsi" disabled={!uj.trim()}>Hozzáadás</button>
        </form>
      )}
    </div>
  );
}
