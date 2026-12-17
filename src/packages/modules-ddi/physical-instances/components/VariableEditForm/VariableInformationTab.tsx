import { RefObject, useState } from "react";
import { useTranslation } from "react-i18next";

import { MDEditor } from "@components/rich-editor/react-md-editor";
import { InputText } from "@components/ui/input-text";

import { cx } from "@utils/cx";

interface VariableInformationTabProps {
  name: string;
  label: string;
  description: string;
  onNameChange: (value: string) => void;
  onLabelChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  nameError?: boolean;
  labelError?: boolean;
  nameInputRef?: RefObject<HTMLInputElement | null>;
  nameDuplicateOf?: string;
  labelDuplicateOf?: string;
  showAllErrors?: boolean;
}

const fieldMessage = (
  t: ReturnType<typeof useTranslation>["t"],
  visible: boolean,
  required: boolean,
  duplicateOf: string | undefined,
): string | undefined => {
  if (!visible) return undefined;
  if (required) return t("physicalInstance.view.validation.required");
  if (duplicateOf)
    return t("physicalInstance.view.validation.duplicateOf", { variable: duplicateOf });
  return undefined;
};

export const VariableInformationTab = ({
  name,
  label,
  description,
  onNameChange,
  onLabelChange,
  onDescriptionChange,
  nameError = false,
  labelError = false,
  nameInputRef,
  nameDuplicateOf,
  labelDuplicateOf,
  showAllErrors = false,
}: Readonly<VariableInformationTabProps>) => {
  const { t } = useTranslation();
  const [nameTouched, setNameTouched] = useState(false);
  const [labelTouched, setLabelTouched] = useState(false);

  const showName = nameTouched || showAllErrors;
  const showLabel = labelTouched || showAllErrors;
  const nameMessage = fieldMessage(t, showName, nameError, nameDuplicateOf);
  const labelMessage = fieldMessage(t, showLabel, labelError, labelDuplicateOf);

  return (
    <div className="flex flex-column gap-3">
      <div className="flex flex-column gap-2">
        <label htmlFor="variable-name" className={cx(nameMessage && "text-red-500")}>
          {t("physicalInstance.view.columns.name")} *
        </label>
        <InputText
          ref={nameInputRef}
          id="variable-name"
          name="variableName"
          autoComplete="off"
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          onBlur={() => setNameTouched(true)}
          required
          className={cx(nameMessage && "p-invalid")}
          aria-invalid={nameMessage ? true : undefined}
          aria-describedby={nameMessage ? "variable-name-error" : undefined}
        />
        {nameMessage && (
          <small id="variable-name-error" className="text-red-500">
            {nameMessage}
          </small>
        )}
      </div>

      <div className="flex flex-column gap-2">
        <label htmlFor="variable-label" className={cx(labelMessage && "text-red-500")}>
          {t("physicalInstance.view.columns.label")} *
        </label>
        <InputText
          id="variable-label"
          name="variableLabel"
          autoComplete="off"
          value={label}
          onChange={(e) => onLabelChange(e.target.value)}
          onBlur={() => setLabelTouched(true)}
          required
          className={cx(labelMessage && "p-invalid")}
          aria-invalid={labelMessage ? true : undefined}
          aria-describedby={labelMessage ? "variable-label-error" : undefined}
        />
        {labelMessage && (
          <small id="variable-label-error" className="text-red-500">
            {labelMessage}
          </small>
        )}
      </div>

      <div className="flex flex-column gap-2">
        <label htmlFor="variable-description">
          {t("physicalInstance.view.columns.description")}
        </label>
        <MDEditor text={description} handleChange={(value) => onDescriptionChange(value ?? "")} />
      </div>
    </div>
  );
};
