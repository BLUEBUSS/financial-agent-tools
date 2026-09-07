# Architecture

## Layered model

Each domain follows the same dependency direction:

```text
tool schema -> input normalization -> provider interface -> provider adapter
            -> normalized result -> quality/coverage checks -> tool output
```

### Domain schema

TypeBox schemas constrain tool calls before a network request is made. String
enums use flat JSON Schema `enum` values rather than `anyOf`, which keeps the
schemas compatible with stricter LLM tool validators.

### Normalization

Agent-facing inputs use canonical identities such as `BTC/USDT`, ISO-8601
timestamps, explicit market types, and stable action names. Provider adapters
translate those values into venue-native identifiers.

### Provider interface

Each domain defines a typed provider contract. Tests can inject fake providers
or fetch functions, while production code can use the included HTTP adapters.
The agent-facing tool never needs to know which endpoint produced a record.

### Result contract

Results contain sections so a research bundle can succeed partially. Every
section has a status, records, and optional issues. Records preserve provider,
venue, instrument class, timestamps, and units needed to audit later analysis.

The shared contracts in `src/data-contracts/` version provenance, quality, and
market-series payloads. K-line adapters consume those contracts so cash-equity
and derivative series cannot silently collapse into the same identity.

### Runtime adapter

`src/runtime/plugin-api.ts` is intentionally small: a logger interface and two
JSON Schema helpers. Tool factories therefore integrate with agent runtimes
without importing an application or gateway.

The capability-status module accepts registration and configuration-presence
booleans from the host runtime. It never reads credential values and does not
turn configuration presence into a claim of live-provider verification.

## Failure semantics

Provider errors map to stable domain codes such as invalid arguments, missing
configuration, rate limiting, no data, unsupported instrument classes, and
upstream errors. Multi-section bundles use `Promise.allSettled` so one failed
endpoint does not erase valid sibling sections.

The design fails closed when:

- a supposedly complete response contains no records;
- a user requests an unsupported market or provider;
- Binance equity-linked perpetual intent is not explicit;
- an EVM chain is outside the configured free-tier boundary;
- a Dune query is not present in the saved-query allowlist.
- a market series lacks source attribution or carries incompatible identity
  metadata.

## Extending the toolkit

To add a provider:

1. Implement the relevant provider interface.
2. Preserve canonical identities in normalized records.
3. Map HTTP and provider errors to the domain error taxonomy.
4. Add mock tests for endpoint mapping and partial responses.
5. Register the adapter in the domain router without changing tool schemas.

To add a domain tool, follow the existing `types`, `schemas`, `provider`,
`normalize`, `errors`, `tool-factory`, and barrel `index.ts` structure.
