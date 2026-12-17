import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";

import { AddButton } from "@components/buttons/add";
import { SeeButton } from "@components/buttons/see";
import { RightSlidingPanel } from "@components/sliding-panel";
import { Button } from "@components/ui/button";

import { Codelist } from "@model/Codelist";
import { Component, ComponentDefinition } from "@model/structures/Component";
import { Structure } from "@model/structures/Structure";
import { UNPUBLISHED } from "@model/ValidationState";

import { convertToArrayIfDefined } from "@utils/array-utils";
import { useStampsOptions } from "@utils/hooks/stamps";

import { HasAccess } from "../../auth/components/auth";
import { typeUriToLabel } from "../utils/typeUriToLabel";
import { CollapsiblePanel } from "./CollapsiblePanel";
import { ComponentDetail } from "./ComponentDetail";
import { ComponentsTable } from "./ComponentsTable";
import { Representation } from "./Representation";

interface StructureComponentsSelectorTypes {
  hidden?: boolean;
  componentDefinitions: ComponentDefinition[];
  handleRemove?: (value: ComponentDefinition) => void;
  handleUp?: (value: ComponentDefinition) => void;
  handleDown?: (value: ComponentDefinition) => void;
  handleCreateOrUpdate?: any;
  handleSpecificationClick?: any;
  concepts: any;
  codelists: any;
  readOnly: boolean;
  type?: string;
  handleCodelistDetail: any;
  structure?: Structure;
}

export const StructureComponentsSelector = ({
  hidden = false,
  componentDefinitions: defaultComponents,
  handleRemove,
  handleUp,
  handleDown,
  handleCreateOrUpdate,
  handleSpecificationClick,
  concepts,
  codelists,
  readOnly,
  type,
  handleCodelistDetail,
  structure,
}: Readonly<StructureComponentsSelectorTypes>) => {
  const { t } = useTranslation();

  const removeClickHandler = useCallback(
    (e: any) => {
      handleRemove!(e.currentTarget.dataset.componentId);
    },
    [handleRemove],
  );

  const stampListOptions = useStampsOptions();

  const [openPanel, setOpenPanel] = useState(false);

  const [components, setComponents] = useState(defaultComponents);
  const [previousDefaultComponents, setPreviousDefaultComponents] = useState(defaultComponents);
  if (defaultComponents !== previousDefaultComponents) {
    setPreviousDefaultComponents(defaultComponents);
    setComponents(defaultComponents);
  }

  const [selectedComponent, setSelectedComponent] = useState<any>(null);

  const specificationClickHandler = useCallback(
    (e: any) => {
      if (e.currentTarget.dataset.componentId) {
        const component = components.find(
          (c) => c.component.identifiant === e.currentTarget.dataset.componentId,
        );
        handleSpecificationClick(component);
      }
    },
    [components, handleSpecificationClick],
  );

  const handleSave = useCallback(
    (component: ComponentDefinition) => {
      const generateComponentDefinitionForNewlyCreateComponent = (
        component: Component,
      ): ComponentDefinition => {
        return {
          component: {
            ...component,
            contributor: convertToArrayIfDefined(component.contributor) ?? [],
          },
          order: components.length + 1,
        };
      };
      let newComponent = component;
      let newComponents;
      if (!component.id) {
        newComponent = generateComponentDefinitionForNewlyCreateComponent(
          component as unknown as Component,
        );
        newComponents = [...components, newComponent];
        setOpenPanel(false);
      } else {
        newComponents = components.map((c) => {
          if (c.id === component.id) {
            return { ...component };
          }
          return { ...c };
        });
      }
      setComponents(newComponents);
      handleCreateOrUpdate(newComponents, !component.id, newComponent);
      setSelectedComponent(newComponent);
    },
    [components, handleCreateOrUpdate],
  );

  const seeClickHandler = useCallback(
    (e: any) => {
      if (e.currentTarget.dataset.componentId) {
        const cs = components.find(
          (c) => c.component.identifiant === e.currentTarget.dataset.componentId,
        );
        setSelectedComponent(cs!.component);
        setOpenPanel(true);
      }
    },
    [components],
  );

  const goingUp = useCallback(
    (e: any) => {
      if (e.currentTarget.dataset.componentId) {
        handleUp!(e.currentTarget.dataset.componentId);
      }
    },
    [handleUp],
  );

  const goingDown = useCallback(
    (e: any) => {
      if (e.currentTarget.dataset.componentId) {
        handleDown!(e.currentTarget.dataset.componentId);
      }
    },
    [handleDown],
  );

  const handleCreateComponent = useCallback(
    (e: any) => {
      e.stopPropagation();
      // Le contributeur par défaut est résolu par le formulaire de la
      // composante (organisation de l'utilisateur ou contributeur par défaut
      // de l'instance) : il ne doit pas être figé ici.
      setSelectedComponent({
        disseminationStatus: structure?.disseminationStatus,
      });
      setOpenPanel(true);
    },
    [structure],
  );

  const componentsWithActions = components
    .sort((cd1, cd2) => {
      const order1 = Number.parseInt(`${cd1.order}` || "1");
      const order2 = Number.parseInt(`${cd2.order}` || "1");
      return order1 - order2;
    })
    .map((componentDefinition, i) => {
      const component = componentDefinition.component;
      return {
        ...component,
        type: typeUriToLabel(component.type),
        mutualized:
          !!component.validationState && component.validationState !== UNPUBLISHED ? (
            <span className="pi pi-check" aria-label={t("component.mutualized")}></span>
          ) : (
            <></>
          ),
        concept: concepts.find(({ id }: any) => id?.toString() === component.concept?.toString())
          ?.label,
        representation: (
          <Representation
            component={component}
            codelists={codelists}
            handleCodelistDetail={() => {
              const codelist = codelists.find(
                ({ id }: Codelist) => id?.toString() === component.codeList?.toString(),
              );
              handleCodelistDetail(codelist);
            }}
          />
        ),
        actions: (
          <>
            <SeeButton
              data-component-id={component.identifiant}
              onClick={seeClickHandler}
            ></SeeButton>
            <Button
              type="button"
              className="bauhaus-icon-btn"
              icon="pi pi-cog"
              data-component-id={component.identifiant}
              onClick={specificationClickHandler}
              aria-label={t("component.componentSpecification")}
              title={t("component.componentSpecification")}
            />
            {!readOnly && (
              <Button
                type="button"
                className="bauhaus-icon-btn"
                icon="pi pi-minus"
                data-component-id={component.identifiant}
                onClick={removeClickHandler}
                aria-label={t("remove")}
                title={t("remove")}
              />
            )}
            {!readOnly && i !== 0 && (
              <Button
                type="button"
                className="bauhaus-icon-btn"
                icon="pi pi-arrow-up"
                data-component-id={component.identifiant}
                onClick={goingUp}
                aria-label={t("up")}
                title={t("up")}
              />
            )}
            {!readOnly && i !== components.length - 1 && (
              <Button
                type="button"
                className="bauhaus-icon-btn"
                icon="pi pi-arrow-down"
                data-component-id={component.identifiant}
                onClick={goingDown}
                aria-label={t("down")}
                title={t("down")}
              />
            )}
          </>
        ),
      };
    });

  return (
    <CollapsiblePanel
      id="components-picker"
      hidden={hidden}
      collapsible={false}
      title={
        <span className="components-picker-title">
          {t("component.pluralTitle")}
          {!readOnly && (
            <HasAccess module="STRUCTURE_COMPONENT" privilege="CREATE">
              <AddButton id="add-component" onClick={handleCreateComponent} />
            </HasAccess>
          )}
        </span>
      }
    >
      <ComponentsTable caption={t("component.pluralTitle")} components={componentsWithActions} />
      <RightSlidingPanel isOpen={openPanel} onHide={() => setOpenPanel(false)}>
        <ComponentDetail
          component={selectedComponent}
          codelists={codelists}
          concepts={concepts}
          handleSave={handleSave}
          handleBack={() => {
            setOpenPanel(false);
          }}
          readOnly={readOnly}
          structureComponents={components}
          type={type}
          stampListOptions={stampListOptions}
        />
      </RightSlidingPanel>
    </CollapsiblePanel>
  );
};
