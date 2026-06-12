import { describe, expect, it } from 'vitest';
import { buildBuyParameters } from '../apps/web/src/features/rent-vs-buy/presentation/engine-input/build-buy-parameters';
import { buildRentParameters } from '../apps/web/src/features/rent-vs-buy/presentation/engine-input/build-rent-parameters';
import { runComparison } from '../apps/web/src/features/rent-vs-buy/application/run-comparison';
import { STATIC_DEFAULTS } from '../apps/web/src/features/rent-vs-buy/presentation/engine-input/defaults';
import { REFERENCE_DATA_FIXTURE } from './reference-data-fixture';
import type { ScenarioInputs } from '../apps/web/src/features/rent-vs-buy/presentation/engine-input/inputs-schema';

function run(bpt: ScenarioInputs['bpt']) {
  const inputs: ScenarioInputs = { bpt } as ScenarioInputs;
  const buy = buildBuyParameters(inputs, REFERENCE_DATA_FIXTURE);
  const rent = buildRentParameters(inputs, REFERENCE_DATA_FIXTURE);
  const r = runComparison({
    buy,
    rent,
    years: inputs.h ?? STATIC_DEFAULTS.holdingPeriodYears,
    discountRate: STATIC_DEFAULTS.discountRate / 100,
  });
  return { npvBuy: r.npvBuy, npvRent: r.npvRent, breakEvenYear: r.breakEvenYear };
}

describe('property-type reversibility (engine + build path)', () => {
  it('apartment → house → apartment returns the identical result', () => {
    const a1 = run('apartment_resale');
    run('house_resale');
    const a2 = run('apartment_resale');
    expect(a2).toEqual(a1);
  });
});
