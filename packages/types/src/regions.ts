// Cohesion-region buckets used by the calculator's regional reference data.
// 'ljubljana'  → City of Ljubljana only
// 'coast'      → Slovenian Riviera (Koper, Izola, Piran, Ankaran)
// 'rest'       → everything else
export type SIRegion = 'ljubljana' | 'coast' | 'rest';

// Dwelling classes used by the calculator's per-class reference data
// (maintenance, sale prices, etc.).
export type DwellingClass = 'apartment' | 'house';
