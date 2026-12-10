import { describe, expect, it } from "vitest";
import { parseLocalDateTime, type CivilDateTime } from "./civil.ts";
import { civilToInstant, instantToCivil, isValidTimeZone, zoneAbbreviation, zoneOffsetMs } from "./zone.ts";

const HOUR = 3_600_000;
const civil = (value: string): CivilDateTime => {
  const parsed = parseLocalDateTime(value);
  if (!parsed) throw new Error(`bad test value ${value}`);
  return parsed;
};
const iso = (instant: number) => new Date(instant).toISOString();

describe("isValidTimeZone", () => {
  it("accepts IANA names", () => {
    for (const zone of ["America/Los_Angeles", "Europe/Lisbon", "Asia/Kolkata", "Etc/UTC", "UTC", "Etc/GMT+12"]) {
      expect(isValidTimeZone(zone), zone).toBe(true);
    }
  });

  it("rejects unknown names and raw offsets", () => {
    for (const zone of ["Mars/Olympus_Mons", "+01:00", "-08:00", "", "America/"]) {
      expect(isValidTimeZone(zone), zone).toBe(false);
    }
  });
});

describe("zoneOffsetMs", () => {
  it("follows northern and southern daylight saving", () => {
    expect(zoneOffsetMs("America/Los_Angeles", Date.parse("2026-12-13T12:00Z"))).toBe(-8 * HOUR);
    expect(zoneOffsetMs("America/Los_Angeles", Date.parse("2026-07-13T12:00Z"))).toBe(-7 * HOUR);
    expect(zoneOffsetMs("Australia/Sydney", Date.parse("2026-12-13T12:00Z"))).toBe(11 * HOUR);
    expect(zoneOffsetMs("Australia/Sydney", Date.parse("2026-07-13T12:00Z"))).toBe(10 * HOUR);
  });

  it("handles non-hour offsets", () => {
    expect(zoneOffsetMs("Asia/Kolkata", Date.parse("2026-12-13T12:00Z"))).toBe(5.5 * HOUR);
    expect(zoneOffsetMs("Asia/Kathmandu", Date.parse("2026-12-13T12:00Z"))).toBe(5.75 * HOUR);
    expect(zoneOffsetMs("Pacific/Chatham", Date.parse("2026-12-13T12:00Z"))).toBe(13.75 * HOUR);
  });
});

describe("civilToInstant", () => {
  it("converts an ordinary wall-clock time", () => {
    expect(iso(civilToInstant(civil("2026-12-13T14:00"), "America/Los_Angeles"))).toBe("2026-12-13T22:00:00.000Z");
    expect(iso(civilToInstant(civil("2026-12-13T14:00"), "Asia/Tokyo"))).toBe("2026-12-13T05:00:00.000Z");
    expect(iso(civilToInstant(civil("2026-12-13T14:00"), "Etc/UTC"))).toBe("2026-12-13T14:00:00.000Z");
  });

  it("moves a time in a spring-forward gap forward by the gap", () => {
    // Los Angeles 2026-03-08: 02:00 PST → 03:00 PDT. 02:30 does not exist → 03:30 PDT.
    expect(iso(civilToInstant(civil("2026-03-08T02:30"), "America/Los_Angeles"))).toBe("2026-03-08T10:30:00.000Z");
    // Lisbon 2026-03-29: 01:00 WET → 02:00 WEST. 01:30 → 02:30 WEST.
    expect(iso(civilToInstant(civil("2026-03-29T01:30"), "Europe/Lisbon"))).toBe("2026-03-29T01:30:00.000Z");
    // Sydney 2026-10-04: 02:00 AEST → 03:00 AEDT. 02:30 → 03:30 AEDT.
    expect(iso(civilToInstant(civil("2026-10-04T02:30"), "Australia/Sydney"))).toBe("2026-10-03T16:30:00.000Z");
  });

  it("takes the earlier instant for a time repeated by a fall-back overlap", () => {
    // Los Angeles 2026-11-01: 01:30 happens in PDT, then again in PST.
    expect(iso(civilToInstant(civil("2026-11-01T01:30"), "America/Los_Angeles"))).toBe("2026-11-01T08:30:00.000Z");
    // Lisbon 2026-10-25: 01:30 happens in WEST, then in WET.
    expect(iso(civilToInstant(civil("2026-10-25T01:30"), "Europe/Lisbon"))).toBe("2026-10-25T00:30:00.000Z");
    // Sydney 2026-04-05: 02:30 happens in AEDT, then in AEST.
    expect(iso(civilToInstant(civil("2026-04-05T02:30"), "Australia/Sydney"))).toBe("2026-04-04T15:30:00.000Z");
  });

  it("is exact on both sides of a transition", () => {
    expect(iso(civilToInstant(civil("2026-03-08T01:59"), "America/Los_Angeles"))).toBe("2026-03-08T09:59:00.000Z");
    expect(iso(civilToInstant(civil("2026-03-08T03:00"), "America/Los_Angeles"))).toBe("2026-03-08T10:00:00.000Z");
  });

  it("handles the extreme offsets across the date line", () => {
    expect(iso(civilToInstant(civil("2027-01-01T00:00"), "Pacific/Kiritimati"))).toBe("2026-12-31T10:00:00.000Z");
    expect(iso(civilToInstant(civil("2026-12-31T23:00"), "Etc/GMT+12"))).toBe("2027-01-01T11:00:00.000Z");
  });
});

describe("instantToCivil", () => {
  it("reads the wall clock in a zone, including both sides of an overlap", () => {
    expect(instantToCivil(Date.parse("2026-11-01T08:30Z"), "America/Los_Angeles")).toMatchObject({ hour: 1, minute: 30 });
    expect(instantToCivil(Date.parse("2026-11-01T09:30Z"), "America/Los_Angeles")).toMatchObject({ hour: 1, minute: 30 });
    expect(instantToCivil(Date.parse("2026-12-31T10:30Z"), "Pacific/Kiritimati")).toEqual(civil("2027-01-01T00:30"));
  });

  it("reports midnight as hour 0", () => {
    expect(instantToCivil(Date.parse("2026-12-13T00:00Z"), "Etc/UTC")).toEqual(civil("2026-12-13T00:00"));
  });
});

describe("zoneAbbreviation", () => {
  it("uses Intl's en-US short names, with GMT+0 shortened", () => {
    const december = Date.parse("2026-12-13T12:00Z");
    expect(zoneAbbreviation("America/Los_Angeles", december)).toBe("PST");
    expect(zoneAbbreviation("America/Los_Angeles", Date.parse("2026-07-13T12:00Z"))).toBe("PDT");
    expect(zoneAbbreviation("Europe/London", december)).toBe("GMT");
    expect(zoneAbbreviation("Europe/Lisbon", december)).toBe("GMT");
    expect(zoneAbbreviation("Europe/Berlin", december)).toBe("GMT+1");
    expect(zoneAbbreviation("Asia/Kolkata", december)).toBe("GMT+5:30");
    expect(zoneAbbreviation("Etc/UTC", december)).toBe("UTC");
  });
});
