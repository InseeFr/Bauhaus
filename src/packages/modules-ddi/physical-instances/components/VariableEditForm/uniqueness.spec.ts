import { describe, expect, it } from "vitest";

import { duplicateGroups, duplicateKeys, normalizeForUniqueness } from "./uniqueness";

describe("normalizeForUniqueness", () => {
  it("should ignore leading and trailing spaces but keep the case", () => {
    expect(normalizeForUniqueness(" AGE ")).toBe("AGE");
    expect(normalizeForUniqueness("age")).not.toBe(normalizeForUniqueness("AGE"));
  });
});

describe("duplicateKeys", () => {
  it("should return the ids of every item sharing a value with another one", () => {
    const items = [
      { id: "a", value: "1" },
      { id: "b", value: " 1" },
      { id: "c", value: "2" },
    ];

    expect(duplicateKeys(items)).toEqual(new Set(["a", "b"]));
  });

  it("should ignore blank values", () => {
    const items = [
      { id: "a", value: "" },
      { id: "b", value: "  " },
    ];

    expect(duplicateKeys(items)).toEqual(new Set());
  });

  it("should not flag values that only differ by case", () => {
    const items = [
      { id: "a", value: "Oui" },
      { id: "b", value: "oui" },
    ];

    expect(duplicateKeys(items)).toEqual(new Set());
  });
});

describe("duplicateGroups", () => {
  it("should group the ids sharing each duplicated value, in order of appearance", () => {
    const items = [
      { id: "a", value: "1" },
      { id: "b", value: "2" },
      { id: "c", value: " 1" },
      { id: "d", value: "2" },
      { id: "e", value: "3" },
    ];

    expect(duplicateGroups(items)).toEqual([
      { value: "1", ids: ["a", "c"] },
      { value: "2", ids: ["b", "d"] },
    ]);
  });
});
