import { describe, expect, it } from "vitest";
import { checkLinks, classifyStatus } from "./links.ts";

type Call = { url: string; method: string };

function fakeFetch(responses: Record<string, Record<string, number | Error>>) {
  const calls: Call[] = [];
  const fetch = async (url: string, init: RequestInit) => {
    const method = init.method ?? "GET";
    calls.push({ url, method });
    const answer = responses[url]?.[method];
    if (answer instanceof Error) throw answer;
    return { status: answer ?? 200 };
  };
  return { fetch, calls };
}

describe("classifyStatus", () => {
  it("treats 404/410 as broken and other failures as warnings", () => {
    expect(classifyStatus(200)).toBe("ok");
    expect(classifyStatus(301)).toBe("ok");
    expect(classifyStatus(404)).toBe("broken");
    expect(classifyStatus(410)).toBe("broken");
    expect(classifyStatus(403)).toBe("warning");
    expect(classifyStatus(429)).toBe("warning");
    expect(classifyStatus(503)).toBe("warning");
  });
});

describe("checkLinks", () => {
  it("uses HEAD and falls back to GET when HEAD is refused", async () => {
    const { fetch, calls } = fakeFetch({
      "https://a.test/ok": { HEAD: 200 },
      "https://a.test/no-head": { HEAD: 405, GET: 200 },
      "https://a.test/gone": { HEAD: 404, GET: 404 },
      "https://a.test/blocked": { HEAD: 403, GET: 403 },
    });
    const results = await checkLinks(
      ["https://a.test/ok", "https://a.test/no-head", "https://a.test/gone", "https://a.test/blocked"],
      { fetch },
    );
    expect(results.map((result) => [result.url, result.outcome, result.status])).toEqual([
      ["https://a.test/ok", "ok", 200],
      ["https://a.test/no-head", "ok", 200],
      ["https://a.test/gone", "broken", 404],
      ["https://a.test/blocked", "warning", 403],
    ]);
    expect(calls.filter((call) => call.url === "https://a.test/ok")).toEqual([{ url: "https://a.test/ok", method: "HEAD" }]);
  });

  it("reports network errors and timeouts as warnings", async () => {
    const timeout = Object.assign(new Error("timed out"), { name: "TimeoutError" });
    const { fetch } = fakeFetch({
      "https://a.test/down": { HEAD: new Error("getaddrinfo ENOTFOUND"), GET: new Error("getaddrinfo ENOTFOUND") },
      "https://a.test/slow": { HEAD: timeout, GET: timeout },
    });
    const results = await checkLinks(["https://a.test/down", "https://a.test/slow"], { fetch, timeoutMs: 5000 });
    expect(results.map((result) => [result.outcome, result.detail])).toEqual([
      ["warning", "getaddrinfo ENOTFOUND"],
      ["warning", "no answer within 5 s"],
    ]);
  });

  it("checks each URL once and keeps the input order", async () => {
    const { fetch, calls } = fakeFetch({});
    const results = await checkLinks(["https://a.test/1", "https://a.test/2", "https://a.test/1"], { fetch, concurrency: 2 });
    expect(results.map((result) => result.url)).toEqual(["https://a.test/1", "https://a.test/2"]);
    expect(calls).toHaveLength(2);
  });
});
