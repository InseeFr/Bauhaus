import { z } from "zod";

import {
  formatValidation,
  mandatoryAndNotEmptySelectField,
  mandatoryAndNotEmptyTextField,
} from "@utils/validation";

import { operationsI18n } from "../../../i18n";

export const SERIES_GROUP_ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

const t = (key: string, lng?: string) => operationsI18n.t(key, lng ? { lng } : undefined) as string;

const ZodSeriesGroup = z.object({
  id: mandatoryAndNotEmptyTextField(t("seriesGroups.identifier", "fr")).refine(
    (value) => value.length === 0 || SERIES_GROUP_ID_PATTERN.test(value),
    { error: t("seriesGroups.invalidIdentifier") },
  ),
  prefLabelLg1: mandatoryAndNotEmptyTextField(t("seriesGroups.label", "fr")),
  creator: mandatoryAndNotEmptySelectField(t("creators.singularTitle", "fr")),
});

export const validate = formatValidation(ZodSeriesGroup);
