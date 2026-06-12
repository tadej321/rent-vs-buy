import { AnnuityAmortizationSchedule } from '../packages/comparison-engine/src/calculation/amortization';

const [principalArg, rateArg, termArg] = process.argv.slice(2);

if (!principalArg || !rateArg || !termArg) {
  console.error('Usage: tsx scripts/mortgage.ts <principal> <annualRatePct> <termYears>');
  console.error('Example: tsx scripts/mortgage.ts 200000 4 25');
  process.exit(1);
}

const principal = Number(principalArg);
const annualRate = Number(rateArg) / 100;
const termYears = Number(termArg);

const schedule = new AnnuityAmortizationSchedule();
const entries = schedule.generate(principal, annualRate, termYears);

const fmt = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 2 });

console.log(`Principal: ${fmt(principal)}  Rate: ${rateArg}%  Term: ${termYears}y`);
console.log(`Annual payment: ${fmt(entries[0]?.annualPayment ?? 0)}`);
console.log(`Monthly payment: ${fmt((entries[0]?.annualPayment ?? 0) / 12)}`);
console.log();
console.table(
  entries.map((e) => ({
    year: e.year,
    payment: fmt(e.annualPayment),
    interest: fmt(e.interestPaid),
    principal: fmt(e.principalRepaid),
    balance: fmt(e.closingBalance),
  })),
);

const totalInterest = entries.reduce((s, e) => s + e.interestPaid, 0);
console.log(`Total interest paid: ${fmt(totalInterest)}`);
console.log(`Total repaid: ${fmt(totalInterest + principal)}`);
