// Precomputes projected SVG geometry for the homepage map from the GURS RPE
// geojson in apps/web/public/geo. Run once and commit the output; the homepage
// must not ship 1 MB+ of geojson or run d3-geo in the browser.
//
//   node scripts/generate-map-geometry.mjs
//
// One country-wide geoMercator (720x460) projects both regions and municipalities
// into the SAME space, so drilling into a region is a pure SVG viewBox change to
// that region's bbox — no reprojection. Region assignment + slug use the IDENTICAL
// algorithm as scripts/generate-municipality-catalog.mjs, so geometry slugs/region
// ids line up with the catalog and the slug-keyed reference data.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const require = createRequire(import.meta.url);
const d3geoEntry = require.resolve('d3-geo', { paths: [join(ROOT, 'apps/web/node_modules'), ROOT] });
const d3geo = await import(pathToFileURL(d3geoEntry).href);
const { geoMercator, geoPath, geoCentroid, geoContains, geoDistance } = d3geo.default ?? d3geo;

const GEO_DIR = join(ROOT, 'apps/web/public/geo');
const OUT_DIR = join(ROOT, 'apps/web/public/map');
const OUT = join(OUT_DIR, 'slovenia-geometry.json');

const MAP_W = 720;
const MAP_H = 460;
const PAD = 16;

function slugify(name) {
  return name
    .toLowerCase()
    .replace(/[čć]/g, 'c')
    .replace(/š/g, 's')
    .replace(/ž/g, 'z')
    .replace(/đ/g, 'd')
    .replace(/[–]/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/^-+|-+$/g, '');
}

function ringSignedArea(ring) {
  let area = 0;
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    area += ring[i][0] * ring[j][1] - ring[j][0] * ring[i][1];
  }
  return area / 2;
}

function rewindRings(rings) {
  return rings.map((ring, idx) => {
    const isExterior = idx === 0;
    const isCCW = ringSignedArea(ring) > 0;
    const isCorrect = isExterior ? !isCCW : isCCW;
    return isCorrect ? ring : ring.slice().reverse();
  });
}

function rewind(fc) {
  for (const f of fc.features) {
    if (f.geometry.type === 'Polygon') f.geometry.coordinates = rewindRings(f.geometry.coordinates);
    else if (f.geometry.type === 'MultiPolygon')
      f.geometry.coordinates = f.geometry.coordinates.map(rewindRings);
  }
  return fc;
}

const r1 = (n) => Math.round(n * 10) / 10;
const roundPath = (d) =>
  d.replace(/-?\d+\.?\d*/g, (m) => String(Math.round(parseFloat(m) * 10) / 10));

const regionsFC = rewind(JSON.parse(readFileSync(`${GEO_DIR}/SR.geojson`, 'utf8')));
const muniFC = rewind(JSON.parse(readFileSync(`${GEO_DIR}/OB.geojson`, 'utf8')));

// One country-wide projection fitted to all regions.
const proj = geoMercator().fitExtent([[PAD, PAD], [MAP_W - PAD, MAP_H - PAD]], regionsFC);
const pathGen = geoPath(proj);

// muni -> region: centroid containment, nearest-centroid fallback (same as catalog).
const regionCentroids = new Map(regionsFC.features.map((r) => [r.properties.SR_ID, geoCentroid(r)]));
function regionIdFor(feature) {
  const centroid = geoCentroid(feature);
  for (const r of regionsFC.features) {
    if (geoContains(r, centroid)) return r.properties.SR_ID;
  }
  let best = Infinity;
  let id = null;
  for (const [rid, c] of regionCentroids) {
    const d = geoDistance(centroid, c);
    if (d < best) {
      best = d;
      id = rid;
    }
  }
  return id;
}

const regions = regionsFC.features
  .map((f) => {
    const d = pathGen(f);
    const [cx, cy] = pathGen.centroid(f);
    const b = pathGen.bounds(f); // [[x0,y0],[x1,y1]]
    return {
      id: f.properties.SR_ID,
      name: f.properties.SR_UIME,
      d: roundPath(d),
      cx: r1(cx),
      cy: r1(cy),
      bbox: [r1(b[0][0]), r1(b[0][1]), r1(b[1][0]), r1(b[1][1])],
    };
  })
  .sort((a, b) => a.id - b.id);

const munis = muniFC.features
  .map((f) => {
    const d = pathGen(f);
    const [cx, cy] = pathGen.centroid(f);
    return {
      slug: slugify(f.properties.OB_UIME),
      name: f.properties.OB_UIME,
      regionId: regionIdFor(f),
      d: roundPath(d),
      cx: r1(cx),
      cy: r1(cy),
      area: Math.round(pathGen.area(f)),
    };
  })
  .sort((a, b) => a.name.localeCompare(b.name, 'sl'));

// --- assertions: fail loudly if the source geometry drifts ---
const errors = [];
if (regions.length !== 12) errors.push(`expected 12 regions, got ${regions.length}`);
if (munis.length !== 212) errors.push(`expected 212 municipalities, got ${munis.length}`);
const dupes = [...new Set(munis.map((m) => m.slug).filter((s, i, a) => a.indexOf(s) !== i))];
if (dupes.length) errors.push(`duplicate slugs: ${dupes.join(', ')}`);
const regionIds = new Set(regions.map((r) => r.id));
for (const m of munis) {
  if (!regionIds.has(m.regionId)) errors.push(`muni ${m.slug} has unknown regionId ${m.regionId}`);
}
for (const r of regions) {
  if (!munis.some((m) => m.regionId === r.id)) errors.push(`region ${r.id} (${r.name}) has no municipalities`);
}
if (errors.length) {
  console.error('Geometry generation FAILED:\n  ' + errors.join('\n  '));
  process.exit(1);
}

mkdirSync(OUT_DIR, { recursive: true });
const out = { viewBox: `0 0 ${MAP_W} ${MAP_H}`, mapW: MAP_W, mapH: MAP_H, regions, munis };
writeFileSync(OUT, JSON.stringify(out));

const sizeKb = Math.round(Buffer.byteLength(JSON.stringify(out)) / 1024);
console.log(
  `Wrote ${OUT}\n  ${regions.length} regions, ${munis.length} municipalities, 0 duplicate slugs, ${sizeKb} KB`,
);
