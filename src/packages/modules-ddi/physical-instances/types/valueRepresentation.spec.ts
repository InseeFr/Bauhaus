import { describe, expect, it } from "vitest";

import { representationsOf, toValueRepresentation } from "./valueRepresentation";

const codeListReference = {
  $type: "CodeList",
  URN: "urn:ddi:fr.insee:cl-1:1",
  Agency: "fr.insee",
  ID: "cl-1",
  Version: "1",
} as const;

describe("toValueRepresentation", () => {
  it("adds the type discriminator of the representation kind", () => {
    expect(
      toValueRepresentation({ numeric: { NumericTypeCode: { StringValue: "Integer" } } }),
    ).toEqual({
      $type: "NumericRepresentationBaseType",
      NumericTypeCode: { StringValue: "Integer" },
    });
  });

  it("returns undefined without any representation", () => {
    expect(toValueRepresentation({})).toBeUndefined();
  });
});

describe("representationsOf", () => {
  it("exposes the representation under its kind, without the type discriminator", () => {
    expect(
      representationsOf({
        ValueRepresentation: {
          $type: "CodeRepresentationBaseType",
          CodeListReference: codeListReference,
        },
      }),
    ).toEqual({ code: { CodeListReference: codeListReference } });
  });

  it("returns no representation for a variable without value representation", () => {
    expect(representationsOf(undefined)).toEqual({});
    expect(representationsOf({ VariableRole: "Identifier" })).toEqual({});
  });
});
