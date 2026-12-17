import { useTranslation } from "react-i18next";

import { InseeOrganization } from "@components/business/organizations/organizations";
import { DataTable } from "@components/datatable";
import { Panel } from "@components/panel";
import { Column } from "@components/ui/table-column";

import { CollectionDashboardItem } from "@model/concepts/collection";

import "../../../../../i18n";
import { VALIDATED } from "@model/ValidationState";

import { today } from "@utils/date-utils";

type CollectionSummaryRow = {
  id: number;
  type: string;
  total: number;
};

export type CollectionStampRow = {
  stamp: string | null;
  total: number;
};

export const buildDataStamps = (d: CollectionDashboardItem[]): CollectionStampRow[] =>
  d.reduce<CollectionStampRow[]>((acc, collection) => {
    if (!acc.some((row) => row.stamp === collection.creator)) {
      acc.push({ stamp: collection.creator, total: 0 });
    }
    acc.find((row) => row.stamp === collection.creator)!.total++;
    return acc;
  }, []);

const stampBody = (row: CollectionStampRow) => <InseeOrganization creator={row.stamp} />;

export function CollectionsSummary({
  collectionsData,
}: Readonly<{ collectionsData: CollectionDashboardItem[] }>) {
  const { t } = useTranslation();

  const data: CollectionSummaryRow[] = [
    {
      id: 1,
      type: t("dashboard.collections.summary.collectionsCountLabel"),
      total: collectionsData.length,
    },
    {
      id: 2,
      type: t("dashboard.provisionalCountLabel"),
      total: collectionsData.filter((c) => c.validationState !== VALIDATED).length,
    },
  ];

  const dataStamps = buildDataStamps(collectionsData);

  return (
    <div>
      <h3 className="text-center">
        {t("dashboard.collections.summary.title")} {today()}
      </h3>
      <Panel>
        <DataTable
          caption={`${t("dashboard.collections.summary.title")} ${today()}`}
          value={data}
          withPagination={false}
        >
          <Column field="type" header=""></Column>
          <Column field="total" header={t("dashboard.totalColumn")}></Column>
        </DataTable>
      </Panel>
      <Panel>
        <DataTable
          caption={t("dashboard.collections.summary.byOwnerColumn")}
          value={dataStamps}
          globalFilterFields={["stamp"]}
        >
          <Column
            field="stamp"
            header={t("dashboard.collections.summary.byOwnerColumn")}
            body={stampBody}
          ></Column>
          <Column field="total" header={t("dashboard.totalColumn")}></Column>
        </DataTable>
      </Panel>
    </div>
  );
}
