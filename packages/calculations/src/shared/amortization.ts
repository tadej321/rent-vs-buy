type AmortizationEntry = {
  year: number;
  annualPayment: number;
  principalRepaid: number;
  interestPaid: number;
  closingBalance: number;
};

export class AnnuityAmortizationSchedule {
  private principal = 0;
  private termYears = 0;
  private entries: AmortizationEntry[] = [];

  generate(principal: number, annualRate: number, termYears: number): void {
    this.principal = principal;
    this.termYears = termYears;
    this.entries = [];

    if (termYears <= 0 || principal <= 0) return;

    const monthlyRate = annualRate / 12;
    const totalMonths = termYears * 12;
    const monthlyPayment = computeMonthlyPayment(principal, monthlyRate, totalMonths);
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
  }

  balanceAt(year: number): number {
    if (year <= 0) return this.principal;
    if (year >= this.termYears) return 0;
    return this.entries[year - 1]?.closingBalance ?? 0;
  }

  annualPaymentAt(year: number): number {
    if (year <= 0 || year > this.termYears) return 0;
    return this.entries[year - 1]?.annualPayment ?? 0;
  }
}

function computeMonthlyPayment(principal: number, monthlyRate: number, totalMonths: number): number {
  if (monthlyRate === 0) return principal / totalMonths;
  const factor = Math.pow(1 + monthlyRate, totalMonths);
  return (principal * monthlyRate * factor) / (factor - 1);
}
