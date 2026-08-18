# Rent vs Buy Slovenia

A stateless web calculator that compares renting versus buying a home in Slovenia. Computes net present value (NPV), break-even year, and detailed cashflow projections based on user inputs and reference data.

## Features

- **Comprehensive cashflow modeling** — projects costs and wealth accumulation over a chosen horizon (1–50 years)
- **Regional outlook** — interactive map showing rent-vs-buy sentiment per Slovenian region
- **Deep-linkable scenarios** — share calculations via URL search params; no account login required
- **Bilingual** — Slovenian (default) and English interfaces
- **Real reference data** — mortgage rates, CPI, house prices, rental indices, and statutory rules ingested monthly from:
  - BSI (Banka Slovenije) — interest rates
  - SURS (Statistical Office) — CPI, construction costs
  - GURS (Surveying and Mapping Authority) — municipal property data
  - Eurostat — EU-wide reference rates

## Tech Stack

### Frontend (`apps/web`)
- **Next.js 15** (App Router) + **React 19**
- **TypeScript** (strict mode)
- **Tailwind CSS v4** + Framer Motion (animations)
- **next-intl** (i18n routing: `/sl`, `/en`)
- **react-hook-form** + Zod (form validation)

### Backend (`apps/functions`)
- **Firebase** (Firestore, Cloud Functions, Cloud Storage)
- **Firebase Admin SDK** (server-side reads via Route Handlers)
- **Cloud Scheduler** (monthly ingestion)
- **Node.js v20**

### Monorepo
- **pnpm** workspaces
- **Turborepo** (build orchestration)
- **Vitest** (unit tests)

### Core calculation engine (`packages/calculations`)
- Pure TypeScript — no framework dependencies, no I/O
- Importable from browser or server
- Full test suite (`tests/calculations/`)

## Project Structure

```
rent-vs-buy/
├── apps/
│   ├── web/         Next.js application (public calculator)
│   └── functions/   Firebase Cloud Functions (monthly data ingestion)
├── packages/
│   ├── calculations/  Pure-TS calculation engine
│   └── types/         Shared TypeScript types & enums
├── tests/           Vitest tests (calculations, web layer)
└── scripts/         Data generation utilities
```

## Getting Started

### Prerequisites
- Node.js 20+
- pnpm 9+
- Firebase account (for deployment; local dev uses emulator)

### Local Development

```bash
# Install dependencies
pnpm install

# Start dev server (all workspaces)
pnpm dev

# Next.js only
pnpm -F web dev
# Runs on http://localhost:3000

# Run tests
pnpm test

# Typecheck
pnpm typecheck
```

### Running with Firebase Emulator (optional)

```bash
pnpm -F web dev  # in one terminal

# In another terminal:
firebase emulators:start --only functions,firestore
```

## Architecture Principles

1. **Calculator is the centre of gravity** — UI, routing, i18n all serve the pure calculation engine
2. **Layered feature structure** — each feature splits into presentation, application, and infrastructure
3. **Stateless by design** — all state lives in URL search params; no client persistence except presets
4. **Pure calculation engine** — `@rent-vs-buy/calculations` has zero framework dependencies
5. **Server-only Firestore** — read/write always via Next.js Route Handlers or RSC, never client-side SDK

## Statutory Rules

The calculator implements Slovenian property law and tax rules:
- Capital gains tax (ZDoh-2) with per-tranche securities accounting (ZDoh-2, člen 93)
- Transfer tax (ZDDPO-2)
- Property tax (ZDDPO-2, člen 129–137)
- Notary and registration fees (NotaryChamber tariff)
- Apartment reserve fund (Закон о становањском збору, člen 69)

Every rule cites its source in code; see `packages/calculations/src/buy/` and `packages/calculations/src/rent/`.

## Contributing

Contributions welcome. Please:
1. Fork and create a feature branch
2. Add tests for new logic
3. Ensure `pnpm typecheck` and `pnpm test` pass
4. Submit a pull request

## License

MIT

## Contact & Links

- **Repository:** https://github.com/tadejkosovel/rent-vs-buy
- **Author:** Tadej Košovel
- **Issues & Suggestions:** GitHub Issues
