import { PLACES } from '@/lib/campus-data';
import { ADDRESS, LANDMARK, MAP_QUERY, MAP_EMBED_SRC, PHONE_DISPLAY, PHONE_TEL } from '@/lib/campus-config';

export default function CampusPage() {
  const q = encodeURIComponent(MAP_QUERY);
  return (
    <main>
      <p><a href="/">← Back</a></p>
      <h1>Find us</h1>
      <p className="muted">{ADDRESS.join(', ')}. {LANDMARK}.</p>

      <div className="map-wrap">
        <iframe title="Map showing the location of Grace Peniel College" src={MAP_EMBED_SRC} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
      </div>
      <p style={{ marginTop: 12 }}>
        <a className="btn" href={`https://www.google.com/maps/dir/?api=1&destination=${q}`} target="_blank" rel="noopener noreferrer">Get directions</a>
        <a className="btn" href={`https://www.google.com/maps/search/?api=1&query=${q}`} target="_blank" rel="noopener noreferrer">Open in Google Maps</a>
        <a className="btn" href={`tel:${PHONE_TEL}`}>Call {PHONE_DISPLAY}</a>
      </p>

      <h2>On campus</h2>
      <div className="grid" style={{ alignItems: 'stretch' }}>
        {PLACES.map((p) => (
          <div className="card" key={p.id} style={{ margin: 0 }}>
            <strong>{p.name}</strong>
            <p className="muted" style={{ margin: '6px 0 0' }}>{p.desc}</p>
          </div>
        ))}
      </div>
    </main>
  );
}
