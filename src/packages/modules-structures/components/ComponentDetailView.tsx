import { useQuery } from "@tanstack/react-query";
import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import {
  InseeOrganization,
  InseeOrganizations,
} from "@components/business/organizations/organizations";
import { SeeButton } from "@components/buttons/see";
import { CreationUpdateItems } from "@components/creation-update-items";
import { DisseminationStatusVisualization } from "@components/dissemination-status/disseminationStatus";
import { ErrorBloc } from "@components/errors-bloc";
import { Row } from "@components/layout";
import { Note, SecondaryLanguageNote } from "@components/note";
import { PublicationStatusItem } from "@components/status/PublicationStatusItem";

import { Codelists } from "@model/Codelist";
import { Component } from "@model/structures/Component";

import { EMPTY_ARRAY } from "@utils/array-utils";
import { useTitle } from "@utils/hooks/useTitle";
import { renderMarkdownElement } from "@utils/html-utils";

import { useAppContext } from "../../application/app-context";
import { ATTRIBUTE_TYPE, MEASURE_PROPERTY_TYPE } from "../constants/dsd-components";
import { XSD_CODE_LIST, XSD_TYPES } from "../constants/xsd";
import { partialCodelistsQuery } from "../hooks/queries";
import { ViewMenu } from "../pages/components/view/menu";
import { getAllAttachment } from "../utils/getAllAttachment";
import { typeUriToLabel } from "../utils/typeUriToLabel";
import "./ComponentDetailView.css";
import { CodelistPanel } from "./CodelistPanel";
import { MeasureAttributes } from "./MeasureAttributes";

interface ComponentDetailViewTypes {
  component: Component;
  concepts?: any[];
  codelists?: Codelists;
  handleUpdate?: VoidFunction | string;
  handleDelete?: VoidFunction;
  handleBack: VoidFunction;
  updatable: boolean;
  mutualized?: boolean;
  secondLang?: boolean;
  structureComponents?: any[];
  col?: number;
  publishComponent?: VoidFunction;
  isPublishing?: boolean;
  isDeleting?: boolean;
  serverSideError?: unknown;
  attributes?: any[];
}

export const ComponentDetailView = ({
  component,
  concepts = EMPTY_ARRAY,
  codelists = EMPTY_ARRAY,
  handleUpdate = () => {},
  handleDelete = () => {},
  handleBack,
  updatable,
  mutualized = false,
  secondLang,
  structureComponents,
  col: _col = 3,
  publishComponent = () => {},
  isPublishing = false,
  isDeleting = false,
  serverSideError,
  attributes,
}: Readonly<ComponentDetailViewTypes>) => {
  const { t } = useTranslation();

  useTitle(t("component.pluralTitle"), component?.labelLg1);

  const { lg1, lg2 } = useAppContext();

  const [codelistPanelOpened, setCodelistPanelOpened] = useState(false);

  const { data: partialCodelists = EMPTY_ARRAY } = useQuery(partialCodelistsQuery());

  const typeValue = typeUriToLabel(component.type);

  const conceptValue = concepts.find(
    (concept) => concept.id?.toString() === component.concept?.toString(),
  )?.label;

  const fullCodelists = [
    ...codelists,
    ...partialCodelists.map((l) => ({
      id: l.uri,
      label: l.labelLg1,
      notation: l.id,
    })),
  ];

  const codelistValue = fullCodelists.find(
    (codelist) => component.codeList?.toString() === codelist.id?.toString(),
  )?.label;

  const descriptionLg1 = renderMarkdownElement(component.descriptionLg1 ?? "");

  const descriptionLg2 = renderMarkdownElement(component.descriptionLg2 ?? "");

  const attachments = useMemo(() => {
    return getAllAttachment(structureComponents, { component });
  }, [structureComponents, component]);

  return (
    <>
      <ViewMenu
        component={component}
        handleBack={handleBack}
        handleDelete={handleDelete}
        handleUpdate={handleUpdate}
        publish={publishComponent}
        isPublishing={isPublishing}
        isDeleting={isDeleting}
        updatable={updatable}
      ></ViewMenu>
      {serverSideError && <ErrorBloc error={serverSideError} />}
      <Row>
        <Note
          text={
            <ul>
              <li>
                {t("component.notation")} : {component.identifiant}
              </li>
              <CreationUpdateItems creation={component.created} update={component.modified} />
              <PublicationStatusItem label={t("component.validationStatus")} object={component} />
              <li>
                {t("component.creator")} : <InseeOrganization creator={component.creator ?? null} />
              </li>
              <li>
                {t("component.contributors")} :{" "}
                <InseeOrganizations creators={component.contributor} />
              </li>
              <li>
                <DisseminationStatusVisualization
                  disseminationStatus={component.disseminationStatus ?? ""}
                />
              </li>
            </ul>
          }
          title={t("component.globalInformation")}
          alone={true}
        />
      </Row>
      <Row>
        <Note text={typeValue} title={t("component.type.title")} alone={true} allowEmpty={true} />
      </Row>
      <Row>
        <Note
          text={component.altLabelLg1}
          title={t("component.shortName", { lng: "fr" })}
          alone={!secondLang}
          allowEmpty={true}
        />
        {secondLang && (
          <SecondaryLanguageNote
            text={component.altLabelLg2}
            title={t("component.shortName", { lng: "en" })}
            alone={false}
            allowEmpty={true}
          />
        )}
      </Row>
      <Row>
        <Note text={conceptValue} title={t("component.concept")} alone={true} allowEmpty={true} />
      </Row>
      <Row>
        <Note
          text={
            <>
              {XSD_TYPES.find((type) => type.value === component.range)?.label}
              <ul>
                {component.pattern && (
                  <li>
                    {t("component.format")}: {component.pattern}
                  </li>
                )}
                {component.minLength && (
                  <li>
                    {t("component.minLength")}: {component.minLength}
                  </li>
                )}
                {component.maxLength && (
                  <li>
                    {t("component.maxLength")}: {component.maxLength}
                  </li>
                )}
                {component.minInclusive && (
                  <li>
                    {t("component.minValue")}: {component.minInclusive}
                  </li>
                )}
                {component.maxInclusive && (
                  <li>
                    {t("component.maxValue")}: {component.maxInclusive}
                  </li>
                )}
              </ul>
            </>
          }
          title={t("component.representation.title")}
          alone={true}
          allowEmpty={true}
        />
      </Row>
      {component.range === XSD_CODE_LIST && (
        <Row>
          <Note
            text={
              <div className="code-list-zone-view">
                {codelistValue}
                <SeeButton onClick={() => setCodelistPanelOpened(true)}></SeeButton>
              </div>
            }
            title={t("component.codelist")}
            alone={true}
            allowEmpty={true}
          />
        </Row>
      )}
      <Row>
        <Note
          text={descriptionLg1}
          title={t("component.description", { lng: "fr" }) + ` (${lg1})`}
          alone={!secondLang}
          allowEmpty={true}
        />
        {secondLang && (
          <SecondaryLanguageNote
            text={descriptionLg2}
            title={t("component.description", { lng: "en" }) + ` (${lg2})`}
            alone={false}
            allowEmpty={true}
          />
        )}
      </Row>
      {component.type === MEASURE_PROPERTY_TYPE && (
        <Row>
          <Note
            text={
              <MeasureAttributes
                measure={component}
                attributes={attributes}
                codelists={codelists}
              />
            }
            title={t("component.type.attribute.title")}
            alone={true}
            allowEmpty={true}
          />
        </Row>
      )}
      {mutualized && component.structures?.length > 0 && (
        <Row>
          <Note
            text={
              <ul>
                {/* Populated as full structure references ({ id, labelLg1 }), not the plain
                    string iris the `Component.structures` model type otherwise declares. */}
                {(component.structures as unknown as { id: string; labelLg1: string }[])?.map(
                  (structure) => {
                    return (
                      <li key={structure.id}>
                        <Link to={`/structures/${structure.id}`}>{structure.labelLg1}</Link>
                      </li>
                    );
                  },
                )}
              </ul>
            }
            title={t("component.stucturesUsingComponent")}
            alone={true}
            allowEmpty={true}
          />
        </Row>
      )}
      {component.type === ATTRIBUTE_TYPE && !mutualized && (
        <>
          <hr />
          <h4>{t("component.componentSpecification")}</h4>
          <Row>
            <Note
              text={
                <ul>
                  {component.attachment?.map((attachment) => {
                    return (
                      <li key={attachment}>
                        {attachments.find((type) => type.value === attachment)?.label}
                      </li>
                    );
                  })}
                </ul>
              }
              title={t("component.attachment")}
              alone={true}
              allowEmpty={true}
            />
          </Row>
          <Row>
            <Note
              text={component.required ? t("yes") : t("no")}
              title={t("component.requiredSpecification")}
              alone={true}
              allowEmpty={true}
            />
          </Row>
        </>
      )}
      <CodelistPanel
        codelist={fullCodelists.find(
          (c) =>
            ((component.codeList as any)?.id || component.codeList)?.toString() ===
            c.id?.toString(),
        )}
        isOpen={codelistPanelOpened}
        handleBack={() => setCodelistPanelOpened(false)}
      />
    </>
  );
};
