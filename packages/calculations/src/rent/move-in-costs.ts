import type { RentParameters } from '@rent-vs-buy/types';
import type { RentMoveInBreakdown } from '@rent-vs-buy/types';

export function moveInCosts(params: RentParameters): RentMoveInBreakdown {
  const securityDeposit = params.securityDepositMonths * params.monthlyRentBase;
  const agencyFee = params.agencyFeeTenantMonths * params.monthlyRentBase;
  const moveInOneTime = params.moveInOneTimeCosts;
  const furnishings = params.furnishingsInitial;
  return {
    securityDeposit,
    agencyFee,
    moveInOneTime,
    furnishings,
    total: securityDeposit + agencyFee + moveInOneTime + furnishings,
  };
}
