# Rent vs Buy Slovenia — Agent Orientation

A public, **stateless** web calculator that compares renting vs. buying a home in Slovenia over a chosen horizon. Computes NPV, break-even year, and cashflow paths from user inputs plus reference data (rents, prices, interest rates, CPI, NUSZ point values, statutory tax rules).

## The one thing to internalise

**The calculator is the centre of gravity.** Everything else — UI, data ingestion, persistence, i18n, routing — exists to serve it. When you propose a change, ask "how does this serve the calculator?" If the answer is "it doesn't, but it's nice", reconsider.

The calculator lives in `packages/calculations` as **pure TypeScript** with no framework dependencies. That purity is load-bearing: it makes the math testable in isolation, importable from anywhere, and immune to UI churn.

## Architectural layering (per feature, in apps/web)

| Layer | Location | Allowed to do |
|---|---|---|
| **Presentation** | `apps/web/src/features/<feature>/presentation/` | React, Tailwind, Framer Motion. **No domain math, no I/O.** |
| **Application** | `apps/web/src/features/<feature>/application/` | Orchestration. Calls `projectBuy`/`projectRent` from `@rent-vs-buy/calculations`, runs the invest-the-differential loop, packages `ExtendedComparisonResult`. |
| **Infrastructure** | `apps/web/src/features/<feature>/infrastructure/` | Network adapters, localStorage adapters. No domain math. |
| **Domain** | `packages/calculations` | Pure functions (`projectBuy`, `projectRent`), shared math (`InvestmentAccount`, `npv`), full-snapshot defaults. |

`apps/functions` is itself an infrastructure module — it ingests external sources and writes to Firestore. It shares **domain shapes** with the rest of the system via `@rent-vs-buy/types` (the composed `ReferenceData` document plus per-concept ingestion / reference slice schemas); persistence metadata (ingestion timestamp, schema version) is stamped by `ReferenceDataService` in `apps/functions` and not exported from `calculations`.

## Project structure

```
rent-vs-buy/
├── apps/
│   ├── web/         Next.js application
│   └── functions/   Firebase Cloud Functions
├── packages/
│   ├── calculations/   Pure-TS calculator (see separate section)
│   └── types/          Shared TypeScript types & string-enums (see separate section)
└── temp/            Read-only parameter spec — every input field, external source,
                     and horizon non-linearity is enumerated here
```

The `apps/` vs. `packages/` split is the standard pnpm/turbo monorepo convention: deployable targets vs. shared libraries.

### apps/web

```
apps/web/src/
├── app/              Next.js App Router — routing & rendering only
│   ├── [locale]/     Locale-prefixed pages (sl, en)
│   └── api/          Route Handlers — server-only HTTP endpoints
├── features/         Feature-first slices (one folder per feature)
│   └── rent-vs-buy/  The single feature (sub-layers below)
├── server/           Modules guarded by `import 'server-only'`
└── shared/           Cross-feature concerns
    ├── i18n/         next-intl routing + request config
    ├── ui/           Generic Tailwind primitives reused across features
    └── lib/          Generic, framework-agnostic utilities
```

**`app/`** holds only routes — page components, layouts, and Route Handlers. Pages stay thin: extract data via RSC or Route Handler, hand it to a feature-layer component, render the result. No business logic in this tree.

**`app/api/`** holds Route Handlers that proxy Firestore reads via the Admin SDK and return JSON. Keep them dumb: read, return. No calculation, no orchestration.

**`features/<feature>/`** is where everything specific to a single feature lives. Each feature owns its presentation/application/infrastructure layers. New features = new sibling folders here. A feature must never be split across `shared/`.

**`server/`** holds modules that must never be imported from the client — anything touching the Admin SDK, secrets, or server-only env vars. Files here begin with `import 'server-only'`; the build fails loudly if a client component pulls them in. That's the point.

**`shared/`** is for things genuinely consumed by multiple features. Default to feature-local; only promote to shared when a second consumer appears. `shared/ui/` is for Tailwind-styled primitives (Button, Field, Layout). `shared/lib/` is for pure, framework-agnostic utilities. Anything domain-flavoured belongs in `calculations`, not here.

#### features/rent-vs-buy/

```
apps/web/src/features/rent-vs-buy/
├── presentation/    React components, hooks, animations, form ↔ URL mapping
├── application/     run-comparison.ts — orchestrates projectBuy + projectRent
└── infrastructure/  LocalStoragePresetRepository, future API adapters
```

**`presentation/`** holds React components, hooks, Framer Motion sections, Tailwind styling. **No domain math, no I/O.** Components consume the application layer; they never call `projectBuy`/`projectRent` directly.

**`application/run-comparison.ts`** is the single orchestration entry point. It calls `projectBuy` and `projectRent`, runs the invest-the-differential loop, builds NPV, and returns `ExtendedComparisonResult`. `discountRate` and `horizonYears` are passed in as scalar arguments — they are not properties of `BuyParameters`/`RentParameters`.

**`infrastructure/`** holds adapters for outbound concerns — `LocalStoragePresetRepository` for preset persistence, and future HTTP adapters for reference data. No domain math here.

### apps/functions

```
apps/functions/src/
├── index.ts        Barrel — re-exports everything in functions/
├── functions/      Firebase Cloud Function entry points (one file per function)
└── lib/
    ├── core/               I/O-bearing primitives: SDK singletons (firebase-admin), HTTP client, env loader
    ├── services/           One folder per external system — wraps that system's protocol/API surface
    │   ├── firestore/      One service class per Firestore collection
    │   ├── storage/        One service class per Cloud Storage area
    │   └── bsi/            BSI PX-Web protocol wrapper (one file)
    ├── application/        Use-case orchestrators + per-concept ingestion adapters
    │   ├── refresh-reference-data.ts   Orchestrator (composes adapters + services)
    │   └── ingestion/      One file per domain concept (mortgage-rates.ts, …) — composes services
    └── utils/              Generic, deterministic helpers (format parsers, language primitives)
```

**`functions/`** holds the actual Firebase function definitions — `onSchedule`, `onCall`, `onRequest` wrappers and nothing else. Each file is thin: build the trigger config, delegate to `lib/`. No business logic, no I/O details. `src/index.ts` re-exports from each file in `functions/` directly — there is no intermediate `functions/index.ts` barrel. Adding a new function = a new file in `functions/` and a new line in `src/index.ts`.

**`lib/`** holds everything that isn't a Firebase trigger. The orchestrator(s), adapters, and Firestore services live here so the same code can be invoked from a cron function, a callable, an HTTP endpoint, or a manual smoke-test script without dragging Firebase trigger plumbing into the unit tests.

**`lib/core/`** holds I/O-bearing primitives shared across the app — things that are side-effectful by nature and therefore don't belong in `utils/`. It hosts the singletons that wrap external SDKs we initialise once per runtime (`firebase-admin.ts` is the sole place that calls `admin.initializeApp()` and constructs the shared `Firestore` handle), the generic JSON HTTP client used by external-system services (`http-client.ts`, exposing `requestJson` and `HttpRequestError`), and the root-env loader. **Only files under `lib/services/` may import from `lib/core/firebase-admin.ts`** — adapters, orchestrators, and Cloud Function entry points must go through a service. Other `core/` modules (like the HTTP client) have no such restriction.

**`lib/services/`** holds one subfolder per external system. A service wraps that system's protocol/API surface — base URLs, headers, request body shape, response parsing — and exposes typed methods. It is **deliberately ignorant of domain meaning**: `BsiService.fetchLatestSeriesValue(tablePath, itemsCode)` knows nothing about "mortgage rates"; that mapping lives in the use-case adapter that calls it. The same applies to `firestore/` (per-collection persistence wrappers) and `storage/` (Cloud Storage wrappers). Services are the only place that ever sees a raw SDK handle or constructs a request — adapters and orchestrators never bypass them. See "Firestore access pattern" in Conventions for the Firestore-specific contract.

**`lib/application/`** is the application layer — what the functions app actually *does*. Two kinds of file live here:

- **Orchestrators** at the folder root (`refresh-reference-data.ts`, future reseeds/migrations/exports/…). Each one composes adapters + services into a single end-to-end flow but **carries no business logic of its own**: no precedence rules, no merge ordering, no per-source conditionals, no value transformations beyond what a per-concept parser already does.
- **Ingestion adapters** in `application/ingestion/`, **one file per domain concept** (mortgage rates, CPI, house prices, land-use fee, …) — not per source. Each file exports a concrete class extending `IngestionAdapter<T>` from `ingestion-adapter.ts`, carrying a `sourceId`, `description`, and `fetch` + `validate` logic. The adapter knows *what* it produces (the `<concept>Ingestion` shape from `@rent-vs-buy/types`) and *which* upstream series feed it (e.g. "BSI table I2_4_3AE items code 12 is the long-term fixed mortgage rate"); it does not know *how* to talk to the upstream — that lives in a service.

Mirrors `apps/web/src/features/<feature>/application/` in role. Invoked by the Cloud Function entry points in `src/functions/`, by manual scripts, or by tests.

The split between `lib/services/<system>/` and `lib/application/ingestion/<concept>.ts` is the central pattern: **filename advertises one job**. Service names a system (`bsi`); adapter names a domain concept (`mortgage-rates`). When a second concept eventually comes from the same upstream (e.g. deposit rates from BSI), the service is reused as-is and a new adapter is added beside `mortgage-rates.ts`. Avoid resurrecting source-prefixed adapter names (`bsi-adapter.ts`) — they conflate the two jobs and hide the produced concept.

**Adding a new ingestion concept**:
1. Define the ingestion + reference schemas under `packages/types/src/reference-data/<concept>/{ingestion,reference}.ts` and register the reference slice in the composed document.
2. If the upstream isn't yet represented in `lib/services/`, add `lib/services/<system>/<system>-service.ts` exposing protocol-level reads.
3. Add `lib/application/ingestion/<concept>.ts` extending `IngestionAdapter<<Concept>Ingestion>`, consuming the service.
4. Register the adapter in the orchestrator at `lib/application/refresh-reference-data.ts`: add it to `RefreshDeps`, fetch it, and assign `parse<Concept>Reference(...)` into the composed `ReferenceData` object.

**`lib/utils/`** holds generic, **deterministic** helpers (e.g., `json-stat.ts` for JSON-STAT 2.0 parsing). Pure functions only — anything that performs I/O, wraps an SDK, or has side effects belongs in `lib/core/` instead. Domain-specific logic, even when pure, stays in the folder it serves.

---

## The types package

```
packages/types/src/
├── buy-parameters.ts     Buy-side user inputs + PropertyType / MortgageRateType
├── rent-parameters.ts    Rent-side user inputs + FurnishedStatus / RentalPropertyType
├── comparison-scenario.ts  ComparisonScenario (horizonYears + discountRate at top level), SavedPreset
├── reference-data.ts     SIRegion, DwellingClass
├── reference-data/       Per-concept zod schemas (see "Reference-data models" below)
│   ├── index.ts          Composed reference-data document — nests every concept slice
│   └── <concept>/
│       ├── ingestion.ts  Schema for what an ingestion adapter returns
│       └── reference.ts  Schema for the slice persisted into reference-data
├── comparison-result.ts  ComparisonResult, YearlyCashflow/Wealth, breakdown rollups
├── projections/          BuyProjectionResult, RentProjectionResult and their sub-types
└── index.ts              Public re-export barrel
```

`@rent-vs-buy/types` is the single home for **shared shapes consumed by multiple packages or apps**: TypeScript types, string-union enums (`'apartment' | 'house'`, `'fixed' | 'variable'`), and the zod schemas for reference-data concepts.

It carries minimal runtime code — the only runtime exports are zod schemas and their paired `parseX` functions for reference-data concepts. Everything else is type-only.

What doesn't go here: class definitions (those stay in the package that owns them); per-function I/O alias types tightly coupled to a specific function.

Consumers: every other package that needs a shared shape declares `"@rent-vs-buy/types": "workspace:*"` in `dependencies` and imports with `import { ... } from '@rent-vs-buy/types'` (or `import type { ... }` for type-only imports). The calculations package does not re-export these — pulling a type via the calculations package is wrong; go to the types package directly.

Build & consumption: because runtime exports (zod schemas, `parseX` parsers) are consumed at runtime by `apps/functions` — which compiles to CommonJS and `require()`s its workspace deps as plain JS — this package **does** have a build step (`pnpm -F @rent-vs-buy/types build` → emits CJS + `.d.ts` to `dist/`). Its `package.json` `exports` map exposes both shapes: the `require` condition points to `./dist/index.js` (functions), while `types`/`default` point at `./src/index.ts` so `apps/web` keeps consuming raw TS through Next.js `transpilePackages` and IDEs see source for go-to-definition. `apps/functions` build script depends on this build; if you run `pnpm -F functions dev` and see the emulator load zero functions with `SyntaxError: Unexpected token 'export'`, the types `dist/` is stale or missing.

### Key type: ComparisonScenario

`horizonYears` and `discountRate` live on `ComparisonScenario`, **not** on `BuyParameters` or `RentParameters`. They are comparison-run concerns (how long to run; what to discount at), not inputs to the property or tenancy cost model. The `SAVED_PRESET_SCHEMA_VERSION` constant is the versioning seam for localStorage presets; bump it and add a migration in `LocalStoragePresetRepository` whenever the scenario shape changes incompatibly.

### Reference-data models

Each reference-data concept (e.g. `mortgage-rates`, `cpi`, `appreciation`) lives in its own folder under `packages/types/src/reference-data/<concept>/` and defines **two zod schemas in separate files**, one per domain:

```
packages/types/src/reference-data/mortgage-rates/
├── ingestion.ts   Ingestion domain — what an adapter returns
└── reference.ts   Persistence domain — the slice of the reference-data document
```

The split exists because the two shapes serve different domains and must be free to evolve independently. The ingestion shape may grow raw observation timestamps, source-specific period labels, or provenance fields without disturbing the Firestore contract; the reference slice is the stable surface other parts of the system depend on. The shapes are often **structurally identical at the start** — that is fine. Keep them as two distinct schemas anyway. The translation between them lives in the orchestrator (in `apps/functions/src/lib/`), even when the translation is a no-op.

Each schema file exports exactly three things:

```ts
// packages/types/src/reference-data/mortgage-rates/ingestion.ts
import { z } from 'zod';

export const mortgageRatesIngestionSchema = z.object({
  mortgageRateFixed: z.number().nonnegative().max(50),
  mortgageRateVariable: z.number().nonnegative().max(50),
});

export type MortgageRatesIngestion = z.infer<typeof mortgageRatesIngestionSchema>;

export function parseMortgageRatesIngestion(input: unknown): MortgageRatesIngestion {
  return mortgageRatesIngestionSchema.parse(input);
}
```

The reference-side file follows the same pattern with `mortgageRatesReferenceSchema` / `MortgageRatesReference` / `parseMortgageRatesReference`. Both files are re-exported individually from `packages/types/src/index.ts`.

Naming rules:

- **Folder name is the domain concept**, not the data source. `mortgage-rates/`, not `bsi/`. The same concept can be fed by different sources over time without renaming.
- **Schema / type / parse function names match the folder + role.** `mortgageRatesIngestionSchema`, `MortgageRatesIngestion`, `parseMortgageRatesIngestion`. No source name (`Bsi`, `Surs`) ever appears in the type-package surface.
- **File names are the role only** — `ingestion.ts` and `reference.ts` — because the folder already names the concept.

What goes in the schemas:

- **Only the fields the calculator actually consumes downstream.** Don't preserve adapter-side fields "in case we need them"; if nothing reads them, they don't belong in either schema. Before adding a field, grep the engine for a consumer.
- **Shape validation with sensible bounds** (`nonnegative()`, `max(50)` for a percentage, etc.) — enough to catch a broken upstream feed, not full domain validation. Value-range sanity belongs in the adapter.

Adding a new reference-data concept = create `packages/types/src/reference-data/<concept>/{ingestion,reference}.ts`, export both from the package index, register the reference slice in the composed document (next subsection), and only then wire the adapter and orchestrator.

#### Composed reference-data document

`packages/types/src/reference-data/index.ts` composes the per-concept reference slices into the full reference-data document. Each slice is **nested under its concept name** — never flat-merged — so slices stay self-contained and free of name collisions as new concepts are added:

```ts
// packages/types/src/reference-data/index.ts
import { z } from 'zod';
import { mortgageRatesReferenceSchema } from './mortgage-rates/reference';

export const referenceDataSchema = z.object({
  mortgageRates: mortgageRatesReferenceSchema,
  // future concepts go here under their own key
});

export type ReferenceData = z.infer<typeof referenceDataSchema>;

export function parseReferenceData(input: unknown): ReferenceData {
  return referenceDataSchema.parse(input);
}
```

Registering a new concept = import its `<concept>ReferenceSchema` and add one line under the concept's key. The slice files do not need to know about the composed document; composition is one-way (this file imports them).

The composed `ReferenceData` is the canonical type consumers depend on; per-concept slice types (`MortgageRatesReference`, `HousePriceIndexReference`, …) are exported from the package barrel for use where a single slice is the right unit (e.g. fallback resolvers that only need one field).

---

## The calculations package

```
packages/calculations/src/
├── buy/           projectBuy — buy-side cashflow projection (pure function)
│   ├── project-buy.ts
│   ├── purchase-costs.ts
│   ├── mortgage-costs.ts
│   ├── recurring-costs.ts
│   ├── statutory-costs.ts
│   └── terminal-breakdown.ts
├── rent/          projectRent — rent-side cashflow projection (pure function)
│   ├── project-rent.ts
│   ├── move-in-costs.ts
│   ├── rent-payment.ts
│   ├── recurring-costs.ts
│   ├── churn-costs.ts
│   └── terminal-breakdown.ts
├── shared/        Reusable math
│   ├── amortization.ts      AnnuityAmortizationSchedule — monthly annuity × 12
│   ├── investment-account.ts  InvestmentAccount — per-tranche securities CGT (ZDoh-2)
│   ├── escalation.ts        cpiFactor, escalation helpers
│   └── npv.ts               npv pure function
├── defaults/      Full-snapshot defaults for all parameters
│   ├── buy-defaults.ts      DEFAULT_BUY_PARAMETERS (all fractions)
│   ├── rent-defaults.ts     DEFAULT_RENT_PARAMETERS (all fractions)
│   └── shared-defaults.ts   DEFAULT_HORIZON_YEARS, DEFAULT_DISCOUNT_RATE
└── index.ts       Public surface — import only from @rent-vs-buy/calculations
```

The package is pure TypeScript. **Nothing in this tree may import React, Firebase, `fetch`, or any Node-only API.** That purity is load-bearing: it lets the engine be unit-tested in isolation, run in browser or server, and stay stable while the UI churns.

### Entry points

Two public functions:

```ts
projectBuy(params: BuyParameters, years: number): BuyProjectionResult
projectRent(params: RentParameters, years: number): RentProjectionResult
```

Both return a full-snapshot result: purchase/move-in breakdown, one row per year, terminal breakdown, and aggregate totals. Neither function receives `discountRate` or `horizonYears` — those are caller concerns that belong on `ComparisonScenario` or passed directly to `runComparison` in the web app.

### Key invariants

- **Monthly annuity × 12**: `AnnuityAmortizationSchedule` computes the standard bank monthly annuity and multiplies by 12 for the annual payment. Not the academic annual annuity formula.
- **Rezervni sklad single-source**: `statutory-costs.ts` returns `_rezervniSkladForDeduction` alongside the public breakdown so `recurring-costs.ts` can net it out of maintenance without recomputing.
- **Churn smoothing**: `computeChurnSetup` is called once per `projectRent`, then `churnCosts` distributes the lump per year weighted by rent level, preserving horizon totals.
- **All rate fields are fractions** (0.20 = 20 %). The web layer converts percent URL inputs at the boundary via `pctToFrac`; defaults are already fractions.

### Statutory rules (internal)

Slovenian statutory rules (`transfer-tax-rule.ts`, `vat-rule.ts`, `capital-gains-tax-rule.ts`, `nusz-rule.ts`, `rezervni-sklad-rule.ts`, `notary-fee-rule.ts`, `securities-capital-gains-tax-rule.ts`) are **not exported** from the package barrel. They are internal implementation details of the buy/rent cost functions. Each rule is implemented as a class (versioned `id`, `source` citation) so future rate changes can coexist with old ones.

### Defaults

`DEFAULT_BUY_PARAMETERS` and `DEFAULT_RENT_PARAMETERS` are full-snapshot concrete objects seeded from live reference data (annotated `// [snapshot]`). They allow the package to be used standalone without a Firestore round-trip. Update the snapshot fields when ingested reference data changes significantly. `DEFAULT_HORIZON_YEARS = 30`, `DEFAULT_DISCOUNT_RATE = 0.04`.

### Consumption

The package is consumed as raw TypeScript — `package.json` `exports` points directly at `src/index.ts`, so there is no build step. `apps/web` lists it under Next.js `transpilePackages`; `apps/functions` only `import type`s from it.

## Hard rules (do not break)

1. **`packages/calculations` stays pure.** No `fetch`, no Firebase imports, no React, no Node-only APIs. All I/O belongs in the caller.
2. **Firestore is server-only.** `firestore.rules` denies all client access. Reads happen via `firebase-admin` in Next.js Route Handlers or RSC. Never import the Firebase Web SDK in `apps/web`.
3. **Calculation runs from `packages/calculations`, not duplicated in the UI.** The presentation layer calls `projectBuy`/`projectRent` via `runComparison` in the application layer — never directly.
4. **Cloud Functions ingest, they don't calculate.** `apps/functions` exists to fetch external sources monthly and write normalised documents to Firestore. Calculation logic must not leak in.
5. **Statutory rules cite their source.** Every statutory rule class must carry `id` and `source` with a real citation (FURS act, Uradni list, NotaryChamber tariff, etc.). Future maintainers need to verify rates against the law.
6. **State lives in URL search params.** No accounts, no client-side persistence, no `localStorage` as a primary store. Scenarios must be deep-linkable. (localStorage is used for presets only — not for the active scenario.)

## Tech stack

| Concern | Choice |
|---|---|
| Framework | Next.js 15 (App Router) + React 19 |
| Styling | Tailwind CSS v4 (`@import "tailwindcss"`, `@tailwindcss/postcss`) |
| Animation | Framer Motion |
| i18n | `next-intl` with `/sl` and `/en` route segments — Slovenian is default |
| Forms | `react-hook-form` + `zod` (when forms appear) |
| Server | Firebase Admin SDK in Route Handlers + RSC |
| Functions | `firebase-functions` v2, Cloud Scheduler (monthly cadence) |
| Monorepo | pnpm workspaces + Turborepo |
| Internal packages | `@rent-vs-buy/calculations` is consumed as TS source (no build step); `apps/web` transpiles it via Next.js `transpilePackages`. `@rent-vs-buy/types` is dual-shipped — TS source for web/IDE, CJS `dist/` for `apps/functions` runtime |
| Testing | `vitest` — tests in `tests/` at repo root; highest-value tests in `tests/calculations/` |

## Key data flows

**Ingestion (monthly, batch):** Cloud Scheduler → `refreshReferenceData` Function → each concept-named `IngestionAdapter` (e.g. `MortgageRatesAdapter`, `NuszAdapter`, …) fetches via a per-system service in `lib/services/<system>/` (BSI, SURS, Eurostat, GURS, …) and returns its typed `<Concept>Ingestion` slice → the orchestrator parses each slice into its reference-side shape and assembles the composed `ReferenceData` document → `ReferenceDataService.create()` stamps metadata and writes one document to the `reference-data` collection.

**Calculation (per request, real-time):** User on `/[locale]/compare` → RSC reads needed reference-data slices via Admin SDK → client island hydrates with reference data + URL params → edits trigger `useComparisonResult` → `runComparison` (application layer) calls `projectBuy`/`projectRent`, runs invest-the-differential loop → `ExtendedComparisonResult` rendered. `/api/reference-data/[slug]` exists for client-side refreshes (e.g. after občina change).

## Commands

```bash
pnpm install                                    # workspace install
pnpm dev                                        # turbo dev (runs all dev tasks)
pnpm build                                      # turbo build
pnpm typecheck                                  # turbo typecheck
pnpm test                                       # vitest run
pnpm -F web dev                                 # Next.js dev only
pnpm -F web typecheck
pnpm -F functions typecheck
pnpm -F @rent-vs-buy/calculations typecheck
pnpm -F @rent-vs-buy/types build                # rebuild CJS dist (required after types changes)
firebase emulators:start --only functions,firestore   # local ingestion smoke test
```

## Source-of-truth references

- `temp/buy-parameters.json` — every buy-side input, every external source, every horizon non-linearity (CGT brackets, rezervni sklad tier crossings, mortgage payoff, NUSZ exemption end). Treat as the spec for the input model.
- `temp/rent-parameters.json` — same for the rent side, including the investment-side-of-renting block (capital not spent on down-payment is invested).
- `firestore.rules` — the access boundary; any change here is a security decision.
- The plan file at `/Users/tadejkosovel/.claude/plans/this-project-is-website-serialized-hopper.md` — the architecture rationale and verification steps.

## Firestore access pattern

Every Firestore collection is accessed through a **per-collection service class** in `apps/functions/src/lib/services/firestore/<collection>-service.ts`. The Admin SDK is initialised in exactly one place — `apps/functions/src/lib/core/firebase-admin.ts` — and **only service files in `lib/services/` may import from it**. Adapters, orchestrators, and Cloud Function entry points must go through a service; they never see `firebase-admin` or a raw `Firestore` handle.

A service class:
- Receives the shared `Firestore` instance from `lib/core/firebase-admin.ts` via the constructor's default parameter; tests inject a fake instead.
- Exposes public methods **named after the use case** they serve (`create`, `getLatest`, `findByIngestedAt`, `listSince`, etc.) — *not* after the Firestore operation primitive (`set`, `add`, `query`).
- Each method **validates input** (and the returned data, where applicable) against a zod schema before/after the Firestore call. Shape validation only — value-range sanity belongs further up the stack (in adapters, for ingestion).
- Methods **do not perform business logic**. No composition, no merging, no computation. Orchestrators in `lib/` build the document; the service just persists it.

Adding a new collection = adding a new service file following the same template. The collection's name constant and document type live inside the service file (or alongside it in the same folder) — the calculations package never sees storage shapes.

The `ReferenceDataService` in `apps/functions/src/lib/services/firestore/reference-data-service.ts` is the canonical example.

## Conventions

- TypeScript strict everywhere. No `any` leaking out of `calculations`'s public API.
- Prefer pure functions over classes unless state genuinely earns it. The only stateful class in `calculations` is `InvestmentAccount` — it accumulates per-tranche basis across years.
- One file per concept. Statutory rules each get their own file with the source citation in a comment at the top.
- When an abstract subclass exists only to carry metadata and has exactly one concrete implementation, collapse to a single class. Don't re-introduce the split until a second concrete actually shows up.
- No comments restating what code does. Comments are reserved for *why* — non-obvious constraints, statutory citations, or invariants.
