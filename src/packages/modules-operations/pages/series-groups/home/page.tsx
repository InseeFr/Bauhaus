import { useTranslation } from "react-i18next";

import { LoadingErrorBloc } from "@components/errors-bloc";
import { HomePageLayout } from "@components/home-page-layout";
import { Loading } from "@components/loading";
import { MasculineButton } from "@components/new-button";
import { SearchableList } from "@components/searchable-list";
import { VerticalMenu } from "@components/vertical-menu";

import { useTitle } from "@utils/hooks/useTitle";

import { HasAccess } from "../../../../auth/components/auth";
import { useSeriesGroups } from "../../../hooks/useSeriesGroups";

export const Component = () => {
  const { t } = useTranslation();

  useTitle(t("common.operationsTitle"), t("common.seriesGroupsTitle"));

  const { data: groups = [], isLoading, error } = useSeriesGroups();

  if (isLoading) return <Loading />;

  if (error) return <LoadingErrorBloc error={error} />;

  return (
    <HomePageLayout
      title={t("seriesGroups.searchTitle")}
      menu={
        <VerticalMenu>
          <HasAccess module="OPERATION_SERIES_GROUP" privilege="CREATE">
            <MasculineButton action="/operations/series-groups/create" />
          </HasAccess>
        </VerticalMenu>
      }
    >
      <SearchableList items={groups} childPath="operations/series-group" label="label" />
    </HomePageLayout>
  );
};
