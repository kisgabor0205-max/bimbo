import { useEffect, useMemo, useRef, useState } from 'react';
import Terkep from './Terkep.jsx';
import { elemMent, elemTorol as dbTorol, sorban } from './adat.js';
import { TIPUSOK, ANYAGOK, CSOPORTOK, MERETEK, SZELESSEGEK, DB_TIPUS, BEEPITETT_ELEMEK, kertelemLista, fajtaja, elemNev } from './kertelemek.js';
import { AGYASOK, ALAP_AGYASOK, C_TOVEK, C_FAK, EGYEB_TOVEK, egyszerusit, toNovenyei, utbolPontok, agyasReszek, reszKulcs } from './kert.js';

const ESZKOZOK = [
  ['valaszt', 'Kijelölés, húzás', 'Koppints egy tőre a kijelöléshez, vagy húzd át máshová. Két ujjal nagyíts és mozgasd a térképet.'],
  ['ultet', 'Ültetés', 'Válassz növényt a listából, majd koppints a térképre, ahová kerüljön. Gépen a listából egérrel is ráhúzhatod.'],
  ['elem', 'Kertelemek', 'Válassz elemet lent. Tárgyat koppintással teszel le; utat, szegélyt, felületet pontonként rajzolsz. A meglévő elemeket koppintással jelölöd ki, húzással mozgatod.'],
  ['hatter', 'Papírterv', 'Fotózd le a papírra rajzolt tervet: áttetszően a térkép alá kerül. Húzd a helyére, igazítsd a méretét és az elforgatását, aztán az Ágyások vagy a Kertelemek eszközzel rajzold át.'],
  ['rajz', 'Ágyások', 'Új ágyás: koppints a sarokpontokra – húzással a térképet mozgatod. Szabadkézi rajzhoz kapcsold be lent a kapcsolót, Pencillel mindig rajzol. Lent bármelyik ágyás formáját pontonként igazíthatod.'],
];
const BETUK = 'DEFGHIJKLMNOPQRSTUVWXYZ';
let visszaTar = []; // a menüváltást is túléli
export const visszaTorles = () => { visszaTar = []; };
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

const ekezet = (t) => (t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// növény kiválasztása gépeléssel: előbb a saját növények, utána a katalógus (abból választva a kertbe is felveszi)
function NovenyKereso({ novenyek, katalogus = [], ertek, alapSzoveg, onValaszt, onFelvesz }) {
  const [q, setQ] = useState('');
  const [dolgozik, setDolgozik] = useState(false);
  const s = ekezet(q.trim());
  const illik = (p) => [p.magyar, p.latin, p.kod, p.id].some((x) => ekezet(x).includes(s));
  const sajat = s ? novenyek.filter((p) => p.kategoria === 'kert' && illik(p)).slice(0, 8) : [];
  const latinok = new Set(novenyek.map((p) => ekezet(p.latin)));
  const kat = s.length >= 2 ? katalogus.filter((k) => illik(k) && !latinok.has(ekezet(k.latin))).slice(0, 8) : [];
  const akt = novenyek.find((p) => p.id === ertek);
  const valaszt = async (p, k) => {
    if (k) { setDolgozik(true); try { const uj = await onFelvesz(k); onValaszt(uj.id, uj); } finally { setDolgozik(false); } }
    else onValaszt(p?.id || null);
    setQ('');
  };
  return (
    <div className="kereso">
      <div className="kereso-akt">{akt ? <><b>{akt.magyar || akt.latin}</b> <i>{akt.kod || akt.id}</i></> : <span className="small">{alapSzoveg}</span>}
        {akt && <button className="masod-gomb" onClick={() => valaszt(null)}>✕</button>}</div>
      <input type="search" value={q} placeholder="Kezdd el írni a nevét… (pl. levendula)" onChange={(e) => setQ(e.target.value)} autoComplete="off" />
      {dolgozik && <div className="small">Felveszem a kertbe…</div>}
      {s && (
        <div className="kereso-lista">
          {sajat.length > 0 && <div className="kereso-cim">A kertem</div>}
          {sajat.map((p) => <button key={p.id} className="tv-noveny" onClick={() => valaszt(p)}><b>{p.magyar || p.latin}</b><i>{p.latin} · {p.kod || p.id}</i></button>)}
          {kat.length > 0 && <div className="kereso-cim">Katalógusból – a kertbe is felveszi</div>}
          {kat.map((k) => <button key={k.id} className="tv-noveny" disabled={dolgozik} onClick={() => valaszt(null, k)}><b>{k.magyar}</b><i>{k.latin}</i></button>)}
          {!sajat.length && !kat.length && <div className="small">Nincs találat. Próbáld latin névvel vagy rövidebben.</div>}
        </div>)}
    </div>
  );
}

export default function Tervezo({ katalogus, onFelvesz, hatterek = [], setHatterek, hatterKepek = {}, setHatterKepek, novenyek, setNovenyek, tovekDb, setTovekDb, agyasokDb, setAgyasokDb, kertelemekDb = [], setKertelemekDb, terkepProps, onNoveny, kilepesOr }) {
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
  const [elemTipus, setElemTipus] = useState(null); // lerakásra / rajzolásra kiválasztott kertelem-típus
  const [elemKij, setElemKij] = useState(null); // kijelölt kertelem id
  const [csakHelyNelkul, setCsakHelyNelkul] = useState(true);
  const [vissza, setVisszaAllapot] = useState(() => visszaTar);
  const setVissza = (f) => setVisszaAllapot((v) => (visszaTar = typeof f === 'function' ? f(v) : f));
  const [allapot, setAllapot] = useState(null); // 'ment' | 'ok' | hiba szöveg

  const setterek = { to: setTovekDb, agyas: setAgyasokDb, noveny: setNovenyek, [DB_TIPUS]: setKertelemekDb, beallitas: setHatterek };
  const helyiAllit = (tipus, id, uj) => setterek[tipus]((l) => (uj ? (l.some((x) => x.id === id) ? l.map((x) => (x.id === id ? uj : x)) : [...l, uj]) : l.filter((x) => x.id !== id)));

  // lépések: [{ tipus, id, uj (null = törlés), elott (null = nem létezett) }]
  const vegrehajt = async (lepesek, naplozza = true) => {
    for (const l of lepesek) helyiAllit(l.tipus, l.id, l.uj);
    if (naplozza) setVissza((v) => [...v.slice(-30), lepesek]);
    setAllapot('ment');
    try {
      await sorban(async () => { for (const l of lepesek) { if (l.uj) await elemMent(l.tipus, l.uj); else await dbTorol(l.id); } });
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
  const novenyAgyasba = (pid, agyas, ujP) => {
    const p = ujP?.id === pid ? ujP : novenyek.find((x) => x.id === pid);
    return p && !p.agyas && agyas ? [{ tipus: 'noveny', id: p.id, elott: p, uj: { ...p, agyas } }] : [];
  };
  const onToHuz = (t, x, y, agyas) => {
    const lepes = toLepes(t, { x, y, agyas: agyas || (t.uj ? null : t.agyas) });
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
  const hozzarendel = (pid, ujP) => {
    const t = aktualis(kijelolt);
    vegrehajt([toLepes(kijelolt, { noveny: pid || null, ...(t.uj ? {} : { x: t.x, y: t.y }) }), ...novenyAgyasba(pid, t.agyas, ujP)]);
  };
  const torol = () => { vegrehajt([toLepes(kijelolt, null)]); setKijelolt(null); };

  // --- kertelemek ----------------------------------------------------------------
  const elemek = useMemo(() => kertelemLista(kertelemekDb), [kertelemekDb]);
  const elemAkt = elemek.find((e) => e.id === elemKij) || null;
  const elemLepes = (e, valtozas) => { // valtozas null = törlés
    const elott = kertelemekDb.find((x) => x.id === e.id) || null;
    if (e.id.startsWith('be-')) {
      const alap = BEEPITETT_ELEMEK.find((b) => b.id === e.id);
      return { tipus: DB_TIPUS, id: e.id, elott, uj: { ...alap, ...(elott || {}), ...(valtozas || { rejtett: true }) } };
    }
    return { tipus: DB_TIPUS, id: e.id, elott, uj: valtozas ? { ...elott, ...valtozas } : null };
  };
  const elemValtoz = (v) => elemAkt && vegrehajt([elemLepes(elemAkt, v)]);
  const elemLerak = (x, y) => {
    const t = TIPUSOK[elemTipus]; const uj = { id: 'elem-' + uid(), tipus: elemTipus, x, y, meret: t.meret, forg: 0 };
    vegrehajt([{ tipus: DB_TIPUS, id: uj.id, elott: null, uj }]);
  };
  const elemRajzMent = () => {
    const t = TIPUSOK[elemTipus]; const kell = t.fajta === 'vonal' ? 2 : 3; if (vazlat.length < kell) return;
    const uj = { id: 'elem-' + uid(), tipus: elemTipus, pontok: vazlat, ...(t.szel ? { szel: t.szel } : {}), ...(t.anyag ? { anyag: t.anyag } : {}), ...(t.fajta === 'felulet' ? { sima: !!t.sima } : {}) };
    vegrehajt([{ tipus: DB_TIPUS, id: uj.id, elott: null, uj }]);
    setVazlat([]); rajzTort.current = []; setElemTipus(null); setElemKij(uj.id);
  };
  const onElemHuz = (e, dx, dy) => {
    vegrehajt([elemLepes(e, e.pontok ? { pontok: e.pontok.map(([x, y]) => [Math.round((x + dx) * 100) / 100, Math.round((y + dy) * 100) / 100]) } : { x: Math.round((e.x + dx) * 100) / 100, y: Math.round((e.y + dy) * 100) / 100 })]);
    setElemKij(e.id);
  };
  const kijeloltElemTorol = () => { vegrehajt([elemLepes(elemAkt, null)]); setElemKij(null); };
  const elemIgazitKezd = () => {
    const e = elemAkt; const nyitott = fajtaja(e) === 'vonal';
    setIgazit({ elem: e, kulcs: 'elem:' + e.id, nev: elemNev(e), pontok: e.pontok.map((p) => [...p]), sima: !!e.sima, nyitott, szel: nyitott ? e.szel ?? TIPUSOK[e.tipus].szel : null, kiv: null, elott: e });
  };
  const rajzoltElem = elemTipus && TIPUSOK[elemTipus].fajta !== 'pont';

  // --- papírterv (kézi rajz fotója) ---------------------------------------------
  const [hatterKij, setHatterKij] = useState(null);
  const [hatterToltes, setHatterToltes] = useState(null);
  const hatterAkt = hatterek.find((h) => h.id === hatterKij) || null;
  const hatterLepes = (h, v) => ({ tipus: 'beallitas', id: h.id, elott: h, uj: v ? { ...h, ...v } : null });
  const csuszkaKezd = useRef(null); // csúszka húzásakor csak a végén mentünk
  const hatterElo = (v) => { if (!hatterAkt) return; if (!csuszkaKezd.current) csuszkaKezd.current = hatterAkt; helyiAllit('beallitas', hatterAkt.id, { ...hatterAkt, ...v }); };
  const hatterVeg = () => { const k = csuszkaKezd.current; csuszkaKezd.current = null; if (k && hatterAkt) vegrehajt([{ tipus: 'beallitas', id: k.id, elott: k, uj: hatterAkt }]); };
  const hatterFeltolt = async (fajl) => {
    if (!fajl) return; setHatterToltes('A kép feldolgozása…');
    try {
      const url = URL.createObjectURL(fajl);
      const img = await new Promise((ok, hiba) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => hiba(new Error('nem olvasható kép')); i.src = url; });
      const max = 1600, k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      const kep = c.toDataURL('image/jpeg', 0.72);
      const kulcs = uid();
      await sorban(() => elemMent('beallitas', { id: 'hatterkep-' + kulcs, kep }));
      setHatterKepek((m) => ({ ...m, ['hatter-' + kulcs]: kep }));
      const uj = { id: 'hatter-' + kulcs, nev: (fajl.name || 'Papírterv').replace(/\.[^.]+$/, ''), arany: c.height / c.width, cx: 10, cy: 17.5, szel: 20, forg: 0, atl: 0.5, lathato: true };
      await vegrehajt([{ tipus: 'beallitas', id: uj.id, elott: null, uj }]);
      setHatterKij(uj.id); setHatterToltes(null);
    } catch (e) { setHatterToltes('Nem sikerült: ' + e.message); }
  };
  const onHatterHuz = (h, dx, dy) => { vegrehajt([hatterLepes(h, { cx: Math.round((h.cx + dx) * 100) / 100, cy: Math.round((h.cy + dy) * 100) / 100 })]); setHatterKij(h.id); };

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
  const szabadBetu = () => [...BETUK].find((b) => !agyasBetuk.includes(b) && !tovekDb.some((t) => t.agyas === b) && !novenyek.some((p) => p.agyas === b));
  const rajzKesz = () => {
    const kovetkezo = szabadBetu();
    if (!kovetkezo) { window.alert('Elfogytak a szabad ágyásbetűk (D–Z).'); return; }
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
    let i = g.kiv ?? g.pontok.length - 1; if (g.nyitott && i >= g.pontok.length - 1) i = g.pontok.length - 2;
    const a = g.pontok[i], b = g.pontok[(i + 1) % g.pontok.length];
    const uj = [Math.round(((a[0] + b[0]) / 2) * 100) / 100, Math.round(((a[1] + b[1]) / 2) * 100) / 100];
    return { ...g, valtozott: true, pontok: [...g.pontok.slice(0, i + 1), uj, ...g.pontok.slice(i + 1)], kiv: i + 1 };
  });
  const pontTorol = () => setIgazit((g) => (g.kiv == null || g.pontok.length <= (g.nyitott ? 2 : 3) ? g : { ...pillanatkep(g), valtozott: true, pontok: g.pontok.filter((_, j) => j !== g.kiv), kiv: null }));
  const igazitMent = () => {
    if (igazit.elem) { vegrehajt([elemLepes(igazit.elem, { pontok: igazit.pontok, ...(igazit.nyitott ? {} : { sima: igazit.sima }) })]); setIgazit(null); return; }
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

  const igazitValtozott = igazit && (!igazit.elott || !!igazit.sima !== !!igazit.elott.sima || JSON.stringify(igazit.pontok) !== JSON.stringify(igazit.elott.pontok));
  const igazitPiszkos = igazit && (igazit.elott ? igazitValtozott : igazit.valtozott);
  const rajzPiszkos = vazlat.length > 0 || !!ujAgyas;
  const piszkos = igazitPiszkos || rajzPiszkos;
  const rajzElvet = () => { setVazlat([]); setUjAgyas(null); vonas.current = null; rajzTort.current = []; };
  const mindentMent = () => {
    if (igazitPiszkos) igazitMent();
    if (eszkoz === 'elem' && rajzoltElem) elemRajzMent();
    else if (eszkoz === 'rajz' && rajzPiszkos && vazlat.length >= 3) {
      const betu = ujAgyas?.betu || szabadBetu(); if (!betu) return;
      const nev = ujAgyas?.nev?.trim() || `${betu} ágyás`;
      vegrehajt([{ tipus: 'agyas', id: 'agyas-' + betu, elott: null, uj: { id: 'agyas-' + betu, betu, nev, pontok: vazlat, sima } }]);
    }
    rajzElvet(); setIgazit(null);
  };
  const mindentElvet = () => { rajzElvet(); setIgazit(null); };
  const [kerdes, setKerdes] = useState(null); // függő művelet mentés/elvetés után
  const ved = (folytat) => { if (piszkos) setKerdes(() => folytat); else folytat(); };
  useEffect(() => { if (kilepesOr) kilepesOr.current = piszkos ? { ment: mindentMent, elvet: mindentElvet } : null; });

  const rajzol = (eszkoz === 'rajz' || eszkoz === 'elem') && !igazit && (vazlat.length > 0 || !!ujAgyas);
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

  const valt = (e) => ved(() => { setEszkoz(e); setKijelolt(null); setIgazit(null); rajzElvet(); setElemTipus(null); setElemKij(null); if (e !== 'ultet') setVaro(null); });
  const szerk = {
    eszkoz: igazit ? 'igazit' : eszkoz, kijelolt: kijelolt?.id, vazlat, sima, igazit, szabadkezi,
    hatterek: hatterek.filter((h) => h.lathato !== false).map((h) => ({ ...h, kep: hatterKepek[h.id] })).filter((h) => h.kep), kijeloltHatter: hatterKij, onHatterHuz, onHatterValaszt: (h) => setHatterKij(h.id),
    elemTipus, kijeloltElem: elemKij, elemRajz: eszkoz === 'elem' && rajzoltElem, vazlatNyitott: eszkoz === 'elem' && rajzoltElem && TIPUSOK[elemTipus].fajta === 'vonal', vazlatSzel: eszkoz === 'elem' && rajzoltElem ? TIPUSOK[elemTipus].szel : null,
    onElemHuz, onElemValaszt: (e) => { setElemKij(e.id); setElemTipus(null); },
    sugo: igazit ? 'Húzd a pontokat a helyükre. Koppints egy pontra, hogy kijelöld (törléshez vagy utána új pont beszúrásához).' : ESZKOZOK.find((x) => x[0] === eszkoz)[2],
    onFogasHuz: fogasHuz,
    onFogasKezd: fogasKezd,
    onFogasValaszt: (i) => setIgazit((g) => ({ ...g, kiv: g.kiv === i ? null : i })),
    onToValaszt: (t) => setKijelolt(t),
    onToHuz,
    onPont,
    onKoppint: (x, y, agyas) => { if (eszkoz === 'elem' && !igazit) { if (rajzoltElem) onPont([x, y], false); else if (elemTipus) elemLerak(x, y); else setElemKij(null); return; }
      if (eszkoz === 'rajz' && !igazit && !ujAgyas) onPont([x, y], false); else if (igazit) setIgazit((g) => ({ ...g, kiv: null })); else if (eszkoz === 'ultet' && varo) ultet(varo, x, y, agyas); else setKijelolt(null); },
    onLerak: (x, y, pid, agyas) => ultet(pid, x, y, agyas),
  };
  const varoNoveny = novenyek.find((p) => p.id === varo);
  const kt = kijelolt && aktualis(kijelolt);

  return (
    <div className="tervezo">
      <Terkep {...terkepProps} novenyek={novenyek} tovekDb={tovekDb} agyasokDb={agyasokDb} szerk={szerk} onNoveny={onNoveny} />
      <aside className="eszkoztar">
        {!(igazit || ((eszkoz === 'rajz' || eszkoz === 'elem') && rajzPiszkos)) && <div className="eszkozok">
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
          if (eszkoz === 'elem' && rajzoltElem && rajzPiszkos) return sav(`Új: ${TIPUSOK[elemTipus].nev}`, <>
            <button className="masod-gomb" onClick={rajzElvet}>Elvetés</button>
            <button className="fo-gomb kicsi" disabled={vazlat.length < (TIPUSOK[elemTipus].fajta === 'vonal' ? 2 : 3)} onClick={elemRajzMent}>Mentés</button></>);
          if (eszkoz === 'elem' && elemTipus && !rajzoltElem) return sav(`Lerakás: ${TIPUSOK[elemTipus].nev}`, <button className="masod-gomb" onClick={() => { setElemTipus(null); setElemKij(null); }}>✓ Kész</button>);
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
            <div className="tv-mezo">Növény hozzárendelése
              <NovenyKereso key={kt.id} novenyek={novenyek} katalogus={katalogus} ertek={kt.noveny} alapSzoveg={kt.uj ? 'Még nincs kiválasztva.' : kt.kod ? `A rajz kódja szerint (${kt.kod})` : 'Még nincs kiválasztva.'}
                onValaszt={(id, uj) => hozzarendel(id, uj)} onFelvesz={onFelvesz} />
            </div>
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

        {(eszkoz === 'rajz' || eszkoz === 'elem') && igazit && (
          <div className="tv-blokk">
            <div className="tv-cim">{igazit.elem ? igazit.nev : `${igazit.betu} ágyás`} formája · {igazit.pontok.length} pont</div>
            {!igazit.nyitott && <label className="tv-pipa"><input type="checkbox" checked={igazit.sima} onChange={(e) => setIgazit({ ...pillanatkep(igazit), sima: e.target.checked, valtozott: true })} /> lekerekített, ívelt forma</label>}
            <div className="tv-sor">
              <button className="masod-gomb" onClick={pontBeszur}>+ Pont</button>
              <button className="masod-gomb" disabled={igazit.kiv == null || igazit.pontok.length <= (igazit.nyitott ? 2 : 3)} onClick={pontTorol}>− Kijelölt pont</button>
            </div>
            <div className="small">Az új pont a kijelölt után kerül be (ha nincs kijelölt, a végére).</div>
          </div>
        )}

        {eszkoz === 'hatter' && (
          <div className="tv-blokk">
            <div className="tv-cim">Papírterv a térkép alatt</div>
            <label className="fo-gomb hatter-feltolt">📷 Fotó a papírtervről
              <input type="file" accept="image/*" onChange={(e) => { hatterFeltolt(e.target.files?.[0]); e.target.value = ''; }} hidden />
            </label>
            {hatterToltes && <div className="small">{hatterToltes}</div>}
            {hatterek.map((h) => (
              <div key={h.id} className={'tv-agyas' + (h.id === hatterKij ? ' on' : '')}>
                <img src={hatterKepek[h.id]} alt="" className="hatter-kiskep" onClick={() => setHatterKij(h.id)} />
                <span className="tv-agyas-nev" onClick={() => setHatterKij(h.id)}>{h.nev}</span>
                <button className="masod-gomb" onClick={() => vegrehajt([hatterLepes(h, { lathato: h.lathato === false })])} title="Látszik / rejtve">{h.lathato === false ? '🙈' : '👁'}</button>
                <button className="masod-gomb" onClick={() => { if (window.confirm('Törlöd ezt a papírtervet?')) { vegrehajt([hatterLepes(h, null)]); setHatterKij(null); } }} aria-label="Törlés">×</button>
              </div>))}
            {hatterAkt && (<>
              <div className="small">Húzd a képet a térképen a helyére (két ujjal közben nagyíthatsz). A méretet érdemes egy ismert hosszhoz igazítani, pl. a ház 11,62 m-es oldalához.</div>
              <label className="tv-mezo">Szélesség: {String(hatterAkt.szel.toFixed(1)).replace('.', ',')} m
                <input type="range" min="2" max="45" step="0.1" value={hatterAkt.szel} onChange={(e) => hatterElo({ szel: +e.target.value })} onPointerUp={hatterVeg} onKeyUp={hatterVeg} onTouchEnd={hatterVeg} /></label>
              <label className="tv-mezo">Elforgatás: {Math.round(hatterAkt.forg || 0)}°
                <input type="range" min="-180" max="180" step="0.5" value={hatterAkt.forg || 0} onChange={(e) => hatterElo({ forg: +e.target.value })} onPointerUp={hatterVeg} onKeyUp={hatterVeg} onTouchEnd={hatterVeg} /></label>
              <div className="tv-sor">
                <button className="masod-gomb" onClick={() => vegrehajt([hatterLepes(hatterAkt, { forg: ((hatterAkt.forg || 0) - 90 + 540) % 360 - 180 })])}>⟲ 90°</button>
                <button className="masod-gomb" onClick={() => vegrehajt([hatterLepes(hatterAkt, { forg: ((hatterAkt.forg || 0) + 90 + 540) % 360 - 180 })])}>⟳ 90°</button>
                <button className="masod-gomb" onClick={() => vegrehajt([hatterLepes(hatterAkt, { szel: Math.round(hatterAkt.szel * 0.98 * 100) / 100 })])}>− 2%</button>
                <button className="masod-gomb" onClick={() => vegrehajt([hatterLepes(hatterAkt, { szel: Math.round(hatterAkt.szel * 1.02 * 100) / 100 })])}>+ 2%</button>
              </div>
              <label className="tv-mezo">Átlátszóság
                <input type="range" min="0.1" max="1" step="0.05" value={hatterAkt.atl ?? 0.5} onChange={(e) => hatterElo({ atl: +e.target.value })} onPointerUp={hatterVeg} onKeyUp={hatterVeg} onTouchEnd={hatterVeg} /></label>
              <div className="small">Ha a helyén van, válts az Ágyások vagy a Kertelemek eszközre: a kép ott is látszik, így át tudod rajzolni. A 👁 gombbal elrejtheted.</div>
            </>)}
          </div>
        )}

        {eszkoz === 'elem' && !igazit && (elemAkt && !elemTipus ? (
          <div className="tv-blokk">
            <div className="tv-cim">{TIPUSOK[elemAkt.tipus].ikon} {elemNev(elemAkt)}{elemAkt.beepitett ? ' · a tervrajzról' : ''}</div>
            {ANYAGOK && (elemAkt.tipus === 'ut' || elemAkt.tipus === 'burkolat') && (
              <label className="tv-mezo">Anyag
                <select value={elemAkt.anyag || TIPUSOK[elemAkt.tipus].anyag} onChange={(e) => elemValtoz({ anyag: e.target.value })}>
                  {Object.entries(ANYAGOK).map(([k, a]) => <option key={k} value={k}>{a.nev}</option>)}
                </select></label>)}
            {fajtaja(elemAkt) === 'vonal' && (
              <label className="tv-mezo">Szélesség
                <select value={elemAkt.szel ?? TIPUSOK[elemAkt.tipus].szel} onChange={(e) => elemValtoz({ szel: +e.target.value })}>
                  {[...new Set([...SZELESSEGEK, elemAkt.szel ?? TIPUSOK[elemAkt.tipus].szel])].sort((a, b) => a - b).map((v) => <option key={v} value={v}>{v < 1 ? `${Math.round(v * 100)} cm` : `${String(v).replace('.', ',')} m`}</option>)}
                </select></label>)}
            {fajtaja(elemAkt) === 'pont' && (<>
              <label className="tv-mezo">{elemAkt.tipus === 'pad' ? 'Hossz' : 'Méret'}
                <select value={elemAkt.meret ?? TIPUSOK[elemAkt.tipus].meret} onChange={(e) => elemValtoz({ meret: +e.target.value })}>
                  {[...new Set([...MERETEK, elemAkt.meret ?? TIPUSOK[elemAkt.tipus].meret])].sort((a, b) => a - b).map((v) => <option key={v} value={v}>{v < 1 ? `${Math.round(v * 100)} cm` : `${String(v).replace('.', ',')} m`}</option>)}
                </select></label>
              <div className="tv-sor"><span className="small">Forgatás</span>
                <button className="masod-gomb" onClick={() => elemValtoz({ forg: ((elemAkt.forg || 0) + 345) % 360 })}>⟲ 15°</button>
                <button className="masod-gomb" onClick={() => elemValtoz({ forg: ((elemAkt.forg || 0) + 15) % 360 })}>⟳ 15°</button></div>
            </>)}
            {elemAkt.pontok && <button className="masod-gomb" onClick={elemIgazitKezd}>Forma igazítása (pontonként)</button>}
            <div className="small">Áthelyezéshez fogd meg és húzd a térképen.</div>
            <div className="tv-sor"><button className="masod-gomb" onClick={() => setElemKij(null)}>✕ Bezár</button><button className="masod-gomb torles" onClick={kijeloltElemTorol}>Törlés</button></div>
          </div>
        ) : (
          <div className="tv-blokk">
            {rajzoltElem ? <div className="small">{TIPUSOK[elemTipus].nev}: koppints a térképen a pontokra ({TIPUSOK[elemTipus].fajta === 'vonal' ? 'legalább 2' : 'legalább 3'}), majd Mentés. {vazlat.length ? `${vazlat.length} pont` : ''}</div>
              : elemTipus ? <div className="small">Koppints a térképre, ahová a(z) {TIPUSOK[elemTipus].nev.toLowerCase()} kerüljön. Többször is lehet.</div>
              : <div className="small">Válassz, mit teszel a kertbe:</div>}
            {CSOPORTOK.map(([cim, f]) => (
              <div key={f} className="elem-csoport"><div className="tv-cim">{cim}</div>
                <div className="elem-paletta">
                  {Object.entries(TIPUSOK).filter(([, t]) => t.fajta === f).map(([k, t]) => (
                    <button key={k} className={'elem-gomb' + (elemTipus === k ? ' on' : '')} onClick={() => ved(() => { rajzElvet(); setElemKij(null); setElemTipus(elemTipus === k ? null : k); })}>
                      <span>{t.ikon}</span>{t.nev}</button>))}
                </div></div>))}
            {elemTipus && TIPUSOK[elemTipus].fajta !== 'pont' && <label className="tv-pipa"><input type="checkbox" checked={szabadkezi} onChange={(e) => setSzabadkezi(e.target.checked)} /> szabadkézi rajz</label>}
            <div className="small">Az elemek a térképen a „Kertelemek” gombbal ki-be kapcsolhatók.</div>
          </div>
        ))}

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
