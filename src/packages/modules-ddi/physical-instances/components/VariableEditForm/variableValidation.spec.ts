import { describe, expect, it } from "vitest";

import type { Category, CodeList, ManagedMissingValuesRepresentation } from "../../types/api";
import { getVariableValidationErrors } from "./variableValidation";

const sentinelMmvr = (label: string) =>
  ({
    $type: "ManagedMissingValuesRepresentation",
    ID: "mmvr-1",
    Agency: "fr.insee",
    Version: "1",
    Label: [{ "@language": "fr-FR", "@value": label }],
  }) as ManagedMissingValuesRepresentation;

describe("getVariableValidationErrors", () => {
  it("should accept a variable with a name and a label", () => {
    expect(getVariableValidationErrors({ name: "AGE", label: "Âge" })).toEqual([]);
  });

  it("should require a name and a label, blank values included", () => {
    expect(getVariableValidationErrors({ name: " ", label: "" })).toEqual([
      "nameRequired",
      "labelRequired",
    ]);
  });

  it("should require a label on the sentinel values being edited (#1566)", () => {
    expect(
      getVariableValidationErrors({ name: "AGE", label: "Âge", sentinelMmvr: sentinelMmvr(" ") }),
    ).toEqual(["sentinelLabelRequired"]);
  });

  it("should accept labelled sentinel values", () => {
    expect(
      getVariableValidationErrors({
        name: "AGE",
        label: "Âge",
        sentinelMmvr: sentinelMmvr("Sentinelles"),
      }),
    ).toEqual([]);
  });

  describe("liste de codes", () => {
    const code = (id: string, value: string, categoryId: string, children?: CodeList["Code"]) => ({
      $type: "CodeType" as const,
      URN: `urn:ddi:fr.insee:${id}:1`,
      ID: id,
      Agency: "fr.insee",
      Version: "1",
      Value: { StringValue: value },
      CategoryReference: {
        $type: "Category" as const,
        URN: `urn:ddi:fr.insee:${categoryId}:1`,
        ID: categoryId,
        Agency: "fr.insee",
        Version: "1",
      },
      ...(children && { Code: children }),
    });
    const codeList = (codes: CodeList["Code"]) =>
      ({
        $type: "CodeList",
        ID: "cl-1",
        Agency: "fr.insee",
        Version: "1",
        Code: codes,
      }) as CodeList;
    const category = (id: string, label: string) =>
      ({
        $type: "Category",
        ID: id,
        Agency: "fr.insee",
        Version: "1",
        Label: [{ "@language": "fr-FR", "@value": label }],
      }) as Category;

    it("should reject a code value used twice, nested codes included", () => {
      expect(
        getVariableValidationErrors({
          name: "AGE",
          label: "Âge",
          codeList: codeList([code("c1", "1", "cat-1", [code("c2", " 1 ", "cat-2")])]),
          categories: [category("cat-1", "Oui"), category("cat-2", "Non")],
        }),
      ).toEqual(["codeValueDuplicate"]);
    });

    it("should reject a category label used twice in the list", () => {
      expect(
        getVariableValidationErrors({
          name: "AGE",
          label: "Âge",
          codeList: codeList([code("c1", "1", "cat-1"), code("c2", "2", "cat-2")]),
          categories: [category("cat-1", "Oui"), category("cat-2", "Oui")],
        }),
      ).toEqual(["categoryLabelDuplicate"]);
    });

    it("should ignore empty codes, which are dropped on save", () => {
      expect(
        getVariableValidationErrors({
          name: "AGE",
          label: "Âge",
          codeList: codeList([code("c1", "", "cat-1"), code("c2", "", "cat-2")]),
          categories: [category("cat-1", ""), category("cat-2", "")],
        }),
      ).toEqual([]);
    });
  });
});
