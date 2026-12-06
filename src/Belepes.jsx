import { useState } from 'react';
import { sb } from './adat.js';

const HIBAK = {
  'Invalid login credentials': 'Hibás e-mail-cím vagy jelszó.',
  'Email not confirmed': 'Az e-mail-cím még nincs megerősítve – nézd meg a postafiókodat.',
  'User already registered': 'Ezzel az e-mail-címmel már van fiók – lépj be.',
  'Password should be at least 6 characters.': 'A jelszó legalább 6 karakter legyen.',
};
const forditas = (m) => HIBAK[m] || m;

export default function Belepes({ nev, logo }) {
  const [mod, setMod] = useState('belep'); // belep | regisztral | elfelejtett
  const [email, setEmail] = useState('');
  const [jelszo, setJelszo] = useState('');
  const [uzenet, setUzenet] = useState(null);
  const [folyik, setFolyik] = useState(false);

  const kuld = async (e) => {
    e.preventDefault();
    setFolyik(true); setUzenet(null);
    try {
      const vissza = window.location.origin;
      if (mod === 'belep') {
        const { error } = await sb.auth.signInWithPassword({ email, password: jelszo });
        if (error) throw error;
      } else if (mod === 'regisztral') {
        const { data, error } = await sb.auth.signUp({ email, password: jelszo, options: { emailRedirectTo: vissza } });
        if (error) throw error;
        if (!data.session) setUzenet({ ok: true, szoveg: 'Küldtünk egy megerősítő levelet. Kattints a benne lévő linkre, és már bent is vagy.' });
      } else {
        const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: vissza });
        if (error) throw error;
        setUzenet({ ok: true, szoveg: 'Elküldtük a jelszó-visszaállító levelet.' });
      }
    } catch (err) {
      setUzenet({ ok: false, szoveg: forditas(err.message) });
    } finally { setFolyik(false); }
  };

  return (
    <div className="belepes">
      <form className="belepes-kartya" onSubmit={kuld}>
        <div className="belepes-logo">{logo}</div>
        <h1>{nev.cim}</h1>
        {nev.al && <div className="hand belepes-al">{nev.al}</div>}
        <label>E-mail-cím<input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        {mod !== 'elfelejtett' && (
          <label>Jelszó<input type="password" required minLength={6} autoComplete={mod === 'belep' ? 'current-password' : 'new-password'} value={jelszo} onChange={(e) => setJelszo(e.target.value)} /></label>
        )}
        <button className="fo-gomb" disabled={folyik}>
          {folyik ? 'Egy pillanat…' : mod === 'belep' ? 'Belépés' : mod === 'regisztral' ? 'Regisztráció' : 'Visszaállító levél küldése'}
        </button>
        {uzenet && <div className={'uzenet ' + (uzenet.ok ? 'ok' : 'hiba')} role="status">{uzenet.szoveg}</div>}
        <div className="belepes-linkek">
          {mod !== 'belep' && <button type="button" onClick={() => setMod('belep')}>Van már fiókom – belépés</button>}
          {mod !== 'regisztral' && <button type="button" onClick={() => setMod('regisztral')}>Új vagyok – regisztráció</button>}
          {mod === 'belep' && <button type="button" onClick={() => setMod('elfelejtett')}>Elfelejtettem a jelszavam</button>}
        </div>
      </form>
    </div>
  );
}
