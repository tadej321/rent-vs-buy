import { describe, it, expect } from 'vitest';
import { buildFormDefaults, formToInputs, inputsToFormValues } from '@/features/rent-vs-buy/presentation/inputs/form-shape';
import { scenarioInputsSchema } from '@/features/rent-vs-buy/application/engine-input/inputs-schema';

describe('inputsToFormValues', () => {
  it('overlays URL-present keys and keeps base defaults for the rest', () => {
    const base = buildFormDefaults();
    const inputs = scenarioInputsSchema.parse({ bm: 'maribor', rm: 'maribor', h: '10', view: 'wealth' });
    const v = inputsToFormValues(inputs, base);
    expect(v.buyMunicipalityId).toBe('maribor');
    expect(v.rentMunicipalityId).toBe('maribor');
    expect(v.holdingPeriodYears).toBe(10);
    // unrelated fields stay at base
    expect(v.downPaymentPct).toBe(base.downPaymentPct);
    expect(v.buyPropertyType).toBe(base.buyPropertyType);
  });

  it('round-trips through formToInputs for URL-present keys', () => {
    const base = buildFormDefaults();
    const inputs = scenarioInputsSchema.parse({ bm: 'koper', rm: 'koper', h: '20', dp: '15' });
    const round = formToInputs(inputsToFormValues(inputs, base));
    expect(round.bm).toBe('koper');
    expect(round.rm).toBe('koper');
    expect(round.h).toBe(20);
    expect(round.dp).toBe(15);
  });
});
