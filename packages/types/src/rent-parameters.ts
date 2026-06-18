export type FurnishedStatus = 'furnished' | 'semi_furnished' | 'unfurnished';

export type RentalPropertyType = 'apartment' | 'house' | 'studio' | 'room';

export type RentParameters = {
  // A — Tenancy identity
  monthlyRentBase: number;
  usableArea: number;
  propertyType: RentalPropertyType;
  municipalityId: string;
  furnished: FurnishedStatus;

  // B — One-time move-in costs
  securityDepositMonths: number;
  agencyFeeTenantMonths: number;
  moveInOneTimeCosts: number;
  furnishingsInitial: number;

  // C — Recurring monthly costs
  monthlyOperatingCosts: number;
  monthlyIndividualUtilities: number;
  annualMinorMaintenance: number;

  // D — Mobility / churn
  assumedMoveFrequencyYears: number;
  movingCostPerMove: number;

  // E — End of tenancy
  expectedDamageDeductionPct: number;

  // F — Investment side of renting.
  // Expected nominal EUR return on the rent-side equity-index account, pre-tax.
  // The user may override; otherwise the application layer falls back to
  // MacroReferenceData.equityIndexNominalReturnAnnualPercent.
  investmentReturnRate: number;
  // If false, the rent-side investment account is NOT seeded with the
  // buyer's purchase-side outflow. Models a household that would not
  // actually invest the down-payment-equivalent if they rented.
  investDownPayment: boolean;
  // Floor on the rent-side equity contribution each year: the renter invests
  // max(rent-vs-buy surplus, minimumYearlyInvestment). It keeps the renter
  // investing during the years renting is the more expensive option (when the
  // surplus is zero) instead of pausing entirely. Default 0 reproduces the pure
  // invest-the-differential comparison.
  minimumYearlyInvestment: number;

  // G — Macro assumptions
  rentIndexation: number;
  inflationCpi: number;
};
