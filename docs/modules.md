# Module Guide

## Crypto

Location: `src/tools/crypto/`

| Tool                      | Responsibility                                                                 |
| ------------------------- | ------------------------------------------------------------------------------ |
| `crypto_market_data`      | Snapshot, OHLCV, trades, order book, instruments                               |
| `crypto_derivatives_data` | Funding, open interest, basis, long-short ratios, contract metadata            |
| `crypto_options_data`     | Chain, ticker, order book, trades, Greeks, IV and volatility structure         |
| `crypto_dex_data`         | Token/pool discovery, pool snapshots, OHLCV, trades and activity               |
| `crypto_defi_data`        | TVL, stablecoins, yields, DEX/options volume, fees and revenue                 |
| `crypto_onchain_data`     | EVM activity, Bitcoin network/mempool/address data, allowlisted Dune results   |
| `crypto_asset_data`       | Profiles, prices, market caps, supply, rankings, categories and venues         |
| `crypto_sentiment_data`   | Fear and Greed, search interest and clearly labelled promotion/discovery feeds |

The router keeps explicit provider requests strict. Automatic routing is
limited to compatible sources and records any fallback or partial coverage.

## US market and macro

Location: `src/tools/us-data/`

| Tool                     | Responsibility                                          |
| ------------------------ | ------------------------------------------------------- |
| `macro_indicator_data`   | FRED macroeconomic time series                          |
| `us_equity_market_data`  | Cash-equity snapshots and bars with adjustment metadata |
| `us_equity_filings`      | SEC filing metadata and source links                    |
| `us_equity_fundamentals` | SEC company facts normalized by statement and period    |

EODHD is the primary optional cash-equity provider. Alpha Vantage is an
explicitly labelled fallback. SEC failures do not fall back to news or model
memory.

## Binance equity-linked perpetuals

Location: `src/tools/tradfi-perpetual/`

`tradfi_perpetual_data` only accepts Binance USD-M instruments reported as
`TRADIFI_PERPETUAL` with `EQUITY` or `KR_EQUITY` underlyings. It never presents
those derivatives as cash equities.

The module includes:

- dynamic instrument discovery and alias resolution;
- snapshot, OHLCV, derivatives, order-book and trade data;
- coverage metadata for listing dates and endpoint retention limits;
- closed-bar deterministic MA, MACD, RSI, Bollinger Band and ATR analytics;
- positive and negative intent-routing cases.

## Evaluation

Location: `src/evaluation/`

The golden set covers US equity, macro cross-asset, cash-versus-perpetual, and
crypto multi-signal research. Each case declares required tools, forbidden
substitutions, quality gates, and fallback policy.

## Standardized K-line analysis

Location: `src/kline/`

The K-line module accepts normalized cash-equity or Binance equity-linked
perpetual records and produces a single market-series contract. It includes:

- explicit instrument class, venue, currency, and source identity;
- coverage and staleness metadata, including provisional open candles;
- deterministic MA, MACD, RSI, Bollinger Band, price-level, pattern, and
  annotation calculations;
- evidence-ranked two-week scenario paths whose probabilities are labelled as
  deterministic heuristics rather than calibrated forecasts.

The module deliberately keeps cash equities and derivative proxies distinct.
Provider adapters are injectable, so unit tests do not require live network
access.

## Data contracts

Location: `src/data-contracts/`

The package exports versioned contracts for provenance, quality summaries, and
market series. Downstream runtimes can use these contracts to fail closed on
missing attribution, partial coverage, stale observations, or incompatible
schema versions.

## X market intelligence

Location: `src/x-market-intelligence/`

| Tool           | Responsibility                                                                    |
| -------------- | --------------------------------------------------------------------------------- |
| `market_pulse` | Sync allowlisted X sources, preserve Articles, build research context and digests |

The module filters social content through explicit finance-relevance rules,
derives structured signals, and preserves links back to the source post. The
tool accepts a runtime-neutral workspace adapter for persisted state and
artifacts. A deterministic fixture supports offline tests; live X API access
requires `X_API_BEARER_TOKEN`.

X posts remain unverified external claims. They must not replace filings,
issuer disclosures, or primary market data in a research conclusion.

## Capability status

Location: `src/capabilities/`

| Tool                     | Responsibility                                                            |
| ------------------------ | ------------------------------------------------------------------------- |
| `data_capability_status` | Report actual registration, provider routes, configuration, and contracts |

Callers provide tool-registration and configuration-presence booleans. The
result distinguishes public, configured-but-unverified, fixture-only,
unconfigured, and unregistered states. It reports configuration names only and
never reads or returns secret values.
