import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";

import { DataTable } from "@components/datatable";
import { Row } from "@components/layout";
import { Note } from "@components/note";
import { Column } from "@components/ui/table-column";

import { sortArray } from "@utils/array-utils";

const sortById = sortArray("id");

export const HomeAssociations = ({
  associations,
  correspondence,
  secondLang,
}: {
  associations: any;
  correspondence: any;
  secondLang: boolean;
}) => {
  const { t } = useTranslation();

  const navigate = useNavigate();

  const { firstAltLabelLg1, firstAltLabelLg2, secondAltLabelLg1, secondAltLabelLg2 } =
    correspondence;

  const { sourceLabelLg2, targetLabelLg2 } = associations[0];

  if (secondLang && !sourceLabelLg2 && !targetLabelLg2) return null;

  const data = sortById(associations).map((a: any) => {
    const [idS, idT] = a.id.split("-");
    return {
      source: `${idS} - ${secondLang ? a["sourceLabelLg2"] : a["sourceLabelLg1"]}`,
      target: `${idT} - ${secondLang ? a["targetLabelLg2"] : a["targetLabelLg1"]}`,
      id: a.id,
    };
  });

  const sourceLabel = secondLang ? firstAltLabelLg2 : firstAltLabelLg1;

  const targetLabel = secondLang ? secondAltLabelLg2 : secondAltLabelLg1;

  return (
    <Row>
      <Note
        text={
          <DataTable
            caption={t("correspondence.associationList")}
            globalFilterFields={["source", "target"]}
            value={data}
            onRowSelect={(e: any) => {
              void navigate(`association/${e.data.id}`);
            }}
          >
            <Column
              field="source"
              header={`${t("correspondence.sourceClassification")}${sourceLabel && ` : ${sourceLabel}`}`}
            ></Column>
            <Column
              field="target"
              header={`${t("correspondence.targetClassification")}${sourceLabel && ` : ${targetLabel}`}`}
            ></Column>
          </DataTable>
        }
        title={t("correspondence.associationList")}
        alone={true}
        allowEmpty={true}
      />
    </Row>
  );
};
