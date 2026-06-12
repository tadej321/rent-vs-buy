import type { RentParameters } from '@rent-vs-buy/types';
import type { Horizon } from '@rent-vs-buy/types';
import type { AverageAnnualRentCost } from '@rent-vs-buy/types';
import { CashflowProjection } from './cashflow-projection';

export type MoveInBreakdown = {
  securityDeposit: number;
  agencyFee: number;
  moveInOneTime: number;
  furnishings: number;
  total: number;
};

export type RentBreakdown = {
  monthlyAtYear: number;
  annual: number;
  total: number;
};

export type RecurringBreakdown = {
  operating: number;
  individualUtilities: number;
  minorMaintenance: number;
  total: number;
};

export type ChurnBreakdown = {
  agencyFee: number;
  moveInOneTime: number;
  movingCost: number;
  depositTopUp: number;
  total: number;
};

export type TerminalBreakdown = {
  securityDeposit: number;
  damageDeduction: number;
  depositReturned: number;
  gross: number;
  net: number;
};

export class RentProjection extends CashflowProjection<RentParameters> {
  private cachedChurnTotals?: ChurnBreakdown;
  private cachedChurnWeightSum?: number;

  constructor(params: RentParameters, horizon: Horizon) {
    super(params, horizon);
  }

  override projectYear(year: number): number {
    return this.rentPayment(year) + this.operatingCosts(year) + this.churnCosts(year);
  }

  override terminalCashflow(): number {
    return this.terminalBreakdown().net;
  }

  averageAnnualCost(): AverageAnnualRentCost {
    const gross = this.totalGrossOutflow();
    const depositReturned = this.terminalBreakdown().depositReturned;
    const years = this.horizon.years;
    return {
      averageAnnualGross: gross / years,
      averageAnnualNet: (gross - depositReturned) / years,
    };
  }

  totalGrossOutflow(): number {
    let total = this.moveInCashflow();
    for (let year = 1; year <= this.horizon.years; year++) {
      total += this.projectYear(year);
    }
    total += this.terminalBreakdown().gross;
    return total;
  }

  moveInCashflow(): number {
    return this.moveInBreakdown().total;
  }

  rentPayment(year: number): number {
    return this.rentBreakdown(year).total;
  }

  operatingCosts(year: number): number {
    return this.recurringBreakdown(year).total;
  }

  churnCosts(year: number): number {
    return this.churnBreakdown(year).total;
  }

  moveInBreakdown(): MoveInBreakdown {
    const p = this.params;
    const securityDeposit = p.securityDepositMonths * p.monthlyRentBase;
    const agencyFee = p.agencyFeeTenantMonths * p.monthlyRentBase;
    const moveInOneTime = p.moveInOneTimeCosts;
    const furnishings = p.furnishingsInitial;
    return {
      securityDeposit,
      agencyFee,
      moveInOneTime,
      furnishings,
      total: securityDeposit + agencyFee + moveInOneTime + furnishings,
    };
  }

  rentBreakdown(year: number): RentBreakdown {
    const monthly = this.monthlyRentAt(year);
    const annual = monthly * 12;
    return { monthlyAtYear: monthly, annual, total: annual };
  }

  // Indexed monthly rent in a given horizon year. Year 1 carries no growth
  // (exponent 0), matching the CPI convention used by recurring costs.
  private monthlyRentAt(year: number): number {
    const p = this.params;
    return p.monthlyRentBase * Math.pow(1 + p.rentIndexation, year - 1);
  }

  // The horizon year in which the lease covering `year` began: year 1, then
  // every move year (1 + k·freq). With no churn (freq ≤ 0) every year belongs
  // to the original lease.
  private leaseStartYearFor(year: number): number {
    const freq = this.params.assumedMoveFrequencyYears;
    if (freq <= 0) return 1;
    return 1 + Math.floor((year - 1) / freq) * freq;
  }

  // Deposit the tenant would get back if the tenancy ended in `year`: the
  // current lease's deposit (sized to the rent at that lease's start) net of
  // the expected damage deduction.
  refundableDepositAt(year: number): number {
    const p = this.params;
    const monthly = this.monthlyRentAt(this.leaseStartYearFor(year));
    const deposit = p.securityDepositMonths * monthly;
    return deposit * (1 - p.expectedDamageDeductionPct);
  }

  recurringBreakdown(year: number): RecurringBreakdown {
    const p = this.params;
    const cpiFactor = Math.pow(1 + p.inflationCpi, year - 1);
    const operating = p.monthlyOperatingCosts * 12 * cpiFactor;
    const individualUtilities = p.monthlyIndividualUtilities * 12 * cpiFactor;
    const minorMaintenance = p.annualMinorMaintenance * cpiFactor;
    return {
      operating,
      individualUtilities,
      minorMaintenance,
      total: operating + individualUtilities + minorMaintenance,
    };
  }

  // Churn costs are inherently lumpy — they land only in the years a move
  // actually happens. To avoid spikes that would otherwise distort the per-year
  // expense path (and make the break-even year hostage to whether a move lands
  // just inside or outside the horizon), each component's horizon total is
  // accrued smoothly across every year, weighted by the rent level so the
  // accrual grows with rent. The horizon total per component is preserved
  // exactly, so totalGrossOutflow and the average annual cost are unchanged;
  // only the year-to-year distribution (and thus NPV / wealth path) differ.
  churnBreakdown(year: number): ChurnBreakdown {
    const totals = this.churnTotals();
    const weightSum = this.churnWeightSum();
    if (totals.total === 0 || weightSum <= 0) {
      return { agencyFee: 0, moveInOneTime: 0, movingCost: 0, depositTopUp: 0, total: 0 };
    }
    const share = this.monthlyRentAt(year) / weightSum;
    return {
      agencyFee: totals.agencyFee * share,
      moveInOneTime: totals.moveInOneTime * share,
      movingCost: totals.movingCost * share,
      depositTopUp: totals.depositTopUp * share,
      total: totals.total * share,
    };
  }

  // The raw lump a move incurs in `year` (zero in non-move years): a fresh
  // agency fee and moving/move-in costs, plus the deposit top-up — the ending
  // lease's deposit (posted `freq` years ago) returns net of damage while the
  // new lease needs a deposit at today's higher rent, so the tenant funds the
  // difference. Summed across the horizon by churnTotals(), then smoothed.
  private churnLumpAt(year: number): ChurnBreakdown {
    const p = this.params;
    const freq = p.assumedMoveFrequencyYears;
    const isMoveYear = freq > 0 && year > 1 && (year - 1) % freq === 0;
    if (!isMoveYear) {
      return { agencyFee: 0, moveInOneTime: 0, movingCost: 0, depositTopUp: 0, total: 0 };
    }
    const currentMonthlyRent = this.monthlyRentAt(year);
    const cpiFactor = Math.pow(1 + p.inflationCpi, year - 1);
    const agencyFee = p.agencyFeeTenantMonths * currentMonthlyRent;
    const moveInOneTime = p.moveInOneTimeCosts * cpiFactor;
    const movingCost = p.movingCostPerMove * cpiFactor;
    const newDeposit = p.securityDepositMonths * currentMonthlyRent;
    const depositTopUp = newDeposit - this.refundableDepositAt(year - 1);
    return {
      agencyFee,
      moveInOneTime,
      movingCost,
      depositTopUp,
      total: agencyFee + moveInOneTime + movingCost + depositTopUp,
    };
  }

  private churnTotals(): ChurnBreakdown {
    if (!this.cachedChurnTotals) {
      const acc: ChurnBreakdown = {
        agencyFee: 0,
        moveInOneTime: 0,
        movingCost: 0,
        depositTopUp: 0,
        total: 0,
      };
      for (let year = 1; year <= this.horizon.years; year++) {
        const lump = this.churnLumpAt(year);
        acc.agencyFee += lump.agencyFee;
        acc.moveInOneTime += lump.moveInOneTime;
        acc.movingCost += lump.movingCost;
        acc.depositTopUp += lump.depositTopUp;
        acc.total += lump.total;
      }
      this.cachedChurnTotals = acc;
    }
    return this.cachedChurnTotals;
  }

  private churnWeightSum(): number {
    if (this.cachedChurnWeightSum === undefined) {
      let sum = 0;
      for (let year = 1; year <= this.horizon.years; year++) {
        sum += this.monthlyRentAt(year);
      }
      this.cachedChurnWeightSum = sum;
    }
    return this.cachedChurnWeightSum;
  }

  terminalBreakdown(): TerminalBreakdown {
    const p = this.params;
    // Deposit held at exit is the last lease's, sized to the rent when that
    // lease began — not the original base rent — so it matches the per-move
    // top-ups accumulated along the way.
    const heldMonthlyRent = this.monthlyRentAt(this.leaseStartYearFor(this.horizon.years));
    const securityDeposit = p.securityDepositMonths * heldMonthlyRent;
    const damageDeduction = p.expectedDamageDeductionPct * securityDeposit;
    const depositReturned = securityDeposit - damageDeduction;
    const gross = 0;
    return {
      securityDeposit,
      damageDeduction,
      depositReturned,
      gross,
      net: gross - depositReturned,
    };
  }
}
