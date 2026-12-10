import { describe, expect, it } from "vitest";
import { contrastRatio, relativeLuminance } from "./contrast.ts";

describe("contrast", () => {
  it("matches the WCAG extremes", () => {
    expect(relativeLuminance("#000000")).toBe(0);
    expect(relativeLuminance("#FFFFFF")).toBe(1);
    expect(contrastRatio("#000000", "#FFFFFF")).toBe(21);
    expect(contrastRatio("#3E4C6B", "#3E4C6B")).toBe(1);
  });

  it("is symmetric and matches known values", () => {
    expect(contrastRatio("#FFFFFF", "#767676")).toBeCloseTo(4.54, 2);
    expect(contrastRatio("#767676", "#FFFFFF")).toBeCloseTo(4.54, 2);
    expect(contrastRatio("#777777", "#FFFFFF")).toBeLessThan(4.5);
  });

  it("passes the spec's neutral text pairs (spec §7)", () => {
    expect(contrastRatio("#1D1C1A", "#FAF8F4")).toBeGreaterThan(4.5);
    expect(contrastRatio("#1D2433", "#F5F7FB")).toBeGreaterThan(4.5);
    expect(contrastRatio("#3E4C6B", "#FFFFFF")).toBeGreaterThan(4.5);
  });

  it("rejects malformed colors", () => {
    expect(() => relativeLuminance("#FFF")).toThrow(RangeError);
  });
});
