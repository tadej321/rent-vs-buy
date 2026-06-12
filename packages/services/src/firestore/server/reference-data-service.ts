import { z } from 'zod';
import { referenceDataSchema, type ReferenceData } from '@rent-vs-buy/types';
import { getFirestore, type DocumentData, type Firestore } from '../../firebase-admin';

// Persists the composed `ReferenceData` document — the single canonical
// reference-data snapshot consumed by the web app. Concept slices nest under
// their concept key in the document; storage metadata (ingestion timestamp,
// schema version) is stamped here so the orchestrator stays pure.

export const REFERENCE_DATA_COLLECTION = 'reference-data';

const SCHEMA_VERSION = 1;

const referenceDataDocumentSchema = referenceDataSchema.extend({
  ingestedAt: z.string().min(1),
  schemaVersion: z.number().int().positive(),
});

type ReferenceDataDocument = z.infer<typeof referenceDataDocumentSchema>;

export class ReferenceDataService {
  constructor(private readonly db: Firestore = getFirestore()) {}

  async create(data: ReferenceData): Promise<string> {
    const document: ReferenceDataDocument = {
      ...data,
      ingestedAt: new Date().toISOString(),
      schemaVersion: SCHEMA_VERSION,
    };
    const validated = referenceDataDocumentSchema.parse(document);
    const ref = await this.db
      .collection(REFERENCE_DATA_COLLECTION)
      .add(validated as DocumentData);
    return ref.id;
  }

  async getLatest(): Promise<ReferenceData> {
    const snap = await this.db
      .collection(REFERENCE_DATA_COLLECTION)
      .orderBy('ingestedAt', 'desc')
      .limit(1)
      .get();
    if (snap.empty) {
      throw new Error('ReferenceDataService.getLatest: no snapshots in reference-data collection');
    }
    return referenceDataSchema.parse(snap.docs[0]!.data());
  }
}
