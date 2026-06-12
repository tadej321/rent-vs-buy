# Refactor: `packages/comparison-engine` → `@rent-vs-buy/calculations`

Date: 2026-06-12. Decisions below were confirmed by the product owner; do not re-litigate them.
Execute phases **in order**. Every phase ends with the verification block green and a git commit.
If a phase's verification fails, fix it before moving on — never carry breakage across a phase boundary.

## 1. Goal

The current `packages/comparison-engine` conflates two responsibilities: *calculating* buy/rent
cost projections (domain math) and *comparing* them (a use case). The refactor:

1. **Rename + re-scope**: the package becomes `@rent-vs-buy/calculations`
   (folder `packages/calculations`). It calculates buy and rent projections. Comparison moves
   to the web application layer.
2. **Two simple entry points**: `projectBuy(params, years)` and `projectRent(params, years)`,
   each returning a self-contained, serializable projection result for years 1..n.
3. **Types extracted**: all public types live in `@rent-vs-buy/types`; package-private types are
   separated from logic into per-folder `types.ts` files.
4. **Clean architecture**: obvious entry points; one plug-and-play calculation element per file;
   orchestration in one designated thin file per side; helpers separated in `shared/`.
5. **Defaults live in the package**: a full-snapshot default value for every parameter, exported.

### Confirmed decisions

| # | Decision |
|---|---|
| D1 | New name: `@rent-vs-buy/calculations`, folder `packages/calculations` |
| D2 | Comparison use case lives in `apps/web/src/features/rent-vs-buy/application/` (rewritten `run-comparison.ts`) |
| D3 | Pure functions + data-only results. The `CashflowProjection` template-method class hierarchy is **dropped**. Classes remain only where state earns it: `AnnuityAmortizationSchedule`, `InvestmentAccount`, statutory rules |
| D4 | Defaults: full snapshot — every parameter field has a package default, **fraction convention** (0.2 = 20 %), seeded from the live `STATIC_DEFAULTS` values (NOT the dead drifted `DEFAULT_BUY_PARAMETERS`) |
| D5 | `holdingPeriodYears` and `discountRate` are **removed** from `BuyParameters`/`RentParameters` (Phase 6); preset schema bumps to v2 with a v1→v2 migration |
| D6 | Statutory rules become **package-internal** (not exported from the barrel). Public surface: `projectBuy`, `projectRent`, `InvestmentAccount`, `npv`, defaults |
| D7 | The amortization dispute resolves in favour of the **engine** (monthly annuity ×12, standard bank practice); the failing test expectation gets fixed, not the engine |
| D8 | Full cleanup batch approved: baseline commit first, dead-code deletion, functions dep removal, scripts fix, tests folder rename, defaults-parity rewrite, CLAUDE.md rewrite, stale workspace glob removal |

## 2. Verified current-state facts (already checked — do not re-derive, but spot-verify paths before editing)

- **The repo has ZERO git commits.** `git log` fails on branch `master`. Phase 0 fixes this first.
- The engine is fully implemented (CLAUDE.md's "scaffolding only" section is stale). 21 source
  files: `calculation/` (9 files + the hierarchy), `statutory/` (8 rules), `ports/` (2), `index.ts`.
- **Only one live consumer path**: `presentation/results/results-panel.tsx` →
  `presentation/comparison/use-comparison-result.ts` → `application/run-comparison.ts` →
  `BuyProjection` / `RentProjection` / `DefaultComparisonCalculator`.
- **Dead code** (zero consumers; verified by grep):
  - `apps/web/src/features/rent-vs-buy/application/run-buy-projection.ts` (incl. `DEFAULT_BUY_PARAMETERS`)
  - `apps/web/src/features/rent-vs-buy/application/run-rent-projection.ts` (incl. `DEFAULT_RENT_PARAMETERS`)
  - `apps/web/src/features/rent-vs-buy/application/compute-comparison.ts`
  - `apps/web/src/features/rent-vs-buy/infrastructure/reference-data-http-client.ts`
  - `packages/comparison-engine/src/ports/` (both `Clock` and `ReferenceDataProvider`)
  - `packages/comparison-engine/src/calculation/npv.ts` `NpvAggregator` interface (the calculator has its own private `npv()`)
  - `packages/comparison-engine/tests/` (empty directory)
- `apps/functions` has **zero** imports from the engine; its `package.json` dependency (line ~16) is unused.
- The engine **never reads** `params.holdingPeriodYears` (except dead `buy-cost.ts`) nor
  `params.discountRate` (NPV rate comes from `ComparisonInput.discountRate`, populated from
  `buy.discountRate` in `use-comparison-result.ts`; `rent.discountRate` is fully dead).
- **Tests are red today** (2 of 16 files):
  - `tests/defaults-parity.test.ts` cannot load — imports `presentation/url-state/…`, a folder renamed to `presentation/engine-input/`.
  - `tests/comparison-engine/calculation/buy-projection.test.ts` asserts an annual-annuity payment
    (12 950.46 for P=100 000, 5 %, 10 y) while the engine computes monthly-annuity ×12 (≈12 727.86).
- **Defaults today**: live source is `STATIC_DEFAULTS` in
  `apps/web/src/features/rent-vs-buy/presentation/engine-input/defaults.ts` (percent convention).
  `build-buy-parameters.ts` / `build-rent-parameters.ts` resolve `URL input ?? reference data ?? STATIC_DEFAULTS`
  and convert percent→fraction at the boundary. `form-shape.ts` `buildFormDefaults()` also reads `STATIC_DEFAULTS`.
- Output types (`ComparisonResult`, `YearlyCashflow`, `YearlyWealth`, `InvestmentSeriesEntry`,
  `BuyTerminalWealth`, `RentTerminalWealth`, `AverageAnnualBuyCost/RentCost`) are already in
  `@rent-vs-buy/types`. Types still inline in the engine: 10 breakdown types (5 buy + 5 rent, with
  `RecurringBreakdown`/`TerminalBreakdown` name collisions aliased in the barrel), `ComparisonInput`,
  `InvestmentTranche`, `InvestmentTaxBreakdown`, `AmortizationEntry`, `EffectiveMaintenanceRateInput`,
  and 14 statutory I/O types.
- Rename surface: `packages/comparison-engine/package.json` (name), `apps/web/package.json` +
  `apps/functions/package.json` deps, `apps/web/next.config.ts` `transpilePackages`,
  `vitest.config.ts` alias (hardcoded path `packages/comparison-engine/src/index.ts`),
  `tests/comparison-engine/` folder name, `scripts/mortgage.ts` (deep import
  `../packages/comparison-engine/src/calculation/amortization` — boundary violation),
  `pnpm-lock.yaml` (regenerated by `pnpm install`), CLAUDE.md (needs rewriting, not token replace).
- `pnpm-workspace.yaml` contains a stale bare `functions` glob that matches nothing.
- `packages/services` exists (`@rent-vs-buy/services`: firebase-admin singleton + Firestore service
  classes) and does **not** depend on the engine. CLAUDE.md doesn't mention it — fix while rewriting docs.
- The preset store (`apps/web/src/features/rent-vs-buy/infrastructure/local-storage-preset-repository.ts`)
  validates `schemaVersion === SAVED_PRESET_SCHEMA_VERSION` (currently 1) and silently drops mismatches —
  this is the designed versioning seam.

## 3. Target architecture

### 3.1 Package layout

```
packages/calculations/src/
├── index.ts                  # ONLY these exports: projectBuy, projectRent,
│                             # InvestmentAccount, npv, DEFAULT_BUY_PARAMETERS,
│                             # DEFAULT_RENT_PARAMETERS, DEFAULT_HORIZON_YEARS, DEFAULT_DISCOUNT_RATE
├── buy/
│   ├── project-buy.ts        # entry point — year loop + composition ONLY, no arithmetic
│   ├── purchase-costs.ts     # year-0 closing costs (down payment, fees, transfer tax / VAT)
│   ├── mortgage-costs.ts     # annuity payment + mortgage insurance per year
│   ├── recurring-costs.ts    # home insurance, maintenance, utilities, upravnik per year
│   ├── statutory-costs.ts    # NUSZ + rezervni sklad per year
│   ├── sale.ts               # terminal breakdown + hypothetical home equity at year y
│   ├── property-type.ts      # isApartment / isNewBuild predicates
│   └── types.ts              # buy-side PRIVATE intermediate types (if any remain)
├── rent/
│   ├── project-rent.ts       # entry point — year loop + composition ONLY
│   ├── move-in-costs.ts      # year-0 deposit, agency fee, one-time costs, furnishing
│   ├── rent-path.ts          # indexed monthly rent at year y, lease-start-year logic,
│   │                         # and per-year RentPaymentBreakdown composition
│   ├── operating-costs.ts    # operating, utilities, minor maintenance per year
│   ├── churn-costs.ts        # move-lump computation + smoothing across the horizon
│   ├── deposit.ts            # refundable deposit at year y + terminal breakdown
│   └── types.ts              # rent-side PRIVATE intermediate types (if any remain)
├── shared/
│   ├── amortization.ts       # AnnuityAmortizationSchedule class (internal)
│   ├── investment-account.ts # InvestmentAccount class (PUBLIC — comparison building block)
│   ├── npv.ts                # export function npv(cashflows, discountRate): number (PUBLIC)
│   ├── escalation.ts         # cpiFactor(rate, year) = (1 + rate)^(year - 1)
│   └── maintenance-curve.ts  # maintenanceCurveRatePerM2 + effectiveMaintenanceRatePerM2 (internal)
├── statutory/                # INTERNAL. One file per rule, unchanged pattern: versioned id,
│   │                         # legal citation, apply(). I/O types stay IN the rule file —
│   │                         # documented exception: each file is a self-contained legal concept.
│   ├── statutory-rule.ts
│   ├── transfer-tax-rule.ts
│   ├── vat-rule.ts
│   ├── capital-gains-tax-rule.ts
│   ├── securities-capital-gains-tax-rule.ts
│   ├── nusz-rule.ts          # gains NUSZ_NEWBUILD_EXEMPTION_YEARS = 5 (moved from buy-projection.ts)
│   ├── rezervni-sklad-rule.ts
│   └── notary-fee-rule.ts
└── defaults/
    ├── index.ts              # re-exports the three files below
    ├── buy-defaults.ts       # DEFAULT_BUY_PARAMETERS
    ├── rent-defaults.ts      # DEFAULT_RENT_PARAMETERS
    └── shared-defaults.ts    # DEFAULT_HORIZON_YEARS = 30, DEFAULT_DISCOUNT_RATE = 0.04
```

Rules for the implementer:

- `project-buy.ts` / `project-rent.ts` contain **no arithmetic** beyond summing module outputs and
  running the 1..n loop. If you find yourself writing a formula there, it belongs in a cost module.
- Each cost module exports **pure functions** taking explicit inputs (no hidden state). Stateful
  classes are allowed only in `shared/` (`AnnuityAmortizationSchedule`, `InvestmentAccount`) and `statutory/`.
- `packages/calculations` stays **pure TypeScript**: no React, no Firebase, no fetch, no Node-only APIs.
- Nothing outside `index.ts`'s export list is importable by consumers. Tests may deep-import.
- `package.json`: copy from `packages/comparison-engine/package.json`, change `name` to
  `@rent-vs-buy/calculations`; keep the no-build, `exports` → `./src/index.ts` setup and the
  `@rent-vs-buy/types` workspace dependency.

### 3.2 Public API

```ts
// All shapes from @rent-vs-buy/types. Results are plain serializable data.
export function projectBuy(params: BuyParameters, years: number): BuyProjectionResult;
export function projectRent(params: RentParameters, years: number): RentProjectionResult;

export class InvestmentAccount { /* unchanged behaviour; types from @rent-vs-buy/types */ }
export function npv(cashflows: ReadonlyArray<number>, discountRate: number): number;
// cashflows[0] is year 0, discounted by (1+r)^0; cashflows[i] by (1+r)^i —
// identical to DefaultComparisonCalculator's private npv().

export const DEFAULT_BUY_PARAMETERS: BuyParameters;
export const DEFAULT_RENT_PARAMETERS: RentParameters;
export const DEFAULT_HORIZON_YEARS: number;   // 30
export const DEFAULT_DISCOUNT_RATE: number;   // 0.04
```

### 3.3 New types in `@rent-vs-buy/types` (Phase 2)

New folder `packages/types/src/projections/` with two files. Field-for-field these mirror today's
inline engine types, renamed with `Buy`/`Rent` prefixes to kill the barrel aliasing
(`RecurringBreakdown as RentRecurringBreakdown` etc.):

```ts
// packages/types/src/projections/buy.ts
export type BuyPurchaseBreakdown = { /* = current PurchaseBreakdown in buy-projection.ts,
  incl. taxKind: 'vat' | 'transferTax' and taxEmbeddedInPrice */ };
export type BuyMortgageBreakdown = { principalAndInterest: number; insurance: number; total: number };
export type BuyRecurringBreakdown = { homeInsurance: number; maintenance: number; utilities: number; upravnik: number; total: number };
export type BuyStatutoryBreakdown = { nusz: number; rezervniSklad: number; total: number };
export type BuyTerminalBreakdown = { /* = current TerminalBreakdown in buy-projection.ts */ };

export type BuyProjectionYear = {
  year: number;
  mortgage: BuyMortgageBreakdown;
  recurring: BuyRecurringBreakdown;
  statutory: BuyStatutoryBreakdown;
  total: number;                    // cash outflow this year = mortgage.total + recurring.total + statutory.total
  cumulativeOutflow: number;        // purchase.total + Σ total for years 1..year
  outstandingLoanBalance: number;   // schedule.balanceAt(year)
  hypotheticalHomeEquity: number;   // = current BuyProjection.hypotheticalHomeEquityAt(year)
};

export type BuyProjectionResult = {
  purchase: BuyPurchaseBreakdown;   // year 0
  years: BuyProjectionYear[];       // index 0 = year 1
  terminal: BuyTerminalBreakdown;   // sale at year n (terminal.net = gross − salePrice, negative when sale nets cash)
  totalGrossOutflow: number;        // purchase.total + Σ years[i].total + terminal.gross
  averageAnnualGross: number;       // totalGrossOutflow / n
  averageAnnualNet: number;         // (totalGrossOutflow − terminal.salePrice) / n
};
```

```ts
// packages/types/src/projections/rent.ts
export type RentMoveInBreakdown = { /* = current MoveInBreakdown */ };
export type RentPaymentBreakdown = { monthlyAtYear: number; annual: number; total: number };  // rename of rent-side RentBreakdown
export type RentRecurringBreakdown = { operating: number; individualUtilities: number; minorMaintenance: number; total: number };
export type RentChurnBreakdown = { agencyFee: number; moveInOneTime: number; movingCost: number; depositTopUp: number; total: number };
export type RentTerminalBreakdown = { /* = current rent-side TerminalBreakdown */ };

export type RentProjectionYear = {
  year: number;
  rent: RentPaymentBreakdown;
  recurring: RentRecurringBreakdown;
  churn: RentChurnBreakdown;
  total: number;
  cumulativeOutflow: number;        // moveIn.total + Σ total for years 1..year
  refundableDeposit: number;        // = current RentProjection.refundableDepositAt(year)
};

export type RentProjectionResult = {
  moveIn: RentMoveInBreakdown;
  years: RentProjectionYear[];
  terminal: RentTerminalBreakdown; // terminal.net = −depositReturned
  totalGrossOutflow: number;
  averageAnnualGross: number;
  averageAnnualNet: number;        // (totalGrossOutflow − terminal.depositReturned) / n
};
```

```ts
// packages/types/src/projections/investment.ts
export type InvestmentTranche = { contributedAtYear: number; basis: number };
export type InvestmentTaxBreakdown = { gross: number; tax: number; net: number };
```

Also export everything from `packages/types/src/index.ts`. Keep `ComparisonResult` & friends
unchanged in `comparison-result.ts` — they describe the (now app-level) comparison output and stay
in the shared types package. `AverageAnnualBuyCost`/`AverageAnnualRentCost` become unused after
Phase 5 — delete them in Phase 6.

**`@rent-vs-buy/types` has a build step** (`pnpm -F @rent-vs-buy/types build` → CJS dist consumed
by apps/functions). Rebuild after every change to this package or downstream typechecks read stale `.d.ts`.

### 3.4 Default values (Phase 3, `defaults/`)

Fractions throughout. Seeded from the **live** web values (`STATIC_DEFAULTS`, percent→fraction)
plus snapshot fallbacks for reference-data-sourced fields. Comment every snapshot field with its
reference source so future updates know where the number comes from.

`DEFAULT_BUY_PARAMETERS`:

| field | value | note |
|---|---|---|
| purchasePrice | 220_000 | fallback when no municipality median |
| usableArea | 60 | |
| propertyType | 'apartment_resale' | |
| municipalityId | 'ljubljana' | |
| buildingAge | 30 | |
| downPaymentPct | 0.20 | |
| loanTermYears | 20 | live STATIC_DEFAULTS value — NOT the dead 25 |
| mortgageRate | 0.038 | snapshot: BSI fixed-rate feed |
| mortgageRateType | 'fixed' | |
| loanOriginationFeePct | 0.005 | |
| mortgageInsuranceMonthly | 0 | |
| financeDownPayment | false | |
| initialFurnishing | 0 | |
| agentCommissionBuyPct | 0.02 | |
| appraisalFee / legalFees / notaryFee / landRegistryFee | 250 / 300 / 600 / 100 | |
| homeInsurancePct | 0.0015 | STATIC_DEFAULTS stores 0.15 (percent) — convert |
| maintenanceRatePerM2New / Aged / AgeCapYears | 16 / 42 / 60 | snapshot: maintenance reference (€/m²/yr, years — no pct conversion) |
| monthlyUtilities / upravnikMonthlyFee | 120 / 30 | |
| nuszPointValueEurPerPoint / nuszPointsPerM2 | 0.0008 / 100 | snapshot: land-use-fee reference (ljubljana) |
| agentCommissionSellPct / earlyRepaymentFeePct / saleNotaryAndRegistryFee | 0.02 / 0.01 / 500 | |
| appreciationRate | 0.03 | snapshot: regional house-price-index average |
| inflationCpi | 0.025 | snapshot: CPI reference |
| nuszPointValueGrowthRate | 0.02 | |
| isPrimaryResidence | true | |
| investmentReturnRate | 0.075 | snapshot: equity-index reference |
| additionalYearlyInvestment / StartYear / EndYear | 0 / 1 / 30 | EndYear = DEFAULT_HORIZON_YEARS |
| holdingPeriodYears | 30 | ONLY until Phase 6 removes the field |
| discountRate | 0.04 | ONLY until Phase 6 removes the field |

`DEFAULT_RENT_PARAMETERS`:

| field | value | note |
|---|---|---|
| monthlyRentBase | 800 | fallback when no municipality median |
| usableArea / propertyType / municipalityId / furnished | 60 / 'apartment' / 'ljubljana' / 'unfurnished' | |
| securityDepositMonths / agencyFeeTenantMonths / moveInOneTimeCosts / furnishingsInitial | 2 / 1 / 200 / 0 | |
| monthlyOperatingCosts / monthlyIndividualUtilities / annualMinorMaintenance | 50 / 130 / 100 | |
| assumedMoveFrequencyYears / movingCostPerMove | 5 / 500 | |
| expectedDamageDeductionPct | 0 | |
| investmentReturnRate | 0.075 | snapshot: equity-index reference |
| investDownPayment | true | |
| additionalYearlyInvestment / StartYear / EndYear | 0 / 1 / 30 | |
| rentIndexation | 0.025 | snapshot: CPI (rent growth anchors to CPI) |
| inflationCpi | 0.025 | snapshot: CPI reference |
| holdingPeriodYears | 30 | ONLY until Phase 6 |
| discountRate | 0.04 | ONLY until Phase 6 |

### 3.5 App-level comparison (Phase 4)

`apps/web/src/features/rent-vs-buy/application/run-comparison.ts` is **rewritten** to absorb
`DefaultComparisonCalculator`'s logic, composing the new API:

- Signature: `runComparison(input: { buy: BuyParameters; rent: RentParameters; years: number; discountRate: number }): ExtendedComparisonResult`.
- Keep the exported `ExtendedComparisonResult` shape (and `BuyBreakdowns`, `RentBreakdowns`,
  `YearlyDetail`, `BuyYearDetail`, `RentYearDetail`) **byte-identical** so presentation components
  need no changes. Only the construction changes.
- Construction: call `projectBuy(buy, years)` and `projectRent(rent, years)` **once each**; build
  everything from the two results (no second projection pass, unlike today):
  - seed: `initialRentBasis = rent.investDownPayment ? max(0, buyRes.purchase.total − rentRes.moveIn.total) : 0`
  - two `InvestmentAccount`s (`new InvestmentAccount(initialRentBasis, rent.investmentReturnRate)`,
    `new InvestmentAccount(0, buy.investmentReturnRate)`) — the securities-CGT rule is constructed
    internally by the account (default constructor arg), no import needed
  - per-year loop: surplus = `buyYear.total − rentYear.total`; cheaper side's account receives the
    surplus; additional per-side contributions inside the clamped windows
    (`max(1, startYear)`..`min(years, endYear)`, amount > 0) — copy the semantics exactly from
    `default-comparison-calculator.ts` lines 81–130
  - `series` / `investmentSeries` (year-0 seed row first) / `wealthSeries`
    (`buyWealth = buyYear.hypotheticalHomeEquity + buyAccount.taxAtExit(year).net`,
    `rentWealth = rentAccount.taxAtExit(year).net + rentYear.refundableDeposit`)
  - `breakEvenYear`: first year with `buyYear.total < rentYear.total` (strict), else null
  - `npvBuy = npv([buyRes.purchase.total, ...years.map(y => y.total), buyRes.terminal.net], discountRate)`;
    same pattern for rent
  - terminal wealth objects: copy field mappings from `default-comparison-calculator.ts`
    `buyTerminal()` / `rentTerminal()` (lines 189–227), reading from `buyRes.terminal`,
    `rentRes.terminal.depositReturned`, and the accounts
- Private helper functions in the same file; no classes; no I/O.

`use-comparison-result.ts` changes: pass `years` (number) instead of `horizon`, and
`discountRate` resolved as `inputs.dr !== undefined ? inputs.dr / 100 : DEFAULT_DISCOUNT_RATE`
(Phase 6 — until then keep deriving from `buy.discountRate`).

## 4. Behavioural invariants (hold at every phase end)

1. **Numbers do not change.** This is a pure reorganization (the only sanctioned numeric change is
   the test expectation fixed in Phase 1). Parity tests (Phase 3/4) enforce old-engine ≡ new-package
   to 6 decimal places across a scenario grid.
2. The compare page renders identically for the same URL.
3. `packages/calculations` has no framework/I-O imports.
4. Presentation components are untouched (the `ExtendedComparisonResult` contract is frozen).
5. Sign conventions preserved: yearly totals are outflows (positive = cost); `terminal.net` is
   `gross − salePrice` (buy) / `−depositReturned` (rent), i.e. negative when the household nets cash.

## 5. Phases

Run all verification from the repo root. The standard check block is:

```bash
pnpm -F @rent-vs-buy/types build   # whenever packages/types changed
pnpm typecheck                     # turbo: all packages
npx vitest run                     # full suite
```

### Phase 0 — Baseline commit

1. `git add -A && git commit` — message: `chore: baseline before calculations refactor (known red: defaults-parity import path, buy-projection amortization expectation)`.
   Nothing else. This is the rollback anchor; do not skip.

### Phase 1 — Green test baseline

1. `tests/comparison-engine/calculation/buy-projection.test.ts`: replace the annual-annuity
   expectation with the monthly-annuity formula (D7). Express it in code, not a magic number:
   ```ts
   const monthlyRate = 0.05 / 12;
   const months = 10 * 12;
   const monthlyPayment = (100_000 * monthlyRate * Math.pow(1 + monthlyRate, months)) / (Math.pow(1 + monthlyRate, months) - 1);
   const expectedAnnualPayment = monthlyPayment * 12; // ≈ 12_727.86
   ```
   Adjust any downstream assertions in the same file that derived from the old number.
2. Delete `tests/defaults-parity.test.ts` (broken import; superseded by Phase 5's replacement).
3. Verify: `npx vitest run` → **all green**. Commit: `test: fix amortization expectation to monthly annuity; drop broken defaults-parity test`.

### Phase 2 — Add new types to `@rent-vs-buy/types` (additive only)

1. Create `packages/types/src/projections/buy.ts`, `rent.ts`, `investment.ts` exactly as §3.3.
   Copy field lists from the current engine files (`buy-projection.ts` lines 15–63,
   `rent-projection.ts` lines 6–41, `investment-account.ts` lines 3–12) — rename, don't redesign.
2. Re-export all of them from `packages/types/src/index.ts`.
3. Do **not** touch `buy-parameters.ts` / `rent-parameters.ts` / `horizon.ts` yet.
4. Verify (types build + typecheck + tests). Commit: `feat(types): add buy/rent projection result types`.

### Phase 3 — Build `packages/calculations` alongside the old package (strangler)

The old package keeps working untouched; the new one is created next to it. This keeps every
intermediate state green and enables direct old-vs-new parity tests.

1. Create `packages/calculations` per §3.1. Source-of-truth mapping (port logic verbatim —
   reorganize, do not "improve" formulas):

   | old file | new home |
   |---|---|
   | `calculation/cashflow-projection.ts` | **deleted** — the year loop lives in each `project-*.ts` |
   | `calculation/buy-projection.ts` constructor + `purchaseBreakdown()` | `buy/purchase-costs.ts` (fn takes params + loanPrincipal; loanPrincipal derivation — `financeDownPayment ? price : price·(1−downPaymentPct)` — lives in `project-buy.ts` setup) |
   | `…mortgageBreakdown()` | `buy/mortgage-costs.ts` (fn takes params, schedule, year) |
   | `…recurringBreakdown()` | `buy/recurring-costs.ts` (fn takes params, year, rezervniSkladAnnual — passed in so recurring's deduction and statutory's line share ONE computed value) |
   | `…statutoryBreakdown()` + `rezervniSkladAnnual()` + `NUSZ_NEWBUILD_EXEMPTION_YEARS` | `buy/statutory-costs.ts`; the exemption const moves to `statutory/nusz-rule.ts` as an exported const |
   | `…terminalBreakdown()`, `salePriceAtYear()`, `hypotheticalHomeEquityAt()` | `buy/sale.ts` |
   | `…isApartment()/isNewBuild()` | `buy/property-type.ts` |
   | `…averageAnnualCost()/totalGrossOutflow()` | computed inside `projectBuy` from the assembled years |
   | `calculation/rent-projection.ts` `moveInBreakdown()` | `rent/move-in-costs.ts` |
   | `…monthlyRentAt()/leaseStartYearFor()/rentBreakdown()` | `rent/rent-path.ts` — exports the per-year fn returning `RentPaymentBreakdown` (`{ monthlyAtYear, annual: monthly×12, total: annual }`), consumed by `project-rent.ts` as `RentProjectionYear.rent` |
   | `…recurringBreakdown()` | `rent/operating-costs.ts` |
   | `…churnLumpAt()/churnTotals()/churnWeightSum()/churnBreakdown()` | `rent/churn-costs.ts` — compute totals + weight sum ONCE in `projectRent` setup and pass down (replaces the instance caches; avoid O(n²)) |
   | `…refundableDepositAt()/terminalBreakdown()` | `rent/deposit.ts` |
   | `calculation/amortization.ts` | `shared/amortization.ts`; `AmortizationEntry` stays in-file (internal); drop the lazy re-`generate` calls if construction always generates eagerly — preserve `balanceAt` clamps (`year<=0 → principal`, `year>=term → 0`) |
   | `calculation/investment-account.ts` | `shared/investment-account.ts`; its two types now imported from `@rent-vs-buy/types` |
   | `calculation/maintenance.ts` | `shared/maintenance-curve.ts`; `EffectiveMaintenanceRateInput` stays in-file (internal) |
   | `calculation/npv.ts` | `shared/npv.ts`: delete `NpvAggregator`; export `function npv(...)` with the body of `DefaultComparisonCalculator.npv()` |
   | the `(1+cpi)^(year−1)` factor (appears 4×) | `shared/escalation.ts` `cpiFactor(rate, year)` |
   | `calculation/buy-cost.ts` | **deleted** (averages live in the result) |
   | `calculation/comparison-calculator.ts`, `calculation/default-comparison-calculator.ts` | **deleted here**; logic re-homed in Phase 4's `run-comparison.ts` |
   | `statutory/*` (8 files) | copied unchanged into `statutory/` |
   | `ports/*` | **deleted** (dead) |

2. `project-buy.ts` orchestration sketch (project-rent mirrors it):
   ```ts
   export function projectBuy(params: BuyParameters, years: number): BuyProjectionResult {
     const loanPrincipal = …;
     const schedule = new AnnuityAmortizationSchedule(); schedule.generate(loanPrincipal, params.mortgageRate, params.loanTermYears);
     const purchase = purchaseCosts(params, loanPrincipal);
     const yearRows: BuyProjectionYear[] = [];
     let cumulative = purchase.total;
     for (let year = 1; year <= years; year++) {
       const statutory = statutoryCosts(params, year);            // computes rezervniSklad once
       const mortgage = mortgageCosts(params, schedule, year);
       const recurring = recurringCosts(params, year, statutory.rezervniSklad);
       const total = mortgage.total + recurring.total + statutory.total;
       cumulative += total;
       yearRows.push({ year, mortgage, recurring, statutory, total, cumulativeOutflow: cumulative,
         outstandingLoanBalance: schedule.balanceAt(year),
         hypotheticalHomeEquity: hypotheticalHomeEquity(params, schedule, year) });
     }
     const terminal = terminalBreakdown(params, schedule, years);
     …assemble totals/averages; return result;
   }
   ```
3. Wire the workspace: add `"@rent-vs-buy/calculations": "workspace:*"` to `apps/web/package.json`;
   add `'@rent-vs-buy/calculations'` to `transpilePackages` in `apps/web/next.config.ts`; add a
   vitest alias `'@rent-vs-buy/calculations' → packages/calculations/src/index.ts` (keep the old
   alias too for now); `pnpm install`.
4. Port package tests into `tests/calculations/`:
   - `investment-account.test.ts` — near-verbatim (types import path changes).
   - `buy-projection.test.ts` — split assertions across the new modules / `projectBuy` result.
   - Add module tests so each cost element is covered alone: `purchase-costs` (incl. VAT-embedded
     new-build vs resale transfer tax, financed down payment), `mortgage-costs` (post-term zero),
     `recurring-costs` (apartment rezervni-sklad netting, floor at 0), `statutory-costs` (NUSZ
     exemption window, tier crossing), `sale` (early-repayment fee only while loan outstanding,
     primary-residence CGT exemption), `rent-path`, `churn-costs` (smoothing preserves horizon
     totals; freq ≤ 0 ⇒ no churn), `deposit` (re-anchoring at lease start), `npv`, `escalation`.
   - **Parity test** `tests/calculations/parity.test.ts` importing BOTH packages: for each scenario
     in a grid (default params; `financeDownPayment: true`; `apartment_new` (VAT + NUSZ exemption);
     `house_resale` (no upravnik/rezervni sklad); `loanTermYears` < and > horizon;
     `assumedMoveFrequencyYears: 0`; `investDownPayment: false`; horizons 1, 5, 15, 30):
     assert `projectBuy(p, n).years[y−1].total ≈ new BuyProjection(p, {years: n}).projectYear(y)`
     (toBeCloseTo, 6 dp) for all y, plus purchase/moveIn/terminal/hypotheticalHomeEquity/
     refundableDeposit equality. Same for rent.
5. Verify. Commit: `feat(calculations): new package with projectBuy/projectRent, defaults, parity-tested against comparison-engine`.

### Phase 4 — Migrate the web app

1. Rewrite `application/run-comparison.ts` per §3.5 (imports only from
   `@rent-vs-buy/calculations` + `@rent-vs-buy/types`).
2. Update `presentation/comparison/use-comparison-result.ts`: build `years` from
   `inputs.h ?? DEFAULT_HORIZON_YEARS`; keep `discountRate` = `buy.discountRate` until Phase 6.
3. Extend the parity suite: `runComparison` (new) vs `DefaultComparisonCalculator.compute` (old)
   on the same grid — every `ComparisonResult` field equal to 6 dp.
4. Port `tests/comparison-engine/calculation/default-comparison-calculator.test.ts` to
   `tests/web/features/rent-vs-buy/application/run-comparison.test.ts` against the new function.
5. Delete dead web files: `application/run-buy-projection.ts`, `application/run-rent-projection.ts`,
   `application/compute-comparison.ts`, `infrastructure/reference-data-http-client.ts`. Fix the
   stale comment in `engine-input/defaults.ts` (lines 3–5) that references the deleted files.
6. Defaults consolidation (web side):
   - `engine-input/defaults.ts`: delete `STATIC_DEFAULTS`; keep the reference-data helper functions
     and region mapping. Re-point consumers to package defaults.
   - `build-buy-parameters.ts` / `build-rent-parameters.ts`: for each field, resolution becomes
     `inputs.X !== undefined ? convert(inputs.X) : (refValue ?? DEFAULT_*_PARAMETERS.X)` — note the
     pattern change: the percent→fraction conversion now applies **only to user input**; the package
     default is already a fraction. Keep each field's exact existing reference chain (e.g. mortgage
     rate ref values are percents and still need `/100`; equity-index ref value is already a
     fraction — preserve current conversions verbatim). Purchase-price/rent medians keep their
     `ref median > 0 ? median×area : DEFAULT.purchasePrice` logic. Horizon: `inputs.h ?? DEFAULT_HORIZON_YEARS`.
   - `presentation/inputs/form-shape.ts` `buildFormDefaults()`: derive from the package —
     `DEFAULT_HORIZON_YEARS`, `DEFAULT_BUY_PARAMETERS.municipalityId`, `DEFAULT_BUY_PARAMETERS.usableArea`,
     `fracToPct(DEFAULT_BUY_PARAMETERS.downPaymentPct)`.
   - Remove the `void STATIC_DEFAULTS;` line in `presentation/comparison/scenario-conversion.ts`.
   - Grep for any remaining `STATIC_DEFAULTS` consumer before deleting it.
7. Verify, including `pnpm -F web build`. Commit: `refactor(web): comparison use case on @rent-vs-buy/calculations; package defaults; drop dead application files`.

### Phase 5 — Delete the old package

1. Run the full parity suite one final time; then delete `tests/calculations/parity.test.ts` and
   the old-engine comparison from the run-comparison parity (module + ported tests now carry coverage).
   Keep ONE frozen end-to-end regression test: take the default-scenario numbers the parity run
   printed (or compute once and inline) into `tests/web/.../run-comparison.test.ts` as literal
   expectations, so future changes to the new package still trip a wire.
2. Delete `packages/comparison-engine/` entirely. Delete `tests/comparison-engine/` (its tests were
   ported in Phases 3–4).
3. Remove: old vitest alias; `'@rent-vs-buy/comparison-engine'` from `transpilePackages`; the
   dependency from `apps/web/package.json` **and** `apps/functions/package.json` (unused, D8).
4. `scripts/mortgage.ts`: re-point the import to
   `../packages/calculations/src/shared/amortization` with a comment that deep-importing is a
   dev-script-only exception (the barrel intentionally doesn't export amortization).
5. `pnpm install` (regenerates `pnpm-lock.yaml`).
6. `grep -rn "comparison-engine" . --exclude-dir={node_modules,.git,.next,.turbo,dist}` — remaining
   hits must only be in `.claude/plans/`, `temp/`, and CLAUDE.md (fixed in Phase 7).
7. Verify. Commit: `chore: remove comparison-engine package and stale wiring`.

### Phase 6 — Slim the parameter types

1. `packages/types`:
   - Remove `holdingPeriodYears` and `discountRate` from `BuyParameters` and `RentParameters`.
   - Delete `horizon.ts` and the `Horizon` export.
   - `comparison-scenario.ts`: `ComparisonScenario` becomes
     `{ buy; rent; horizonYears: number; discountRate: number; investmentEnabled: boolean }`
     (fractions); `SAVED_PRESET_SCHEMA_VERSION = 2`.
   - Delete `AverageAnnualBuyCost` / `AverageAnnualRentCost` (last consumers died in Phase 5).
   - Rebuild dist.
2. `packages/calculations/defaults/`: drop the two fields from both default objects
   (`DEFAULT_DISCOUNT_RATE` already lives in `shared-defaults.ts`).
3. Web updates:
   - `build-buy-parameters.ts` / `build-rent-parameters.ts`: stop emitting the two fields.
   - `use-comparison-result.ts`: `discountRate = inputs.dr !== undefined ? inputs.dr / 100 : DEFAULT_DISCOUNT_RATE`.
   - `scenario-conversion.ts`: `formToScenario` writes `horizonYears` (from the form value) and
     `discountRate` (`pctToFrac(values.discountRate ?? fracToPct(DEFAULT_DISCOUNT_RATE))` — i.e.
     form value if set, else default); `scenarioToForm` reads `scenario.horizonYears` /
     `fracToPct(scenario.discountRate)` instead of `buy.*`.
   - `local-storage-preset-repository.ts`: accept v2 in the guard; add a `migrateV1(preset)` step in
     `list()` — if `schemaVersion === 1`: `horizonYears = scenario.horizon.years`,
     `discountRate = scenario.buy.discountRate`, strip `holdingPeriodYears`/`discountRate` from
     `buy`/`rent`, drop `horizon`, set `schemaVersion: 2`. Unknown versions still dropped.
   - Update `tests/web/.../local-storage-preset-repository.test.ts` (fixtures + a v1→v2 migration case).
   - `ScenarioInputs` (URL schema) and the form keep `h` and `dr` — they're app-level inputs now,
     not engine params. No URL-format change.
4. New defaults-parity replacement test `tests/web/.../build-parameters-defaults.test.ts`:
   `buildBuyParameters({}, REFERENCE_DATA_FIXTURE)` equals `DEFAULT_BUY_PARAMETERS` overridden by
   the fixture-derived fields (mortgage rate, maintenance curve, NUSZ point values, medians,
   appreciation, CPI, equity return) — assert the static fields equal the package defaults and the
   ref-sourced fields equal the fixture-derived values. Same for rent.
5. Verify (types build, typecheck, vitest, `pnpm -F web build`). Commit:
   `refactor(types): drop holdingPeriodYears/discountRate from params; scenario v2 with preset migration`.

### Phase 7 — Documentation + final sweep

1. Rewrite CLAUDE.md (rewrite prose, don't token-replace):
   - Package section: `comparison-engine` → `calculations` with the §3.1 tree, the two entry
     points, public-surface list, defaults ownership, "statutory rules are internal".
   - Hard rule 1 + 3: rename package; rule 3 now reads "projections run from
     `@rent-vs-buy/calculations`; the comparison use case lives in the web application layer".
   - Delete the "Scaffolding state" section (long obsolete); fold its verify commands into Commands.
   - Project structure: add `packages/calculations`, `packages/services`, `tests/`, `scripts/`.
   - Firestore access pattern: services live in `packages/services` (not
     `apps/functions/src/lib/services/firestore/`).
   - Key data flows: calculation flow now "client island → application `runComparison` →
     `projectBuy`/`projectRent` + investment/NPV composition".
   - Conventions: replace the template-method bullet with "calculation elements are pure functions,
     one per file; classes only where state earns it (amortization schedule, investment account,
     statutory rules)". Note `holdingPeriodYears`/`discountRate` no longer exist on params.
   - Remove the ports/DI prose (ports were deleted as dead; the package has no I/O seams by design).
2. `pnpm-workspace.yaml`: remove the stale bare `functions` glob.
3. Final verification:
   ```bash
   pnpm install
   pnpm -F @rent-vs-buy/types build
   pnpm typecheck
   npx vitest run
   pnpm -F web build
   grep -rn "comparison-engine" . --exclude-dir={node_modules,.git,.next,.turbo,dist} --exclude-dir=.claude  # expect: temp/ planning docs only
   ```
4. Manual smoke: `pnpm -F web dev`, open `/sl`, confirm the compare page renders and numbers match
   a pre-refactor screenshot/URL for identical inputs.
5. Commit: `docs: rewrite CLAUDE.md for calculations package; workspace cleanup`.

## 6. Pitfalls (read before coding)

- **Float drift**: porting may reassociate arithmetic. Parity uses `toBeCloseTo(…, 6)`. If a parity
  case fails by more, you changed a formula — diff against the old file; don't widen the tolerance.
- **Churn caching**: the old `RentProjection` memoizes `churnTotals`/`churnWeightSum` per instance.
  In the functional port, compute them once per `projectRent` call and pass them into
  `churnCosts(…)`; recomputing per year is O(n²) and easy to introduce accidentally.
- **Rezervni sklad single-source**: recurring costs subtract the SAME rezervni-sklad value that the
  statutory line reports (apartments only, floored at 0). Compute once in `statutory-costs`, pass
  into `recurring-costs`. Two independent computations that drift = silent double-count.
- **Deposit top-up semantics**: churn's `depositTopUp` uses `refundableDepositAt(year − 1)` (the
  ENDING lease's deposit) versus a NEW deposit at the move-year rent. Port `leaseStartYearFor`
  exactly; off-by-one here corrupts every churn number.
- **NUSZ growth compounding**: point value grows as `(1 + nuszPointValueGrowthRate)^(year−1)` —
  applied to the point value BEFORE the rule, not to the rule output.
- **`additionalInvestmentEndYear` default is the horizon**: in `build-*-parameters.ts` the fallback
  is the resolved horizon (`inputs.bey ?? horizon`), not a constant. Preserve that; the package
  default (30) only matters for standalone package use.
- **Percent vs fraction**: URL inputs and form values are percents; package defaults and engine
  params are fractions; `ref.mortgageRates.*` are percents but `ref.equityIndex.…Percent` is
  (despite the name) a fraction. Copy the existing conversion per field exactly.
- **types dist staleness**: `apps/functions` consumes `@rent-vs-buy/types` from `dist/` (CJS). If
  typecheck or the emulator behaves strangely after a types change, rebuild the types package.
- **`InvestmentAccount.taxAtExit` is per-tranche**: each tranche's holding period brackets
  separately (ZDoh-2). Don't "simplify" to portfolio-level holding.
- **Year indexing**: `series`/`wealthSeries` are 0-indexed over years 1..n; `investmentSeries` has
  a year-0 seed row at index 0, so year y sits at index y. The rewritten `run-comparison.ts` must
  keep these layouts — presentation indexes into them.
- **Strict `<` for break-even**, `Math.max(0, …)` seed floor, `amount <= 0` no-op contributions:
  copy guard-for-guard.

## 7. Acceptance checklist

- [ ] `packages/comparison-engine` no longer exists; `packages/calculations` exports exactly:
      `projectBuy`, `projectRent`, `InvestmentAccount`, `npv`, `DEFAULT_BUY_PARAMETERS`,
      `DEFAULT_RENT_PARAMETERS`, `DEFAULT_HORIZON_YEARS`, `DEFAULT_DISCOUNT_RATE`.
- [ ] `projectBuy(DEFAULT_BUY_PARAMETERS, 30)` and `projectRent(DEFAULT_RENT_PARAMETERS, 30)` run
      with no further inputs (full-snapshot defaults).
- [ ] All public types come from `@rent-vs-buy/types`; no type is exported from the calculations
      barrel; private types live beside their module or in folder `types.ts`.
- [ ] `BuyParameters`/`RentParameters` have no `holdingPeriodYears`/`discountRate`; presets migrate v1→v2.
- [ ] Statutory rules: internal, one per file, versioned ids + citations intact,
      `NUSZ_NEWBUILD_EXEMPTION_YEARS` lives in `nusz-rule.ts`.
- [ ] Comparison logic exists only in `apps/web/.../application/run-comparison.ts`.
- [ ] Full suite green; `pnpm typecheck` green for all packages; `pnpm -F web build` succeeds.
- [ ] Compare page output identical to pre-refactor for identical URLs.
- [ ] CLAUDE.md describes the new reality (package name, API, defaults, packages/services, no ports).
