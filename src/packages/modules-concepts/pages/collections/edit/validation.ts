import { z } from "zod";

import { CollectionGeneral } from "@model/concepts/collection";

import {
  formatValidation,
  mandatoryAndNotEmptySelectField,
  mandatoryAndNotEmptyTextField,
} from "@utils/validation";

import { conceptsI18n } from "../../../i18n";

const t1 = conceptsI18n.getFixedT("fr");
const t = (key: string) => conceptsI18n.t(key) as string;

export const COLLECTION_ID_PATTERN = /^[A-Za-z0-9-]+$/;

const ZodCollection = z.object({
  id: mandatoryAndNotEmptyTextField(t("common.identifiantTitle")).refine(
    (value) => value.length === 0 || COLLECTION_ID_PATTERN.test(value),
    { error: t("common.invalidId") },
  ),
  prefLabelLg1: mandatoryAndNotEmptyTextField(t1("common.labelTitle")),
  creator: mandatoryAndNotEmptySelectField(t("common.creatorTitle")),
});

export const validate = (general: CollectionGeneral) => formatValidation(ZodCollection)(general);
