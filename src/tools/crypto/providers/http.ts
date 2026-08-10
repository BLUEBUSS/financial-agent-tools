import { ProxyAgent, fetch as undiciFetch } from "undici";
import { CryptoProviderError } from "../errors.js";

export type CryptoFetch = typeof fetch;

interface CryptoFetchOptions {
  proxyUrl?: string;
  env?: Record<string, string | undefined>;
}

interface CryptoRequestOptions {
  maxAttempts?: number;
  timeoutMs?: number;
  retryDelayMs?: number;
  sleep?: (delayMs: number) => Promise<void>;
}

const DEFAULT_MAX_ATTEMPTS = 3;
const DEFAULT_TIMEOUT_MS = 15_000;
const DEFAULT_RETRY_DELAY_MS = 250;

export function createCryptoFetch(options: CryptoFetchOptions = {}): CryptoFetch {
  const env = options.env ?? process.env;
  const proxyUrl =
    options.proxyUrl ?? env.CRYPTO_PROXY ?? env.HTTPS_PROXY ?? env.HTTP_PROXY ?? env.ALL_PROXY;
  if (!proxyUrl) return globalThis.fetch;

  const dispatcher = new ProxyAgent(proxyUrl);
  return ((input: RequestInfo | URL, init?: RequestInit) =>
    undiciFetch(input as string | URL, {
      ...(init as Record<string, unknown>),
      dispatcher,
    }) as unknown as Promise<Response>) as CryptoFetch;
}

export async function requestJson<T>(
  fetchImpl: CryptoFetch,
  url: URL,
  init?: RequestInit,
  options: CryptoRequestOptions = {},
): Promise<T> {
  const maxAttempts = Math.max(1, options.maxAttempts ?? DEFAULT_MAX_ATTEMPTS);
  const timeoutMs = Math.max(1, options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  const retryDelayMs = Math.max(0, options.retryDelayMs ?? DEFAULT_RETRY_DELAY_MS);
  const sleep =
    options.sleep ?? ((delayMs: number) => new Promise((resolve) => setTimeout(resolve, delayMs)));

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await fetchWithTimeout(fetchImpl, url, init, timeoutMs);
      if (!response.ok) throw responseError(response, url);
      return (await response.json()) as T;
    } catch (error) {
      const providerError = normalizeRequestError(error, url);
      if (attempt === maxAttempts || !isRetryable(providerError)) throw providerError;

      const requestedDelay = providerError.details.retryAfterMs ?? retryDelayMs * attempt;
      await sleep(Math.min(requestedDelay, 5_000));
    }
  }

  throw new CryptoProviderError("UPSTREAM_UNAVAILABLE", `Unable to reach ${url.host}.`);
}

async function fetchWithTimeout(
  fetchImpl: CryptoFetch,
  url: URL,
  init: RequestInit | undefined,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const externalSignal = init?.signal;
  const abortFromCaller = () => controller.abort(externalSignal?.reason);
  if (externalSignal?.aborted) abortFromCaller();
  else externalSignal?.addEventListener("abort", abortFromCaller, { once: true });

  const timeout = setTimeout(
    () => controller.abort(new DOMException("Crypto provider request timed out", "AbortError")),
    timeoutMs,
  );
  try {
    return await fetchImpl(url, { ...init, signal: controller.signal });
  } catch (error) {
    if (controller.signal.aborted && !externalSignal?.aborted) {
      throw new CryptoProviderError("TIMEOUT", `Request timed out: ${url.host}`);
    }
    throw error;
  } finally {
    clearTimeout(timeout);
    externalSignal?.removeEventListener("abort", abortFromCaller);
  }
}

function normalizeRequestError(error: unknown, url: URL): CryptoProviderError {
  if (error instanceof CryptoProviderError) return error;
  if (error instanceof Error && error.name === "AbortError") {
    return new CryptoProviderError("TIMEOUT", `Request timed out: ${url.host}`);
  }
  return new CryptoProviderError(
    "NETWORK_UNAVAILABLE",
    `Network route to ${url.host} failed: ${error instanceof Error ? error.message : String(error)}. This does not confirm an upstream outage; check the configured proxy, PAC route, and direct connectivity.`,
  );
}

function responseError(response: Response, url: URL): CryptoProviderError {
  const retryAfterSeconds = Number(response.headers.get("retry-after"));
  const retryAfterMs = Number.isFinite(retryAfterSeconds) ? retryAfterSeconds * 1_000 : undefined;
  if (response.status === 401 || response.status === 403) {
    return new CryptoProviderError(
      "AUTHENTICATION_FAILED",
      `${url.host} rejected the API credentials.`,
    );
  }
  if (response.status === 429) {
    return new CryptoProviderError("RATE_LIMITED", `${url.host} rate limit exceeded.`, {
      retryAfterMs,
    });
  }
  if (response.status >= 500) {
    return new CryptoProviderError(
      "UPSTREAM_UNAVAILABLE",
      `${url.host} returned HTTP ${response.status}.`,
    );
  }
  return new CryptoProviderError("UPSTREAM_ERROR", `${url.host} returned HTTP ${response.status}.`);
}

function isRetryable(error: CryptoProviderError): boolean {
  return (
    error.code === "RATE_LIMITED" ||
    error.code === "TIMEOUT" ||
    error.code === "NETWORK_UNAVAILABLE" ||
    error.code === "UPSTREAM_UNAVAILABLE"
  );
}

export function setQuery(url: URL, params: Record<string, string | number | undefined>): URL {
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }
  return url;
}
