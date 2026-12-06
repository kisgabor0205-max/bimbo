import { useMemo, useRef, useState } from 'react';
import { TELEK, ELEMEK, JARDA, AGYASOK, FAK, CSOBOGO, TER_B, MADARETETO, KAVICS_B, AKNA, C_TOVEK, C_FAK, EGYEB_TOVEK, LEPOKOVEK, PAD_A, alapKod, zonaKod } from './kert.js';

const H = TELEK.mely;
const ty = (y) => H - y; // szöveg-koordináta a megfordított térképhez
const TELJES = [-3.2, -2.2, 26.4, 39.6];
const HONAPBAN = ['januárban', 'februárban', 'márciusban', 'áprilisban', 'májusban', 'júniusban', 'júliusban', 'augusztusban', 'szeptemberben', 'októberben', 'novemberben', 'decemberben'];
const HONAP = ['jan', 'feb', 'márc', 'ápr', 'máj', 'jún', 'júl', 'aug', 'szept', 'okt', 'nov', 'dec'];

function agyasKeret(id) {
  return { A: [-0.4, 23.6, 8.6, 9.2], B: [12.2, 30.3, 8.2, 4.8], C: [0.9, 18.1, 8.6, 3.4] }[id];
}

export default function Terkep({ novenyek, honap, setHonap, reteg, setReteg, kivalasztott, onNoveny, agyas, setAgyas }) {
  const [vb, setVb] = useState(TELJES);
  const [lomb, setLomb] = useState(() => { try { return localStorage.getItem('lomb') !== '0'; } catch { return true; } });
  const lombValt = () => setLomb((v) => { try { localStorage.setItem('lomb', v ? '0' : '1'); } catch { /* */ } return !v; });
  const svg = useRef(null);
  const drag = useRef(null);
  const pointers = useRef(new Map());

  const zona = useMemo(() => {
    const m = {};
    for (const p of novenyek) if (p.agyas === 'C' && p.kod) { const k = alapKod(p.kod); (m[k] ||= []).push(p); }
    return m;
  }, [novenyek]);

  const keres = (ref) => {
    if (!ref) return null;
    if (ref.startsWith('nev:')) { const n = ref.slice(4).toLowerCase(); const p = novenyek.find((x) => (x.magyar || '').toLowerCase() === n); return p ? [p] : null; }
    return zona[ref] || null;
  };
  const megy = (id) => { setAgyas(id); setVb(id ? agyasKeret(id) : TELJES); };

  const toLocal = (e) => {
    const r = svg.current.getBoundingClientRect();
    return [vb[0] + ((e.clientX - r.left) / r.width) * vb[2], vb[1] + ((e.clientY - r.top) / r.height) * vb[3]];
  };
  const zoom = (k, c) => {
    const [x, y, w, h] = vb; const cx = c ? c[0] : x + w / 2, cy = c ? c[1] : y + h / 2;
    const nw = Math.min(Math.max(w * k, 2.5), 40), nh = nw * (h / w);
    setVb([cx - (cx - x) * (nw / w), cy - (cy - y) * (nh / h), nw, nh]);
  };
  const onWheel = (e) => { e.preventDefault?.(); zoom(e.deltaY > 0 ? 1.12 : 0.89, toLocal(e)); };
  const onDown = (e) => {
    pointers.current.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointers.current.size === 1) drag.current = { x: e.clientX, y: e.clientY, vb };
    else drag.current = null;
  };
  const onMove = (e) => {
    if (!pointers.current.has(e.pointerId)) return;
    const prev = [...pointers.current.values()];
    pointers.current.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointers.current.size === 2) {
      const now = [...pointers.current.values()];
      const d0 = Math.hypot(prev[0][0] - prev[1][0], prev[0][1] - prev[1][1]);
      const d1 = Math.hypot(now[0][0] - now[1][0], now[0][1] - now[1][1]);
      if (d0 > 0) zoom(d0 / d1, toLocal({ clientX: (now[0][0] + now[1][0]) / 2, clientY: (now[0][1] + now[1][1]) / 2 }));
      return;
    }
    if (!drag.current) return;
    const r = svg.current.getBoundingClientRect();
    const dx = ((e.clientX - drag.current.x) / r.width) * vb[2], dy = ((e.clientY - drag.current.y) / r.height) * vb[3];
    if (Math.abs(dx) + Math.abs(dy) > 0.02) { drag.current.moved = true; const o = drag.current.vb; setVb([o[0] - dx, o[1] - dy, o[2], o[3]]); }
  };
  const onUp = (e) => { pointers.current.delete(e.pointerId); };

  const viragzik = (lista) => lista?.some((p) => p.honapok?.includes(honap));
  const szinFor = (ref, z) => {
    const zs = z === 'magas' ? 'var(--high)' : z === 'kozep' ? 'var(--mid)' : 'var(--low)';
    if (reteg === 'magassag') return zs;
    const l = keres(ref); return l?.find((p) => p.szin)?.szin || zs;
  };
  const klik = (fn) => (e) => { if (drag.current?.moved) return; e.stopPropagation(); fn(); };
  const reszlet = vb[2] < 16;
  const k = Math.max(vb[2] / TELJES[2], 0.3);
  const sw = (x) => x * k;
  const fs = (x) => ({ fontSize: x * k });

  return (
    <div className="terkep">
      <div className="terkep-fej">
        <div>
          <div className="h">{agyas ? `${agyas} – ${AGYASOK.find((a) => a.id === agyas).nev}` : 'A teljes kert'}</div>
          <div className="hs">{agyas ? AGYASOK.find((a) => a.id === agyas).leiras : 'Környe, Bajcsy-Zsilinszky u. 18. · 20 × 35 m · koppints egy ágyásra'}</div>
        </div>
        <div className="chips">
          {[['virag', 'Virágszín'], ['magassag', 'Magasság'], ['nap', 'Nap/árnyék']].map(([k, n]) => (
            <button key={k} className={reteg === k ? 'on' : ''} onClick={() => setReteg(k)} disabled={k === 'nap'} title={k === 'nap' ? 'Hamarosan' : ''}>{n}</button>
          ))}
          <button className={lomb ? 'on' : ''} onClick={lombValt} aria-pressed={lomb}>Lombkorona</button>
        </div>
      </div>

      <div className="vaszon">
        <svg ref={svg} viewBox={vb.join(' ')} preserveAspectRatio="xMidYMid meet"
          onWheel={onWheel} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onPointerLeave={onUp}
>
          <defs>
            <filter id="ceruza" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="2.2" numOctaves="2" seed="3" /><feDisplacementMap in="SourceGraphic" scale="0.07" /></filter>
            <filter id="akvarell" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="3" seed="9" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="0.32" result="d" /><feGaussianBlur in="d" stdDeviation="0.035" /></filter>
            <pattern id="racs" width="1" height="1" patternUnits="userSpaceOnUse"><path d="M1 0 L0 0 0 1" fill="none" stroke="var(--ink)" strokeOpacity=".06" strokeWidth=".02" /></pattern>
            <pattern id="kavicsm" width=".5" height=".5" patternUnits="userSpaceOnUse"><circle cx=".12" cy=".14" r=".05" fill="var(--soft)" fillOpacity=".25" /><circle cx=".36" cy=".38" r=".04" fill="var(--soft)" fillOpacity=".2" /></pattern>
          </defs>
          <rect x="-50" y="-50" width="140" height="140" fill="var(--paper)" />
          <rect x="-50" y="-50" width="140" height="140" fill="url(#racs)" />

          <g transform={`translate(0 ${H}) scale(1 -1)`}>
            {/* utak */}
            <rect x="-3.2" y="-30" width="3" height="80" fill="var(--side)" />
            <rect x="-30" y="-3.2" width="80" height="3" fill="var(--side)" />
            {/* telek */}
            <rect x="0" y="0" width="20" height="35" fill="var(--low)" fillOpacity=".22" filter="url(#akvarell)" />
            <rect x="0" y="0" width="20" height="35" fill="none" stroke="var(--acc)" strokeWidth={sw(.09)} strokeDasharray={`${sw(.5)} ${sw(.25)}`} filter="url(#ceruza)" />
            <path d={ELEMEK.kavics} fill="var(--side)" /><path d={ELEMEK.kavics} fill="url(#kavicsm)" />
            <path d={JARDA.ut} fill="none" stroke="var(--soft)" strokeWidth={JARDA.szel + 0.08} strokeLinejoin="round" filter="url(#ceruza)" />
            <path d={JARDA.ut} fill="none" stroke="var(--side)" strokeWidth={JARDA.szel} strokeLinejoin="round" />
            <path d={ELEMEK.terasz} fill="var(--side)" stroke="var(--soft)" strokeWidth={sw(.04)} filter="url(#ceruza)" />
            <path d={ELEMEK.haz} fill="var(--mid)" fillOpacity=".55" filter="url(#akvarell)" />
            <path d={ELEMEK.haz} fill="none" stroke="var(--ink)" strokeWidth={sw(.09)} filter="url(#ceruza)" />
            <path d={ELEMEK.garazs} fill="var(--mid)" fillOpacity=".35" stroke="var(--ink)" strokeWidth={sw(.06)} filter="url(#ceruza)" />

            <path d={KAVICS_B} fill="var(--side)" /><path d={KAVICS_B} fill="url(#kavicsm)" />
            {/* ágyások */}
            {AGYASOK.map((a) => (
              <g key={a.id} className={'agyas' + (agyas === a.id ? ' akt' : '')} onClick={klik(() => megy(a.id))}>
                {[a.ut, ...(a.fulek || [])].map((d, i) => (
                  <g key={i}>
                    <path d={d} fill="var(--acc2)" fillOpacity={agyas === a.id ? 0.3 : 0.45} filter="url(#akvarell)" />
                    <path d={d} fill="none" stroke="var(--ink)" strokeWidth={sw(.07)} filter="url(#ceruza)" />
                  </g>
                ))}
                {(a.magasagyasok || []).map((d, i) => (
                  <g key={'m' + i}>
                    <path d={d} fill="var(--low)" fillOpacity=".8" />
                    <path d={d} fill="none" stroke="var(--ink)" strokeWidth={sw(.11)} filter="url(#ceruza)" />
                  </g>
                ))}
              </g>
            ))}

            {/* fák */}
            {FAK.map((t) => (
              <g key={t.id} opacity={agyas && agyas !== 'A' ? 0.55 : 1}>
                {lomb ? (<>
                <circle cx={t.x} cy={t.y} r={t.r} fill={t.szin} fillOpacity={t.tipus === 'orokzold' ? 0.4 : 0.28} filter="url(#akvarell)" pointerEvents="none" />
                <circle cx={t.x} cy={t.y} r={t.r} fill="none" stroke="var(--ink)" strokeWidth={sw(.05)} strokeDasharray={`${sw(.18)} ${sw(.12)}`} filter="url(#ceruza)" pointerEvents="none" />
                </>) : <circle cx={t.x} cy={t.y} r={0.18} fill={t.szin} stroke="var(--ink)" strokeWidth={sw(.04)} pointerEvents="none" />}
                {lomb && [0, 1, 2, 3, 4, 5].map((k) => (
                  <line key={k} x1={t.x} y1={t.y} x2={t.x + Math.cos(k * 1.047) * t.r * 0.7} y2={t.y + Math.sin(k * 1.047) * t.r * 0.7} stroke="var(--ink)" strokeOpacity=".35" strokeWidth=".035" pointerEvents="none" />
                ))}
              </g>
            ))}
            <circle cx={TER_B.x} cy={TER_B.y} r={TER_B.r} fill="var(--side)" stroke="var(--soft)" strokeWidth=".03" />
            <path d={AKNA} fill="#b9b2a6" stroke="var(--ink)" strokeWidth={sw(.05)} />
            <circle cx={CSOBOGO.x} cy={CSOBOGO.y} r={CSOBOGO.r} fill="#bcd8e6" stroke="#6f9db5" strokeWidth=".05" filter="url(#ceruza)" />
            <g transform={`translate(${MADARETETO.x} ${MADARETETO.y})`}><path d="M-.22 -.2 L.22 -.2 L0 .22 Z" fill="var(--high)" stroke="var(--ink)" strokeWidth=".03" /></g>

            {/* A és B ágyás rajzról átvett tövei */}
            {EGYEB_TOVEK.map((t) => (
              <g key={t.id} opacity={agyas && agyas !== t.agyas ? 0.6 : 1}>
                <circle cx={t.x} cy={t.y} r={t.r + 0.02} fill={t.agyas === 'B' ? (/lev|T|Ar/.test(t.kod) ? 'var(--mid)' : 'var(--low)') : t.nagy ? 'var(--high)' : /^P/.test(t.kod) ? 'var(--high)' : /^K/.test(t.kod) ? 'var(--mid)' : 'var(--low)'} filter="url(#akvarell)" />
                <circle cx={t.x} cy={t.y} r={t.r} fill="none" stroke="var(--ink)" strokeWidth={t.nagy ? sw(.04) : 0.022} />
              </g>
            ))}
            {LEPOKOVEK.map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx=".2" ry=".28" fill="var(--side)" stroke="var(--soft)" strokeWidth=".025" />)}
            <path d={PAD_A} fill="none" stroke="var(--soft)" strokeWidth=".03" strokeDasharray=".1 .06" />

            {/* C ágyás tövei */}
            {C_FAK.map((t) => (
              <g key={t.id} className="to" onClick={klik(() => onNoveny(keres(t.kod)?.[0]))}>
                <circle cx={t.x} cy={t.y} r={t.r} fill="var(--acc2)" fillOpacity=".45" filter="url(#akvarell)" />
                <circle cx={t.x} cy={t.y} r={t.r} fill="none" stroke="var(--ink)" strokeWidth=".035" strokeDasharray=".08 .06" />
              </g>
            ))}
            {C_TOVEK.map((t) => {
              const l = keres(t.ref); const z = zonaKod(t.kod); const r = z === 'magas' ? 0.12 : z === 'kozep' ? 0.1 : 0.09;
              const ki = kivalasztott && l?.some((p) => p.id === kivalasztott.id);
              const halvany = reteg === 'virag' && !viragzik(l);
              return (
                <g key={t.id} className="to" onClick={klik(() => onNoveny(l?.[0]))} opacity={halvany ? 0.35 : 1}>
                  <circle cx={t.x} cy={t.y} r={r + 0.03} fill={szinFor(t.ref, z)} filter="url(#akvarell)" />
                  <circle cx={t.x} cy={t.y} r={r} fill="none" stroke="var(--ink)" strokeWidth={ki ? 0.06 : 0.028} />
                </g>
              );
            })}
          </g>

          {/* feliratok (nem tükrözve) */}
          <text x="-1.7" y={ty(17.5)} className="t-ut" style={fs(.9)} transform={`rotate(-90 -1.7 ${ty(17.5)})`}>közút</text>
          <text x="10" y={ty(-1.9)} className="t-ut" style={fs(.9)}>Bajcsy-Zsilinszky utca</text>
          <text x="16.1" y={ty(10.3)} className="t-nagy" style={fs(1.4)}>HÁZ</text>
          <text x="17.35" y={ty(18.3)} className="t-kicsi" style={fs(.75)}>garázs</text>
          <text x="10.7" y={ty(14.4)} className="t-kicsi" style={fs(.75)}>terasz</text>
          <text x="4.2" y={ty(18.2)} className="t-kicsi" style={fs(.75)}>kocsibeálló</text>
          <text x="7.3" y={ty(12.5)} className="t-kicsi" style={fs(.6)} transform={`rotate(-90 7.3 ${ty(12.5)})`}>járda</text>
          {!reszlet && <text x="10" y={ty(30.5)} className="t-kicsi" style={fs(.75)}>hátsó kert</text>}
          {AGYASOK.filter((a) => a.id !== agyas).map((a) => (
            <text key={a.id} style={fs(1.8)} x={a.cimke[0]} y={ty(a.cimke[1])} className="t-agyas" onClick={klik(() => megy(a.id))}>{a.id}</text>
          ))}
          {reszlet && C_TOVEK.map((t) => <text key={t.id} x={t.x} y={ty(t.y) + 0.05} className="t-kod" pointerEvents="none">{t.kod}</text>)}
          {reszlet && EGYEB_TOVEK.filter((t) => t.kod).map((t) => <text key={t.id} x={t.x} y={ty(t.y) + (t.nagy ? 0.06 : 0.04)} className="t-kod" style={t.nagy || t.agyas === 'B' ? { fontSize: Math.min(t.r * 0.55, 0.2) } : { fontSize: 0.09 }} pointerEvents="none">{t.kod}</text>)}
          {reszlet && C_FAK.map((t) => <text key={t.id} x={t.x} y={ty(t.y) + 0.1} className="t-kod t-fa" pointerEvents="none">{t.kod}</text>)}
          {reszlet && <text x={19.1} y={ty(1.6) + 0.1} className="t-kicsi" style={fs(.5)}>vízóra</text>}
          {reszlet && <text x={CSOBOGO.x} y={ty(CSOBOGO.y) - 0.6} className="t-kicsi" style={fs(.75)}>csobogó</text>}
          {reszlet && <text x={MADARETETO.x} y={ty(MADARETETO.y) + 0.5} className="t-kicsi" style={fs(.6)}>madáretető</text>}
          {reszlet && FAK.filter((t) => t.id.startsWith('olaj')).map((t) => <text key={t.id} x={t.x} y={ty(t.y) + 0.12} className="t-kicsi" style={fs(.7)}>olajfa</text>)}
          <g transform={`translate(21.6 ${ty(31.5)}) rotate(35)`} opacity={reszlet ? 0 : 1}>
            <path d="M0 0.9 L0 -0.9 M-0.35 -0.45 L0 -0.9 L0.35 -0.45" stroke="var(--ink)" strokeWidth=".09" fill="none" />
            <text x="0" y="-1.15" className="t-kicsi" style={fs(.75)}>É</text>
          </g>
        </svg>

        <div className="zoomgomb">
          <button onClick={() => zoom(0.8)} aria-label="Nagyítás">+</button>
          <button onClick={() => zoom(1.25)} aria-label="Kicsinyítés">−</button>
          {agyas || vb !== TELJES ? <button className="vissza" onClick={() => megy(null)}>Teljes kert</button> : null}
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
