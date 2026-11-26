import { useState, lazy, Suspense } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@components/ui/button";

import { HasAccess } from "../../../../auth/components/auth";
import type {
  PhysicalInstanceUpdateData,
  SelectedGroup,
  SelectedStudyUnit,
} from "../../components/PhysicalInstanceCreationDialog/PhysicalInstanceCreationDialog";

const PhysicalInstanceDialog = lazy(() =>
  import("../../components/PhysicalInstanceCreationDialog/PhysicalInstanceCreationDialog").then(
    (module) => ({ default: module.PhysicalInstanceDialog }),
  ),
);

interface PhysicalInstanceLabelProps {
  label: string;
  description?: string;
  onSave: (data: PhysicalInstanceUpdateData) => Promise<void>;
  group?: SelectedGroup;
  studyUnit?: SelectedStudyUnit;
  /** Stamps créateurs du groupe parent — gating STAMP du bouton d'édition. */
  stamps?: string[];
  /** Parents introuvables : aucun bouton menant à une sauvegarde. */
  readOnly?: boolean;
}

export const PhysicalInstanceLabel = ({
  label,
  description,
  onSave,
  group,
  studyUnit,
  stamps,
  readOnly = false,
}: Readonly<PhysicalInstanceLabelProps>) => {
  const { t } = useTranslation();
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [editInitialData, setEditInitialData] = useState<{
    label: string;
    description?: string;
    group?: SelectedGroup;
    studyUnit?: SelectedStudyUnit;
  }>();

  const openEditModal = () => {
    setEditInitialData({ label, description, group, studyUnit });
    setIsEditModalVisible(true);
  };

  const handleSaveEdit = async (data: PhysicalInstanceUpdateData) => {
    try {
      await onSave(data);
      setIsEditModalVisible(false);
    } catch {
      // Keep modal open on error
      // Error handling is done by the parent component
    }
  };

  return (
    <>
      <div className="flex align-items-center gap-2 mb-3">
        <h1 className="pi-title m-0">{label}</h1>
        {!readOnly && (
          <HasAccess module="DDI_PHYSICALINSTANCE" privilege="UPDATE" stamps={stamps}>
            <Button
              icon="pi pi-pencil"
              text
              rounded
              aria-label={t("physicalInstance.view.editTitle")}
              onClick={openEditModal}
            />
          </HasAccess>
        )}
      </div>

      {isEditModalVisible && (
        <Suspense fallback={null}>
          <PhysicalInstanceDialog
            visible={isEditModalVisible}
            onHide={() => setIsEditModalVisible(false)}
            mode="edit"
            initialData={editInitialData}
            onSubmitEdit={handleSaveEdit}
          />
        </Suspense>
      )}
    </>
  );
};
