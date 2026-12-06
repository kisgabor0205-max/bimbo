// Növényajánló: egy növény vagy egy ágyás mellé illő növények pontozása, indoklással.
const HONAP = ['jan', 'febr', 'márc', 'ápr', 'máj', 'jún', 'júl', 'aug', 'szept', 'okt', 'nov', 'dec'];
export const MERGEZO = (h) => /^(MÉRGEZŐ|‼|mérgező|enyhén|nagy|éretlen|a magja)/.test(h || '');
const kulcs = (l) => (l || '').toLowerCase().replace(/[‘’'"×()]/g, '').replace(/\s+/g, ' ').trim();
const nemz = (p) => (p.latin || '').replace(/^[^A-Za-z]*/, '').split(/[\s(]/)[0];

function fenyek(s) {
  const f = new Set();
  if (/napos/.test(s || '')) f.add('napos');
  if (/félárnyék/.test(s || '')) f.add('félárnyék');
  if (/(^|[^l])árnyék/.test((s || '').replace(/félárnyék/g, ''))) f.add('árnyék');
  return f;
}
function viz(s) {
  const v = []; if (/kevés/.test(s || '')) v.push(1); if (/közepes/.test(s || '')) v.push(2); if (/sok/.test(s || '')) v.push(3);
  return v.length ? v : null;
}
function hsl(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return null;
  const n = parseInt(m[1], 16); const r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s, l };
}
const halvany = (c) => !c || c.s < 0.25 || c.l > 0.88;
function szinKapcsolat(a, b) {
  const x = hsl(a), y = hsl(b); if (!x || !y) return null;
  if (halvany(x) || halvany(y)) return { pont: 1, szoveg: 'a fehér/halvány szín mindennel harmonizál' };
  const d = Math.min(Math.abs(x.h - y.h), 360 - Math.abs(x.h - y.h));
  if (d >= 140) return { pont: 3, szoveg: 'szép színkontraszt' };
  if (d <= 35) return { pont: 2, szoveg: 'harmonizáló, rokon színek' };
  if (d >= 90) return { pont: 1, szoveg: 'élénk színpár' };
  return { pont: 0 };
}
const ZSZINT = { alacsony: 0, kozep: 1, magas: 2, fa: 3 };
const honapLista = (l) => {
  if (!l.length) return '';
  const s = [...l].sort((a, b) => a - b);
  return s.length > 2 ? `${HONAP[s[0] - 1]}–${HONAP[s[s.length - 1] - 1]}` : s.map((h) => HONAP[h - 1]).join(', ');
};

// alap: { fenyek:Set, viz:[..], honapok:Set, szinek:[hex], zonak:Map(z->db), latinok:Set, nemzetsegek:Set, fu: bool }
function alapNovenybol(p) {
  return { fenyek: fenyek(p.feny), viz: viz(p.viz), honapok: new Set(p.honapok || []), szinek: p.szin ? [p.szin] : [],
    zonak: new Map(p.zona ? [[p.zona, 1]] : []), latinok: new Set([kulcs(p.latin)]), nemzetsegek: new Set([nemz(p)]), egyNoveny: p,
    haszon: p.katkat === 'fűszer, haszon' || /Rosmarinus|Salvia officinalis|Thymus|Mentha|Origanum|Melissa|Ocimum/.test(p.latin || '') };
}
export function alapAgyasbol(lista) {
  const f = new Map(); const v = []; const ho = new Set(); const sz = []; const z = new Map(); const lat = new Set(); const nz = new Set();
  for (const p of lista) {
    for (const x of fenyek(p.feny)) f.set(x, (f.get(x) || 0) + 1);
    (viz(p.viz) || []).forEach((x) => v.push(x));
    (p.honapok || []).forEach((h) => ho.add(h));
    if (p.szin) sz.push(p.szin);
    if (p.zona) z.set(p.zona, (z.get(p.zona) || 0) + 1);
    lat.add(kulcs(p.latin)); nz.add(nemz(p));
  }
  const max = Math.max(0, ...f.values());
  const fs = new Set([...f].filter(([, n]) => n >= max * 0.5).map(([k]) => k));
  const atl = v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null;
  return { fenyek: fs, viz: atl ? [atl] : null, honapok: ho, szinek: sz, zonak: z, latinok: lat, nemzetsegek: nz, agyas: true, db: lista.length };
}

export function ajanl(alapForras, jeloltek, { csakAllatbarat = false, db = 12 } = {}) {
  const a = alapForras.latin ? alapNovenybol(alapForras) : alapForras;
  const ki = [];
  for (const c of jeloltek) {
    if (a.latinok.has(kulcs(c.latin))) continue;
    if (csakAllatbarat && MERGEZO(c.haziallat)) continue;
    if (c.kategoria === 'szoba' || c.kategoria === 'balkon') continue;
    if (c.katkat === 'fűszer, haszon' && !a.haszon) continue;
    const okok = []; let pont = 0;
    // fény – kötelező egyezés
    const cf = fenyek(c.feny);
    if (a.fenyek.size && cf.size) {
      const kozos = [...cf].filter((x) => a.fenyek.has(x));
      if (!kozos.length) continue;
      pont += 2; okok.push(kozos.join(' / ') + ' helyre is jó');
    }
    // víz
    const cv = viz(c.viz);
    if (a.viz && cv) {
      const tav = Math.min(...cv.flatMap((x) => a.viz.map((y) => Math.abs(x - y))));
      if (tav >= 2) continue;
      if (tav === 0) { pont += 2; okok.push('hasonló vízigény'); }
    }
    // virágzás
    const ch = c.honapok || [];
    const uj = ch.filter((h) => !a.honapok.has(h) && h >= 3 && h <= 11);
    const egyutt = ch.filter((h) => a.honapok.has(h));
    if (uj.length) { pont += Math.min(uj.length, 4) * (a.agyas ? 1.5 : 0.8); okok.push(`virágzással kitölti: ${honapLista(uj)}`); }
    // szín
    if (c.szin && a.szinek.length) {
      const kap = a.szinek.map((s) => szinKapcsolat(s, c.szin)).filter(Boolean).sort((x, y) => y.pont - x.pont)[0];
      if (kap?.pont) { pont += kap.pont * (egyutt.length ? 1 : 0.4); if (egyutt.length || !a.agyas) okok.push(kap.szoveg + (egyutt.length ? ` (együtt virágzik: ${honapLista(egyutt)})` : '')); }
    }
    // magasság-rétegek
    const cz = ZSZINT[c.zona];
    if (cz !== undefined && a.zonak.size) {
      const zs = [...a.zonak.keys()].map((z) => ZSZINT[z]).filter((x) => x !== undefined);
      if (a.agyas) {
        const kevesebb = (a.zonak.get(c.zona) || 0) < a.db / 4;
        if (kevesebb) { pont += 1.5; okok.push(cz === 0 ? 'kell még alacsony előtér' : cz === 2 ? 'kell még magas háttér' : cz === 3 ? 'cserjeként vázat ad az ágyásnak' : 'kell még középmagas szint'); }
      } else if (zs.length && cz !== zs[0]) { pont += 1; okok.push(cz < zs[0] ? 'alacsonyabb – elé ültethető' : 'magasabb – mögé ültethető'); }
    }
    // díszfű + virágos évelő
    const cfu = c.katkat === 'díszfű' || /Pennisetum|Calamagrostis|Miscanthus|Stipa|Panicum|Festuca|Sesleria|Carex|Molinia|Deschampsia|Briza|Muhlenbergia/.test(c.latin);
    if (cfu && !a.nemzetsegek.has(nemz(c))) { pont += 1; okok.push('díszfű: lazítja, mozgalmassá teszi'); }
    // sokszínűség
    if (a.nemzetsegek.has(nemz(c))) pont -= 1.5;
    if (c.beporzo) { pont += 1; okok.push('🐝 beporzóbarát'); }
    if (MERGEZO(c.haziallat)) { pont -= 0.5; okok.push('🐾 figyelem: ' + c.haziallat.replace(/^‼\s*/, '').split(/[–(]/)[0].trim().toLowerCase()); }
    ki.push({ noveny: c, pont, okok });
  }
  // változatosság: nemzetségenként legfeljebb egy javaslat
  const lattam = new Set(); const ered = [];
  for (const r of ki.sort((x, y) => y.pont - x.pont)) {
    const g = nemz(r.noveny); if (lattam.has(g)) continue;
    lattam.add(g); ered.push(r); if (ered.length >= db) break;
  }
  return ered;
}
