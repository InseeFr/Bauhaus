import { z } from "zod";

import { Document } from "@model/operations/document";

import {
  formatValidation,
  mandatoryAndNotEmptySelectField,
  mandatoryAndNotEmptyTextField,
} from "@utils/validation";

import { LINK } from "../../../../constants/documentType";
import { appI18n } from "../../../../i18n";
import { operationsI18n } from "../../../i18n";

const Base = z.object({
  labelLg1: mandatoryAndNotEmptyTextField(operationsI18n.t("common.title", { lng: "fr" })),
  labelLg2: mandatoryAndNotEmptyTextField(operationsI18n.t("common.title", { lng: "en" })),
  lang: mandatoryAndNotEmptySelectField(operationsI18n.t("app.langTitle")),
});

const ZodLink = Base.extend({
  url: z
    .url({
      protocol: /^https?$/,
      error: (issue) =>
        issue.input === undefined
          ? appI18n.t("errors.mandatoryProperty", {
              propertyName: operationsI18n.t("documents.titleLink"),
            })
          : operationsI18n.t("validation.badUrl"),
    })
    .trim()
    .min(1, {
      error: appI18n.t("errors.mandatoryProperty", {
        propertyName: operationsI18n.t("documents.titleLink"),
      }),
    }),
});

const File = z.object({
  name: z.string().regex(/^(.+\/)?[a-zA-Z0-9-_.]+$/, {
    error: operationsI18n.t("validation.wrongFileName"),
  }),
});

const ZodDocument = Base.extend({
  updatedDate: z
    .string({
      error: (issue) =>
        issue.input === undefined ? operationsI18n.t("validation.requiredUpdatedDate") : undefined,
    })
    .min(1, { error: operationsI18n.t("validation.requiredUpdatedDate") })
    .nullable()
    .refine((value) => value !== null, {
      error: operationsI18n.t("validation.requiredUpdatedDate"),
    }),
  files: z.array(File).nonempty({
    error: operationsI18n.t("validation.requiredFile"),
  }),
});

export const validate = (document: Document, type: string) =>
  formatValidation(type === LINK ? ZodLink : ZodDocument)(document);
