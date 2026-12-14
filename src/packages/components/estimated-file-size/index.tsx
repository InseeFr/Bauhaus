import { useTranslation } from "react-i18next";

import { formatFileSize } from "@utils/file-size";

import { componentsI18n } from "../i18n";

export const EstimatedFileSize = ({ bytes, lang }: Readonly<{ bytes: number; lang: string }>) => {
  const { t } = useTranslation("translation", { i18n: componentsI18n, lng: lang });
  const { short, long } = formatFileSize(bytes, lang);
  return (
    <>
      <span aria-hidden="true">~ {short}</span>
      <span className="sr-only">{t("estimatedFileSize.long", { size: long })}</span>
    </>
  );
};
