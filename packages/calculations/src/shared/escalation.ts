// CPI escalation factor for projection year y: year 1 carries no growth (exponent 0).
export function cpiFactor(rate: number, year: number): number {
  return Math.pow(1 + rate, year - 1);
}
