import { useState, useCallback } from "react";
import { useTranslation } from "react-i18next";

import { CheckSecondLang } from "@components/check-second-lang";
import { ErrorBloc } from "@components/errors-bloc";
import { ModalButton, ModalRmes } from "@components/modal-rmes/modal-rmes";
import { NoteVisualization } from "@components/note-visualization";
import { PageTitleBlock } from "@components/page-title-block";

import { ConceptGeneral, ConceptNotes, Link as ConceptLink } from "@model/concepts/concept";

import { useTitle } from "@utils/hooks/useTitle";

import { buildNotes } from "../../../../utils/buildNotes";
import { getModalMessage } from "../../../../utils/getModalMessage";
import { ConceptVisualizationControls } from "../menu";
import { ConceptGeneral as ConceptGeneralComponent } from "./ConceptGeneral";
import { ConceptLinks } from "./ConceptLinks";

interface ConceptVisualizationProps {
  id: string;
  links: ConceptLink[];
  notes: ConceptNotes;
  secondLang: boolean;
  serverSideError?: unknown;
  general: ConceptGeneral;
  validateConcept: (id: string) => void;
  deleteConcept: (id: string) => void;
  exportConcept: () => void;
  exportSize?: number;
}

export const ConceptVisualization = ({
  id,
  links,
  notes,
  secondLang,
  serverSideError,
  general,
  validateConcept,
  deleteConcept,
  exportConcept,
  exportSize,
}: Readonly<ConceptVisualizationProps>) => {
  const { t } = useTranslation();

  useTitle(t("concept.title"), general?.prefLabelLg1);

  const [modalValid, setModalValid] = useState(false);

  const handleClickValidation = useCallback(() => {
    if (general.valid) setModalValid(true);
    else validateConcept(id);
  }, [id, general, validateConcept]);

  const handleCancelValidation = useCallback(() => {
    setModalValid(false);
  }, []);

  const handleConfirmValidation = useCallback(() => {
    handleCancelValidation();
    validateConcept(id);
  }, [id, validateConcept, handleCancelValidation]);

  const handleClickDeletion = useCallback(() => {
    deleteConcept(id);
  }, [id, deleteConcept]);

  const modalButtons: ModalButton[] = [
    {
      label: t("common.btnCancel"),
      action: handleCancelValidation,
      style: "primary",
      disabled: false,
    },
    {
      label: t("common.btnValid"),
      action: handleConfirmValidation,
      style: "primary",
      disabled: false,
    },
  ];

  return (
    <>
      <div className="container">
        <PageTitleBlock titleLg1={general.prefLabelLg1} titleLg2={general.prefLabelLg2} />
        <ConceptVisualizationControls
          id={id}
          general={general}
          validationState={general.validationState}
          conceptVersion={Number(general.conceptVersion)}
          onValidate={handleClickValidation}
          onDelete={handleClickDeletion}
          onExport={exportConcept}
          exportSize={exportSize}
        />
        <ErrorBloc error={serverSideError} />
        <CheckSecondLang />
        <ConceptGeneralComponent secondLang={secondLang} concept={general} />
        <ConceptLinks secondLang={secondLang} links={links} />
        <NoteVisualization params={buildNotes(notes)} secondLang={secondLang} />
      </div>
      <ModalRmes
        id="validation-concept-modal"
        isOpen={modalValid}
        title="Confirmation de la validation"
        body={getModalMessage([
          {
            prefLabelLg1: general.prefLabelLg1,
            valid: general.valid ?? "",
          },
        ])}
        modalButtons={modalButtons}
        closeCancel={handleCancelValidation}
      />
    </>
  );
};
