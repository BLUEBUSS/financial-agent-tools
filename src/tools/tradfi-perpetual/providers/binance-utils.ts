import type {
  TradfiPerpetualCoverage,
  TradfiPerpetualIssue,
  TradfiPerpetualRecord,
  TradfiPerpetualUnderlyingType,
} from "../types.js";

const ELIGIBLE_UNDERLYING_TYPES = new Set<TradfiPerpetualUnderlyingType>(["EQUITY", "KR_EQUITY"]);

const INSTRUMENT_ALIASES: Record<string, string> = {
  sk海力士: "SKHYNIX",
  海力士: "SKHYNIX",
  skhynix: "SKHYNIX",
  英伟达: "NVDA",
  苹果: "AAPL",
  美光: "MU",
  台积电: "TSM",
  三星: "SAMSUNG",
  三星电子: "SAMSUNG",
  现代汽车: "HYUNDAI",
  谷歌: "GOOGL",
  微软: "MSFT",
  亚马逊: "AMZN",
};

export interface BinanceInstrument {
  symbol: string;
  pair?: string;
  contractType: string;
  onboardDate: number;
  deliveryDate?: number;
  status: string;
  baseAsset: string;
  quoteAsset: string;
  marginAsset: string;
  pricePrecision?: number;
  quantityPrecision?: number;
  underlyingType: string;
  underlyingSubType?: unknown;
  orderTypes?: string[];
  timeInForce?: string[];
}

export interface TimeWindow {
  requestedStart?: number;
  requestedEnd?: number;
  effectiveStart?: number;
  effectiveEnd?: number;
  reasons: string[];
  empty: boolean;
}

export interface TimedRecord extends TradfiPerpetualRecord {
  eventTime: number;
}

export function normalizeInstrumentAlias(value: string): string {
  const key = value
    .trim()
    .toLowerCase()
    .replace(/[\s._\-/]+/g, "");
  const alias = INSTRUMENT_ALIASES[key];
  if (alias) return alias;
  const direct = value.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return direct.endsWith("USDT") ? direct.slice(0, -4) : direct;
}

export function isEligibleUnderlyingType(value: string): value is TradfiPerpetualUnderlyingType {
  return ELIGIBLE_UNDERLYING_TYPES.has(value as TradfiPerpetualUnderlyingType);
}

export function coverageFrom(window: TimeWindow, records: TimedRecord[]): TradfiPerpetualCoverage {
  const times = records.map((record) => record.eventTime).filter(Number.isFinite);
  return {
    requestedStartTime: window.requestedStart ? iso(window.requestedStart) : undefined,
    requestedEndTime: window.requestedEnd ? iso(window.requestedEnd) : undefined,
    availableStartTime: times.length ? iso(Math.min(...times)) : undefined,
    availableEndTime: times.length ? iso(Math.max(...times)) : undefined,
    isComplete: window.reasons.length === 0 && !window.empty,
    reason: window.reasons.length ? window.reasons.join(" ") : undefined,
  };
}

export function coverageIssues(window: TimeWindow): TradfiPerpetualIssue[] {
  return window.reasons.length
    ? [{ code: "COVERAGE_LIMITED", message: window.reasons.join(" ") }]
    : [];
}

export function stringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  return typeof value === "string" && value ? [value] : [];
}

export function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

export function numeric(value: unknown): number | undefined {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function decimalPercent(value: unknown): number | undefined {
  const parsed = numeric(value);
  return parsed === undefined ? undefined : parsed / 100;
}

export function optionalIso(value: unknown): string | undefined {
  const parsed = numeric(value);
  return parsed === undefined ? undefined : iso(parsed);
}

export function iso(milliseconds: number): string {
  return new Date(milliseconds).toISOString();
}
