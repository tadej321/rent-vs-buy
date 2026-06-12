export interface NpvAggregator {
  // Discounts a series of cashflows to present value.
  // cashflows[0] = year 1, cashflows[N] = terminal at year N+1.
  compute(cashflows: number[], discountRate: number): number;
}
