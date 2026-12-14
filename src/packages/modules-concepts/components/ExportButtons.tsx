import { useTranslation } from "react-i18next";

import { EstimatedFileSize } from "@components/estimated-file-size";

import { CollectionExportFormat } from "@model/concepts/collection";
import { ExportSizes } from "@model/concepts/export-sizes";

import { getLang } from "@utils/dictionary";

import { ExportButtonWithDropdown } from "./ExportButtonWithDropdown";

interface ExportButtonsTypes {
  disabled?: boolean;
  sizes?: ExportSizes;
  exportHandler: (
    type: CollectionExportFormat,
    withConcepts: boolean,
    lang?: "lg1" | "lg2",
  ) => void;
}

export const ExportButtons = ({ exportHandler, disabled, sizes }: Readonly<ExportButtonsTypes>) => {
  const { t } = useTranslation();
  const size = (bytes: number | undefined) =>
    bytes === undefined ? null : (
      <>
        {" "}
        <EstimatedFileSize bytes={bytes} lang={getLang()} />
      </>
    );

  return (
    <ExportButtonWithDropdown
      disabled={disabled}
      actions={[
        <button key="ods-export" type="button" onClick={() => exportHandler("ods", false)}>
          {t("common.btnOdsExporter")}
          {size(sizes?.ods)}
        </button>,
        <button key="odt-export-lg1" type="button" onClick={() => exportHandler("odt", false)}>
          {t("common.btnOdtLg1Exporter")}
          {size(sizes?.odtLg1)}
        </button>,
        <button
          key="odt-export-lg2"
          type="button"
          onClick={() => exportHandler("odt", false, "lg2")}
        >
          {t("common.btnOdtLg2Exporter")}
          {size(sizes?.odtLg2)}
        </button>,
        <button key="collection-export" type="button" onClick={() => exportHandler("odt", true)}>
          {t("common.btnCollectionConceptExporter")}
          {size(sizes?.odtWithConcepts)}
        </button>,
      ]}
    ></ExportButtonWithDropdown>
  );
};
