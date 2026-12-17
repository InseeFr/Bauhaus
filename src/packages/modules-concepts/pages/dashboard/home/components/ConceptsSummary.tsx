import { useTranslation } from "react-i18next";

import { InseeOrganization } from "@components/business/organizations/organizations";
import { DataTable } from "@components/datatable";
import { Panel } from "@components/panel";
import { Column } from "@components/ui/table-column";

import { VALIDATED } from "@model/ValidationState";

import "../../../../../i18n";
import { today } from "@utils/date-utils";

import { ConceptForAdvancedSearch } from "../../../../types/concept";

type ConceptSummaryRow = {
  id: number;
  type: string;
  total: number;
  generic: number;
  specific: number;
  private: number;
};

type Counts = Omit<ConceptSummaryRow, "id" | "type">;

const emptyCounts = (): Counts => ({
  total: 0,
  generic: 0,
  specific: 0,
  private: 0,
});

export const buildData = (
  d: ConceptForAdvancedSearch[],
  labels: [string, string, string, string] = ["", "", "", ""],
): ConceptSummaryRow[] => {
  const all = emptyCounts();

  const top = emptyCounts();

  const provisional = emptyCounts();

  const validDate = emptyCounts();

  for (const concept of d) {
    const isGeneric = concept.disseminationStatus.endsWith("PublicGenerique");
    const isSpecific = concept.disseminationStatus.endsWith("PublicSpecifique");
    const isPrivate = concept.disseminationStatus.endsWith("Prive");
    const increment = (counts: Counts) => {
      counts.total++;
      if (isGeneric) counts.generic++;
      if (isSpecific) counts.specific++;
      if (isPrivate) counts.private++;
    };
    increment(all);
    if (concept.isTopConceptOf === "true") increment(top);
    if (concept.validationState !== VALIDATED) increment(provisional);
    if (concept.valid) increment(validDate);
  }

  return [
    { id: 1, type: labels[0], ...all },
    { id: 2, type: labels[1], ...top },
    { id: 3, type: labels[2], ...provisional },
    { id: 4, type: labels[3], ...validDate },
  ];
};

type ConceptStampRow = {
  stamp: string;
  total: number;
  generic: number;
  specific: number;
  private: number;
};

export const buildDataStamps = (d: ConceptForAdvancedSearch[]): ConceptStampRow[] =>
  d.reduce<ConceptStampRow[]>((acc, concept) => {
    if (!acc.some((row) => row.stamp === concept.creator)) {
      acc.push({
        stamp: concept.creator,
        total: 0,
        generic: 0,
        specific: 0,
        private: 0,
      });
    }

    const row = acc.find((row) => row.stamp === concept.creator)!;

    row.total++;

    if (concept.disseminationStatus.endsWith("PublicGenerique")) row.generic++;

    if (concept.disseminationStatus.endsWith("PublicSpecifique")) row.specific++;

    if (concept.disseminationStatus.endsWith("Prive")) row.private++;

    return acc;
  }, []);

function stampOwnerBody(row: ConceptStampRow) {
  return <InseeOrganization creator={row.stamp} />;
}

export function ConceptsSummary({
  conceptsData,
}: Readonly<{ conceptsData: ConceptForAdvancedSearch[] }>) {
  const { t } = useTranslation();

  const data = buildData(conceptsData, [
    t("dashboard.concepts.summary.conceptsCountLabel"),
    t("dashboard.concepts.summary.topConceptsCountLabel"),
    t("dashboard.provisionalCountLabel"),
    t("dashboard.concepts.summary.validDateCountLabel"),
  ]);

  const dataStamps = buildDataStamps(conceptsData);

  return (
    <div>
      <h3 className="text-center">
        {t("dashboard.concepts.summary.title")} {today()}
      </h3>
      <Panel>
        <DataTable
          caption={`${t("dashboard.concepts.summary.title")} ${today()}`}
          value={data}
          withPagination={false}
        >
          <Column field="type" header=""></Column>
          <Column field="total" header={t("dashboard.totalColumn")}></Column>
          <Column field="generic" header={t("dashboard.concepts.summary.genericColumn")}></Column>
          <Column field="specific" header={t("dashboard.concepts.summary.specificColumn")}></Column>
          <Column field="private" header={t("dashboard.concepts.summary.privateColumn")}></Column>
        </DataTable>
      </Panel>
      <Panel>
        <DataTable
          caption={t("dashboard.concepts.summary.byOwnerColumn")}
          value={dataStamps}
          globalFilterFields={["stamp"]}
        >
          <Column
            field="stamp"
            header={t("dashboard.concepts.summary.byOwnerColumn")}
            body={stampOwnerBody}
          ></Column>
          <Column field="total" header={t("dashboard.totalColumn")}></Column>
          <Column field="generic" header={t("dashboard.concepts.summary.genericColumn")}></Column>
          <Column field="specific" header={t("dashboard.concepts.summary.specificColumn")}></Column>
          <Column field="private" header={t("dashboard.concepts.summary.privateColumn")}></Column>
        </DataTable>
      </Panel>
    </div>
  );
}
