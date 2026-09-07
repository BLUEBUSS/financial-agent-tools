# Financial Agent Tools

[![CI](https://github.com/BLUEBUSS/financial-agent-tools/actions/workflows/ci.yml/badge.svg)](https://github.com/BLUEBUSS/financial-agent-tools/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933)](package.json)

Provider-neutral TypeScript tools for financial research agents. The project
turns heterogeneous market APIs into strict, testable domain contracts with
explicit provenance, partial-data semantics, deterministic analytics, and
tool-routing evaluations.

中文简介：这是一个面向金融研究 Agent 的数据工具库，覆盖加密货币、美国宏观与美股、
Binance 股票永续、标准化 K 线和 X 金融情报，并包含版本化数据契约、数据质量门、
确定性技术指标和 Agent 工具路由评测。

## Why this exists

Financial agents fail in predictable ways: they silently mix venues, replace
missing data with model memory, treat derivatives as cash equities, and hide
partial upstream responses. This toolkit makes those boundaries part of the
code contract instead of leaving them to prompt wording.

## Modules

| Module           | Public tools | Main capabilities                                                                                  |
| ---------------- | ------------ | -------------------------------------------------------------------------------------------------- |
| Crypto           | 8            | CEX market data, derivatives, options, DEX, DeFi, on-chain, asset metadata, sentiment              |
| US data          | 4            | FRED macro series, cash-equity market data, SEC filings, SEC company facts                         |
| TradFi perpetual | 1            | Binance equity-linked perpetual discovery, market data, microstructure, deterministic indicators   |
| K-line           | Core API     | Cash/perpetual normalization, quality gates, indicators, annotations, price levels, scenario paths |
| Data contracts   | Core API     | Versioned provenance, quality, coverage, and normalized market-series contracts                    |
| X intelligence   | 1            | Allowlisted timelines, X Articles, financial filtering, structured signals, research digests       |
| Capabilities     | 1            | Registration, provider-route, configuration-presence, and contract-version reporting               |
| Evaluation       | 2 suites     | Cross-domain golden routing cases and data-quality gates                                           |

The 15 tools and reusable K-line/data-contract APIs are listed in
[docs/modules.md](docs/modules.md).

## Design principles

- **Provider-neutral contracts:** agent-facing schemas do not expose upstream
  API field names.
- **No silent substitution:** venue and instrument-class changes are explicit.
- **Partial is a first-class state:** missing sections return issues and
  coverage metadata instead of fabricated completeness.
- **Deterministic calculations:** MA, MACD, RSI, Bollinger Bands, ATR, returns,
  and volume ratios are calculated in code from closed bars.
- **Test before network:** provider adapters support injected fetch functions;
  unit and contract tests do not require credentials.
- **Research provenance:** normalized records retain provider, venue,
  timestamp, units, and instrument identity.
- **Versioned contracts:** quality, provenance, and market-series payloads use
  explicit schema versions so downstream agents can reject incompatible data.

## Architecture

```mermaid
flowchart LR
  A[Agent runtime] --> B[Domain tool schema]
  B --> C[Input normalization]
  C --> D[Provider router]
  D --> E1[Crypto APIs]
  D --> E2[US market and macro APIs]
  D --> E3[Binance equity-linked perpetual API]
  E1 --> F[Normalized records]
  E2 --> F
  E3 --> F
  F --> G[Quality and coverage gates]
  G --> H[Compact tool result]
  G --> I[Raw record handoff]
```

See [docs/architecture.md](docs/architecture.md) for boundaries and extension
points.

## Quick start

```bash
pnpm install
pnpm check
```

Node.js 22 or newer is required. Unit tests use injected providers and mocked
HTTP; they do not call live services.

### Create a crypto tool

```ts
import { BinanceCryptoProvider, createCryptoMarketDataTool } from "financial-agent-tools/crypto";

const api = { logger: console };
const factory = createCryptoMarketDataTool(api, new BinanceCryptoProvider());
const tool = factory({});

const result = await tool.execute("demo-call", {
  symbol: "BTC/USDT",
  venue: "binance",
  market_type: "spot",
  data_type: "snapshot",
});
```

The factory returns a runtime-agnostic tool shape containing `name`, `label`,
`description`, a TypeBox `parameters` schema, and `execute`.

### Build a standardized K-line specification

```ts
import {
  buildKlineSpecFromMarketSeries,
  createUsEquityKlineMarketDataProvider,
} from "financial-agent-tools/kline";

const provider = createUsEquityKlineMarketDataProvider(usEquityProvider);
const normalized = await provider.getMarketSeries({
  symbol: "NVDA",
  market: "US",
  timeframe: "1d",
  lookback: "3m",
});
const chart = buildKlineSpecFromMarketSeries(normalized);
```

Scenario probabilities are deterministic heuristics, not calibrated forecasts.
They include method, evidence, and as-of metadata, and open candles remain
explicitly provisional.

## Provider coverage

- Crypto: Binance, Bybit, Deribit, Coinalyze, CoinGecko, CoinPaprika,
  DefiLlama, GeckoTerminal, DEX Screener, Alternative.me, Etherscan,
  mempool.space, and allowlisted Dune results.
- US data: FRED, SEC EDGAR, EODHD, and Alpha Vantage fallback.
- Equity-linked perpetuals: Binance USD-M public market-data endpoints with a
  strict `TRADIFI_PERPETUAL` and `EQUITY`/`KR_EQUITY` boundary.
- X market intelligence: allowlisted source timelines and direct X Article
  reads through the official X API, with a deterministic fixture for offline
  tests.

Some providers require credentials. See [.env.example](.env.example) and
[docs/data-sources.md](docs/data-sources.md). No credential is required for
the default test suite.

## Verification

The extracted public package is checked with:

```bash
pnpm format:check
pnpm typecheck
pnpm test
pnpm build
```

Live tests are opt-in because upstream availability and rate limits are not
deterministic:

```bash
pnpm test:live:tradfi
```

## Scope and safety

This repository is read-only market-data infrastructure. It does not place
orders, sign wallet transactions, manage exchange accounts, hold funds, or
provide investment advice. Dune access is restricted to explicitly
allowlisted saved-query results; arbitrary SQL execution is not supported.
X content is treated as an unverified external claim and never substitutes for
filings, issuer disclosures, or primary market data.

## Project history

The code began as an independently developed market-data workstream inside a
private team application. It was later extracted, reorganized, and given a
framework-neutral compatibility layer for this public repository. The private
application and other contributors' code are not included. See
[docs/development-history.md](docs/development-history.md).

## License

MIT. See [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md).
