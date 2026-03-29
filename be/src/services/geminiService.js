import Groq from 'groq-sdk';

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const PRIORITY_TYPES = [
  'Museo', 'Castello', 'Galleria', 'Sito archeologico', 'Rovine',
  'Acquario', 'Zoo', 'Attrazione', 'Belvedere', 'Monumento',
  'Parco', 'Giardino', 'Chiesa', 'Luogo di culto', 'Stadio', 'Riserva naturale',
];

const TARGET_RESULTS = 20;

export async function curatePOIsWithAI(pois, location, availableHours) {
  // Porta il limite a 60 così l'AI ha abbastanza materiale per sceglierne 20
  const sorted = [...pois].sort((a, b) => {
    const ai = PRIORITY_TYPES.indexOf(a.type);
    const bi = PRIORITY_TYPES.indexOf(b.type);
    return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
  });
 
  // const trimmedPois = sorted.slice(0, 60);
  const trimmedPois = sorted;

  const poisSummary = trimmedPois
    .map((p, i) => `${i}.[${p.type}]${p.name}`)
    .join('\n');

  // Numero target adattato: se i POI disponibili sono meno di 20 chiediamo tutti quelli che ci sono
  const target = Math.min(TARGET_RESULTS, trimmedPois.length);

  const prompt = `Turismo a ${location}, ${availableHours}h disponibili.
POI disponibili (${trimmedPois.length} totali):
${poisSummary}

IMPORTANTE: devi restituire ESATTAMENTE ${target} posti, non di meno.
Includi TUTTI i tipi: musei, chiese, parchi, monumenti, belvedere, ecc.
Stima tempi necessari per visitare il posto.
Ordina in itinerario logico geografico.
Rispondi SOLO con un JSON array di esattamente ${target} oggetti, nessun testo, nessun backtick.
Formato: {"order":1,"originalIndex":0,"name":"...","type":"...","description":"...in italiano, max 2 frasi...","estimatedMinutes":20,"travelNotes":"..."}`;

  console.log(prompt)

  const completion = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    messages: [
      {
        role: 'system',
        content: `Sei un esperto di turismo. Restituisci SEMPRE esattamente ${target} risultati nell'array JSON. Non omettere mai elementi. Rispondi SOLO con JSON valido, senza markdown, senza backtick.`,
      },
      {
        role: 'user',
        content: prompt,
      },
    ],
    temperature: 0.3,
    max_tokens: 4000,
  });

  const text = completion.choices[0]?.message?.content || '';
  const clean = text.replace(/```json|```/gi, '').trim();

  console.log(clean);


  let aiSuggestions;
  try {
    aiSuggestions = JSON.parse(clean);
  } catch {
    throw new Error('Risposta AI non valida: impossibile parsare il JSON');
  }

  // Fallback: se l'AI ne restituisce comunque meno di target,
  // aggiungiamo i POI mancanti direttamente dalla lista grezza
  const usedIndexes = new Set(aiSuggestions.map(s => s.originalIndex));
  let order = aiSuggestions.length + 1;

  for (const [i, poi] of trimmedPois.entries()) {
    if (aiSuggestions.length >= target) break;
    if (usedIndexes.has(i)) continue;
    aiSuggestions.push({
      order: order++,
      originalIndex: i,
      name: poi.name,
      type: poi.type,
      description: `${poi.type} da visitare a ${location}.`,
      estimatedMinutes: 20,
      travelNotes: null,
    });
    usedIndexes.add(i);
  }

  return aiSuggestions.map((suggestion) => {
    const original = trimmedPois[suggestion.originalIndex] || {};
    return {
      order: suggestion.order,
      name: suggestion.name,
      type: suggestion.type,
      description: suggestion.description,
      estimatedMinutes: suggestion.estimatedMinutes,
      travelNotes: suggestion.travelNotes || null,
      lat: original.lat || null,
      lng: original.lng || null,
      website: original.website || null,
      wikipedia: original.wikipedia || null,
    };
  });
}
