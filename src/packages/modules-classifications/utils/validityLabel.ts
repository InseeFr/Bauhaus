import { stringToDate } from "@utils/date-utils";

import { classificationsI18n } from "../i18n";

export const validityLabel = (validFrom?: string, validUntil?: string, lng?: string) => {
  const from = stringToDate(validFrom, lng);
  const until = stringToDate(validUntil, lng);
  if (from && until) {
    return classificationsI18n.t("item.validityBetween", {
      validFrom: from,
      validUntil: until,
      lng,
    });
  }
  if (from) return classificationsI18n.t("item.validityFrom", { validFrom: from, lng });
  if (until) return classificationsI18n.t("item.validityUntil", { validUntil: until, lng });
  return "";
};
