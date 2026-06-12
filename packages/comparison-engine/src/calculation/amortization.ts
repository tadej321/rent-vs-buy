export type AmortizationEntry = {
  year: number;
  annualPayment: number;
  principalRepaid: number;
  interestPaid: number;
  closingBalance: number;
};

export interface AmortizationSchedule {
  generate(
    principal: number,
    annualRate: number,
    termYears: number,
  ): AmortizationEntry[];

  balanceAt(year: number): number;
  annualPaymentAt(year: number): number;
}

export class AnnuityAmortizationSchedule implements AmortizationSchedule {
  private principal = 0;
  private annualRate = 0;
  private termYears = 0;
  private entries: AmortizationEntry[] = [];

  generate(principal: number, annualRate: number, termYears: number): AmortizationEntry[] {
    this.principal = principal;
    this.annualRate = annualRate;
    this.termYears = termYears;
    this.entries = [];

    if (termYears <= 0 || principal <= 0) {
      return this.entries;
    }

    const monthlyRate = annualRate / 12;
    const totalMonths = termYears * 12;
    const monthlyPayment = this.computeMonthlyPayment(principal, monthlyRate, totalMonths);
    const annualPayment = monthlyPayment * 12;

    let balance = principal;
    for (let year = 1; year <= termYears; year++) {
      let yearInterest = 0;
      let yearPrincipal = 0;
      for (let m = 0; m < 12; m++) {
        const interest = balance * monthlyRate;
        const principalPaid = monthlyPayment - interest;
        balance = Math.max(0, balance - principalPaid);
        yearInterest += interest;
        yearPrincipal += principalPaid;
      }
      this.entries.push({
        year,
        annualPayment,
        principalRepaid: yearPrincipal,
        interestPaid: yearInterest,
        closingBalance: balance,
      });
    }
    return this.entries;
  }

  balanceAt(year: number): number {
    if (year <= 0) return this.principal;
    if (year >= this.termYears) return 0;
    if (this.entries.length === 0) {
      this.generate(this.principal, this.annualRate, this.termYears);
    }
    return this.entries[year - 1]?.closingBalance ?? 0;
  }

  annualPaymentAt(year: number): number {
    if (year <= 0 || year > this.termYears) return 0;
    if (this.entries.length === 0) {
      this.generate(this.principal, this.annualRate, this.termYears);
    }
    return this.entries[year - 1]?.annualPayment ?? 0;
  }

  private computeMonthlyPayment(principal: number, monthlyRate: number, totalMonths: number): number {
    if (monthlyRate === 0) return principal / totalMonths;
    const factor = Math.pow(1 + monthlyRate, totalMonths);
    return (principal * monthlyRate * factor) / (factor - 1);
  }
}
