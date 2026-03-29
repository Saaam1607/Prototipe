import express from 'express';
import { geocodeLocation, fetchPOIs } from '../services/overpassService.js';
import { curatePOIsWithAI } from '../services/geminiService.js';
import { validateTripRequest } from '../utils/validation.js';

const router = express.Router();

/**
 * POST /api/trips/suggest
 *
 * Body:
 * {
 *   "location": "Torino",       // città o indirizzo
 *   "availableHours": 3,        // ore disponibili
 *   "radiusKm": 5               // (opzionale, default 5km)
 * }
 *
 * Response:
 * {
 *   "location": { "name": "...", "lat": ..., "lng": ... },
 *   "availableHours": 3,
 *   "totalEstimatedMinutes": 150,
 *   "places": [ { ... } ]
 * }
 */
router.post('/suggest', async (req, res, next) => {
  try {
    // 1. Validazione input
    const validation = validateTripRequest(req.body);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const { location, availableHours, radiusKm = 5 } = req.body;

    console.log(`📍 Richiesta: "${location}", ${availableHours}h, raggio ${radiusKm}km`);

    // 2. Geocodifica: nome città → coordinate
    console.log('🌍 Geocodifica in corso...');
    const coords = await geocodeLocation(location);
    console.log(`   → ${coords.displayName} (${coords.lat}, ${coords.lng})`);

    // 3. Recupero POI da OpenStreetMap
    console.log('🗺️  Recupero POI da OpenStreetMap...');
    const rawPOIs = await fetchPOIs(coords.lat, coords.lng, radiusKm);
    console.log(`   → ${rawPOIs.length} POI trovati`);

    if (rawPOIs.length === 0) {
      return res.json({
        location: { name: location, displayName: coords.displayName, lat: coords.lat, lng: coords.lng },
        availableHours,
        totalEstimatedMinutes: 0,
        places: [],
        message: 'Nessun punto di interesse trovato nel raggio specificato. Prova ad aumentare il raggio.',
      });
    }

    // 4. Filtraggio e curazione con AI
    console.log('🤖 Analisi AI in corso...');
    const curatedPlaces = await curatePOIsWithAI(rawPOIs, location, availableHours);
    console.log(`   → ${curatedPlaces.length} mete selezionate`);

    // 5. Calcolo minuti totali
    const totalEstimatedMinutes = curatedPlaces.reduce(
      (sum, p) => sum + (p.estimatedMinutes || 0), 0
    );

    // 6. Risposta
    res.json({
      location: {
        name: location,
        displayName: coords.displayName,
        lat: coords.lat,
        lng: coords.lng,
      },
      availableHours,
      radiusKm,
      totalEstimatedMinutes,
      places: curatedPlaces,
    });

  } catch (err) {
    next(err);
  }
});

export default router;
