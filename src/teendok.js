// Teendőnaptár: a növények adataiból (metszés, ápolás, virágzás, télállóság, víz) havi teendőket készít.
// Egy teendő: { kulcs, honap (1–12), tipus, cim, leiras, novenyek: [id] }

export const TIPUSOK = {
  metszes: { ikon: '✂️', nev: 'Metszés' },
  viragzas: { ikon: '🌸', nev: 'Virágzás körül' },
  tapanyag: { ikon: '🌱', nev: 'Tápanyag' },
  tel: { ikon: '❄️', nev: 'Téli védelem' },
  ontozes: { ikon: '💧', nev: 'Öntözés' },
  altalanos: { ikon: '🏡', nev: 'A kertben' },
};

const nemz = (p) => (p.latin || '').replace(/^[^A-Za-z]*/, '').split(/[\s(]/)[0];
const FU = ['Pennisetum', 'Calamagrostis', 'Miscanthus', 'Stipa', 'Panicum', 'Molinia', 'Andropogon', 'Schizachyrium', 'Muhlenbergia', 'Cortaderia', 'Deschampsia', 'Melica', 'Briza', 'Hakonechloa', 'Imperata'];
const ORZOLD_FU = ['Festuca', 'Sesleria', 'Carex'];
const FAS = ['Magnolia', 'Hydrangea', 'Cryptomeria', 'Cedrus', 'Juniperus', 'Euonymus', 'Buddleja', 'Potentilla', 'Leucophyta', 'Hebe', 'Rosmarinus'];

// általános havi teendők (Környe, napos saroktelek, csobogó, madáretető)
const ALTALANOS = [
  [1, 'madar', 'Madáretető töltése', 'Fagyban és hóban a madaraknak napi friss eleség és jégmentes víz kell.'],
  [2, 'terv', 'Tervezés, magrendelés', 'Itt az ideje átnézni a Tervezőt és a Katalógust, és megrendelni a tavaszi növényeket.'],
  [2, 'madar', 'Madáretető töltése', 'Tél végén a legszűkösebb az eleség; a madárodúkat is most érdemes kitisztítani.'],
  [3, 'talaj', 'Talaj lazítása, gyomlálás', 'Ha a talaj már nem fagyott és nem sáros, lazítsd fel az ágyásokat.'],
  [3, 'csobogo', 'Csobogó üzembe helyezése', 'A fagyok elmúltával tisztítsd ki a vödröt, és tedd vissza a szivattyút.'],
  [4, 'mulcs', 'Mulcsozás', 'A felmelegedett talajt takard 3–5 cm mulccsal: kevesebb gyom, kevesebb öntözés.'],
  [5, 'fagyosszentek', 'Fagyosszentek után kiültetés', 'Május 15. után ültethetők ki a fagyérzékeny növények és az egynyáriak.'],
  [6, 'gyom', 'Gyomlálás, kötözés', 'A magasra növő évelőket (borkóró, kúpvirág, szellőrózsa) érdemes megtámasztani.'],
  [7, 'itato', 'Madár- és méhitató', 'Hőségben tegyél ki sekély vizet a madaraknak és a beporzóknak (kavicsokkal a méheknek).'],
  [7, 'reggel', 'Reggeli öntözés', 'Hőségben reggel öntözz, a tövekhez, ne a levelekre.'],
  [8, 'reggel', 'Reggeli öntözés', 'Hőségben reggel öntözz, a tövekhez, ne a levelekre.'],
  [9, 'tooszt', 'Évelők tőosztása', 'A túl nagyra nőtt, tavasszal virágzó évelők most oszthatók és ültethetők át.'],
  [10, 'hagyma', 'Tavaszi virághagymák ültetése', 'Tulipán, nárcisz, díszhagyma: októberben a legjobb ültetni.'],
  [10, 'lomb', 'Lombgyűjtés', 'A lomb egy része maradhat az ágyásokban takarónak – sünök és hasznos rovarok búvóhelye.'],
  [11, 'csobogo', 'Csobogó téliesítése', 'Fagy előtt vedd ki a szivattyút, és ürítsd ki vagy takard le a vödröt, hogy ne repedjen meg.'],
  [11, 'madar', 'Madáretető feltöltése', 'Novembertől érdemes folyamatosan etetni; a madáretetőt tartsd tisztán.'],
  [12, 'madar', 'Madáretető töltése', 'Napraforgó, faggyúgolyó, alma – és jégmentes víz.'],
  [12, 'pihen', 'Pihen a kert', 'A száraz szárak és fűcsomók télen díszek, és rovaroknak adnak menedéket – tavasszal vágd vissza őket.'],
];

export function teendokGeneralasa(novenyek) {
  const m = new Map();
  const add = (honap, kulcs, tipus, cim, leiras, p) => {
    const k = honap + ':' + kulcs;
    if (!m.has(k)) m.set(k, { kulcs: k, honap, tipus, cim, leiras, novenyek: [] });
    if (p && !m.get(k).novenyek.includes(p.id)) m.get(k).novenyek.push(p.id);
  };
  for (const [h, k, c, l] of ALTALANOS) add(h, 'alt-' + k, 'altalanos', c, l);

  for (const p of novenyek) {
    if (p.kategoria === 'szoba') continue;
    const g = nemz(p), met = p.metszes || '', apo = p.apolas || '', tel = p.telallo || '', ho = p.honapok || [];
    let metszesVolt = false;
    // --- metszés a megadott szövegből
    if (/el(virágz|nyíl|hervad)|virágzás után|elnyílt/i.test(met) && ho.length > 1 && !/Nem létszükséglet/.test(met)) {
      if (/előző évi hajtás|röviddel a virágzás/i.test(met)) add((ho[ho.length - 1] % 12) + 1, 'virag-utan-metszes', 'metszes', 'Metszés közvetlenül virágzás után', 'Előző évi hajtásain virágzik: most vágd vissza, később már a jövő évi bimbókat vágnád le.', p);
      else for (const h of ho.slice(1)) add(h, 'elnyilt', 'viragzas', 'Elnyílt virágok levágása', 'Az elnyílt virágokat, virágszárakat vágd le – így tovább virágzik, és nem hoz magot.', p);
      metszesVolt = true;
    }
    if (/tavas/i.test(met)) { add(3, 'tavaszi-visszavagas', 'metszes', 'Tavaszi visszavágás', 'A tavaly elszáradt szárakat vágd vissza a talaj fölött, mielőtt az új hajtások megjelennek.', p); metszesVolt = true; }
    if (/ősz|össz/i.test(met)) { add(11, 'oszi-visszavagas', 'metszes', 'Őszi visszavágás', 'Az elszáradt szárakat, lombot vágd vissza a talajszint fölött.', p); metszesVolt = true; }
    if (/Alakító metszés/i.test(met)) { add(3, 'alakito', 'metszes', 'Alakító metszés', 'Lombfakadás előtt a keresztező, befelé növő ágak eltávolítása.', p); metszesVolt = true; }
    // --- metszés a nemzetség alapján, ha nincs megadva
    if (!metszesVolt) {
      if (FU.includes(g)) add(3, 'diszfu-vissza', 'metszes', 'Díszfüvek visszavágása', 'Vágd vissza a tavalyi szálakat 10–15 cm-re, mielőtt az új hajtások kinőnek.', p);
      else if (ORZOLD_FU.includes(g)) add(3, 'diszfu-fesules', 'metszes', 'Örökzöld díszfüvek kifésülése', 'Ne vágd vissza – kesztyűs kézzel fésüld ki az elszáradt leveleket.', p);
      else if (g === 'Lavandula') { add(4, 'levendula', 'metszes', 'Levendula metszése', 'Vágd vissza a tavalyi hajtásokat a zöld, leveles részig – a csupasz, fás részbe ne vágj.', p); add(8, 'levendula-nyar', 'metszes', 'Levendula nyírása virágzás után', 'Az elnyílt virágszárakat egy kevés lombbal együtt nyírd le.', p); }
      else if (g === 'Buddleja') add(3, 'nyariorgona', 'metszes', 'Nyári orgona erős visszavágása', 'Vágd vissza 30–40 cm-re – az idei hajtásain virágzik.', p);
      else if (g === 'Hydrangea' && /paniculata|arborescens/.test(p.latin)) add(3, 'hortenzia-bugas', 'metszes', 'Bugás / cserjés hortenzia metszése', 'Az idei hajtásokon virágzik: a tavalyi vesszőket 2–3 rügypárra vágd vissza.', p);
      else if (g === 'Hydrangea') add(4, 'hortenzia-kerti', 'metszes', 'Kerti hortenzia: csak a virágfejek', 'Csak az elszáradt virágfejeket vágd le az első ép rügypár fölött – a vesszőket ne!', p);
      else if (g === 'Salvia' && /yangii|Perovskia/.test(p.latin)) add(4, 'sudarzsalya', 'metszes', 'Sudárzsálya visszavágása', 'Április elején vágd vissza 30 cm-re.', p);
      else if (['Rosmarinus', 'Salvia'].includes(g) && /rosmarinus|officinalis/i.test(p.latin)) add(4, 'fuszer-nyiras', 'metszes', 'Fűszernövények enyhe nyírása', 'A fagyok után nyírd meg enyhén, hogy bokros maradjon (fás részbe ne vágj).', p);
      else if (g === 'Potentilla') add(3, 'pimpo', 'metszes', 'Cserjés pimpó ritkítása', 'A legöregebb ágak harmadát vágd ki tőből, a többit kurtítsd meg.', p);
      else if (!FAS.includes(g) && ho.length && p.kategoria === 'kert') add(3, 'tavaszi-visszavagas', 'metszes', 'Tavaszi visszavágás', 'A tavaly elszáradt szárakat vágd vissza a talaj fölött, mielőtt az új hajtások megjelennek.', p);
    }
    // --- ápolás
    if (/savanyú/i.test(apo)) add(4, 'savanyu-tap', 'tapanyag', 'Savanyú talajt kedvelők tápanyaga', 'Rododendron- vagy hortenziatáp, esetleg szerves trágya.', p);
    else if (/tavas/i.test(apo) && /tr[áa]gy|táp|komposzt/i.test(apo)) add(4, 'tavaszi-tap', 'tapanyag', 'Tavaszi tápanyag-utánpótlás', 'Lassan felszívódó évelőtáp vagy szerves trágya, komposzt a tövekhez.', p);
    else if (/alacsony nitrogén/i.test(apo)) add(4, 'tavaszi-tap', 'tapanyag', 'Tavaszi tápanyag-utánpótlás', 'Lassan felszívódó évelőtáp vagy szerves trágya, komposzt a tövekhez.', p);
    if (/nyár/i.test(apo) && /tr[áa]gy|táp/i.test(apo)) add(6, 'nyari-tap', 'tapanyag', 'Nyár eleji tápanyag', 'Egy kisebb adag lassan felszívódó tápanyag a virágzás erősítésére.', p);
    if (/ősszel/i.test(apo) && /tr[áa]gy|táp/i.test(apo)) add(10, 'oszi-tap', 'tapanyag', 'Őszi szerves trágya', 'Egy marék szerves trágya a tövek köré.', p);
    if (/Chelsea/i.test(apo)) add(5, 'chelsea', 'metszes', 'Chelsea chop', 'Május végén a hajtások harmadát vágd vissza – alacsonyabb, bokrosabb lesz és tovább virágzik.', p);
    if (/összekötni/i.test(apo)) add(11, 'osszekotes', 'tel', 'Díszfüvek összekötése', 'A magas füveket kösd össze, hogy a hó ne törje szét.', p);
    if (/első télen/i.test(apo)) add(11, 'elso-tel', 'tel', 'Első tél: takarás', 'A fiatal töveket takard lombbal vagy mulccsal a száraz hideg ellen.', p);
    // --- tél
    if (/NEM TÉLÁLLÓ|fagymentes|teleltet|egynyári/i.test(tel)) {
      add(10, 'beteleltetes', 'tel', 'Fagyérzékenyek: teleltetés vagy búcsú', 'Fagy előtt vidd fagymentes, világos helyre – vagy tavasszal pótold.', p);
      add(5, 'kiultetes', 'altalanos', 'Kiültetés / pótlás', 'Fagyosszentek után kerülhetnek vissza a kertbe.', p);
    } else if (/téli takarás/i.test(tel)) {
      add(11, 'teli-takaras', 'tel', 'Téli takarás', 'Lombbal, fenyőgallyal vagy takarófátyollal védd a tövet.', p);
      add(3, 'takaras-le', 'tel', 'Téli takarás levétele', 'Ha elmúltak a kemény fagyok, vedd le a takarást.', p);
    }
    if (/Későn hajt ki/i.test(p.megjegyzes || '')) add(4, 'kesoi', 'altalanos', 'Türelem: késői kihajtás', 'Ezek csak május körül hajtanak ki – ne ásd ki, ne ültess a helyükre!', p);
    if (/sok/.test(p.viz || '') && p.kategoria !== 'szoba') { add(7, 'ontozes', 'ontozes', 'Bőséges öntözés', 'Ezek nem száradhatnak ki: hőségben 2–3 naponta alaposan öntözd őket.', p); add(8, 'ontozes', 'ontozes', 'Bőséges öntözés', 'Ezek nem száradhatnak ki: hőségben 2–3 naponta alaposan öntözd őket.', p); }
  }
  const sorrend = Object.keys(TIPUSOK);
  return [...m.values()].sort((a, b) => a.honap - b.honap || sorrend.indexOf(a.tipus) - sorrend.indexOf(b.tipus));
}
