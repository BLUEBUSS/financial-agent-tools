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
