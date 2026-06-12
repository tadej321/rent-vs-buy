import type { ReferenceData } from '@rent-vs-buy/types';

export interface HydrateReferenceDataUseCase {
  execute(input: { municipalityId: string }): Promise<ReferenceData>;
}
