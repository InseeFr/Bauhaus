import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";

import { AddButton } from "@components/buttons/add";
import { SeeButton } from "@components/buttons/see";
import { ErrorBloc } from "@components/errors-bloc";
import { RightSlidingPanel } from "@components/sliding-panel";

import { Codelists } from "@model/Codelist";
import { Component } from "@model/structures/Component";
import { UNPUBLISHED } from "@model/ValidationState";

import { typeUriToLabel } from "../utils/typeUriToLabel";
import { CollapsiblePanel } from "./CollapsiblePanel";
import { ComponentDetail } from "./ComponentDetail";
import { ComponentsTable } from "./ComponentsTable";
import { Representation } from "./Representation";

interface MutualizedComponentsSelectorTypes {
  hidden?: boolean;
  components: Component[];
  /** Échec du chargement des composantes : affiché à la place d'une liste vide. */
  error?: unknown;
  handleAdd: (id: string) => void;
  concepts: any;
  codelists: Codelists;
  handleCodelistDetail: (codelist: any) => void;
  readOnly?: boolean;
}

export const MutualizedComponentsSelector = ({
  hidden = false,
  components,
  error,
  handleAdd,
  concepts,
  codelists,
  handleCodelistDetail,
}: Readonly<MutualizedComponentsSelectorTypes>) => {
  const { t } = useTranslation();

  const [openPanel, setOpenPanel] = useState(false);

  const [selectedComponent, setSelectedComponent] = useState<Component | undefined>(undefined);

  const seeClickHandler = useCallback(
    (e: any) => {
      const component = components.find(
        (c) => c.identifiant === e.currentTarget.dataset.componentId,
      );
      setSelectedComponent(component);
      setOpenPanel(true);
    },
    [components],
  );

  const addClickHandler = useCallback(
    (e: any) => {
      handleAdd(e.currentTarget.dataset.componentId);
    },
    [handleAdd],
  );

  const componentsWithActions = components.map((component) => ({
    ...component,
    type: typeUriToLabel(component.type),
    mutualized:
      !!component.validationState && component.validationState !== UNPUBLISHED ? (
        <span className="pi pi-check" aria-label={t("component.mutualized")}></span>
      ) : (
        <></>
      ),
    concept: concepts.find(({ id }: any) => component.concept?.toString().includes(id?.toString()))
      ?.label,
    representation: (
      <Representation
        component={component}
        codelists={codelists}
        handleCodelistDetail={() => {
          const codelist = codelists.find(
            ({ id }) => id?.toString() === component.codeList?.toString(),
          );
          handleCodelistDetail(codelist);
        }}
      />
    ),
    actions: (
      <>
        <SeeButton data-component-id={component.identifiant} onClick={seeClickHandler} />
        <AddButton data-component-id={component.identifiant} onClick={addClickHandler} />
      </>
    ),
  }));

  return (
    <CollapsiblePanel
      id="mutualized-components-picker"
      hidden={hidden}
      title={t("component.mutualizedComponents") + " "}
    >
      {error ? (
        <ErrorBloc error={error} />
      ) : (
        <ComponentsTable
          caption={t("component.mutualizedComponents")}
          components={componentsWithActions}
        />
      )}
      <RightSlidingPanel isOpen={openPanel} onHide={() => setOpenPanel(false)}>
        <ComponentDetail
          component={selectedComponent}
          codelists={codelists}
          concepts={concepts}
          handleSave={() => {}}
          handleBack={() => {
            setOpenPanel(false);
          }}
          readOnly={true}
          mutualized={true}
        />
      </RightSlidingPanel>
    </CollapsiblePanel>
  );
};
