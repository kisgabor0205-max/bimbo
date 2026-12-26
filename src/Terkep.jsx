import { createElement, useEffect, useMemo, useRef, useState } from 'react';
import { TELEK, ELEMEK, AGYASOK, FAK, TER_B, KAVICS_B, AKNA, C_TOVEK, C_FAK, EGYEB_TOVEK, PAD_A, LEPCSO, BEJARAT, zonaKod, toNovenyei, rovidKod, sajatUt, kozeppont, pontBent, simaZart, agyasReszek, reszKulcs } from './kert.js';
import { kertelemLista, TIPUSOK, ANYAGOK, fajtaja, vonalUt, pontRajz } from './kertelemek.js';

const H = TELEK.mely;
const ty = (y) => H - y; // szöveg-koordináta a megfordított térképhez
const TELJES = [-3.2, -2.2, 26.4, 39.6];
const HONAPBAN = ['januárban', 'februárban', 'márciusban', 'áprilisban', 'májusban', 'júniusban', 'júliusban', 'augusztusban', 'szeptemberben', 'októberben', 'novemberben', 'decemberben'];
const HONAP = ['jan', 'feb', 'márc', 'ápr', 'máj', 'jún', 'júl', 'aug', 'szept', 'okt', 'nov', 'dec'];

function agyasKeret(id, sajat) {
  const k = { A: [-0.2, 22.4, 9.8, 10.6], B: [12.2, 30.3, 8.2, 4.8], C: [0.9, 18.1, 8.6, 3.4] }[id];
  if (k) return k;
  const b = sajat.find((x) => x.betu === id); if (!b) return TELJES;
  const xs = b.pontok.map((p) => p[0]), ys = b.pontok.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const w = Math.max(x1 - x0, 3) + 2, h = Math.max(y1 - y0, 2) + 2;
  return [(x0 + x1) / 2 - w / 2, H - (y0 + y1) / 2 - h / 2, w, h];
}
const zonaSzin = (z) => (z === 'magas' || z === 'fa' ? 'var(--high)' : z === 'kozep' ? 'var(--mid)' : 'var(--low)');

export default function Terkep({ novenyek, honap, setHonap, reteg, setReteg, kivalasztott, onNoveny, agyas, setAgyas, tovekDb = [], agyasokDb = [], kertelemekDb = [], szerk = null, onAjanlo, onFa, onNyomtat, nyomtat = false }) {
  // elforgatott nézet (fekvő képernyőn jobban kitölti a helyet): a teljes rajz −90°-kal elfordul, a feliratok állva maradnak
  const [forg, setForg] = useState(() => { if (nyomtat) return false; try { const m = localStorage.getItem('terkepForg'); if (m != null) return m === '1'; } catch { /* */ } return window.innerWidth >= 900 && window.innerWidth > window.innerHeight * 1.15; });
  const RB = (b, f = forg) => (f ? [b[1], -b[0] - b[2], b[3], b[2]] : b);
  const TELJ = useMemo(() => RB(TELJES), [forg]); // eslint-disable-line react-hooks/exhaustive-deps
  const [vb, setVbAll] = useState(() => RB(nyomtat && agyas ? agyasKeret(agyas, agyasokDb) : TELJES));
  // mozgatás/nagyítás közben a nézetet közvetlenül a rajzon frissítjük (képkockánként egyszer),
  // a React-újrarajzolás csak a mozdulat végén fut – így nem akad a térkép
  const vbRef = useRef(vb);
  const keret = useRef(null); const csend = useRef(null);
  const setVb = (f) => setVbAll((v) => { const n = typeof f === 'function' ? f(v) : f; vbRef.current = n; return n; });
  const elonezet = (f) => {
    const n = typeof f === 'function' ? f(vbRef.current) : f; vbRef.current = n;
    const el = svg.current; if (!el) return;
    if (!keret.current) keret.current = requestAnimationFrame(() => { keret.current = null; el.setAttribute('viewBox', vbRef.current.join(' ')); el.classList.add('mozog'); });
    clearTimeout(csend.current);
    csend.current = setTimeout(() => { el.classList.remove('mozog'); setVbAll(vbRef.current); }, 140);
  };
  useEffect(() => () => { clearTimeout(csend.current); cancelAnimationFrame(keret.current); }, []);
  const [lomb, setLomb] = useState(() => { try { return localStorage.getItem('lomb') !== '0'; } catch { return true; } });
  const [elemLat, setElemLat] = useState(() => { try { return localStorage.getItem('kertelemek') !== '0'; } catch { return true; } });
  const elemValt = () => setElemLat((v) => { try { localStorage.setItem('kertelemek', v ? '0' : '1'); } catch { /* */ } return !v; });
  const lombValt = () => setLomb((v) => { try { localStorage.setItem('lomb', v ? '0' : '1'); } catch { /* */ } return !v; });
  const svg = useRef(null);
  const drag = useRef(null);
  const pointers = useRef(new Map());
  const huz = useRef(null); // tő húzása (szerkesztő mód)
  const rajz = useRef(null); // ágyás rajzolása
  const [huzPoz, setHuzPoz] = useState(null);
  const utak = useRef(new Map());
  const kerek = (v) => Math.round(v * 100) / 100;
  const novById = useMemo(() => Object.fromEntries(novenyek.map((p) => [p.id, p])), [novenyek]);

  // a tervezőben módosított / új tövek
  const felul = useMemo(() => Object.fromEntries(tovekDb.filter((t) => t.alap).map((t) => [t.alap, t])), [tovekDb]);
  const hely = (t) => {
    const o = felul[t.id];
    const v = o ? { ...t, x: o.x ?? t.x, y: o.y ?? t.y, rejtett: o.rejtett, noveny: o.noveny || null } : t;
    return huzPoz?.id === t.id ? { ...v, x: huzPoz.x, y: huzPoz.y } : v;
  };
  const cTovek = C_TOVEK.map(hely).filter((t) => !t.rejtett);
  const cFak = C_FAK.map(hely).filter((t) => !t.rejtett);
  const egyeb = EGYEB_TOVEK.map(hely).filter((t) => !t.rejtett);
  const ujTovek = tovekDb.filter((t) => !t.alap && !t.rejtett).map((t) => (huzPoz?.id === t.id ? { ...t, x: huzPoz.x, y: huzPoz.y } : t));
  const felulAgyas = Object.fromEntries(agyasokDb.filter((b) => b.felulir).map((b) => [reszKulcs(b), b]));
  const szerkKulcs = szerk?.igazit?.kulcs;
  const sajatok = agyasokDb.filter((b) => !b.felulir);
  const elemMod = szerk?.eszkoz === 'elem';
  const kertelemek = (elemLat || elemMod ? kertelemLista(kertelemekDb) : [])
    .filter((e) => szerkKulcs !== 'elem:' + e.id)
    .map((e) => (huzPoz?.elem && huzPoz.id === e.id ? (e.pontok ? { ...e, pontok: e.pontok.map(([x, y]) => [kerek(x + huzPoz.dx), kerek(y + huzPoz.dy)]) } : { ...e, x: kerek(e.x + huzPoz.dx), y: kerek(e.y + huzPoz.dy) }) : e));
  const minden = [...AGYASOK.map((a) => ({ id: a.id, nev: a.nev, leiras: a.leiras })), ...sajatok.map((b) => ({ id: b.betu, nev: b.nev, leiras: b.leiras || 'Saját rajzolású ágyás a Tervezőből.' }))];

  useEffect(() => {
    if (!szerkKulcs || !svg.current) return;
    const pts = szerk.igazit.pontok; const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const r = svg.current.getBoundingClientRect(); const asp = forg ? r.width / r.height || 1 : r.height / r.width || 1;
    let w = Math.max(x1 - x0, 2.5) + 2.5, h = Math.max(y1 - y0, 2.5) + 2.5;
    if (h / w > asp) w = h / asp; else h = w * asp;
    setVb(RB([(x0 + x1) / 2 - w / 2, H - (y0 + y1) / 2 - h / 2, w, h]));
  }, [szerkKulcs]); // eslint-disable-line react-hooks/exhaustive-deps
  const faAdat = (t) => { const o = felul[t.id]; return o ? { ...t, nev: o.nev || t.nev, latin: o.latin, noveny: o.noveny || null, faFelul: o } : t; };
  const klikFa = (fn) => (e) => { if (drag.current?.moved) return; e.stopPropagation(); fn(); };
  const telek = (e) => { const [lx, ly] = toLocal(e); const [u, v] = forg ? [-ly, lx] : [lx, ly]; return [u, H - v]; };
  const agyasNal = (x, y) => {
    for (const b of agyasokDb) if (pontBent([x, y], b.pontok)) return b.betu;
    for (const [k, el] of utak.current) {
      try { if (el.isPointInFill(new DOMPoint(x, y))) return k.split(':')[0]; } catch { /* régi böngésző */ }
    }
    return null;
  };

  const tovNov = (t) => toNovenyei(t, novenyek);
  const megy = (id) => { setAgyas(id); setVb(RB(id ? agyasKeret(id, agyasokDb) : TELJES)); };
  const forgValt = () => { const f = !forg; try { localStorage.setItem('terkepForg', f ? '1' : '0'); } catch { /* */ } setForg(f); setVb(RB(agyas ? agyasKeret(agyas, agyasokDb) : TELJES, f)); };

  // képernyő → térkép-koordináta; a „meet” illesztés miatti üres sávokat is figyelembe veszi
  const upp = (v) => { const r = svg.current.getBoundingClientRect(); return Math.max(v[2] / r.width, v[3] / r.height); };
  const toLocal = (e) => {
    const v = vbRef.current; const r = svg.current.getBoundingClientRect(); const u = upp(v);
    return [v[0] + v[2] / 2 + (e.clientX - (r.left + r.width / 2)) * u, v[1] + v[3] / 2 + (e.clientY - (r.top + r.height / 2)) * u];
  };
  const zoomV = ([x, y, w, h], k, c) => {
    const cx = c ? c[0] : x + w / 2, cy = c ? c[1] : y + h / 2;
    const nw = Math.min(Math.max(w * k, 2.5), 40), nh = nw * (h / w);
    return [cx - (cx - x) * (nw / w), cy - (cy - y) * (nh / h), nw, nh];
  };
  const zoom = (k, c) => setVb((v) => zoomV(v, k, c));
  const zoomElo = (k, c) => elonezet((v) => zoomV(v, k, c));
  // trackpad: kétujjas húzás = mozgatás, csippentés (ctrl) = nagyítás; egérgörgő = nagyítás
  const onWheel = (e) => {
    const egerGorgo = e.deltaMode === 1 || (e.deltaX === 0 && Number.isInteger(e.deltaY) && Math.abs(e.deltaY) >= 50);
    if (e.ctrlKey || e.metaKey || egerGorgo) {
      const d = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      zoomElo(Math.exp(Math.max(-0.5, Math.min(0.5, d * (e.ctrlKey && !egerGorgo ? 0.012 : 0.003)))), toLocal(e));
    } else {
      elonezet((v) => { const u = upp(v); return [v[0] + e.deltaX * u, v[1] + e.deltaY * u, v[2], v[3]]; });
    }
  };
  const wheelRef = useRef(null); wheelRef.current = onWheel;
  useEffect(() => { // nem passzív figyelő, hogy a csippentés ne az egész oldalt nagyítsa
    const el = svg.current; if (!el) return;
    const h = (e) => { e.preventDefault(); wheelRef.current(e); };
    el.addEventListener('wheel', h, { passive: false });
    return () => el.removeEventListener('wheel', h);
  }, []);
  const megszakit = () => { if (rajz.current?.moved) szerk?.onPont(null, false); huz.current = null; rajz.current = null; drag.current = null; setHuzPoz(null); };
  const onDown = (e) => {
    pointers.current.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointers.current.size > 1) { megszakit(); return; }
    if ((szerk?.eszkoz === 'rajz' || szerk?.elemRajz) && (szerk.szabadkezi || e.pointerType === 'pen')) {
      try { svg.current.setPointerCapture(e.pointerId); } catch { /* */ } const p = telek(e); rajz.current = { start: p, last: null, x: e.clientX, y: e.clientY }; return; }
    drag.current = { x: e.clientX, y: e.clientY, vb: vbRef.current, id: e.pointerId };
  };
  const fogasLe = (i) => (e) => {
    e.stopPropagation();
    pointers.current.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointers.current.size > 1) { megszakit(); return; }
    try { svg.current.setPointerCapture(e.pointerId); } catch { /* */ }
    huz.current = { fogas: i, x: e.clientX, y: e.clientY, moved: false };
  };
  const toLe = (t) => (e) => {
    if (!szerk || szerk.eszkoz !== 'valaszt') return;
    e.stopPropagation();
    pointers.current.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointers.current.size > 1) { megszakit(); return; }
    try { svg.current.setPointerCapture(e.pointerId); } catch { /* */ }
    const [px, py] = telek(e);
    huz.current = { t, dx: t.x - px, dy: t.y - py, x: e.clientX, y: e.clientY, moved: false, pos: null };
  };
  const elemLe = (el) => (e) => {
    if (!elemMod || szerk.elemTipus) return; // lerakás / rajzolás közben a térképre koppintunk, nem az elemre
    e.stopPropagation();
    pointers.current.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointers.current.size > 1) { megszakit(); return; }
    try { svg.current.setPointerCapture(e.pointerId); } catch { /* */ }
    huz.current = { el, start: telek(e), x: e.clientX, y: e.clientY, moved: false, pos: null };
  };
  const hatterMod = szerk?.eszkoz === 'hatter';
  const hatterLe = (hk) => (e) => {
    if (!hatterMod) return;
    e.stopPropagation();
    pointers.current.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointers.current.size > 1) { megszakit(); return; }
    try { svg.current.setPointerCapture(e.pointerId); } catch { /* */ }
    huz.current = { hk, start: telek(e), x: e.clientX, y: e.clientY, moved: false, pos: null };
  };
  const onMove = (e) => {
    if (!pointers.current.has(e.pointerId)) return;
    const prev = [...pointers.current.values()];
    pointers.current.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointers.current.size === 2) {
      const now = [...pointers.current.values()];
      const d0 = Math.hypot(prev[0][0] - prev[1][0], prev[0][1] - prev[1][1]);
      const d1 = Math.hypot(now[0][0] - now[1][0], now[0][1] - now[1][1]);
      const r = svg.current.getBoundingClientRect();
      const m0 = [(prev[0][0] + prev[1][0]) / 2, (prev[0][1] + prev[1][1]) / 2], m1 = [(now[0][0] + now[1][0]) / 2, (now[0][1] + now[1][1]) / 2];
      const c = toLocal({ clientX: m1[0], clientY: m1[1] });
      elonezet((v) => {
        const z = d0 > 0 && d1 > 0 ? zoomV(v, d0 / d1, c) : v;
        const u = Math.max(z[2] / r.width, z[3] / r.height);
        return [z[0] - (m1[0] - m0[0]) * u, z[1] - (m1[1] - m0[1]) * u, z[2], z[3]];
      });
      return;
    }
    if (huz.current) {
      const h = huz.current;
      if (!h.moved && Math.hypot(e.clientX - h.x, e.clientY - h.y) < 5) return;
      h.moved = true;
      const [px, py] = telek(e);
      if (h.fogas != null) { if (!h.kezdve) { h.kezdve = true; szerk.onFogasKezd?.(); } szerk.onFogasHuz(h.fogas, kerek(px), kerek(py)); return; }
      if (h.el) { h.pos = { elem: true, id: h.el.id, dx: kerek(px - h.start[0]), dy: kerek(py - h.start[1]) }; setHuzPoz(h.pos); return; }
      if (h.hk) { h.pos = { hatter: true, id: h.hk.id, dx: kerek(px - h.start[0]), dy: kerek(py - h.start[1]) }; setHuzPoz(h.pos); return; }
      h.pos = { id: h.t.id, x: kerek(px + h.dx), y: kerek(py + h.dy) };
      setHuzPoz(h.pos);
      return;
    }
    if (rajz.current) {
      const R = rajz.current;
      if (!R.moved && Math.hypot(e.clientX - R.x, e.clientY - R.y) < 6) return;
      if (!R.moved) { R.moved = true; szerk.onPont([kerek(R.start[0]), kerek(R.start[1])], true); R.last = R.start; }
      const p = telek(e);
      if (Math.hypot(p[0] - R.last[0], p[1] - R.last[1]) > 0.2) { szerk.onPont([kerek(p[0]), kerek(p[1])], true); R.last = p; }
      return;
    }
    if (!drag.current) return;
    const u = upp(drag.current.vb);
    const dx = (e.clientX - drag.current.x) * u, dy = (e.clientY - drag.current.y) * u;
    if (Math.abs(dx) + Math.abs(dy) > 0.02) {
      if (!drag.current.moved) { try { svg.current.setPointerCapture(drag.current.id); } catch { /* */ } }
      drag.current.moved = true; const o = drag.current.vb; elonezet([o[0] - dx, o[1] - dy, o[2], o[3]]);
    }
  };
  const onUp = (e) => {
    const egy = pointers.current.size === 1;
    pointers.current.delete(e.pointerId);
    if (!egy) return;
    if (huz.current) {
      const h = huz.current; huz.current = null;
      if (h.fogas != null) { if (!h.moved) szerk.onFogasValaszt(h.fogas); return; }
      if (h.el) { if (h.moved && h.pos) szerk.onElemHuz(h.el, h.pos.dx, h.pos.dy); else szerk.onElemValaszt(h.el); setHuzPoz(null); return; }
      if (h.hk) { if (h.moved && h.pos) szerk.onHatterHuz(h.hk, h.pos.dx, h.pos.dy); else szerk.onHatterValaszt?.(h.hk); setHuzPoz(null); return; }
      if (h.moved && h.pos) { szerk.onToHuz(h.t, h.pos.x, h.pos.y, agyasNal(h.pos.x, h.pos.y)); setHuzPoz(null); }
      else szerk.onToValaszt(h.t);
      return;
    }
    if (rajz.current) {
      const R = rajz.current; rajz.current = null;
      if (!R.moved) szerk.onPont([kerek(R.start[0]), kerek(R.start[1])], false);
      else szerk.onPont(null, false); // vonás vége
      return;
    }
    if (szerk && drag.current && !drag.current.moved && e.type === 'pointerup') {
      const [x, y] = telek(e); szerk.onKoppint(kerek(x), kerek(y), agyasNal(x, y));
    }
    drag.current = null;
  };
  const onDrop = (e) => {
    if (!szerk) return; e.preventDefault();
    const id = e.dataTransfer.getData('text/plain'); if (!id) return;
    const [x, y] = telek(e); szerk.onLerak(kerek(x), kerek(y), id, agyasNal(x, y));
  };

  const viragzik = (lista) => lista?.some((p) => p.honapok?.includes(honap));
  const szinFor = (ref, z) => {
    const zs = z === 'magas' ? 'var(--high)' : z === 'kozep' ? 'var(--mid)' : 'var(--low)';
    if (reteg === 'magassag') return zs;
    const l = ref || []; return l.find((p) => p.szin)?.szin || zs;
  };
  const klik = (fn) => (szerk ? undefined : (e) => { if (drag.current?.moved) return; e.stopPropagation(); fn(); });
  const szel = forg ? vb[3] : vb[2];
  const reszlet = szel < 16;
  // --- méretezés a Tervezőben: a pont távolsága a két legközelebbi kerítéstől, és a szakaszhosszak ---
  const mertPont = (() => {
    if (!szerk) return null;
    if (huzPoz && !huzPoz.elem) return [huzPoz.x, huzPoz.y];
    if (huzPoz?.elem) { const e = kertelemLista(kertelemekDb).find((x) => x.id === huzPoz.id); return e && e.x != null ? [kerek(e.x + huzPoz.dx), kerek(e.y + huzPoz.dy)] : null; }
    if (szerk.igazit && szerk.igazit.kiv != null) return szerk.igazit.pontok[szerk.igazit.kiv];
    if (szerk.vazlat?.length) return szerk.vazlat[szerk.vazlat.length - 1];
    if (szerk.kijelolt) { const t = [...cTovek, ...cFak, ...egyeb, ...ujTovek].find((x) => x.id === szerk.kijelolt); if (t) return [t.x, t.y]; }
    if (szerk.kijeloltElem) { const e = kertelemek.find((x) => x.id === szerk.kijeloltElem); if (e && e.x != null) return [e.x, e.y]; }
    return null;
  })();
  const kerites = mertPont && (() => {
    const [x, y] = mertPont; if (x < 0 || x > 20 || y < 0 || y > 35) return null;
    const kx = x <= 10 ? { v: 0, d: x, nev: 'közút' } : { v: 20, d: 20 - x, nev: 'szomszéd' };
    const ky = y <= 17.5 ? { v: 0, d: y, nev: 'utca' } : { v: 35, d: 35 - y, nev: 'hátsó kerítés' };
    return { x, y, kx, ky };
  })();
  const m = (v) => (v < 1 ? `${Math.round(v * 100)} cm` : `${v.toFixed(2).replace('.', ',')} m`);
  const elek = (() => {
    if (!szerk) return [];
    const pts = szerk.igazit?.pontok || szerk.vazlat; if (!pts || pts.length < 2) return [];
    const nyitott = szerk.igazit ? szerk.igazit.nyitott : szerk.vazlatNyitott || pts.length < 3 || !szerk.igazit;
    const out = [];
    const n = nyitott ? pts.length - 1 : pts.length;
    for (let i = 0; i < n; i++) {
      if (szerk.igazit && pts.length > 24 && szerk.igazit.kiv != null && i !== szerk.igazit.kiv && (i + 1) % pts.length !== szerk.igazit.kiv) continue;
      const a = pts[i], b = pts[(i + 1) % pts.length]; const h = Math.hypot(b[0] - a[0], b[1] - a[1]); if (h < 0.15) continue;
      out.push({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, h });
    }
    return out;
  })();
  const k = Math.max(szel / TELJES[2], 0.3);
  const sw = (x) => x * k;
  const fs = (x) => ({ fontSize: x * k });

  return (
    <div className={"terkep" + (nyomtat ? " nyomtat" : "")}>
      <div className="terkep-fej">
        <div>
          <div className="h">{szerk ? 'Tervező' : agyas ? `${agyas} – ${minden.find((a) => a.id === agyas)?.nev || ''}` : 'A teljes kert'}</div>
          <div className="hs">{szerk ? szerk.sugo : agyas ? minden.find((a) => a.id === agyas)?.leiras : 'Környe, Bajcsy-Zsilinszky u. 18. · 20 × 35 m · koppints egy ágyásra'}</div>
        </div>
        <div className="chips">
          {[['virag', 'Virágszín'], ['magassag', 'Magasság']].map(([k, n]) => (
            <button key={k} className={reteg === k ? 'on' : ''} onClick={() => setReteg(k)} disabled={k === 'nap'} title={k === 'nap' ? 'Hamarosan' : ''}>{n}</button>
          ))}
          <button className={lomb ? 'on' : ''} onClick={lombValt} aria-pressed={lomb}>Lombkorona</button>
          <button className={elemLat ? 'on' : ''} onClick={elemValt} aria-pressed={elemLat}>Kertelemek</button>
          {!nyomtat && <button onClick={forgValt} title="A rajz elforgatása (fekvő képernyőn nagyobb)">↻ {forg ? 'Álló nézet' : 'Fekvő nézet'}</button>}
          {agyas && !szerk && onNyomtat && <button className="ajanlo-gomb" onClick={() => onNyomtat(agyas, minden.find((a) => a.id === agyas)?.nev)}>🖨 Nyomtatás</button>}
          {agyas && !szerk && onAjanlo && <button className="ajanlo-gomb" onClick={() => onAjanlo(agyas, minden.find((a) => a.id === agyas)?.nev)}>💡 Ajánló ehhez az ágyáshoz</button>}
        </div>
      </div>

      <div className="vaszon">
        <svg ref={svg} viewBox={vb.join(' ')} preserveAspectRatio="xMidYMid meet"
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={(e) => { pointers.current.delete(e.pointerId); megszakit(); }}
          onDragOver={(e) => szerk && e.preventDefault()} onDrop={onDrop} className={(szerk ? 'szerk-' + szerk.eszkoz : '') + (forg ? ' forgatva' : '')}>
          <defs>
            <filter id="ceruza" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="2.2" numOctaves="2" seed="3" /><feDisplacementMap in="SourceGraphic" scale="0.07" /></filter>
            <filter id="akvarell" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="3" seed="9" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="0.32" result="d" /><feGaussianBlur in="d" stdDeviation="0.035" /></filter>
            <pattern id="racs" width="1" height="1" patternUnits="userSpaceOnUse"><path d="M1 0 L0 0 0 1" fill="none" stroke="var(--ink)" strokeOpacity=".06" strokeWidth=".02" /></pattern>
            <pattern id="kavicsm" width=".5" height=".5" patternUnits="userSpaceOnUse"><circle cx=".12" cy=".14" r=".05" fill="var(--soft)" fillOpacity=".25" /><circle cx=".36" cy=".38" r=".04" fill="var(--soft)" fillOpacity=".2" /></pattern>
          </defs>
          <rect x="-50" y="-50" width="140" height="140" fill="var(--paper)" />
          <rect x="-50" y="-50" width="140" height="140" fill="url(#racs)" />
          <g transform={forg ? 'rotate(-90)' : undefined}>

          <g transform={`translate(0 ${H}) scale(1 -1)`}>
            {/* utak */}
            <rect x="-3.2" y="-30" width="3" height="80" fill="var(--side)" />
            <rect x="-30" y="-3.2" width="80" height="3" fill="var(--side)" />
            {/* telek */}
            <rect x="0" y="0" width="20" height="35" fill="var(--low)" fillOpacity=".22" filter="url(#akvarell)" />
            <rect x="0" y="0" width="20" height="35" fill="none" stroke="var(--acc)" strokeWidth={sw(.09)} strokeDasharray={`${sw(.5)} ${sw(.25)}`} filter="url(#ceruza)" />
            {kertelemek.filter((e) => fajtaja(e) === 'felulet').map((e) => {
              const d = e.sima ?? TIPUSOK[e.tipus].sima ? simaZart(e.pontok, 0.5) : vonalUt(e.pontok) + ' Z';
              const a = ANYAGOK[e.anyag || TIPUSOK[e.tipus].anyag];
              const st = e.tipus === 'to' ? { fill: '#bcd8e6', stroke: '#6f9db5' } : e.tipus === 'gyep' ? { fill: 'var(--low)', fillOpacity: 0.45, stroke: 'none' } : { fill: a?.fill || 'var(--side)', stroke: 'var(--soft)' };
              return (
                <g key={e.id} className={elemMod ? 'kertelem' : ''} pointerEvents={elemMod ? undefined : 'none'} onPointerDown={elemLe(e)}>
                  <path d={d} {...st} strokeWidth={sw(.04)} />
                  {a?.minta && e.tipus === 'burkolat' && <path d={d} fill="url(#kavicsm)" />}
                </g>);
            })}
            {kertelemek.filter((e) => fajtaja(e) === 'vonal').map((e) => {
              const d = vonalUt(e.pontok); const w = e.szel ?? TIPUSOK[e.tipus].szel; const a = ANYAGOK[e.anyag || TIPUSOK[e.tipus].anyag];
              return (
                <g key={e.id} className={elemMod ? 'kertelem' : ''} pointerEvents={elemMod ? undefined : 'none'} onPointerDown={elemLe(e)}>
                  {elemMod && <path d={d} fill="none" stroke="transparent" strokeWidth={Math.max(w, 0.6)} />}
                  {e.tipus === 'ut' ? (<>
                    <path d={d} fill="none" stroke="var(--soft)" strokeWidth={w + 0.08} strokeLinejoin="round" filter="url(#ceruza)" />
                    <path d={d} fill="none" stroke={a?.fill || 'var(--side)'} strokeWidth={w} strokeLinejoin="round" />
                    {a?.minta && <path d={d} fill="none" stroke="url(#kavicsm)" strokeWidth={w} strokeLinejoin="round" />}
                  </>) : e.tipus === 'kerites'
                    ? <path d={d} fill="none" stroke="var(--ink)" strokeWidth={w} strokeDasharray=".25 .1" strokeLinecap="round" />
                    : <path d={d} fill="none" stroke="#9b8f80" strokeWidth={w} strokeLinejoin="round" strokeLinecap="round" />}
                </g>);
            })}
            <path d={ELEMEK.terasz} fill="var(--side)" stroke="var(--soft)" strokeWidth={sw(.04)} filter="url(#ceruza)" />
            <path d={ELEMEK.haz} fill="var(--mid)" fillOpacity=".55" filter="url(#akvarell)" />
            <path d={ELEMEK.haz} fill="none" stroke="var(--ink)" strokeWidth={sw(.09)} filter="url(#ceruza)" />
            <path d={'M' + LEPCSO.map((q) => q.join(' ')).join(' L') + ' Z'} fill="var(--side)" stroke="var(--ink)" strokeWidth={sw(.04)} />
            {/* bejárat: ajtó a falban + nyíl befelé */}
            <line x1={BEJARAT.x} y1={BEJARAT.y1} x2={BEJARAT.x} y2={BEJARAT.y2} stroke="var(--acc)" strokeWidth={sw(.22)} strokeLinecap="round" />
            <path d={`M${BEJARAT.x - 0.95} ${(BEJARAT.y1 + BEJARAT.y2) / 2 - 0.32} L${BEJARAT.x - 0.95} ${(BEJARAT.y1 + BEJARAT.y2) / 2 + 0.32} L${BEJARAT.x - 0.35} ${(BEJARAT.y1 + BEJARAT.y2) / 2} Z`} fill="var(--acc)" />
            <path d={ELEMEK.garazs} fill="var(--mid)" fillOpacity=".35" stroke="var(--ink)" strokeWidth={sw(.06)} filter="url(#ceruza)" />
            <path d={ELEMEK.garazs2} fill="var(--mid)" fillOpacity=".25" stroke="var(--ink)" strokeWidth={sw(.06)} filter="url(#ceruza)" />
            <path d={ELEMEK.pince} fill="var(--side)" stroke="var(--ink)" strokeWidth={sw(.04)} />
            {[0.25, 0.5, 0.75, 1.0, 1.25, 1.5].map((d) => <line key={d} x1={9.7} y1={12.25 - d} x2={11.89} y2={12.25 - d} stroke="var(--ink)" strokeOpacity=".45" strokeWidth={sw(.025)} />)}

            <path d={KAVICS_B} fill="var(--side)" /><path d={KAVICS_B} fill="url(#kavicsm)" />
            {/* ágyások */}
            {AGYASOK.map((a) => (
              <g key={a.id} className={'agyas' + (agyas === a.id ? ' akt' : '')} onClick={klik(() => megy(a.id))}>
                {agyasReszek(a).map((r) => {
                  const k = a.id + ':' + r.kulcs; if (szerkKulcs === k) return null;
                  const d = felulAgyas[k] ? sajatUt(felulAgyas[k]) : r.d;
                  return r.magas ? (
                    <g key={r.kulcs}>
                      <path d={d} fill="var(--low)" fillOpacity=".8" />
                      <path d={d} fill="none" stroke="var(--ink)" strokeWidth={sw(.11)} filter="url(#ceruza)" />
                    </g>
                  ) : (
                    <g key={r.kulcs}>
                      <path ref={(el) => { if (el) utak.current.set(k, el); else utak.current.delete(k); }} d={d} fill="var(--acc2)" fillOpacity={agyas === a.id ? 0.3 : 0.45} filter="url(#akvarell)" />
                      <path d={d} fill="none" stroke="var(--ink)" strokeWidth={sw(.07)} filter="url(#ceruza)" />
                    </g>
                  );
                })}
              </g>
            ))}

            {sajatok.filter((b) => szerkKulcs !== 'sajat:' + b.betu).map((b) => (
              <g key={b.id} className={'agyas' + (agyas === b.betu ? ' akt' : '')} onClick={klik(() => megy(b.betu))}>
                <path d={sajatUt(b)} fill="var(--acc2)" fillOpacity={agyas === b.betu ? 0.3 : 0.45} filter="url(#akvarell)" />
                <path d={sajatUt(b)} fill="none" stroke="var(--ink)" strokeWidth={sw(.07)} filter="url(#ceruza)" />
              </g>
            ))}

            {/* a csobogó körüli kövezett tér a fák alatt, hogy a lomb rálógjon */}
            <circle cx={TER_B.x} cy={TER_B.y} r={TER_B.r} fill="var(--side)" stroke="var(--soft)" strokeWidth=".03" />

            {/* fák */}
            {FAK.map((t0) => { const t = faAdat(t0); return (
              <g key={t.id} opacity={agyas && agyas !== (t0.agyas || 'A') ? 0.55 : 1}>
                {lomb ? (<>
                <circle cx={t.x} cy={t.y} r={t.r} fill={t.szin} fillOpacity={t.tipus === 'orokzold' ? 0.4 : 0.28} filter="url(#akvarell)" pointerEvents="none" />
                <circle cx={t.x} cy={t.y} r={t.r} fill="none" stroke="var(--ink)" strokeWidth={sw(.05)} strokeDasharray={`${sw(.18)} ${sw(.12)}`} filter="url(#ceruza)" pointerEvents="none" />
                </>) : <circle cx={t.x} cy={t.y} r={0.18} fill={t.szin} stroke="var(--ink)" strokeWidth={sw(.04)} pointerEvents="none" />}
                {lomb && [0, 1, 2, 3, 4, 5].map((k) => (
                  <line key={k} x1={t.x} y1={t.y} x2={t.x + Math.cos(k * 1.047) * t.r * 0.7} y2={t.y + Math.sin(k * 1.047) * t.r * 0.7} stroke="var(--ink)" strokeOpacity=".35" strokeWidth=".035" pointerEvents="none" />
                ))}
                {onFa && !szerk && <circle className="fa-torzs" cx={t.x} cy={t.y} r={Math.max(0.3, Math.min(t.r * 0.35, 0.6))} fill="var(--paper)" fillOpacity=".01" stroke="none" onClick={klikFa(() => onFa(t))} />}
                {onFa && <circle cx={t.x} cy={t.y} r={0.12} fill={t.nev !== t0.nev ? 'var(--acc)' : 'var(--ink)'} fillOpacity=".55" pointerEvents="none" />}
              </g>
            ); })}
            <path d={AKNA} fill="#b9b2a6" stroke="var(--ink)" strokeWidth={sw(.05)} />
            {kertelemek.filter((e) => fajtaja(e) === 'pont').map((e) => (
              <g key={e.id} className={elemMod ? 'kertelem' : ''} pointerEvents={elemMod ? undefined : 'none'} onPointerDown={elemLe(e)}
                transform={`translate(${e.x} ${e.y}) rotate(${e.forg || 0})`}>
                {elemMod && <circle r={Math.max((e.meret ?? TIPUSOK[e.tipus].meret) / 2, 0.3)} fill="transparent" />}
                {pontRajz(e.tipus, e.meret ?? TIPUSOK[e.tipus].meret).map(([tag, attr], i) => createElement(tag, { key: i, ...attr }))}
              </g>
            ))}

            {/* A és B ágyás rajzról átvett tövei */}
            {egyeb.map((t) => (
              <g key={t.id} className={szerk || t.noveny ? 'to' : ''} opacity={agyas && agyas !== t.agyas ? 0.6 : 1} onPointerDown={toLe(t)} onClick={t.noveny ? klik(() => onNoveny(novById[t.noveny])) : undefined}>
                <circle cx={t.x} cy={t.y} r={t.r + 0.02} fill={t.noveny ? szinFor([novById[t.noveny]].filter(Boolean), novById[t.noveny]?.zona) : t.agyas === 'B' ? (/lev|T|Ar/.test(t.kod) ? 'var(--mid)' : 'var(--low)') : t.nagy ? 'var(--high)' : /^P/.test(t.kod) ? 'var(--high)' : /^K/.test(t.kod) ? 'var(--mid)' : 'var(--low)'} filter="url(#akvarell)" />
                <circle cx={t.x} cy={t.y} r={t.r} fill="none" stroke="var(--ink)" strokeWidth={t.nagy ? sw(.04) : 0.022} />
              </g>
            ))}
            <path d={PAD_A} fill="none" stroke="var(--soft)" strokeWidth=".03" strokeDasharray=".1 .06" />

            {/* C ágyás tövei */}
            {cFak.map((t) => (
              <g key={t.id} className="to" onPointerDown={toLe(t)} onClick={klik(() => onNoveny(tovNov(t)?.[0]))}>
                <circle cx={t.x} cy={t.y} r={t.r} fill="var(--acc2)" fillOpacity=".45" filter="url(#akvarell)" />
                <circle cx={t.x} cy={t.y} r={t.r} fill="none" stroke="var(--ink)" strokeWidth=".035" strokeDasharray=".08 .06" />
              </g>
            ))}
            {cTovek.map((t) => {
              const l = tovNov(t); const z = l?.[0]?.zona || zonaKod(t.kod); const r = z === 'magas' || z === 'fa' ? 0.12 : z === 'kozep' ? 0.1 : 0.09;
              const ki = kivalasztott && l?.some((p) => p.id === kivalasztott.id);
              const halvany = reteg === 'virag' && !viragzik(l);
              return (
                <g key={t.id} className="to" onPointerDown={toLe(t)} onClick={klik(() => onNoveny(l?.[0]))} opacity={halvany ? 0.35 : 1}>
                  <circle cx={t.x} cy={t.y} r={r + 0.03} fill={szinFor(l, z)} filter="url(#akvarell)" />
                  <circle cx={t.x} cy={t.y} r={r} fill="none" stroke="var(--ink)" strokeWidth={ki ? 0.06 : 0.028} />
                </g>
              );
            })}

            {/* a Tervezőben ültetett tövek */}
            {ujTovek.map((t) => {
              const p = novById[t.noveny]; const z = p?.zona; const r = z === 'magas' || z === 'fa' ? 0.14 : z === 'kozep' ? 0.11 : 0.09;
              const ki = kivalasztott && p && p.id === kivalasztott.id;
              const halvany = reteg === 'virag' && p && !p.honapok?.includes(honap);
              return (
                <g key={t.id} className="to" onPointerDown={toLe(t)} onClick={klik(() => p && onNoveny(p))} opacity={halvany ? 0.35 : 1}>
                  <circle cx={t.x} cy={t.y} r={r + 0.03} fill={reteg === 'magassag' ? zonaSzin(z) : p?.szin || zonaSzin(z)} filter="url(#akvarell)" />
                  <circle cx={t.x} cy={t.y} r={r} fill="none" stroke="var(--ink)" strokeWidth={ki ? 0.06 : 0.028} />
                </g>
              );
            })}

            {/* kézzel rajzolt terv fotója (csak a Tervezőben) – áttetszően, a méretre igazítva */}
            {(szerk?.hatterek || []).filter((hk) => hk.lathato !== false).map((hk) => {
              const dx = huzPoz?.hatter && huzPoz.id === hk.id ? huzPoz.dx : 0, dy = huzPoz?.hatter && huzPoz.id === hk.id ? huzPoz.dy : 0;
              const w = hk.szel, h = hk.szel * (hk.arany || 1);
              return (
                <g key={hk.id} transform={`translate(${hk.cx + dx} ${hk.cy + dy}) rotate(${-(hk.forg || 0)}) scale(1 -1)`} opacity={hk.atl ?? 0.5}
                  pointerEvents={hatterMod ? undefined : 'none'} onPointerDown={hatterLe(hk)} style={hatterMod ? { cursor: 'grab' } : undefined}>
                  <image href={hk.kep} x={-w / 2} y={-h / 2} width={w} height={h} preserveAspectRatio="none" />
                  {hatterMod && szerk.kijeloltHatter === hk.id && <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="none" stroke="var(--acc)" strokeWidth={sw(.08)} strokeDasharray={`${sw(.3)} ${sw(.15)}`} />}
                </g>);
            })}

            {/* kijelölt tő */}
            {szerk?.kijelolt && (() => {
              const t = [...cTovek, ...cFak, ...egyeb, ...ujTovek].find((x) => x.id === szerk.kijelolt); if (!t) return null;
              return <circle cx={t.x} cy={t.y} r={(t.r || 0.12) + 0.12} fill="none" stroke="var(--acc)" strokeWidth={sw(.06)} strokeDasharray={`${sw(.12)} ${sw(.07)}`} pointerEvents="none" />;
            })()}

            {elemMod && szerk.kijeloltElem && (() => {
              const e = kertelemek.find((x) => x.id === szerk.kijeloltElem); if (!e) return null;
              const hl = { fill: 'none', stroke: 'var(--acc)', strokeWidth: sw(.06), strokeDasharray: `${sw(.12)} ${sw(.07)}`, pointerEvents: 'none' };
              if (e.pontok) return <path d={vonalUt(e.pontok) + (fajtaja(e) === 'felulet' ? ' Z' : '')} {...hl} />;
              return <circle cx={e.x} cy={e.y} r={(e.meret ?? TIPUSOK[e.tipus].meret) / 2 + 0.15} {...hl} />;
            })()}

            {/* ágyás formájának igazítása */}
            {szerk?.igazit && (
              <g>
                {szerk.igazit.nyitott
                  ? <path d={vonalUt(szerk.igazit.pontok)} fill="none" stroke="var(--acc)" strokeOpacity=".5" strokeWidth={szerk.igazit.szel || sw(.07)} strokeLinejoin="round" pointerEvents="none" />
                  : <path d={szerk.igazit.sima ? simaZart(szerk.igazit.pontok, 0.5) : 'M' + szerk.igazit.pontok.map((p) => p.join(' ')).join(' L') + ' Z'} fill="var(--acc2)" fillOpacity=".25" stroke="var(--acc)" strokeWidth={sw(.07)} pointerEvents="none" />}
                {!szerk.igazit.nyitott && <polygon points={szerk.igazit.pontok.map((p) => p.join(',')).join(' ')} fill="none" stroke="var(--ink)" strokeOpacity=".35" strokeWidth={sw(.025)} strokeDasharray={`${sw(.1)} ${sw(.08)}`} pointerEvents="none" />}
                {szerk.igazit.pontok.map((p, i) => (
                  <circle key={i} className="fogas" cx={p[0]} cy={p[1]} r={sw(i === szerk.igazit.kiv ? .32 : .24)} fill={i === szerk.igazit.kiv ? 'var(--acc)' : 'var(--paper)'} stroke="var(--ink)" strokeWidth={sw(.04)} onPointerDown={fogasLe(i)} />
                ))}
              </g>
            )}

            {kerites && (
              <g pointerEvents="none" stroke="var(--acc)" strokeWidth={sw(.035)} strokeDasharray={`${sw(.15)} ${sw(.1)}`}>
                <line x1={kerites.x} y1={kerites.y} x2={kerites.kx.v} y2={kerites.y} />
                <line x1={kerites.x} y1={kerites.y} x2={kerites.x} y2={kerites.ky.v} />
                <circle cx={kerites.x} cy={kerites.y} r={sw(.1)} fill="var(--acc)" stroke="none" />
              </g>
            )}

            {/* rajzolás alatt álló ágyás */}
            {szerk?.vazlat?.length > 0 && (
              <g pointerEvents="none">
                {szerk.vazlatNyitott && szerk.vazlat.length >= 2 && <path d={vonalUt(szerk.vazlat)} fill="none" stroke="var(--acc)" strokeOpacity=".45" strokeWidth={szerk.vazlatSzel || sw(.1)} strokeLinejoin="round" />}
                {!szerk.vazlatNyitott && szerk.vazlat.length >= 3 && <path d={szerk.sima ? simaZart(szerk.vazlat, 0.5) : 'M' + szerk.vazlat.map((p) => p.join(' ')).join(' L') + ' Z'} fill="var(--acc2)" fillOpacity=".3" stroke="var(--acc)" strokeWidth={sw(.06)} strokeDasharray={`${sw(.2)} ${sw(.1)}`} />}
                <polyline points={szerk.vazlat.map((p) => p.join(',')).join(' ')} fill="none" stroke="var(--ink)" strokeWidth={sw(.04)} />
                {szerk.vazlat.length < 40 && szerk.vazlat.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={sw(.1)} fill={i === 0 ? 'var(--acc)' : 'var(--paper)'} stroke="var(--ink)" strokeWidth={sw(.03)} />)}
              </g>
            )}
          </g>

          {/* feliratok (nem tükrözve) */}
          {kerites && (<g pointerEvents="none">
            <text x={(kerites.x + kerites.kx.v) / 2} y={ty(kerites.y) - sw(.18)} className="t-meret" style={{ ...fs(.55), strokeWidth: sw(.1) }}>{m(kerites.kx.d)}</text>
            <text x={kerites.x + sw(.2)} y={ty((kerites.y + kerites.ky.v) / 2)} className="t-meret" style={{ ...fs(.55), textAnchor: 'start', strokeWidth: sw(.1) }}>{m(kerites.ky.d)}</text>
          </g>)}
          {elek.map((e, i) => <text key={i} x={e.x} y={ty(e.y)} className="t-meret t-el" style={{ ...fs(.45), strokeWidth: sw(.08) }} pointerEvents="none">{m(e.h)}</text>)}
          <text x="-1.7" y={ty(17.5)} className="t-ut fuggoleges" style={fs(.9)} transform={forg ? undefined : `rotate(-90 -1.7 ${ty(17.5)})`}>közút</text>
          <text x="10" y={ty(-1.9)} className="t-ut forg-allo" style={fs(.9)}>Bajcsy-Zsilinszky utca</text>
          <text x="15.95" y={ty(10.3)} className="t-nagy" style={fs(1.4)}>HÁZ</text>
          <text x="16.3" y={ty(17.8)} className="t-kicsi" style={fs(.75)}>garázs</text>
          <text x="16.3" y={ty(21.1)} className="t-kicsi" style={fs(.75)}>garázs 2</text>
          {reszlet && <text x="10.8" y={ty(11.35)} className="t-kicsi" style={fs(.45)}>pincelejáró</text>}
          <text x="11.1" y={ty(14.3)} className="t-kicsi" style={fs(.75)}>terasz</text>
          <text x="4.2" y={ty(18.2)} className="t-kicsi" style={fs(.75)}>kocsibeálló</text>
          <text x="9.2" y={ty(13.9)} className="t-kicsi fuggoleges" style={fs(.6)} transform={forg ? undefined : `rotate(-90 9.2 ${ty(13.9)})`}>járda</text>
          <text x="11.05" y={ty(7.8)} className="t-kicsi t-bejarat fuggoleges" style={fs(reszlet ? .45 : .6)} transform={forg ? undefined : `rotate(-90 11.05 ${ty(7.8)})`}>bejárat</text>
          {!reszlet && <text x="10" y={ty(30.5)} className="t-kicsi" style={fs(.75)}>hátsó kert</text>}
          {sajatok.filter((b) => b.betu !== agyas).map((b) => { const [cx, cy] = kozeppont(b.pontok); return (
            <text key={b.id} style={fs(1.8)} x={cx} y={ty(cy) + 0.5} className="t-agyas" onClick={klik(() => megy(b.betu))} pointerEvents={szerk ? 'none' : undefined}>{b.betu}</text>); })}
          {AGYASOK.filter((a) => a.id !== agyas).map((a) => (
            <text key={a.id} style={fs(1.8)} x={a.cimke[0]} y={ty(a.cimke[1])} className="t-agyas" onClick={klik(() => megy(a.id))} pointerEvents={szerk ? 'none' : undefined}>{a.id}</text>
          ))}
          {reszlet && cTovek.map((t) => <text key={t.id} x={t.x} y={ty(t.y) + 0.035} className="t-kod" style={{ fontSize: 0.085 }} pointerEvents="none">{rovidKod(tovNov(t)?.[0]) || t.kod}</text>)}
          {reszlet && ujTovek.map((t) => <text key={t.id} x={t.x} y={ty(t.y) + 0.05} className="t-kod" pointerEvents="none">{rovidKod(novById[t.noveny])}</text>)}
          {reszlet && egyeb.filter((t) => t.kod || t.noveny).map((t) => <text key={t.id} x={t.x} y={ty(t.y) + (t.nagy ? 0.06 : 0.035)} className={'t-kod' + (t.noveny ? '' : ' t-regi')} style={t.nagy || t.agyas === 'B' ? { fontSize: Math.min(t.r * 0.5, 0.2) } : { fontSize: 0.075 }} pointerEvents="none">{t.noveny ? rovidKod(novById[t.noveny]) : t.kod}</text>)}
          {reszlet && cFak.map((t) => <text key={t.id} x={t.x} y={ty(t.y) + 0.08} className="t-kod t-fa" style={{ fontSize: 0.22 }} pointerEvents="none">{rovidKod(tovNov(t)?.[0]) || t.kod}</text>)}
          {reszlet && <text x={19.1} y={ty(1.6) + 0.1} className="t-kicsi" style={fs(.5)}>vízóra</text>}
          {reszlet && kertelemek.filter((e) => TIPUSOK[e.tipus]?.felirat).map((e) => (
            <text key={e.id} x={e.x} y={ty(e.y) + ((e.meret ?? TIPUSOK[e.tipus].meret) / 2 + 0.35) * (e.tipus === 'csobogo' ? -1 : 1)} className="t-kicsi" style={fs(.6)} pointerEvents="none">{TIPUSOK[e.tipus].felirat}</text>))}
          {FAK.map(faAdat).filter((t) => t.faFelul?.nev || (reszlet && t.id.startsWith('olaj'))).map((t) => <text key={t.id} x={t.x} y={ty(t.y) + Math.min(t.r * 0.55, 0.9) + 0.35} className="t-kicsi t-fanev" style={fs(.7)} pointerEvents="none">{t.faFelul?.nev || 'olajfa'}</text>)}
          <g transform={`translate(21.6 ${ty(forg ? 31.5 : 24.5)}) rotate(35)`} opacity={reszlet ? 0 : 1}>
            <path d="M0 0.9 L0 -0.9 M-0.35 -0.45 L0 -0.9 L0.35 -0.45" stroke="var(--ink)" strokeWidth=".09" fill="none" />
            <text x="0" y="-1.15" className="t-kicsi" style={fs(.75)}>É</text>
          </g>
          </g>
        </svg>

        <div className="zoomgomb">
          <button onClick={() => zoom(0.8)} aria-label="Nagyítás">+</button>
          <button onClick={() => zoom(1.25)} aria-label="Kicsinyítés">−</button>
          {agyas || vb !== TELJ ? <button className="vissza" onClick={() => megy(null)}>Teljes kert</button> : null}
          {szerk && minden.map((a) => <button key={a.id} className="vissza ugro" onClick={() => megy(a.id)}>{a.id}</button>)}
        </div>
      </div>

      <div className="honapok">
        {HONAP.map((h, i) => (
          <button key={h} className={honap === i + 1 ? 'on' : ''} onClick={() => setHonap(i + 1)}>{h}</button>
        ))}
      </div>
      <div className="jelmag">
        {reteg === 'magassag' ? (
          <><span><i style={{ background: 'var(--low)' }} />alacsony 10–50 cm</span><span><i style={{ background: 'var(--mid)' }} />középmagas 50–120 cm</span><span><i style={{ background: 'var(--high)' }} />magas 120–250 cm</span></>
        ) : (
          <span className="hand">Ami {HONAPBAN[honap - 1]} virágzik, erős színnel látszik.</span>
        )}
      </div>
    </div>
  );
}
