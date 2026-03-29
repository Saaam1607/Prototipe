/**
 * Valida il body della richiesta POST /api/trips/suggest
 * Restituisce { valid: true } oppure { valid: false, error: "..." }
 */
export function validateTripRequest(body) {
  const { location, availableHours, radiusKm } = body;

  if (!location || typeof location !== 'string' || location.trim().length < 2) {
    return { valid: false, error: '"location" è obbligatorio e deve essere una stringa (es. "Torino" o "Via Roma, Milano")' };
  }

  if (availableHours === undefined || availableHours === null) {
    return { valid: false, error: '"availableHours" è obbligatorio (es. 3 per 3 ore)' };
  }

  const hours = parseFloat(availableHours);
  if (isNaN(hours) || hours <= 0 || hours > 24) {
    return { valid: false, error: '"availableHours" deve essere un numero tra 0 e 24' };
  }

  if (radiusKm !== undefined) {
    const radius = parseFloat(radiusKm);
    if (isNaN(radius) || radius <= 0 || radius > 50) {
      return { valid: false, error: '"radiusKm" deve essere un numero tra 1 e 50' };
    }
  }

  return { valid: true };
}
