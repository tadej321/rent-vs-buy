'use client';

import { useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useReducedMotion } from 'framer-motion';
import type {
  OutlookEntry,
  RegionalOutlook,
} from '@/features/rent-vs-buy/application/compute-regional-outlook';
import { fetchMapGeometry, type MapGeometry } from '@/features/rent-vs-buy/infrastructure/map-geometry-repository';
import type { RegionEntry } from '../scenario-form/municipalities';
import { ResultsModeSwitch } from '../results/results-mode-switch';
import { useOutlookSelection, type Mode } from './use-outlook-selection';
import { SloveniaMap, type MapLabel, type MapShape } from './slovenia-map';
import { MapLegend } from './map-legend';
import { OutlookRail, type RailSelection } from './outlook-rail';
import { ViewFullCalculationCta } from './view-full-calculation-cta';

interface RegionalOutlookMapProps {
  outlook: RegionalOutlook;
  regions: ReadonlyArray<RegionEntry>;
}

function fillFor(entry: OutlookEntry | undefined, mode: Mode): string {
  if (!entry || !entry.hasData) return 'var(--color-muted)';
  const winner = mode === 'exp' ? entry.expWinner : entry.wealthWinner;
  return winner === 'buy' ? 'var(--color-buy)' : 'var(--color-rent)';
}

export function RegionalOutlookMap({ outlook, regions }: RegionalOutlookMapProps) {
  const t = useTranslations('home');
  const reducedMotion = useReducedMotion();
  const sel = useOutlookSelection();
  const { state } = sel;

  const [geometry, setGeometry] = useState<MapGeometry | null>(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    const ctrl = new AbortController();
    fetchMapGeometry(ctrl.signal)
      .then(setGeometry)
      .catch((err) => {
        if (err?.name !== 'AbortError') setLoadError(true);
      });
    return () => ctrl.abort();
  }, []);

  const titleFor = (name: string, entry: OutlookEntry | undefined): string => {
    if (!entry || !entry.hasData) return `${name} — ${t('legend.noData')}`;
    const winner = state.mode === 'exp' ? entry.expWinner : entry.wealthWinner;
    return `${name} — ${winner === 'buy' ? t('legend.buyWins') : t('legend.rentWins')}`;
  };

  const view = useMemo(() => {
    if (!geometry) return null;
    if (state.level === 'regions') {
      const font = geometry.mapW / 82;
      const shapes: MapShape[] = geometry.regions.map((r) => {
        const entry = outlook.regions[r.id];
        return {
          key: `r-${r.id}`,
          kind: 'region',
          id: r.id,
          d: r.d,
          fill: fillFor(entry, state.mode),
          interactive: !!entry?.hasData,
          pinned: false,
          hovered: state.hoverKind === 'region' && state.hoverId === r.id,
          title: titleFor(r.name, entry),
        };
      });
      const labels: MapLabel[] = geometry.regions.map((r) => ({ key: `rl-${r.id}`, x: r.cx, y: r.cy, text: r.name, fontSize: font }));
      return { viewBox: geometry.viewBox, shapes, labels, drilled: false };
    }

    const region = geometry.regions.find((r) => r.id === state.regionId);
    const munis = geometry.munis.filter((m) => m.regionId === state.regionId);
    const pad = 8;
    const bb = region?.bbox ?? [0, 0, geometry.mapW, geometry.mapH];
    const vbW = bb[2] - bb[0] + pad * 2;
    const viewBox = `${bb[0] - pad} ${bb[1] - pad} ${vbW} ${bb[3] - bb[1] + pad * 2}`;
    const font = vbW / 82;
    const maxArea = munis.reduce((mx, m) => Math.max(mx, m.area), 0);
    const shapes: MapShape[] = munis.map((m) => {
      const entry = outlook.municipalities[m.slug];
      return {
        key: `m-${m.slug}`,
        kind: 'muni',
        id: m.slug,
        d: m.d,
        fill: fillFor(entry, state.mode),
        interactive: !!entry?.hasData,
        pinned: state.pinSlug === m.slug,
        hovered: state.hoverKind === 'muni' && state.hoverId === m.slug,
        title: titleFor(m.name, entry),
      };
    });
    const labels: MapLabel[] = munis
      .filter((m) => m.area >= maxArea * 0.07)
      .map((m) => ({ key: `ml-${m.slug}`, x: m.cx, y: m.cy, text: m.name, fontSize: font }));
    return { viewBox, shapes, labels, drilled: true };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geometry, outlook, state.level, state.mode, state.regionId, state.pinSlug, state.hoverKind, state.hoverId]);

  const selection = useMemo<RailSelection | null>(() => {
    const target = sel.railTarget;
    if (!target) return null;
    if (target.kind === 'region') {
      const entry = outlook.regions[target.id];
      const region = regions.find((r) => r.id === target.id);
      if (!entry || !region) return null;
      return { kind: 'region', entry, name: region.name, pinned: false, muniCount: entry.dataMuniCount };
    }
    const entry = outlook.municipalities[target.slug];
    if (!entry) return null;
    const geoMuni = geometry?.munis.find((m) => m.slug === target.slug);
    const region = geoMuni ? regions.find((r) => r.id === geoMuni.regionId) : undefined;
    return { kind: 'muni', entry, name: geoMuni?.name ?? target.slug, regionName: region?.name, pinned: target.pinned };
  }, [sel.railTarget, outlook, regions, geometry]);

  const ctaSlug = sel.railTarget?.kind === 'muni' ? sel.railTarget.slug : null;
  const drilled = state.level === 'munis';
  const drilledRegionName = drilled ? regions.find((r) => r.id === state.regionId)?.name ?? '' : '';
  const mapTitle = drilled
    ? t('map.muniTitle', { region: drilledRegionName, count: view?.shapes.length ?? 0 })
    : t('map.regionsTitle', { count: regions.length });
  const mapSub = drilled ? t('map.muniSub') : t('map.regionsSub');

  return (
    <main className="mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:px-8 lg:py-8">
      {/* MAP CARD */}
      <section className="rounded-lg border border-border bg-card p-5 shadow-card">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold">{mapTitle}</div>
            <div className="text-xs text-muted-foreground">{mapSub}</div>
          </div>
          {drilled && (
            <button
              type="button"
              onClick={sel.backToRegions}
              className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-foreground transition hover:bg-secondary"
            >
              ← {t('map.back')}
            </button>
          )}
        </div>

        <div
          className="relative overflow-hidden rounded-md border border-border"
          style={{ background: 'linear-gradient(180deg,#fbfdff,#f4f8fc)' }}
        >
          {!geometry || !view ? (
            <div
              className="flex items-center justify-center text-sm text-muted-foreground"
              style={{ aspectRatio: '720 / 460' }}
            >
              {loadError ? t('map.error') : t('map.loading')}
            </div>
          ) : (
            <div style={drilled ? { maxWidth: '80%', marginInline: 'auto' } : undefined}>
              <SloveniaMap
                viewBox={view.viewBox}
                shapes={view.shapes}
                labels={view.labels}
                reducedMotion={!!reducedMotion}
                onEnter={sel.hoverEnter}
                onLeave={sel.hoverLeave}
                onActivate={sel.activate}
              />
            </div>
          )}
        </div>

        <MapLegend mode={state.mode} horizonYears={outlook.horizonYears} />
      </section>

      {/* RAIL */}
      <aside className="flex flex-col gap-4 lg:sticky lg:top-20">
        <ResultsModeSwitch
          value={state.mode === 'exp' ? 'costs' : 'wealth'}
          onChange={(f) => sel.setMode(f === 'costs' ? 'exp' : 'wealth')}
        />
        <OutlookRail
          mode={state.mode}
          horizonYears={outlook.horizonYears}
          selection={selection}
          cta={<ViewFullCalculationCta slug={ctaSlug} mode={state.mode} />}
        />
      </aside>
    </main>
  );
}
