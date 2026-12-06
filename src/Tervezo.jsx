import { useEffect, useMemo, useRef, useState } from 'react';
import Terkep from './Terkep.jsx';
import { elemMent, elemTorol } from './adat.js';
import { AGYASOK, ALAP_AGYASOK, C_TOVEK, C_FAK, EGYEB_TOVEK, egyszerusit, toNovenyei, utbolPontok, agyasReszek, reszKulcs } from './kert.js';

const ESZKOZOK = [
  ['valaszt', 'Kijelölés, húzás', 'Koppints egy tőre a kijelöléshez, vagy húzd át máshová. Két ujjal nagyíts és mozgasd a térképet.'],
  ['ultet', 'Ültetés', 'Válassz növényt a listából, majd koppints a térképre, ahová kerüljön. Gépen a listából egérrel is ráhúzhatod.'],
  ['rajz', 'Ágyások', 'Új ágyás: koppints a sarokpontokra – húzással a térképet mozgatod. Szabadkézi rajzhoz kapcsold be lent a kapcsolót, Pencillel mindig rajzol. Lent bármelyik ágyás formáját pontonként igazíthatod.'],
];
const BETUK = 'DEFGHIJKLMNOPQRSTUVWXYZ';
let visszaTar = []; // a menüváltást is túléli
const uid = () => Math.random().toString(36).slice(2, 9);
const BEEPITETT = Object.fromEntries([...C_TOVEK, ...C_FAK, ...EGYEB_TOVEK].map((t) => [t.id, t]));

// mentés / elvetés kérdés (Tervezőből kilépéskor)
export function Kerdes({ cim, szoveg, onMent, onElvet, onMegse }) {
  return (
    <div className="kerdes-hatter" onClick={onMegse}>
      <div className="kerdes" role="dialog" aria-label={cim} onClick={(e) => e.stopPropagation()}>
        <div className="tv-cim">{cim}</div>
        <p>{szoveg}</p>
        <div className="kerdes-gombok">
          <button className="masod-gomb" onClick={onMegse}>Maradok</button>
          <button className="masod-gomb torles" onClick={onElvet}>Elvetem</button>
          {onMent && <button className="fo-gomb" onClick={onMent}>Mentés</button>}
        </div>
      </div>
    </div>
  );
}

export default function Tervezo({ novenyek, setNovenyek, tovekDb, setTovekDb, agyasokDb, setAgyasokDb, terkepProps, onNoveny, kilepesOr }) {
  const [eszkoz, setEszkoz] = useState('valaszt');
  const [kijelolt, setKijelolt] = useState(null); // tő
  const [varo, setVaro] = useState(null); // ültetésre váró növény id
  const [vazlat, setVazlat] = useState([]);
  const rajzTort = useRef([]); // vázlat hossza minden lépés előtt
  const vonas = useRef(null); // folyamatban lévő szabadkézi vonás kezdőindexe
  const [sima, setSima] = useState(true);
  const [szabadkezi, setSzabadkezi] = useState(false);
  const [ujAgyas, setUjAgyas] = useState(null); // { nev } a mentés előtt
  const [igazit, setIgazit] = useState(null); // { betu, pontok, sima, kiv, elott }
  const [q, setQ] = useState('');
  const [csakHelyNelkul, setCsakHelyNelkul] = useState(true);
  const [vissza, setVisszaAllapot] = useState(() => visszaTar);
  const setVissza = (f) => setVisszaAllapot((v) => (visszaTar = typeof f === 'function' ? f(v) : f));
  const [allapot, setAllapot] = useState(null); // 'ment' | 'ok' | hiba szöveg

  const setterek = { to: setTovekDb, agyas: setAgyasokDb, noveny: setNovenyek };
  const helyiAllit = (tipus, id, uj) => setterek[tipus]((l) => (uj ? (l.some((x) => x.id === id) ? l.map((x) => (x.id === id ? uj : x)) : [...l, uj]) : l.filter((x) => x.id !== id)));

  // lépések: [{ tipus, id, uj (null = törlés), elott (null = nem létezett) }]
  const vegrehajt = async (lepesek, naplozza = true) => {
    for (const l of lepesek) helyiAllit(l.tipus, l.id, l.uj);
    if (naplozza) setVissza((v) => [...v.slice(-30), lepesek]);
    setAllapot('ment');
    try {
      for (const l of lepesek) { if (l.uj) await elemMent(l.tipus, l.uj); else await elemTorol(l.id); }
      setAllapot('ok');
    } catch (e) { setAllapot('Nem sikerült menteni: ' + e.message); }
  };
  const visszavon = () => {
    const utolso = vissza[vissza.length - 1]; if (!utolso) return;
    setVissza((v) => v.slice(0, -1));
    vegrehajt([...utolso].reverse().map((l) => ({ ...l, uj: l.elott, elott: l.uj })), false);
    setKijelolt(null);
  };

  const helyNelkul = useMemo(() => {
    const ultetve = new Set(tovekDb.filter((t) => t.noveny && !t.rejtett).map((t) => t.noveny));
    return new Set(novenyek.filter((p) => p.kategoria === 'kert' && !p.agyas && !ultetve.has(p.id)).map((p) => p.id));
  }, [novenyek, tovekDb]);
  const lista = useMemo(() => {
    const s = q.trim().toLowerCase();
    return novenyek
      .filter((p) => p.kategoria === 'kert' && (!csakHelyNelkul || helyNelkul.has(p.id) || p.id === varo))
      .filter((p) => !s || (p.magyar || '').toLowerCase().includes(s) || (p.latin || '').toLowerCase().includes(s))
      .sort((a, b) => (a.magyar || a.latin || '').localeCompare(b.magyar || b.latin || '', 'hu'));
  }, [novenyek, q, csakHelyNelkul, helyNelkul, varo]);
  const agyasBetuk = [...ALAP_AGYASOK, ...agyasokDb.filter((b) => !b.felulir).map((b) => b.betu)];

  // --- tövek ---------------------------------------------------------------------
  const toLepes = (t0, valtozas) => {
    const t = t0.uj ? tovekDb.find((x) => x.id === t0.id) || t0 : t0;
    if (t.uj) return { tipus: 'to', id: t.id, elott: t, uj: valtozas ? { ...t, ...valtozas } : null };
    const id = 'to-' + t.id; const elott = tovekDb.find((x) => x.id === id) || null;
    return { tipus: 'to', id, elott, uj: { ...(elott || {}), id, alap: t.id, agyas: t.agyas, ...(valtozas || { rejtett: true }) } };
  };
  const novenyAgyasba = (pid, agyas) => {
    const p = novenyek.find((x) => x.id === pid);
    return p && !p.agyas && agyas ? [{ tipus: 'noveny', id: p.id, elott: p, uj: { ...p, agyas } }] : [];
  };
  const onToHuz = (t, x, y, agyas) => {
    const lepes = toLepes(t, { x, y, ...(t.uj ? { agyas } : {}) });
    vegrehajt([lepes, ...(t.uj ? novenyAgyasba(t.noveny, agyas) : [])]);
    setKijelolt({ ...t, x, y });
  };
  const ultet = (pid, x, y, agyas) => {
    const uj = { id: 'to-' + uid(), uj: true, noveny: pid, agyas: agyas || null, x, y };
    vegrehajt([{ tipus: 'to', id: uj.id, elott: null, uj }, ...novenyAgyasba(pid, agyas)]);
  };
  const kijeloltNovenyei = kijelolt ? toNovenyei(aktualis(kijelolt), novenyek) : null;
  function aktualis(t) { // a tő legfrissebb állapota (felülírásokkal)
    if (t.uj) return tovekDb.find((x) => x.id === t.id) || t;
    const o = tovekDb.find((x) => x.alap === t.id); const b = BEEPITETT[t.id] || t;
    return o ? { ...b, ...o, id: b.id, ref: b.ref, kod: b.kod } : b;
  }
  const hozzarendel = (pid) => {
    const t = aktualis(kijelolt);
    vegrehajt([toLepes(kijelolt, { noveny: pid || null, ...(t.uj ? {} : { x: t.x, y: t.y }) }), ...novenyAgyasba(pid, t.agyas)]);
  };
  const torol = () => { vegrehajt([toLepes(kijelolt, null)]); setKijelolt(null); };

  // --- ágyás rajzolása ----------------------------------------------------------
  const onPont = (p, folyamatos) => {
    if (!p) { // szabadkézi vonás vége: egyszerűsítés
      const k = vonas.current; vonas.current = null;
      if (k != null) setVazlat((v) => [...v.slice(0, k), ...egyszerusit(v.slice(k), 0.08)]);
      return;
    }
    if (folyamatos && vonas.current == null) { vonas.current = vazlat.length; rajzTort.current.push(vazlat.length); }
    if (!folyamatos) rajzTort.current.push(vazlat.length);
    setVazlat((v) => [...v, p]);
  };
  const rajzKesz = () => {
    const kovetkezo = [...BETUK].find((b) => !agyasBetuk.includes(b)) || 'Z';
    setUjAgyas({ betu: kovetkezo, nev: '' });
  };
  const agyasMent = () => {
    const b = { id: 'agyas-' + ujAgyas.betu, betu: ujAgyas.betu, nev: ujAgyas.nev.trim() || `${ujAgyas.betu} ágyás`, pontok: vazlat, sima };
    vegrehajt([{ tipus: 'agyas', id: b.id, elott: null, uj: b }]);
    setVazlat([]); setUjAgyas(null); setEszkoz('valaszt');
  };
  const agyasTorol = (b) => {
    if (!window.confirm(`Törlöd a(z) ${b.betu} – ${b.nev} ágyást? (A benne lévő tövek megmaradnak.)`)) return;
    vegrehajt([{ tipus: 'agyas', id: b.id, elott: b, uj: null }]);
  };
  const agyasAtnevez = (b, nev) => vegrehajt([{ tipus: 'agyas', id: b.id, elott: b, uj: { ...b, nev } }]);

  // --- ágyás formájának igazítása ---------------------------------------------
  const igazitKezd = (betu, resz) => {
    if (resz == null) { // saját ágyás
      const b = agyasokDb.find((x) => x.betu === betu && !x.felulir);
      setIgazit({ betu, kulcs: 'sajat:' + betu, nev: b.nev, pontok: b.pontok.map((p) => [...p]), sima: b.sima, kiv: null, elott: b }); return;
    }
    const kulcs = betu + ':' + resz;
    const a = AGYASOK.find((x) => x.id === betu); const r = agyasReszek(a).find((x) => x.kulcs === resz);
    const o = agyasokDb.find((x) => x.felulir && reszKulcs(x) === kulcs);
    setIgazit({ betu, resz, kulcs, nev: `${betu} – ${r.nev}`, pontok: o ? o.pontok.map((p) => [...p]) : utbolPontok(r.d), sima: o ? o.sima : false, kiv: null, elott: o || null });
  };
  const pillanatkep = (g) => ({ ...g, tort: [...(g.tort || []), { pontok: g.pontok, sima: g.sima }] });
  const fogasKezd = () => setIgazit((g) => pillanatkep(g));
  const fogasHuz = (i, x, y) => setIgazit((g) => ({ ...g, valtozott: true, kiv: i, pontok: g.pontok.map((p, j) => (j === i ? [x, y] : p)) }));
  const pontBeszur = () => setIgazit((g0) => {
    const g = pillanatkep(g0);
    const i = g.kiv ?? g.pontok.length - 1; const a = g.pontok[i], b = g.pontok[(i + 1) % g.pontok.length];
    const uj = [Math.round(((a[0] + b[0]) / 2) * 100) / 100, Math.round(((a[1] + b[1]) / 2) * 100) / 100];
    return { ...g, valtozott: true, pontok: [...g.pontok.slice(0, i + 1), uj, ...g.pontok.slice(i + 1)], kiv: i + 1 };
  });
  const pontTorol = () => setIgazit((g) => (g.kiv == null || g.pontok.length <= 3 ? g : { ...pillanatkep(g), valtozott: true, pontok: g.pontok.filter((_, j) => j !== g.kiv), kiv: null }));
  const igazitMent = () => {
    const e = igazit.elott;
    const uj = e ? { ...e, pontok: igazit.pontok, sima: igazit.sima }
      : { id: `agyas-${igazit.betu}-${igazit.resz}`, betu: igazit.betu, resz: igazit.resz, nev: igazit.nev, pontok: igazit.pontok, sima: igazit.sima, felulir: true };
    vegrehajt([{ tipus: 'agyas', id: uj.id, elott: e, uj }]);
    setIgazit(null);
  };
  const eredetiVissza = (b) => {
    if (!window.confirm(`Visszaállítod ennek az eredeti, rajz szerinti formáját: ${b.nev}?`)) return;
    vegrehajt([{ tipus: 'agyas', id: b.id, elott: b, uj: null }]);
  };

  const igazitValtozott = igazit && (!igazit.elott || igazit.sima !== igazit.elott.sima || JSON.stringify(igazit.pontok) !== JSON.stringify(igazit.elott.pontok));
  const igazitPiszkos = igazit && (igazit.elott ? igazitValtozott : igazit.valtozott);
  const rajzPiszkos = vazlat.length > 0 || !!ujAgyas;
  const piszkos = igazitPiszkos || rajzPiszkos;
  const rajzElvet = () => { setVazlat([]); setUjAgyas(null); vonas.current = null; rajzTort.current = []; };
  const mindentMent = () => {
    if (igazitPiszkos) igazitMent();
    if (rajzPiszkos && vazlat.length >= 3) {
      const betu = ujAgyas?.betu || [...BETUK].find((b) => !agyasBetuk.includes(b)) || 'Z';
      const nev = ujAgyas?.nev?.trim() || `${betu} ágyás`;
      vegrehajt([{ tipus: 'agyas', id: 'agyas-' + betu, elott: null, uj: { id: 'agyas-' + betu, betu, nev, pontok: vazlat, sima } }]);
    }
    rajzElvet(); setIgazit(null);
  };
  const mindentElvet = () => { rajzElvet(); setIgazit(null); };
  const [kerdes, setKerdes] = useState(null); // függő művelet mentés/elvetés után
  const ved = (folytat) => { if (piszkos) setKerdes(() => folytat); else folytat(); };
  useEffect(() => { if (kilepesOr) kilepesOr.current = piszkos ? { ment: mindentMent, elvet: mindentElvet } : null; });

  const rajzol = eszkoz === 'rajz' && !igazit && (vazlat.length > 0 || !!ujAgyas);
  const visszavonhato = igazit ? !!igazit.tort?.length : rajzol ? true : vissza.length > 0;
  const lepesVissza = () => {
    if (igazit) {
      if (!igazit.tort?.length) return;
      const t = igazit.tort[igazit.tort.length - 1];
      setIgazit({ ...igazit, pontok: t.pontok, sima: t.sima, kiv: null, tort: igazit.tort.slice(0, -1), valtozott: igazit.tort.length > 1 });
    } else if (rajzol) {
      if (ujAgyas) { setUjAgyas(null); return; }
      const h = rajzTort.current.pop() ?? Math.max(vazlat.length - 1, 0);
      setVazlat((v) => v.slice(0, h));
    } else visszavon();
  };
  const lepesRef = useRef(lepesVissza); lepesRef.current = lepesVissza;
  useEffect(() => { // Cmd+Z / Ctrl+Z
    const h = (e) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z' || e.shiftKey) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) return;
      e.preventDefault(); lepesRef.current();
    };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  }, []);

  const valt = (e) => ved(() => { setEszkoz(e); setKijelolt(null); setIgazit(null); rajzElvet(); if (e !== 'ultet') setVaro(null); });
  const szerk = {
    eszkoz: igazit ? 'igazit' : eszkoz, kijelolt: kijelolt?.id, vazlat, sima, igazit, szabadkezi,
    sugo: igazit ? 'Húzd a pontokat a helyükre. Koppints egy pontra, hogy kijelöld (törléshez vagy utána új pont beszúrásához).' : ESZKOZOK.find((x) => x[0] === eszkoz)[2],
    onFogasHuz: fogasHuz,
    onFogasKezd: fogasKezd,
    onFogasValaszt: (i) => setIgazit((g) => ({ ...g, kiv: g.kiv === i ? null : i })),
    onToValaszt: (t) => setKijelolt(t),
    onToHuz,
    onPont,
    onKoppint: (x, y, agyas) => { if (eszkoz === 'rajz' && !igazit && !ujAgyas) onPont([x, y], false); else if (igazit) setIgazit((g) => ({ ...g, kiv: null })); else if (eszkoz === 'ultet' && varo) ultet(varo, x, y, agyas); else setKijelolt(null); },
    onLerak: (x, y, pid, agyas) => ultet(pid, x, y, agyas),
  };
  const varoNoveny = novenyek.find((p) => p.id === varo);
  const kt = kijelolt && aktualis(kijelolt);

  return (
    <div className="tervezo">
      <Terkep {...terkepProps} novenyek={novenyek} tovekDb={tovekDb} agyasokDb={agyasokDb} szerk={szerk} onNoveny={onNoveny} />
      <aside className="eszkoztar">
        {!(igazit || (eszkoz === 'rajz' && rajzPiszkos)) && <div className="eszkozok">
          {ESZKOZOK.map(([k, n]) => <button key={k} className={eszkoz === k ? 'on' : ''} onClick={() => valt(k)}>{n}</button>)}
        </div>}
        {(() => {
          const sav = (cim, gombok) => <div className="tv-mod"><div className="tv-mod-cim">{cim}</div><div className="tv-mod-gombok">{gombok}</div></div>;
          if (igazit) return sav(`Forma: ${igazit.nev}`, <>
            <button className="masod-gomb" onClick={() => setIgazit(null)}>{igazitPiszkos ? 'Elvetés' : '✕ Bezár'}</button>
            <button className="fo-gomb kicsi" disabled={!igazitPiszkos} onClick={igazitMent}>Mentés</button></>);
          if (eszkoz === 'rajz' && rajzPiszkos) return sav('Új ágyás rajzolása', <>
            <button className="masod-gomb" onClick={rajzElvet}>Elvetés</button>
            {ujAgyas ? <button className="fo-gomb kicsi" onClick={agyasMent}>Mentés</button> : <button className="fo-gomb kicsi" disabled={vazlat.length < 3} onClick={rajzKesz}>Tovább</button>}</>);
          if (eszkoz === 'valaszt' && kijelolt) return sav('Kijelölt tő', <button className="masod-gomb" onClick={() => setKijelolt(null)}>✕ Bezár</button>);
          if (eszkoz === 'ultet' && varo) return sav('Ültetés folyamatban', <button className="masod-gomb" onClick={() => setVaro(null)}>✓ Kész</button>);
          return null;
        })()}
        <div className="tv-sor">
          <button className="masod-gomb" onClick={lepesVissza} disabled={!visszavonhato} title="Cmd+Z">↶ {rajzol ? 'Utolsó pont vissza' : 'Visszavonás'}</button>
          <span className={'tv-allapot' + (allapot && allapot !== 'ok' && allapot !== 'ment' ? ' hiba' : '')}>{allapot === 'ment' ? 'Mentés…' : allapot === 'ok' ? 'Mentve ✓' : allapot || ''}</span>
        </div>

        {eszkoz === 'valaszt' && (kt ? (
          <div className="tv-blokk">
            <div className="tv-cim">Kijelölt tő {kijeloltNovenyei?.length ? `· ${kijeloltNovenyei.map((p) => p.kod || p.id).join(', ')}` : kt.kod ? `· ${kt.kod}` : ''} {kt.agyas ? `· ${kt.agyas} ágyás` : ''}</div>
            {kijeloltNovenyei ? kijeloltNovenyei.map((p) => (
              <button key={p.id} className="tv-noveny" onClick={() => onNoveny(p)}><b>{p.magyar || p.latin}</b><i>{p.magyar ? p.latin : ''}</i></button>
            )) : <div className="small">Ehhez a tőhöz még nincs növény rendelve.</div>}
            <label className="tv-mezo">Növény hozzárendelése
              <select value={kt.noveny || ''} onChange={(e) => hozzarendel(e.target.value)}>
                <option value="">{kt.uj ? '– válassz –' : 'a rajz kódja szerint'}</option>
                {novenyek.filter((p) => p.kategoria === 'kert').sort((a, b) => (a.magyar || a.latin || '').localeCompare(b.magyar || b.latin || '', 'hu'))
                  .map((p) => <option key={p.id} value={p.id}>{p.magyar || p.latin}{` (${p.kod || p.id})`}</option>)}
              </select>
            </label>
            <div className="small">Áthelyezéshez fogd meg és húzd a térképen.</div>
            <button className="masod-gomb torles" onClick={torol}>Tő törlése</button>
          </div>
        ) : <div className="tv-blokk small">Koppints egy tőre a térképen. Áthúzással azonnal új helyre kerül, és el is mentődik.</div>)}

        {eszkoz === 'ultet' && (
          <div className="tv-blokk tv-lista-blokk">
            {varoNoveny ? (
              <div className="tv-varo"><b>{varoNoveny.magyar || varoNoveny.latin}</b> – koppints a térképre, ahová ülteted. Többször is lehet.
                <button className="masod-gomb" onClick={() => setVaro(null)}>Kész</button></div>
            ) : <div className="small">Válassz egy növényt:</div>}
            <input type="search" placeholder="Keresés…" value={q} onChange={(e) => setQ(e.target.value)} />
            <label className="tv-pipa"><input type="checkbox" checked={csakHelyNelkul} onChange={(e) => setCsakHelyNelkul(e.target.checked)} /> csak a még hely nélküliek ({helyNelkul.size})</label>
            <div className="tv-lista">
              {lista.map((p) => (
                <button key={p.id} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', p.id)}
                  className={'tv-noveny' + (varo === p.id ? ' on' : '')} onClick={() => setVaro(varo === p.id ? null : p.id)}>
                  <span className="pont kicsi" style={{ background: p.szin || (p.zona === 'magas' || p.zona === 'fa' ? 'var(--high)' : p.zona === 'kozep' ? 'var(--mid)' : 'var(--low)') }} />
                  <span className="nevek"><b>{p.magyar || p.latin}</b><i>{p.magyar ? p.latin : ''}</i></span>
                </button>
              ))}
              {!lista.length && <div className="small">Minden növénynek van már helye. 🌸</div>}
            </div>
          </div>
        )}

        {eszkoz === 'rajz' && igazit && (
          <div className="tv-blokk">
            <div className="tv-cim">{igazit.betu} ágyás formája · {igazit.pontok.length} pont</div>
            <label className="tv-pipa"><input type="checkbox" checked={igazit.sima} onChange={(e) => setIgazit({ ...pillanatkep(igazit), sima: e.target.checked, valtozott: true })} /> lekerekített, ívelt forma</label>
            <div className="tv-sor">
              <button className="masod-gomb" onClick={pontBeszur}>+ Pont</button>
              <button className="masod-gomb" disabled={igazit.kiv == null || igazit.pontok.length <= 3} onClick={pontTorol}>− Kijelölt pont</button>
            </div>
            <div className="small">Az új pont a kijelölt után kerül be (ha nincs kijelölt, a végére).</div>
          </div>
        )}

        {eszkoz === 'rajz' && !igazit && (
          <div className="tv-blokk">
            <div className="tv-cim">Új ágyás</div>
            {!ujAgyas ? (<>
              <div className="small">{vazlat.length ? `${vazlat.length} pont` : 'Kezdd el a körvonalat a térképen.'}</div>
              <label className="tv-pipa"><input type="checkbox" checked={sima} onChange={(e) => setSima(e.target.checked)} /> lekerekített, ívelt forma</label>
              <label className="tv-pipa"><input type="checkbox" checked={szabadkezi} onChange={(e) => setSzabadkezi(e.target.checked)} /> szabadkézi rajz (húzásra vonalat húz; Pencillel mindig)</label>
              <div className="tv-sor">
                <button className="masod-gomb" disabled={!vazlat.length} onClick={() => { setVazlat([]); rajzTort.current = []; }}>Újrakezd</button>
              </div>
              <button className="fo-gomb" disabled={vazlat.length < 3} onClick={rajzKesz}>Kész a forma</button>
            </>) : (<>
              <div className="tv-cim">Új ágyás: {ujAgyas.betu}</div>
              <label className="tv-mezo">Neve<input autoFocus value={ujAgyas.nev} placeholder="pl. Pillangós ágyás" onChange={(e) => setUjAgyas({ ...ujAgyas, nev: e.target.value })} /></label>
              <div className="tv-sor"><button className="masod-gomb" onClick={() => setUjAgyas(null)}>Vissza</button><button className="fo-gomb" onClick={agyasMent}>Ágyás mentése</button></div>
            </>)}
            <div className="tv-agyasok">
              <div className="tv-cim">Ágyások formája</div>
              {AGYASOK.flatMap((a) => agyasReszek(a).map((r) => { const o = agyasokDb.find((b) => b.felulir && reszKulcs(b) === a.id + ':' + r.kulcs); return (
                <div key={a.id + r.kulcs} className="tv-agyas">
                  <b>{a.id}</b><span className="tv-agyas-nev">{r.nev}{o ? ' · módosítva' : ''}</span>
                  <button className="masod-gomb" onClick={() => ved(() => igazitKezd(a.id, r.kulcs))}>Forma</button>
                  {o && <button className="masod-gomb" onClick={() => eredetiVissza(o)} aria-label="Eredeti forma vissza" title="Eredeti forma vissza">↺</button>}
                </div>); }))}
              {agyasokDb.filter((b) => !b.felulir).map((b) => (
                <div key={b.id} className="tv-agyas">
                  <b>{b.betu}</b>
                  <input defaultValue={b.nev} onBlur={(e) => e.target.value.trim() && e.target.value !== b.nev && agyasAtnevez(b, e.target.value.trim())} />
                  <button className="masod-gomb" onClick={() => ved(() => igazitKezd(b.betu))}>Forma</button>
                  <button className="masod-gomb" onClick={() => agyasTorol(b)} aria-label="Törlés">×</button>
                </div>
              ))}
            </div>
          </div>
        )}
      </aside>
      {kerdes && <Kerdes cim="Nem mentett változás" szoveg="Mented, mielőtt továbblépsz?"
        onMent={() => { mindentMent(); const f = kerdes; setKerdes(null); f(); }}
        onElvet={() => { mindentElvet(); const f = kerdes; setKerdes(null); f(); }}
        onMegse={() => setKerdes(null)} />}
    </div>
  );
}
