import { z } from "zod";

import { ConceptGeneral, ConceptNotes } from "@model/concepts/concept";

import { htmlIsEmpty, htmlLength } from "@utils/html-utils";
import {
  formatValidation,
  mandatoryAndNotEmptySelectField,
  mandatoryAndNotEmptyTextField,
} from "@utils/validation";

import { conceptsI18n } from "../../../i18n";

const t1 = conceptsI18n.getFixedT("fr");
const t = (key: string, options?: Record<string, unknown>): string =>
  conceptsI18n.t(key, options as never) as unknown as string;

const ZodConcept = (maxLengthScopeNote: number, scopeNoteLg1CanBeEmpty: boolean) =>
  z.object({
    prefLabelLg1: mandatoryAndNotEmptyTextField(t1("common.labelTitle")),
    creator: mandatoryAndNotEmptySelectField(t("common.creatorTitle")),
    disseminationStatus: mandatoryAndNotEmptySelectField(t("common.disseminationStatusTitle")),
    scopeNoteLg1: z
      .string()
      .refine((value) => htmlLength(value) <= maxLengthScopeNote, {
        error: t("concept.notes.tooLongScopeNote", { max: maxLengthScopeNote }),
      })
      .refine((value) => scopeNoteLg1CanBeEmpty || !htmlIsEmpty(value), {
        error: t("concept.notes.emptyScopeNoteLg1"),
      }),
    scopeNoteLg2: z.string().refine((value) => htmlLength(value) <= maxLengthScopeNote, {
      error: t("concept.notes.tooLongScopeNote", { max: maxLengthScopeNote }),
    }),
    definitionLg1: z.string().refine((value) => !htmlIsEmpty(value), {
      error: t("concept.notes.emptyDefinitionLg1"),
    }),
  });

export const validate = (
  general: ConceptGeneral,
  notes: ConceptNotes,
  maxLengthScopeNote: number,
) =>
  formatValidation(
    ZodConcept(maxLengthScopeNote, !general?.disseminationStatus?.includes("Public")),
  )({
    ...general,
    ...notes,
  });
