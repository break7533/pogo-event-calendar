/**
 * Source link check (spec §10): 404 and 410 are broken (the job fails); anything else that is
 * not a success (403, 429, 5xx, timeouts, network errors) is a warning, because many sites block
 * automated requests.
 */

export type LinkOutcome = "ok" | "broken" | "warning";
export type LinkResult = { url: string; outcome: LinkOutcome; status: number | null; detail: string };

type Fetch = (url: string, init: RequestInit) => Promise<{ status: number }>;

export type LinkCheckOptions = { fetch?: Fetch; timeoutMs?: number; concurrency?: number };

// Generic client name; no personal or project contact details.
const USER_AGENT = "Mozilla/5.0 (compatible; link-check)";

export function classifyStatus(status: number): LinkOutcome {
  if (status >= 200 && status < 400) return "ok";
  if (status === 404 || status === 410) return "broken";
  return "warning";
}

async function request(fetchImpl: Fetch, url: string, method: "HEAD" | "GET", timeoutMs: number): Promise<number> {
  const response = await fetchImpl(url, {
    method,
    redirect: "follow",
    headers: { "user-agent": USER_AGENT, accept: "text/html,*/*" },
    signal: AbortSignal.timeout(timeoutMs),
  });
  return response.status;
}

async function checkOne(fetchImpl: Fetch, url: string, timeoutMs: number): Promise<LinkResult> {
  let status: number | null = null;
  try {
    status = await request(fetchImpl, url, "HEAD", timeoutMs);
  } catch {
    // Some servers reject or drop HEAD requests; GET below decides.
  }
  if (status === null || classifyStatus(status) !== "ok") {
    try {
      status = await request(fetchImpl, url, "GET", timeoutMs);
    } catch (error) {
      const name = (error as Error).name;
      const detail = name === "TimeoutError" || name === "AbortError" ? `no answer within ${timeoutMs / 1000} s` : (error as Error).message;
      return { url, outcome: "warning", status: null, detail };
    }
  }
  const outcome = classifyStatus(status);
  return { url, outcome, status, detail: outcome === "ok" ? `HTTP ${status}` : `HTTP ${status}${outcome === "broken" ? " (page not found)" : ""}` };
}

/** Checks each distinct URL once, a few at a time. Results keep the input order. */
export async function checkLinks(urls: readonly string[], options: LinkCheckOptions = {}): Promise<LinkResult[]> {
  const fetchImpl: Fetch = options.fetch ?? ((url, init) => fetch(url, init));
  const timeoutMs = options.timeoutMs ?? 15_000;
  const unique = [...new Set(urls)];
  const results = new Map<string, LinkResult>();
  let next = 0;
  const worker = async () => {
    while (next < unique.length) {
      const url = unique[next++] as string;
      results.set(url, await checkOne(fetchImpl, url, timeoutMs));
    }
  };
  await Promise.all(Array.from({ length: Math.min(options.concurrency ?? 4, unique.length) }, worker));
  return unique.map((url) => results.get(url) as LinkResult);
}
