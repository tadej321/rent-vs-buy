// All-in annual maintenance rate, €/m²/year, as a linear curve that rises with
// building age. Escalation over the projection horizon is applied by the caller.

type EffectiveMaintenanceRateInput = {
  buildingAge: number;
  year: number;
  newRate: number;
  agedRate: number;
  ageCapYears: number;
  override?: number;
};

export function maintenanceCurveRatePerM2(
  age: number,
  newRate: number,
  agedRate: number,
  ageCapYears: number,
): number {
  const t = Math.min(Math.max(age, 0) / ageCapYears, 1);
  return newRate + (agedRate - newRate) * t;
}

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
