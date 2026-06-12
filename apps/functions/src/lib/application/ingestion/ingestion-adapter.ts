// Base contract for any ingestion source. Each subclass declares its own
// output shape T — the orchestrator translates those per-adapter outputs into
// a single FirestoreReferenceData before writing.
export abstract class IngestionAdapter<T> {
  abstract readonly sourceId: string;
  abstract readonly description: string;
  abstract fetch(): Promise<T[]>;
  abstract validate(raw: unknown): T;
}
