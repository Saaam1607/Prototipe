# Travel Advisor Backend

Backend Node.js che suggerisce mete turistiche basandosi su posizione e tempo disponibile.

## Stack

- **Express** — server HTTP
- **OpenStreetMap / Overpass API** — recupero POI (gratuito, nessun limite)
- **Nominatim** — geocodifica indirizzo → coordinate (gratuito)
- **Google Gemini 1.5 Flash** — selezione, ordinamento e descrizione delle mete (gratuito fino a 1500 req/giorno)

---

## Setup

### 1. Installa le dipendenze

```bash
npm install
```

### 2. Configura le variabili d'ambiente

```bash
cp .env.example .env
```

Apri `.env` e inserisci la tua chiave Gemini:

```
GEMINI_API_KEY=la_tua_chiave_qui
PORT=3000
```

> Ottieni la chiave gratuita su: https://aistudio.google.com/app/apikey

### 3. Avvia il server

```bash
# Produzione
npm start

# Sviluppo (auto-restart)
npm run dev
```

---

## API

### `POST /api/trips/suggest`

Suggerisce le mete da visitare in base a posizione e tempo disponibile.

**Request body:**
```json
{
  "location": "Torino",
  "availableHours": 3,
  "radiusKm": 5
}
```

| Campo | Tipo | Obbligatorio | Default | Note |
|---|---|---|---|---|
| `location` | string | ✅ | — | Città, indirizzo o landmark |
| `availableHours` | number | ✅ | — | Ore disponibili (es. 2.5) |
| `radiusKm` | number | ❌ | 5 | Raggio di ricerca in km (max 50) |

**Response:**
```json
{
  "location": {
    "name": "Torino",
    "displayName": "Torino, Piemonte, Italia",
    "lat": 45.0703,
    "lng": 7.6869
  },
  "availableHours": 3,
  "radiusKm": 5,
  "totalEstimatedMinutes": 170,
  "places": [
    {
      "order": 1,
      "name": "Museo Egizio",
      "type": "Museo",
      "description": "Uno dei più importanti musei egizi al mondo, con una collezione straordinaria di reperti antichi.",
      "estimatedMinutes": 90,
      "travelNotes": "Aperto dal martedì alla domenica, consigliato prenotare online.",
      "lat": 45.0685,
      "lng": 7.6833,
      "website": "https://museoegizio.it",
      "wikipedia": "it:Museo_Egizio"
    }
  ]
}
```

### `GET /health`

Health check del server.

---

## Struttura del progetto

```
travel-advisor/
├── src/
│   ├── index.js                  # Entry point, setup Express
│   ├── routes/
│   │   └── trips.js              # POST /api/trips/suggest
│   ├── services/
│   │   ├── overpassService.js    # Geocodifica + recupero POI da OSM
│   │   └── geminiService.js      # Curazione AI delle mete
│   └── utils/
│       └── validation.js         # Validazione input
├── .env.example
├── package.json
└── README.md
```

---

## Flusso interno

```
Request
  │
  ├─ 1. Validazione input
  │
  ├─ 2. Nominatim: "Torino" → { lat, lng }
  │
  ├─ 3. Overpass API: { lat, lng, radius } → lista grezza POI
  │
  └─ 4. Gemini AI: [POI grezzi + ore disponibili] → mete curate + descrizioni
          │
          └─ Response JSON finale
```

## Costi

| Servizio | Costo |
|---|---|
| Nominatim (geocodifica) | Gratuito |
| Overpass API (POI) | Gratuito |
| Gemini 1.5 Flash | Gratuito fino a 1500 req/giorno |
| **Totale fase early-stage** | **€0** |
