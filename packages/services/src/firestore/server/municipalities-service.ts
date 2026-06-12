import { z } from 'zod';
import { municipalitiesReferenceSchema, type MunicipalitiesReference } from '@rent-vs-buy/types';
import { getFirestore, type DocumentData, type Firestore } from '../../firebase-admin';

// Persists the Slovenian municipality codelist as its own snapshot
// collection — kept independent from `reference-data` because the codelist
// changes far less often, has a different consumer profile (UI dropdowns,
// slug resolution), and benefits from being read separately by the web app.
//
// Snapshot pattern mirrors ReferenceDataService: each refresh writes a new
// document; `getLatest()` returns the most recent. The single document holds
// the full `byCode` map — 213 entries × ~50 bytes is well under Firestore's
// 1MB document limit and gives both bulk and per-municipality lookups in a
// single read.

export const MUNICIPALITIES_COLLECTION = 'municipalities';

const SCHEMA_VERSION = 1;

const municipalitiesDocumentSchema = municipalitiesReferenceSchema.extend({
  ingestedAt: z.string().min(1),
  schemaVersion: z.number().int().positive(),
});

type MunicipalitiesDocument = z.infer<typeof municipalitiesDocumentSchema>;

export class MunicipalitiesService {
  constructor(private readonly db: Firestore = getFirestore()) {}

  async create(data: MunicipalitiesReference): Promise<string> {
    const document: MunicipalitiesDocument = {
      ...data,
      ingestedAt: new Date().toISOString(),
      schemaVersion: SCHEMA_VERSION,
    };
    const validated = municipalitiesDocumentSchema.parse(document);
    const ref = await this.db
      .collection(MUNICIPALITIES_COLLECTION)
      .add(validated as DocumentData);
    return ref.id;
  }

  async getLatest(): Promise<MunicipalitiesReference> {
    const snap = await this.db
      .collection(MUNICIPALITIES_COLLECTION)
      .orderBy('ingestedAt', 'desc')
      .limit(1)
      .get();
    if (snap.empty) {
      throw new Error('MunicipalitiesService.getLatest: no snapshots in municipalities collection');
    }
    return municipalitiesReferenceSchema.parse(snap.docs[0]!.data());
  }
}
