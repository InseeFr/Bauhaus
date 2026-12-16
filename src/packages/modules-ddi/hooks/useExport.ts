import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import type { RefObject } from "react";
import { useTranslation } from "react-i18next";

import type { Toast } from "@components/ui/toast";

import { DDIApi } from "@sdk/ddi-api";

import { formatApiErrors } from "@utils/api-errors";

import { appI18n } from "../../i18n";
import { TOAST_DURATION } from "../physical-instances/constants";
import { enrichDataWithCodeLists } from "../physical-instances/pages/view/enrichDataWithCodeLists";
import type { PhysicalInstanceResponse } from "../physical-instances/types/api";
import { errorToastTiming } from "../utils/error-toast";

export const useExport = (
  data: PhysicalInstanceResponse,
  title: string,
  toast: RefObject<Toast | null>,
) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const exportInProgress = useRef(false);
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async (format: "DDI3" | "DDI4") => {
    if (exportInProgress.current) {
      return;
    }
    exportInProgress.current = true;
    setIsExporting(true);
    try {
      let exportedData: string;
      let fileName: string;
      const sanitizedTitle = title.replace(/[^a-z0-9]/gi, "_").toLowerCase();

      // Le GET PI ne contient plus les listes de codes : on les réinjecte pour
      // que l'export (DDI3 comme DDI4) soit autoportant.
      const enrichedData = await enrichDataWithCodeLists(queryClient, data);

      if (format === "DDI3") {
        const result = await DDIApi.convertToDDI3(enrichedData);
        exportedData = result;
        fileName = `${sanitizedTitle}-ddi3.xml`;
      } else {
        exportedData = JSON.stringify(enrichedData, null, 2);
        fileName = `${sanitizedTitle}-ddi4.json`;
      }

      const blob = new Blob([exportedData], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.current?.show({
        severity: "success",
        summary: t("physicalInstance.view.exportSuccess"),
        detail: t("physicalInstance.view.exportSuccessDetail", { format }),
        life: TOAST_DURATION,
      });
    } catch (err) {
      toast.current?.show({
        severity: "error",
        summary: t("physicalInstance.view.exportError"),
        detail: formatApiErrors(err, appI18n, t("physicalInstance.view.exportErrorDetail")).join(
          "\n",
        ),
        ...errorToastTiming(),
      });
    } finally {
      exportInProgress.current = false;
      setIsExporting(false);
    }
  };

  return { handleExport, isExporting };
};
