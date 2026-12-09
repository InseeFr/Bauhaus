import { useMutation, useQueryClient } from "@tanstack/react-query";
import Editor from "@uiw/react-md-editor/nohighlight";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router";

import {
  InseeOrganization,
  InseeOrganizations,
} from "@components/business/organizations/organizations";
import { CheckSecondLang } from "@components/check-second-lang";
import { CodeDisplay } from "@components/code-display";
import { ConfirmationDelete } from "@components/confirmation-delete";
import { DisseminationStatusVisualization } from "@components/dissemination-status/disseminationStatus";
import { ErrorBloc, LoadingErrorBloc } from "@components/errors-bloc";
import { Row } from "@components/layout";
import { Deleting, Loading, Publishing } from "@components/loading";
import { Note, SecondaryLanguageNote } from "@components/note";
import { PageTitleBlock } from "@components/page-title-block";
import { List } from "@components/ui/list";

import { Option } from "@model/SelectOption";

import { DatasetsApi } from "@sdk/datasets-api";

import { withCodelists } from "@utils/hoc/withCodelists";
import { useSecondLang } from "@utils/hooks/second-lang";
import { useTitle } from "@utils/hooks/useTitle";

import { CL_PROCESS_STEP } from "../../../../constants/code-lists";
import { useDataset } from "../../../hooks/useDataset";
import { GlobalInformationBlock } from "./components/GlobalInformationBlock";
import { LineageBlock } from "./components/LineageBlock";
import { StatisticalInformations } from "./components/StatisticalInformations";
import { ViewMenu } from "./menu";

interface DatasetTypes {
  [key: string]: any;
}

const getLinkedDocumentContent = (linkedDocument: string) => (
  <a href={linkedDocument}>{linkedDocument}</a>
);

const Dataset = (props: Readonly<DatasetTypes>) => {
  const { t } = useTranslation();

  const [modalOpened, setModalOpened] = useState(false);

  const { id } = useParams<{ id: string }>();

  const navigate = useNavigate();

  const [archivageUnits, setArchivageUnits] = useState<Option[]>([]);

  useEffect(() => {
    DatasetsApi.getArchivageUnits().then(setArchivageUnits);
  }, []);

  const { data: dataset, isLoading, error: loadError } = useDataset(id);

  const [secondLang] = useSecondLang();

  const queryClient = useQueryClient();

  const {
    isPending: isPublishing,
    mutate: publish,
    error: publishServerSideError,
  } = useMutation({
    meta: { globalErrorToast: false },
    mutationFn: () => {
      return DatasetsApi.publish(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["datasets", id] });
    },
  });

  const {
    isPending: isDeleting,
    mutate: remove,
    error: serverSideError,
  } = useMutation({
    mutationFn: () => {
      return DatasetsApi.deleteDataset(id);
    },
    onSuccess: (id) => {
      return Promise.all([
        queryClient.removeQueries({ queryKey: ["datasets", id] }),
        queryClient.invalidateQueries({ queryKey: ["datasets"] }),
      ]).then(() => navigate("/datasets"));
    },
  });

  useTitle(t("dataset.pluralTitle"), dataset?.labelLg1);

  if (loadError && !dataset) return <LoadingErrorBloc error={loadError} />;

  if (isLoading) return <Loading />;

  if (isDeleting) return <Deleting />;

  if (isPublishing) return <Publishing />;

  return (
    <div className="container">
      {modalOpened && (
        <ConfirmationDelete
          className="datasets"
          handleNo={() => setModalOpened(false)}
          handleYes={remove}
          message={t("dataset.deletionConfirmationMessage")}
        />
      )}
      <PageTitleBlock titleLg1={dataset.labelLg1} titleLg2={dataset.labelLg2} />
      <ViewMenu
        dataset={dataset}
        {...props}
        onPublish={publish}
        onDelete={() => setModalOpened(true)}
      />
      {(serverSideError || publishServerSideError) && (
        <ErrorBloc error={[serverSideError || publishServerSideError]} />
      )}
      <CheckSecondLang />
      <GlobalInformationBlock dataset={dataset}></GlobalInformationBlock>
      <Row>
        <Note
          text={dataset.subTitleLg1}
          title={t("dataset.globalInformation.subtitle", { lng: "fr" })}
          alone={!secondLang}
          allowEmpty={true}
        />
        {secondLang && (
          <SecondaryLanguageNote
            text={dataset.subTitleLg2}
            title={t("dataset.globalInformation.subtitle", { lng: "en" })}
            alone={false}
            allowEmpty={true}
          />
        )}
      </Row>
      <Row>
        <Note
          text={dataset.landingPageLg1}
          title={t("dataset.globalInformation.landingPage", { lng: "fr" })}
          alone={!secondLang}
          allowEmpty={true}
        />
        {secondLang && (
          <SecondaryLanguageNote
            text={dataset.landingPageLg2}
            title={t("dataset.globalInformation.landingPage", { lng: "en" })}
            alone={false}
            allowEmpty={true}
          />
        )}
      </Row>
      <Row>
        <Note
          text={
            <List
              items={dataset.linkedDocuments as string[]}
              getContent={getLinkedDocumentContent}
            ></List>
          }
          title={t("dataset.globalInformation.linkedDocuments", { lng: "fr" })}
          alone={true}
          allowEmpty={true}
        ></Note>
      </Row>
      <Row>
        <Note
          text={
            <ul>
              <li>
                {t("dataset.internalManagement.creator")} :{" "}
                <InseeOrganization creator={dataset.catalogRecord?.creator} />
              </li>
              <li>
                {t("dataset.internalManagement.contributors")} :{" "}
                <InseeOrganizations creators={dataset.catalogRecord?.contributor} />
              </li>
              <li>
                <DisseminationStatusVisualization
                  disseminationStatus={dataset.disseminationStatus}
                />
              </li>
              {dataset.processStep && (
                <li>
                  {t("dataset.internalManagement.processStep")} :{" "}
                  <CodeDisplay
                    codelist={props[CL_PROCESS_STEP]}
                    value={dataset.processStep}
                  ></CodeDisplay>
                </li>
              )}
              {dataset.archiveUnit && (
                <li>
                  {t("dataset.internalManagement.archiveUnit")} :{" "}
                  {archivageUnits?.find((t) => t.value === dataset.archiveUnit)?.label}
                </li>
              )}
            </ul>
          }
          title={t("dataset.internalManagement.title")}
          alone={true}
        />
      </Row>
      <Row>
        <Note
          text={<Editor.Markdown source={dataset.descriptionLg1} />}
          title={t("dataset.notes.description", { lng: "fr" })}
          alone={!secondLang}
          allowEmpty={true}
        />
        {secondLang && (
          <SecondaryLanguageNote
            text={<Editor.Markdown source={dataset.descriptionLg2} />}
            title={t("dataset.notes.description", { lng: "en" })}
            alone={false}
            allowEmpty={true}
          />
        )}
      </Row>
      <Row>
        <Note
          text={<Editor.Markdown source={dataset.abstractLg1} />}
          title={t("dataset.notes.abstract", { lng: "fr" })}
          alone={!secondLang}
          allowEmpty={true}
        />
        {secondLang && (
          <SecondaryLanguageNote
            text={<Editor.Markdown source={dataset.abstractLg2} />}
            title={t("dataset.notes.abstract", { lng: "en" })}
            alone={false}
            allowEmpty={true}
          />
        )}
      </Row>
      <Row>
        <Note
          text={<Editor.Markdown source={dataset.cautionLg1} />}
          title={t("dataset.notes.warning", { lng: "fr" })}
          alone={!secondLang}
          allowEmpty={true}
        />
        {secondLang && (
          <SecondaryLanguageNote
            text={<Editor.Markdown source={dataset.cautionLg2} />}
            title={t("dataset.notes.warning", { lng: "en" })}
            alone={false}
            allowEmpty={true}
          />
        )}
      </Row>
      <StatisticalInformations dataset={dataset}></StatisticalInformations>
      <LineageBlock wasDerivedFrom={dataset.wasDerivedFrom} />
    </div>
  );
};

export const Component = withCodelists([CL_PROCESS_STEP])(Dataset);
