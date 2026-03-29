/**
 * Servizio per recuperare punti di interesse da OpenStreetMap tramite Overpass API.
 * Completamente gratuito, nessun limite di utilizzo.
 */

const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';

// Categorie turistiche con i relativi tag OSM
const TOURISM_TAGS = [
  // Turismo diretto
  { key: 'tourism', values: ['museum', 'attraction', 'artwork', 'viewpoint', 'gallery', 'zoo', 'aquarium', 'theme_park'] },
  // Luoghi storici/religiosi
  { key: 'historic', values: ['monument', 'memorial', 'castle', 'ruins', 'archaeological_site', 'building'] },
  // Luoghi di culto rilevanti
  { key: 'amenity', values: ['place_of_worship'] },
  // Natura e svago
  { key: 'leisure', values: ['park', 'garden', 'nature_reserve', 'stadium', 'sports_centre'] },
];

/**
 * Geocodifica un indirizzo o nome città in coordinate lat/lng.
 * Usa Nominatim (OpenStreetMap), gratuito.
 */
export async function geocodeLocation(locationName) {
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(locationName)}&format=json&limit=1`;

  const response = await fetch(url, {
    headers: { 'User-Agent': 'TravelAdvisorApp/1.0' },
  });

  if (!response.ok) throw new Error('Errore nella geocodifica della posizione');

  const results = await response.json();
  if (!results.length) throw new Error(`Posizione non trovata: "${locationName}"`);

  return {
    lat: parseFloat(results[0].lat),
    lng: parseFloat(results[0].lon),
    displayName: results[0].display_name,
  };
}

/**
 * Costruisce la query Overpass per cercare POI in un'area circolare.
 */
function buildOverpassQuery(lat, lng, radiusMeters) {
  const filters = TOURISM_TAGS.map(({ key, values }) =>
    values.map((v) => `
      node["${key}"="${v}"](around:${radiusMeters},${lat},${lng});
      way["${key}"="${v}"](around:${radiusMeters},${lat},${lng});
      relation["${key}"="${v}"](around:${radiusMeters},${lat},${lng});
    `).join('')
  ).join('');

  return `
    [out:json][timeout:25];
    (
      ${filters}
    );
    out center tags;
  `;
}

/**
 * Mappa un elemento OSM grezzo in un oggetto pulito.
 */
function mapOsmElement(el) {
  const lat = el.lat ?? el.center?.lat;
  const lng = el.lon ?? el.center?.lon;
  if (!lat || !lng) return null;

  const tags = el.tags || {};
  const name = tags.name || tags['name:it'] || tags['name:en'];
  if (!name) return null; // Scarta elementi senza nome

  // Determina il tipo leggibile
  let type = 'Punto di interesse';
  if (tags.tourism === 'museum') type = 'Museo';
  else if (tags.tourism === 'attraction') type = 'Attrazione';
  else if (tags.tourism === 'viewpoint') type = 'Belvedere';
  else if (tags.tourism === 'gallery') type = 'Galleria';
  else if (tags.tourism === 'zoo') type = 'Zoo';
  else if (tags.tourism === 'aquarium') type = 'Acquario';
  else if (tags.tourism === 'artwork') type = 'Opera d\'arte';
  else if (tags.historic === 'castle') type = 'Castello';
  else if (tags.historic === 'monument' || tags.historic === 'memorial') type = 'Monumento';
  else if (tags.historic === 'ruins') type = 'Rovine';
  else if (tags.historic === 'archaeological_site') type = 'Sito archeologico';
  else if (tags.amenity === 'place_of_worship') type = tags.religion === 'christian' ? 'Chiesa' : 'Luogo di culto';
  else if (tags.leisure === 'park') type = 'Parco';
  else if (tags.leisure === 'garden') type = 'Giardino';
  else if (tags.leisure === 'stadium') type = 'Stadio';
  else if (tags.leisure === 'nature_reserve') type = 'Riserva naturale';

  return {
    name,
    type,
    lat,
    lng,
    address: tags['addr:street']
      ? `${tags['addr:street']} ${tags['addr:housenumber'] || ''}`.trim()
      : null,
    wikipedia: tags.wikipedia || null,
    website: tags.website || null,
  };
}

/**
 * Recupera i POI da OpenStreetMap in un raggio attorno alle coordinate date.
 * @param {number} lat
 * @param {number} lng
 * @param {number} radiusKm - raggio in km
 * @returns {Promise<Array>} lista di POI
 */
export async function fetchPOIs(lat, lng, radiusKm = 5) {
  const radiusMeters = radiusKm * 1000;
  const query = buildOverpassQuery(lat, lng, radiusMeters);

  const response = await fetch(OVERPASS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `data=${encodeURIComponent(query)}`,
  });

  if (!response.ok) throw new Error('Errore nel recupero dei POI da OpenStreetMap');

  const data = await response.json();
  const elements = data.elements || [];

  // Mappa, filtra null e deduplicati per nome
  const seen = new Set();
  const pois = [];
  for (const el of elements) {
    const poi = mapOsmElement(el);
    if (poi && !seen.has(poi.name)) {
      seen.add(poi.name);
      pois.push(poi);
    }
  }

  return pois;
}
