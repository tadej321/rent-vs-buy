import JSZip from 'jszip';

// Unzips an ETN ZIP archive in memory and returns its CSV contents keyed by
// recognisable filename suffix (POSLI, DELISTAVB, sifranti). The actual
// filenames carry a date stamp and yearly prefix — e.g.
// "ETN_SLO_2024_KPP_KPP_POSLI_20260517.csv" — so we key by suffix rather
// than literal name to avoid coupling to GURS's filename convention.

export type EtnZipKind = 'posli' | 'delistavb' | 'sifranti';

export type EtnZipContents = Partial<Record<EtnZipKind, string>>;

const KIND_PATTERNS: Array<{ kind: EtnZipKind; matches: (name: string) => boolean }> = [
  // Order matters: sifranti must match before POSLI/DELISTAVB which both
  // contain the word POSLI in filenames like KPP_POSLI / NP_POSLI.
  { kind: 'sifranti', matches: (n) => /sifranti/i.test(n) },
  { kind: 'delistavb', matches: (n) => /DELISTAVB/i.test(n) },
  { kind: 'posli', matches: (n) => /POSLI/i.test(n) },
];

export async function unzipEtnEntries(bytes: ArrayBuffer): Promise<EtnZipContents> {
  const zip = await JSZip.loadAsync(bytes);
  const result: EtnZipContents = {};
  const entries = Object.values(zip.files).filter((f) => !f.dir);
  for (const entry of entries) {
    const kind = KIND_PATTERNS.find((p) => p.matches(entry.name))?.kind;
    if (!kind) continue;
    if (result[kind] !== undefined) {
      throw new Error(
        `gurs-zip: multiple ${kind} entries in archive (latest: ${entry.name})`,
      );
    }
    result[kind] = await entry.async('string');
  }
  return result;
}
