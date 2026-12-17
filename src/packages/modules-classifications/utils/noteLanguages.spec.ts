import { describe, expect, it } from "vitest";

import { hasLanguage } from "./noteLanguages";

describe("hasLanguage", () => {
  it("reconnaît une langue dont la note existe", () => {
    expect(hasLanguage({ definitionLg2Uri: "http://note/v1" }, "definition", "Lg2")).toBe(true);
  });

  it("reconnaît la langue manquante d'une note dont l'IRI porte sa langue", () => {
    expect(
      hasLanguage(
        { definitionLg1Uri: "http://bauhaus/codes/naf/01/noteGenerale/v3/fr" },
        "definition",
        "Lg2",
      ),
    ).toBe(true);
  });

  it("écarte la langue manquante d'une note publiée sans langue dans son IRI", () => {
    expect(
      hasLanguage(
        { definitionLg1Uri: "http://bauhaus/codes/pcs2020/1/1/noteGenerale/v1" },
        "definition",
        "Lg2",
      ),
    ).toBe(false);
  });

  it("écarte une note absente dans les deux langues", () => {
    expect(hasLanguage({}, "definition", "Lg1")).toBe(false);
  });
});
