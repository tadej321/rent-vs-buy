import type { BuyParameters } from '@rent-vs-buy/types';
import type { RentParameters } from '@rent-vs-buy/types';
import type { Horizon } from '@rent-vs-buy/types';
import type { ComparisonResult } from '@rent-vs-buy/types';

export interface ComparisonCalculator {
  compare(input: {
    buy: BuyParameters;
    rent: RentParameters;
    horizon: Horizon;
    discountRate: number;
  }): Promise<ComparisonResult>;
}
