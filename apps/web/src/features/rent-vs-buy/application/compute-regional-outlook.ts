import type { ReferenceData } from '@rent-vs-buy/types';
import { runScenario } from './run-scenario';
import type { ScenarioInputs } from './engine-input/inputs-schema';
import {
  STATIC_DEFAULTS,
  medianSalePricePerM2Default,
  medianRentPerM2Default,
} from './engine-input/defaults';

export type Winner = 'buy' | 'rent';

export interface OutlookEntry {
  expWinner: Winner;
  wealthWinner: Winner;
  buyExp: number; // terminal cumulative cashflow paid — lower wins
  rentExp: number;
  buyWealth: number; // terminal net worth — higher wins
  rentWealth: number;
  hasData: boolean; // false ⇒ baseline-only (no local price/rent), greyed on the map
}

export interface RegionOutlookEntry extends OutlookEntry {
  muniCount: number; // all municipalities in the region
  dataMuniCount: number; // municipalities that had local data (the averaging basis)
}

export interface RegionalOutlook {
  horizonYears: number;
  municipalities: Record<string, OutlookEntry>; // by slug
  regions: Record<number, RegionOutlookEntry>; // by regionId
}

interface MunicipalityRef {
  slug: string;
  regionId: number;
}
interface RegionRef {
  id: number;
  name: string;
}

// Tie-breaks resolve to buy, matching the wireframe's `<=` / `>=`.
const expWinnerOf = (buyExp: number, rentExp: number): Winner => (buyExp <= rentExp ? 'buy' : 'rent');
const wealthWinnerOf = (buyWealth: number, rentWealth: number): Winner =>
  buyWealth >= rentWealth ? 'buy' : 'rent';

// A municipality has local data when both its median sale price and median rent
// exist in reference data. Without them the param builders fall back to national
// defaults, producing an identical baseline that must not be presented as a real
// signal — such municipalities are greyed and excluded from region averages.
function municipalityHasData(ref: ReferenceData, slug: string): boolean {
  return (
    medianSalePricePerM2Default(ref, slug, 'apartment') > 0 &&
    medianRentPerM2Default(ref, slug, 'apartment') > 0
  );
}

// Computes terminal rent-vs-buy outcomes (both Expenses and Wealth modes) under
// the default scenario for every municipality, plus region aggregates (mean over
// data-backed municipalities). The catalog is injected so this stays free of any
// presentation dependency.
export function computeRegionalOutlook(args: {
  referenceData: ReferenceData;
  municipalities: ReadonlyArray<MunicipalityRef>;
  regions: ReadonlyArray<RegionRef>;
  horizonYears?: number;
}): RegionalOutlook {
  const { referenceData: ref, municipalities, regions } = args;
  const horizonYears = args.horizonYears ?? STATIC_DEFAULTS.holdingPeriodYears;

  const municipalitiesOut: Record<string, OutlookEntry> = {};

  for (const m of municipalities) {
    const inputs: ScenarioInputs = { bm: m.slug, rm: m.slug, h: horizonYears };
    const result = runScenario(inputs, ref);
    const buyExp = result.buyTerminalWealth.cumulativeCashflowPaid;
    const rentExp = result.rentTerminalWealth.cumulativeCashflowPaid;
    const buyWealth = result.buyTerminalWealth.total;
    const rentWealth = result.rentTerminalWealth.total;
    municipalitiesOut[m.slug] = {
      expWinner: expWinnerOf(buyExp, rentExp),
      wealthWinner: wealthWinnerOf(buyWealth, rentWealth),
      buyExp,
      rentExp,
      buyWealth,
      rentWealth,
      hasData: municipalityHasData(ref, m.slug),
    };
  }

  const regionsOut: Record<number, RegionOutlookEntry> = {};

  for (const region of regions) {
    const members = municipalities.filter((m) => m.regionId === region.id);
    const dataMembers = members.filter((m) => municipalitiesOut[m.slug]?.hasData);
    const mean = (pick: (e: OutlookEntry) => number): number =>
      dataMembers.length === 0
        ? 0
        : dataMembers.reduce((sum, m) => sum + pick(municipalitiesOut[m.slug]!), 0) / dataMembers.length;

    const buyExp = mean((e) => e.buyExp);
    const rentExp = mean((e) => e.rentExp);
    const buyWealth = mean((e) => e.buyWealth);
    const rentWealth = mean((e) => e.rentWealth);

    regionsOut[region.id] = {
      expWinner: expWinnerOf(buyExp, rentExp),
      wealthWinner: wealthWinnerOf(buyWealth, rentWealth),
      buyExp,
      rentExp,
      buyWealth,
      rentWealth,
      hasData: dataMembers.length > 0,
      muniCount: members.length,
      dataMuniCount: dataMembers.length,
    };
  }

  return { horizonYears, municipalities: municipalitiesOut, regions: regionsOut };
}
