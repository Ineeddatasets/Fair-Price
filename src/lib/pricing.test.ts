import { describe, expect, it } from "vitest";
import { checkQuote, computeRange, roundFriendly, shouldHold } from "./pricing";

const p = (...pesos: number[]) => pesos.map((x) => x * 100);

describe("computeRange", () => {
  it("hides the range below the minimum report count", () => {
    const r = computeRange(p(100, 120, 130, 140));
    expect(r.enough).toBe(false);
    expect(r.count).toBe(4);
  });

  it("drops outliers outside the 1.5 x IQR fence", () => {
    const r = computeRange(p(800, 850, 900, 900, 950, 1000, 1000, 1050, 9000, 50));
    expect(r.excluded).toBe(2);
    expect(r.max).toBe(105000);
    expect(r.min).toBe(80000);
    expect(r.median).toBe(92500);
  });
});

describe("checkQuote", () => {
  const range = computeRange(p(800, 850, 900, 900, 950, 1000, 1000, 1050));

  it("flags quotes below p25 as low", () => {
    expect(checkQuote(70000, range).verdict).toBe("low");
  });

  it("treats p25..p75 as normal and counters at the median when above it", () => {
    const res = checkQuote(range.p75, range);
    expect(res.verdict).toBe("normal");
    expect(res.counter).toBeLessThanOrEqual(range.p75);
  });

  it("flags quotes above p75 as high and counters below the median", () => {
    const res = checkQuote(150000, range);
    expect(res.verdict).toBe("high");
    expect(res.counter).toBeLessThanOrEqual(range.median);
    expect(res.counter % 1000).toBe(0);
  });
});

describe("roundFriendly", () => {
  it("uses steps that match the size of the amount", () => {
    expect(roundFriendly(2300)).toBe(2500); // P23 -> P25
    expect(roundFriendly(43400)).toBe(43000); // P434 -> P430
    expect(roundFriendly(123400)).toBe(125000); // P1,234 -> P1,250
    expect(roundFriendly(1234000)).toBe(1230000); // P12,340 -> P12,300
  });
});

describe("shouldHold", () => {
  const live = p(800, 850, 900, 900, 950, 1000, 1000, 1050, 980, 920);
  it("holds absurd submissions", () => {
    expect(shouldHold(10000000, live)).toBe(true);
    expect(shouldHold(100, live)).toBe(true);
  });
  it("accepts plausible submissions", () => {
    expect(shouldHold(110000, live)).toBe(false);
  });
  it("does not hold while data is thin", () => {
    expect(shouldHold(10000000, live.slice(0, 4))).toBe(false);
  });
});
