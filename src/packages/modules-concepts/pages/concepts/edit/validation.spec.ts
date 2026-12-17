import { ConceptGeneral } from "@model/concepts/concept";

import { mandatoryPropertyError } from "@utils/validation.testing";

import { validate } from "./validation";

// `validate` ne lit que disseminationStatus, le reste est transmis tel quel au schéma.
const baseGeneral = {
  prefLabelLg1: "prefLabelLg1",
  creator: "creator",
  disseminationStatus: "Privé",
} as ConceptGeneral;

const baseNotes = {
  scopeNoteLg1: "scopeNote1",
  scopeNoteLg2: "scopeNote2",
  definitionLg1: "definitionLg1",
};

const MAX_LENGTH_SCOPE_NOTE = 350;

const NO_FIELD_ERROR = {
  prefLabelLg1: "",
  creator: "",
  disseminationStatus: "",
  scopeNoteLg1: "",
  scopeNoteLg2: "",
  definitionLg1: "",
};

const creatorRequired = mandatoryPropertyError("Owner");
const scopeNoteTooLong = "Short definition is limited to 350 characters";
const scopeNoteRequiredWhenPublic =
  "As dissemination status is public, short definition has to be completed";

const cases: {
  name: string;
  general: ConceptGeneral;
  notes: Parameters<typeof validate>[1];
  expected: ReturnType<typeof validate>;
}[] = [
  {
    name: "should return an error for creator",
    general: { ...baseGeneral, creator: "" } as ConceptGeneral,
    notes: baseNotes,
    expected: {
      errorMessage: [creatorRequired],
      fields: { ...NO_FIELD_ERROR, creator: creatorRequired },
    },
  },
  {
    name: "should return an error if scopeNoteLg1 and scopeNoteLg2 are too long",
    general: baseGeneral,
    notes: { ...baseNotes, scopeNoteLg1: "x".repeat(351), scopeNoteLg2: "y".repeat(351) },
    expected: {
      errorMessage: [scopeNoteTooLong, scopeNoteTooLong],
      fields: {
        ...NO_FIELD_ERROR,
        scopeNoteLg1: scopeNoteTooLong,
        scopeNoteLg2: scopeNoteTooLong,
      },
    },
  },
  {
    name: "should return an error if disseminationStatus is Public and scopeNoteLg1 is empty",
    general: { ...baseGeneral, disseminationStatus: "Public" } as ConceptGeneral,
    notes: { ...baseNotes, scopeNoteLg1: "" },
    expected: {
      errorMessage: [scopeNoteRequiredWhenPublic],
      fields: { ...NO_FIELD_ERROR, scopeNoteLg1: scopeNoteRequiredWhenPublic },
    },
  },
  {
    name: "should return no error",
    general: baseGeneral,
    notes: baseNotes,
    expected: {
      errorMessage: [],
      fields: NO_FIELD_ERROR,
    },
  },
];

describe("validation", function () {
  cases.forEach(({ name, general, notes, expected }) => {
    it(name, function () {
      expect(validate(general, notes, MAX_LENGTH_SCOPE_NOTE)).toEqual(expected);
    });
  });
});
