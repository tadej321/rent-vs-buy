'use client';

import { useEffect, useMemo, useState } from 'react';
import { geoMercator, geoCentroid, geoContains, geoPath } from 'd3-geo';
import type { Feature, FeatureCollection, Polygon, MultiPolygon } from 'geojson';

type RegionProps = { SR_ID: number; SR_UIME: string; POV_KM2: number };
type MuniProps = { OB_ID: number; OB_UIME: string; POV_KM2: number };
type RegionFeature = Feature<Polygon | MultiPolygon, RegionProps>;
type MuniFeature = Feature<Polygon | MultiPolygon, MuniProps>;
type RegionFC = FeatureCollection<Polygon | MultiPolygon, RegionProps>;
type MuniFC = FeatureCollection<Polygon | MultiPolygon, MuniProps>;

const MAP_W = 720;
const MAP_H = 460;

// GURS data uses clockwise winding (Esri convention). d3-geo treats GeoJSON as
// spherical geometry and expects RFC 7946 winding: exterior rings CCW, holes CW.
// Without rewinding, every polygon is interpreted as "everything outside this ring"
// — i.e. the whole sphere — and fitExtent collapses to a 4-pixel area.
// d3-geo treats GeoJSON spherically and uses the GeoJSON 2008 convention:
// exterior rings should be clockwise in (lon, lat), holes counterclockwise.
// (This is the opposite of RFC 7946's planar convention.) GURS data ships CCW
// exterior, which d3-geo reads as "everything outside this ring" — the whole
// sphere — so fitExtent collapses. Rewinding fixes it.
function ringSignedArea(ring: number[][]): number {
  let area = 0;
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    area += ring[i][0] * ring[j][1] - ring[j][0] * ring[i][1];
  }
  return area / 2;
}

function rewindRings(rings: number[][][]): number[][][] {
  return rings.map((ring, idx) => {
    const isExterior = idx === 0;
    const isCCW = ringSignedArea(ring) > 0;
    // exterior must be CW (not CCW); holes must be CCW
    const isCorrect = isExterior ? !isCCW : isCCW;
    return isCorrect ? ring : ring.slice().reverse();
  });
}

function rewindFeatureCollection<T extends FeatureCollection<Polygon | MultiPolygon, never>>(fc: T): T {
  for (const f of fc.features) {
    if (f.geometry.type === 'Polygon') {
      f.geometry.coordinates = rewindRings(f.geometry.coordinates);
    } else if (f.geometry.type === 'MultiPolygon') {
      f.geometry.coordinates = f.geometry.coordinates.map(rewindRings);
    }
  }
  return fc;
}

const PALETTE = [
  '#fde68a', '#fcd34d', '#fca5a5', '#f9a8d4',
  '#c4b5fd', '#a5b4fc', '#93c5fd', '#7dd3fc',
  '#67e8f9', '#6ee7b7', '#86efac', '#bef264',
];

export default function LocationDemoPage() {
  const [regions, setRegions] = useState<RegionFC | null>(null);
  const [municipalities, setMunicipalities] = useState<MuniFC | null>(null);
  const [selectedRegionId, setSelectedRegionId] = useState<number | null>(null);
  const [selectedMuniId, setSelectedMuniId] = useState<number | null>(null);
  const [hoveredRegionId, setHoveredRegionId] = useState<number | null>(null);
  const [hoveredMuniId, setHoveredMuniId] = useState<number | null>(null);

  useEffect(() => {
    fetch('/geo/SR.geojson').then((r) => r.json()).then((g) => setRegions(rewindFeatureCollection(g)));
    fetch('/geo/OB.geojson').then((r) => r.json()).then((g) => setMunicipalities(rewindFeatureCollection(g)));
  }, []);

  const muniToRegion = useMemo(() => {
    const map = new Map<number, number>();
    if (!regions || !municipalities) return map;
    for (const muni of municipalities.features) {
      const centroid = geoCentroid(muni);
      for (const region of regions.features) {
        if (geoContains(region, centroid)) {
          map.set(muni.properties.OB_ID, region.properties.SR_ID);
          break;
        }
      }
    }
    return map;
  }, [regions, municipalities]);

  const colorByRegionId = useMemo(() => {
    const m = new Map<number, string>();
    regions?.features.forEach((f, i) => m.set(f.properties.SR_ID, PALETTE[i % PALETTE.length]));
    return m;
  }, [regions]);

  const selectedRegion = useMemo<RegionFeature | null>(
    () => regions?.features.find((f) => f.properties.SR_ID === selectedRegionId) ?? null,
    [regions, selectedRegionId],
  );

  const municipalitiesInRegion = useMemo<MuniFC | null>(() => {
    if (!municipalities || selectedRegionId == null) return null;
    return {
      type: 'FeatureCollection',
      features: municipalities.features.filter(
        (f) => muniToRegion.get(f.properties.OB_ID) === selectedRegionId,
      ),
    };
  }, [municipalities, muniToRegion, selectedRegionId]);

  const pathGen = useMemo(() => {
    const p = geoMercator();
    const fitTarget: RegionFeature | RegionFC | null = selectedRegion ?? regions;
    if (fitTarget) p.fitExtent([[16, 16], [MAP_W - 16, MAP_H - 16]], fitTarget);
    return geoPath(p);
  }, [regions, selectedRegion]);

  const selectedMuniName =
    municipalities?.features.find((f) => f.properties.OB_ID === selectedMuniId)?.properties.OB_UIME ?? null;
  const hoveredRegionName =
    regions?.features.find((f) => f.properties.SR_ID === hoveredRegionId)?.properties.SR_UIME ?? null;
  const hoveredMuniName =
    municipalitiesInRegion?.features.find((f) => f.properties.OB_ID === hoveredMuniId)?.properties.OB_UIME ?? null;

  const inMuniView = selectedRegionId != null;

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Demo</p>
          <h1 className="mt-1 text-3xl font-semibold text-slate-900 md:text-4xl">
            Izberi regijo in občino
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Podatki:{' '}
            <a className="underline" href="https://github.com/stefanb/gurs-rpe" target="_blank" rel="noreferrer">
              GURS Register prostorskih enot
            </a>{' '}
            (CC-BY 4.0). Render: d3-geo + SVG.
          </p>
        </header>

        <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-medium text-slate-700">
                {inMuniView ? 'Občine v izbrani regiji' : 'Statistične regije Slovenije'}
              </h2>
              {inMuniView && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRegionId(null);
                    setSelectedMuniId(null);
                    setHoveredMuniId(null);
                  }}
                  className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-200"
                >
                  ← Nazaj na regije
                </button>
              )}
            </div>

            <div className="relative" style={{ aspectRatio: `${MAP_W} / ${MAP_H}` }}>
              {!regions ? (
                <div className="absolute inset-0 flex items-center justify-center text-sm text-slate-400">
                  Nalagam zemljevid…
                </div>
              ) : (
                <svg
                  viewBox={`0 0 ${MAP_W} ${MAP_H}`}
                  width="100%"
                  height="100%"
                  preserveAspectRatio="xMidYMid meet"
                  className="block"
                  style={{ background: '#f1f5f9' }}
                  role="img"
                  aria-label="Zemljevid Slovenije"
                >
                  {!inMuniView
                    ? regions.features.map((f) => {
                        const d = pathGen(f);
                        if (!d) return null;
                        const id = f.properties.SR_ID;
                        const isHover = hoveredRegionId === id;
                        const fill = colorByRegionId.get(id) ?? '#e2e8f0';
                        return (
                          <path
                            key={id}
                            d={d}
                            fill={fill}
                            stroke={isHover ? '#0f172a' : '#1e293b'}
                            strokeWidth={isHover ? 1.4 : 0.5}
                            strokeLinejoin="round"
                            style={{
                              cursor: 'pointer',
                              transition: 'stroke-width 120ms, filter 120ms',
                              filter: isHover ? 'brightness(1.05)' : 'none',
                            }}
                            onMouseEnter={() => setHoveredRegionId(id)}
                            onMouseLeave={() => setHoveredRegionId(null)}
                            onClick={() => setSelectedRegionId(id)}
                          />
                        );
                      })
                    : municipalitiesInRegion?.features.map((f) => {
                        const d = pathGen(f);
                        if (!d) return null;
                        const id = f.properties.OB_ID;
                        const isSelected = selectedMuniId === id;
                        const isHover = hoveredMuniId === id;
                        return (
                          <path
                            key={id}
                            d={d}
                            fill={isSelected ? '#0f172a' : isHover ? '#cbd5e1' : '#e2e8f0'}
                            stroke={isHover || isSelected ? '#0f172a' : '#475569'}
                            strokeWidth={isHover || isSelected ? 1 : 0.4}
                            strokeLinejoin="round"
                            style={{ cursor: 'pointer', transition: 'fill 120ms, stroke-width 120ms' }}
                            onMouseEnter={() => setHoveredMuniId(id)}
                            onMouseLeave={() => setHoveredMuniId(null)}
                            onClick={() => setSelectedMuniId(id)}
                          />
                        );
                      })}

                  {/* Labels rendered on top of all paths */}
                  {!inMuniView
                    ? regions.features.map((f) => {
                        const c = pathGen.centroid(f);
                        if (!Number.isFinite(c[0])) return null;
                        return (
                          <text
                            key={`label-${f.properties.SR_ID}`}
                            x={c[0]}
                            y={c[1]}
                            textAnchor="middle"
                            dy={3}
                            className="pointer-events-none select-none fill-slate-800"
                            style={{ font: '600 9px system-ui, sans-serif' }}
                          >
                            {f.properties.SR_UIME}
                          </text>
                        );
                      })
                    : municipalitiesInRegion?.features.map((f) => {
                        const area = pathGen.area(f);
                        if (area < 400) return null;
                        const c = pathGen.centroid(f);
                        if (!Number.isFinite(c[0])) return null;
                        const isSelected = selectedMuniId === f.properties.OB_ID;
                        return (
                          <text
                            key={`label-${f.properties.OB_ID}`}
                            x={c[0]}
                            y={c[1]}
                            textAnchor="middle"
                            dy={3}
                            className="pointer-events-none select-none"
                            style={{
                              font: '500 9px system-ui, sans-serif',
                              fill: isSelected ? '#fff' : '#334155',
                            }}
                          >
                            {f.properties.OB_UIME}
                          </text>
                        );
                      })}
                </svg>
              )}
            </div>
          </div>

          <aside className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <h3 className="text-sm font-medium text-slate-700">Izbira</h3>

            <dl className="mt-4 space-y-4">
              <div>
                <dt className="text-xs uppercase tracking-wide text-slate-400">Regija</dt>
                <dd className="mt-1 flex items-center gap-2 text-base font-semibold text-slate-900">
                  {selectedRegion && (
                    <span
                      aria-hidden
                      className="inline-block h-3 w-3 rounded"
                      style={{ background: colorByRegionId.get(selectedRegion.properties.SR_ID) }}
                    />
                  )}
                  {selectedRegion?.properties.SR_UIME ??
                    (hoveredRegionName ? `${hoveredRegionName} (pridrži)` : '—')}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-slate-400">Občina</dt>
                <dd className="mt-1 text-base font-semibold text-slate-900">
                  {selectedMuniName ?? (hoveredMuniName ? `${hoveredMuniName} (pridrži)` : '—')}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-slate-400">Št. občin v regiji</dt>
                <dd className="mt-1 text-base font-semibold text-slate-900">
                  {municipalitiesInRegion?.features.length ?? '—'}
                </dd>
              </div>
            </dl>

            <div className="mt-6 border-t border-slate-200 pt-4 text-xs text-slate-500">
              Ko bo zemljevid funkcionalen, bo izbira napajala referenčne podatke izračuna (najemnine, NUSZ, …).
            </div>

            <button
              type="button"
              disabled={!selectedMuniName}
              className="mt-6 w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              Potrdi izbiro
            </button>
          </aside>
        </div>
      </div>
    </div>
  );
}
