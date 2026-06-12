import { describe, expect, it } from 'vitest';
import { DEFAULT_BUY_PARAMETERS } from '../apps/web/src/features/rent-vs-buy/application/run-buy-projection';
import { DEFAULT_RENT_PARAMETERS } from '../apps/web/src/features/rent-vs-buy/application/run-rent-projection';
import { buildBuyParameters } from '../apps/web/src/features/rent-vs-buy/presentation/url-state/build-buy-parameters';
import { buildRentParameters } from '../apps/web/src/features/rent-vs-buy/presentation/url-state/build-rent-parameters';
import { REFERENCE_DATA_FIXTURE } from './reference-data-fixture';

describe('default-parity', () => {
  it('build-buy-parameters with empty URL matches pre-refactor DEFAULT_BUY_PARAMETERS', () => {
    const built = buildBuyParameters({}, REFERENCE_DATA_FIXTURE);
    expect(built).toEqual(DEFAULT_BUY_PARAMETERS);
  });

  it('build-rent-parameters with empty URL matches pre-refactor DEFAULT_RENT_PARAMETERS', () => {
    const built = buildRentParameters({}, REFERENCE_DATA_FIXTURE);
    expect(built).toEqual(DEFAULT_RENT_PARAMETERS);
  });
});
