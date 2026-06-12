import type { Horizon } from '@rent-vs-buy/types';

export abstract class CashflowProjection<TParams> {
  constructor(
    protected readonly params: TParams,
    protected readonly horizon: Horizon,
  ) {}

  abstract projectYear(year: number): number;
  abstract terminalCashflow(): number;

  // Template method: accumulates yearly cashflows then appends terminal at year N.
  project(): number[] {
    const cashflows: number[] = [];
    for (let year = 1; year <= this.horizon.years; year++) {
      cashflows.push(this.projectYear(year));
    }
    cashflows.push(this.terminalCashflow());
    return cashflows;
  }
}
