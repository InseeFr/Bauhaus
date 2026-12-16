import { useTranslation } from "react-i18next";

import { Button } from "@components/ui/button";
import type { MenuItem } from "@components/ui/menu-item";
import { SplitButton } from "@components/ui/split-button";

import { getLang } from "@utils/dictionary";
import { formatFileSize } from "@utils/file-size";
import { isLocalhost } from "@utils/is-localhost";

const DDI3_TO_DDI4_SIZE_RATIO = 1.05;

interface GlobalActionToolbarProps {
  onExport: (format: "DDI3" | "DDI4") => void;
  /** Outil de mise au point : le bouton n'est rendu qu'en local. */
  onValidateDdi4?: () => void;
  onExportMenuShow?: () => void;
  exportSize?: number;
  isExporting?: boolean;
}

export const GlobalActionToolbar = ({
  onExport,
  onValidateDdi4,
  onExportMenuShow,
  exportSize,
  isExporting = false,
}: Readonly<GlobalActionToolbarProps>) => {
  const { t } = useTranslation();
  const withSize = (label: string, ratio: number) => {
    if (exportSize === undefined) {
      return label;
    }
    const size = formatFileSize(exportSize * ratio, getLang()).short;
    return ratio === 1
      ? `${label} (${size})`
      : `${label} (${t("physicalInstance.view.exportSizeApproximate")} ${size})`;
  };

  const exportMenuItems: MenuItem[] = [
    {
      label: withSize("DDI 3.3", DDI3_TO_DDI4_SIZE_RATIO),
      icon: "pi pi-file",
      command: () => onExport("DDI3"),
    },
    {
      label: withSize("DDI 4.0/JSON", 1),
      icon: "pi pi-file",
      command: () => onExport("DDI4"),
    },
  ];

  return (
    <div className="flex gap-2 flex-wrap mb-4">
      <SplitButton
        icon="pi pi-download"
        label={t("physicalInstance.view.export")}
        model={exportMenuItems}
        severity="secondary"
        disabled={isExporting}
        loading={isExporting}
        buttonProps={{
          style: { background: "transparent" },
        }}
        menuButtonProps={{
          style: { background: "transparent" },
        }}
        aria-label={t("physicalInstance.view.export")}
        onClick={() => onExport("DDI3")}
        onShow={onExportMenuShow}
      />
      {onValidateDdi4 && isLocalhost() && (
        <Button
          icon="pi pi-check-circle"
          label={t("physicalInstance.view.validateDdi4")}
          severity="secondary"
          outlined
          style={{ background: "transparent" }}
          aria-label={t("physicalInstance.view.validateDdi4")}
          onClick={onValidateDdi4}
        />
      )}
    </div>
  );
};
