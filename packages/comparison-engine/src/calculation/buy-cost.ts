import type { BuyParameters } from '@rent-vs-buy/types';
import type { AverageAnnualBuyCost } from '@rent-vs-buy/types';
import { BuyProjection } from './buy-projection';

export function computeAverageAnnualBuyCost(params: BuyParameters): AverageAnnualBuyCost {
  return new BuyProjection(params, { years: params.holdingPeriodYears }).averageAnnualCost();
}
