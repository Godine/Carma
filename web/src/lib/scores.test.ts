import { describe, expect, it } from "vitest";
import { bestIndexes, carmaScore, formatOriginal, ranks, toHundred } from "./scores";
import type { Outlet, Review } from "./types";

const outlets = new Map<string, Outlet>([
  ["a", { id: "a", name: "A", country: "", scaleMax: 10, scaleLabel: "" }],
  ["b", { id: "b", name: "B", country: "", scaleMax: 5, scaleLabel: "" }],
  ["d", { id: "d", name: "D", country: "", scaleMax: 20, scaleLabel: "" }],
]);
const review = (outletId: string, score: number): Review => ({
  outletId, modelSlug: "x", score, url: null, publishedOn: null,
});

describe("toHundred", () => {
  it("converts each scale", () => {
    expect(toHundred(8, 10)).toBe(80);
    expect(toHundred(4.5, 5)).toBe(90);
    expect(toHundred(15.5, 20)).toBe(78); // 77.5 rounds up
    expect(toHundred(82, 100)).toBe(82);
  });
  it("rejects scores outside the scale and bad scales", () => {
    expect(() => toHundred(6, 5)).toThrow();
    expect(() => toHundred(-1, 10)).toThrow();
    expect(() => toHundred(3, 0)).toThrow();
  });
});

describe("formatOriginal", () => {
  it("uses a French decimal comma", () => {
    expect(formatOriginal(4.5, 5)).toBe("4,5/5");
    expect(formatOriginal(16, 20)).toBe("16/20");
  });
});

describe("carmaScore", () => {
  it("averages the converted scores", () => {
    expect(carmaScore([review("a", 8), review("b", 4), review("d", 16)], outlets)).toBe(80);
  });
  it("returns null with no reviews instead of zero", () => {
    expect(carmaScore([], outlets)).toBeNull();
  });
  it("ignores reviews from unknown outlets", () => {
    expect(carmaScore([review("a", 7), review("zzz", 1)], outlets)).toBe(70);
  });
});

describe("bestIndexes", () => {
  it("marks every tied best", () => {
    expect([...bestIndexes([70, 80, 80, 70])]).toEqual([1, 2]);
  });
  it("never picks a null", () => {
    expect([...bestIndexes([null, 60, null])]).toEqual([1]);
    expect(bestIndexes([null, null]).size).toBe(0);
  });
  it("can refuse a best when all values are equal", () => {
    expect(bestIndexes([90, 90], { noBestIfAllEqual: true }).size).toBe(0);
  });
});

describe("ranks", () => {
  it("ranks highest first and shares ranks on ties", () => {
    expect(ranks([73, 82, 80, 80, null])).toEqual([4, 1, 2, 2, null]);
  });
});
