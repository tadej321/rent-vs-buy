// All-in annual maintenance rate, €/m²/year, as a linear curve that rises with
// building age. Maintenance tracks the physical building, not its market price,
// so this is anchored to floor area rather than value. The curve runs from
// `newRate` (a new building) to `agedRate` (at/after `ageCapYears`).
//
// Escalation over the projection horizon (CPI or a construction-cost index) is
// applied by the caller, NOT here — keeping the inflation choice at one site.

export function maintenanceCurveRatePerM2(
  age: number,
  newRate: number,
  agedRate: number,
  ageCapYears: number,
): number {
  const t = Math.min(Math.max(age, 0) / ageCapYears, 1);
  return newRate + (agedRate - newRate) * t;
}

export type EffectiveMaintenanceRateInput = {
  buildingAge: number;
  year: number;
  newRate: number;
  agedRate: number;
  ageCapYears: number;
  // The user's current (today's) all-in €/m²/yr. When provided, the curve is
  // re-levelled to this anchor while preserving its age shape.
  override?: number;
};

export function effectiveMaintenanceRatePerM2({
  buildingAge,
  year,
  newRate,
  agedRate,
  ageCapYears,
  override,
}: EffectiveMaintenanceRateInput): number {
  const baseRate = maintenanceCurveRatePerM2(buildingAge + year, newRate, agedRate, ageCapYears);
  if (override === undefined) return baseRate;
  const anchor = maintenanceCurveRatePerM2(buildingAge, newRate, agedRate, ageCapYears);
  const factor = anchor === 0 ? 1 : override / anchor;
  return baseRate * factor;
}
