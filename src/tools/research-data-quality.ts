export type ResearchDataQualityGrade = "good" | "degraded" | "failed";

export interface ResearchDataCitation {
  label: string;
  url: string;
}

export interface ResearchDataQuality {
  grade: ResearchDataQualityGrade;
  score: number;
  recordCount: number;
  citations: ResearchDataCitation[];
  issueCodes: string[];
}

interface ResearchQualityInput {
  status: "complete" | "partial";
  records: Array<Record<string, unknown>>;
  issues?: Array<{ code: string; message: string }>;
}

const PROVIDER_CITATIONS: Array<{
  pattern: RegExp;
  citation: ResearchDataCitation;
}> = [
  {
    pattern: /binance/i,
    citation: {
      label: "Binance",
      url: "https://developers.binance.com/docs/derivatives/usds-margined-futures/market-data/rest-api",
    },
  },
  {
    pattern: /coinalyze/i,
    citation: { label: "Coinalyze", url: "https://api.coinalyze.net/v1/doc/" },
  },
  {
    pattern: /deribit/i,
    citation: { label: "Deribit", url: "https://docs.deribit.com/" },
  },
  {
    pattern: /etherscan/i,
    citation: { label: "Etherscan", url: "https://docs.etherscan.io/" },
  },
  {
    pattern: /mempool/i,
    citation: { label: "mempool.space", url: "https://mempool.space/docs/api" },
  },
  {
    pattern: /dune/i,
    citation: { label: "Dune", url: "https://docs.dune.com/api-reference/overview/introduction" },
  },
  {
    pattern: /alternative[_ -]?me/i,
    citation: {
      label: "Alternative.me",
      url: "https://alternative.me/crypto/fear-and-greed-index/",
    },
  },
  {
    pattern: /coingecko/i,
    citation: { label: "CoinGecko", url: "https://docs.coingecko.com/" },
  },
  {
    pattern: /dexscreener/i,
    citation: { label: "DEX Screener", url: "https://docs.dexscreener.com/api/reference" },
  },
];

export function assessResearchDataQuality(input: ResearchQualityInput): ResearchDataQuality {
  const issueCodes = [...new Set((input.issues ?? []).map((issue) => issue.code))];
  let score = input.records.length === 0 ? 0 : 100;
  if (input.status === "partial") score = Math.max(0, score - 25);

  const grade: ResearchDataQualityGrade =
    score === 0 ? "failed" : score < 100 ? "degraded" : "good";

  return {
    grade,
    score,
    recordCount: input.records.length,
    citations: citationsForRecords(input.records),
    issueCodes,
  };
}

export function formatResearchDataQuality(quality: ResearchDataQuality): string {
  const lines = [
    `quality: ${quality.grade} (${quality.score}/100)`,
    `records: ${quality.recordCount}`,
  ];
  if (quality.citations.length > 0) {
    lines.push(
      "sources:",
      ...quality.citations.map((citation) => `- [${citation.label}](${citation.url})`),
    );
  }
  return lines.join("\n");
}

function citationsForRecords(records: Array<Record<string, unknown>>): ResearchDataCitation[] {
  const citations = new Map<string, ResearchDataCitation>();
  for (const record of records) {
    const identity = `${String(record.provider ?? "")} ${String(record.venue ?? "")}`;
    for (const entry of PROVIDER_CITATIONS) {
      if (entry.pattern.test(identity)) citations.set(entry.citation.url, entry.citation);
    }
  }
  return [...citations.values()];
}
