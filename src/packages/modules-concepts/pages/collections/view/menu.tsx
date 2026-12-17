import { ComponentProps, useCallback } from "react";

import { ActionToolbar } from "@components/action-toolbar";
import {
  AbstractButton,
  PublishButton,
  ReturnButton,
  UpdateButton,
} from "@components/buttons/buttons-with-icons";
import type { ValidationState } from "@components/status";

import { CollectionExportFormat } from "@model/concepts/collection";
import { VALIDATED } from "@model/ValidationState";

import { HasAccess } from "../../../../auth/components/auth";
import { CollectionExportButtons } from "../../../components/EstimatedExportButtons";

interface MenuProps {
  validationState?: ValidationState;
  id: string;
  handleValidation: ComponentProps<typeof AbstractButton>["action"];
  exportCollection: (value: {
    ids: string[];
    type: CollectionExportFormat;
    withConcepts: boolean;
    lang: "lg1" | "lg2";
  }) => void;
}

export const Menu = ({
  validationState,
  id,
  handleValidation,
  exportCollection,
}: Readonly<MenuProps>) => {
  const exportHandler = useCallback(
    (type: CollectionExportFormat, withConcepts: boolean, lang: "lg1" | "lg2" = "lg1") =>
      exportCollection({ ids: [id], type, withConcepts, lang }),
    [exportCollection, id],
  );

  return (
    <ActionToolbar>
      <ReturnButton action="/concepts/collections" />
      <CollectionExportButtons ids={[id]} exportHandler={exportHandler} />
      <HasAccess
        module="CONCEPT_COLLECTION"
        privilege="PUBLISH"
        complementaryCheck={validationState !== VALIDATED}
      >
        <PublishButton action={handleValidation} />
      </HasAccess>
      <HasAccess module="CONCEPT_COLLECTION" privilege="UPDATE">
        <UpdateButton action={`/concepts/collections/${id}/modify`} />
      </HasAccess>
    </ActionToolbar>
  );
};
