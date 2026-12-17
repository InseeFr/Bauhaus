import { useState } from "react";

import { ActionToolbar } from "@components/action-toolbar";
import {
  CompareButton,
  DeleteButton,
  ExportButton,
  PublishButton,
  ReturnButton,
  UpdateButton,
} from "@components/buttons/buttons-with-icons";
import { ConfirmationDelete } from "@components/confirmation-delete";
import { EstimatedFileSize } from "@components/estimated-file-size";
import type { ValidationState } from "@components/status";

import { ConceptGeneral } from "@model/concepts/concept";
import { VALIDATED } from "@model/ValidationState";

import { getLang } from "@utils/dictionary";
import { useGoBack } from "@utils/hooks/useGoBack";

import { HasAccess } from "../../../../auth/components/auth";

interface ConceptVisualizationControlsTypes {
  general: Pick<ConceptGeneral, "creator">;
  validationState: ValidationState;
  conceptVersion: number;
  id: string;
  onValidate: () => void;
  onDelete: () => void;
  onExport: () => void;
  exportSize?: number;
}

export const ConceptVisualizationControls = ({
  general,
  validationState,
  conceptVersion,
  id,
  onValidate,
  onDelete,
  onExport,
  exportSize,
}: Readonly<ConceptVisualizationControlsTypes>) => {
  const goBack = useGoBack();

  const [modalOpened, setModalOpened] = useState(false);

  const handleNo = () => setModalOpened(false);

  const handleYes = () => {
    onDelete();
    setModalOpened(false);
  };

  return (
    <>
      {modalOpened && (
        <ConfirmationDelete className="concepts" handleNo={handleNo} handleYes={handleYes} />
      )}
      <ActionToolbar>
        <ReturnButton action={() => goBack(`/concepts`)} />
        <HasAccess
          module="CONCEPT_CONCEPT"
          privilege="READ"
          complementaryCheck={conceptVersion > 1}
        >
          <CompareButton action={`/concepts/${id}/compare`} />
        </HasAccess>
        <ExportButton
          action={onExport}
          size={
            exportSize !== undefined && <EstimatedFileSize bytes={exportSize} lang={getLang()} />
          }
        />
        <HasAccess module="CONCEPT_CONCEPT" privilege="UPDATE" stamps={[general.creator]}>
          <UpdateButton action={`/concepts/${id}/modify`} />
        </HasAccess>
        <HasAccess module="CONCEPT_CONCEPT" privilege="DELETE" stamps={[general.creator]}>
          <DeleteButton action={() => setModalOpened(true)} />
        </HasAccess>
        <HasAccess
          module="CONCEPT_CONCEPT"
          privilege="PUBLISH"
          complementaryCheck={validationState !== VALIDATED}
          stamps={[general.creator]}
        >
          <PublishButton action={onValidate} />
        </HasAccess>
      </ActionToolbar>
    </>
  );
};
