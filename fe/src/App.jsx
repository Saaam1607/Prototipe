import { useState, useRef, useEffect } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

// ─── Fix Leaflet default icon paths broken by Vite ───────────────────────────
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

// ─── Custom icons ─────────────────────────────────────────────────────────────
const originIcon = L.divIcon({
  className: '',
  html: `<div style="
    width:20px;height:20px;border-radius:50%;
    background:#b85c38;border:3px solid #fff;
    box-shadow:0 2px 8px rgba(184,92,56,0.5);
  "></div>`,
  iconAnchor: [10, 10],
})

const makePoiIcon = (order) => L.divIcon({
  className: '',
  html: `<div style="
    width:32px;height:32px;border-radius:50% 50% 50% 0;
    transform:rotate(-45deg);
    background:#c9a84c;border:2px solid #fff;
    box-shadow:0 3px 10px rgba(201,168,76,0.5);
    display:flex;align-items:center;justify-content:center;
  ">
    <span style="transform:rotate(45deg);font-size:12px;font-weight:700;color:#1a1612;">${order}</span>
  </div>`,
  iconAnchor: [16, 32],
  popupAnchor: [0, -34],
})

// ─── Map re-centering helper ──────────────────────────────────────────────────
function FlyToLocation({ center, zoom }) {
  const map = useMap()
  useEffect(() => {
    if (center) map.flyTo(center, zoom, { duration: 1.4 })
  }, [center, zoom])
  return null
}

// ─── Type icons ───────────────────────────────────────────────────────────────
const TYPE_EMOJI = {
  'Museo': '🏛️', 'Castello': '🏰', 'Galleria': '🖼️', 'Parco': '🌳',
  'Giardino': '🌸', 'Chiesa': '⛪', 'Luogo di culto': '🕌',
  'Monumento': '🗿', 'Belvedere': '🔭', 'Attrazione': '⭐',
  'Sito archeologico': '⚱️', 'Rovine': '🏚️', 'Stadio': '🏟️',
  'Riserva naturale': '🌿', 'Zoo': '🦁', 'Acquario': '🐠',
  'Opera d\'arte': '🎨',
}

// ─── Popup card ───────────────────────────────────────────────────────────────
function PopupCard({ place }) {
  const emoji = TYPE_EMOJI[place.type] || '📍'
  return (
    <div style={{ width: 240, background: '#fff', padding: '16px' }}>
      <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
        <span style={{
          background:'#c9a84c', color:'#1a1612',
          borderRadius:'50%', width:26, height:26,
          display:'flex', alignItems:'center', justifyContent:'center',
          fontWeight:700, fontSize:13, flexShrink:0
        }}>{place.order}</span>
        <span style={{ fontSize:11, color:'#8c8279', fontWeight:500, letterSpacing:'0.06em', textTransform:'uppercase' }}>
          {emoji} {place.type}
        </span>
      </div>
      <div style={{ fontFamily:'Playfair Display, serif', fontSize:16, fontWeight:700, color:'#1a1612', marginBottom:8, lineHeight:1.3 }}>
        {place.name}
      </div>
      <div style={{ fontSize:13, color:'#5a524a', lineHeight:1.6, marginBottom:10 }}>
        {place.description}
      </div>
      <div style={{ display:'flex', gap:12, fontSize:12 }}>
        <span style={{ color:'#6b7c5e', fontWeight:500 }}>⏱ {place.estimatedMinutes} min</span>
        {place.website && (
          <a href={place.website} target="_blank" rel="noreferrer"
            style={{ color:'#c9a84c', fontWeight:500, textDecoration:'none' }}>
            🌐 Sito web
          </a>
        )}
      </div>
      {place.travelNotes && (
        <div style={{
          marginTop:10, padding:'8px 10px',
          background:'#faf7f2', borderRadius:8,
          fontSize:12, color:'#8c8279', lineHeight:1.5,
          borderLeft:'3px solid #c9a84c'
        }}>
          {place.travelNotes}
        </div>
      )}
    </div>
  )
}

// ─── Sidebar card ─────────────────────────────────────────────────────────────
function PlaceCard({ place, onClick, active }) {
  const emoji = TYPE_EMOJI[place.type] || '📍'
  return (
    <div onClick={onClick} style={{
      padding: '16px 18px',
      borderRadius: 12,
      background: active ? '#fdf8ee' : '#fff',
      border: `1.5px solid ${active ? '#c9a84c' : '#ede8df'}`,
      cursor: 'pointer',
      transition: 'all 0.18s ease',
      animation: 'fadeUp 0.35s ease both',
      animationDelay: `${place.order * 60}ms`,
    }}>
      <div style={{ display:'flex', gap:12, alignItems:'flex-start' }}>
        <div style={{
          flexShrink:0, width:32, height:32, borderRadius:'50%',
          background: active ? '#c9a84c' : '#f0ebe0',
          color: active ? '#1a1612' : '#8c8279',
          display:'flex', alignItems:'center', justifyContent:'center',
          fontWeight:700, fontSize:14, transition:'all 0.18s',
        }}>{place.order}</div>
        <div style={{ flex:1, minWidth:0 }}>
          <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:3 }}>
            <span style={{ fontSize:11, color:'#8c8279', letterSpacing:'0.05em', textTransform:'uppercase' }}>
              {emoji} {place.type}
            </span>
          </div>
          <div style={{
            fontFamily:'Playfair Display, serif', fontSize:15,
            fontWeight:700, color:'#1a1612', lineHeight:1.3, marginBottom:6
          }}>{place.name}</div>
          <div style={{ fontSize:12.5, color:'#6b6058', lineHeight:1.55, marginBottom:8 }}>
            {place.description}
          </div>
          <div style={{ display:'flex', gap:14, fontSize:12 }}>
            <span style={{ color:'#6b7c5e', fontWeight:500 }}>⏱ {place.estimatedMinutes} min</span>
            {place.website && (
              <a href={place.website} target="_blank" rel="noreferrer"
                onClick={e => e.stopPropagation()}
                style={{ color:'#c9a84c', fontWeight:500, textDecoration:'none' }}>
                🌐 Sito
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [location, setLocation]     = useState('')
  const [hours, setHours]           = useState(3)
  const [radius, setRadius]         = useState(5)
  const [loading, setLoading]       = useState(false)
  const [error, setError]           = useState(null)
  const [result, setResult]         = useState(null)
  const [activePlace, setActivePlace] = useState(null)

  const mapCenter = result
    ? [result.location.lat, result.location.lng]
    : [45.464, 9.190] // Milano di default

  const markersRef = useRef({})

  const handleSearch = async (e) => {
    e.preventDefault()
    if (!location.trim()) return
    setLoading(true)
    setError(null)
    setResult(null)
    setActivePlace(null)

    try {
      const res = await fetch('/api/trips/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ location: location.trim(), availableHours: hours, radiusKm: radius }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Errore del server')
      setResult(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleCardClick = (place) => {
    setActivePlace(place.order)
    const marker = markersRef.current[place.order]
    if (marker) marker.openPopup()
  }

  const totalMin = result?.totalEstimatedMinutes || 0
  const totalH   = Math.floor(totalMin / 60)
  const totalM   = totalMin % 60

  return (
    <div style={{ display:'flex', height:'100vh', overflow:'hidden' }}>

      {/* ── Sidebar ── */}
      <div style={{
        width: 380, flexShrink: 0,
        display: 'flex', flexDirection: 'column',
        background: '#faf7f2',
        borderRight: '1.5px solid #ede8df',
        zIndex: 10,
        boxShadow: '2px 0 20px rgba(26,22,18,0.06)',
      }}>

        {/* Header */}
        <div style={{
          padding: '28px 24px 20px',
          borderBottom: '1.5px solid #ede8df',
          background: '#fff',
        }}>
          <div style={{
            fontFamily: 'Playfair Display, serif',
            fontSize: 28, fontWeight: 700,
            color: '#1a1612', letterSpacing: '-0.02em',
            marginBottom: 4,
          }}>
            Wandr <span style={{ color:'#c9a84c' }}>✦</span>
          </div>
          <div style={{ fontSize: 13, color: '#8c8279', fontWeight: 300 }}>
            Scopri i luoghi da visitare intorno a te
          </div>
        </div>

        {/* Search form */}
        <form onSubmit={handleSearch} style={{ padding: '20px 20px 16px' }}>
          {/* Location input */}
          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize:11, fontWeight:500, color:'#8c8279', letterSpacing:'0.08em', textTransform:'uppercase', display:'block', marginBottom:6 }}>
              Posizione
            </label>
            <div style={{ position:'relative' }}>
              <span style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', fontSize:16 }}>📍</span>
              <input
                type="text"
                value={location}
                onChange={e => setLocation(e.target.value)}
                placeholder="es. Treviso, Venezia, Roma..."
                style={{
                  width:'100%', padding:'11px 12px 11px 38px',
                  border:'1.5px solid #ede8df', borderRadius:10,
                  fontSize:14, color:'#1a1612', background:'#fff',
                  outline:'none', transition:'border-color 0.15s',
                  fontFamily:'DM Sans, sans-serif',
                }}
                onFocus={e => e.target.style.borderColor='#c9a84c'}
                onBlur={e => e.target.style.borderColor='#ede8df'}
              />
            </div>
          </div>

          {/* Sliders row */}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14, marginBottom:16 }}>
            {/* Hours */}
            <div>
              <label style={{ fontSize:11, fontWeight:500, color:'#8c8279', letterSpacing:'0.08em', textTransform:'uppercase', display:'flex', justifyContent:'space-between', marginBottom:6 }}>
                <span>Tempo</span>
                <span style={{ color:'#c9a84c', fontWeight:600 }}>{hours}h</span>
              </label>
              <input type="range" min={0.5} max={12} step={0.5}
                value={hours} onChange={e => setHours(parseFloat(e.target.value))}
                style={{ width:'100%', accentColor:'#c9a84c' }}
              />
              <div style={{ display:'flex', justifyContent:'space-between', fontSize:10, color:'#bbb', marginTop:2 }}>
                <span>30 min</span><span>12 h</span>
              </div>
            </div>

            {/* Radius */}
            <div>
              <label style={{ fontSize:11, fontWeight:500, color:'#8c8279', letterSpacing:'0.08em', textTransform:'uppercase', display:'flex', justifyContent:'space-between', marginBottom:6 }}>
                <span>Raggio</span>
                <span style={{ color:'#c9a84c', fontWeight:600 }}>{radius} km</span>
              </label>
              <input type="range" min={1} max={30} step={1}
                value={radius} onChange={e => setRadius(parseInt(e.target.value))}
                style={{ width:'100%', accentColor:'#c9a84c' }}
              />
              <div style={{ display:'flex', justifyContent:'space-between', fontSize:10, color:'#bbb', marginTop:2 }}>
                <span>1 km</span><span>30 km</span>
              </div>
            </div>
          </div>

          {/* Submit */}
          <button type="submit" disabled={loading || !location.trim()} style={{
            width:'100%', padding:'13px',
            background: loading || !location.trim() ? '#d4cfc6' : '#1a1612',
            color: '#fff', border:'none', borderRadius:10,
            fontSize:14, fontWeight:500, cursor: loading || !location.trim() ? 'not-allowed' : 'pointer',
            fontFamily:'DM Sans, sans-serif',
            transition:'background 0.2s, transform 0.1s',
            display:'flex', alignItems:'center', justifyContent:'center', gap:8,
          }}>
            {loading
              ? <><span style={{ width:16, height:16, border:'2px solid #fff', borderTopColor:'transparent', borderRadius:'50%', display:'inline-block', animation:'spin 0.7s linear infinite' }}></span> Ricerca in corso...</>
              : '✦ Trova mete'
            }
          </button>
        </form>

        {/* Error */}
        {error && (
          <div style={{ margin:'0 20px 16px', padding:'12px 14px', background:'#fef2ee', border:'1.5px solid #f5c4b0', borderRadius:10, fontSize:13, color:'#b85c38' }}>
            ⚠️ {error}
          </div>
        )}

        {/* Results summary */}
        {result && (
          <div style={{ margin:'0 20px 12px', padding:'12px 14px', background:'#fff', border:'1.5px solid #e8d5a3', borderRadius:10 }}>
            <div style={{ fontSize:12, color:'#8c8279', marginBottom:3 }}>
              📍 {result.location.displayName.split(',').slice(0,2).join(',')}
            </div>
            <div style={{ fontSize:13, color:'#1a1612', fontWeight:500 }}>
              {result.places.length} mete · {totalH > 0 ? `${totalH}h ` : ''}{totalM > 0 ? `${totalM}min` : ''} totali
            </div>
          </div>
        )}

        {/* Loading skeleton */}
        {loading && (
          <div style={{ padding:'0 20px', display:'flex', flexDirection:'column', gap:10 }}>
            {[1,2,3].map(i => (
              <div key={i} style={{ height:100, borderRadius:12, background:'#ede8df', animation:'pulse 1.4s ease infinite', animationDelay:`${i*200}ms` }} />
            ))}
          </div>
        )}

        {/* Places list */}
        {result && result.places.length > 0 && (
          <div style={{ flex:1, overflowY:'auto', padding:'0 20px 20px', display:'flex', flexDirection:'column', gap:10 }}>
            {result.places.map(place => (
              <PlaceCard
                key={place.order}
                place={place}
                active={activePlace === place.order}
                onClick={() => handleCardClick(place)}
              />
            ))}
          </div>
        )}

        {result && result.places.length === 0 && (
          <div style={{ padding:'24px 20px', textAlign:'center', color:'#8c8279', fontSize:14 }}>
            Nessuna meta trovata. Prova ad aumentare il raggio.
          </div>
        )}
      </div>

      {/* ── Map ── */}
      <div style={{ flex:1, position:'relative' }}>
        <MapContainer
          center={mapCenter}
          zoom={13}
          style={{ width:'100%', height:'100%' }}
          zoomControl={false}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {result && (
            <>
              <FlyToLocation
                center={[result.location.lat, result.location.lng]}
                zoom={radius <= 3 ? 15 : radius <= 8 ? 13 : radius <= 15 ? 12 : 11}
              />

              {/* Origin marker */}
              <Marker
                position={[result.location.lat, result.location.lng]}
                icon={originIcon}
              />

              {/* Radius circle */}
              <Circle
                center={[result.location.lat, result.location.lng]}
                radius={radius * 1000}
                pathOptions={{ color:'#c9a84c', fillColor:'#c9a84c', fillOpacity:0.06, weight:1.5, dashArray:'6 4' }}
              />

              {/* POI markers */}
              {result.places.map(place => place.lat && place.lng && (
                <Marker
                  key={place.order}
                  position={[place.lat, place.lng]}
                  icon={makePoiIcon(place.order)}
                  ref={el => { if (el) markersRef.current[place.order] = el }}
                  eventHandlers={{ click: () => setActivePlace(place.order) }}
                >
                  <Popup>
                    <PopupCard place={place} />
                  </Popup>
                </Marker>
              ))}
            </>
          )}

          {/* Empty state overlay */}
          {!result && !loading && (
            <div style={{
              position:'absolute', top:'50%', left:'50%',
              transform:'translate(-50%,-50%)',
              background:'rgba(255,255,255,0.92)',
              backdropFilter:'blur(8px)',
              padding:'24px 32px', borderRadius:16,
              border:'1.5px solid #ede8df',
              textAlign:'center', zIndex:1000,
              boxShadow:'0 8px 32px rgba(26,22,18,0.10)',
              pointerEvents:'none',
            }}>
              <div style={{ fontSize:36, marginBottom:10 }}>🗺️</div>
              <div style={{ fontFamily:'Playfair Display, serif', fontSize:18, fontWeight:700, color:'#1a1612', marginBottom:6 }}>
                Dove vuoi esplorare?
              </div>
              <div style={{ fontSize:13, color:'#8c8279' }}>
                Inserisci una posizione e scopri le mete vicine
              </div>
            </div>
          )}
        </MapContainer>
      </div>
    </div>
  )
}
