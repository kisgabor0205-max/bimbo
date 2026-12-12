import { ALLATOK_SVG } from './udvozlo.js';
import { kezikonyvMegnyit } from './Beallitasok.jsx';

// első belépéskor (eszközönként, felhasználónként egyszer) megjelenő üdvözlő ablak
export default function Udvozlo({ nev, logo, db, onClose }) {
  return (
    <div className="udv-hatter" onClick={onClose}>
      <div className="udv" onClick={(e) => e.stopPropagation()}>
        <div className="udv-logo">{logo}</div>
        <h2>Szia{nev ? `, ${nev}` : ''}!</h2>
        <div className="udv-al">Üdv a kertbirodalmadban</div>
        <p>Itt van a kerted felülről, méretarányosan, a {db} növényed, egy katalógus több mint háromezer újabbal, egy tervező, és a kert teendői hónapról hónapra.</p>
        <div className="udv-rajz" dangerouslySetInnerHTML={{ __html: ALLATOK_SVG }} />
        <p className="udv-kez">Pista, Elza és Luna már körülnéztek. Most te jössz.</p>
        <div className="udv-gombok">
          <button className="masod-gomb" onClick={kezikonyvMegnyit}>📖 Kézikönyv</button>
          <button className="fo-gomb" onClick={onClose}>Kezdjük!</button>
        </div>
        <div className="small">A kézikönyvet később is megtalálod a Beállításokban.</div>
      </div>
    </div>
  );
}
