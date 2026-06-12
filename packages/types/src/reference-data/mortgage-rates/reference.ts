import { z } from 'zod';

// The mortgage-rates slice of the assembled reference-data document.
// Domain: persistence. Assembled with sibling slices into the full
// reference-data document elsewhere.
export const mortgageRatesReferenceSchema = z.object({
  mortgageRateFixed: z.number().nonnegative().max(50),
  mortgageRateVariable: z.number().nonnegative().max(50),
});

export type MortgageRatesReference = z.infer<typeof mortgageRatesReferenceSchema>;

export function parseMortgageRatesReference(input: unknown): MortgageRatesReference {
  return mortgageRatesReferenceSchema.parse(input);
}
