// cashflows[0] is year 0 (discounted by (1+r)^0); cashflows[i] by (1+r)^i.
export function npv(cashflows: ReadonlyArray<number>, discountRate: number): number {
  let total = 0;
  for (let i = 0; i < cashflows.length; i++) {
    total += cashflows[i]! / Math.pow(1 + discountRate, i);
  }
  return total;
}
