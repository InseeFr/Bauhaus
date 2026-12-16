import { FormEvent, useRef, useState, useMemo } from "react";
import { useTranslation } from "react-i18next";

import { ConfigurableField, useHiddenFields } from "@components/configurable-field";
import { Button } from "@components/ui/button";
import { Dialog } from "@components/ui/dialog";
import { Dropdown } from "@components/ui/dropdown";
import { InputText } from "@components/ui/input-text";
import { InputTextarea } from "@components/ui/input-textarea";

import { useColecticaLangs } from "../../../hooks/useColecticaLangs";
import { useGroupDetails } from "../../../hooks/useGroupDetails";
import { useGroups } from "../../../hooks/useGroups";
import { pickFirstLang } from "../../../utils/multilingual";
import { buildDataRelationshipLabel, buildLogicalRecordLabel } from "../../constants";
import { itemsOfType } from "../../types/ddi4Items";
import "./PhysicalInstanceCreationDialog.css";

export interface SelectedGroup {
  id: string;
  agency: string;
  /** Libellé connu d'avance (parents de la PI) : affiché tel quel quand le select est figé. */
  label?: string;
}

export interface SelectedStudyUnit {
  id: string;
  agency: string;
  /** Libellé connu d'avance (parents de la PI) : affiché tel quel quand le select est figé. */
  label?: string;
}

const PHYSICAL_INSTANCE_FORM = "physical-instance";

export interface PhysicalInstanceCreationData {
  label: string;
  description?: string;
  dataRelationshipLabel: string;
  logicalRecordLabel: string;
  group: SelectedGroup;
  studyUnit: SelectedStudyUnit;
}

export interface PhysicalInstanceUpdateData {
  label: string;
  description?: string;
  dataRelationshipLabel: string;
  logicalRecordLabel: string;
  group: SelectedGroup;
  studyUnit: SelectedStudyUnit;
}

interface PhysicalInstanceDialogProps {
  visible: boolean;
  onHide: () => void;
  mode: "create" | "edit" | "duplicate";
  initialData?: {
    label: string;
    description?: string;
    group?: SelectedGroup;
    studyUnit?: SelectedStudyUnit;
  };
  onSubmitCreate?: (data: PhysicalInstanceCreationData) => Promise<void>;
  onSubmitEdit?: (data: PhysicalInstanceUpdateData) => Promise<void>;
  onSubmitDuplicate?: (data: PhysicalInstanceCreationData) => Promise<void>;
}

export const PhysicalInstanceDialog = ({
  visible,
  onHide,
  mode,
  initialData,
  onSubmitCreate,
  onSubmitEdit,
  onSubmitDuplicate,
}: Readonly<PhysicalInstanceDialogProps>) => {
  const { t } = useTranslation();
  const colecticaLangs = useColecticaLangs();
  const formRef = useRef<HTMLFormElement>(null);
  const labelInputRef = useRef<HTMLInputElement>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [selectedStudyUnitId, setSelectedStudyUnitId] = useState<string | null>(null);
  const [label, setLabel] = useState("");
  const [description, setDescription] = useState("");
  const isHidden = useHiddenFields(PHYSICAL_INSTANCE_FORM);
  const showDescription = mode !== "duplicate";
  const sendDescription = showDescription && !isHidden("description");

  // Le Groupe n'est modifiable qu'à la création ; en édition comme en duplication
  // il est verrouillé (la PI reste rattachée à son groupe).
  const groupDisabled = mode !== "create";
  // La SU est modifiable à la création ET à la duplication ; seule l'édition la fige.
  const suDisabled = mode === "edit";

  // Les selects figés sont peuplés depuis les parents de la PI, déjà connus : pas de liste des
  // groupes hors création, pas de détail du groupe en édition (la duplication en a encore besoin
  // pour lister les études parmi lesquelles choisir).
  const lockedGroup = groupDisabled ? initialData?.group : undefined;
  const lockedStudyUnit = suDisabled ? initialData?.studyUnit : undefined;

  const { data: groups = [], isLoading: isLoadingGroups } = useGroups({ enabled: !lockedGroup });

  const selectedGroup = useMemo(() => {
    if (lockedGroup) return { id: lockedGroup.id, agency: lockedGroup.agency };
    if (!selectedGroupId) return null;
    const group = groups.find((g) => g.id === selectedGroupId);
    return group ? { id: group.id, agency: group.agency } : null;
  }, [lockedGroup, selectedGroupId, groups]);

  const { data: groupDetails, isLoading: isLoadingStudyUnits } = useGroupDetails(
    lockedStudyUnit ? null : (selectedGroup?.agency ?? null),
    lockedStudyUnit ? null : (selectedGroup?.id ?? null),
  );

  const groupOptions = useMemo(() => {
    if (lockedGroup) return [{ label: lockedGroup.label ?? lockedGroup.id, value: lockedGroup.id }];
    return groups.map((group) => ({
      label: group.label,
      value: group.id,
    }));
  }, [lockedGroup, groups]);

  const studyUnitOptions = useMemo(() => {
    if (lockedStudyUnit) {
      return [{ label: lockedStudyUnit.label ?? lockedStudyUnit.id, value: lockedStudyUnit.id }];
    }
    return itemsOfType(groupDetails, "StudyUnit").map((su) => ({
      label: pickFirstLang(su.Citation.Title, colecticaLangs) ?? "",
      value: su.ID,
    }));
  }, [lockedStudyUnit, groupDetails, colecticaLangs]);

  const selectedStudyUnit = useMemo(() => {
    if (lockedStudyUnit) return { id: lockedStudyUnit.id, agency: lockedStudyUnit.agency };
    if (!selectedStudyUnitId) return null;
    const su = itemsOfType(groupDetails, "StudyUnit").find((s) => s.ID === selectedStudyUnitId);
    return su ? { id: su.ID, agency: su.Agency } : null;
  }, [lockedStudyUnit, selectedStudyUnitId, groupDetails]);

  const isFormValid = label.trim() && selectedGroup && selectedStudyUnit;

  // Préremplissage à l'ouverture, et à chaque nouvelle donnée initiale tant que la modale est ouverte.
  const [prefilledFrom, setPrefilledFrom] = useState<typeof initialData>();
  if (!visible && prefilledFrom) {
    setPrefilledFrom(undefined);
  } else if (visible && initialData && initialData !== prefilledFrom) {
    setPrefilledFrom(initialData);
    setLabel(initialData.label);
    setDescription(initialData.description ?? "");
    if (initialData.group) setSelectedGroupId(initialData.group.id);
    if (initialData.studyUnit) setSelectedStudyUnitId(initialData.studyUnit.id);
  }

  // Le focus initial est posé via le callback onShow de la Dialog (cf. plus bas)
  // plutôt qu'avec un setTimeout : PrimeReact, en fin d'animation d'ouverture,
  // appelle onShow() PUIS, si rien n'est focalisé dans la modale, pose le focus
  // sur la croix de fermeture. En focalisant l'input dans onShow on précède ce
  // repli de manière déterministe (sinon course de timing → focus aléatoire sur
  // la croix selon la machine).
  const handleShow = () => labelInputRef.current?.focus();

  const handleGroupChange = (value: string | null) => {
    setSelectedGroupId(value);
    setSelectedStudyUnitId(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isFormValid) return;

    setIsSubmitting(true);
    try {
      const data: PhysicalInstanceCreationData = {
        label: label,
        ...(sendDescription && { description }),
        dataRelationshipLabel: buildDataRelationshipLabel(label),
        logicalRecordLabel: buildLogicalRecordLabel(label),
        group: selectedGroup!,
        studyUnit: selectedStudyUnit!,
      };
      if (mode === "create") {
        // Ne pas appeler resetForm() ici car la redirection va démonter le composant
        // et on évite ainsi de voir le formulaire vide pendant un court instant
        await onSubmitCreate?.(data);
      } else if (mode === "duplicate") {
        await onSubmitDuplicate?.(data);
      } else {
        await onSubmitEdit?.(data);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    formRef.current?.reset();
    setLabel("");
    setDescription("");
    setSelectedGroupId(null);
    setSelectedStudyUnitId(null);
  };

  const handleHide = () => {
    if (isSubmitting) return;
    resetForm();
    onHide();
  };

  const titleKeyByMode = {
    create: "physicalInstance.creation.title",
    edit: "physicalInstance.view.editModal.title",
    duplicate: "physicalInstance.view.duplicateModal.title",
  } as const;
  const submitKeyByMode = {
    create: "physicalInstance.creation.create",
    edit: "physicalInstance.view.editModal.save",
    duplicate: "physicalInstance.view.duplicateModal.confirm",
  } as const;
  const cancelKeyByMode = {
    create: "physicalInstance.creation.cancel",
    edit: "physicalInstance.view.editModal.cancel",
    duplicate: "physicalInstance.view.duplicateModal.cancel",
  } as const;

  const dialogTitle = t(titleKeyByMode[mode]);
  const submitLabel = t(submitKeyByMode[mode]);
  const cancelLabel = t(cancelKeyByMode[mode]);

  return (
    <Dialog
      header={dialogTitle}
      visible={visible}
      onHide={handleHide}
      onShow={handleShow}
      blockScroll
      className="ddi physical-instance-creation-dialog"
    >
      <form ref={formRef} onSubmit={handleSubmit} className="flex flex-column gap-3">
        <div className="flex flex-column gap-2">
          <label htmlFor="physicalInstanceLabel">{t("physicalInstance.creation.label")}</label>
          <InputText
            ref={labelInputRef}
            id="physicalInstanceLabel"
            name="physicalInstanceLabel"
            autoComplete="off"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            disabled={isSubmitting}
          />
        </div>

        {showDescription && (
          <ConfigurableField form={PHYSICAL_INSTANCE_FORM} name="description">
            <div className="flex flex-column gap-2">
              <label htmlFor="physicalInstanceDescription">
                {t("physicalInstance.creation.description")}
              </label>
              <InputTextarea
                id="physicalInstanceDescription"
                name="physicalInstanceDescription"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                autoResize
                disabled={isSubmitting}
              />
            </div>
          </ConfigurableField>
        )}

        <div className="flex flex-column gap-2">
          <label htmlFor="group">{t("physicalInstance.creation.group")}</label>
          <Dropdown
            id="group"
            value={selectedGroupId}
            options={groupOptions}
            onChange={(e) => handleGroupChange(e.value)}
            placeholder={t("physicalInstance.creation.selectGroup")}
            loading={isLoadingGroups}
            disabled={groupDisabled || isSubmitting}
            className="w-full"
          />
        </div>

        <div className="flex flex-column gap-2">
          <label htmlFor="studyUnit">{t("physicalInstance.creation.studyUnit")}</label>
          <Dropdown
            id="studyUnit"
            value={selectedStudyUnitId}
            options={studyUnitOptions}
            onChange={(e) => setSelectedStudyUnitId(e.value)}
            placeholder={t("physicalInstance.creation.selectStudyUnit")}
            disabled={suDisabled || !selectedGroupId || isSubmitting}
            loading={isLoadingStudyUnits}
            className="w-full"
          />
        </div>

        <div className="dialog-footer">
          <Button
            label={cancelLabel}
            type="button"
            outlined
            onClick={handleHide}
            disabled={isSubmitting}
          />
          <Button
            label={submitLabel}
            type="submit"
            className="create-button"
            disabled={isSubmitting || !isFormValid}
            loading={isSubmitting}
          />
        </div>
      </form>
    </Dialog>
  );
};
