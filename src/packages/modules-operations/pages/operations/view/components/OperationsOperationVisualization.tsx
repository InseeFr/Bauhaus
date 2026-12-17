import { useTranslation } from "react-i18next";

import { CreationUpdateItems } from "@components/creation-update-items";
import { Row } from "@components/layout";
import { Note, SecondaryLanguageNote } from "@components/note";
import { PublicationStatusItem } from "@components/status/PublicationStatusItem";

import { Operation } from "@model/Operation";

import { useTitle } from "@utils/hooks/useTitle";

import { RelationsView } from "../../../../components/RelationsView";
import { CreateOperationPhysicalInstance } from "./CreateOperationPhysicalInstance";
import {
  OperationPhysicalInstance,
  OperationPhysicalInstancesList,
} from "./OperationPhysicalInstances";

interface OperationsOperationVisualizationTypes {
  attr: Operation;
  secondLang: boolean;
  /** Absent tant que le module DDI n'a pas répondu (ou s'il n'est pas proposé) : pas de bandeau. */
  physicalInstances?: OperationPhysicalInstance[];
}

export function OperationsOperationVisualization({
  attr,
  secondLang,
  physicalInstances,
}: Readonly<OperationsOperationVisualizationTypes>) {
  const { t } = useTranslation();

  useTitle(t("common.operationsTitle"), attr?.prefLabelLg1);

  return (
    <>
      <Row>
        <Note
          text={
            <ul>
              <CreationUpdateItems creation={attr.created} update={attr.modified} />
              <PublicationStatusItem
                label={t("common.operationStatus")}
                object={attr}
                gender="female"
              />
              <li>
                {t("common.year")} : {attr.year}
              </li>
            </ul>
          }
          title={t("app.globalInformationsTitle", { lng: "fr" })}
          alone={true}
        />
      </Row>
      <Row>
        <Note
          text={attr.altLabelLg1}
          title={t("app.altLabel", { lng: "fr" })}
          alone={!secondLang}
          allowEmpty={true}
        />
        {secondLang && (
          <SecondaryLanguageNote
            text={attr.altLabelLg2}
            title={t("app.altLabel", { lng: "en" })}
            alone={false}
            allowEmpty={true}
          />
        )}
      </Row>
      <RelationsView
        parent={attr.series}
        parentTitle="parentSeries"
        parentPath="series"
        secondLang={secondLang}
      />
      {physicalInstances && (
        <Row>
          <Note
            text={
              <>
                <OperationPhysicalInstancesList physicalInstances={physicalInstances} />
                {attr.id && <CreateOperationPhysicalInstance operationId={attr.id} />}
              </>
            }
            title={t("operationPhysicalInstance.listTitle")}
            alone={true}
          />
        </Row>
      )}
    </>
  );
}
