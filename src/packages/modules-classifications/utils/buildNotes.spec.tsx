import { buildNotes } from "./buildNotes";

describe("classification-notes-utils", () => {
  it("should return an array", () => {
    const notes = { scopeNoteLg1: "scopeNoteLg1" };
    const result = [
      {
        lg1: undefined,
        lg2: undefined,
        title: "classificationsDefinition",
      },
      {
        lg1: "scopeNoteLg1",
        lg2: undefined,
        title: "classificationsScopeNote",
      },
      {
        lg1: undefined,
        lg2: undefined,
        title: "classificationsCoreContentNote",
      },
      {
        lg1: undefined,
        lg2: undefined,
        title: "classificationsAdditionalContentNote",
      },
      {
        lg1: undefined,
        lg2: undefined,
        title: "classificationsExclusionNote",
      },
      {
        lg1: undefined,
        lg2: undefined,
        title: "classificationsChangeNote",
      },
    ];
    expect(buildNotes(notes)).toEqual(result);
  });

  it("porte les dates de validité de chaque langue de la note", () => {
    const notes = {
      definitionLg1: "définition",
      definitionLg1ValidFrom: "2020-01-01T00:00:00",
      definitionLg1ValidUntil: "2024-12-31T00:00:00",
      definitionLg2ValidFrom: "2021-06-01T00:00:00",
    };

    expect(buildNotes(notes)[0]).toEqual({
      lg1: "définition",
      lg2: undefined,
      title: "classificationsDefinition",
      lg1ValidFrom: "2020-01-01T00:00:00",
      lg1ValidUntil: "2024-12-31T00:00:00",
      lg2ValidFrom: "2021-06-01T00:00:00",
      lg2ValidUntil: undefined,
    });
  });
});
