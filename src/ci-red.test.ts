// Throwaway: proves CI turns red on a failing test (C1). Never merged.
import { expect, it } from "vitest";

it("fails on purpose", () => {
  expect(1).toBe(2);
});
