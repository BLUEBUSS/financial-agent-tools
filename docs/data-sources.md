# Data Sources

The toolkit contains adapters, not redistribution rights. Review each
provider's current terms, attribution requirements, rate limits, and permitted
use before deploying a public or commercial service.

| Provider       | Domain                                 | Authentication              |
| -------------- | -------------------------------------- | --------------------------- |
| Binance        | Crypto and equity-linked perpetuals    | Public market data          |
| Bybit          | Crypto market and derivatives          | Public market data          |
| Deribit        | Crypto derivatives and options         | Public market data          |
| Coinalyze      | Aggregated derivatives                 | API key                     |
| CoinGecko      | Asset metadata and discovery           | Optional/demo API key       |
| CoinPaprika    | Asset fallback                         | Public API                  |
| DefiLlama      | DeFi metrics                           | Public API                  |
| GeckoTerminal  | DEX OHLCV and trades                   | Public API                  |
| DEX Screener   | DEX discovery and activity             | Public API                  |
| Alternative.me | Bitcoin Fear and Greed proxy           | Public API                  |
| Etherscan      | Supported EVM activity                 | API key                     |
| mempool.space  | Bitcoin network data                   | Public API                  |
| Dune           | Allowlisted saved-query latest results | API key and query allowlist |
| FRED           | US macro time series                   | API key                     |
| SEC EDGAR      | Filings and company facts              | Identifying User-Agent      |
| EODHD          | US equity market data                  | API token                   |
| Alpha Vantage  | US equity fallback                     | API key                     |
| X API          | Allowlisted posts and X Articles       | Bearer token                |

## Important semantics

- Fear and Greed is a Bitcoin market sentiment proxy, not a universal asset
  quality score.
- DEX Screener boosts are paid promotions and are labelled as such.
- Search interest is not trading volume or investor positioning.
- Binance equity-linked perpetual prices are derivatives, not official cash
  equity quotations.
- Provider fallback is surfaced in issues and quality summaries.
- X posts are external claims requiring corroboration, not primary financial
  evidence.

On POSIX systems, `readXBearerTokenFile` rejects credential files that are not
owner-only. Windows hosts must enforce equivalent access with NTFS ACLs because
POSIX mode bits are unavailable there.
