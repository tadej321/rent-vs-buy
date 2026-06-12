import { z } from 'zod';

// JSON-STAT 2.0 utilities shared by SURS SiStat and Eurostat adapters.
// Spec: https://json-stat.org/format/
//
// Two value encodings appear in the wild:
//   - dense:  `value` is an array indexed by row-major position over dimensions
//              (SURS SiStat returns this).
//   - sparse: `value` is an object keyed by stringified flat index, with absent
//              keys representing nulls (Eurostat returns this).
// Helpers below cover both forms; pick the one matching your upstream.

const dimensionSchema = z.record(
  z.string(),
  z.object({
    category: z.object({
      index: z.record(z.string(), z.number().int().nonnegative()),
      label: z.record(z.string(), z.string()).optional(),
    }),
  }),
);

export const denseJsonStatSchema = z.object({
  value: z.array(z.number().finite().or(z.null())),
  dimension: dimensionSchema,
  id: z.array(z.string()),
  size: z.array(z.number().int().positive()),
});

export const sparseJsonStatSchema = z.object({
  value: z.record(z.string(), z.number().finite()),
  dimension: dimensionSchema.optional(),
  id: z.array(z.string()).optional(),
  size: z.array(z.number().int().positive()).optional(),
});

export type DenseJsonStat = z.infer<typeof denseJsonStatSchema>;
export type SparseJsonStat = z.infer<typeof sparseJsonStatSchema>;

export function pickLatestDense(ds: DenseJsonStat): number {
  for (let i = ds.value.length - 1; i >= 0; i -= 1) {
    const v = ds.value[i];
    if (typeof v === 'number') return v;
  }
  throw new Error('pickLatestDense: no numeric value in dataset');
}

export function pickLatestSparse(ds: SparseJsonStat): number {
  const flatKeys = Object.keys(ds.value)
    .map((k) => Number(k))
    .filter(Number.isFinite)
    .sort((a, b) => b - a);
  for (const k of flatKeys) {
    const v = ds.value[String(k)];
    if (typeof v === 'number') return v;
  }
  throw new Error('pickLatestSparse: no value in dataset');
}

export function pickLatestForCategory(
  ds: DenseJsonStat,
  dimensionId: string,
  categoryLabel: string,
): number {
  const dim = ds.dimension[dimensionId];
  if (!dim) throw new Error(`pickLatestForCategory: dimension "${dimensionId}" not found`);

  const categoryIdx = findCategoryIndex(dim.category, categoryLabel);
  if (categoryIdx === undefined) {
    throw new Error(`pickLatestForCategory: category "${categoryLabel}" not found`);
  }

  const dimPos = ds.id.indexOf(dimensionId);
  if (dimPos === -1) throw new Error(`pickLatestForCategory: id "${dimensionId}" missing in id[]`);

  for (let flat = ds.value.length - 1; flat >= 0; flat -= 1) {
    const v = ds.value[flat];
    if (typeof v !== 'number') continue;
    const indices = unflatten(flat, ds.size);
    if (indices[dimPos] === categoryIdx) return v;
  }
  throw new Error(
    `pickLatestForCategory: no value for "${categoryLabel}" in dimension "${dimensionId}"`,
  );
}

function findCategoryIndex(
  category: { index: Record<string, number>; label?: Record<string, string> },
  label: string,
): number | undefined {
  if (category.label) {
    for (const [code, lbl] of Object.entries(category.label)) {
      if (lbl === label) {
        const idx = category.index[code];
        if (idx !== undefined) return idx;
      }
    }
  }
  return category.index[label];
}

function unflatten(flat: number, sizes: ReadonlyArray<number>): number[] {
  const indices = new Array<number>(sizes.length).fill(0);
  let remainder = flat;
  for (let i = sizes.length - 1; i >= 0; i -= 1) {
    indices[i] = remainder % sizes[i];
    remainder = Math.floor(remainder / sizes[i]);
  }
  return indices;
}
