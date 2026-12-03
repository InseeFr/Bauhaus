import { describe, expect, it } from "vitest";

import { validityLabel } from "./validityLabel";

describe("validityLabel", () => {
  it("décrit une période bornée des deux côtés", () => {
    expect(validityLabel("2020-01-01T00:00:00", "2024-12-31T00:00:00", "fr")).toBe(
      "Valide du 01/01/2020 au 31/12/2024",
    );
  });

  it("décrit une période ouverte à droite", () => {
    expect(validityLabel("2020-01-01T00:00:00", undefined, "en")).toBe("Valid from 01/01/2020");
  });

  it("décrit une période ouverte à gauche", () => {
    expect(validityLabel(undefined, "2024-12-31T00:00:00", "fr")).toBe(
      "Valide jusqu'au 31/12/2024",
    );
  });

  it("ne dit rien sans date", () => {
    expect(validityLabel(undefined, undefined, "fr")).toBe("");
  });
});
