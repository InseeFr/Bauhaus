import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { EstimatedFileSize } from "@components/estimated-file-size";

import type { Sims } from "@model/Sims";

import { OperationsApi } from "@sdk/operations-api";

export interface SimsExportConfig {
  emptyMas: boolean;
  lg1: boolean;
  lg2: boolean;
  document: boolean;
}

interface SimsExportSizeEstimate {
  bytes: number;
  documentsOfUnknownSize: number;
}

export const SimsExportSize = ({
  sims,
  config,
}: Readonly<{ sims: Sims; config: SimsExportConfig }>) => {
  const { t, i18n } = useTranslation();
  const { data } = useQuery<SimsExportSizeEstimate>({
    queryKey: ["simsExportSize", sims.id, config],
    queryFn: () => OperationsApi.getSimsExportSize(sims.id, config, sims),
    retry: false,
  });

  return (
    <p aria-live="polite">
      {data && (
        <>
          {t("sims.exportSize")} <EstimatedFileSize bytes={data.bytes} lang={i18n.language} />
          {data.documentsOfUnknownSize > 0 && (
            <> {t("sims.exportSizeUnknownDocuments", { count: data.documentsOfUnknownSize })}</>
          )}
        </>
      )}
    </p>
  );
};
