# Development History

This public package consolidates an independently authored market-data
workstream that was originally developed inside a private financial-agent
application.

## Original milestones

### June 2026: reproducible development workspace

- Defined separate crypto and data-tool workstreams.
- Added provider-neutral contracts, acceptance criteria, code maps, and local
  Windows verification workflows.

### June 2026: crypto domain tools

- Implemented eight domain tools and a shared provider router.
- Added public and API-key-backed adapters across CEX, derivatives, options,
  DEX, DeFi, on-chain, asset, and sentiment data.
- Added contract, router, HTTP reliability, and provider tests.

### July 2026: US data and equity-linked perpetuals

- Added FRED, SEC EDGAR, EODHD, and Alpha Vantage adapters.
- Added Binance equity-linked perpetual discovery and research actions.
- Added deterministic technical indicators and intent-routing regression
  cases.

### Public extraction

- Removed the private application, UI, gateway, workspace configuration, and
  other contributors' modules.
- Removed duplicated generated JavaScript and retained TypeScript sources.
- Replaced application-specific runtime imports with a minimal compatibility
  layer.
- Added standalone package metadata, CI, documentation, license notices, and
  a public security boundary.

The result is a focused engineering artifact rather than a public copy of the
original team application.
